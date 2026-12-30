import type { BrollItem, CatalogResponse, ClipItem, Project, SfxItem } from '../types';
import {
  assetUrl,
  createStaticDemoProject,
  createStaticProjectFromFile,
  exportClipInBrowser,
  getStaticCatalog,
  getStaticProjects,
  runStaticAiEdit,
  STATIC_BROLL_LIBRARY,
  STATIC_SFX_LIBRARY,
  updateStaticClip,
} from './staticEngine';

const FORCE_STATIC =
  import.meta.env.VITE_STATIC_MODE === 'true' ||
  (typeof window !== 'undefined' && window.location.hostname.endsWith('github.io'));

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

export { assetUrl };

export async function fetchCatalog(): Promise<CatalogResponse> {
  if (FORCE_STATIC) return getStaticCatalog();
  try {
    const res = await fetch('/api/catalog');
    return await parseJsonSafe(res, 'Error al cargar el catálogo');
  } catch {
    return getStaticCatalog();
  }
}

export async function fetchProjects(): Promise<Project[]> {
  if (FORCE_STATIC) return getStaticProjects();
  try {
    const res = await fetch('/api/projects');
    const data = await parseJsonSafe(res, 'Error al cargar proyectos');
    return data.projects || [];
  } catch {
    return getStaticProjects();
  }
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
  if (FORCE_STATIC) return createStaticProjectFromFile(file, options);
  try {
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
  } catch {
    return createStaticProjectFromFile(file, options);
  }
}

export async function startDemoProject(
  demoId: string,
  options: { aspectRatio?: string; captionStyleId?: string } = {},
): Promise<Project> {
  if (FORCE_STATIC) return createStaticDemoProject(demoId, options);
  try {
    const res = await fetch(`/api/demos/${demoId}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(options),
    });
    const data = await parseJsonSafe(res, 'No se pudo iniciar la demo');
    return data.project;
  } catch {
    return createStaticDemoProject(demoId, options);
  }
}

export async function saveClipUpdate(
  projectId: string,
  clipId: string,
  patch: Partial<ClipItem>,
): Promise<ClipItem> {
  if (FORCE_STATIC) return updateStaticClip(projectId, clipId, patch);
  try {
    const res = await fetch(`/api/projects/${projectId}/clips/${clipId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = await parseJsonSafe(res, 'No se pudo guardar el clip');
    return data.clip;
  } catch {
    return updateStaticClip(projectId, clipId, patch);
  }
}

export async function sendAiEditPrompt(
  projectId: string,
  clipId: string,
  prompt: string,
) {
  if (FORCE_STATIC) return runStaticAiEdit(projectId, clipId, prompt);
  try {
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
  } catch {
    return runStaticAiEdit(projectId, clipId, prompt);
  }
}

export async function exportClipMp4(projectId: string, clipId: string, clip?: ClipItem) {
  if (FORCE_STATIC && clip) return exportClipInBrowser(clip);
  try {
    const res = await fetch(`/api/projects/${projectId}/clips/${clipId}/export`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clip }),
    });
    const data = await parseJsonSafe(res, 'Error al exportar MP4');
    return data as { url: string; filename: string; sizeBytes: number; width: number; height: number };
  } catch {
    if (!clip) throw new Error('No se pudo exportar');
    return exportClipInBrowser(clip);
  }
}

export async function searchSfx(q: string, category = 'todos'): Promise<SfxItem[]> {
  if (FORCE_STATIC) {
    const qq = q.toLowerCase();
    return STATIC_SFX_LIBRARY.filter((i) => (category === 'todos' || i.category === category) && (!qq || i.name.toLowerCase().includes(qq)));
  }
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  const res = await fetch(`/api/search/sfx?${params.toString()}`);
  const data = await res.json();
  return data.items || [];
}

export async function searchResources(q: string): Promise<BrollItem[]> {
  if (FORCE_STATIC) {
    const qq = q.toLowerCase();
    return STATIC_BROLL_LIBRARY.filter((i) => !qq || i.title.toLowerCase().includes(qq));
  }
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  const res = await fetch(`/api/search/resources?${params.toString()}`);
  const data = await res.json();
  return data.items || [];
}
