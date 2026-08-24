import type { Clip, Track } from '../../types';
import { useAssetsStore } from '../../store/assetsStore';
import { useProjectStore } from '../../store/projectStore';
import { snapTime } from '../../lib/clipOps';
import ClipView from './ClipView';

interface Props {
  track: Track;
  clips: Clip[];
  pps: number;
  selectedId: string | null;
  toTime: (clientX: number) => number;
  onScrub: (clientX: number) => void;
}

export default function TrackLane({ track, clips, pps, selectedId, toTime, onScrub }: Props) {
  const addClipFromAsset = useProjectStore((s) => s.addClipFromAsset);
  const assets = useAssetsStore((s) => s.assets);

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const assetId = e.dataTransfer.getData('text/asset');
    if (!assetId) return;
    const asset = assets[assetId];
    if (!asset) return;
    const state = useProjectStore.getState();
    const t = toTime(e.clientX);
    const snapped = snapTime(t, state.clips, state.playhead, pps, state.selected);
    addClipFromAsset(asset, snapped);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const sx = e.clientX;
    const sy = e.clientY;
    let moved = false;
    const onMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - sx) > 4 || Math.abs(ev.clientY - sy) > 4) moved = true;
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (!moved) onScrub(ev.clientX);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      className={'track-lane' + (track.type === 'audio' ? ' audio' : '')}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      onPointerDown={onPointerDown}
    >
      <div className="lane-tag">
        <span>{track.label}</span>
      </div>
      {clips.map((c) => (
        <ClipView key={c.id} clip={c} pps={pps} selected={c.id === selectedId} asset={'assetId' in c ? assets[(c as any).assetId] : undefined} />
      ))}
    </div>
  );
}
