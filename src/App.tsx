import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FolderOpen,
  Home,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  Loader2,
  Scissors,
  Sparkles,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  fetchCatalog,
  fetchProjects,
  startDemoProject,
  uploadVideoFile,
} from './lib/api';
import type { AppView, CatalogResponse, Project, SfxItem } from './types';
import { DashboardView } from './components/DashboardView';
import { LandingView } from './components/LandingView';
import { LibraryView } from './components/LibraryView';
import { StudioView } from './components/StudioView';

export function App() {
  const [view, setView] = useState<AppView>('landing');
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProject, setActiveProject] = useState<Project | null>(null);
  const [processingMsg, setProcessingMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; kind: 'success' | 'error' } | null>(null);

  const notify = (msg: string, kind: 'success' | 'error' = 'success') => {
    setToast({ msg, kind });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3400);
  };

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [view]);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch(() => notify('No se pudo conectar al servidor de FFmpeg', 'error'));
    fetchProjects()
      .then(setProjects)
      .catch(() => {});
  }, []);

  const handlePlaySfx = (sfx: SfxItem) => {
    try {
      const audio = new Audio(sfx.url);
      audio.volume = 0.72;
      audio.play().catch(() => {});
    } catch {
      notify('No se pudo reproducir el sonido');
    }
  };

  const handleUpload = async (
    file: File,
    opts: { aspectRatio?: string; captionStyleId?: string; clipCount?: number; transcript?: string } = {},
  ) => {
    setProcessingMsg('Analizando MP4 con FFmpeg, quitando silencios y generando clips...');
    try {
      const project = await uploadVideoFile(file, opts);
      setProjects((prev) => [project, ...prev]);
      setActiveProject(project);
      setView('studio');
      notify(`${project.clips.length} clips creados sin marca de agua`);
    } catch (err: any) {
      notify(err.message || 'Error al procesar el video', 'error');
    } finally {
      setProcessingMsg(null);
    }
  };

  const handleTryDemo = async (
    demoId: string,
    opts: { aspectRatio?: string; captionStyleId?: string } = {},
  ) => {
    setProcessingMsg('Cargando video demo, detectando silencios reales y creando clips...');
    try {
      const project = await startDemoProject(demoId, opts);
      setProjects((prev) => [project, ...prev]);
      setActiveProject(project);
      setView('studio');
      notify(`Demo lista: ${project.clips.length} clips con subtítulos Opus`);
    } catch (err: any) {
      notify(err.message || 'Error al iniciar la demo', 'error');
    } finally {
      setProcessingMsg(null);
    }
  };

  const handleUpdateProject = (next: Project) => {
    setActiveProject(next);
    setProjects((prev) => prev.map((p) => (p.id === next.id ? next : p)));
  };

  if (!catalog) {
    return (
      <div
        className="app-shell"
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}
      >
        <div className="glass" style={{ padding: '22px 28px', borderRadius: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Loader2 size={18} className="spin" color="#86efac" />
          <span style={{ fontWeight: 600 }}>Cargando ClipGlass Studio...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="app-content">
        {view === 'landing' ? (
          <LandingView
            captionStyles={catalog.captionStyles}
            demos={catalog.demos}
            onEnterDashboard={() => setView('dashboard')}
            onQuickUpload={(file) => handleUpload(file)}
            onTryDemo={(id) => handleTryDemo(id)}
            onOpenSfx={() => setView('sfx')}
          />
        ) : (
          <div className="workspace-layout">
            {/* Slim Glass Sidebar */}
            <aside className="workspace-sidebar">
              <div className="sidebar-stack">
                <button
                  className="brand-logo"
                  onClick={() => setView('landing')}
                  title="ClipGlass Inicio"
                  style={{ width: 42, height: 42, borderRadius: 14, marginBottom: 8 }}
                >
                  <Scissors size={18} strokeWidth={2.5} />
                </button>

                <button
                  className={`sidebar-btn ${view === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setView('dashboard')}
                  title="Panel principal"
                >
                  <Home size={18} />
                </button>

                {activeProject && (
                  <button
                    className={`sidebar-btn ${view === 'studio' ? 'active' : ''}`}
                    onClick={() => setView('studio')}
                    title="Estudio IA"
                  >
                    <Sparkles size={18} />
                  </button>
                )}

                <button
                  className={`sidebar-btn ${view === 'sfx' ? 'active' : ''}`}
                  onClick={() => setView('sfx')}
                  title="Biblioteca de Sonidos"
                >
                  <Volume2 size={18} />
                </button>

                <button
                  className={`sidebar-btn ${view === 'resources' ? 'active' : ''}`}
                  onClick={() => setView('resources')}
                  title="Recursos y B-Roll"
                >
                  <ImageIcon size={18} />
                </button>
              </div>

              <div className="sidebar-stack">
                <button
                  className="sidebar-btn"
                  onClick={() => setView('dashboard')}
                  title="Mis proyectos"
                >
                  <FolderOpen size={18} />
                </button>
              </div>
            </aside>

            {/* Main Workspace */}
            <div className="workspace-main">
              <header className="workspace-topbar">
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <button
                    onClick={() => setView('dashboard')}
                    style={{ fontWeight: 800, fontSize: 16, letterSpacing: '-0.02em' }}
                  >
                    ClipGlass
                  </button>
                  {activeProject && view === 'studio' && (
                    <>
                      <span style={{ color: 'var(--text-muted)' }}>/</span>
                      <span
                        style={{
                          fontSize: 13.5,
                          color: 'var(--text-secondary)',
                          maxWidth: 360,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {activeProject.title}
                      </span>
                    </>
                  )}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="badge-infinite">
                    <InfinityIcon size={14} /> Créditos infinitos
                  </span>
                  <button
                    className="btn-glass"
                    style={{ padding: '7px 14px', fontSize: 12.5 }}
                    onClick={() => setView('dashboard')}
                  >
                    <Upload size={13} /> Nuevo MP4
                  </button>
                </div>
              </header>

              {view === 'dashboard' && (
                <DashboardView
                  demos={catalog.demos}
                  projects={projects}
                  captionStyles={catalog.captionStyles}
                  onUploadVideo={(file, opts) => handleUpload(file, opts)}
                  onTryDemo={(id, opts) => handleTryDemo(id, opts)}
                  onOpenProject={(proj) => {
                    setActiveProject(proj);
                    setView('studio');
                  }}
                />
              )}

              {view === 'studio' && activeProject && (
                <StudioView
                  project={activeProject}
                  onUpdateProject={handleUpdateProject}
                  captionStyles={catalog.captionStyles}
                  brollLibrary={catalog.broll}
                  motionPresets={catalog.motionGraphics}
                  sfxLibrary={catalog.sfx}
                  onPlaySfx={handlePlaySfx}
                  onNotify={notify}
                />
              )}

              {(view === 'sfx' || view === 'resources') && (
                <LibraryView
                  mode={view}
                  sfxLibrary={catalog.sfx}
                  brollLibrary={catalog.broll}
                  onPlaySfx={handlePlaySfx}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Processing Modal */}
      {processingMsg && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(5,5,7,0.68)',
            backdropFilter: 'blur(14px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 90,
          }}
        >
          <div className="glass" style={{ padding: '28px 34px', borderRadius: 28, textAlign: 'center', maxWidth: 420 }}>
            <Loader2 size={28} className="spin" color="#86efac" style={{ marginBottom: 14 }} />
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>Procesando con IA y FFmpeg</div>
            <div style={{ fontSize: 13.5, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{processingMsg}</div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div
            className="toast glass"
            style={{
              borderColor: toast.kind === 'error' ? 'rgba(248, 113, 113, 0.45)' : 'rgba(134, 239, 172, 0.35)',
            }}
          >
            <CheckCircle2
              size={15}
              color={toast.kind === 'error' ? '#f87171' : '#86efac'}
            />
            <span>{toast.msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
