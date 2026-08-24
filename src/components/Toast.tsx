import { useUiStore } from '../store/uiStore';

export default function Toast() {
  const msg = useUiStore((s) => s.toastMsg);
  const show = useUiStore((s) => s.toastShow);
  return <div className={'toast' + (show ? ' show' : '')}>{msg}</div>;
}
