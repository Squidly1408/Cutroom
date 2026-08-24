import { useEffect, useRef } from 'react';
import { useProjectStore } from '../../store/projectStore';
import { useUiStore } from '../../store/uiStore';
import { totalDuration as calcTotalDuration } from '../../lib/clipOps';
import { useElementWidth } from '../../hooks/useElementWidth';
import { scrub } from '../../playback/playbackController';
import Ruler from './Ruler';
import TrackLane from './TrackLane';

export default function Timeline() {
  const tracks = useProjectStore((s) => s.tracks);
  const clips = useProjectStore((s) => s.clips);
  const pps = useProjectStore((s) => s.pps);
  const setPps = useProjectStore((s) => s.setPps);
  const selected = useProjectStore((s) => s.selected);
  const playhead = useProjectStore((s) => s.playhead);
  const playing = useProjectStore((s) => s.playing);
  const splitAtPlayhead = useProjectStore((s) => s.splitAtPlayhead);
  const duplicateSelected = useProjectStore((s) => s.duplicateSelected);
  const deleteSelected = useProjectStore((s) => s.deleteSelected);
  const detachAudio = useProjectStore((s) => s.detachAudio);
  const select = useProjectStore((s) => s.select);
  const toast = useUiStore((s) => s.toast);

  const tlScrollRef = useRef<HTMLDivElement>(null);
  const tlInnerRef = useRef<HTMLDivElement>(null);
  const scrollWidth = useElementWidth(tlScrollRef);

  const dur = Math.max(calcTotalDuration(clips) + 5, 20);
  const width = Math.max(dur * pps, scrollWidth);

  const toTime = (clientX: number): number => {
    const rect = tlInnerRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    return Math.max(0, (clientX - rect.left) / pps);
  };
  const handleScrub = (clientX: number) => scrub(toTime(clientX));

  // auto-scroll to keep the playhead in view while playing
  useEffect(() => {
    if (!playing) return;
    const el = tlScrollRef.current;
    if (!el) return;
    const x = playhead * pps;
    const view = el.scrollLeft;
    const w = el.clientWidth;
    if (x < view + 40) el.scrollLeft = x - 40;
    else if (x > view + w - 80) el.scrollLeft = x - w + 80;
  }, [playhead, playing, pps]);

  const handleDetach = () => {
    if (detachAudio() === 'no-video-selected') toast('Select a video clip first');
    else toast('Audio detached to its own track');
  };

  return (
    <div id="timeline">
      <div id="tl-toolbar">
        <button className="tl-tool" title="Split at playhead (S)" onClick={splitAtPlayhead}>
          ✂ Split
        </button>
        <button className="tl-tool" title="Duplicate (Ctrl+D)" onClick={duplicateSelected}>
          ⧉ Duplicate
        </button>
        <button className="tl-tool" title="Delete (Del)" onClick={deleteSelected}>
          🗑 Delete
        </button>
        <button className="tl-tool" title="Detach audio from video" onClick={handleDetach}>
          🔉 Detach audio
        </button>
        <div className="zoomctl">
          Zoom
          <input type="range" min={10} max={300} value={pps} onChange={(e) => setPps(parseInt(e.target.value, 10))} />
        </div>
      </div>
      <div
        id="tl-scroll"
        ref={tlScrollRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) select(null);
        }}
      >
        <div id="tl-inner" ref={tlInnerRef} style={{ width }}>
          <Ruler width={width} pps={pps} onScrub={handleScrub} />
          <div id="lanes">
            {tracks.map((t) => (
              <TrackLane
                key={t.id}
                track={t}
                clips={clips.filter((c) => c.trackId === t.id)}
                pps={pps}
                selectedId={selected}
                toTime={toTime}
                onScrub={handleScrub}
              />
            ))}
          </div>
          <div id="playhead" style={{ left: playhead * pps }} />
        </div>
      </div>
    </div>
  );
}
