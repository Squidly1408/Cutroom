import { useUiStore } from '../../store/uiStore';
import Inspector from './Inspector';

export default function RightPanel() {
  const sheet = useUiStore((s) => s.sheet);
  return (
    <div id="right" className={'col' + (sheet === 'right' ? ' open' : '')}>
      <div className="panel-head">Inspector</div>
      <Inspector />
    </div>
  );
}
