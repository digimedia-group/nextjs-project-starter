from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse

from .schemas import (
    GalleryEntry,
    GalleryPage,
    GenerationRequest,
    GenerationResponse,
    UpdateStarRequest,
)
from .services import run_generation
from .storage import (
    get_gallery_page,
    get_generated_asset,
    get_preview_asset,
    mark_deleted,
    update_star,
)

app = FastAPI(title="Content Generator API")

ALLOWED_ORIGINS = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/generate", response_model=GenerationResponse)
def generate(request: GenerationRequest) -> GenerationResponse:
    run_id, items = run_generation(request)
    return GenerationResponse(
        run_id=run_id,
        items=items,
        metadata={"count": len(items)},
    )


@app.get("/gallery", response_model=GalleryPage)
def gallery(
    page: int = Query(1, ge=1),
    per_page: int = Query(12, ge=1, le=60),
    filter: str = Query("all", pattern="^(all|starred)$"),
    search: Optional[str] = Query(None),
) -> GalleryPage:
    items, total = get_gallery_page(page=page, per_page=per_page, filter_mode=filter, search=search)
    return GalleryPage(items=items, page=page, per_page=per_page, total=total)


@app.get("/api/files/{asset_id}")
def get_generated_file(asset_id: str) -> FileResponse:
    try:
        path, media_type = get_generated_asset(asset_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(path, media_type=media_type, filename=path.name)


@app.get("/api/previews/{asset_id}")
def get_preview(asset_id: str) -> FileResponse:
    try:
        path, media_type = get_preview_asset(asset_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Preview not found")

    return FileResponse(
        path,
        media_type=media_type,
        filename=path.name,
        headers={"Cache-Control": "public, max-age=86400"},
    )


@app.patch("/gallery/{run_id}/star", response_model=GalleryEntry)
def set_gallery_star(run_id: str, payload: UpdateStarRequest) -> GalleryEntry:
    try:
        return update_star(run_id, payload.starred)
    except KeyError:
        raise HTTPException(status_code=404, detail="Gallery entry not found")


@app.delete("/gallery/{run_id}", response_model=GalleryEntry)
def delete_gallery_entry(run_id: str) -> GalleryEntry:
    try:
        return mark_deleted(run_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Gallery entry not found")
