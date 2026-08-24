import type { Asset } from '../../types';
import { fmt } from '../../lib/util';
import { useIsCoarsePointer } from '../../hooks/useIsCoarsePointer';

interface Props {
  asset: Asset;
  onAdd: (asset: Asset) => void;
  onDelete: (assetId: string) => void;
}

export default function MediaItem({ asset, onAdd, onDelete }: Props) {
  const coarse = useIsCoarsePointer();

  return (
    <div
      className="media-item"
      draggable
      onDragStart={(e) => e.dataTransfer.setData('text/asset', asset.id)}
      onDoubleClick={() => onAdd(asset)}
      onClick={() => {
        if (coarse) onAdd(asset);
      }}
    >
      <span className="media-badge">{asset.type}</span>
      <button
        className="media-del"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(asset.id);
        }}
      >
        ×
      </button>
      {asset.type === 'audio' ? (
        <div className="media-thumb audio">♪</div>
      ) : (
        <img className="media-thumb" src={asset.thumb || asset.url} alt="" />
      )}
      <div className="media-meta">
        <div className="media-name">{asset.name}</div>
        <div className="media-dur">{fmt(asset.duration)}</div>
      </div>
    </div>
  );
}
