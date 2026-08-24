import { useUiStore } from '../../store/uiStore';
import { cancelExport } from '../../export/exportController';

export default function ExportModal() {
  const open = useUiStore((s) => s.exportOpen);
  const title = useUiStore((s) => s.exportTitle);
  const msg = useUiStore((s) => s.exportMsg);
  const progress = useUiStore((s) => s.exportProgress);

  return (
    <div id="modal-bg" className={open ? 'on' : ''}>
      <div className="modal">
        <h3>{title}</h3>
        <p>{msg}</p>
        <div className="prog">
          <i style={{ width: progress + '%' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <button className="tbtn" onClick={cancelExport}>
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
