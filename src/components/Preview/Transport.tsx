import { useMemo } from 'react';
import { useProjectStore } from '../../store/projectStore';
import { totalDuration as calcTotalDuration } from '../../lib/clipOps';
import { fmt } from '../../lib/util';
import { togglePlay, seek } from '../../playback/playbackController';

export default function Transport() {
  const playhead = useProjectStore((s) => s.playhead);
  const playing = useProjectStore((s) => s.playing);
  const clips = useProjectStore((s) => s.clips);
  const dur = useMemo(() => calcTotalDuration(clips), [clips]);

  return (
    <div className="transport">
      <button className="tp-btn" title="Jump to start" onClick={() => seek(0)}>
        ⏮
      </button>
      <button className="tp-btn" title="Back 1s" onClick={() => seek(playhead - 1)}>
        ⏪
      </button>
      <button className="tp-btn play" title="Play / Pause (Space)" onClick={togglePlay}>
        {playing ? '⏸' : '▶'}
      </button>
      <button className="tp-btn" title="Forward 1s" onClick={() => seek(playhead + 1)}>
        ⏩
      </button>
      <button className="tp-btn" title="Jump to end" onClick={() => seek(dur)}>
        ⏭
      </button>
      <div className="timecode">
        <b>{fmt(playhead)}</b> / <span>{fmt(dur)}</span>
      </div>
    </div>
  );
}
