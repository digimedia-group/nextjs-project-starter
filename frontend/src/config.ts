export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://127.0.0.1:8002";

export const HEALTH_ENDPOINT = `${API_BASE}/health`;
