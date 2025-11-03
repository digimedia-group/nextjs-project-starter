from __future__ import annotations

import io
import textwrap
import wave
from datetime import datetime
from typing import Dict, List, Tuple

from PIL import Image, ImageDraw, ImageFont

from .assets import save_generated_asset
from .schemas import GenerationRequest
from .storage import log_generation

DEFAULT_IMAGE_SIZE = (1024, 1024)
AUDIO_SAMPLE_RATE = 16000
MAX_GENERATED_ITEMS = 10


def _create_image_bytes(prompt: str) -> Tuple[bytes, Dict[str, int]]:
    image = Image.new("RGB", DEFAULT_IMAGE_SIZE, color="#111827")
    draw = ImageDraw.Draw(image)
    font = ImageFont.load_default()
    text = textwrap.fill(prompt or "Generated content", width=32)
    draw.multiline_text((32, 48), text, fill="#E2E8F0", font=font, spacing=12)
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue(), {"width": DEFAULT_IMAGE_SIZE[0], "height": DEFAULT_IMAGE_SIZE[1]}


def _create_audio_bytes(duration_seconds: float = 1.0) -> Tuple[bytes, Dict[str, float]]:
    total_frames = int(duration_seconds * AUDIO_SAMPLE_RATE)
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(AUDIO_SAMPLE_RATE)
        wav_file.writeframes(b"\x00\x00" * total_frames)
    return buffer.getvalue(), {"duration_seconds": duration_seconds}


def _create_document_bytes(prompt: str) -> Tuple[bytes, Dict[str, int]]:
    body = textwrap.dedent(
        f"""# Generated Content\n\nPrompt:\n{prompt or 'N/A'}\n"""
    ).strip()
    data = body.encode("utf-8")
    return data, {"length": len(body)}


def _build_mock_content(prompt: str, requested_type: str) -> Tuple[bytes, str, Dict[str, object]]:
    content_type = (requested_type or "application/octet-stream").lower()
    if content_type.startswith("image/"):
        data, metadata = _create_image_bytes(prompt)
        return data, "image/png", metadata
    if content_type.startswith("audio/"):
        data, metadata = _create_audio_bytes()
        return data, "audio/wav", metadata
    if content_type.startswith("text/") or "json" in content_type:
        data, metadata = _create_document_bytes(prompt)
        return data, "text/plain", metadata
    data, metadata = _create_document_bytes(prompt)
    return data, "text/plain", metadata


def run_generation(req: GenerationRequest) -> Tuple[str, List[Dict[str, object]]]:
    created_at = datetime.utcnow()
    run_id = created_at.strftime('%Y%m%d_%H%M%S_%f')
    quantity = max(1, min(req.quantity, MAX_GENERATED_ITEMS))

    outputs: List[Dict[str, object]] = []
    for index in range(1, quantity + 1):
        data, content_type, metadata = _build_mock_content(req.prompt, req.content_type)
        asset = save_generated_asset(
            content=data,
            run_id=run_id,
            index=index,
            created_at=created_at,
            content_type=content_type,
            extra_metadata=metadata,
        )
        outputs.append(asset)

    log_entry = {
        "run_id": run_id,
        "created_at": created_at.isoformat(),
        "prompt": req.prompt,
        "request": req.model_dump(),
        "outputs": outputs,
        "starred": False,
        "deleted": False,
    }
    log_generation(log_entry)

    return run_id, outputs


