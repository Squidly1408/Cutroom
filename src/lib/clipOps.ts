import type { Clip } from '../types';

/** If a clip overlaps another clip on the same track, nudge it to the first free slot after. */
export function avoidOverlap(clip: Clip, clips: Clip[]): void {
  const same = clips
    .filter((c) => c.trackId === clip.trackId && c.id !== clip.id)
    .sort((a, b) => a.start - b.start);
  for (const c of same) {
    if (clip.start < c.start + c.duration && clip.start + clip.duration > c.start) {
      clip.start = c.start + c.duration + 0.02;
    }
  }
}

export function totalDuration(clips: Clip[]): number {
  return clips.reduce((m, c) => Math.max(m, c.start + c.duration), 0);
}

export function activeClipsAt(clips: Clip[], t: number): Clip[] {
  return clips.filter((c) => t >= c.start && t < c.start + c.duration);
}

/** Snaps a time to nearby clip edges / the playhead, within a pixel tolerance. */
export function snapTime(t: number, clips: Clip[], playhead: number, pps: number, excludeId: string | null): number {
  const tol = 8 / pps;
  const points = [0, playhead];
  for (const c of clips) {
    if (c.id === excludeId) continue;
    points.push(c.start, c.start + c.duration);
  }
  for (const p of points) {
    if (Math.abs(t - p) < tol) return p;
  }
  return t;
}
