from __future__ import annotations

import json
import shutil
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Tuple, Union

from . import config
from .storage import _reload_cache  # type: ignore[attr-defined]

MONTH_FOLDER_FORMAT = "%Y-%B"
TIMESTAMP_FORMAT = "%Y%m%d_%H%M%S"
RUN_ID_FORMAT = "%Y%m%d_%H%M%S_%f"


def _parse_timestamp(entry: Dict[str, Any]) -> datetime:
    candidates = [
        entry.get("created_at"),
        entry.get("timestamp"),
        entry.get("run_id"),
    ]
    for value in candidates:
        if not isinstance(value, str):
            continue
        try:
            return datetime.fromisoformat(value)
        except ValueError:
            pass
        try:
            return datetime.strptime(value, RUN_ID_FORMAT)
        except ValueError:
            pass
        try:
            base = value.split("_")[0]
            return datetime.strptime(base, "%Y%m%d")
        except ValueError:
            continue
    return datetime.utcnow()


def _normalise_output(entry: Union[str, Dict[str, Any]]) -> Dict[str, Any]:
    if isinstance(entry, dict):
        return entry
    return {"file": entry}


def _make_destination_paths(created_at: datetime, index: int, ext: str) -> Tuple[Path, Path]:
    month_folder = config.STORAGE_DIR / created_at.strftime(MONTH_FOLDER_FORMAT)
    originals_dir = month_folder / "originals"
    thumbs_dir = month_folder / "thumbnails"
    originals_dir.mkdir(parents=True, exist_ok=True)
    thumbs_dir.mkdir(parents=True, exist_ok=True)

    timestamp = created_at.strftime(TIMESTAMP_FORMAT)
    original_path = originals_dir / f"{timestamp}_{index:03d}{ext.lower()}"
    thumb_path = thumbs_dir / f"{timestamp}_{index:03d}.webp"
    return original_path, thumb_path


def _collect_entries() -> List[Dict[str, Any]]:
    entries: List[Dict[str, Any]] = []
    if not config.LOG_FILE.exists():
        return entries
    with config.LOG_FILE.open("r", encoding="utf-8") as handle:
        for line in handle:
            line = line.strip()
            if not line:
                continue
            try:
                entries.append(json.loads(line))
            except json.JSONDecodeError:
                continue
    return entries


def _needs_migration(output: Dict[str, Any]) -> bool:
    path = output.get("file")
    if not isinstance(path, str):
        return False
    return not path.startswith("storage/")


def _move_file(src: Path, dest: Path) -> None:
    if not src.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists():
        return
    shutil.move(str(src), str(dest))


def _migrate_entries(entries: List[Dict[str, Any]]) -> bool:
    to_migrate: List[Tuple[int, int]] = []
    for entry_index, entry in enumerate(entries):
        outputs = entry.get("outputs")
        if not isinstance(outputs, list):
            continue
        for output_index, raw_output in enumerate(outputs):
            output = _normalise_output(raw_output)
            if _needs_migration(output):
                to_migrate.append((entry_index, output_index))
    if not to_migrate:
        print("No legacy artifacts detected. Nothing to migrate.")
        return False

    total = len(to_migrate)
    for counter, (entry_index, output_index) in enumerate(to_migrate, start=1):
        entry = entries[entry_index]
        outputs = entry.get("outputs")
        if not isinstance(outputs, list):
            continue

        raw_output = outputs[output_index]
        output = _normalise_output(raw_output)

        created_at = _parse_timestamp(entry)
        file_value = output.get("file")
        thumbnail_value = output.get("thumbnail")

        if not isinstance(file_value, str):
            continue

        src_file = (config.VELVET_ROOT / file_value).resolve()
        ext = src_file.suffix or ".png"
        dest_file, dest_thumb = _make_destination_paths(created_at, output_index + 1, ext)

        print(f"Migrating image {counter}/{total}: {src_file.name}")
        _move_file(src_file, dest_file)

        if isinstance(thumbnail_value, str):
            src_thumb = (config.VELVET_ROOT / thumbnail_value).resolve()
            _move_file(src_thumb, dest_thumb)

        output["file"] = dest_file.relative_to(config.VELVET_ROOT).as_posix()
        if dest_thumb.exists():
            output["thumbnail"] = dest_thumb.relative_to(config.VELVET_ROOT).as_posix()
        output.setdefault("size")
        outputs[output_index] = output
    return total > 0


def _write_entries(entries: List[Dict[str, Any]]) -> None:
    with config.LOG_FILE.open("w", encoding="utf-8") as handle:
        for entry in entries:
            handle.write(json.dumps(entry, ensure_ascii=False) + "\n")


def main() -> None:
    entries = _collect_entries()
    if not entries:
        print("No log entries found. Exiting.")
        return

    migrated = _migrate_entries(entries)
    if migrated:
        _write_entries(entries)
        _reload_cache()
        print("Migration completed and cache reloaded.")
    else:
        print("No updates were necessary.")


if __name__ == "__main__":
    main()
