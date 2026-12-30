import cors from 'cors';
import express from 'express';
import fs from 'node:fs';
import multer from 'multer';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v4 as uuidv4 } from 'uuid';
import { runAiEdit } from './aiEditor.js';
import {
  BROLL_LIBRARY,
  CAPTION_STYLES,
  DEMO_PROJECTS,
  MOTION_GRAPHICS_PRESETS,
  SFX_LIBRARY,
} from './catalog.js';
import {
  detectSilences,
  exportClipWithFFmpeg,
  generateClipsForProject,
  probeVideo,
} from './videoProcessor.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');
const EXPORTS_DIR = path.join(ROOT_DIR, 'exports');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const SFX_DIR = path.join(PUBLIC_DIR, 'sfx');
const DEMOS_DIR = path.join(PUBLIC_DIR, 'demos');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(EXPORTS_DIR, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Static assets
app.use('/uploads', express.static(UPLOADS_DIR));
app.use('/exports', express.static(EXPORTS_DIR));
app.use('/sfx', express.static(SFX_DIR));
app.use('/demos', express.static(DEMOS_DIR));
app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets')));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '.mp4') || '.mp4';
    cb(null, `${Date.now()}-${uuidv4().slice(0, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 },
});

// In-memory project store (unlimited, zero credits)
const projects = new Map();

function normalizeQuery(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    unlimited: true,
    credits: 'infinite',
    watermark: false,
    projectsCount: projects.size,
  });
});

app.get('/api/catalog', (_req, res) => {
  res.json({
    sfx: SFX_LIBRARY,
    broll: BROLL_LIBRARY,
    motionGraphics: MOTION_GRAPHICS_PRESETS,
    captionStyles: CAPTION_STYLES,
    demos: DEMO_PROJECTS,
  });
});

app.get('/api/search/sfx', (req, res) => {
  const q = normalizeQuery(req.query.q);
  const category = normalizeQuery(req.query.category);
  const items = SFX_LIBRARY.filter((item) => {
    const matchCat = !category || category === 'todos' || normalizeQuery(item.category) === category;
    if (!matchCat) return false;
    if (!q) return true;
    const hay = normalizeQuery([item.name, item.category, item.description, ...(item.tags || [])].join(' '));
    return hay.includes(q);
  });
  res.json({ items });
});

app.get('/api/search/resources', (req, res) => {
  const q = normalizeQuery(req.query.q);
  const items = BROLL_LIBRARY.filter((item) => {
    if (!q) return true;
    const hay = normalizeQuery([item.title, item.category, item.description, ...(item.tags || [])].join(' '));
    return hay.includes(q);
  });
  res.json({ items });
});

app.get('/api/projects', (_req, res) => {
  res.json({ projects: Array.from(projects.values()).reverse() });
});

app.get('/api/projects/:id', (req, res) => {
  const project = projects.get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
  res.json({ project });
});

// Upload a real .mp4 and auto-generate viral clips
app.post('/api/upload', upload.single('video'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Sube un archivo .mp4 válido' });
    }
    const projectId = uuidv4();
    const videoPath = req.file.path;
    const videoUrl = `/uploads/${req.file.filename}`;
    const preferredAspect = req.body.aspectRatio || '9:16';
    const captionStyleId = req.body.captionStyleId || 'opus-gradient';
    const targetCount = Number(req.body.clipCount || 0);
    const customTranscript = req.body.transcript
      ? String(req.body.transcript)
          .split(/\n+/)
          .map((l) => l.trim())
          .filter(Boolean)
      : [];

    const meta = await probeVideo(videoPath);
    const silences = await detectSilences(videoPath, '-32dB', 0.42);
    const clips = await generateClipsForProject({
      projectId,
      videoPath,
      videoUrl,
      meta,
      silences,
      transcriptLines: customTranscript,
      exportsDir: EXPORTS_DIR,
      targetCount,
      preferredAspect,
      captionStyleId,
    });

    const project = {
      id: projectId,
      title: path.basename(req.file.originalname || 'Video sin título', path.extname(req.file.originalname || '')),
      sourcePath: videoPath,
      videoUrl,
      duration: meta.duration,
      width: meta.width,
      height: meta.height,
      sizeBytes: meta.sizeBytes,
      silences,
      clips,
      createdAt: new Date().toISOString(),
      isDemo: false,
      chatHistory: [
        {
          id: uuidv4(),
          role: 'assistant',
          text: `¡Listo! Procesé tu video (${meta.duration}s) con FFmpeg, detecté ${silences.length} silencios y generé ${clips.length} clips virales sin marca de agua. Selecciona cualquier clip y dime qué B-roll, motion graphics, sonidos o estilo de subtítulos quieres aplicar.`,
        },
      ],
    };

    projects.set(projectId, project);
    res.json({ project });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: 'No se pudo procesar el video: ' + (err.message || err) });
  }
});

// Create a project instantly from one of our real playable demo .mp4 videos
app.post('/api/demos/:demoId/start', async (req, res) => {
  try {
    const demo = DEMO_PROJECTS.find((d) => d.id === req.params.demoId);
    if (!demo) return res.status(404).json({ error: 'Demo no encontrada' });

    const videoPath = path.join(DEMOS_DIR, path.basename(demo.videoUrl));
    const projectId = uuidv4();
    const meta = await probeVideo(videoPath);
    const silences = await detectSilences(videoPath, '-32dB', 0.42);
    const clips = await generateClipsForProject({
      projectId,
      videoPath,
      videoUrl: demo.videoUrl,
      meta,
      silences,
      transcriptLines: demo.transcript,
      exportsDir: EXPORTS_DIR,
      targetCount: demo.clipsCount,
      preferredAspect: req.body?.aspectRatio || '9:16',
      captionStyleId: req.body?.captionStyleId || 'opus-gradient',
    });

    const project = {
      id: projectId,
      title: demo.title,
      sourcePath: videoPath,
      videoUrl: demo.videoUrl,
      thumbnail: demo.thumbnail,
      duration: meta.duration,
      width: meta.width,
      height: meta.height,
      sizeBytes: meta.sizeBytes,
      silences,
      clips,
      createdAt: new Date().toISOString(),
      isDemo: true,
      chatHistory: [
        {
          id: uuidv4(),
          role: 'assistant',
          text: `Proyecto demo "${demo.title}" listo. Detecté ${silences.length} silencios reales en el audio y creé ${clips.length} clips con subtítulos Opus Gradiente (blanco → verde → amarillo). Dime cómo quieres editar este clip.`,
        },
      ],
    };

    projects.set(projectId, project);
    res.json({ project });
  } catch (err) {
    console.error('Demo start error:', err);
    res.status(500).json({ error: 'No se pudo cargar la demo: ' + (err.message || err) });
  }
});

// Update clip state (manual edits, subtitles, timeline layers)
app.put('/api/projects/:projectId/clips/:clipId', (req, res) => {
  const project = projects.get(req.params.projectId);
  if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
  const idx = project.clips.findIndex((c) => c.id === req.params.clipId);
  if (idx === -1) return res.status(404).json({ error: 'Clip no encontrado' });
  project.clips[idx] = { ...project.clips[idx], ...req.body, id: req.params.clipId };
  res.json({ clip: project.clips[idx] });
});

// Natural language AI post-editing endpoint
app.post('/api/projects/:projectId/clips/:clipId/ai-edit', (req, res) => {
  const project = projects.get(req.params.projectId);
  if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
  const idx = project.clips.findIndex((c) => c.id === req.params.clipId);
  if (idx === -1) return res.status(404).json({ error: 'Clip no encontrado' });

  const { prompt } = req.body || {};
  if (!prompt || !String(prompt).trim()) {
    return res.status(400).json({ error: 'Escribe una instrucción para la IA' });
  }

  const result = runAiEdit(project.clips[idx], prompt);
  project.clips[idx] = result.clip;

  const userMsg = { id: uuidv4(), role: 'user', text: String(prompt).trim() };
  const aiMsg = { id: uuidv4(), role: 'assistant', text: result.reply, actions: result.actions };
  project.chatHistory = [...(project.chatHistory || []), userMsg, aiMsg];

  res.json({
    clip: result.clip,
    reply: result.reply,
    actions: result.actions,
    chatHistory: project.chatHistory,
  });
});

// Export watermark-free MP4 via FFmpeg
app.post('/api/projects/:projectId/clips/:clipId/export', async (req, res) => {
  try {
    const project = projects.get(req.params.projectId);
    if (!project) return res.status(404).json({ error: 'Proyecto no encontrado' });
    const idx = project.clips.findIndex((c) => c.id === req.params.clipId);
    if (idx === -1) return res.status(404).json({ error: 'Clip no encontrado' });

    const clip = req.body?.clip ? { ...project.clips[idx], ...req.body.clip } : project.clips[idx];
    project.clips[idx] = clip;

    const outName = `clipglass_${clip.id.slice(0, 8)}_${Date.now()}.mp4`;
    const outPath = path.join(EXPORTS_DIR, outName);

    const exported = await exportClipWithFFmpeg({
      sourcePath: project.sourcePath,
      clip,
      outputPath: outPath,
      sfxDir: SFX_DIR,
    });

    const downloadUrl = `/exports/${outName}`;
    project.clips[idx].exportUrl = downloadUrl;

    res.json({
      url: downloadUrl,
      filename: outName,
      ...exported,
      watermark: false,
    });
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Error al exportar MP4: ' + (err.message || err) });
  }
});

// Serve built frontend in production if dist/ exists
const distDir = path.join(ROOT_DIR, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/exports')) {
      return next();
    }
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 3001);
app.listen(PORT, '0.0.0.0', () => {
  console.log(`ClipGlass API + FFmpeg server listening on http://localhost:${PORT}`);
});
