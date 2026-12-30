import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  Clock,
  Film,
  Play,
  Scissors,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import type { CaptionStyle, DemoProject, Project } from '../types';
import { assetUrl } from '../lib/api';

interface DashboardViewProps {
  demos: DemoProject[];
  projects: Project[];
  captionStyles: CaptionStyle[];
  onUploadVideo: (
    file: File,
    opts: { aspectRatio: string; captionStyleId: string; clipCount: number; transcript: string },
  ) => void;
  onTryDemo: (demoId: string, opts: { aspectRatio: string; captionStyleId: string }) => void;
  onOpenProject: (project: Project) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  demos,
  projects,
  captionStyles,
  onUploadVideo,
  onTryDemo,
  onOpenProject,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [captionStyleId, setCaptionStyleId] = useState('opus-gradient');
  const [clipCount, setClipCount] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const handleStart = () => {
    if (selectedFile) {
      onUploadVideo(selectedFile, { aspectRatio, captionStyleId, clipCount, transcript });
      setSelectedFile(null);
    } else {
      fileRef.current?.click();
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const recipes = [
    {
      title: 'Recorta vídeos largos en clips',
      thumb: assetUrl('/assets/demo_podcast.jpg'),
      onClick: () => {
        setAspectRatio('9:16');
        setCaptionStyleId('opus-gradient');
        onTryDemo('demo-podcast-ia', { aspectRatio: '9:16', captionStyleId: 'opus-gradient' });
      },
    },
    {
      title: 'Clipea directos de gaming',
      thumb: assetUrl('/assets/demo_gaming.jpg'),
      onClick: () => {
        setAspectRatio('9:16');
        setCaptionStyleId('hormozi-bold');
        onTryDemo('demo-gaming-setup', { aspectRatio: '9:16', captionStyleId: 'hormozi-bold' });
      },
    },
    {
      title: 'Autoedición B-Roll + IA',
      thumb: assetUrl('/assets/broll_tech.jpg'),
      onClick: () => {
        setAspectRatio('9:16');
        setCaptionStyleId('opus-glass-pill');
        onTryDemo('demo-tech-futuro', { aspectRatio: '9:16', captionStyleId: 'opus-glass-pill' });
      },
    },
    {
      title: 'Añade subtítulos Opus',
      thumb: assetUrl('/assets/demo_podcast.jpg'),
      onClick: () => {
        setCaptionStyleId('opus-gradient');
        fileRef.current?.click();
      },
    },
  ];

  return (
    <div className="dashboard-container">
      {/* Main Creation Hub (OpusClip Image 2 style with Liquid Glass) */}
      <div className="creator-hub glass">
        <div
          className={`dropzone-bar ${isDragging ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <button
            className="btn-glass"
            onClick={() => fileRef.current?.click()}
            style={{ flexShrink: 0, padding: '8px 14px' }}
          >
            <Upload size={15} /> Subir MP4
          </button>

          <div
            onClick={() => fileRef.current?.click()}
            style={{
              flex: 1,
              cursor: 'pointer',
              fontSize: 14.5,
              color: selectedFile ? '#bbf7d0' : 'var(--text-secondary)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {selectedFile
              ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB) — listo para cortar`
              : 'Arrastra un archivo .mp4 aquí o haz clic para seleccionarlo'}
          </div>

          <button className="btn-primary" onClick={handleStart} id="btn-start-create">
            {selectedFile ? 'Generar clips ahora' : 'Empieza a crear'}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/*"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) setSelectedFile(file);
            }}
          />
        </div>

        {/* Quick Configuration Chips */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginTop: 16,
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 12, color: 'var(--text-muted)', marginRight: 4 }}>Formato:</span>
            {['9:16', '16:9', '1:1'].map((r) => (
              <button
                key={r}
                className={`chip-btn ${aspectRatio === r ? 'active' : ''}`}
                onClick={() => setAspectRatio(r)}
              >
                {r}
              </button>
            ))}

            <span style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 4px 0 10px' }}>
              Subtítulos:
            </span>
            <select
              className="glass-input"
              value={captionStyleId}
              onChange={(e) => setCaptionStyleId(e.target.value)}
              style={{ width: 'auto', padding: '6px 12px', fontSize: 12, borderRadius: 999 }}
            >
              {captionStyles.map((s) => (
                <option key={s.id} value={s.id} style={{ background: '#111318' }}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <button
            className="chip-btn"
            onClick={() => setShowAdvanced((v) => !v)}
          >
            Opciones de IA & guión <ChevronDown size={13} />
          </button>
        </div>

        {showAdvanced && (
          <div
            style={{
              marginTop: 14,
              padding: 16,
              borderRadius: 18,
              background: 'rgba(0,0,0,0.28)',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'grid',
              gridTemplateColumns: '180px 1fr',
              gap: 14,
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6 }}>
                N.º de clips (0 = auto)
              </label>
              <input
                type="number"
                min={0}
                max={12}
                value={clipCount}
                onChange={(e) => setClipCount(Number(e.target.value) || 0)}
                className="glass-input"
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 6 }}>
                Guión o frases opcionales (una línea por clip para subtítulos exactos)
              </label>
              <textarea
                rows={2}
                className="glass-input"
                placeholder="Escribe o pega el texto de tu video (opcional)..."
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>
        )}

        {/* Recipe Strip */}
        <div style={{ marginTop: 22 }}>
          <div style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 8 }}>
            Empieza con una receta
          </div>
          <div className="recipe-strip">
            {recipes.map((r) => (
              <button key={r.title} className="recipe-card" onClick={r.onClick}>
                <img src={r.thumb} alt={r.title} className="recipe-thumb" />
                <div style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.25 }}>{r.title}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Demo Projects Section */}
      <section style={{ marginBottom: 42 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Empezar desde un proyecto de demostración</h2>
          <span style={{ fontSize: 12.5, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Sparkles size={13} color="#86efac" /> Videos MP4 reales con silencios detectables
          </span>
        </div>

        <div className="demo-grid">
          {demos.map((demo) => (
            <div
              key={demo.id}
              className="demo-card"
              onClick={() => onTryDemo(demo.id, { aspectRatio, captionStyleId })}
            >
              <img src={demo.thumbnail} alt={demo.title} />
              <div className="demo-overlay">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="glass-pill" style={{ padding: '4px 10px', fontSize: 11, fontWeight: 600 }}>
                    {demo.category}
                  </span>
                  <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.85)', fontWeight: 600 }}>
                    {demo.duration}s
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5, marginBottom: 2 }}>{demo.title}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.72)' }}>{demo.clipsCount} clips virales</div>
                  </div>
                  <button className="btn-primary" style={{ padding: '7px 14px', fontSize: 12 }}>
                    Pruébalo
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Projects */}
      {projects.length > 0 && (
        <section>
          <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 16 }}>Tus proyectos recientes</h2>
          <div className="demo-grid">
            {projects.map((p) => (
              <div key={p.id} className="demo-card glass-subtle" onClick={() => onOpenProject(p)}>
                <img
                  src={p.clips[0]?.thumbnail || p.thumbnail || '/assets/demo_podcast.jpg'}
                  alt={p.title}
                />
                <div className="demo-overlay">
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span className="score-badge">
                      <Film size={11} /> {p.clips.length} clips
                    </span>
                    <span className="glass-pill" style={{ padding: '3px 9px', fontSize: 11 }}>
                      <Clock size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                      {p.duration}s
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{p.title}</div>
                      <div style={{ fontSize: 12, color: '#bbf7d0' }}>
                        <Scissors size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />
                        {p.silences.length} silencios detectados
                      </div>
                    </div>
                    <button className="btn-glass" style={{ padding: '7px 12px', fontSize: 12 }}>
                      <Play size={12} fill="currentColor" /> Abrir
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
