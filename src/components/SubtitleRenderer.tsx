import React from 'react';
import type { CaptionSettings, CaptionStyle, WordTiming } from '../types';

interface SubtitleRendererProps {
  words: WordTiming[];
  currentTime: number;
  settings: CaptionSettings;
  styleDef: CaptionStyle;
  compact?: boolean;
}

export const SubtitleRenderer: React.FC<SubtitleRendererProps> = ({
  words,
  currentTime,
  settings,
  styleDef,
  compact = false,
}) => {
  if (!words || words.length === 0) return null;

  const wordsPerLine = Math.max(2, Math.min(6, settings.wordsPerLine || styleDef.wordsPerLine || 4));
  const uppercase = settings.uppercase ?? styleDef.uppercase;

  // Determine which word index is currently spoken
  let activeIndex = words.findIndex((w) => currentTime >= w.start && currentTime < w.end);
  if (activeIndex === -1) {
    // If between words or past start, pick last started word
    for (let i = words.length - 1; i >= 0; i--) {
      if (currentTime >= words[i].start) {
        activeIndex = i;
        break;
      }
    }
    if (activeIndex === -1) activeIndex = 0;
  }

  const chunkStart = Math.floor(activeIndex / wordsPerLine) * wordsPerLine;
  const chunk = words.slice(chunkStart, chunkStart + wordsPerLine);
  const localActiveIdx = activeIndex - chunkStart;

  const posStyle: React.CSSProperties =
    settings.position === 'top'
      ? { top: compact ? '14%' : '12%', bottom: 'auto' }
      : settings.position === 'center'
        ? { top: '50%', transform: 'translateY(-50%)', bottom: 'auto' }
        : { bottom: compact ? '12%' : '13%', top: 'auto' };

  const containerStyle: React.CSSProperties = {
    position: 'absolute',
    left: '6%',
    right: '6%',
    textAlign: 'center',
    zIndex: 14,
    pointerEvents: 'none',
    display: 'flex',
    justifyContent: 'center',
    ...posStyle,
  };

  const innerStyle: React.CSSProperties =
    styleDef.activeBg === 'glass'
      ? {
          padding: compact ? '8px 14px' : '11px 20px',
          borderRadius: '20px',
          background: 'rgba(12, 14, 18, 0.56)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 12px 32px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.22)',
        }
      : styleDef.activeBg === 'soft-bar'
        ? {
            padding: compact ? '6px 12px' : '8px 18px',
            borderRadius: '14px',
            background: 'rgba(0, 0, 0, 0.58)',
            backdropFilter: 'blur(12px)',
          }
        : {};

  const fontSizePx = compact ? Math.max(16, Math.round(settings.fontSize * 0.48)) : Math.max(20, Math.round(settings.fontSize * 0.72));

  return (
    <div style={containerStyle}>
      <div
        style={{
          fontFamily: `'${styleDef.fontFamily}', 'Montserrat', 'Inter', sans-serif`,
          fontSize: `${fontSizePx}px`,
          lineHeight: 1.18,
          letterSpacing: styleDef.id === 'hormozi-bold' ? '-0.03em' : '-0.02em',
          maxWidth: '100%',
          ...innerStyle,
        }}
      >
        {chunk.map((item, idx) => {
          const isCurrent = idx === localActiveIdx;
          const isPrev = idx === localActiveIdx - 1;
          const isEarlier = idx < localActiveIdx - 1;
          const label = uppercase ? item.word.toUpperCase() : item.word;

          let gradient = `linear-gradient(180deg, ${styleDef.colors.futureTop} 0%, ${styleDef.colors.futureBottom} 100%)`;
          let transform = 'scale(1)';
          let filter = 'drop-shadow(0 2px 3px rgba(0,0,0,0.95))';
          let extraClass = 'sub-word';

          if (isCurrent) {
            if (styleDef.activeBg === 'box') {
              extraClass = 'sub-word box-active';
            } else {
              gradient = `linear-gradient(180deg, ${styleDef.colors.activeTop} 0%, ${styleDef.colors.activeBottom} 100%)`;
              transform = 'scale(1.1) translateY(-1px)';
              filter =
                styleDef.activeBg === 'glow'
                  ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.95)) drop-shadow(0 0 18px rgba(74,222,128,0.8))'
                  : 'drop-shadow(0 3px 6px rgba(0,0,0,0.96)) drop-shadow(0 0 12px rgba(34,197,94,0.48))';
            }
          } else if (isPrev || isEarlier) {
            // Previous word highlighted with yellow-to-light-yellow gradient
            gradient = `linear-gradient(180deg, ${styleDef.colors.prevTop} 0%, ${styleDef.colors.prevBottom} 100%)`;
            filter = isPrev
              ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.94)) drop-shadow(0 0 10px rgba(250,204,21,0.34))'
              : 'drop-shadow(0 2px 3px rgba(0,0,0,0.92))';
          }

          if (extraClass.includes('box-active')) {
            return (
              <span key={item.id || idx} className={extraClass}>
                {label}
              </span>
            );
          }

          return (
            <span
              key={item.id || idx}
              className="sub-word"
              style={{
                backgroundImage: gradient,
                transform,
                filter,
                opacity: isEarlier ? 0.92 : 1,
                WebkitTextStroke:
                  styleDef.strokeWidth >= 5 ? '0.6px rgba(0,0,0,0.45)' : undefined,
              }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
};
