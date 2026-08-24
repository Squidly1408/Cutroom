import type { Asset, Clip, MediaClip } from '../types';
import { clamp } from '../lib/util';

interface AudioNodes {
  src: MediaElementAudioSourceNode;
  gain: GainNode;
}

/**
 * Owns the single WebAudio graph for the project: one MediaElementSource +
 * GainNode per playable asset, routed to the speakers (and, during export,
 * also to a MediaStreamAudioDestinationNode).
 */
class AudioEngine {
  private ctx: AudioContext | null = null;
  private nodes: Record<string, AudioNodes> = {};

  ensure(): AudioContext {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new Ctor();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  nodeFor(asset: Asset): AudioNodes | null {
    if (asset.type !== 'video' && asset.type !== 'audio') return null;
    if (this.nodes[asset.id]) return this.nodes[asset.id];
    const ctx = this.ensure();
    try {
      const el = asset.el as HTMLMediaElement;
      const src = ctx.createMediaElementSource(el);
      const gain = ctx.createGain();
      src.connect(gain);
      gain.connect(ctx.destination);
      el.muted = false; // was muted until routed through WebAudio
      this.nodes[asset.id] = { src, gain };
      return this.nodes[asset.id];
    } catch {
      return null;
    }
  }

  nodeMap(): Record<string, AudioNodes> {
    return this.nodes;
  }

  /** Pauses every media element backing the given clips. */
  pauseAll(clips: Clip[], assets: Record<string, Asset>): void {
    for (const c of clips) {
      if (!('assetId' in c)) continue;
      const a = assets[(c as MediaClip).assetId];
      const el = a?.el as HTMLMediaElement | undefined;
      if (el && 'pause' in el) el.pause();
    }
  }

  /**
   * Syncs every media element + gain node to the playhead.
   * `hard` forces currentTime to be reset even for small drift (used on seek/scrub).
   */
  syncToPlayhead(clips: Clip[], assets: Record<string, Asset>, playhead: number, playing: boolean, hard: boolean): void {
    const t = playhead;
    for (const c of clips) {
      if (c.type === 'image' || c.type === 'text') continue;
      const mc = c as MediaClip;
      const a = assets[mc.assetId];
      if (!a || !a.el) continue;
      const el = a.el as HTMLMediaElement;
      const active = t >= c.start && t < c.start + c.duration;
      if (active) {
        const localT = mc.in + (t - c.start) * (mc.speed || 1);
        const nd = this.nodeFor(a);
        if (nd) {
          let g = mc.muted ? 0 : mc.volume ?? 1;
          const into = t - c.start;
          const left = c.start + c.duration - t;
          if (mc.fadeIn > 0 && into < mc.fadeIn) g *= into / mc.fadeIn;
          if (mc.fadeOut > 0 && left < mc.fadeOut) g *= left / mc.fadeOut;
          nd.gain.gain.value = clamp(g, 0, 4);
        }
        el.playbackRate = mc.speed || 1;
        if (playing) {
          if (hard || Math.abs(el.currentTime - localT) > 0.3) {
            try {
              el.currentTime = localT;
            } catch {
              /* not seekable yet */
            }
          }
          if (el.paused) el.play().catch(() => {});
        } else {
          if (!el.paused) el.pause();
          try {
            if (Math.abs(el.currentTime - localT) > 0.03) el.currentTime = localT;
          } catch {
            /* not seekable yet */
          }
        }
      } else {
        if (!el.paused) el.pause();
        const nd = this.nodes[a.id];
        if (nd) nd.gain.gain.value = 0;
      }
    }
  }

  /** Routes every gain node to an additional destination (used for export). */
  connectExtra(dest: AudioNode): void {
    for (const nd of Object.values(this.nodes)) {
      try {
        nd.gain.connect(dest);
      } catch {
        /* already connected */
      }
    }
  }

  disconnectExtra(dest: AudioNode): void {
    for (const nd of Object.values(this.nodes)) {
      try {
        nd.gain.disconnect(dest);
      } catch {
        /* already disconnected */
      }
    }
  }
}

export const audioEngine = new AudioEngine();
