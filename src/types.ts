export type AssetType = 'video' | 'image' | 'audio';
export type ClipType = AssetType | 'text';

export interface Transform {
  x: number; // % of stage width, offset from center
  y: number; // % of stage height, offset from center
  scale: number;
  rotation: number; // degrees
}

export function defaultTransform(): Transform {
  return { x: 0, y: 0, scale: 1, rotation: 0 };
}

export interface Asset {
  id: string;
  type: AssetType;
  name: string;
  url: string;
  duration: number;
  width: number;
  height: number;
  el: HTMLVideoElement | HTMLAudioElement | HTMLImageElement;
  thumb: string | null;
  /** optional cached waveform image (data URL), audio assets only */
  _wave?: string;
}

/** Plain-data view of an asset, safe to persist / serialize. */
export interface AssetMeta {
  id: string;
  type: AssetType;
  name: string;
  duration: number;
  width: number;
  height: number;
}

export type TextAlign = 'left' | 'center' | 'right';
export type BackingStyle = 'none' | 'box';
export type FitMode = 'contain' | 'cover';

export interface BaseClip {
  id: string;
  type: ClipType;
  trackId: string;
  start: number;
  duration: number;
  opacity: number;
}

export interface MediaClip extends BaseClip {
  type: 'video' | 'image' | 'audio';
  assetId: string;
  in: number;
  out: number;
  speed: number;
  // visual (video/image only, harmless on audio)
  transform: Transform;
  fit: FitMode;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  // audio (video/audio only, harmless on image)
  volume: number;
  muted: boolean;
  fadeIn: number;
  fadeOut: number;
}

export interface TextClip extends BaseClip {
  type: 'text';
  text: string;
  font: string;
  fontSize: number; // % of stage height
  color: string;
  align: TextAlign;
  bold: boolean;
  italic: boolean;
  bg: BackingStyle;
  bgColor: string;
  bgOpacity: number;
  stroke: number; // % of font size
  strokeColor: string;
  shadow: boolean;
  transform: Transform;
  posX: number; // % anchor
  posY: number; // % anchor
}

export type Clip = MediaClip | TextClip;

/**
 * A patch that may set any field from either clip variant. `keyof (A|B)` in
 * TS only yields fields common to both, so a plain `Partial<Clip>` can't
 * express e.g. `{ text: '...' }` — this intersection of partials can.
 */
export type ClipPatch = Partial<MediaClip> & Partial<TextClip>;

export interface Track {
  id: string;
  type: 'overlay' | 'video' | 'audio';
  label: string;
}

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '21:9';

export interface ProjectFile {
  version: 1;
  ratio: AspectRatio;
  resHeight: number;
  fps: number;
  clips: Clip[];
  assets: AssetMeta[];
}
