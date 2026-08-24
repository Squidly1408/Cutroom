import type { Asset, AssetType } from '../types';
import { uid } from './util';
import { useAssetsStore } from '../store/assetsStore';

function detectType(file: File): AssetType | null {
  if (file.type.startsWith('video')) return 'video';
  if (file.type.startsWith('audio')) return 'audio';
  if (file.type.startsWith('image')) return 'image';
  return null;
}

/** Loads a list of dropped/picked files into the asset library. Returns per-file errors, if any. */
export async function handleFiles(fileList: FileList | File[]): Promise<{ name: string; error: unknown }[]> {
  const errors: { name: string; error: unknown }[] = [];
  for (const file of Array.from(fileList)) {
    const type = detectType(file);
    if (!type) {
      errors.push({ name: file.name, error: 'unsupported' });
      continue;
    }
    const url = URL.createObjectURL(file);
    try {
      await addAsset({ type, name: file.name, url });
    } catch (err) {
      errors.push({ name: file.name, error: err });
    }
  }
  return errors;
}

function addAsset({ type, name, url }: { type: AssetType; name: string; url: string }): Promise<Asset> {
  return new Promise((resolve, reject) => {
    const id = 'a' + uid();
    if (type === 'image') {
      const img = new Image();
      img.onload = () => {
        const asset: Asset = { id, type, name, url, duration: 5, width: img.naturalWidth, height: img.naturalHeight, el: img, thumb: url };
        useAssetsStore.getState().addAsset(asset);
        resolve(asset);
      };
      img.onerror = reject;
      img.src = url;
    } else {
      const el = document.createElement(type === 'video' ? 'video' : 'audio') as HTMLVideoElement | HTMLAudioElement;
      el.preload = 'auto';
      el.src = url;
      el.muted = true; // muted until routed to WebAudio
      el.onloadedmetadata = () => {
        const asset: Asset = {
          id,
          type,
          name,
          url,
          duration: el.duration || 5,
          width: (el as HTMLVideoElement).videoWidth || 0,
          height: (el as HTMLVideoElement).videoHeight || 0,
          el,
          thumb: null,
        };
        useAssetsStore.getState().addAsset(asset);
        if (type === 'video') captureThumb(asset);
        resolve(asset);
      };
      el.onerror = reject;
    }
  });
}

function captureThumb(asset: Asset): void {
  const v = asset.el as HTMLVideoElement;
  const grab = () => {
    try {
      const c = document.createElement('canvas');
      c.width = 160;
      c.height = 100;
      const cx = c.getContext('2d')!;
      const vr = (v.videoWidth || 16) / (v.videoHeight || 9);
      let dw = 160;
      let dh = 160 / vr;
      if (dh < 100) {
        dh = 100;
        dw = 100 * vr;
      }
      cx.drawImage(v, (160 - dw) / 2, (100 - dh) / 2, dw, dh);
      const thumb = c.toDataURL('image/jpeg', 0.6);
      useAssetsStore.getState().patchAsset(asset.id, { thumb });
    } catch {
      /* frame not seekable yet */
    }
    v.removeEventListener('seeked', grab);
    v.currentTime = 0;
  };
  v.addEventListener('seeked', grab, { once: true });
  try {
    v.currentTime = Math.min(0.5, (v.duration || 1) / 2);
  } catch {
    /* ignore */
  }
}
