import { useRef } from 'react';
import { useProjectStore } from '../store/projectStore';
import { useUiStore } from '../store/uiStore';
import { saveProjectFile, readProjectFile } from '../lib/projectFile';
import type { AspectRatio } from '../types';
import Logo from './Logo';

interface Props {
  onExport: () => void;
}

export default function TopBar({ onExport }: Props) {
  const ratio = useProjectStore((s) => s.ratio);
  const resHeight = useProjectStore((s) => s.resHeight);
  const fps = useProjectStore((s) => s.fps);
  const canUndo = useProjectStore((s) => s.canUndo);
  const canRedo = useProjectStore((s) => s.canRedo);
  const setRatio = useProjectStore((s) => s.setRatio);
  const setResHeight = useProjectStore((s) => s.setResHeight);
  const setFps = useProjectStore((s) => s.setFps);
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const loadProject = useProjectStore((s) => s.loadProject);
  const toast = useUiStore((s) => s.toast);

  const projInput = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    saveProjectFile(ratio, resHeight, fps, useProjectStore.getState().clips);
    toast('Project saved. Media files are re-linked on open.');
  };

  const handleOpenFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const loaded = await readProjectFile(f);
      loadProject(loaded);
      if (loaded.missingAssetIds.length) {
        toast(`Project loaded. Re-import ${loaded.missingAssetIds.length} media file(s) — they keep the same names.`);
      } else {
        toast('Project loaded.');
      }
    } catch {
      toast('Could not read project file');
    }
  };

  return (
    <div id="topbar">
      <div className="brand">
        <Logo className="mark" />
        Cutroom <small>local editor</small>
      </div>
      <div className="field">
        Format
        <select value={ratio} onChange={(e) => setRatio(e.target.value as AspectRatio)}>
          <option value="16:9">16:9 — Long form</option>
          <option value="9:16">9:16 — Shorts / Reels</option>
          <option value="1:1">1:1 — Square</option>
          <option value="4:5">4:5 — Portrait</option>
          <option value="21:9">21:9 — Cinematic</option>
        </select>
      </div>
      <div className="field">
        Quality
        <select value={resHeight} onChange={(e) => setResHeight(parseInt(e.target.value, 10))}>
          <option value="720">720p</option>
          <option value="1080">1080p</option>
          <option value="480">480p</option>
        </select>
      </div>
      <div className="field">
        FPS
        <select value={fps} onChange={(e) => setFps(parseInt(e.target.value, 10))}>
          <option value={24}>24</option>
          <option value={30}>30</option>
          <option value={60}>60</option>
        </select>
      </div>
      <div className="topspace" />
      <button className="tbtn" id="undo" title="Undo (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
        ↶ Undo
      </button>
      <button className="tbtn" id="redo" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo} onClick={redo}>
        ↷ Redo
      </button>
      <button className="tbtn" id="saveproj" title="Save project file" onClick={handleSave}>
        Save
      </button>
      <button className="tbtn" id="loadproj" title="Open project file" onClick={() => projInput.current?.click()}>
        Open
      </button>
      <button className="tbtn hot" id="export" onClick={onExport}>
        ⬇ Export video
      </button>
      <input ref={projInput} type="file" accept=".json,application/json" hidden onChange={handleOpenFile} />
    </div>
  );
}
