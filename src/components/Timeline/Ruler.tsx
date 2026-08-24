import { useEffect, useRef } from 'react';
import { fmt } from '../../lib/util';

interface Props {
  width: number;
  pps: number;
  onScrub: (clientX: number) => void;
}

const TICK_TARGETS = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];

export default function Ruler({ width, pps, onScrub }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const h = 24;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = h * dpr;
    canvas.style.width = width + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, h);
    ctx.fillStyle = '#8b93a1';
    ctx.font = '10px Inter,sans-serif';
    let step = 1;
    for (const t of TICK_TARGETS) {
      if (t * pps >= 60) {
        step = t;
        break;
      }
      step = t;
    }
    for (let s = 0; s * pps <= width; s += step) {
      const x = s * pps;
      ctx.strokeStyle = '#363c47';
      ctx.beginPath();
      ctx.moveTo(x, 14);
      ctx.lineTo(x, 24);
      ctx.stroke();
      ctx.fillText(fmt(s), x + 3, 11);
    }
  }, [width, pps]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    onScrub(e.clientX);
    const onMove = (ev: PointerEvent) => onScrub(ev.clientX);
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  return (
    <div id="ruler" onPointerDown={onPointerDown}>
      <canvas ref={canvasRef} />
    </div>
  );
}
