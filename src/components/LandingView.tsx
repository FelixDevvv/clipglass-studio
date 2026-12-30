import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Film,
  Infinity as InfinityIcon,
  Play,
  Scissors,
  Sparkles,
  Upload,
  Volume2,
  Wand2,
} from 'lucide-react';
import type { CaptionStyle, DemoProject } from '../types';
import { assetUrl } from '../lib/api';
import { SubtitleRenderer } from './SubtitleRenderer';

interface LandingViewProps {
  captionStyles: CaptionStyle[];
  demos: DemoProject[];
  onEnterDashboard: () => void;
  onQuickUpload: (file: File) => void;
  onTryDemo: (demoId: string) => void;
  onOpenSfx: () => void;
}

const PREVIEW_WORDS = [
  { id: 'p0', word: 'convierte', start: 0, end: 0.7 },
  { id: 'p1', word: 'tu', start: 0.7, end: 1.1 },
  { id: 'p2', word: 'video', start: 1.1, end: 1.8 },
  { id: 'p3', word: 'en', start: 1.8, end: 2.2 },
  { id: 'p4', word: 'clips', start: 2.2, end: 2.9 },
  { id: 'p5', word: 'virales', start: 2.9, end: 3.7 },
  { id: 'p6', word: 'sin', start: 3.7, end: 4.2 },
  { id: 'p7', word: 'limites', start: 4.2, end: 5.0 },
];

export const LandingView: React.FC<LandingViewProps> = ({
  captionStyles,
  demos,
  onEnterDashboard,
  onQuickUpload,
  onTryDemo,
  onOpenSfx,
}) => {
  const [previewTime, setPreviewTime] = useState(1.2);
  const fileRef = React.useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setPreviewTime((t) => (t + 0.12 >= 5.0 ? 0.1 : t + 0.12));
    }, 120);
    return () => window.clearInterval(id);
  }, []);

  const opusStyle = captionStyles.find((s) => s.id === 'opus-gradient') || captionStyles[0];

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onQuickUpload(file);
    e.target.value = '';
  };

  return (
    <div>
      {/* Top Announcement Bar */}
      <div className="announcement-bar">
        <span>ClipGlass 4.0 · Estilo Liquid Glass · Sin créditos y sin marca de agua</span>
        <button
          onClick={onEnterDashboard}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontWeight: 700,
            color: '#bbf7d0',
          }}
        >
          Probar ahora <ArrowRight size={13} />
        </button>
      </div>

      {/* Navigation */}
      <header className="landing-nav">
        <div className="brand-mark">
          <div className="brand-logo">
            <Scissors size={18} strokeWidth={2.5} />
          </div>
          <span>ClipGlass</span>
        </div>

        <nav className="nav-links">
          <button onClick={onEnterDashboard}>Características</button>
          <button onClick={onEnterDashboard}>Subtítulos Opus</button>
          <button onClick={onEnterDashboard}>Editor IA</button>
          <button onClick={onOpenSfx}>Biblioteca de Sonidos</button>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="badge-infinite">
            <InfinityIcon size={14} /> Ilimitado
          </span>
          <button className="btn-primary" onClick={onEnterDashboard} id="btn-open-studio-nav">
            Abrir Estudio
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="hero-section">
        <p className="hero-kicker">Editor de video con IA y herramienta de clips n.º 1</p>
        <h1 className="hero-title">
          Convierte cualquier video en
          <br />
          <span className="hero-glass-highlight">10 clips virales</span> 10x más rápido
        </h1>
        <p className="hero-subtitle">
          Sube un archivo <strong>.mp4</strong> y obtén clips con subtítulos dinámicos degradados
          (blanco, verde y amarillo), eliminación automática de silencios, B-Roll, motion graphics y
          biblioteca de sonidos. Sin créditos. Sin marca de agua.
        </p>

        {/* Action Pill Bar */}
        <div className="hero-action-bar">
          <div className="hero-input-pill glass-pill">
            <Upload size={17} color="rgba(226,232,240,0.75)" />
            <span onClick={() => fileRef.current?.click()} style={{ cursor: 'pointer' }}>
              Sube tu video .mp4 aquí
            </span>
            <button
              className="btn-primary"
              onClick={() => fileRef.current?.click()}
              id="btn-hero-upload"
            >
              Crear clips gratis
            </button>
          </div>
          <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>o</span>
          <button
            className="btn-glass"
            onClick={() => onTryDemo(demos[0]?.id || 'demo-podcast-ia')}
            id="btn-hero-demo"
          >
            <Play size={14} fill="currentColor" /> Corte automático (Demo)
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="video/mp4,video/quicktime,video/webm,video/*"
            hidden
            onChange={handleFile}
          />
        </div>
      </section>

      {/* Showcase Grid */}
      <section className="hero-showcase-grid">
        <div className="showcase-card glass" onClick={() => onTryDemo(demos[0]?.id || 'demo-podcast-ia')} style={{ cursor: 'pointer' }}>
          <img src={assetUrl('/assets/demo_podcast.jpg')} alt="Podcast demo preview" className="showcase-media" />
          <div className="showcase-scrim" />

          <div className="showcase-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="glass-pill" style={{ padding: '6px 12px', fontSize: 11.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={12} color="#86efac" /> Subtítulos Opus Gradiente en vivo
            </span>
            <span className="score-badge">98 Viral</span>
          </div>

          {opusStyle && (
            <div style={{ position: 'relative', height: 120, margin: 'auto 0' }}>
              <SubtitleRenderer
                words={PREVIEW_WORDS}
                currentTime={previewTime}
                settings={{
                  styleId: opusStyle.id,
                  fontSize: 48,
                  position: 'center',
                  uppercase: true,
                  wordsPerLine: 4,
                  animation: 'pop',
                }}
                styleDef={opusStyle}
              />
            </div>
          )}

          <div className="showcase-inner" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 12 }}>
            <div>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 4 }}>
                Blanco → Verde (hablando) → Amarillo (anterior)
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                6 estilos listos + exportación real MP4 con FFmpeg sin marca de agua.
              </div>
            </div>
            <button className="btn-glass" style={{ flexShrink: 0 }}>
              Probar <ArrowRight size={14} />
            </button>
          </div>
        </div>

        <div className="showcase-card glass" onClick={onEnterDashboard} style={{ cursor: 'pointer' }}>
          <img src={assetUrl('/assets/broll_tech.jpg')} alt="B-Roll Liquid Glass preview" className="showcase-media" />
          <div className="showcase-scrim" />
          <div className="showcase-inner" style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span className="glass-pill" style={{ padding: '6px 12px', fontSize: 11.5, fontWeight: 700 }}>
              Editor IA Post-Clip
            </span>
          </div>
          <div className="showcase-inner" style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 'auto' }}>
            <div className="glass-subtle" style={{ padding: '12px 14px', borderRadius: 16, fontSize: 12.5 }}>
              “Pon B-roll de tecnología en el segundo 3, añade un whoosh y un zoom en el gancho”
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="chip-btn active">B-Roll IA</span>
              <span className="chip-btn active">Motion Graphics</span>
              <span className="chip-btn active">18 Sonidos WAV</span>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="features-grid">
        <div className="feature-card glass-subtle">
          <div className="btn-icon" style={{ marginBottom: 14, color: '#86efac' }}>
            <Scissors size={18} />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Quitar silencios automático</h3>
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            FFmpeg analiza el audio real de tu MP4 con <code>silencedetect</code>, marca cada pausa
            y salta los silencios al reproducir o exportar.
          </p>
        </div>

        <div className="feature-card glass-subtle">
          <div className="btn-icon" style={{ marginBottom: 14, color: '#fde047' }}>
            <Wand2 size={18} />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Edita hablando con la IA</h3>
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            Cuando tus clips estén listos, dile en español qué B-Roll insertar, qué motion graphics
            mostrar o qué estilo de subtítulos usar.
          </p>
        </div>

        <div className="feature-card glass-subtle">
          <div className="btn-icon" style={{ marginBottom: 14, color: '#38bdf8' }}>
            <Volume2 size={18} />
          </div>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>Biblioteca de sonidos propia</h3>
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--text-secondary)' }}>
            18 efectos de sonido WAV sintetizados en alta calidad (Whoosh, Pop, Bass Drop, Riser,
            Cristal iPhone) integrados para mezclar en tu clip.
          </p>
        </div>
      </section>

      <footer style={{ textAlign: 'center', padding: '0 24px 48px', fontSize: 12.5, color: 'var(--text-muted)' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
          <Film size={14} /> ClipGlass Studio · Clips infinitos · Sin marca de agua · Procesado real con FFmpeg
        </div>
      </footer>
    </div>
  );
};
