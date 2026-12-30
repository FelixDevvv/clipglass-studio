import type {
  BrollItem,
  CaptionStyle,
  CatalogResponse,
  ClipItem,
  DemoProject,
  MotionPreset,
  Project,
  SfxItem,
  SilenceRange,
} from '../types';

export function assetUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:') || path.startsWith('data:')) {
    return path;
  }
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

function makeId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const STATIC_SFX_LIBRARY: SfxItem[] = [
  { id: 'whoosh', name: 'Whoosh Cinemático', category: 'Transiciones', duration: 0.65, url: assetUrl('/sfx/whoosh.wav'), tags: ['whoosh', 'transicion', 'movimiento', 'broll', 'aire', 'cambio'], description: 'Transición suave con aire para cambios de escena y B-roll.', energy: 0.7, color: '#34d399' },
  { id: 'swoosh-fast', name: 'Swoosh Rápido', category: 'Transiciones', duration: 0.35, url: assetUrl('/sfx/swoosh-fast.wav'), tags: ['swoosh', 'rapido', 'corte', 'zoom', 'swipe'], description: 'Corte veloz ideal para zoom punch-ins y textos rápidos.', energy: 0.85, color: '#4ade80' },
  { id: 'pop', name: 'Pop Cristalino', category: 'UI & Énfasis', duration: 0.14, url: assetUrl('/sfx/pop.wav'), tags: ['pop', 'burbuja', 'texto', 'sticker', 'icono', 'aparecer'], description: 'Efecto pop limpio cuando aparece un texto o gráfico.', energy: 0.55, color: '#fde047' },
  { id: 'ding', name: 'Ding Campana', category: 'UI & Énfasis', duration: 0.9, url: assetUrl('/sfx/ding.wav'), tags: ['ding', 'campana', 'idea', 'acierto', 'punto', 'clave'], description: 'Ideal para resaltar un consejo clave o revelación.', energy: 0.65, color: '#facc15' },
  { id: 'bass-drop', name: 'Bass Drop Viral', category: 'Impacto', duration: 1.15, url: assetUrl('/sfx/bass-drop.wav'), tags: ['bass', 'drop', 'grave', 'impacto', 'gancho', 'hook'], description: 'Caída de sub-graves potente para abrir un hook viral.', energy: 0.95, color: '#fb923c' },
  { id: 'riser', name: 'Riser Tensión', category: 'Tensión', duration: 1.6, url: assetUrl('/sfx/riser.wav'), tags: ['riser', 'subida', 'tension', 'suspenso', 'anticipo', 'build'], description: 'Subida progresiva que retiene la atención antes del clímax.', energy: 0.88, color: '#38bdf8' },
  { id: 'camera-shutter', name: 'Obturador Cámara', category: 'Realistas', duration: 0.22, url: assetUrl('/sfx/camera-shutter.wav'), tags: ['camara', 'foto', 'flash', 'captura', 'snapshot', 'shutter'], description: 'Click fotográfico para freeze frames o capturas.', energy: 0.6, color: '#e2e8f0' },
  { id: 'glass-chime', name: 'Cristal iPhone', category: 'UI & Énfasis', duration: 1.2, url: assetUrl('/sfx/glass-chime.wav'), tags: ['cristal', 'glass', 'chime', 'lujo', 'elegante', 'apple'], description: 'Arpegio de cristal delicado y moderno estilo iOS.', energy: 0.45, color: '#a7f3d0' },
  { id: 'sub-boom', name: 'Sub Boom Cine', category: 'Impacto', duration: 1.0, url: assetUrl('/sfx/sub-boom.wav'), tags: ['boom', 'golpe', 'cine', 'dramatico', 'revelacion', 'trailer'], description: 'Golpe grave cinematográfico para momentos épicos.', energy: 0.92, color: '#f87171' },
  { id: 'glitch', name: 'Glitch Digital', category: 'Tecnología', duration: 0.28, url: assetUrl('/sfx/glitch.wav'), tags: ['glitch', 'error', 'tech', 'ia', 'digital', 'cyber'], description: 'Interferencia digital ideal para contenido de IA y gaming.', energy: 0.8, color: '#22d3ee' },
  { id: 'typewriter', name: 'Tecla Mecánica', category: 'Tecnología', duration: 0.09, url: assetUrl('/sfx/typewriter.wav'), tags: ['tecla', 'typing', 'escribir', 'codigo', 'maquina'], description: 'Click táctil para títulos con efecto máquina de escribir.', energy: 0.4, color: '#cbd5e1' },
  { id: 'notification', name: 'Notificación Glass', category: 'UI & Énfasis', duration: 0.65, url: assetUrl('/sfx/notification.wav'), tags: ['notificacion', 'alerta', 'ping', 'mensaje', 'celular'], description: 'Doble tono moderno perfecto para pop-ups y métricas.', energy: 0.58, color: '#60a5fa' },
  { id: 'cash', name: 'Caja Registradora', category: 'Éxito', duration: 0.95, url: assetUrl('/sfx/cash.wav'), tags: ['dinero', 'cash', 'ventas', 'finanzas', 'negocio', 'exito'], description: 'Campana brillante para hablar de ingresos y dinero.', energy: 0.72, color: '#4ade80' },
  { id: 'heartbeat', name: 'Latido Tensión', category: 'Tensión', duration: 0.85, url: assetUrl('/sfx/heartbeat.wav'), tags: ['latido', 'corazon', 'miedo', 'suspenso', 'secreto'], description: 'Pulso grave que genera intriga inmediata.', energy: 0.68, color: '#fb7185' },
  { id: 'sparkle', name: 'Destello Mágico', category: 'Éxito', duration: 1.1, url: assetUrl('/sfx/sparkle.wav'), tags: ['brillo', 'magia', 'sparkle', 'transformacion', 'antes', 'despues'], description: 'Cascada luminosa para revelar un resultado increíble.', energy: 0.62, color: '#fef08a' },
  { id: 'impact-hit', name: 'Golpe Impacto', category: 'Impacto', duration: 0.55, url: assetUrl('/sfx/impact-hit.wav'), tags: ['golpe', 'hit', 'puñetazo', 'dato', 'choque', 'fuerte'], description: 'Golpe seco para enfatizar una frase contundente.', energy: 0.94, color: '#f59e0b' },
  { id: 'soft-sweep', name: 'Barrido Suave', category: 'Transiciones', duration: 0.8, url: assetUrl('/sfx/soft-sweep.wav'), tags: ['barrido', 'suave', 'editorial', 'podcast', 'fade'], description: 'Barrido cálido y discreto para podcasts y entrevistas.', energy: 0.42, color: '#94a3b8' },
  { id: 'vinyl-stop', name: 'Freno Vinilo', category: 'Realistas', duration: 0.75, url: assetUrl('/sfx/vinyl-stop.wav'), tags: ['vinilo', 'freno', 'stop', 'pausa', 'comedia', 'error'], description: 'Detención abrupta perfecta para giros cómicos o errores.', energy: 0.76, color: '#e879f9' },
];

export const STATIC_BROLL_LIBRARY: BrollItem[] = [
  { id: 'broll-tech-prisms', title: 'Prismas IA Cristal', category: 'Tecnología', type: 'image', url: assetUrl('/assets/broll_tech.jpg'), tags: ['ia', 'tecnologia', 'futuro', 'cristal', 'abstracto', 'digital', 'inteligencia artificial'], accent: '#22c55e', description: 'Visual vertical de prismas de cristal y filamentos esmeralda.' },
  { id: 'broll-podcast-studio', title: 'Estudio Podcast Cine', category: 'Creadores', type: 'image', url: assetUrl('/assets/demo_podcast.jpg'), tags: ['podcast', 'microfono', 'estudio', 'entrevista', 'charla', 'creadores'], accent: '#f59e0b', description: 'Escena cinematográfica de podcast profesional con iluminación cálida.' },
  { id: 'broll-gaming-desk', title: 'Setup Streaming Pro', category: 'Gaming', type: 'image', url: assetUrl('/assets/demo_gaming.jpg'), tags: ['gaming', 'setup', 'monitor', 'streaming', 'escritorio', 'pc', 'tech'], accent: '#4ade80', description: 'Escritorio minimalista de streaming con luz ambiental verde y blanca.' },
  { id: 'broll-shader-chart', title: 'Gráfica Crecimiento +340%', category: 'Finanzas', type: 'procedural', shader: 'growth-chart', url: assetUrl('/assets/broll_tech.jpg'), tags: ['finanzas', 'dinero', 'grafica', 'crecimiento', 'ventas', 'negocio', 'estadistica'], accent: '#22c55e', description: 'Motion B-roll animado con curva ascendente verde y brillo de cristal.' },
  { id: 'broll-shader-code', title: 'Flujo de Código IA', category: 'Tecnología', type: 'procedural', shader: 'code-stream', url: assetUrl('/assets/demo_gaming.jpg'), tags: ['codigo', 'programacion', 'ia', 'software', 'app', 'developer'], accent: '#38bdf8', description: 'Escena animada con líneas de código luminosas y desenfoque de fondo.' },
  { id: 'broll-shader-pulse', title: 'Onda Sonora Viral', category: 'Audio', type: 'procedural', shader: 'audio-waves', url: assetUrl('/assets/demo_podcast.jpg'), tags: ['audio', 'voz', 'podcast', 'musica', 'onda', 'ritmo'], accent: '#facc15', description: 'Espectro visual en cristal líquido sincronizado con el ritmo del clip.' },
  { id: 'broll-shader-spotlight', title: 'Enfoque Cinematográfico', category: 'Cine', type: 'procedural', shader: 'light-leaks', url: assetUrl('/assets/broll_tech.jpg'), tags: ['cine', 'luz', 'flare', 'emocion', 'historia', 'dramatico'], accent: '#fde047', description: 'Destellos de luz cálida y esmeralda para enfatizar transiciones.' },
];

export const STATIC_MOTION_PRESETS: MotionPreset[] = [
  { id: 'kinetic-title', name: 'Título Kinético Glass', type: 'title-card', category: 'Títulos', description: 'Titular grande con entrada elástica sobre cápsula de cristal líquido.', defaultTitle: 'EL SECRETO QUE NADIE CUENTA', defaultSubtitle: 'Dato clave · 2026' },
  { id: 'lower-third', name: 'Lower Third Elegante', type: 'lower-third', category: 'Identidad', description: 'Rótulo inferior estilo Apple TV con nombre o concepto destacado.', defaultTitle: 'Paso #1: Retención', defaultSubtitle: 'Capta los primeros 3 segundos' },
  { id: 'stat-counter', name: 'Contador Viral +10x', type: 'stat-badge', category: 'Datos', description: 'Tarjeta numérica flotante ideal para métricas, dinero o porcentajes.', defaultTitle: '+340%', defaultSubtitle: 'Alcance orgánico promedio' },
  { id: 'hook-banner', name: 'Gancho Superior Hook', type: 'hook-banner', category: 'Retención', description: 'Banner limpio en la parte superior para detener el scroll.', defaultTitle: 'MIRA ESTO ANTES DE SUBIR', defaultSubtitle: 'Viral Hook' },
  { id: 'cta-pill', name: 'Botón CTA Flotante', type: 'cta-pill', category: 'Conversión', description: 'Cápsula animada de llamada a la acción para comentarios o guardar.', defaultTitle: 'Guarda este clip →', defaultSubtitle: 'Compártelo con tu equipo' },
  { id: 'zoom-punch', name: 'Zoom Punch-In 1.18x', type: 'zoom-punch', category: 'Cámara', description: 'Acercamiento dinámico suave para romper la monotonía visual.', defaultTitle: 'Zoom 1.18x', defaultSubtitle: 'Dinamismo de cámara' },
  { id: 'progress-bar', name: 'Barra de Progreso Glass', type: 'progress-bar', category: 'Retención', description: 'Línea degradada verde-amarillo que muestra el progreso del clip.', defaultTitle: 'Progreso activo', defaultSubtitle: 'Retención visual' },
  { id: 'emoji-burst', name: 'Sticker Reacción Flotante', type: 'emoji-burst', category: 'Énfasis', description: 'Icono o emoji grande con rebote sutil sincronizado con el impacto.', defaultTitle: '🔥', defaultSubtitle: 'Momento viral' },
];

export const STATIC_CAPTION_STYLES: CaptionStyle[] = [
  { id: 'opus-gradient', name: 'Opus Gradiente', badge: 'Favorito', description: 'Blanco degradado en espera, Verde degradado en la palabra actual y Amarillo degradado en la anterior.', fontFamily: 'Montserrat', uppercase: true, wordsPerLine: 4, activeBg: 'none', strokeWidth: 4, colors: { futureTop: '#FFFFFF', futureBottom: '#DCE7F3', activeTop: '#86EFAC', activeBottom: '#16A34A', prevTop: '#FEF08A', prevBottom: '#EAB308' } },
  { id: 'opus-glass-pill', name: 'Opus Liquid Glass', badge: 'iPhone', description: 'El mismo degradado blanco/verde/amarillo dentro de una cápsula de cristal translúcido estilo iOS.', fontFamily: 'Inter', uppercase: false, wordsPerLine: 4, activeBg: 'glass', strokeWidth: 1, colors: { futureTop: '#FFFFFF', futureBottom: '#E2E8F0', activeTop: '#86EFAC', activeBottom: '#22C55E', prevTop: '#FEF9C3', prevBottom: '#FACC15' } },
  { id: 'hormozi-bold', name: 'Hormozi Alto Impacto', badge: 'Viral', description: 'Tipografía gigante con borde negro grueso, rebote energético y énfasis en amarillo y verde.', fontFamily: 'Montserrat', uppercase: true, wordsPerLine: 3, activeBg: 'none', strokeWidth: 6, colors: { futureTop: '#FFFFFF', futureBottom: '#F1F5F9', activeTop: '#4ADE80', activeBottom: '#15803D', prevTop: '#FDE047', prevBottom: '#CA8A04' } },
  { id: 'karaoke-box', name: 'Karaoke Cápsula', badge: 'Clásico', description: 'La palabra actual aparece dentro de una caja verde vibrante con transición suave.', fontFamily: 'Space Grotesk', uppercase: true, wordsPerLine: 4, activeBg: 'box', strokeWidth: 2, colors: { futureTop: '#FFFFFF', futureBottom: '#E5E7EB', activeTop: '#052E16', activeBottom: '#052E16', prevTop: '#FEF08A', prevBottom: '#EAB308' } },
  { id: 'neon-mint', name: 'Menta Neon Glow', badge: 'Pro', description: 'Resplandor sutil esmeralda y limón ideal para gaming, tech y clips nocturnos.', fontFamily: 'Space Grotesk', uppercase: false, wordsPerLine: 4, activeBg: 'glow', strokeWidth: 3, colors: { futureTop: '#F8FAFC', futureBottom: '#CBD5E1', activeTop: '#A7F3D0', activeBottom: '#10B981', prevTop: '#FEF08A', prevBottom: '#F59E0B' } },
  { id: 'minimal-editorial', name: 'Editorial Minimal', badge: 'Limpio', description: 'Diseño discreto, elegante y legible para entrevistas, documentales y podcasts.', fontFamily: 'Inter', uppercase: false, wordsPerLine: 5, activeBg: 'soft-bar', strokeWidth: 0, colors: { futureTop: '#FFFFFF', futureBottom: '#E2E8F0', activeTop: '#BBF7D0', activeBottom: '#22C55E', prevTop: '#FEF08A', prevBottom: '#EAB308' } },
];

export const STATIC_DEMOS: (DemoProject & { transcript: string[]; silences: SilenceRange[] })[] = [
  {
    id: 'demo-podcast-ia',
    title: 'Podcast: Cómo la IA multiplica tu alcance 10x',
    category: 'Podcast & Negocios',
    videoUrl: assetUrl('/demos/podcast_ia.mp4'),
    thumbnail: assetUrl('/assets/demo_podcast.jpg'),
    duration: 26,
    clipsCount: 3,
    description: 'Conversación real con silencios detectables listos para cortar y editar con subtítulos Opus.',
    silences: [{ start: 5.8, end: 7.1 }, { start: 13.4, end: 14.8 }, { start: 20.2, end: 21.5 }],
    transcript: [
      'El error más grande que cometen los creadores es publicar videos largos sin un gancho claro en los primeros tres segundos.',
      'Cuando activas el corte inteligente y quitas los silencios automáticamente la retención sube más de un sesenta por ciento.',
      'Por eso necesitas subtítulos dinámicos con verde brillante en la palabra exacta y amarillo en la anterior para atrapar la mirada.',
    ],
  },
  {
    id: 'demo-gaming-setup',
    title: 'Setup Streaming & Directos de Gaming 2026',
    category: 'Gaming & Tech',
    videoUrl: assetUrl('/demos/gaming_setup.mp4'),
    thumbnail: assetUrl('/assets/demo_gaming.jpg'),
    duration: 24,
    clipsCount: 3,
    description: 'Clip de escritorio pro ideal para probar zoom punch-ins, glitch digital y subtítulos Hormozi.',
    silences: [{ start: 4.9, end: 6.2 }, { start: 12.1, end: 13.5 }, { start: 18.6, end: 19.8 }],
    transcript: [
      'Esta configuración de escritorio minimalista está pensada para grabar clips verticales con calidad de cine desde casa.',
      'Un buen audio limpio y transiciones rápidas con swoosh hacen que cualquier jugada parezca una producción viral.',
      'Cuando mezclas subtítulos animados con un bass drop al principio tu audiencia se queda hasta el último segundo del video.',
    ],
  },
  {
    id: 'demo-tech-futuro',
    title: 'El Futuro de la Edición con Cristal Líquido',
    category: 'Innovación & Diseño',
    videoUrl: assetUrl('/demos/tech_futuro.mp4'),
    thumbnail: assetUrl('/assets/broll_tech.jpg'),
    duration: 22,
    clipsCount: 2,
    description: 'Visual futurista de prismas IA con ritmo pausado para experimentar con B-roll y motion graphics.',
    silences: [{ start: 6.0, end: 7.2 }, { start: 14.5, end: 15.9 }],
    transcript: [
      'Imagina darle un solo archivo MP4 a tu navegador y recibir al instante varios clips listos para TikTok Reels y Shorts.',
      'Sin créditos que se agotan nunca sin pagar por minuto procesado y totalmente libre de marcas de agua molestas.',
    ],
  },
];

const HOOK_TITLES = [
  'El secreto que dispara tu retención',
  'La clave para viralizar en 3 segundos',
  'Por qué la mayoría pierde audiencia aquí',
  'Cómo editar clips 10x más rápido con IA',
  'El truco que usan los creadores top',
  'Producción cinematográfica sin límites',
];

const DEFAULT_LINES = [
  'Este momento tiene el gancho perfecto para detener el scroll en los primeros tres segundos de reproducción.',
  'Cuando eliminas los silencios automáticamente el ritmo se vuelve mucho más dinámico y la audiencia se queda hasta el final.',
  'Con subtítulos animados en blanco verde y amarillo cada palabra clave destaca sin esfuerzo en TikTok Reels y Shorts.',
  'Añade B roll de cristal líquido y efectos de sonido whoosh para elevar la producción al nivel de un editor profesional.',
];

const localProjects = new Map<string, Project>();

export function getStaticCatalog(): CatalogResponse {
  return {
    sfx: STATIC_SFX_LIBRARY,
    broll: STATIC_BROLL_LIBRARY,
    motionGraphics: STATIC_MOTION_PRESETS,
    captionStyles: STATIC_CAPTION_STYLES,
    demos: STATIC_DEMOS,
  };
}

export function getStaticProjects(): Project[] {
  return Array.from(localProjects.values()).reverse();
}

function buildWords(text: string, duration: number) {
  const raw = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const usable = Math.max(1.5, duration - 0.35);
  const step = usable / Math.max(1, raw.length);
  return raw.map((word, idx) => ({
    id: `w-${idx}`,
    word,
    start: Number((0.15 + idx * step).toFixed(2)),
    end: Number((0.15 + (idx + 1) * step).toFixed(2)),
  }));
}

async function probeVideoMeta(url: string): Promise<{ duration: number; width: number; height: number }> {
  return new Promise((resolve) => {
    const vid = document.createElement('video');
    vid.preload = 'metadata';
    vid.src = url;
    vid.onloadedmetadata = () => {
      resolve({
        duration: Number((vid.duration || 18).toFixed(2)),
        width: vid.videoWidth || 1280,
        height: vid.videoHeight || 720,
      });
    };
    vid.onerror = () => resolve({ duration: 18, width: 1280, height: 720 });
  });
}

async function detectSilencesInBrowser(file: File, threshold = 0.018, minSec = 0.45): Promise<SilenceRange[]> {
  try {
    const buf = await file.arrayBuffer();
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return [];
    const ctx = new AudioCtx();
    const decoded = await ctx.decodeAudioData(buf);
    const data = decoded.getChannelData(0);
    const sr = decoded.sampleRate;
    const win = Math.floor(sr * 0.08);
    const silences: SilenceRange[] = [];
    let sStart: number | null = null;
    for (let i = 0; i < data.length; i += win) {
      let sum = 0;
      const end = Math.min(data.length, i + win);
      for (let j = i; j < end; j++) sum += data[j] * data[j];
      const rms = Math.sqrt(sum / Math.max(1, end - i));
      const t = i / sr;
      if (rms < threshold) {
        if (sStart === null) sStart = t;
      } else if (sStart !== null) {
        if (t - sStart >= minSec) {
          silences.push({ start: Number(sStart.toFixed(2)), end: Number(t.toFixed(2)) });
        }
        sStart = null;
      }
    }
    ctx.close().catch(() => {});
    return silences.slice(0, 20);
  } catch {
    return [];
  }
}

function buildClips(
  videoUrl: string,
  thumbnail: string,
  duration: number,
  silences: SilenceRange[],
  transcriptLines: string[],
  targetCount: number,
  aspectRatio: '9:16' | '16:9' | '1:1',
  captionStyleId: string,
): ClipItem[] {
  const numClips = targetCount > 0 ? targetCount : Math.max(2, Math.min(6, Math.round(duration / 8)));
  const segLen = Number((duration / numClips).toFixed(2));
  const lines = transcriptLines.length > 0 ? transcriptLines : DEFAULT_LINES;

  return Array.from({ length: numClips }).map((_, i) => {
    const startTime = Number((i * segLen).toFixed(2));
    const endTime = Number((i === numClips - 1 ? duration : (i + 1) * segLen).toFixed(2));
    const clipDur = Number(Math.max(2.5, endTime - startTime).toFixed(2));
    const clipSilences = silences
      .filter((s) => s.end > startTime + 0.2 && s.start < endTime - 0.2)
      .map((s) => ({
        start: Number(Math.max(0, s.start - startTime).toFixed(2)),
        end: Number(Math.min(clipDur, s.end - startTime).toFixed(2)),
      }))
      .filter((s) => s.end - s.start >= 0.35);

    const text = lines[i % lines.length];
    const score = Math.min(99, 86 + ((i * 7 + Math.round(duration)) % 13));

    return {
      id: makeId('clip'),
      index: i + 1,
      title: HOOK_TITLES[i % HOOK_TITLES.length],
      hookSummary: text.slice(0, 92) + (text.length > 92 ? '…' : ''),
      viralScore: score,
      hookScore: Math.min(99, score - 1 + (i % 3)),
      flowScore: Math.min(98, 84 + ((i * 5) % 14)),
      startTime,
      endTime,
      duration: clipDur,
      thumbnail,
      videoUrl,
      aspectRatio,
      removeSilences: true,
      silences: clipSilences,
      colorGrade: 'natural',
      words: buildWords(text, clipDur),
      captionSettings: {
        styleId: captionStyleId || 'opus-gradient',
        fontSize: 42,
        position: 'bottom',
        uppercase: captionStyleId === 'opus-gradient' || captionStyleId === 'hormozi-bold' || captionStyleId === 'karaoke-box',
        wordsPerLine: captionStyleId === 'hormozi-bold' ? 3 : 4,
        animation: 'pop',
      },
      brolls: [],
      motionGraphics: [
        {
          id: makeId('mg'),
          presetId: 'progress-bar',
          type: 'progress-bar',
          title: 'Progreso activo',
          subtitle: '',
          startTime: 0,
          endTime: clipDur,
          accent: '#22c55e',
        },
      ],
      sfxTracks: [],
      exportUrl: null,
    };
  });
}

export async function createStaticProjectFromFile(
  file: File,
  options: { aspectRatio?: string; captionStyleId?: string; clipCount?: number; transcript?: string } = {},
): Promise<Project> {
  const videoUrl = URL.createObjectURL(file);
  const meta = await probeVideoMeta(videoUrl);
  const silences = await detectSilencesInBrowser(file);
  const lines = options.transcript
    ? options.transcript.split(/\n+/).map((l) => l.trim()).filter(Boolean)
    : [];

  const clips = buildClips(
    videoUrl,
    assetUrl('/assets/demo_podcast.jpg'),
    meta.duration,
    silences,
    lines,
    Number(options.clipCount || 0),
    (options.aspectRatio as any) || '9:16',
    options.captionStyleId || 'opus-gradient',
  );

  const project: Project = {
    id: makeId('proj'),
    title: file.name.replace(/\.[^.]+$/, ''),
    videoUrl,
    thumbnail: assetUrl('/assets/demo_podcast.jpg'),
    duration: meta.duration,
    width: meta.width,
    height: meta.height,
    sizeBytes: file.size,
    silences,
    clips,
    createdAt: new Date().toISOString(),
    isDemo: false,
    chatHistory: [
      {
        id: makeId('msg'),
        role: 'assistant',
        text: `¡Listo! Analicé tu video (${meta.duration}s) directamente en el navegador, detecté ${silences.length} silencios reales y generé ${clips.length} clips sin marca de agua ni créditos. Dime qué B-Roll, motion graphics, sonidos o estilo de subtítulos quieres aplicar.`,
      },
    ],
  };

  localProjects.set(project.id, project);
  return project;
}

export function createStaticDemoProject(
  demoId: string,
  options: { aspectRatio?: string; captionStyleId?: string } = {},
): Project {
  const demo = STATIC_DEMOS.find((d) => d.id === demoId) || STATIC_DEMOS[0];
  const clips = buildClips(
    demo.videoUrl,
    demo.thumbnail,
    demo.duration,
    demo.silences,
    demo.transcript,
    demo.clipsCount,
    (options.aspectRatio as any) || '9:16',
    options.captionStyleId || 'opus-gradient',
  );

  const project: Project = {
    id: makeId('proj'),
    title: demo.title,
    videoUrl: demo.videoUrl,
    thumbnail: demo.thumbnail,
    duration: demo.duration,
    width: 1280,
    height: 720,
    sizeBytes: 1200000,
    silences: demo.silences,
    clips,
    createdAt: new Date().toISOString(),
    isDemo: true,
    chatHistory: [
      {
        id: makeId('msg'),
        role: 'assistant',
        text: `Proyecto demo "${demo.title}" listo. Detecté ${demo.silences.length} silencios y creé ${clips.length} clips con subtítulos Opus Gradiente (blanco → verde → amarillo). Dime cómo quieres editar este clip.`,
      },
    ],
  };

  localProjects.set(project.id, project);
  return project;
}

function normalize(text: string): string {
  return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function parseSeconds(normText: string, fallback = 2.0, maxDuration = 20): number {
  const patterns = [
    /(?:en el |al |en |a los |segundo |seg )(\d+(?:[.,]\d+)?)/,
    /(\d+(?:[.,]\d+)?)\s*(?:s|seg|segundo|segundos)\b/,
  ];
  for (const p of patterns) {
    const m = normText.match(p);
    if (m) {
      const val = parseFloat(m[1].replace(',', '.'));
      if (!Number.isNaN(val)) return Math.max(0, Math.min(Math.max(0.5, maxDuration - 0.5), val));
    }
  }
  if (normText.includes('inicio') || normText.includes('principio') || normText.includes('gancho') || normText.includes('hook')) return 0.2;
  if (normText.includes('final') || normText.includes('ultimo') || normText.includes('cierre')) return Math.max(0.5, maxDuration - 3.2);
  return Math.max(0.2, Math.min(maxDuration - 1.5, fallback));
}

export function runStaticAiEdit(projectId: string, clipId: string, rawPrompt: string) {
  const project = localProjects.get(projectId);
  const clip = project?.clips.find((c) => c.id === clipId);
  if (!project || !clip) throw new Error('Clip no encontrado');

  const prompt = String(rawPrompt || '').trim();
  const norm = normalize(prompt);
  const quotedMatch = prompt.match(/["'«“]([^"'»”]{2,60})["'»”]/);
  const quoted = quotedMatch ? quotedMatch[1].trim() : null;
  const normNoQuotes = quoted ? normalize(prompt.replace(quoted, '')) : norm;
  const clipDur = Math.max(3, clip.duration || 10);

  const nextClip: ClipItem = JSON.parse(JSON.stringify(clip));
  const actions: { type: string; label: string }[] = [];

  if (norm.includes('subtitulo') || norm.includes('estilo') || norm.includes('hormozi') || norm.includes('karaoke') || norm.includes('neon') || norm.includes('menta') || norm.includes('minimal') || norm.includes('glass') || norm.includes('opus') || norm.includes('gradiente')) {
    let matched: string | null = null;
    if (norm.includes('hormozi')) matched = 'hormozi-bold';
    else if (norm.includes('karaoke') || norm.includes('caja')) matched = 'karaoke-box';
    else if (norm.includes('neon') || norm.includes('menta')) matched = 'neon-mint';
    else if (norm.includes('minimal') || norm.includes('editorial') || norm.includes('limpio')) matched = 'minimal-editorial';
    else if (norm.includes('glass') || norm.includes('cristal') || norm.includes('iphone')) matched = 'opus-glass-pill';
    else if (norm.includes('opus') || norm.includes('gradiente')) matched = 'opus-gradient';

    if (matched) {
      const styleObj = STATIC_CAPTION_STYLES.find((s) => s.id === matched)!;
      nextClip.captionSettings.styleId = matched;
      nextClip.captionSettings.uppercase = styleObj.uppercase;
      nextClip.captionSettings.wordsPerLine = styleObj.wordsPerLine;
      actions.push({ type: 'caption_style', label: `Estilo de subtítulos cambiado a ${styleObj.name}` });
    }
  }

  if (normNoQuotes.includes('silencio') || normNoQuotes.includes('pausa') || normNoQuotes.includes('ritmo')) {
    nextClip.removeSilences = !normNoQuotes.includes('no quites');
    actions.push({ type: 'silences', label: nextClip.removeSilences ? 'Eliminación de silencios activada' : 'Silencios restaurados' });
  }

  if (normNoQuotes.includes('b-roll') || normNoQuotes.includes('broll') || normNoQuotes.includes('b roll') || normNoQuotes.includes('escena')) {
    let pick = STATIC_BROLL_LIBRARY[0];
    let best = -1;
    for (const item of STATIC_BROLL_LIBRARY) {
      const score = item.tags.reduce((acc, t) => acc + (normNoQuotes.includes(normalize(t)) ? 2 : 0), 0);
      if (score > best) {
        best = score;
        pick = item;
      }
    }
    const startTime = parseSeconds(normNoQuotes, Math.min(2.5, clipDur * 0.25), clipDur);
    const endTime = Number(Math.min(clipDur, startTime + 3.2).toFixed(2));
    nextClip.brolls.push({
      id: makeId('br'),
      assetId: pick.id,
      title: pick.title,
      type: pick.type,
      shader: pick.shader || null,
      url: pick.url,
      startTime: Number(startTime.toFixed(2)),
      endTime,
      layout: normNoQuotes.includes('split') ? 'split' : 'fullscreen',
      opacity: 0.92,
    });
    actions.push({ type: 'broll', label: `B-Roll "${pick.title}" añadido (${startTime.toFixed(1)}s – ${endTime}s)` });
  }

  if (normNoQuotes.includes('titulo') || normNoQuotes.includes('hook') || normNoQuotes.includes('banner') || normNoQuotes.includes('gancho')) {
    const startTime = parseSeconds(normNoQuotes, 0.2, clipDur);
    nextClip.motionGraphics.push({
      id: makeId('mg'),
      presetId: 'hook-banner',
      type: 'hook-banner',
      title: quoted || clip.title.toUpperCase().slice(0, 28),
      subtitle: 'Hook IA',
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDur, startTime + 3.0).toFixed(2)),
      accent: '#22c55e',
    });
    actions.push({ type: 'motion_graphic', label: `Gancho Superior añadido en ${startTime.toFixed(1)}s` });
  }

  if (normNoQuotes.includes('contador') || normNoQuotes.includes('numero') || normNoQuotes.includes('porcentaje')) {
    const numMatch = prompt.match(/([+-]?\d{1,5}%|\d+x)/i);
    const startTime = parseSeconds(normNoQuotes, clipDur * 0.4, clipDur);
    nextClip.motionGraphics.push({
      id: makeId('mg'),
      presetId: 'stat-badge',
      type: 'stat-badge',
      title: numMatch ? numMatch[1] : quoted || '+340%',
      subtitle: 'Alcance orgánico',
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDur, startTime + 2.8).toFixed(2)),
      accent: '#facc15',
    });
    actions.push({ type: 'motion_graphic', label: `Contador animado añadido` });
  }

  if (normNoQuotes.includes('zoom') || normNoQuotes.includes('punch')) {
    const startTime = parseSeconds(normNoQuotes, 0.3, clipDur);
    nextClip.motionGraphics.push({
      id: makeId('mg'),
      presetId: 'zoom-punch',
      type: 'zoom-punch',
      title: 'Zoom 1.18x',
      subtitle: 'Punch-in',
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDur, startTime + 2.4).toFixed(2)),
      accent: '#4ade80',
    });
    actions.push({ type: 'zoom', label: `Zoom Punch-In añadido en ${startTime.toFixed(1)}s` });
  }

  const matchedSfx = STATIC_SFX_LIBRARY.filter((sfx) => {
    if (normNoQuotes.includes(sfx.id.replace('-', ' ')) || normNoQuotes.includes(normalize(sfx.name))) return true;
    return sfx.tags.some((t) => {
      const nt = normalize(t);
      return nt.length <= 3 ? new RegExp(`\\b${nt}\\b`).test(normNoQuotes) : normNoQuotes.includes(nt);
    });
  });

  if (matchedSfx.length > 0) {
    matchedSfx.slice(0, 2).forEach((sfx, idx) => {
      const startTime = parseSeconds(normNoQuotes, Math.min(clipDur - 0.5, idx * 2.2 + 0.4), clipDur);
      nextClip.sfxTracks.push({
        id: makeId('sfx'),
        sfxId: sfx.id,
        name: sfx.name,
        url: sfx.url,
        startTime: Number(startTime.toFixed(2)),
        duration: sfx.duration,
        volume: 0.65,
      });
      actions.push({ type: 'sfx', label: `Sonido "${sfx.name}" añadido en ${startTime.toFixed(1)}s` });
    });
  }

  if (actions.length === 0 || normNoQuotes.includes('hazlo viral')) {
    nextClip.removeSilences = true;
    nextClip.colorGrade = 'cinema';
    const broll = STATIC_BROLL_LIBRARY[0];
    const bStart = Number(Math.min(clipDur * 0.35, Math.max(1.5, clipDur - 3.5)).toFixed(2));
    nextClip.brolls.push({
      id: makeId('br'),
      assetId: broll.id,
      title: broll.title,
      type: broll.type,
      shader: broll.shader || null,
      url: broll.url,
      startTime: bStart,
      endTime: Number(Math.min(clipDur, bStart + 2.8).toFixed(2)),
      layout: 'fullscreen',
      opacity: 0.9,
    });
    const whoosh = STATIC_SFX_LIBRARY.find((s) => s.id === 'whoosh')!;
    nextClip.sfxTracks.push({
      id: makeId('sfx'),
      sfxId: whoosh.id,
      name: whoosh.name,
      url: whoosh.url,
      startTime: Math.max(0.1, bStart - 0.12),
      duration: whoosh.duration,
      volume: 0.55,
    });
    actions.push(
      { type: 'viral_pack', label: 'Pack Viral IA aplicado (Color Cine + B-Roll + Whoosh + Silencios)' },
    );
  }

  project.clips = project.clips.map((c) => (c.id === clipId ? nextClip : c));
  const reply =
    `Listo, apliqué ${actions.length} ${actions.length === 1 ? 'cambio' : 'cambios'} sobre "${nextClip.title}":\n` +
    actions.map((a) => `• ${a.label}`).join('\n');

  project.chatHistory = [
    ...(project.chatHistory || []),
    { id: makeId('msg'), role: 'user', text: prompt },
    { id: makeId('msg'), role: 'assistant', text: reply, actions },
  ];

  return { clip: nextClip, reply, actions, chatHistory: project.chatHistory };
}

export function updateStaticClip(projectId: string, clipId: string, patch: Partial<ClipItem>): ClipItem {
  const project = localProjects.get(projectId);
  if (!project) throw new Error('Proyecto no encontrado');
  const idx = project.clips.findIndex((c) => c.id === clipId);
  if (idx === -1) throw new Error('Clip no encontrado');
  project.clips[idx] = { ...project.clips[idx], ...patch, id: clipId };
  return project.clips[idx];
}

export async function exportClipInBrowser(clip: ClipItem): Promise<{ url: string; filename: string; sizeBytes: number; width: number; height: number }> {
  // Record a clean watermark-free WebM/MP4 canvas render directly inside the browser!
  const width = clip.aspectRatio === '16:9' ? 960 : 540;
  const height = clip.aspectRatio === '16:9' ? 540 : clip.aspectRatio === '1:1' ? 540 : 960;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const video = document.createElement('video');
  video.src = clip.videoUrl;
  video.crossOrigin = 'anonymous';
  video.muted = true;
  video.playsInline = true;

  await new Promise<void>((res) => {
    video.onloadeddata = () => res();
    video.onerror = () => res();
  });

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  video.currentTime = clip.startTime;
  const style = STATIC_CAPTION_STYLES.find((s) => s.id === clip.captionSettings.styleId) || STATIC_CAPTION_STYLES[0];
  const recordDuration = Math.min(clip.duration, 10);

  recorder.start();
  await video.play().catch(() => {});

  const startTs = performance.now();
  await new Promise<void>((resolve) => {
    const draw = () => {
      const elapsed = (performance.now() - startTs) / 1000;
      if (elapsed >= recordDuration) {
        video.pause();
        recorder.stop();
        return resolve();
      }
      // Cover draw
      ctx.fillStyle = '#050507';
      ctx.fillRect(0, 0, width, height);
      if (video.readyState >= 2) {
        const vw = video.videoWidth || width;
        const vh = video.videoHeight || height;
        const scale = Math.max(width / vw, height / vh);
        const dw = vw * scale;
        const dh = vh * scale;
        ctx.drawImage(video, (width - dw) / 2, (height - dh) / 2, dw, dh);
      }

      // Burn dynamic white/yellow/green subtitles
      const words = clip.words || [];
      const wpl = clip.captionSettings.wordsPerLine || 4;
      let activeIdx = words.findIndex((w) => elapsed >= w.start && elapsed < w.end);
      if (activeIdx === -1) activeIdx = Math.min(words.length - 1, Math.floor((elapsed / recordDuration) * words.length));
      const cStart = Math.floor(Math.max(0, activeIdx) / wpl) * wpl;
      const chunk = words.slice(cStart, cStart + wpl);
      const localAct = activeIdx - cStart;

      ctx.font = `900 ${Math.round(width * 0.068)}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      const y = clip.captionSettings.position === 'top' ? height * 0.16 : clip.captionSettings.position === 'center' ? height * 0.5 : height * 0.82;
      const totalText = chunk.map((c) => (clip.captionSettings.uppercase ? c.word.toUpperCase() : c.word)).join(' ');
      let curX = width / 2 - ctx.measureText(totalText).width / 2;
      chunk.forEach((item, j) => {
        const txt = (clip.captionSettings.uppercase ? item.word.toUpperCase() : item.word) + ' ';
        const w = ctx.measureText(txt).width;
        ctx.textAlign = 'left';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(0,0,0,0.92)';
        ctx.strokeText(txt, curX, y);
        ctx.fillStyle = j === localAct ? style.colors.activeTop : j < localAct ? style.colors.prevBottom : style.colors.futureTop;
        ctx.fillText(txt, curX, y);
        curX += w;
      });

      requestAnimationFrame(draw);
    };
    draw();
  });

  const blob = await new Promise<Blob>((resolve) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
  });
  const url = URL.createObjectURL(blob);
  return {
    url,
    filename: `clipglass_${clip.index}_sin_marca.webm`,
    sizeBytes: blob.size,
    width,
    height,
  };
}
