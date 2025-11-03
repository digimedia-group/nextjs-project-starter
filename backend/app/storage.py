import json
import mimetypes
import os
from dataclasses import dataclass, field
from datetime import datetime
from pathlib import Path
from threading import RLock
from typing import Dict, Iterator, List, Optional, Tuple

from . import config
from .schemas import GeneratedAsset, GalleryEntry, GalleryItem

GalleryOutput = GeneratedAsset


CHUNK_SIZE = 64 * 1024


def _iter_log_lines_reverse() -> Iterator[Dict]:
    if not config.LOG_FILE.exists():
        return

    with config.LOG_FILE.open("rb") as f:
        position = f.seek(0, os.SEEK_END)
        buffer = b""

        while position > 0:
            chunk_size = min(CHUNK_SIZE, position)
            position -= chunk_size
            f.seek(position, os.SEEK_SET)
            chunk = f.read(chunk_size)
            buffer = chunk + buffer
            parts = buffer.split(b"\n")
            buffer = parts[0]

            for raw_line in reversed(parts[1:]):
                line = raw_line.strip()
                if not line:
                    continue
                try:
                    yield json.loads(line.decode("utf-8"))
                except (json.JSONDecodeError, UnicodeDecodeError):
                    continue

        trailing = buffer.strip()
        if trailing:
            try:
                yield json.loads(trailing.decode("utf-8"))
            except (json.JSONDecodeError, UnicodeDecodeError):
                pass


def _iter_log_lines() -> Iterator[Dict]:
    if not config.LOG_FILE.exists():
        return

    with config.LOG_FILE.open("r", encoding="utf-8") as f:
        for raw_line in f:
            line = raw_line.strip()
            if not line:
                continue
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                continue


def _read_log_lines() -> List[Dict]:
    return list(_iter_log_lines())


def _write_log_lines(entries: List[Dict]) -> None:
    config.LOG_FILE.parent.mkdir(parents=True, exist_ok=True)
    with config.LOG_FILE.open("w", encoding="utf-8") as f:
        for entry in entries:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")


def _normalize_timestamp(value: object) -> str:
    if value is None:
        return datetime.utcnow().isoformat()

    text = str(value).strip()
    if not text:
        return datetime.utcnow().isoformat()

    try:
        return datetime.fromisoformat(text).isoformat()
    except ValueError:
        pass

    if text.endswith("Z"):
        try:
            iso_candidate = text[:-1] + "+00:00"
            return datetime.fromisoformat(iso_candidate).isoformat()
        except ValueError:
            pass

    for fmt in ("%Y%m%d_%H%M%S_%f", "%Y%m%d_%H%M%S"):
        try:
            return datetime.strptime(text, fmt).isoformat()
        except ValueError:
            continue

    return text


def _extract_output_reference(raw_output) -> Optional[str]:
    value: Optional[str] = None
    if isinstance(raw_output, dict):
        for key in ("file", "path", "url"):
            candidate = raw_output.get(key)
            if candidate:
                text = str(candidate).strip()
                if text:
                    value = text
                    break
    elif isinstance(raw_output, str):
        text = raw_output.strip()
        if text:
            value = text
    if value:
        return value.replace("\\", "/")
    return None


def _relative_to_root(path: Path) -> str:
    return path.resolve().relative_to(config.DATA_ROOT).as_posix()


def _resolve_storage_path(relative_path: str) -> Path:
    candidate = Path(relative_path)
    if candidate.is_absolute():
        return candidate.resolve()
    return (config.DATA_ROOT / candidate).resolve()


def _normalise_outputs(raw_outputs) -> List[GeneratedAsset]:
    outputs: List[GeneratedAsset] = []
    if not isinstance(raw_outputs, list):
        return outputs
    for item in raw_outputs:
        data = item if isinstance(item, dict) else {"file": item}
        reference = _extract_output_reference(data)
        if not reference or reference.startswith("data:"):
            continue

        preview = data.get("preview")
        if isinstance(preview, str) and preview.strip():
            preview = preview.strip().replace("\\", "/")
        else:
            preview = None

        content_type = str(data.get("content_type") or "application/octet-stream")
        size_bytes_value = data.get("size_bytes")
        try:
            size_bytes = int(size_bytes_value)
        except (TypeError, ValueError):
            size_bytes = 0

        metadata = data.get("metadata") if isinstance(data.get("metadata"), dict) else {}

        outputs.append(
            GeneratedAsset(
                file=reference,
                preview=preview,
                content_type=content_type,
                size_bytes=size_bytes,
                metadata=metadata,
            )
        )
    return outputs


def _to_entry(item: Dict) -> GalleryEntry:
    run_id = item.get("run_id") or item.get("timestamp")
    if not run_id:
        raise KeyError("run id missing")

    metadata = {
        "prompt_file": item.get("prompt_file"),
        "input": item.get("input"),
        "request": item.get("request"),
    }

    created_at = _normalize_timestamp(item.get("created_at") or item.get("timestamp"))
    prompt_text = item.get("prompt")
    if not prompt_text and isinstance(item.get("input"), dict):
        prompt_text = item["input"].get("prompt")

    return GalleryEntry(
        run_id=run_id,
        created_at=created_at,
        prompt=prompt_text or "",
        outputs=_normalise_outputs(item.get("outputs", [])),
        starred=bool(item.get("starred", False)),
        deleted=bool(item.get("deleted", False)),
        metadata=metadata,
    )


def _build_gallery_item(entry: GalleryEntry, output: GeneratedAsset, index: int) -> Optional[GalleryItem]:
    if not output.file:
        return None

    image_id = f"{entry.run_id}-{index}"
    filename = os.path.basename(output.file.rstrip("/")) or f"{image_id}.png"

    timestamp = entry.created_at or datetime.utcnow().isoformat()

    return GalleryItem(
        id=image_id,
        run_id=entry.run_id,
        filename=filename,
        prompt=entry.prompt or "",
        timestamp=timestamp,
        file_url=f"/api/files/{image_id}",
        preview_url=f"/api/previews/{image_id}" if output.preview else None,
        content_type=output.content_type,
        size_bytes=output.size_bytes,
        starred=entry.starred,
        metadata=output.metadata,
    )


def _timestamp_to_sort_key(value: str) -> float:
    try:
        return datetime.fromisoformat(value).timestamp()
    except ValueError:
        for fmt in ("%Y%m%d_%H%M%S_%f", "%Y%m%d_%H%M%S"):
            try:
                return datetime.strptime(value, fmt).timestamp()
            except ValueError:
                continue
    return 0.0


def _item_sort_key(item: GalleryItem) -> Tuple[float, str]:
    return (_timestamp_to_sort_key(item.timestamp), item.id)


@dataclass
class GalleryCache:
    entries: Dict[str, GalleryEntry] = field(default_factory=dict)
    items: List[GalleryItem] = field(default_factory=list)
    image_outputs: Dict[str, GalleryOutput] = field(default_factory=dict)
    run_to_images: Dict[str, List[str]] = field(default_factory=dict)


_CACHE_LOCK = RLock()
_CACHE = GalleryCache()


def _rebuild_cache_locked() -> None:
    items: List[GalleryItem] = []
    image_outputs: Dict[str, GalleryOutput] = {}
    run_to_images: Dict[str, List[str]] = {}

    for entry in _CACHE.entries.values():
        if entry.deleted:
            continue
        outputs = entry.outputs or []
        image_ids: List[str] = []
        for index, output in enumerate(outputs, start=1):
            gallery_item = _build_gallery_item(entry, output, index)
            if not gallery_item:
                continue
            items.append(gallery_item)
            image_outputs[gallery_item.id] = output
            image_ids.append(gallery_item.id)
        if image_ids:
            run_to_images[entry.run_id] = image_ids

    items.sort(key=_item_sort_key, reverse=True)
    _CACHE.items = items
    _CACHE.image_outputs = image_outputs
    _CACHE.run_to_images = run_to_images


def _reload_cache() -> None:
    entries: Dict[str, GalleryEntry] = {}
    for raw in _iter_log_lines():
        try:
            entry = _to_entry(raw)
        except KeyError:
            continue
        entries[entry.run_id] = entry

    with _CACHE_LOCK:
        _CACHE.entries = entries
        _rebuild_cache_locked()


def _apply_entry_to_cache(entry: GalleryEntry) -> None:
    with _CACHE_LOCK:
        _CACHE.entries[entry.run_id] = entry
        _rebuild_cache_locked()


def _apply_entry_dict(payload: Dict) -> None:
    try:
        entry = _to_entry(payload)
    except KeyError:
        return
    _apply_entry_to_cache(entry)


def _iter_gallery_entries(
    filter_mode: str,
    search: Optional[str],
) -> Iterator[GalleryItem]:
    search_value = (search or "").strip().lower()
    with _CACHE_LOCK:
        snapshot = list(_CACHE.items)

    for item in snapshot:
        if filter_mode == "starred" and not item.starred:
            continue
        if search_value and search_value not in (item.prompt or "").lower():
            continue
        yield item


def get_gallery_page(
    page: int,
    per_page: int,
    filter_mode: str = "all",
    search: Optional[str] = None,
) -> Tuple[List[GalleryItem], int]:
    if page < 1:
        page = 1
    if per_page < 1:
        per_page = 1

    start_index = (page - 1) * per_page
    end_index = start_index + per_page

    filtered_items = list(_iter_gallery_entries(filter_mode=filter_mode, search=search))
    total = len(filtered_items)
    slice_items = filtered_items[start_index:end_index]
    return [item.model_copy(deep=True) for item in slice_items], total


def list_gallery() -> List[GalleryItem]:
    with _CACHE_LOCK:
        return [item.model_copy(deep=True) for item in _CACHE.items]


def get_generated_asset(asset_id: str) -> Tuple[Path, str]:
    with _CACHE_LOCK:
        output = _CACHE.image_outputs.get(asset_id)

    if not output or not output.file:
        raise KeyError(asset_id)

    candidate = _resolve_storage_path(output.file)
    if not candidate.exists():
        raise KeyError(asset_id)

    media_type, _ = mimetypes.guess_type(candidate.name)
    return candidate, media_type or output.content_type or "application/octet-stream"


def get_preview_asset(asset_id: str) -> Tuple[Path, str]:
    with _CACHE_LOCK:
        output = _CACHE.image_outputs.get(asset_id)

    if not output:
        raise KeyError(asset_id)

    if output.preview:
        candidate = _resolve_storage_path(output.preview)
        if candidate.exists():
            media_type, _ = mimetypes.guess_type(candidate.name)
            return candidate, media_type or "image/png"

    return get_generated_asset(asset_id)


def log_generation(payload: dict) -> str:
    config.LOG_FILE.parent.mkdir(parents=True, exist_ok=True)
    run_id = payload.get("run_id") or datetime.utcnow().strftime("%Y%m%d_%H%M%S_%f")
    payload["run_id"] = run_id
    payload.setdefault("created_at", datetime.utcnow().isoformat())
    payload.setdefault("starred", False)
    payload.setdefault("deleted", False)
    with config.LOG_FILE.open("a", encoding="utf-8") as f:
        f.write(json.dumps(payload, ensure_ascii=False) + "\n")
    _apply_entry_dict(payload)
    return run_id


def _find_entry(entries: List[Dict], run_id: str) -> Tuple[int, Dict]:
    for index, item in enumerate(entries):
        if item.get("run_id") == run_id:
            return index, item
    raise KeyError(run_id)


def update_star(run_id: str, starred: bool) -> GalleryEntry:
    entries = _read_log_lines()
    idx, item = _find_entry(entries, run_id)
    item["starred"] = bool(starred)
    entries[idx] = item
    _write_log_lines(entries)
    entry = _to_entry(item)
    _apply_entry_to_cache(entry)
    return entry


def mark_deleted(run_id: str) -> GalleryEntry:
    entries = _read_log_lines()
    idx, item = _find_entry(entries, run_id)
    item["deleted"] = True
    item["starred"] = False
    entries[idx] = item
    _write_log_lines(entries)
    entry = _to_entry(item)
    _apply_entry_to_cache(entry)
    return entry


def backfill_gallery_assets() -> Tuple[int, int]:
    entries = _read_log_lines()
    if not entries:
        return 0, 0

    updated = 0
    normalised_entries: List[Dict] = []

    for entry in entries:
        outputs = _normalise_outputs(entry.get("outputs", []))
        serialised = [asset.model_dump() for asset in outputs]
        if serialised != entry.get("outputs"):
            entry = dict(entry)
            entry["outputs"] = serialised
            updated += 1
        normalised_entries.append(entry)

    if updated:
        _write_log_lines(normalised_entries)
        _reload_cache()

    return len(entries), updated


# Initialise cache at import time
_reload_cache()
