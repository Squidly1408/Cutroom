import { useEffect, useState } from 'react';

interface RangeProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  onCommit: () => void;
}

/** A labeled <input type=range> with a live value readout, matching the original inspector rows. */
export function Range({ label, value, min, max, step, unit = '', onChange, onCommit }: RangeProps) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  const display = step < 1 ? local : Math.round(local);
  return (
    <div className="row">
      <label>{label}</label>
      <div className="ctl">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={local}
          onChange={(e) => {
            const v = parseFloat(e.target.value);
            setLocal(v);
            onChange(v);
          }}
          onPointerUp={onCommit}
        />
      </div>
      <div className="val">
        {display}
        {unit}
      </div>
    </div>
  );
}

interface NumberProps {
  label: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  decimals?: number | null;
  onChange: (v: number) => void;
  onCommit: () => void;
}

export function NumberField({ label, value, step = 0.1, min, max, decimals = 2, onChange, onCommit }: NumberProps) {
  const [text, setText] = useState(decimals != null ? value.toFixed(decimals) : String(value));
  useEffect(() => setText(decimals != null ? value.toFixed(decimals) : String(value)), [value, decimals]);
  return (
    <div className="row">
      <label>{label}</label>
      <div className="ctl inline">
        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const v = parseFloat(e.target.value);
            if (!Number.isNaN(v)) onChange(v);
          }}
          onBlur={onCommit}
        />
      </div>
    </div>
  );
}

interface ChipGroupProps<T extends string> {
  label?: string;
  options: [T, string][];
  value: T;
  onSelect: (v: T) => void;
}

export function ChipGroup<T extends string>({ label, options, value, onSelect }: ChipGroupProps<T>) {
  const row = (
    <div className="ctl toggle-row">
      {options.map(([v, l]) => (
        <button key={v} className={'chip' + (value === v ? ' on' : '')} onClick={() => onSelect(v)}>
          {l}
        </button>
      ))}
    </div>
  );
  if (!label) return row;
  return (
    <div className="row">
      <label>{label}</label>
      {row}
    </div>
  );
}

interface ToggleChipProps {
  label: string;
  on: boolean;
  onLabel: string;
  offLabel: string;
  onToggle: () => void;
}

export function ToggleChip({ label, on, onLabel, offLabel, onToggle }: ToggleChipProps) {
  return (
    <div className="row">
      <label>{label}</label>
      <div className="ctl toggle-row">
        <button className={'chip' + (on ? ' on' : '')} onClick={onToggle}>
          {on ? onLabel : offLabel}
        </button>
      </div>
    </div>
  );
}

export function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="grp">
      <div className="grp-title">{title}</div>
      {children}
    </div>
  );
}
