import type { Clip } from '../types';

/**
 * Undo/redo for clip layout only (matches the original app: media assets
 * persist by reference and aren't part of history).
 */
const MAX_HISTORY = 80;

let undoStack: string[] = [];
let redoStack: string[] = [];
let lastSnap = '[]';

const snapshot = (clips: Clip[]): string => JSON.stringify(clips);

export function initHistory(clips: Clip[]): void {
  undoStack = [];
  redoStack = [];
  lastSnap = snapshot(clips);
}

export function pushHistory(clips: Clip[]): void {
  undoStack.push(lastSnap);
  if (undoStack.length > MAX_HISTORY) undoStack.shift();
  redoStack = [];
  lastSnap = snapshot(clips);
}

export function undo(currentClips: Clip[]): Clip[] | null {
  if (!undoStack.length) return null;
  redoStack.push(snapshot(currentClips));
  const json = undoStack.pop()!;
  const clips = JSON.parse(json) as Clip[];
  lastSnap = snapshot(clips);
  return clips;
}

export function redo(currentClips: Clip[]): Clip[] | null {
  if (!redoStack.length) return null;
  undoStack.push(snapshot(currentClips));
  const json = redoStack.pop()!;
  const clips = JSON.parse(json) as Clip[];
  lastSnap = snapshot(clips);
  return clips;
}

export const canUndo = (): boolean => undoStack.length > 0;
export const canRedo = (): boolean => redoStack.length > 0;
