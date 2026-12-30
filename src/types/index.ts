export interface SilenceRange {
  start: number;
  end: number;
}

export interface WordTiming {
  id: string;
  word: string;
  start: number;
  end: number;
}

export interface CaptionSettings {
  styleId: string;
  fontSize: number;
  position: 'top' | 'center' | 'bottom';
  uppercase: boolean;
  wordsPerLine: number;
  animation: 'pop' | 'smooth' | 'bounce';
}

export interface CaptionStyle {
  id: string;
  name: string;
  badge: string;
  description: string;
  fontFamily: string;
  uppercase: boolean;
  wordsPerLine: number;
  activeBg: 'none' | 'glass' | 'box' | 'glow' | 'soft-bar';
  strokeWidth: number;
  colors: {
    futureTop: string;
    futureBottom: string;
    activeTop: string;
    activeBottom: string;
    prevTop: string;
    prevBottom: string;
  };
}

export interface BrollLayer {
  id: string;
  assetId: string;
  title: string;
  type: 'image' | 'procedural';
  shader?: string | null;
  url: string;
  startTime: number;
  endTime: number;
  layout: 'fullscreen' | 'split';
  opacity: number;
}

export interface MotionGraphicLayer {
  id: string;
  presetId: string;
  type:
    | 'title-card'
    | 'lower-third'
    | 'stat-badge'
    | 'hook-banner'
    | 'cta-pill'
    | 'zoom-punch'
    | 'progress-bar'
    | 'emoji-burst';
  title: string;
  subtitle: string;
  startTime: number;
  endTime: number;
  accent: string;
}

export interface SfxTrack {
  id: string;
  sfxId: string;
  name: string;
  url: string;
  startTime: number;
  duration: number;
  volume: number;
}

export interface SfxItem {
  id: string;
  name: string;
  category: string;
  duration: number;
  url: string;
  tags: string[];
  description: string;
  energy: number;
  color: string;
}

export interface BrollItem {
  id: string;
  title: string;
  category: string;
  type: 'image' | 'procedural';
  shader?: string;
  url: string;
  tags: string[];
  accent: string;
  description: string;
}

export interface MotionPreset {
  id: string;
  name: string;
  type: MotionGraphicLayer['type'];
  category: string;
  description: string;
  defaultTitle: string;
  defaultSubtitle: string;
}

export interface ClipItem {
  id: string;
  index: number;
  title: string;
  hookSummary: string;
  viralScore: number;
  hookScore: number;
  flowScore: number;
  startTime: number;
  endTime: number;
  duration: number;
  thumbnail: string;
  videoUrl: string;
  aspectRatio: '9:16' | '16:9' | '1:1';
  removeSilences: boolean;
  silences: SilenceRange[];
  colorGrade: 'natural' | 'cinema';
  words: WordTiming[];
  captionSettings: CaptionSettings;
  brolls: BrollLayer[];
  motionGraphics: MotionGraphicLayer[];
  sfxTracks: SfxTrack[];
  exportUrl?: string | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  actions?: { type: string; label: string }[];
}

export interface Project {
  id: string;
  title: string;
  videoUrl: string;
  thumbnail?: string;
  duration: number;
  width: number;
  height: number;
  sizeBytes: number;
  silences: SilenceRange[];
  clips: ClipItem[];
  createdAt: string;
  isDemo?: boolean;
  chatHistory: ChatMessage[];
}

export interface DemoProject {
  id: string;
  title: string;
  category: string;
  videoUrl: string;
  thumbnail: string;
  duration: number;
  clipsCount: number;
  description: string;
}

export interface CatalogResponse {
  sfx: SfxItem[];
  broll: BrollItem[];
  motionGraphics: MotionPreset[];
  captionStyles: CaptionStyle[];
  demos: DemoProject[];
}

export type AppView = 'landing' | 'dashboard' | 'studio' | 'sfx' | 'resources';
