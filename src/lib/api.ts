import type { BrollItem, CatalogResponse, ClipItem, Project, SfxItem } from '../types';

async function parseJsonSafe(res: Response, fallbackError: string) {
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error((data && data.error) || text || fallbackError);
  }
  if (!data) throw new Error(fallbackError);
  return data;
}

export async function fetchCatalog(): Promise<CatalogResponse> {
  const res = await fetch('/api/catalog');
  return parseJsonSafe(res, 'Error al cargar el catálogo');
}

export async function fetchProjects(): Promise<Project[]> {
  const res = await fetch('/api/projects');
  const data = await parseJsonSafe(res, 'Error al cargar proyectos');
  return data.projects || [];
}

export async function uploadVideoFile(
  file: File,
  options: {
    aspectRatio?: string;
    captionStyleId?: string;
    clipCount?: number;
    transcript?: string;
  } = {},
): Promise<Project> {
  const form = new FormData();
  form.append('video', file);
  if (options.aspectRatio) form.append('aspectRatio', options.aspectRatio);
  if (options.captionStyleId) form.append('captionStyleId', options.captionStyleId);
  if (options.clipCount) form.append('clipCount', String(options.clipCount));
  if (options.transcript) form.append('transcript', options.transcript);

  const res = await fetch('/api/upload', {
    method: 'POST',
    body: form,
  });
  const data = await parseJsonSafe(res, 'No se pudo procesar el video');
  return data.project;
}

export async function startDemoProject(
  demoId: string,
  options: { aspectRatio?: string; captionStyleId?: string } = {},
): Promise<Project> {
  const res = await fetch(`/api/demos/${demoId}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(options),
  });
  const data = await parseJsonSafe(res, 'No se pudo iniciar la demo');
  return data.project;
}

export async function saveClipUpdate(
  projectId: string,
  clipId: string,
  patch: Partial<ClipItem>,
): Promise<ClipItem> {
  const res = await fetch(`/api/projects/${projectId}/clips/${clipId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  const data = await parseJsonSafe(res, 'No se pudo guardar el clip');
  return data.clip;
}

export async function sendAiEditPrompt(
  projectId: string,
  clipId: string,
  prompt: string,
) {
  const res = await fetch(`/api/projects/${projectId}/clips/${clipId}/ai-edit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
  });
  const data = await parseJsonSafe(res, 'No se pudo ejecutar la edición IA');
  return data as {
    clip: ClipItem;
    reply: string;
    actions: { type: string; label: string }[];
    chatHistory: Project['chatHistory'];
  };
}

export async function exportClipMp4(projectId: string, clipId: string, clip?: ClipItem) {
  const res = await fetch(`/api/projects/${projectId}/clips/${clipId}/export`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ clip }),
  });
  const data = await parseJsonSafe(res, 'Error al exportar MP4');
  return data as { url: string; filename: string; sizeBytes: number; width: number; height: number };
}

export async function searchSfx(q: string, category = 'todos'): Promise<SfxItem[]> {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  const res = await fetch(`/api/search/sfx?${params.toString()}`);
  const data = await res.json();
  return data.items || [];
}

export async function searchResources(q: string): Promise<BrollItem[]> {
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  const res = await fetch(`/api/search/resources?${params.toString()}`);
  const data = await res.json();
  return data.items || [];
}
