import { create } from 'zustand';
import type { Asset } from '../types';
import type { AspectRatio, Clip, ClipPatch, MediaClip, Track, TextClip } from '../types';
import { defaultTransform } from '../types';
import { uid, clamp } from '../lib/util';
import { avoidOverlap, totalDuration as calcTotalDuration } from '../lib/clipOps';
import * as history from './history';

export const TRACKS: Track[] = [
  { id: 't-text', type: 'overlay', label: 'Text / Images' },
  { id: 't-video', type: 'video', label: 'Video' },
  { id: 't-audio', type: 'audio', label: 'Audio' },
];

interface ProjectState {
  clips: Clip[];
  tracks: Track[];
  ratio: AspectRatio;
  resHeight: number;
  fps: number;
  playhead: number;
  selected: string | null;
  pps: number;
  playing: boolean;
  canUndo: boolean;
  canRedo: boolean;

  setRatio: (r: AspectRatio) => void;
  setResHeight: (h: number) => void;
  setFps: (fps: number) => void;
  setPps: (pps: number) => void;
  setPlayhead: (t: number) => void;
  setPlaying: (p: boolean) => void;
  select: (id: string | null) => void;

  addClipFromAsset: (asset: Asset, atTime: number) => Clip;
  addTextClip: (atTime: number) => TextClip;
  updateClip: (id: string, patch: ClipPatch) => void;
  removeClip: (id: string) => void;
  removeClipsByAsset: (assetId: string) => void;

  deleteSelected: () => void;
  duplicateSelected: () => void;
  splitAtPlayhead: () => void;
  detachAudio: () => 'ok' | 'no-video-selected';

  commitHistory: () => void;
  undo: () => void;
  redo: () => void;

  loadProject: (patch: { ratio: AspectRatio; resHeight: number; fps: number; clips: Clip[] }) => void;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  clips: [],
  tracks: TRACKS,
  ratio: '16:9',
  resHeight: 1080,
  fps: 30,
  playhead: 0,
  selected: null,
  pps: 70,
  playing: false,
  canUndo: false,
  canRedo: false,

  setRatio: (ratio) => set({ ratio }),
  setResHeight: (resHeight) => set({ resHeight }),
  setFps: (fps) => set({ fps }),
  setPps: (pps) => set({ pps }),
  setPlayhead: (t) => set({ playhead: Math.max(0, t) }),
  setPlaying: (playing) => set({ playing }),
  select: (id) => set({ selected: id }),

  addClipFromAsset: (asset, atTime) => {
    const trackId = asset.type === 'video' ? 't-video' : asset.type === 'audio' ? 't-audio' : 't-text';
    const dur = asset.type === 'image' ? 5 : asset.duration;
    const clip: MediaClip = {
      id: 'c' + uid(),
      assetId: asset.id,
      type: asset.type,
      trackId,
      start: Math.max(0, atTime || 0),
      duration: dur,
      in: 0,
      out: dur,
      speed: 1,
      transform: defaultTransform(),
      opacity: 1,
      fit: 'contain',
      brightness: 100,
      contrast: 100,
      saturation: 100,
      blur: 0,
      volume: 1,
      muted: false,
      fadeIn: 0,
      fadeOut: 0,
    };
    const clips = get().clips.slice();
    avoidOverlap(clip, clips);
    clips.push(clip);
    set({ clips, selected: clip.id });
    get().commitHistory();
    return clip;
  },

  addTextClip: (atTime) => {
    const state = get();
    const clip: TextClip = {
      id: 'c' + uid(),
      type: 'text',
      trackId: 't-text',
      start: Math.max(0, atTime ?? state.playhead),
      duration: 4,
      opacity: 1,
      text: 'Your text here',
      font: 'Anton',
      fontSize: 9,
      color: '#ffffff',
      align: 'center',
      bold: false,
      italic: false,
      bg: 'none',
      bgColor: '#000000',
      bgOpacity: 0.5,
      stroke: 0,
      strokeColor: '#000000',
      shadow: true,
      transform: defaultTransform(),
      posX: 50,
      posY: 80,
    };
    const clips = state.clips.slice();
    avoidOverlap(clip, clips);
    clips.push(clip);
    set({ clips, selected: clip.id });
    get().commitHistory();
    return clip;
  },

  updateClip: (id, patch) => {
    set((s) => ({
      clips: s.clips.map((c) => (c.id === id ? ({ ...c, ...patch } as Clip) : c)),
    }));
  },

  removeClip: (id) => {
    set((s) => ({
      clips: s.clips.filter((c) => c.id !== id),
      selected: s.selected === id ? null : s.selected,
    }));
    get().commitHistory();
  },

  removeClipsByAsset: (assetId) => {
    set((s) => ({ clips: s.clips.filter((c) => !('assetId' in c) || c.assetId !== assetId) }));
    get().commitHistory();
  },

  deleteSelected: () => {
    const { selected } = get();
    if (!selected) return;
    get().removeClip(selected);
  },

  duplicateSelected: () => {
    const state = get();
    const c = state.clips.find((x) => x.id === state.selected);
    if (!c) return;
    const n: Clip = { ...c, transform: 'transform' in c ? { ...c.transform } : undefined, id: 'c' + uid(), start: c.start + c.duration + 0.05 } as Clip;
    const clips = state.clips.slice();
    avoidOverlap(n, clips);
    clips.push(n);
    set({ clips, selected: n.id });
    get().commitHistory();
  },

  splitAtPlayhead: () => {
    const state = get();
    const t = state.playhead;
    const c = state.clips.find((x) => x.id === state.selected) ?? state.clips.find((x) => t >= x.start && t < x.start + x.duration);
    if (!c || !(t > c.start + 0.05 && t < c.start + c.duration - 0.05)) return;

    const left: Clip = { ...c, transform: 'transform' in c ? { ...c.transform } : undefined } as Clip;
    const right: Clip = { ...c, transform: 'transform' in c ? { ...c.transform } : undefined, id: 'c' + uid() } as Clip;
    const leftDur = t - c.start;
    left.duration = leftDur;
    right.start = t;
    right.duration = c.duration - leftDur;
    if (c.type !== 'text') {
      const mc = c as MediaClip;
      const split = mc.in + leftDur * (mc.speed || 1);
      (left as MediaClip).out = split;
      (right as MediaClip).in = split;
    }
    const clips = state.clips.filter((x) => x.id !== c.id);
    clips.push(left, right);
    set({ clips, selected: right.id });
    get().commitHistory();
  },

  detachAudio: () => {
    const state = get();
    const c = state.clips.find((x) => x.id === state.selected);
    if (!c || c.type !== 'video') return 'no-video-selected';
    const audio: MediaClip = { ...(c as MediaClip), transform: { ...(c as MediaClip).transform }, id: 'c' + uid(), type: 'audio', trackId: 't-audio' };
    const clips = state.clips.map((x) => (x.id === c.id ? { ...x, muted: true } as Clip : x));
    avoidOverlap(audio, clips);
    clips.push(audio);
    set({ clips, selected: audio.id });
    get().commitHistory();
    return 'ok';
  },

  commitHistory: () => {
    history.pushHistory(get().clips);
    set({ canUndo: history.canUndo(), canRedo: history.canRedo() });
  },

  undo: () => {
    const clips = history.undo(get().clips);
    if (!clips) return;
    set((s) => ({ clips, selected: s.selected && clips.find((c) => c.id === s.selected) ? s.selected : null, canUndo: history.canUndo(), canRedo: history.canRedo() }));
  },

  redo: () => {
    const clips = history.redo(get().clips);
    if (!clips) return;
    set((s) => ({ clips, selected: s.selected && clips.find((c) => c.id === s.selected) ? s.selected : null, canUndo: history.canUndo(), canRedo: history.canRedo() }));
  },

  loadProject: ({ ratio, resHeight, fps, clips }) => {
    history.initHistory(clips);
    set({ ratio, resHeight, fps, clips, selected: null, canUndo: false, canRedo: false });
  },
}));

// ---- non-reactive helpers for imperative code (RAF loops, export, drag handlers) ----
export const getProjectState = () => useProjectStore.getState();
export const totalDuration = (): number => calcTotalDuration(useProjectStore.getState().clips);
export const clampPlayhead = (t: number): number => clamp(t, 0, totalDuration());
