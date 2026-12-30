import React, { useMemo, useState } from 'react';
import { Download, Play, Search, Volume2, Image as ImageIcon, Sparkles } from 'lucide-react';
import type { BrollItem, SfxItem } from '../types';

interface LibraryViewProps {
  mode: 'sfx' | 'resources';
  sfxLibrary: SfxItem[];
  brollLibrary: BrollItem[];
  onPlaySfx: (sfx: SfxItem) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  mode,
  sfxLibrary,
  brollLibrary,
  onPlaySfx,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Todos');

  const categories = useMemo(() => {
    const src = mode === 'sfx' ? sfxLibrary : brollLibrary;
    const set = new Set(src.map((i) => i.category));
    return ['Todos', ...Array.from(set)];
  }, [mode, sfxLibrary, brollLibrary]);

  const filteredSfx = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sfxLibrary.filter((item) => {
      if (category !== 'Todos' && item.category !== category) return false;
      if (!q) return true;
      return `${item.name} ${item.category} ${item.description} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [sfxLibrary, query, category]);

  const filteredBroll = useMemo(() => {
    const q = query.trim().toLowerCase();
    return brollLibrary.filter((item) => {
      if (category !== 'Todos' && item.category !== category) return false;
      if (!q) return true;
      return `${item.title} ${item.category} ${item.description} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [brollLibrary, query, category]);

  return (
    <div className="dashboard-container">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>
            {mode === 'sfx' ? 'Biblioteca de Sonidos ClipGlass' : 'Recursos Visuales y B-Roll IA'}
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)' }}>
            {mode === 'sfx'
              ? '18 efectos de sonido WAV exclusivos, listos para previsualizar, descargar y mezclar en tus clips.'
              : 'Escenas B-Roll de alta resolución y motion graphics procedurales libres de derechos.'}
          </p>
        </div>
        <span className="badge-infinite">
          <Sparkles size={13} /> Gratis e ilimitado
        </span>
      </div>

      {/* Search & Category Filter */}
      <div className="glass-subtle" style={{ borderRadius: 20, padding: 14, marginBottom: 22, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
          <input
            className="glass-input"
            placeholder={mode === 'sfx' ? 'Buscar whoosh, pop, bass drop, cristal...' : 'Buscar tecnología, podcast, gaming, finanzas...'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ paddingLeft: 38 }}
          />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {categories.map((cat) => (
            <button
              key={cat}
              className={`chip-btn ${category === cat ? 'active' : ''}`}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {mode === 'sfx' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
          {filteredSfx.map((sfx, idx) => (
            <div key={sfx.id} className="glass-subtle" style={{ borderRadius: 20, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <button
                    className="btn-icon"
                    style={{ width: 40, height: 40, borderRadius: 13, background: 'rgba(34,197,94,0.14)', color: '#86efac' }}
                    onClick={() => onPlaySfx(sfx)}
                    title="Reproducir sonido"
                  >
                    <Play size={16} fill="currentColor" />
                  </button>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{sfx.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>
                      {sfx.category} · {sfx.duration.toFixed(2)}s
                    </div>
                  </div>
                </div>
                <a
                  href={sfx.url}
                  download={`${sfx.id}.wav`}
                  className="btn-icon"
                  title="Descargar WAV"
                >
                  <Download size={14} />
                </a>
              </div>

              <div className="waveform-mini">
                {Array.from({ length: 24 }).map((_, b) => {
                  const h = 5 + ((Math.sin(b * 0.9 + idx) * 0.5 + 0.5) * 16 * (sfx.energy || 0.7));
                  return (
                    <div
                      key={b}
                      className="waveform-bar"
                      style={{ height: `${Math.max(4, h)}px`, background: sfx.color }}
                    />
                  );
                })}
              </div>

              <p style={{ fontSize: 12.2, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {sfx.description}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="demo-grid">
          {filteredBroll.map((item) => (
            <div key={item.id} className="demo-card glass-subtle" style={{ cursor: 'default' }}>
              <img src={item.url} alt={item.title} />
              <div className="demo-overlay">
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span className="glass-pill" style={{ padding: '4px 10px', fontSize: 11, fontWeight: 600 }}>
                    {item.category}
                  </span>
                  <span className="chip-btn active">
                    {item.type === 'procedural' ? 'Motion B-Roll' : '4K Visual'}
                  </span>
                </div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 3, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ImageIcon size={14} color="#86efac" /> {item.title}
                  </div>
                  <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.75)' }}>{item.description}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
