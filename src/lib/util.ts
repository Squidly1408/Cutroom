export const uid = (): string => Math.random().toString(36).slice(2, 9);

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));

export const isCoarsePointer = (): boolean =>
  window.matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;

/** Formats seconds as mm:ss.cc */
export function fmt(s: number): string {
  s = Math.max(0, s || 0);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return String(m).padStart(2, '0') + ':' + String(Math.floor(sec)).padStart(2, '0') + '.' + String(Math.floor((sec % 1) * 100)).padStart(2, '0');
}
