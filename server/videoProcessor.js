import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { v4 as uuidv4 } from 'uuid';
import { CAPTION_STYLES } from './catalog.js';

const execFileAsync = promisify(execFile);

export async function probeVideo(filePath) {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'error',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    filePath,
  ]);
  const info = JSON.parse(stdout);
  const videoStream = info.streams.find((s) => s.codec_type === 'video') || {};
  const audioStream = info.streams.find((s) => s.codec_type === 'audio');
  const duration = Number(info.format?.duration || videoStream.duration || 10);
  return {
    duration: Number(duration.toFixed(2)),
    width: Number(videoStream.width || 1280),
    height: Number(videoStream.height || 720),
    hasAudio: Boolean(audioStream),
    fps: 24,
    sizeBytes: Number(info.format?.size || 0),
  };
}

export async function detectSilences(filePath, noiseDb = '-32dB', minDuration = 0.45) {
  try {
    const { stderr } = await execFileAsync(
      'ffmpeg',
      [
        '-hide_banner',
        '-i', filePath,
        '-af', `silencedetect=noise=${noiseDb}:d=${minDuration}`,
        '-f', 'null',
        '-',
      ],
      { maxBuffer: 10 * 1024 * 1024 },
    );
    const silences = [];
    let currentStart = null;
    for (const line of stderr.split('\n')) {
      const startMatch = line.match(/silence_start:\s*([0-9.]+)/);
      if (startMatch) {
        currentStart = parseFloat(startMatch[1]);
      }
      const endMatch = line.match(/silence_end:\s*([0-9.]+)/);
      if (endMatch && currentStart !== null) {
        const end = parseFloat(endMatch[1]);
        if (end - currentStart >= minDuration) {
          silences.push({
            start: Number(currentStart.toFixed(2)),
            end: Number(end.toFixed(2)),
          });
        }
        currentStart = null;
      }
    }
    return silences;
  } catch {
    return [];
  }
}

export async function extractThumbnail(videoPath, timestamp, outPath) {
  await execFileAsync('ffmpeg', [
    '-y',
    '-hide_banner',
    '-loglevel', 'error',
    '-ss', String(Math.max(0, timestamp)),
    '-i', videoPath,
    '-frames:v', '1',
    '-vf', 'scale=480:-2',
    '-q:v', '3',
    outPath,
  ]);
}

function buildWordsFromText(text, clipDuration) {
  const cleaned = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return [];
  const rawWords = cleaned.split(' ');
  const usable = Math.max(1.5, clipDuration - 0.35);
  const step = usable / rawWords.length;
  return rawWords.map((word, idx) => ({
    id: `w-${idx}`,
    word,
    start: Number((0.15 + idx * step).toFixed(2)),
    end: Number((0.15 + (idx + 1) * step).toFixed(2)),
  }));
}

const DEFAULT_SPANISH_SEGMENTS = [
  'Este momento tiene el gancho perfecto para detener el scroll en los primeros tres segundos de reproducción.',
  'Cuando eliminas los silencios automáticamente el ritmo se vuelve mucho más dinámico y la audiencia se queda hasta el final.',
  'Con subtítulos animados en blanco verde y amarillo cada palabra clave destaca sin esfuerzo en TikTok Reels y Shorts.',
  'Añade B roll de cristal líquido y efectos de sonido whoosh para elevar la producción al nivel de un editor profesional.',
  'La mejor parte es que puedes generar clips infinitos con IA completamente gratis y exportar en MP4 sin marca de agua.',
];

const HOOK_TITLES = [
  'El secreto que dispara tu retención',
  'La clave para viralizar en 3 segundos',
  'Por qué la mayoría pierde audiencia aquí',
  'Cómo editar clips 10x más rápido con IA',
  'El truco que usan los creadores top',
  'Producción cinematográfica sin límites',
];

export async function generateClipsForProject({
  projectId,
  videoPath,
  videoUrl,
  meta,
  silences,
  transcriptLines,
  exportsDir,
  targetCount = 0,
  preferredAspect = '9:16',
  captionStyleId = 'opus-gradient',
}) {
  const totalDur = Math.max(4, meta.duration || 12);
  let numClips = targetCount > 0 ? targetCount : Math.max(2, Math.min(6, Math.round(totalDur / 8)));
  if (totalDur < 10) numClips = Math.min(numClips, 2);

  const segLen = Number((totalDur / numClips).toFixed(2));
  const lines = Array.isArray(transcriptLines) && transcriptLines.length > 0
    ? transcriptLines
    : DEFAULT_SPANISH_SEGMENTS;

  const clips = [];
  for (let i = 0; i < numClips; i++) {
    const startTime = Number((i * segLen).toFixed(2));
    const endTime = Number((i === numClips - 1 ? totalDur : (i + 1) * segLen).toFixed(2));
    const duration = Number(Math.max(2.5, endTime - startTime).toFixed(2));

    // Relative silences inside this clip
    const clipSilences = (silences || [])
      .filter((s) => s.end > startTime + 0.2 && s.start < endTime - 0.2)
      .map((s) => ({
        start: Number(Math.max(0, s.start - startTime).toFixed(2)),
        end: Number(Math.min(duration, s.end - startTime).toFixed(2)),
      }))
      .filter((s) => s.end - s.start >= 0.35);

    const text = lines[i % lines.length];
    const words = buildWordsFromText(text, duration);

    const thumbName = `${projectId}_clip_${i + 1}.jpg`;
    const thumbPath = path.join(exportsDir, thumbName);
    let thumbUrl = '/assets/demo_podcast.jpg';
    try {
      await extractThumbnail(videoPath, startTime + Math.min(1.0, duration * 0.3), thumbPath);
      thumbUrl = `/exports/${thumbName}`;
    } catch {
      thumbUrl = '/assets/demo_podcast.jpg';
    }

    const scoreBase = 86 + ((i * 7 + Math.round(totalDur)) % 13);
    const clipId = uuidv4();
    clips.push({
      id: clipId,
      index: i + 1,
      title: HOOK_TITLES[i % HOOK_TITLES.length],
      hookSummary: text.slice(0, 92) + (text.length > 92 ? '…' : ''),
      viralScore: Math.min(99, scoreBase),
      hookScore: Math.min(99, scoreBase - 1 + (i % 3)),
      flowScore: Math.min(98, 84 + ((i * 5) % 14)),
      startTime,
      endTime,
      duration,
      thumbnail: thumbUrl,
      videoUrl,
      aspectRatio: preferredAspect,
      removeSilences: true,
      silences: clipSilences,
      colorGrade: 'natural',
      words,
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
          id: uuidv4(),
          presetId: 'progress-bar',
          type: 'progress-bar',
          title: 'Progreso activo',
          subtitle: '',
          startTime: 0,
          endTime: duration,
          accent: '#22c55e',
        },
      ],
      sfxTracks: [],
      exportUrl: null,
    });
  }

  return clips;
}

function hexToAssColor(hex) {
  const clean = String(hex || '#FFFFFF').replace('#', '');
  const r = clean.slice(0, 2);
  const g = clean.slice(2, 4);
  const b = clean.slice(4, 6);
  return `&H00${b}${g}${r}`.toUpperCase();
}

function formatAssTime(sec) {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const whole = Math.floor(rem);
  const cs = Math.floor((rem - whole) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
}

function escapeAssText(text) {
  return String(text || '').replace(/[{}\\]/g, '').trim();
}

export function buildAssSubtitles(clip, width = 720, height = 1280) {
  const settings = clip.captionSettings || {};
  const style = CAPTION_STYLES.find((s) => s.id === settings.styleId) || CAPTION_STYLES[0];
  const words = Array.isArray(clip.words) ? clip.words : [];
  if (words.length === 0) return '';

  const wordsPerLine = Math.max(2, Math.min(6, Number(settings.wordsPerLine || style.wordsPerLine || 4)));
  const uppercase = settings.uppercase ?? style.uppercase;
  const posMap = {
    top: { align: 8, marginV: Math.round(height * 0.14) },
    center: { align: 5, marginV: 0 },
    bottom: { align: 2, marginV: Math.round(height * 0.18) },
  };
  const pos = posMap[settings.position || 'bottom'] || posMap.bottom;
  const scaledFont = Math.round(((settings.fontSize || 42) / 42) * (width === 720 ? 52 : 44));
  const outline = Math.max(1, Number(style.strokeWidth ?? 4));

  const whiteColor = hexToAssColor(style.colors.futureTop);
  const greenColor = hexToAssColor(style.colors.activeBottom);
  const yellowColor = hexToAssColor(style.colors.prevBottom);

  const lines = [];
  lines.push('[Script Info]');
  lines.push('ScriptType: v4.00+');
  lines.push(`PlayResX: ${width}`);
  lines.push(`PlayResY: ${height}`);
  lines.push('WrapStyle: 0');
  lines.push('');
  lines.push('[V4+ Styles]');
  lines.push('Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding');
  lines.push(
    `Style: Default,DejaVu Sans,${scaledFont},${whiteColor},${greenColor},&H00000000,&H80000000,-1,0,0,0,100,100,1,0,1,${outline},2,${pos.align},48,48,${pos.marginV},1`,
  );
  lines.push('');
  lines.push('[Events]');
  lines.push('Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text');

  // Chunk words into lines and emit one Dialogue per active word so:
  // previous word = yellow, current spoken word = green, upcoming words = white
  for (let startIdx = 0; startIdx < words.length; startIdx += wordsPerLine) {
    const chunk = words.slice(startIdx, startIdx + wordsPerLine);
    for (let activeIdx = 0; activeIdx < chunk.length; activeIdx++) {
      const wStart = chunk[activeIdx].start;
      const wEnd = activeIdx < chunk.length - 1 ? chunk[activeIdx + 1].start : chunk[activeIdx].end;
      if (wEnd <= wStart) continue;

      const rendered = chunk
        .map((item, j) => {
          const txt = escapeAssText(uppercase ? item.word.toUpperCase() : item.word);
          if (j === activeIdx) {
            return `{\\c${greenColor}\\fscx109\\fscy109}${txt}{\\fscx100\\fscy100}`;
          }
          if (j === activeIdx - 1) {
            return `{\\c${yellowColor}}${txt}`;
          }
          return `{\\c${whiteColor}}${txt}`;
        })
        .join(' ');

      lines.push(`Dialogue: 0,${formatAssTime(wStart)},${formatAssTime(wEnd)},Default,,0,0,0,,${rendered}`);
    }
  }

  return lines.join('\n');
}

function getTargetDimensions(aspectRatio) {
  if (aspectRatio === '16:9') return { w: 1280, h: 720 };
  if (aspectRatio === '1:1') return { w: 720, h: 720 };
  return { w: 720, h: 1280 };
}

export async function exportClipWithFFmpeg({ sourcePath, clip, outputPath, sfxDir }) {
  const { w, h } = getTargetDimensions(clip.aspectRatio || '9:16');
  const clipStart = Math.max(0, Number(clip.startTime || 0));
  const clipDur = Math.max(1, Number(clip.duration || (clip.endTime - clipStart) || 8));

  const assPath = outputPath.replace(/\.mp4$/, '.ass');
  const assContent = buildAssSubtitles(clip, w, h);
  if (assContent) {
    fs.writeFileSync(assPath, assContent, 'utf8');
  }

  // Probe source to check if it has an audio track
  const meta = await probeVideo(sourcePath);

  // Build video filter chain
  const vfParts = [
    `scale=${w}:${h}:force_original_aspect_ratio=increase`,
    `crop=${w}:${h}`,
  ];
  if (clip.colorGrade === 'cinema') {
    vfParts.push('eq=contrast=1.09:saturation=1.14:brightness=-0.02');
  }
  if (assContent) {
    const escapedAss = assPath.replace(/\\/g, '/').replace(/:/g, '\\:').replace(/'/g, "\\'");
    vfParts.push(`ass='${escapedAss}'`);
  }

  // Collect SFX inputs that actually exist on disk
  const validSfx = (clip.sfxTracks || [])
    .map((s) => ({
      ...s,
      filePath: path.join(sfxDir, path.basename(s.url || `${s.sfxId}.wav`)),
    }))
    .filter((s) => fs.existsSync(s.filePath));

  const args = [
    '-y',
    '-hide_banner',
    '-loglevel', 'error',
    '-ss', String(clipStart),
    '-t', String(clipDur),
    '-i', sourcePath,
  ];

  for (const s of validSfx) {
    args.push('-i', s.filePath);
  }

  if (validSfx.length > 0 && meta.hasAudio) {
    const mixInputs = ['[0:a]'];
    const filterParts = [];
    validSfx.forEach((s, i) => {
      const delayMs = Math.max(0, Math.round((s.startTime || 0) * 1000));
      const vol = Math.max(0.1, Math.min(1.5, Number(s.volume ?? 0.65)));
      const label = `sfx${i}`;
      filterParts.push(`[${i + 1}:a]volume=${vol.toFixed(2)},adelay=${delayMs}|${delayMs}[${label}]`);
      mixInputs.push(`[${label}]`);
    });
    filterParts.push(`${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=first:dropout_transition=0[aout]`);
    args.push('-filter_complex', filterParts.join(';'));
    args.push('-map', '0:v', '-map', '[aout]');
  }

  args.push(
    '-vf', vfParts.join(','),
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '23',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '128k',
    '-movflags', '+faststart',
    outputPath,
  );

  await execFileAsync('ffmpeg', args, { maxBuffer: 20 * 1024 * 1024 });

  if (fs.existsSync(assPath)) {
    fs.unlinkSync(assPath);
  }

  return {
    outputPath,
    width: w,
    height: h,
    sizeBytes: fs.statSync(outputPath).size,
  };
}
