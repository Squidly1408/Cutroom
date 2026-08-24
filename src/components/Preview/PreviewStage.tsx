import { useEffect, useRef } from 'react';
import { useAssetsStore } from '../../store/assetsStore';
import { useProjectStore } from '../../store/projectStore';
import { drawFrame, drawOverlayHandles } from '../../render/canvasRenderer';
import { registerPreviewCanvas } from '../../render/previewCanvasRegistry';
import { defaultTransform } from '../../types';
import { clamp } from '../../lib/util';

function projWidth(ratio: string, resHeight: number): number {
  const [w, h] = ratio.split(':').map(Number);
  return Math.round((resHeight * w) / h / 2) * 2;
}

export default function PreviewStage() {
  const ratio = useProjectStore((s) => s.ratio);
  const resHeight = useProjectStore((s) => s.resHeight);
  const clips = useProjectStore((s) => s.clips);
  const selected = useProjectStore((s) => s.selected);
  const playhead = useProjectStore((s) => s.playhead);
  const updateClip = useProjectStore((s) => s.updateClip);
  const commitHistory = useProjectStore((s) => s.commitHistory);
  const assets = useAssetsStore((s) => s.assets);

  const wrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<{ id: string; sx: number; sy: number; px: number; py: number; isText: boolean } | null>(null);

  useEffect(() => {
    registerPreviewCanvas(previewRef.current);
    return () => registerPreviewCanvas(null);
  }, []);

  // ---- size the canvases to fit the aspect ratio inside the available space ----
  useEffect(() => {
    const sizeCanvas = () => {
      const preview = previewRef.current;
      const overlay = overlayRef.current;
      const wrap = wrapRef.current;
      const stage = stageRef.current;
      if (!preview || !overlay || !wrap || !stage) return;
      const W = projWidth(ratio, resHeight);
      const H = resHeight;
      preview.width = W;
      preview.height = H;
      overlay.width = W;
      overlay.height = H;
      const pad = 32;
      const availW = wrap.clientWidth - pad;
      const availH = wrap.clientHeight - pad;
      const scale = Math.min(availW / W, availH / H);
      const dispW = Math.round(W * scale);
      const dispH = Math.round(H * scale);
      stage.style.width = dispW + 'px';
      stage.style.height = dispH + 'px';
      preview.style.width = dispW + 'px';
      preview.style.height = dispH + 'px';
      overlay.style.width = dispW + 'px';
      overlay.style.height = dispH + 'px';
      redraw();
    };
    sizeCanvas();
    window.addEventListener('resize', sizeCanvas);
    const t = setTimeout(sizeCanvas, 120); // after fonts load
    return () => {
      window.removeEventListener('resize', sizeCanvas);
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratio, resHeight]);

  useEffect(() => {
    document.fonts?.ready.then(() => redraw());
  }, []);

  // ---- redraw whenever the frame's contents change ----
  function redraw() {
    const preview = previewRef.current;
    const overlay = overlayRef.current;
    if (!preview || !overlay) return;
    const pctx = preview.getContext('2d');
    const octx = overlay.getContext('2d');
    if (!pctx || !octx) return;
    drawFrame(pctx, clips, assets, playhead);
    drawOverlayHandles(octx, clips, selected, playhead);
  }

  useEffect(() => {
    redraw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clips, selected, playhead, assets]);

  // ---- drag the selected clip directly on the preview ----
  const onOverlayPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = clips.find((x) => x.id === selected);
    if (!c || c.type === 'audio') return;
    if (!(playhead >= c.start && playhead < c.start + c.duration)) return;
    const isText = c.type === 'text';
    const px = isText ? (c as any).posX : (c as any).transform.x;
    const py = isText ? (c as any).posY : (c as any).transform.y;
    dragRef.current = { id: c.id, sx: e.clientX, sy: e.clientY, px, py, isText };
    e.preventDefault();

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      const overlay = overlayRef.current;
      if (!drag || !overlay) return;
      const rect = overlay.getBoundingClientRect();
      const scaleX = overlay.width / rect.width;
      const scaleY = overlay.height / rect.height;
      const dx = (ev.clientX - drag.sx) * scaleX;
      const dy = (ev.clientY - drag.sy) * scaleY;
      if (drag.isText) {
        updateClip(drag.id, {
          posX: clamp(drag.px + (dx / overlay.width) * 100, 0, 100),
          posY: clamp(drag.py + (dy / overlay.height) * 100, 0, 100),
        } as any);
      } else {
        const cur = useProjectStore.getState().clips.find((x) => x.id === drag.id) as any;
        const tr = cur?.transform ?? defaultTransform();
        updateClip(drag.id, {
          transform: { ...tr, x: drag.px + (dx / overlay.width) * 100, y: drag.py + (dy / overlay.height) * 100 },
        } as any);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      if (dragRef.current) {
        dragRef.current = null;
        commitHistory();
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div id="stage-wrap" ref={wrapRef}>
      <div id="stage" ref={stageRef}>
        <canvas id="preview" ref={previewRef} />
        <canvas id="overlay" ref={overlayRef} onPointerDown={onOverlayPointerDown} />
      </div>
      <div className="hint" id="stage-hint" style={{ display: clips.length ? 'none' : 'block' }}>
        Import a video or image, then drag it onto the timeline below.
      </div>
    </div>
  );
}
