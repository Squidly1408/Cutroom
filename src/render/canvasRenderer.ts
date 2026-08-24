import type { Asset, Clip, MediaClip, TextClip } from '../types';
import { defaultTransform } from '../types';
import { activeClipsAt } from '../lib/clipOps';

/** Draws the composited frame at time `t` onto the preview canvas. */
export function drawFrame(pctx: CanvasRenderingContext2D, clips: Clip[], assets: Record<string, Asset>, t: number): void {
  const W = pctx.canvas.width;
  const H = pctx.canvas.height;
  pctx.clearRect(0, 0, W, H);
  pctx.fillStyle = '#000';
  pctx.fillRect(0, 0, W, H);

  const drawList = activeClipsAt(clips, t).filter((c) => c.type !== 'audio');
  // video first (back), then overlays/images, then text (front)
  drawList.sort((a, b) => rank(a) - rank(b));
  for (const c of drawList) drawClip(pctx, c, assets);
}

function rank(c: Clip): number {
  return c.trackId === 't-video' ? 0 : c.trackId === 't-text' ? 2 : 1;
}

function drawClip(pctx: CanvasRenderingContext2D, c: Clip, assets: Record<string, Asset>): void {
  pctx.save();
  pctx.globalAlpha = c.opacity ?? 1;
  if (c.type === 'text') {
    drawText(pctx, c as TextClip);
    pctx.restore();
    return;
  }
  const mc = c as MediaClip;
  const a = assets[mc.assetId];
  if (!a) {
    pctx.restore();
    return;
  }
  const src = a.el as CanvasImageSource;
  const W = pctx.canvas.width;
  const H = pctx.canvas.height;

  const filters: string[] = [];
  if (mc.brightness != null && mc.brightness !== 100) filters.push(`brightness(${mc.brightness}%)`);
  if (mc.contrast != null && mc.contrast !== 100) filters.push(`contrast(${mc.contrast}%)`);
  if (mc.saturation != null && mc.saturation !== 100) filters.push(`saturate(${mc.saturation}%)`);
  if (mc.blur) filters.push(`blur(${mc.blur}px)`);
  pctx.filter = filters.length ? filters.join(' ') : 'none';

  const videoEl = a.type === 'video' ? (a.el as HTMLVideoElement) : null;
  const iw = a.width || videoEl?.videoWidth || W;
  const ih = a.height || videoEl?.videoHeight || H;
  let dw: number, dh: number;
  if (mc.fit === 'cover') {
    const s = Math.max(W / iw, H / ih);
    dw = iw * s;
    dh = ih * s;
  } else {
    const s = Math.min(W / iw, H / ih);
    dw = iw * s;
    dh = ih * s;
  }
  const tr = mc.transform || defaultTransform();
  dw *= tr.scale;
  dh *= tr.scale;
  const cx = W / 2 + (tr.x / 100) * W;
  const cy = H / 2 + (tr.y / 100) * H;
  pctx.translate(cx, cy);
  pctx.rotate(((tr.rotation || 0) * Math.PI) / 180);
  try {
    pctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
  } catch {
    /* media not ready yet */
  }
  pctx.restore();
}

function drawText(pctx: CanvasRenderingContext2D, c: TextClip): void {
  const W = pctx.canvas.width;
  const H = pctx.canvas.height;
  pctx.save();
  const size = (c.fontSize / 100) * H;
  const fontStr = `${c.italic ? 'italic ' : ''}${c.bold ? '700' : '400'} ${size}px "${c.font}", sans-serif`;
  pctx.font = fontStr;
  pctx.textAlign = c.align;
  pctx.textBaseline = 'middle';
  const x = (c.posX / 100) * W;
  const y = (c.posY / 100) * H;
  const lines = (c.text || '').split('\n');
  const lh = size * 1.15;
  const totalH = lh * lines.length;

  if (c.bg === 'box') {
    let maxW = 0;
    for (const ln of lines) maxW = Math.max(maxW, pctx.measureText(ln).width);
    const padX = size * 0.3;
    const padY = size * 0.18;
    const bx = c.align === 'center' ? x - maxW / 2 : c.align === 'right' ? x - maxW : x;
    pctx.globalAlpha = (c.opacity ?? 1) * c.bgOpacity;
    pctx.fillStyle = c.bgColor;
    pctx.fillRect(bx - padX, y - totalH / 2 - padY, maxW + padX * 2, totalH + padY * 2);
    pctx.globalAlpha = c.opacity ?? 1;
  }

  lines.forEach((ln, i) => {
    const ly = y - totalH / 2 + lh * (i + 0.5);
    if (c.shadow) {
      pctx.shadowColor = 'rgba(0,0,0,.55)';
      pctx.shadowBlur = size * 0.08;
      pctx.shadowOffsetY = size * 0.04;
    }
    if (c.stroke > 0) {
      pctx.lineWidth = (c.stroke / 100) * size;
      pctx.strokeStyle = c.strokeColor;
      pctx.lineJoin = 'round';
      pctx.strokeText(ln, x, ly);
    }
    pctx.shadowColor = 'transparent';
    pctx.fillStyle = c.color;
    pctx.fillText(ln, x, ly);
  });
  pctx.restore();
}

/** Draws the drag-handle for the selected clip on the overlay canvas, if visible at `t`. */
export function drawOverlayHandles(octx: CanvasRenderingContext2D, clips: Clip[], selectedId: string | null, t: number): void {
  const W = octx.canvas.width;
  const H = octx.canvas.height;
  octx.clearRect(0, 0, W, H);
  const c = clips.find((x) => x.id === selectedId);
  if (!c || c.type === 'audio' || !(t >= c.start && t < c.start + c.duration)) return;

  let cx: number, cy: number;
  if (c.type === 'text') {
    const tc = c as TextClip;
    cx = (tc.posX / 100) * W;
    cy = (tc.posY / 100) * H;
  } else {
    const tr = (c as MediaClip).transform || defaultTransform();
    cx = W / 2 + (tr.x / 100) * W;
    cy = H / 2 + (tr.y / 100) * H;
  }
  octx.strokeStyle = 'rgba(92,200,255,.9)';
  octx.lineWidth = Math.max(2, W / 500);
  octx.setLineDash([8, 6]);
  const r = Math.min(W, H) * 0.04;
  octx.beginPath();
  octx.arc(cx, cy, r, 0, Math.PI * 2);
  octx.stroke();
  octx.setLineDash([]);
}
