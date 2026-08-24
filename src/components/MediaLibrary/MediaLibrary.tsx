import { useRef, useState } from 'react';
import { useAssetsStore } from '../../store/assetsStore';
import { useProjectStore } from '../../store/projectStore';
import { useUiStore } from '../../store/uiStore';
import { handleFiles } from '../../lib/mediaLoader';
import { useIsCoarsePointer } from '../../hooks/useIsCoarsePointer';
import type { Asset } from '../../types';
import MediaItem from './MediaItem';

export default function MediaLibrary() {
  const assets = useAssetsStore((s) => s.assets);
  const removeAsset = useAssetsStore((s) => s.removeAsset);
  const addClipFromAsset = useProjectStore((s) => s.addClipFromAsset);
  const addTextClip = useProjectStore((s) => s.addTextClip);
  const removeClipsByAsset = useProjectStore((s) => s.removeClipsByAsset);
  const toast = useUiStore((s) => s.toast);
  const setSheet = useUiStore((s) => s.setSheet);
  const coarse = useIsCoarsePointer();

  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const importFiles = async (files: FileList | File[]) => {
    const errors = await handleFiles(files);
    for (const e of errors) toast(e.error === 'unsupported' ? `Unsupported file: ${e.name}` : `Could not load ${e.name}`);
  };

  const assetList = Object.values(assets);

  const handleAdd = (asset: Asset) => {
    const playhead = useProjectStore.getState().playhead;
    addClipFromAsset(asset, playhead);
    if (coarse) {
      setSheet(null);
      toast('Added to timeline');
    }
  };

  const handleDelete = (assetId: string) => {
    removeClipsByAsset(assetId);
    removeAsset(assetId);
  };

  const sheet = useUiStore((s) => s.sheet);

  return (
    <div id="left" className={'col' + (sheet === 'left' ? ' open' : '')}>
      <div className="panel-head">
        Media <span id="media-count" style={{ color: 'var(--muted-2)' }}>{assetList.length ? `(${assetList.length})` : ''}</span>
      </div>
      <div
        className={'dropzone' + (dragging ? ' drag' : '')}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          importFiles(e.dataTransfer.files);
        }}
      >
        Drop files here
        <br />
        or use the buttons below
      </div>
      <div className="addbtns">
        <button className="tbtn" onClick={() => fileInput.current?.click()}>
          Import media
        </button>
        <button className="tbtn" onClick={() => addTextClip(useProjectStore.getState().playhead)}>
          + Text
        </button>
      </div>
      <div
        id="media-list"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          importFiles(e.dataTransfer.files);
        }}
      >
        {assetList.map((a) => (
          <MediaItem key={a.id} asset={a} onAdd={handleAdd} onDelete={handleDelete} />
        ))}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="video/*,image/*,audio/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) importFiles(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
