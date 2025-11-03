import { GeneratedContent } from '@/types';

const API_BASE = (process.env.NEXT_PUBLIC_API_BASE ?? 'http://127.0.0.1:8001').replace(/\/$/, '');

type BackendGalleryItem = {
  id: string;
  run_id: string;
  filename?: string | null;
  prompt: string;
  timestamp: string;
  file_url: string;
  preview_url?: string | null;
  content_type: string;
  size_bytes: number;
  starred?: boolean;
  metadata?: Record<string, unknown>;
};

type BackendGenerationAsset = {
  file: string;
  preview?: string | null;
  content_type: string;
  size_bytes: number;
  metadata?: Record<string, unknown>;
};

type BackendGenerationResponse = {
  run_id: string;
  items: BackendGenerationAsset[];
  metadata: Record<string, unknown>;
};

type BackendGalleryPage = {
  items: BackendGalleryItem[];
  page: number;
  per_page: number;
  total: number;
};

export type PromptSummaryResponse = {
  id: string;
  name: string;
  description?: string;
};

const toAbsoluteUrl = (path: string): string => {
  if (!path) return '';
  if (/^https?:/i.test(path)) {
    return path;
  }
  const normalised = path.startsWith('/') ? path.slice(1) : path;
  return `${API_BASE}/${normalised}`;
};

const normaliseTimestamp = (value?: string): string => {
  if (!value) return new Date().toISOString();
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }
  return parsed.toISOString();
};

const toGalleryItem = (item: BackendGalleryItem): GeneratedContent => {
  return {
    id: item.id,
    runId: item.run_id,
    prompt: item.prompt,
    timestamp: normaliseTimestamp(item.timestamp),
    fileUrl: toAbsoluteUrl(item.file_url),
    previewUrl: item.preview_url ? toAbsoluteUrl(item.preview_url) : undefined,
    filename: item.filename ?? undefined,
    contentType: item.content_type,
    sizeBytes: item.size_bytes,
    starred: Boolean(item.starred),
    metadata: item.metadata ?? {},
  };
};

export interface GalleryRequestParams {
  page: number;
  perPage: number;
  filter: 'all' | 'starred';
  search: string;
}

export interface GalleryResponse {
  items: GeneratedContent[];
  page: number;
  perPage: number;
  total: number;
}

export const fetchGallery = async ({
  page,
  perPage,
  filter,
  search,
}: GalleryRequestParams): Promise<GalleryResponse> => {
  const url = new URL(`${API_BASE}/gallery`);
  url.searchParams.set('page', String(page));
  url.searchParams.set('per_page', String(perPage));
  url.searchParams.set('filter', filter);
  if (search.trim()) {
    url.searchParams.set('search', search.trim());
  }

  const response = await fetch(url.toString(), { cache: 'no-store' });
  if (!response.ok) {
    throw new Error('Failed to load gallery');
  }
  const data: BackendGalleryPage = await response.json();
  return {
    items: data.items.map(toGalleryItem),
    page: data.page,
    perPage: data.per_page,
    total: data.total,
  };
};

export interface GenerationPayload {
  prompt: string;
  content_type: string;
  quantity: number;
  metadata?: Record<string, unknown>;
}

export const submitGeneration = async (
  payload: GenerationPayload,
): Promise<GeneratedContent[]> => {
  const response = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(errorBody || 'Generation failed');
  }

  const data: BackendGenerationResponse = await response.json();
  const timestamp = new Date().toISOString();

  return data.items.map((item, index) => {
    const assetIndex = index + 1;
    const assetId = `${data.run_id}-${assetIndex}`;
    const fileUrl = toAbsoluteUrl(`/api/files/${assetId}`);
    const previewUrl = item.preview ? toAbsoluteUrl(`/api/previews/${assetId}`) : undefined;
    return {
      id: assetId,
      runId: data.run_id,
      prompt: payload.prompt,
      timestamp,
      fileUrl,
      previewUrl,
      filename: item.metadata?.filename as string | undefined,
      contentType: item.content_type,
      sizeBytes: item.size_bytes,
      starred: false,
      metadata: {
        ...(item.metadata ?? {}),
        requestMetadata: payload.metadata ?? undefined,
      },
    };
  });
};

export const downloadAsset = (url: string, filename?: string) => {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename ?? url.split('/').pop() ?? 'generated-content.bin';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const fetchPromptSummaries = async (): Promise<PromptSummaryResponse[]> => {
  try {
    const response = await fetch(`${API_BASE}/prompts`, { cache: 'no-store' });
    if (!response.ok) {
      return [];
    }
    return (await response.json()) as PromptSummaryResponse[];
  } catch {
    return [];
  }
};

export const fetchPromptTemplate = async (
  identifier: string,
): Promise<{ prompt: string; description?: string }> => {
  const safeIdentifier = identifier.endsWith('.json') ? identifier : `${identifier}.json`;
  const response = await fetch(`${API_BASE}/prompts/${encodeURIComponent(safeIdentifier)}`, {
    cache: 'no-store',
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Failed to load template');
  }
  return (await response.json()) as { prompt: string; description?: string };
};

export const buildAssetUrl = toAbsoluteUrl;

export const toggleStarEntry = async (runId: string, starred: boolean): Promise<void> => {
  const response = await fetch(`${API_BASE}/gallery/${encodeURIComponent(runId)}/star`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ starred }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Failed to update star state');
  }
};

export const deleteGalleryEntry = async (runId: string): Promise<void> => {
  const response = await fetch(`${API_BASE}/gallery/${encodeURIComponent(runId)}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || 'Failed to delete gallery entry');
  }
};
