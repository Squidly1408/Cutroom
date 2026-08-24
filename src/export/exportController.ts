import { exportVideo, downloadBlob, type ExportHandle } from './exportVideo';
import { getPreviewCanvas } from '../render/previewCanvasRegistry';
import { useUiStore } from '../store/uiStore';
import { totalDuration } from '../store/projectStore';
import { pause, seek } from '../playback/playbackController';

let activeHandle: ExportHandle | null = null;

export async function startExport(): Promise<void> {
  const dur = totalDuration();
  const { toast, openExportModal, setExportProgress, closeExportModal } = useUiStore.getState();
  if (dur <= 0) {
    toast('Add some clips first');
    return;
  }
  const canvas = getPreviewCanvas();
  const ctx = canvas?.getContext('2d');
  if (!canvas || !ctx) {
    toast('Preview not ready yet');
    return;
  }

  pause();
  seek(0);
  openExportModal('Exporting video…', `Rendering in real time (~${Math.ceil(dur)}s). Keep this tab focused.`);

  const { promise, handle } = exportVideo(canvas, ctx, setExportProgress);
  activeHandle = handle;
  const result = await promise;
  activeHandle = null;
  closeExportModal();

  if (!result) {
    seek(0);
    toast('Export cancelled');
    return;
  }
  downloadBlob(result.blob, result.filename);
  toast('Exported ' + result.filename);
  seek(0);
}

export function cancelExport(): void {
  activeHandle?.cancel();
}
