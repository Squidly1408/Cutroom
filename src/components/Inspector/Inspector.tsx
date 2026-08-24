import { useProjectStore } from '../../store/projectStore';
import { useAssetsStore } from '../../store/assetsStore';
import { clamp } from '../../lib/util';
import type { ClipPatch, MediaClip, TextClip } from '../../types';
import { Range, NumberField, ChipGroup, ToggleChip, Group } from './controls';

const FONTS = [
  'Anton', 'Bebas Neue', 'Archivo Black', 'Impact', 'Oswald', 'Montserrat', 'Inter',
  'Playfair Display', 'Georgia', 'Times New Roman', 'Courier New', 'Roboto Mono',
  'Lobster', 'Pacifico', 'Arial', 'Verdana',
];

export default function Inspector() {
  const clips = useProjectStore((s) => s.clips);
  const selected = useProjectStore((s) => s.selected);
  const updateClip = useProjectStore((s) => s.updateClip);
  const commitHistory = useProjectStore((s) => s.commitHistory);
  const deleteSelected = useProjectStore((s) => s.deleteSelected);
  const assets = useAssetsStore((s) => s.assets);

  const clip = clips.find((c) => c.id === selected);

  if (!clip) {
    return (
      <div id="inspector">
        <div className="insp-empty">
          Select a clip on the timeline to edit its properties.
          <br />
          <br />
          Nothing is uploaded — everything runs on your device.
        </div>
      </div>
    );
  }

  const update = (patch: ClipPatch) => updateClip(clip.id, patch);
  const commit = () => commitHistory();
  const updateNow = (patch: ClipPatch) => {
    updateClip(clip.id, patch);
    commitHistory();
  };

  const isText = clip.type === 'text';
  const mc = clip as MediaClip;
  const tc = clip as TextClip;
  const asset = 'assetId' in clip ? assets[(clip as MediaClip).assetId] : undefined;

  return (
    <div id="inspector">
      <Group title="Timing">
        <NumberField label="Start" value={clip.start} step={0.1} onChange={(v) => update({ start: Math.max(0, v) })} onCommit={commit} />
        <NumberField
          label="Duration"
          value={clip.duration}
          step={0.1}
          onChange={(v) => {
            const duration = Math.max(0.1, v);
            if (!isText && asset) update({ duration, out: mc.in + duration * (mc.speed || 1) });
            else update({ duration });
          }}
          onCommit={commit}
        />
        {!isText && (
          <NumberField
            label="Speed"
            value={mc.speed || 1}
            step={0.1}
            min={0.25}
            max={4}
            decimals={null}
            onChange={(v) => {
              const speed = clamp(v, 0.25, 4);
              update({ speed, duration: (mc.out - mc.in) / speed });
            }}
            onCommit={commit}
          />
        )}
      </Group>

      {isText && (
        <>
          <Group title="Text">
            <div className="row">
              <div className="ctl">
                <textarea value={tc.text} onChange={(e) => update({ text: e.target.value })} onBlur={commit} />
              </div>
            </div>
            <div className="row">
              <label>Font</label>
              <div className="ctl">
                <select value={tc.font} onChange={(e) => updateNow({ font: e.target.value })}>
                  {FONTS.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Range label="Size" value={tc.fontSize} min={2} max={30} step={0.5} unit="%" onChange={(v) => update({ fontSize: v })} onCommit={commit} />
            <div className="row">
              <label>Color</label>
              <div className="ctl inline">
                <input type="color" value={tc.color} onChange={(e) => updateNow({ color: e.target.value })} />
                <div className="toggle-row">
                  <button className={'chip' + (tc.bold ? ' on' : '')} onClick={() => updateNow({ bold: !tc.bold })}>
                    <b>B</b>
                  </button>
                  <button className={'chip' + (tc.italic ? ' on' : '')} onClick={() => updateNow({ italic: !tc.italic })}>
                    <i>I</i>
                  </button>
                </div>
              </div>
            </div>
            <ChipGroup
              label="Align"
              value={tc.align}
              options={[
                ['left', 'left'],
                ['center', 'center'],
                ['right', 'right'],
              ]}
              onSelect={(v) => updateNow({ align: v })}
            />
            <ChipGroup
              label="Backing"
              value={tc.bg}
              options={[
                ['none', 'None'],
                ['box', 'Box'],
              ]}
              onSelect={(v) => updateNow({ bg: v })}
            />
            {tc.bg === 'box' && (
              <>
                <div className="row">
                  <label>Box color</label>
                  <div className="ctl inline">
                    <input type="color" value={tc.bgColor} onChange={(e) => updateNow({ bgColor: e.target.value })} />
                  </div>
                </div>
                <Range label="Box opacity" value={tc.bgOpacity} min={0} max={1} step={0.05} onChange={(v) => update({ bgOpacity: v })} onCommit={commit} />
              </>
            )}
            <Range label="Outline" value={tc.stroke} min={0} max={10} step={0.5} unit="%" onChange={(v) => update({ stroke: v })} onCommit={commit} />
            {tc.stroke > 0 && (
              <div className="row">
                <label>Outline col</label>
                <div className="ctl inline">
                  <input type="color" value={tc.strokeColor} onChange={(e) => updateNow({ strokeColor: e.target.value })} />
                </div>
              </div>
            )}
            <ToggleChip label="Shadow" on={tc.shadow} onLabel="On" offLabel="Off" onToggle={() => updateNow({ shadow: !tc.shadow })} />
          </Group>
          <Group title="Position">
            <Range label="Horizontal" value={Math.round(tc.posX)} min={0} max={100} step={1} unit="%" onChange={(v) => update({ posX: v })} onCommit={commit} />
            <Range label="Vertical" value={Math.round(tc.posY)} min={0} max={100} step={1} unit="%" onChange={(v) => update({ posY: v })} onCommit={commit} />
            <Range label="Opacity" value={tc.opacity} min={0} max={1} step={0.05} onChange={(v) => update({ opacity: v })} onCommit={commit} />
            <div style={{ color: 'var(--muted-2)', fontSize: 11, marginTop: 4 }}>Tip: drag the text directly on the preview.</div>
          </Group>
        </>
      )}

      {(clip.type === 'video' || clip.type === 'image') && (
        <>
          <Group title="Transform">
            <ChipGroup
              label="Fit"
              value={mc.fit}
              options={[
                ['contain', 'Fit'],
                ['cover', 'Fill'],
              ]}
              onSelect={(v) => updateNow({ fit: v })}
            />
            <Range
              label="Scale"
              value={mc.transform.scale}
              min={0.1}
              max={4}
              step={0.05}
              unit="x"
              onChange={(v) => update({ transform: { ...mc.transform, scale: v } })}
              onCommit={commit}
            />
            <Range
              label="Rotation"
              value={mc.transform.rotation || 0}
              min={-180}
              max={180}
              step={1}
              unit="°"
              onChange={(v) => update({ transform: { ...mc.transform, rotation: v } })}
              onCommit={commit}
            />
            <Range label="Opacity" value={mc.opacity} min={0} max={1} step={0.05} onChange={(v) => update({ opacity: v })} onCommit={commit} />
            <div style={{ color: 'var(--muted-2)', fontSize: 11 }}>Drag on the preview to reposition.</div>
          </Group>
          <Group title="Color">
            <Range label="Brightness" value={mc.brightness} min={0} max={200} step={1} unit="%" onChange={(v) => update({ brightness: v })} onCommit={commit} />
            <Range label="Contrast" value={mc.contrast} min={0} max={200} step={1} unit="%" onChange={(v) => update({ contrast: v })} onCommit={commit} />
            <Range label="Saturation" value={mc.saturation} min={0} max={200} step={1} unit="%" onChange={(v) => update({ saturation: v })} onCommit={commit} />
            <Range label="Blur" value={mc.blur} min={0} max={20} step={0.5} unit="px" onChange={(v) => update({ blur: v })} onCommit={commit} />
          </Group>
        </>
      )}

      {(clip.type === 'video' || clip.type === 'audio') && (
        <Group title="Audio">
          <Range label="Volume" value={mc.volume} min={0} max={2} step={0.05} unit="x" onChange={(v) => update({ volume: v })} onCommit={commit} />
          <ToggleChip label="Mute" on={mc.muted} onLabel="Muted" offLabel="Audible" onToggle={() => updateNow({ muted: !mc.muted })} />
          <Range label="Fade in" value={mc.fadeIn} min={0} max={5} step={0.1} unit="s" onChange={(v) => update({ fadeIn: v })} onCommit={commit} />
          <Range label="Fade out" value={mc.fadeOut} min={0} max={5} step={0.1} unit="s" onChange={(v) => update({ fadeOut: v })} onCommit={commit} />
        </Group>
      )}

      <button className="danger" onClick={deleteSelected}>
        Delete clip
      </button>
    </div>
  );
}
