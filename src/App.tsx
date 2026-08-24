import { useEffect } from 'react';
import TopBar from './components/TopBar';
import MediaLibrary from './components/MediaLibrary/MediaLibrary';
import PreviewStage from './components/Preview/PreviewStage';
import Transport from './components/Preview/Transport';
import RightPanel from './components/Inspector/RightPanel';
import Timeline from './components/Timeline/Timeline';
import MobileBar from './components/MobileBar';
import ExportModal from './components/Modals/ExportModal';
import Toast from './components/Toast';
import { useUiStore } from './store/uiStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { startExport } from './export/exportController';

export default function App() {
  useKeyboardShortcuts();
  const setSheet = useUiStore((s) => s.setSheet);

  // keep sheets from getting stuck when returning to desktop width
  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 860) setSheet(null);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [setSheet]);

  return (
    <>
      <div id="app">
        <TopBar onExport={() => startExport()} />
        <div id="mid">
          <MediaLibrary />
          <div id="center" className="col">
            <PreviewStage />
            <Transport />
          </div>
          <RightPanel />
        </div>
        <Timeline />
        <MobileBar />
      </div>
      <ExportModal />
      <Toast />
    </>
  );
}
