import { useRef } from 'react';
import type { Asset } from '../../types';
import type { Clip, MediaClip } from '../../types';
import { useProjectStore } from '../../store/projectStore';
import { useUiStore } from '../../store/uiStore';
import { snapTime } from '../../lib/clipOps';
import { clamp } from '../../lib/util';
import { useIsCoarsePointer } from '../../hooks/useIsCoarsePointer';

interface Props {
  clip: Clip;
  pps: number;
  selected: boolean;
  asset?: Asset;
}

type DragMode = 'move' | 'l' | 'r' | null;

function clipLabel(clip: Clip, asset?: Asset): string {
  if (clip.type === 'text') return '“' + (clip.text || '').slice(0, 18) + '”';
  return asset ? asset.name : clip.type;
}

export default function ClipView({ clip, pps, selected, asset }: Props) {
  const updateClip = useProjectStore((s) => s.updateClip);
  const select = useProjectStore((s) => s.select);
  const commitHistory = useProjectStore((s) => s.commitHistory);
  const setSheet = useUiStore((s) => s.setSheet);
  const coarse = useIsCoarsePointer();

  const dragRef = useRef<{ mode: DragMode; startX: number; moved: boolean; orig: { start: number; duration: number; in: number; out: number } } | null>(null);

  const beginDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    const c = useProjectStore.getState().clips.find((x) => x.id === clip.id);
    if (!c) return;
    const mc = c as MediaClip;
    dragRef.current = {
      mode,
      startX: e.clientX,
      moved: false,
      orig: { start: c.start, duration: c.duration, in: c.type === 'text' ? 0 : mc.in, out: c.type === 'text' ? 0 : mc.out },
    };
    select(clip.id);

    const onMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;
      if (Math.abs(ev.clientX - drag.startX) > 3) drag.moved = true;
      const dx = (ev.clientX - drag.startX) / pps;
      const state = useProjectStore.getState();
      const cur = state.clips.find((x) => x.id === clip.id);
      if (!cur) return;
      const speed = cur.type !== 'text' ? (cur as MediaClip).speed || 1 : 1;

      if (drag.mode === 'move') {
        const start = Math.max(0, snapTime(drag.orig.start + dx, state.clips, state.playhead, pps, clip.id));
        updateClip(clip.id, { start } as any);
      } else if (drag.mode === 'l') {
        const maxTrim = drag.orig.duration - 0.1;
        let d = clamp(dx, -drag.orig.start, maxTrim);
        if (cur.type !== 'text') {
          const canTrim = drag.orig.in;
          d = Math.max(d, -canTrim / speed);
        }
        const start = drag.orig.start + d;
        const duration = drag.orig.duration - d;
        if (cur.type !== 'text') {
          updateClip(clip.id, { start, duration, in: drag.orig.in + d * speed } as any);
        } else {
          updateClip(clip.id, { start, duration } as any);
        }
      } else if (drag.mode === 'r') {
        const d = dx;
        let duration = Math.max(0.1, drag.orig.duration + d);
        if (cur.type !== 'text' && asset) {
          const maxOut = asset.duration;
          const out = Math.min(maxOut, drag.orig.out + d * speed);
          duration = (out - (cur as MediaClip).in) / speed;
          updateClip(clip.id, { out, duration } as any);
        } else {
          updateClip(clip.id, { duration } as any);
        }
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      const drag = dragRef.current;
      dragRef.current = null;
      if (drag) {
        if (drag.moved) commitHistory();
        if (drag.mode === 'move' && !drag.moved && coarse) setSheet('right');
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const left = clip.start * pps;
  const width = Math.max(8, clip.duration * pps);

  return (
    <div
      className={'clip ' + clip.type + (selected ? ' sel' : '')}
      style={{ left, width }}
      onPointerDown={(e) => beginDrag(e, 'move')}
      onClick={(e) => {
        e.stopPropagation();
        select(clip.id);
      }}
    >
      <div className="handle l" onPointerDown={(e) => beginDrag(e, 'l')} />
      {(clip.type === 'video' || clip.type === 'image') && asset && (asset.thumb || asset.url) && (
        <div className="thumbstrip" style={{ backgroundImage: `url(${asset.thumb || asset.url})` }} />
      )}
      {clip.type === 'audio' && asset?._wave && <img className="waveform" src={asset._wave} alt="" />}
      <div className="clip-label">{clipLabel(clip, asset)}</div>
      <div className="handle r" onPointerDown={(e) => beginDrag(e, 'r')} />
    </div>
  );
}
