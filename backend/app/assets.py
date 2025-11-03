from __future__ import annotations

import mimetypes
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Optional, Tuple

from PIL import Image, ImageDraw, ImageFont

from . import config

FILENAME_TIMESTAMP_FORMAT = "%Y%m%d_%H%M%S"
MONTH_FOLDER_FORMAT = "%Y-%B"
MAX_PREVIEW_WIDTH = 370

IMAGE_CONTENT_PREFIXES = ("image/",)
AUDIO_CONTENT_PREFIXES = ("audio/",)
VIDEO_CONTENT_PREFIXES = ("video/",)
DOCUMENT_CONTENT_TYPES = {
    "text/plain",
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


class InvalidImageId(ValueError):
    """Raised when an asset identifier cannot be parsed."""


def parse_image_id(image_id: str) -> Tuple[str, int]:
    try:
        run_id, index_str = image_id.rsplit("-", 1)
        index = int(index_str)
    except ValueError as exc:
        raise InvalidImageId(f"Invalid image identifier: {image_id}") from exc

    if index < 0:
        raise InvalidImageId(f"Invalid image index in identifier: {image_id}")

    return run_id, index


def _ensure_directory(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)


def _guess_extension(content_type: str) -> str:
    guessed = mimetypes.guess_extension(content_type) or ".bin"
    if guessed == ".jpe":  # normalise jpeg extension
        return ".jpg"
    return guessed


def _build_storage_paths(created_at: datetime, index: int, extension: str) -> Tuple[Path, Path]:
    month_folder = config.STORAGE_ROOT / created_at.strftime(MONTH_FOLDER_FORMAT)
    generated_dir = month_folder / "generated"
    previews_dir = month_folder / "previews"
    generated_dir.mkdir(parents=True, exist_ok=True)
    previews_dir.mkdir(parents=True, exist_ok=True)

    timestamp = created_at.strftime(FILENAME_TIMESTAMP_FORMAT)
    generated_path = generated_dir / f"{timestamp}_{index:03d}{extension.lower()}"
    preview_path = previews_dir / f"{timestamp}_{index:03d}.png"
    return generated_path, preview_path


def _create_placeholder(preview_path: Path, label: str) -> Tuple[int, int]:
    _ensure_directory(preview_path)
    image = Image.new("RGB", (512, 320), color="#111827")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default()
    text = label.upper()
    text_bbox = draw.textbbox((0, 0), text, font=font)
    text_width = text_bbox[2] - text_bbox[0]
    text_height = text_bbox[3] - text_bbox[1]
    position = ((image.width - text_width) / 2, (image.height - text_height) / 2)
    draw.text(position, text, fill="#E5E7EB", font=font)
    image.save(preview_path, format="PNG")
    return image.size


def _generate_image_preview(source: Path, destination: Path) -> Tuple[int, int]:
    with Image.open(source) as img:
        img.load()
        width, height = img.size
        if width > 0:
            ratio = MAX_PREVIEW_WIDTH / float(width)
        else:
            ratio = 1.0
        if ratio < 1.0:
            preview = img.resize((int(width * ratio), int(height * ratio)), Image.Resampling.LANCZOS)
        else:
            preview = img.copy()
        preview = preview.convert("RGB")
        _ensure_directory(destination)
        preview.save(destination, format="PNG", quality=90)
        return img.size


def _create_preview(original_path: Path, preview_path: Path, content_type: str, metadata: Dict[str, Any]) -> Optional[str]:
    try:
        if content_type.startswith(IMAGE_CONTENT_PREFIXES):
            width, height = _generate_image_preview(original_path, preview_path)
            metadata.setdefault("dimensions", [width, height])
        elif content_type.startswith(AUDIO_CONTENT_PREFIXES):
            preview_size = _create_placeholder(preview_path, "Audio")
            metadata.setdefault("preview_dimensions", list(preview_size))
            metadata.setdefault("labels", []).append("audio")
        elif content_type.startswith(VIDEO_CONTENT_PREFIXES):
            preview_size = _create_placeholder(preview_path, "Video")
            metadata.setdefault("preview_dimensions", list(preview_size))
            metadata.setdefault("labels", []).append("video")
        elif content_type in DOCUMENT_CONTENT_TYPES or content_type.startswith("application/"):
            preview_size = _create_placeholder(preview_path, "Document")
            metadata.setdefault("preview_dimensions", list(preview_size))
            metadata.setdefault("labels", []).append("document")
        else:
            preview_size = _create_placeholder(preview_path, "File")
            metadata.setdefault("preview_dimensions", list(preview_size))
            metadata.setdefault("labels", []).append("file")
    except Exception:
        return None

    try:
        return preview_path.relative_to(config.DATA_ROOT).as_posix()
    except ValueError:
        return None


def save_generated_asset(
    content: bytes,
    run_id: str,
    index: int,
    created_at: datetime,
    content_type: str,
    extra_metadata: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    extension = _guess_extension(content_type)
    generated_path, preview_path = _build_storage_paths(created_at, index, extension)

    _ensure_directory(generated_path)
    with generated_path.open("wb") as file_handle:
        file_handle.write(content)

    size_bytes = generated_path.stat().st_size
    metadata: Dict[str, Any] = extra_metadata.copy() if extra_metadata else {}

    preview_rel = _create_preview(generated_path, preview_path, content_type, metadata)

    try:
        file_rel = generated_path.relative_to(config.DATA_ROOT).as_posix()
    except ValueError:
        file_rel = generated_path.as_posix()

    return {
        "file": file_rel,
        "preview": preview_rel,
        "content_type": content_type,
        "size_bytes": size_bytes,
        "metadata": metadata,
    }
