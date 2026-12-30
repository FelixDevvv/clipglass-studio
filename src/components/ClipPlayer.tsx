import React, { useEffect, useRef } from 'react';
import type { BrollLayer, CaptionStyle, ClipItem } from '../types';
import { SubtitleRenderer } from './SubtitleRenderer';

interface ClipPlayerProps {
  clip: ClipItem;
  styleDef: CaptionStyle;
  isPlaying: boolean;
  onTogglePlay: () => void;
  relativeTime: number;
  onTimeUpdate: (relTime: number) => void;
  seekRequest?: { time: number; seq: number } | null;
  muted?: boolean;
}

const ProceduralBrollCanvas: React.FC<{ broll: BrollLayer; relTime: number }> = ({ broll, relTime }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Rich dark glass backdrop
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#071310');
    bg.addColorStop(0.5, '#090d14');
    bg.addColorStop(1, '#040608');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const t = relTime;

    if (broll.shader === 'growth-chart') {
      // Soft grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      ctx.lineWidth = 1;
      for (let y = 80; y < h; y += 80) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      // Rising emerald curve
      const prog = Math.min(1, ((t - broll.startTime) / Math.max(0.8, broll.endTime - broll.startTime)) * 1.15);
      ctx.beginPath();
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 5;
      ctx.shadowColor = 'rgba(74, 222, 128, 0.7)';
      ctx.shadowBlur = 18;
      const maxX = w * 0.1 + w * 0.8 * Math.max(0.05, prog);
      for (let x = w * 0.1; x <= maxX; x += 8) {
        const nx = (x - w * 0.1) / (w * 0.8);
        const y = h * 0.72 - Math.pow(nx, 1.55) * h * 0.42 - Math.sin(nx * 14 + t * 2) * 8;
        if (x === w * 0.1) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#bbf7d0';
      ctx.font = '800 54px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`+${Math.round(340 * Math.max(0.15, prog))}%`, w / 2, h * 0.28);
      ctx.fillStyle = 'rgba(226,232,240,0.72)';
      ctx.font = '600 18px Inter, sans-serif';
      ctx.fillText('CRECIMIENTO ORGÁNICO', w / 2, h * 0.34);
    } else if (broll.shader === 'code-stream') {
      ctx.font = '600 14px monospace';
      const lines = [
        'const clip = await ai.extractViralHook(video);',
        'await ffmpeg.removeSilences({ threshold: "-32dB" });',
        'captions.applyGradient(["#FFFFFF", "#4ADE80", "#FACC15"]);',
        'broll.syncToBeat("whoosh.wav", { offset: -0.12 });',
        'motion.addLowerThird("Paso #1: Retención");',
        'export.renderMP4({ watermark: false, credits: Infinity });',
      ];
      for (let i = 0; i < 14; i++) {
        const y = ((i * 42 + t * 65) % (h + 40)) - 20;
        const txt = lines[i % lines.length];
        ctx.fillStyle = i % 3 === 0 ? 'rgba(74,222,128,0.85)' : i % 3 === 1 ? 'rgba(250,204,21,0.7)' : 'rgba(226,232,240,0.45)';
        ctx.fillText(txt, 24, y);
      }
    } else if (broll.shader === 'audio-waves') {
      const bars = 26;
      const barW = (w * 0.78) / bars;
      const startX = w * 0.11;
      for (let i = 0; i < bars; i++) {
        const amp = Math.abs(Math.sin(t * 5.2 + i * 0.45)) * 0.7 + 0.15;
        const bh = amp * h * 0.34;
        const x = startX + i * barW;
        const grad = ctx.createLinearGradient(0, h / 2 - bh / 2, 0, h / 2 + bh / 2);
        grad.addColorStop(0, '#86efac');
        grad.addColorStop(0.5, '#22c55e');
        grad.addColorStop(1, '#facc15');
        ctx.fillStyle = grad;
        ctx.fillRect(x, h / 2 - bh / 2, barW * 0.62, bh);
      }
    } else {
      // light-leaks
      const x1 = w * (0.3 + 0.35 * Math.sin(t * 1.1));
      const y1 = h * (0.4 + 0.2 * Math.cos(t * 0.9));
      const rg1 = ctx.createRadialGradient(x1, y1, 10, x1, y1, w * 0.65);
      rg1.addColorStop(0, 'rgba(74, 222, 128, 0.55)');
      rg1.addColorStop(0.5, 'rgba(250, 204, 21, 0.25)');
      rg1.addColorStop(1, 'transparent');
      ctx.fillStyle = rg1;
      ctx.fillRect(0, 0, w, h);
    }
  }, [broll, relTime]);

  return (
    <canvas
      ref={canvasRef}
      width={360}
      height={640}
      style={{ width: '100%', height: '100%', display: 'block', objectFit: 'cover' }}
    />
  );
};

export const ClipPlayer: React.FC<ClipPlayerProps> = ({
  clip,
  styleDef,
  isPlaying,
  onTogglePlay,
  relativeTime,
  onTimeUpdate,
  seekRequest,
  muted = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const triggeredSfxRef = useRef<Set<string>>(new Set());
  const prevRelRef = useRef(0);

  // Sync play/pause
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isPlaying) {
      if (vid.currentTime < clip.startTime || vid.currentTime >= clip.endTime - 0.08) {
        vid.currentTime = clip.startTime;
        triggeredSfxRef.current.clear();
      }
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isPlaying, clip.id, clip.startTime, clip.endTime]);

  // Handle explicit seek
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid || !seekRequest) return;
    vid.currentTime = clip.startTime + Math.max(0, Math.min(clip.duration, seekRequest.time));
    triggeredSfxRef.current.clear();
    prevRelRef.current = seekRequest.time;
  }, [seekRequest, clip.startTime, clip.duration]);

  // Reset when switching clip
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = clip.startTime;
    triggeredSfxRef.current.clear();
    prevRelRef.current = 0;
  }, [clip.id, clip.startTime]);

  const handleVideoTimeUpdate = () => {
    const vid = videoRef.current;
    if (!vid) return;

    let rel = vid.currentTime - clip.startTime;

    // Loop back cleanly at end of clip
    if (rel >= clip.duration) {
      vid.currentTime = clip.startTime;
      rel = 0;
      triggeredSfxRef.current.clear();
      prevRelRef.current = 0;
      onTimeUpdate(0);
      return;
    }

    // Real silence skipping during preview when enabled!
    if (clip.removeSilences && isPlaying && Array.isArray(clip.silences)) {
      for (const s of clip.silences) {
        if (rel >= s.start && rel < s.end - 0.06) {
          vid.currentTime = clip.startTime + s.end;
          rel = s.end;
          break;
        }
      }
    }

    // Fire SFX audio cues synced to timeline
    if (isPlaying && !muted && Array.isArray(clip.sfxTracks)) {
      for (const sfx of clip.sfxTracks) {
        const passed = prevRelRef.current <= sfx.startTime + 0.08 && rel >= sfx.startTime;
        if (passed && !triggeredSfxRef.current.has(sfx.id)) {
          triggeredSfxRef.current.add(sfx.id);
          try {
            const audio = new Audio(sfx.url);
            audio.volume = Math.max(0, Math.min(1, sfx.volume ?? 0.65));
            audio.play().catch(() => {});
          } catch {
            // ignore autoplay errors
          }
        }
      }
    }

    prevRelRef.current = Math.max(0, rel);
    onTimeUpdate(Math.max(0, rel));
  };

  const ratioClass =
    clip.aspectRatio === '16:9'
      ? 'ratio-16-9'
      : clip.aspectRatio === '1:1'
        ? 'ratio-1-1'
        : 'ratio-9-16';

  const activeBroll = (clip.brolls || []).find(
    (b) => relativeTime >= b.startTime && relativeTime <= b.endTime,
  );

  const activeMotions = (clip.motionGraphics || []).filter(
    (m) => relativeTime >= m.startTime && relativeTime <= m.endTime,
  );

  const hasZoomPunch = activeMotions.some((m) => m.type === 'zoom-punch');
  const progressBar = activeMotions.find((m) => m.type === 'progress-bar');

  return (
    <div className={`player-canvas ${ratioClass}`} onClick={onTogglePlay} style={{ cursor: 'pointer' }}>
      <video
        ref={videoRef}
        src={clip.videoUrl}
        className="player-video"
        playsInline
        muted={muted}
        onTimeUpdate={handleVideoTimeUpdate}
        style={{
          transform: hasZoomPunch ? 'scale(1.18)' : 'scale(1)',
          filter:
            clip.colorGrade === 'cinema'
              ? 'contrast(1.1) saturate(1.16) brightness(0.97)'
              : 'none',
        }}
      />

      {/* Active B-Roll Layer */}
      {activeBroll && (
        <div
          className="motion-enter"
          style={{
            position: 'absolute',
            inset: activeBroll.layout === 'split' ? '0 0 50% 0' : 0,
            zIndex: 4,
            opacity: activeBroll.opacity ?? 0.92,
            pointerEvents: 'none',
            overflow: 'hidden',
            borderBottom: activeBroll.layout === 'split' ? '2px solid rgba(255,255,255,0.22)' : 'none',
          }}
        >
          {activeBroll.type === 'procedural' ? (
            <ProceduralBrollCanvas broll={activeBroll} relTime={relativeTime} />
          ) : (
            <img
              src={activeBroll.url}
              alt={activeBroll.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: `scale(${1 + Math.max(0, relativeTime - activeBroll.startTime) * 0.035})`,
                transition: 'transform 0.2s linear',
              }}
            />
          )}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, transparent 45%, rgba(0,0,0,0.55) 100%)',
            }}
          />
        </div>
      )}

      {/* Motion Graphics Overlays */}
      {activeMotions.map((m) => {
        if (m.type === 'hook-banner') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                top: '6%',
                left: '7%',
                right: '7%',
                zIndex: 12,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  display: 'inline-block',
                  padding: '8px 16px',
                  borderRadius: 14,
                  background: 'rgba(10, 12, 16, 0.72)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(134, 239, 172, 0.45)',
                  boxShadow: '0 10px 28px rgba(0,0,0,0.5)',
                  fontSize: 13,
                  fontWeight: 900,
                  letterSpacing: '0.03em',
                  color: '#bbf7d0',
                }}
              >
                {m.title}
              </div>
            </div>
          );
        }

        if (m.type === 'title-card') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                top: '18%',
                left: '8%',
                right: '8%',
                zIndex: 12,
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  padding: '14px 18px',
                  borderRadius: 20,
                  background: 'rgba(12, 14, 18, 0.64)',
                  backdropFilter: 'blur(24px)',
                  border: '1px solid rgba(255,255,255,0.22)',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
                }}
              >
                <div style={{ fontSize: 18, fontWeight: 900, lineHeight: 1.15, color: '#fff' }}>{m.title}</div>
                {m.subtitle && (
                  <div style={{ fontSize: 11, fontWeight: 600, color: '#86efac', marginTop: 4 }}>{m.subtitle}</div>
                )}
              </div>
            </div>
          );
        }

        if (m.type === 'lower-third') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                left: '6%',
                bottom: '30%',
                zIndex: 12,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  padding: '9px 14px',
                  borderRadius: 14,
                  background: 'rgba(10, 12, 16, 0.72)',
                  backdropFilter: 'blur(18px)',
                  borderLeft: '3px solid #4ade80',
                  borderTop: '1px solid rgba(255,255,255,0.16)',
                  borderRight: '1px solid rgba(255,255,255,0.12)',
                  borderBottom: '1px solid rgba(255,255,255,0.12)',
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 800, color: '#fff' }}>{m.title}</div>
                <div style={{ fontSize: 10.5, color: 'rgba(226,232,240,0.78)' }}>{m.subtitle}</div>
              </div>
            </div>
          );
        }

        if (m.type === 'stat-badge') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                right: '7%',
                top: '16%',
                zIndex: 12,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  padding: '10px 14px',
                  borderRadius: 16,
                  background: 'rgba(8, 22, 14, 0.78)',
                  backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(250, 204, 21, 0.5)',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 22, fontWeight: 900, color: '#fde047', lineHeight: 1 }}>{m.title}</div>
                <div style={{ fontSize: 9.5, color: '#bbf7d0', marginTop: 3, fontWeight: 700 }}>{m.subtitle}</div>
              </div>
            </div>
          );
        }

        if (m.type === 'cta-pill') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                bottom: '28%',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 12,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  padding: '8px 18px',
                  borderRadius: 999,
                  background: 'linear-gradient(180deg, #4ade80 0%, #16a34a 100%)',
                  color: '#052e16',
                  fontSize: 12.5,
                  fontWeight: 900,
                  boxShadow: '0 8px 24px rgba(34,197,94,0.5)',
                  whiteSpace: 'nowrap',
                }}
              >
                {m.title}
              </div>
            </div>
          );
        }

        if (m.type === 'emoji-burst') {
          return (
            <div
              key={m.id}
              className="motion-enter"
              style={{
                position: 'absolute',
                right: '10%',
                top: '28%',
                fontSize: 48,
                zIndex: 13,
                filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.6))',
                pointerEvents: 'none',
              }}
            >
              {m.title}
            </div>
          );
        }

        return null;
      })}

      {/* Live Word-by-Word Gradient Subtitles */}
      <SubtitleRenderer
        words={clip.words}
        currentTime={relativeTime}
        settings={clip.captionSettings}
        styleDef={styleDef}
      />

      {/* Gradient Progress Bar */}
      {progressBar && (
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 4,
            background: 'rgba(255,255,255,0.16)',
            zIndex: 16,
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, (relativeTime / Math.max(0.1, clip.duration)) * 100)}%`,
              background: 'linear-gradient(90deg, #22c55e, #86efac, #fde047)',
            }}
          />
        </div>
      )}

      {/* Subtle play indicator when paused */}
      {!isPlaying && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 15,
            background: 'rgba(0,0,0,0.16)',
            pointerEvents: 'none',
          }}
        >
          <div
            className="glass-pill"
            style={{
              width: 58,
              height: 58,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};
