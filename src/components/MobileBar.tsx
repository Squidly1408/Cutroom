import { useUiStore } from '../store/uiStore';
import { useProjectStore } from '../store/projectStore';
import { startExport } from '../export/exportController';

export default function MobileBar() {
  const sheet = useUiStore((s) => s.sheet);
  const toggleSheet = useUiStore((s) => s.toggleSheet);
  const setSheet = useUiStore((s) => s.setSheet);
  const splitAtPlayhead = useProjectStore((s) => s.splitAtPlayhead);

  return (
    <>
      <div id="mobilebar">
        <button className={sheet === 'left' ? 'on' : ''} onClick={() => toggleSheet('left')}>
          ▤<span>Library</span>
        </button>
        <button className={sheet === 'right' ? 'on' : ''} onClick={() => toggleSheet('right')}>
          ✎<span>Edit</span>
        </button>
        <button onClick={splitAtPlayhead}>
          ✂<span>Split</span>
        </button>
        <button onClick={() => startExport()}>
          ⤓<span>Export</span>
        </button>
      </div>
      <div id="sheet-backdrop" className={sheet ? 'on' : ''} onClick={() => setSheet(null)} />
    </>
  );
}
