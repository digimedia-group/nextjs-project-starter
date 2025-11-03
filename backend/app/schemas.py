from __future__ import annotations

from typing import Dict, List, Optional

from pydantic import BaseModel, Field


class GenerationRequest(BaseModel):
    prompt: str
    content_type: str = Field(default="image/png")
    quantity: int = Field(default=1, ge=1, le=10)
    metadata: Dict[str, object] = Field(default_factory=dict)


class GeneratedAsset(BaseModel):
    file: str
    preview: Optional[str] = None
    content_type: str
    size_bytes: int
    metadata: Dict[str, object] = Field(default_factory=dict)


class GenerationResponse(BaseModel):
    run_id: str
    items: List[GeneratedAsset]
    metadata: Dict[str, object] = Field(default_factory=dict)


class UpdateStarRequest(BaseModel):
    starred: bool


class GalleryEntry(BaseModel):
    run_id: str
    created_at: str
    prompt: str
    outputs: List[GeneratedAsset]
    starred: bool = False
    deleted: bool = False
    metadata: Dict[str, object] = Field(default_factory=dict)


class GalleryItem(BaseModel):
    id: str
    run_id: str
    filename: str
    prompt: str
    timestamp: str
    file_url: str
    preview_url: Optional[str] = None
    content_type: str
    size_bytes: int
    starred: bool = False
    metadata: Dict[str, object] = Field(default_factory=dict)


class GalleryPage(BaseModel):
    items: List[GalleryItem]
    page: int
    per_page: int
    total: int
