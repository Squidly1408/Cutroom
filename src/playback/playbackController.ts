import { audioEngine } from '../audio/audioEngine';
import { useAssetsStore } from '../store/assetsStore';
import { totalDuration, useProjectStore } from '../store/projectStore';
import { clamp } from '../lib/util';

let rafId: number | null = null;
let playStartWall = 0;
let playStartHead = 0;

function clips() {
  return useProjectStore.getState().clips;
}
function assets() {
  return useAssetsStore.getState().assets;
}

export function play(): void {
  const state = useProjectStore.getState();
  if (state.playing) return;
  audioEngine.ensure();
  const dur = totalDuration();
  let playhead = state.playhead;
  if (playhead >= dur - 0.02) playhead = 0;
  playStartWall = performance.now() / 1000;
  playStartHead = playhead;
  useProjectStore.setState({ playing: true, playhead });
  audioEngine.syncToPlayhead(clips(), assets(), playhead, true, true);
  loop();
}

export function pause(): void {
  useProjectStore.setState({ playing: false });
  if (rafId !== null) cancelAnimationFrame(rafId);
  rafId = null;
  audioEngine.pauseAll(clips(), assets());
}

export function togglePlay(): void {
  useProjectStore.getState().playing ? pause() : play();
}

function loop(): void {
  if (!useProjectStore.getState().playing) return;
  const now = performance.now() / 1000;
  let playhead = playStartHead + (now - playStartWall);
  const dur = totalDuration();
  if (playhead >= dur) {
    useProjectStore.setState({ playhead: dur });
    pause();
    return;
  }
  useProjectStore.setState({ playhead });
  audioEngine.syncToPlayhead(clips(), assets(), playhead, false, false);
  rafId = requestAnimationFrame(loop);
}

/** Scrubs the playhead without touching play/pause state (used while dragging the ruler/timeline). */
export function scrub(t: number): void {
  const playhead = Math.max(0, t);
  useProjectStore.setState({ playhead });
  audioEngine.syncToPlayhead(clips(), assets(), playhead, true, true);
}

export function seek(t: number): void {
  const wasPlaying = useProjectStore.getState().playing;
  if (wasPlaying) pause();
  const playhead = clamp(t, 0, totalDuration());
  useProjectStore.setState({ playhead });
  audioEngine.syncToPlayhead(clips(), assets(), playhead, true, true);
  if (wasPlaying) play();
}
