export interface GeneratedContent {
  id: string;
  runId: string;
  prompt: string;
  timestamp: string;
  fileUrl: string;
  previewUrl?: string;
  filename?: string;
  contentType: string;
  sizeBytes: number;
  starred: boolean;
  metadata: Record<string, unknown>;
}

export interface PromptTemplate {
  id: string;
  name: string;
  description?: string;
  prompt: string;
}

export interface GalleryFilters {
  search: string;
  filter: 'all' | 'starred';
  page: number;
  pageSize: number;
}

export interface GenerationFormState {
  prompt: string;
  contentType: string;
  quantity: number;
  metadataText: string;
}
