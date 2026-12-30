import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Pause,
  Play,
  Plus,
  Scissors,
  Search,
  Send,
  Sparkles,
  Trash2,
  Type,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import { exportClipMp4, saveClipUpdate, sendAiEditPrompt } from '../lib/api';
import type {
  BrollItem,
  CaptionStyle,
  ClipItem,
  MotionPreset,
  Project,
  SfxItem,
} from '../types';
import { ClipPlayer } from './ClipPlayer';

interface StudioViewProps {
  project: Project;
  onUpdateProject: (proj: Project) => void;
  captionStyles: CaptionStyle[];
  brollLibrary: BrollItem[];
  motionPresets: MotionPreset[];
  sfxLibrary: SfxItem[];
  onPlaySfx: (sfx: SfxItem) => void;
  onNotify: (msg: string) => void;
}

type InspectorTab = 'ai' | 'captions' | 'broll' | 'motion' | 'sfx';

const AI_QUICK_PROMPTS = [
  'Hazlo viral automático',
  'Pon B-roll de tecnología en el segundo 2',
  'Añade un whoosh y un bass drop',
  'Cambia los subtítulos a Hormozi',
  'Pon un título "SECRETO CLAVE" arriba',
  'Añade un contador +340%',
  'Pon zoom en el inicio y quita silencios',
  'Cambia a subtítulos Liquid Glass',
];

export const StudioView: React.FC<StudioViewProps> = ({
  project,
  onUpdateProject,
  captionStyles,
  brollLibrary,
  motionPresets,
  sfxLibrary,
  onPlaySfx,
  onNotify,
}) => {
  const [selectedClipId, setSelectedClipId] = useState(project.clips[0]?.id || '');
  const [activeTab, setActiveTab] = useState<InspectorTab>('ai');
  const [isPlaying, setIsPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [relativeTime, setRelativeTime] = useState(0);
  const [seekRequest, setSeekRequest] = useState<{ time: number; seq: number } | null>(null);

  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [brollSearch, setBrollSearch] = useState('');
  const [brollLayout, setBrollLayout] = useState<'fullscreen' | 'split'>('fullscreen');
  const [sfxSearch, setSfxSearch] = useState('');
  const [sfxCat, setSfxCat] = useState('Todos');
  const [sfxVol, setSfxVol] = useState(0.65);

  const [motionTitle, setMotionTitle] = useState('');
  const [motionSubtitle, setMotionSubtitle] = useState('');

  const clip = useMemo(
    () => project.clips.find((c) => c.id === selectedClipId) || project.clips[0],
    [project.clips, selectedClipId],
  );

  const currentStyle = useMemo(
    () =>
      captionStyles.find((s) => s.id === clip?.captionSettings?.styleId) || captionStyles[0],
    [captionStyles, clip],
  );

  const [transcriptDraft, setTranscriptDraft] = useState<string>('');
  React.useEffect(() => {
    if (clip) {
      setTranscriptDraft((clip.words || []).map((w) => w.word).join(' '));
      setRelativeTime(0);
      setIsPlaying(false);
    }
  }, [clip?.id]);

  if (!clip) return null;

  const commitClipPatch = async (patch: Partial<ClipItem>, toast?: string) => {
    const optimistic = { ...clip, ...patch };
    const nextProject: Project = {
      ...project,
      clips: project.clips.map((c) => (c.id === clip.id ? optimistic : c)),
    };
    onUpdateProject(nextProject);
    if (toast) onNotify(toast);
    try {
      await saveClipUpdate(project.id, clip.id, patch);
    } catch {
      // Keep local optimistic update visible
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const target = Number((pct * clip.duration).toFixed(2));
    setRelativeTime(target);
    setSeekRequest({ time: target, seq: Date.now() });
  };

  const handleSendAi = async (customPrompt?: string) => {
    const prompt = (customPrompt ?? aiInput).trim();
    if (!prompt || aiLoading) return;
    setAiLoading(true);
    setAiInput('');
    try {
      const res = await sendAiEditPrompt(project.id, clip.id, prompt);
      const nextProject: Project = {
        ...project,
        clips: project.clips.map((c) => (c.id === clip.id ? res.clip : c)),
        chatHistory: res.chatHistory,
      };
      onUpdateProject(nextProject);
      onNotify(`IA aplicó ${res.actions.length} cambios`);
    } catch (err: any) {
      onNotify(err.message || 'Error al aplicar edición IA');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyTranscript = () => {
    const tokens = transcriptDraft
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .filter(Boolean);
    if (tokens.length === 0) return;
    const usable = Math.max(1.5, clip.duration - 0.3);
    const step = usable / tokens.length;
    const words = tokens.map((word, idx) => ({
      id: `w-${idx}`,
      word,
      start: Number((0.15 + idx * step).toFixed(2)),
      end: Number((0.15 + (idx + 1) * step).toFixed(2)),
    }));
    commitClipPatch({ words }, 'Subtítulos actualizados');
  };

  const handleAddBroll = (item: BrollItem) => {
    const startTime = Number(Math.max(0, Math.min(clip.duration - 1.5, relativeTime)).toFixed(2));
    const endTime = Number(Math.min(clip.duration, startTime + 3.0).toFixed(2));
    const layer = {
      id: `br-${Date.now()}`,
      assetId: item.id,
      title: item.title,
      type: item.type,
      shader: item.shader || null,
      url: item.url,
      startTime,
      endTime,
      layout: brollLayout,
      opacity: 0.92,
    };
    commitClipPatch({ brolls: [...(clip.brolls || []), layer] }, `B-Roll "${item.title}" añadido`);
  };

  const handleAddMotion = (preset: MotionPreset) => {
    const startTime = preset.type === 'progress-bar' ? 0 : Number(Math.max(0, Math.min(clip.duration - 1.5, relativeTime)).toFixed(2));
    const endTime = preset.type === 'progress-bar' ? clip.duration : Number(Math.min(clip.duration, startTime + 3.0).toFixed(2));
    const layer = {
      id: `mg-${Date.now()}`,
      presetId: preset.id,
      type: preset.type,
      title: motionTitle.trim() || preset.defaultTitle,
      subtitle: motionSubtitle.trim() || preset.defaultSubtitle,
      startTime,
      endTime,
      accent: '#22c55e',
    };
    commitClipPatch(
      { motionGraphics: [...(clip.motionGraphics || []), layer] },
      `Motion "${preset.name}" añadido`,
    );
  };

  const handleAddSfx = (sfx: SfxItem) => {
    onPlaySfx(sfx);
    const startTime = Number(Math.max(0, Math.min(clip.duration - 0.3, relativeTime)).toFixed(2));
    const track = {
      id: `sfx-${Date.now()}`,
      sfxId: sfx.id,
      name: sfx.name,
      url: sfx.url,
      startTime,
      duration: sfx.duration,
      volume: sfxVol,
    };
    commitClipPatch({ sfxTracks: [...(clip.sfxTracks || []), track] }, `Sonido "${sfx.name}" añadido en ${startTime}s`);
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const res = await exportClipMp4(project.id, clip.id, clip);
      commitClipPatch({ exportUrl: res.url });
      onNotify('MP4 exportado sin marca de agua');
      // Trigger direct download
      const a = document.createElement('a');
      a.href = res.url;
      a.download = res.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err: any) {
      onNotify(err.message || 'No se pudo exportar');
    } finally {
      setExporting(false);
    }
  };

  const filteredBroll = brollLibrary.filter((b) => {
    const q = brollSearch.trim().toLowerCase();
    if (!q) return true;
    return `${b.title} ${b.category} ${b.tags.join(' ')}`.toLowerCase().includes(q);
  });

  const sfxCategories = ['Todos', ...Array.from(new Set(sfxLibrary.map((s) => s.category)))];
  const filteredSfx = sfxLibrary.filter((s) => {
    if (sfxCat !== 'Todos' && s.category !== sfxCat) return false;
    const q = sfxSearch.trim().toLowerCase();
    if (!q) return true;
    return `${s.name} ${s.category} ${s.tags.join(' ')}`.toLowerCase().includes(q);
  });

  return (
    <div className="studio-grid">
      {/* Left: Clips List */}
      <aside className="studio-panel glass-subtle">
        <div
          style={{
            padding: '14px 16px',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontWeight: 700, fontSize: 13.5 }}>
            Clips ({project.clips.length})
          </span>
          <span className="chip-btn active" style={{ fontSize: 10.5, padding: '3px 8px' }}>
            Sin marca
          </span>
        </div>

        <div className="panel-scroll">
          {project.clips.map((item) => (
            <button
              key={item.id}
              className={`clip-list-card ${item.id === clip.id ? 'selected' : ''}`}
              onClick={() => setSelectedClipId(item.id)}
            >
              <img
                src={item.thumbnail}
                alt={item.title}
                style={{
                  width: 62,
                  height: 82,
                  objectFit: 'cover',
                  borderRadius: 11,
                  flexShrink: 0,
                  border: '1px solid rgba(255,255,255,0.12)',
                }}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--text-muted)' }}>
                    #{item.index} · {item.duration.toFixed(1)}s
                  </span>
                  <span className="score-badge">{item.viralScore}</span>
                </div>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 700,
                    lineHeight: 1.25,
                    marginBottom: 4,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {item.title}
                </div>
                <div style={{ fontSize: 10.5, color: 'var(--text-muted)', display: 'flex', gap: 8 }}>
                  <span>Hook {item.hookScore}</span>
                  <span>
                    {item.silences.length} {item.silences.length === 1 ? 'silencio' : 'silencios'}
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Center: Player Stage + Timeline */}
      <main className="studio-stage">
        {/* Top Control Bar */}
        <div
          className="glass-subtle"
          style={{
            borderRadius: 18,
            padding: '8px 12px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {(['9:16', '16:9', '1:1'] as const).map((ratio) => (
              <button
                key={ratio}
                className={`chip-btn ${clip.aspectRatio === ratio ? 'active' : ''}`}
                style={{ padding: '5px 9px', fontSize: 11 }}
                onClick={() => commitClipPatch({ aspectRatio: ratio })}
              >
                {ratio}
              </button>
            ))}

            <button
              className={`chip-btn ${clip.removeSilences ? 'active' : ''}`}
              style={{ padding: '5px 10px', fontSize: 11, whiteSpace: 'nowrap' }}
              onClick={() =>
                commitClipPatch(
                  { removeSilences: !clip.removeSilences },
                  !clip.removeSilences ? 'Silencios saltados automáticamente' : 'Silencios restaurados',
                )
              }
            >
              <Scissors size={11} /> Quitar silencios ({clip.silences.length})
            </button>

            <button
              className={`chip-btn ${clip.colorGrade === 'cinema' ? 'active' : ''}`}
              style={{ padding: '5px 9px', fontSize: 11 }}
              onClick={() =>
                commitClipPatch({
                  colorGrade: clip.colorGrade === 'cinema' ? 'natural' : 'cinema',
                })
              }
            >
              <Sparkles size={11} /> Cine
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {clip.exportUrl && (
              <a
                href={clip.exportUrl}
                download
                className="btn-glass"
                style={{ padding: '7px 12px', fontSize: 11.5, color: '#bbf7d0', whiteSpace: 'nowrap' }}
              >
                <CheckCircle2 size={13} /> Descargar
              </a>
            )}
            <button
              className="btn-emerald"
              onClick={handleExport}
              disabled={exporting}
              style={{ padding: '7px 14px', fontSize: 12, whiteSpace: 'nowrap' }}
              id="btn-export-mp4"
            >
              {exporting ? <Loader2 size={14} className="spin" /> : <Download size={14} />}
              {exporting ? 'Exportando MP4...' : 'Exportar MP4'}
            </button>
          </div>
        </div>

        {/* Video Preview Canvas */}
        <div className="player-frame-wrap glass-subtle">
          <ClipPlayer
            clip={clip}
            styleDef={currentStyle}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            relativeTime={relativeTime}
            onTimeUpdate={setRelativeTime}
            seekRequest={seekRequest}
            muted={muted}
          />
        </div>

        {/* Interactive Timeline */}
        <div className="timeline-card glass-subtle">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="btn-icon"
                style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}
                onClick={() => setIsPlaying((p) => !p)}
                id="btn-play-toggle"
              >
                {isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              </button>
              <button className="btn-icon" onClick={() => setMuted((m) => !m)}>
                {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              <span style={{ fontSize: 12.5, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                {relativeTime.toFixed(1)}s / {clip.duration.toFixed(1)}s
              </span>
            </div>

            <div style={{ display: 'flex', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
              <span>● <span style={{ color: '#f87171' }}>Silencios</span></span>
              <span>● <span style={{ color: '#4ade80' }}>B-Roll ({clip.brolls.length})</span></span>
              <span>● <span style={{ color: '#fde047' }}>Motion ({clip.motionGraphics.length})</span></span>
              <span>● <span style={{ color: '#38bdf8' }}>SFX ({clip.sfxTracks.length})</span></span>
            </div>
          </div>

          <div className="timeline-track" onClick={handleSeek}>
            <div
              className="timeline-progress"
              style={{ width: `${Math.min(100, (relativeTime / Math.max(0.1, clip.duration)) * 100)}%` }}
            />

            {/* Silence Markers */}
            {clip.silences.map((s, i) => (
              <div
                key={`sil-${i}`}
                className="timeline-marker-silence"
                style={{
                  left: `${(s.start / clip.duration) * 100}%`,
                  width: `${Math.max(1, ((s.end - s.start) / clip.duration) * 100)}%`,
                }}
              />
            ))}

            {/* B-Roll Chips */}
            {clip.brolls.map((b) => (
              <div
                key={b.id}
                className="timeline-chip"
                style={{
                  top: 3,
                  left: `${(b.startTime / clip.duration) * 100}%`,
                  width: `${Math.max(3, ((b.endTime - b.startTime) / clip.duration) * 100)}%`,
                  background: 'rgba(34, 197, 94, 0.42)',
                  border: '1px solid rgba(134, 239, 172, 0.6)',
                  color: '#ecfdf5',
                }}
              >
                {b.title}
              </div>
            ))}

            {/* Motion Graphics Chips */}
            {clip.motionGraphics
              .filter((m) => m.type !== 'progress-bar')
              .map((m) => (
                <div
                  key={m.id}
                  className="timeline-chip"
                  style={{
                    bottom: 3,
                    left: `${(m.startTime / clip.duration) * 100}%`,
                    width: `${Math.max(3, ((m.endTime - m.startTime) / clip.duration) * 100)}%`,
                    background: 'rgba(250, 204, 21, 0.35)',
                    border: '1px solid rgba(254, 240, 138, 0.55)',
                    color: '#fefce8',
                  }}
                >
                  {m.title}
                </div>
              ))}

            {/* SFX Pins */}
            {clip.sfxTracks.map((sfx) => (
              <div
                key={sfx.id}
                title={`${sfx.name} (${sfx.startTime}s)`}
                style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  left: `${(sfx.startTime / clip.duration) * 100}%`,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#38bdf8',
                  boxShadow: '0 0 8px #38bdf8',
                  pointerEvents: 'none',
                }}
              />
            ))}

            <div
              className="timeline-playhead"
              style={{ left: `${Math.min(100, (relativeTime / Math.max(0.1, clip.duration)) * 100)}%` }}
            />
          </div>
        </div>
      </main>

      {/* Right: Liquid Glass AI & Editing Inspector */}
      <aside className="studio-panel glass">
        <div className="inspector-tabs">
          <button className={`tab-btn ${activeTab === 'ai' ? 'active' : ''}`} onClick={() => setActiveTab('ai')} id="tab-ai">
            <Wand2 size={15} /> IA
          </button>
          <button className={`tab-btn ${activeTab === 'captions' ? 'active' : ''}`} onClick={() => setActiveTab('captions')} id="tab-captions">
            <Type size={15} /> Subtítulos
          </button>
          <button className={`tab-btn ${activeTab === 'broll' ? 'active' : ''}`} onClick={() => setActiveTab('broll')} id="tab-broll">
            <ImageIcon size={15} /> B-Roll
          </button>
          <button className={`tab-btn ${activeTab === 'motion' ? 'active' : ''}`} onClick={() => setActiveTab('motion')} id="tab-motion">
            <Layers size={15} /> Motion
          </button>
          <button className={`tab-btn ${activeTab === 'sfx' ? 'active' : ''}`} onClick={() => setActiveTab('sfx')} id="tab-sfx">
            <Volume2 size={15} /> Sonidos
          </button>
        </div>

        {/* Tab 1: AI Chat Post-Editor */}
        {activeTab === 'ai' && (
          <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
            <div className="panel-scroll">
              <div style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Acciones rápidas con IA
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {AI_QUICK_PROMPTS.map((p) => (
                    <button key={p} className="chip-btn" onClick={() => handleSendAi(p)}>
                      <Sparkles size={10} color="#86efac" /> {p}
                    </button>
                  ))}
                </div>
              </div>

              {(project.chatHistory || []).map((msg) => (
                <div key={msg.id} className={`chat-bubble ${msg.role}`}>
                  {msg.text}
                </div>
              ))}
            </div>

            <div style={{ padding: 12, borderTop: '1px solid rgba(255,255,255,0.08)', display: 'flex', gap: 8 }}>
              <input
                className="glass-input"
                id="ai-prompt-input"
                placeholder="Dile a la IA cómo editar este clip..."
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendAi();
                }}
              />
              <button
                className="btn-emerald"
                style={{ padding: '0 14px', borderRadius: 14, flexShrink: 0 }}
                onClick={() => handleSendAi()}
                disabled={aiLoading}
                id="btn-send-ai"
              >
                {aiLoading ? <Loader2 size={16} className="spin" /> : <Send size={15} />}
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Subtitles & Opus Gradient Controls */}
        {activeTab === 'captions' && (
          <div className="panel-scroll">
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
              Elige un estilo (Blanco → Verde actual → Amarillo anterior)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9, marginBottom: 18 }}>
              {captionStyles.map((st) => {
                const selected = clip.captionSettings.styleId === st.id;
                return (
                  <button
                    key={st.id}
                    onClick={() =>
                      commitClipPatch({
                        captionSettings: {
                          ...clip.captionSettings,
                          styleId: st.id,
                          uppercase: st.uppercase,
                          wordsPerLine: st.wordsPerLine,
                        },
                      })
                    }
                    style={{
                      textAlign: 'left',
                      padding: 12,
                      borderRadius: 16,
                      background: selected
                        ? 'linear-gradient(145deg, rgba(34,197,94,0.16), rgba(255,255,255,0.06))'
                        : 'rgba(255,255,255,0.04)',
                      border: selected
                        ? '1px solid rgba(134,239,172,0.45)'
                        : '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <span style={{ fontWeight: 700, fontSize: 13 }}>{st.name}</span>
                      <span className="chip-btn active" style={{ fontSize: 10, padding: '2px 7px' }}>{st.badge}</span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontFamily: `'${st.fontFamily}', sans-serif`,
                        fontSize: 17,
                        fontWeight: 900,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      <span className="sub-word prev" style={{ backgroundImage: `linear-gradient(180deg, ${st.colors.prevTop}, ${st.colors.prevBottom})` }}>
                        {st.uppercase ? 'CLIPS' : 'Clips'}
                      </span>
                      <span
                        className={st.activeBg === 'box' ? 'sub-word box-active' : 'sub-word active'}
                        style={
                          st.activeBg === 'box'
                            ? { fontSize: 15 }
                            : { backgroundImage: `linear-gradient(180deg, ${st.colors.activeTop}, ${st.colors.activeBottom})` }
                        }
                      >
                        {st.uppercase ? 'VIRALES' : 'virales'}
                      </span>
                      <span className="sub-word future" style={{ backgroundImage: `linear-gradient(180deg, ${st.colors.futureTop}, ${st.colors.futureBottom})` }}>
                        {st.uppercase ? 'HOY' : 'hoy'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="glass-subtle" style={{ padding: 14, borderRadius: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                  <span>Tamaño de texto</span>
                  <strong>{clip.captionSettings.fontSize}px</strong>
                </div>
                <input
                  type="range"
                  min={26}
                  max={60}
                  value={clip.captionSettings.fontSize}
                  onChange={(e) =>
                    commitClipPatch({
                      captionSettings: {
                        ...clip.captionSettings,
                        fontSize: Number(e.target.value),
                      },
                    })
                  }
                  style={{ width: '100%', accentColor: '#22c55e' }}
                />
              </div>

              <div>
                <div style={{ fontSize: 12, marginBottom: 6 }}>Posición vertical</div>
                <div style={{ display: 'flex', gap: 6 }}>
                  {(['top', 'center', 'bottom'] as const).map((pos) => (
                    <button
                      key={pos}
                      className={`chip-btn ${clip.captionSettings.position === pos ? 'active' : ''}`}
                      onClick={() =>
                        commitClipPatch({
                          captionSettings: { ...clip.captionSettings, position: pos },
                        })
                      }
                    >
                      {pos === 'top' ? 'Arriba' : pos === 'center' ? 'Centro' : 'Abajo'}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12 }}>Mayúsculas</span>
                <button
                  className={`chip-btn ${clip.captionSettings.uppercase ? 'active' : ''}`}
                  onClick={() =>
                    commitClipPatch({
                      captionSettings: {
                        ...clip.captionSettings,
                        uppercase: !clip.captionSettings.uppercase,
                      },
                    })
                  }
                >
                  {clip.captionSettings.uppercase ? 'Activado' : 'Normal'}
                </button>
              </div>

              <div>
                <div style={{ fontSize: 12, marginBottom: 6 }}>Editar texto del clip</div>
                <textarea
                  rows={3}
                  className="glass-input"
                  value={transcriptDraft}
                  onChange={(e) => setTranscriptDraft(e.target.value)}
                />
                <button
                  className="btn-glass"
                  style={{ marginTop: 8, width: '100%', padding: '8px 12px', fontSize: 12.5 }}
                  onClick={handleApplyTranscript}
                >
                  Sincronizar palabras
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: B-Roll & Visual Resource Search */}
        {activeTab === 'broll' && (
          <div className="panel-scroll">
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="glass-input"
                placeholder="Buscar B-roll (tecnología, gráfica, código...)"
                value={brollSearch}
                onChange={(e) => setBrollSearch(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
            </div>

            <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
              <button className={`chip-btn ${brollLayout === 'fullscreen' ? 'active' : ''}`} onClick={() => setBrollLayout('fullscreen')}>
                Pantalla completa
              </button>
              <button className={`chip-btn ${brollLayout === 'split' ? 'active' : ''}`} onClick={() => setBrollLayout('split')}>
                Split Screen
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 18 }}>
              {filteredBroll.map((item) => (
                <div
                  key={item.id}
                  style={{
                    borderRadius: 14,
                    overflow: 'hidden',
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.09)',
                  }}
                >
                  <div style={{ position: 'relative', height: 86 }}>
                    <img src={item.url} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <span
                      style={{
                        position: 'absolute',
                        top: 6,
                        left: 6,
                        fontSize: 9.5,
                        fontWeight: 700,
                        padding: '2px 6px',
                        borderRadius: 999,
                        background: 'rgba(0,0,0,0.65)',
                      }}
                    >
                      {item.type === 'procedural' ? 'Motion' : '4K'}
                    </span>
                  </div>
                  <div style={{ padding: 8 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 6 }}>{item.title}</div>
                    <button
                      className="btn-glass"
                      style={{ width: '100%', padding: '5px 8px', fontSize: 11 }}
                      onClick={() => handleAddBroll(item)}
                    >
                      <Plus size={12} /> Añadir en {relativeTime.toFixed(1)}s
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {clip.brolls.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                  B-Roll activo en el clip
                </div>
                {clip.brolls.map((b) => (
                  <div
                    key={b.id}
                    className="glass-subtle"
                    style={{
                      borderRadius: 12,
                      padding: '8px 10px',
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{b.title}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {b.startTime}s – {b.endTime}s · {b.layout}
                      </div>
                    </div>
                    <button
                      className="btn-icon"
                      style={{ width: 28, height: 28 }}
                      onClick={() =>
                        commitClipPatch({ brolls: clip.brolls.filter((x) => x.id !== b.id) })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Motion Graphics */}
        {activeTab === 'motion' && (
          <div className="panel-scroll">
            <div className="glass-subtle" style={{ padding: 12, borderRadius: 16, marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <input
                className="glass-input"
                placeholder="Texto principal personalizado (opcional)"
                value={motionTitle}
                onChange={(e) => setMotionTitle(e.target.value)}
              />
              <input
                className="glass-input"
                placeholder="Subtítulo o etiqueta (opcional)"
                value={motionSubtitle}
                onChange={(e) => setMotionSubtitle(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
              {motionPresets.map((preset) => (
                <div
                  key={preset.id}
                  className="glass-subtle"
                  style={{
                    borderRadius: 14,
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontSize: 12.5, fontWeight: 700 }}>{preset.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{preset.description}</div>
                  </div>
                  <button
                    className="btn-glass"
                    style={{ padding: '6px 10px', fontSize: 11, flexShrink: 0 }}
                    onClick={() => handleAddMotion(preset)}
                  >
                    <Plus size={12} /> Añadir
                  </button>
                </div>
              ))}
            </div>

            {clip.motionGraphics.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Capas activas
                </div>
                {clip.motionGraphics.map((m) => (
                  <div
                    key={m.id}
                    className="glass-subtle"
                    style={{
                      borderRadius: 12,
                      padding: '8px 10px',
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{m.title}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {m.startTime}s – {m.endTime}s · {m.type}
                      </div>
                    </div>
                    <button
                      className="btn-icon"
                      style={{ width: 28, height: 28 }}
                      onClick={() =>
                        commitClipPatch({
                          motionGraphics: clip.motionGraphics.filter((x) => x.id !== m.id),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: Integrated Sound Effects Library (18 WAV SFX) */}
        {activeTab === 'sfx' && (
          <div className="panel-scroll">
            <div style={{ position: 'relative', marginBottom: 10 }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                className="glass-input"
                placeholder="Buscar sonido (whoosh, pop, bass...)"
                value={sfxSearch}
                onChange={(e) => setSfxSearch(e.target.value)}
                style={{ paddingLeft: 34 }}
              />
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 10 }}>
              {sfxCategories.map((c) => (
                <button
                  key={c}
                  className={`chip-btn ${sfxCat === c ? 'active' : ''}`}
                  style={{ fontSize: 10.5, padding: '4px 9px' }}
                  onClick={() => setSfxCat(c)}
                >
                  {c}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 12 }}>
              <span style={{ color: 'var(--text-muted)' }}>Volumen al añadir</span>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={sfxVol}
                onChange={(e) => setSfxVol(Number(e.target.value))}
                style={{ width: 130, accentColor: '#22c55e' }}
              />
              <strong>{Math.round(sfxVol * 100)}%</strong>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 16 }}>
              {filteredSfx.map((sfx) => (
                <div
                  key={sfx.id}
                  className="glass-subtle"
                  style={{
                    borderRadius: 14,
                    padding: '9px 10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <button
                      className="btn-icon"
                      style={{ width: 30, height: 30, borderRadius: 10, color: sfx.color, flexShrink: 0 }}
                      onClick={() => onPlaySfx(sfx)}
                      title="Escuchar"
                    >
                      <Play size={13} fill="currentColor" />
                    </button>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.2, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {sfx.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        {sfx.category} · {sfx.duration.toFixed(2)}s
                      </div>
                    </div>
                  </div>
                  <button
                    className="btn-glass"
                    style={{ padding: '5px 10px', fontSize: 11, flexShrink: 0 }}
                    onClick={() => handleAddSfx(sfx)}
                  >
                    <Plus size={12} /> {relativeTime.toFixed(1)}s
                  </button>
                </div>
              ))}
            </div>

            {clip.sfxTracks.length > 0 && (
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
                  Sonidos en este clip
                </div>
                {clip.sfxTracks.map((t) => (
                  <div
                    key={t.id}
                    className="glass-subtle"
                    style={{
                      borderRadius: 12,
                      padding: '8px 10px',
                      marginBottom: 6,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>{t.name}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                        En {t.startTime}s · {Math.round(t.volume * 100)}%
                      </div>
                    </div>
                    <button
                      className="btn-icon"
                      style={{ width: 28, height: 28 }}
                      onClick={() =>
                        commitClipPatch({
                          sfxTracks: clip.sfxTracks.filter((x) => x.id !== t.id),
                        })
                      }
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </aside>
    </div>
  );
};
