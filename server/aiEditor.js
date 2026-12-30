import { v4 as uuidv4 } from 'uuid';
import { BROLL_LIBRARY, CAPTION_STYLES, MOTION_GRAPHICS_PRESETS, SFX_LIBRARY } from './catalog.js';

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function parseSeconds(normText, fallback = 2.0, maxDuration = 20) {
  const patterns = [
    /(?:en el |al |en |a los |segundo |seg )(\d+(?:[.,]\d+)?)/,
    /(\d+(?:[.,]\d+)?)\s*(?:s|seg|segundo|segundos)\b/,
  ];
  for (const p of patterns) {
    const m = normText.match(p);
    if (m) {
      const val = parseFloat(m[1].replace(',', '.'));
      if (!Number.isNaN(val)) {
        return Math.max(0, Math.min(Math.max(0.5, maxDuration - 0.5), val));
      }
    }
  }
  if (normText.includes('inicio') || normText.includes('principio') || normText.includes('gancho') || normText.includes('hook')) {
    return 0.2;
  }
  if (normText.includes('final') || normText.includes('ultimo') || normText.includes('cierre')) {
    return Math.max(0.5, maxDuration - 3.2);
  }
  if (normText.includes('mitad') || normText.includes('centro')) {
    return Math.max(0.5, maxDuration / 2 - 1.5);
  }
  return Math.max(0.2, Math.min(maxDuration - 1.5, fallback));
}

function extractQuotedText(rawPrompt) {
  const match = rawPrompt.match(/["'«“]([^"'»”]{2,60})["'»”]/);
  return match ? match[1].trim() : null;
}

export function runAiEdit(clip, rawPrompt) {
  const prompt = String(rawPrompt || '').trim();
  const norm = normalize(prompt);
  const clipDuration = Math.max(3, clip.duration || 10);
  const actions = [];
  const nextClip = structuredClone(clip);

  nextClip.brolls = nextClip.brolls || [];
  nextClip.motionGraphics = nextClip.motionGraphics || [];
  nextClip.sfxTracks = nextClip.sfxTracks || [];
  nextClip.captionSettings = nextClip.captionSettings || {
    styleId: 'opus-gradient',
    fontSize: 40,
    position: 'bottom',
    uppercase: true,
    wordsPerLine: 4,
    animation: 'pop',
  };

  // 1. Subtitle style changes
  if (norm.includes('subtitulo') || norm.includes('estilo') || norm.includes('hormozi') || norm.includes('karaoke') || norm.includes('neon') || norm.includes('menta') || norm.includes('minimal') || norm.includes('glass') || norm.includes('opus') || norm.includes('gradiente')) {
    let matchedStyle = null;
    if (norm.includes('hormozi')) matchedStyle = 'hormozi-bold';
    else if (norm.includes('karaoke') || norm.includes('caja')) matchedStyle = 'karaoke-box';
    else if (norm.includes('neon') || norm.includes('menta')) matchedStyle = 'neon-mint';
    else if (norm.includes('minimal') || norm.includes('editorial') || norm.includes('limpio')) matchedStyle = 'minimal-editorial';
    else if (norm.includes('glass') || norm.includes('cristal') || norm.includes('iphone')) matchedStyle = 'opus-glass-pill';
    else if (norm.includes('opus') || norm.includes('gradiente') || norm.includes('verde') || norm.includes('amarillo')) matchedStyle = 'opus-gradient';

    if (matchedStyle) {
      const styleObj = CAPTION_STYLES.find((s) => s.id === matchedStyle);
      nextClip.captionSettings.styleId = matchedStyle;
      nextClip.captionSettings.uppercase = styleObj.uppercase;
      nextClip.captionSettings.wordsPerLine = styleObj.wordsPerLine;
      actions.push({ type: 'caption_style', label: `Estilo de subtítulos cambiado a ${styleObj.name}` });
    }
  }

  const quoted = extractQuotedText(prompt);
  const normNoQuotes = quoted ? normalize(prompt.replace(quoted, '')) : norm;

  if (normNoQuotes.includes('mas grande') || normNoQuotes.includes('agrandar') || normNoQuotes.includes('gigante')) {
    nextClip.captionSettings.fontSize = Math.min(64, (nextClip.captionSettings.fontSize || 40) + 8);
    actions.push({ type: 'caption_size', label: `Tamaño de subtítulos aumentado a ${nextClip.captionSettings.fontSize}px` });
  }
  if (normNoQuotes.includes('mas pequeno') || normNoQuotes.includes('pequeno') || normNoQuotes.includes('reducir texto')) {
    nextClip.captionSettings.fontSize = Math.max(24, (nextClip.captionSettings.fontSize || 40) - 6);
    actions.push({ type: 'caption_size', label: `Tamaño de subtítulos reducido a ${nextClip.captionSettings.fontSize}px` });
  }
  const mentionsTitlePlacement = normNoQuotes.includes('titulo') || normNoQuotes.includes('banner') || normNoQuotes.includes('hook');
  if (normNoQuotes.includes('subtitulo') && normNoQuotes.includes('arriba') && !mentionsTitlePlacement) {
    nextClip.captionSettings.position = 'top';
    actions.push({ type: 'caption_pos', label: 'Subtítulos movidos arriba' });
  } else if (normNoQuotes.includes('subtitulo') && normNoQuotes.includes('centro')) {
    nextClip.captionSettings.position = 'center';
    actions.push({ type: 'caption_pos', label: 'Subtítulos centrados' });
  } else if (normNoQuotes.includes('subtitulo') && normNoQuotes.includes('abajo')) {
    nextClip.captionSettings.position = 'bottom';
    actions.push({ type: 'caption_pos', label: 'Subtítulos movidos abajo' });
  }

  // 2. Remove silences
  if (normNoQuotes.includes('silencio') || normNoQuotes.includes('pausa') || normNoQuotes.includes('ritmo') || normNoQuotes.includes('dinamico') || normNoQuotes.includes('recorta')) {
    const turnOff = normNoQuotes.includes('no quites') || normNoQuotes.includes('desactiva');
    nextClip.removeSilences = !turnOff;
    actions.push({
      type: 'silences',
      label: nextClip.removeSilences
        ? `Eliminación de silencios activada (${(nextClip.silences || []).length} pausas detectadas)`
        : 'Eliminación de silencios desactivada',
    });
  }

  // 3. B-Roll search & insertion
  const wantsBroll =
    normNoQuotes.includes('b-roll') ||
    normNoQuotes.includes('broll') ||
    normNoQuotes.includes('b roll') ||
    normNoQuotes.includes('escena') ||
    normNoQuotes.includes('fondo') ||
    normNoQuotes.includes('recurso') ||
    normNoQuotes.includes('inserta') ||
    normNoQuotes.includes('imagen');

  if (wantsBroll) {
    let pick = BROLL_LIBRARY[0];
    let bestScore = -1;
    for (const item of BROLL_LIBRARY) {
      let score = 0;
      for (const tag of item.tags) {
        if (normNoQuotes.includes(normalize(tag))) score += 2;
      }
      if (normNoQuotes.includes(normalize(item.category))) score += 1;
      if (score > bestScore) {
        bestScore = score;
        pick = item;
      }
    }
    const startTime = parseSeconds(normNoQuotes, Math.min(2.5, clipDuration * 0.25), clipDuration);
    const dur = Math.min(3.5, Math.max(1.8, clipDuration - startTime));
    const entry = {
      id: uuidv4(),
      assetId: pick.id,
      title: pick.title,
      type: pick.type,
      shader: pick.shader || null,
      url: pick.url,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + dur).toFixed(2)),
      layout: normNoQuotes.includes('split') || normNoQuotes.includes('dividid') || normNoQuotes.includes('mitad') ? 'split' : 'fullscreen',
      opacity: normNoQuotes.includes('sutil') ? 0.55 : 0.92,
    };
    nextClip.brolls.push(entry);
    actions.push({
      type: 'broll',
      label: `B-Roll "${pick.title}" añadido (${entry.startTime}s – ${entry.endTime}s)`,
      item: entry,
    });

    // Auto-pair subtle whoosh when adding B-roll if user didn't explicitly ask for a different sound
    if (!normNoQuotes.includes('sin sonido') && !normNoQuotes.includes('whoosh')) {
      const whoosh = SFX_LIBRARY.find((s) => s.id === 'whoosh');
      nextClip.sfxTracks.push({
        id: uuidv4(),
        sfxId: whoosh.id,
        name: whoosh.name,
        url: whoosh.url,
        startTime: Math.max(0, Number((startTime - 0.12).toFixed(2))),
        duration: whoosh.duration,
        volume: 0.45,
      });
      actions.push({ type: 'sfx_auto', label: 'SFX automático "Whoosh Cinemático" sincronizado con el B-Roll' });
    }
  }

  // 4. Motion Graphics
  if (normNoQuotes.includes('titulo') || normNoQuotes.includes('title') || normNoQuotes.includes('banner') || normNoQuotes.includes('hook') || normNoQuotes.includes('gancho')) {
    const isHook = normNoQuotes.includes('hook') || normNoQuotes.includes('gancho') || normNoQuotes.includes('banner') || normNoQuotes.includes('arriba');
    const preset = MOTION_GRAPHICS_PRESETS.find((p) => p.type === (isHook ? 'hook-banner' : 'title-card'));
    const startTime = parseSeconds(normNoQuotes, 0.2, clipDuration);
    const entry = {
      id: uuidv4(),
      presetId: preset.id,
      type: preset.type,
      title: quoted || clip.title?.toUpperCase().slice(0, 34) || preset.defaultTitle,
      subtitle: preset.defaultSubtitle,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + 3.2).toFixed(2)),
      accent: '#22c55e',
    };
    nextClip.motionGraphics.push(entry);
    actions.push({ type: 'motion_graphic', label: `Motion Graphic "${preset.name}" añadido en ${entry.startTime}s`, item: entry });
  }

  if (normNoQuotes.includes('contador') || normNoQuotes.includes('numero') || normNoQuotes.includes('porcentaje') || normNoQuotes.includes('estadistica') || normNoQuotes.includes('metrica')) {
    const preset = MOTION_GRAPHICS_PRESETS.find((p) => p.type === 'stat-badge');
    const numMatch = prompt.match(/([+-]?\d{1,5}%|\d+x)/i);
    const startTime = parseSeconds(normNoQuotes, clipDuration * 0.4, clipDuration);
    const entry = {
      id: uuidv4(),
      presetId: preset.id,
      type: 'stat-badge',
      title: numMatch ? numMatch[1] : quoted || preset.defaultTitle,
      subtitle: preset.defaultSubtitle,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + 2.8).toFixed(2)),
      accent: '#facc15',
    };
    nextClip.motionGraphics.push(entry);
    actions.push({ type: 'motion_graphic', label: `Contador animado "${entry.title}" añadido`, item: entry });
  }

  if (normNoQuotes.includes('lower') || normNoQuotes.includes('rotulo') || normNoQuotes.includes('presenta') || normNoQuotes.includes('nombre')) {
    const preset = MOTION_GRAPHICS_PRESETS.find((p) => p.type === 'lower-third');
    const startTime = parseSeconds(normNoQuotes, 0.8, clipDuration);
    const entry = {
      id: uuidv4(),
      presetId: preset.id,
      type: 'lower-third',
      title: quoted || preset.defaultTitle,
      subtitle: preset.defaultSubtitle,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + 3.5).toFixed(2)),
      accent: '#4ade80',
    };
    nextClip.motionGraphics.push(entry);
    actions.push({ type: 'motion_graphic', label: `Lower Third añadido en ${entry.startTime}s`, item: entry });
  }

  if (normNoQuotes.includes('cta') || normNoQuotes.includes('llama') || normNoQuotes.includes('sigueme') || normNoQuotes.includes('suscrib') || normNoQuotes.includes('guarda')) {
    const preset = MOTION_GRAPHICS_PRESETS.find((p) => p.type === 'cta-pill');
    const startTime = Math.max(0.5, clipDuration - 3.2);
    const entry = {
      id: uuidv4(),
      presetId: preset.id,
      type: 'cta-pill',
      title: quoted || preset.defaultTitle,
      subtitle: preset.defaultSubtitle,
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(clipDuration),
      accent: '#22c55e',
    };
    nextClip.motionGraphics.push(entry);
    actions.push({ type: 'motion_graphic', label: 'Botón CTA flotante añadido al cierre', item: entry });
  }

  if (normNoQuotes.includes('barra') || normNoQuotes.includes('progreso')) {
    const exists = nextClip.motionGraphics.some((m) => m.type === 'progress-bar');
    if (!exists) {
      nextClip.motionGraphics.push({
        id: uuidv4(),
        presetId: 'progress-bar',
        type: 'progress-bar',
        title: 'Progreso activo',
        subtitle: '',
        startTime: 0,
        endTime: clipDuration,
        accent: '#22c55e',
      });
    }
    actions.push({ type: 'motion_graphic', label: 'Barra de progreso degradada activada' });
  }

  if (normNoQuotes.includes('zoom') || normNoQuotes.includes('acerca') || normNoQuotes.includes('punch')) {
    const startTime = parseSeconds(normNoQuotes, 0.4, clipDuration);
    nextClip.motionGraphics.push({
      id: uuidv4(),
      presetId: 'zoom-punch',
      type: 'zoom-punch',
      title: 'Zoom 1.18x',
      subtitle: 'Dinamismo de cámara',
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + 2.4).toFixed(2)),
      accent: '#4ade80',
    });
    actions.push({ type: 'zoom', label: `Zoom Punch-In añadido en ${startTime.toFixed(1)}s` });
  }

  if (normNoQuotes.includes('emoji') || normNoQuotes.includes('reaccion') || normNoQuotes.includes('fuego') || normNoQuotes.includes('sticker')) {
    const startTime = parseSeconds(normNoQuotes, 1.5, clipDuration);
    const emoji = normNoQuotes.includes('dinero') ? '💰' : normNoQuotes.includes('cohete') ? '🚀' : normNoQuotes.includes('mente') || normNoQuotes.includes('boom') ? '🤯' : '🔥';
    nextClip.motionGraphics.push({
      id: uuidv4(),
      presetId: 'emoji-burst',
      type: 'emoji-burst',
      title: emoji,
      subtitle: 'Énfasis',
      startTime: Number(startTime.toFixed(2)),
      endTime: Number(Math.min(clipDuration, startTime + 1.8).toFixed(2)),
      accent: '#facc15',
    });
    actions.push({ type: 'emoji', label: `Sticker animado ${emoji} añadido en ${startTime.toFixed(1)}s` });
  }

  // 5. Sound Effects matching (using text outside quotes to avoid false triggers)
  const matchedSfx = [];
  for (const sfx of SFX_LIBRARY) {
    if (normNoQuotes.includes(sfx.id.replace('-', ' ')) || normNoQuotes.includes(normalize(sfx.name))) {
      matchedSfx.push(sfx);
      continue;
    }
    if (
      sfx.tags.some((t) => {
        const nt = normalize(t);
        if (nt.length <= 3) {
          return new RegExp(`\\b${nt}\\b`).test(normNoQuotes);
        }
        return normNoQuotes.includes(nt);
      })
    ) {
      matchedSfx.push(sfx);
    }
  }
  const wantsSfxExplicit =
    normNoQuotes.includes('sonido') ||
    normNoQuotes.includes('sfx') ||
    normNoQuotes.includes('efecto de audio') ||
    normNoQuotes.includes('audio') ||
    matchedSfx.length > 0;

  if (wantsSfxExplicit && matchedSfx.length > 0) {
    const picked = matchedSfx.slice(0, 2);
    picked.forEach((sfx, idx) => {
      const startTime = parseSeconds(normNoQuotes, Math.min(clipDuration - 1, idx * 2.4 + 0.5), clipDuration);
      nextClip.sfxTracks.push({
        id: uuidv4(),
        sfxId: sfx.id,
        name: sfx.name,
        url: sfx.url,
        startTime: Number(startTime.toFixed(2)),
        duration: sfx.duration,
        volume: 0.65,
      });
      actions.push({ type: 'sfx', label: `Sonido "${sfx.name}" añadido en ${startTime.toFixed(1)}s` });
    });
  } else if (normNoQuotes.includes('sonido') || normNoQuotes.includes('sfx')) {
    const defaultSfx = SFX_LIBRARY.find((s) => s.id === 'glass-chime');
    nextClip.sfxTracks.push({
      id: uuidv4(),
      sfxId: defaultSfx.id,
      name: defaultSfx.name,
      url: defaultSfx.url,
      startTime: Number(Math.min(clipDuration - 1, 1.0).toFixed(2)),
      duration: defaultSfx.duration,
      volume: 0.6,
    });
    actions.push({ type: 'sfx', label: `Sonido "${defaultSfx.name}" añadido` });
  }

  // 6. Aspect ratio / color grade
  if (normNoQuotes.includes('9:16') || normNoQuotes.includes('vertical') || normNoQuotes.includes('tiktok') || normNoQuotes.includes('reel') || normNoQuotes.includes('short')) {
    nextClip.aspectRatio = '9:16';
    actions.push({ type: 'aspect', label: 'Formato cambiado a 9:16 vertical (TikTok/Reels/Shorts)' });
  } else if (normNoQuotes.includes('16:9') || normNoQuotes.includes('horizontal') || normNoQuotes.includes('youtube')) {
    nextClip.aspectRatio = '16:9';
    actions.push({ type: 'aspect', label: 'Formato cambiado a 16:9 horizontal' });
  } else if (normNoQuotes.includes('1:1') || normNoQuotes.includes('cuadrado')) {
    nextClip.aspectRatio = '1:1';
    actions.push({ type: 'aspect', label: 'Formato cambiado a 1:1 cuadrado' });
  }

  if (normNoQuotes.includes('color') || normNoQuotes.includes('contraste') || normNoQuotes.includes('cinematograf')) {
    nextClip.colorGrade = 'cinema';
    actions.push({ type: 'grade', label: 'Color grading cinematográfico aplicado' });
  }

  if (normNoQuotes.includes('limpia') || normNoQuotes.includes('reinicia') || normNoQuotes.includes('borrar efectos')) {
    nextClip.brolls = [];
    nextClip.motionGraphics = [];
    nextClip.sfxTracks = [];
    actions.push({ type: 'reset', label: 'Capas de B-Roll, Motion Graphics y SFX limpiadas' });
  }

  // 7. Catch-all "hazlo viral / mejora todo / edítalo automático"
  if (
    actions.length === 0 ||
    normNoQuotes.includes('hazlo viral') ||
    normNoQuotes.includes('mejora todo') ||
    normNoQuotes.includes('editalo')
  ) {
    nextClip.removeSilences = true;
    nextClip.captionSettings.styleId = 'opus-gradient';
    nextClip.colorGrade = 'cinema';

    const broll = BROLL_LIBRARY[0];
    const bStart = Number(Math.min(clipDuration * 0.35, Math.max(1.5, clipDuration - 3.5)).toFixed(2));
    nextClip.brolls.push({
      id: uuidv4(),
      assetId: broll.id,
      title: broll.title,
      type: broll.type,
      shader: broll.shader || null,
      url: broll.url,
      startTime: bStart,
      endTime: Number(Math.min(clipDuration, bStart + 2.8).toFixed(2)),
      layout: 'fullscreen',
      opacity: 0.9,
    });

    nextClip.motionGraphics.push(
      {
        id: uuidv4(),
        presetId: 'hook-banner',
        type: 'hook-banner',
        title: (clip.title || 'CLAVE VIRAL').toUpperCase().slice(0, 28),
        subtitle: 'Hook IA',
        startTime: 0.1,
        endTime: Math.min(2.8, clipDuration),
        accent: '#22c55e',
      },
      {
        id: uuidv4(),
        presetId: 'progress-bar',
        type: 'progress-bar',
        title: 'Progreso activo',
        subtitle: '',
        startTime: 0,
        endTime: clipDuration,
        accent: '#22c55e',
      },
      {
        id: uuidv4(),
        presetId: 'zoom-punch',
        type: 'zoom-punch',
        title: 'Zoom 1.18x',
        subtitle: 'Punch-in',
        startTime: 0.3,
        endTime: Math.min(2.2, clipDuration),
        accent: '#4ade80',
      },
    );

    const bass = SFX_LIBRARY.find((s) => s.id === 'bass-drop');
    const whoosh = SFX_LIBRARY.find((s) => s.id === 'whoosh');
    nextClip.sfxTracks.push(
      {
        id: uuidv4(),
        sfxId: bass.id,
        name: bass.name,
        url: bass.url,
        startTime: 0.05,
        duration: bass.duration,
        volume: 0.55,
      },
      {
        id: uuidv4(),
        sfxId: whoosh.id,
        name: whoosh.name,
        url: whoosh.url,
        startTime: Math.max(0.1, bStart - 0.15),
        duration: whoosh.duration,
        volume: 0.5,
      },
    );

    actions.push(
      { type: 'viral_pack', label: 'Pack Viral IA aplicado: Hook + Zoom Punch-In + Barra de progreso' },
      { type: 'broll', label: `B-Roll "${broll.title}" sincronizado en ${bStart}s` },
      { type: 'sfx', label: 'SFX añadidos: Bass Drop Viral (0.05s) + Whoosh Cinemático' },
      { type: 'silences', label: 'Silencios recortados automáticamente' },
    );
  }

  const reply = `Listo, apliqué ${actions.length} ${actions.length === 1 ? 'cambio' : 'cambios'} en tiempo real sobre "${nextClip.title}":\n` +
    actions.map((a) => `• ${a.label}`).join('\n') +
    `\n\nPuedes seguir pidiéndome ajustes (B-roll, sonidos, motion graphics o subtítulos) o exportar tu MP4 sin marca de agua.`;

  return {
    clip: nextClip,
    actions,
    reply,
  };
}
