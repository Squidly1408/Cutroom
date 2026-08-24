import { audioEngine } from '../audio/audioEngine';
import { drawFrame } from '../render/canvasRenderer';
import { useAssetsStore } from '../store/assetsStore';
import { useProjectStore, totalDuration } from '../store/projectStore';

export interface ExportHandle {
  cancel: () => void;
}

export interface ExportResult {
  blob: Blob;
  filename: string;
}

/**
 * Renders the project to a .webm file in real time via canvas.captureStream()
 * + a WebAudio MediaStreamDestination, muxed together with MediaRecorder.
 */
export function exportVideo(
  canvas: HTMLCanvasElement,
  pctx: CanvasRenderingContext2D,
  onProgress: (pct: number) => void,
): { promise: Promise<ExportResult | null>; handle: ExportHandle } {
  let cancelled = false;
  const handle: ExportHandle = {
    cancel: () => {
      cancelled = true;
    },
  };

  const promise = (async (): Promise<ExportResult | null> => {
    const store = useProjectStore.getState();
    const dur = totalDuration();
    if (dur <= 0) return null;

    const ctx = audioEngine.ensure();
    const clips = () => useProjectStore.getState().clips;
    const assets = () => useAssetsStore.getState().assets;

    const fps = store.fps;
    const canvasStream = (canvas as any).captureStream(fps) as MediaStream;
    const dest = ctx.createMediaStreamDestination();
    audioEngine.connectExtra(dest);

    const tracks = [...canvasStream.getVideoTracks(), ...dest.stream.getAudioTracks()];
    const mixed = new MediaStream(tracks);

    let mime = 'video/webm;codecs=vp9,opus';
    if (!MediaRecorder.isTypeSupported(mime)) mime = 'video/webm;codecs=vp8,opus';
    if (!MediaRecorder.isTypeSupported(mime)) mime = 'video/webm';
    const rec = new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: store.resHeight >= 1080 ? 8_000_000 : 4_000_000 });
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };

    const done = new Promise<void>((res) => {
      rec.onstop = () => res();
    });
    rec.start(100);

    const startWall = performance.now() / 1000;
    useProjectStore.setState({ playing: true, playhead: 0 });
    audioEngine.syncToPlayhead(clips(), assets(), 0, true, true);

    await new Promise<void>((resolve) => {
      const tick = () => {
        if (cancelled) {
          resolve();
          return;
        }
        const now = performance.now() / 1000;
        let playhead = now - startWall;
        if (playhead >= dur) {
          playhead = dur;
          useProjectStore.setState({ playhead });
          audioEngine.syncToPlayhead(clips(), assets(), playhead, false, false);
          drawFrame(pctx, clips(), assets(), playhead);
          resolve();
          return;
        }
        useProjectStore.setState({ playhead });
        audioEngine.syncToPlayhead(clips(), assets(), playhead, false, false);
        drawFrame(pctx, clips(), assets(), playhead);
        onProgress(Math.min(100, (playhead / dur) * 100));
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });

    useProjectStore.setState({ playing: false });
    audioEngine.pauseAll(clips(), assets());
    rec.stop();
    await done;
    audioEngine.disconnectExtra(dest);

    if (cancelled) {
      useProjectStore.setState({ playhead: 0 });
      return null;
    }

    const blob = new Blob(chunks, { type: 'video/webm' });
    const filename = `cutroom-${store.ratio.replace(':', 'x')}-${Date.now()}.webm`;
    useProjectStore.setState({ playhead: 0 });
    return { blob, filename };
  })();

  return { promise, handle };
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
