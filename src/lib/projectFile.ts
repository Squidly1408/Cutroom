import type { AspectRatio, Clip, ProjectFile } from '../types';
import { useAssetsStore } from '../store/assetsStore';
import { downloadBlob } from '../export/exportVideo';

/** Serializes the project (layout only — media is re-linked by the user on open) and triggers a download. */
export function saveProjectFile(ratio: AspectRatio, resHeight: number, fps: number, clips: Clip[]): void {
  const assets = Object.values(useAssetsStore.getState().assets).map((a) => ({
    id: a.id,
    type: a.type,
    name: a.name,
    duration: a.duration,
    width: a.width,
    height: a.height,
  }));
  const data: ProjectFile = { version: 1, ratio, resHeight, fps, clips, assets };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  downloadBlob(blob, 'cutroom-project.json');
}

export interface LoadedProject {
  ratio: AspectRatio;
  resHeight: number;
  fps: number;
  clips: Clip[];
  missingAssetIds: string[];
}

export function readProjectFile(file: File): Promise<LoadedProject> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result as string) as Partial<ProjectFile>;
        const clips = d.clips ?? [];
        const knownAssets = useAssetsStore.getState().assets;
        const missingAssetIds = [...new Set(clips.map((c) => ('assetId' in c ? c.assetId : undefined)).filter((id): id is string => !!id))].filter(
          (id) => !knownAssets[id],
        );
        resolve({
          ratio: d.ratio ?? '16:9',
          resHeight: d.resHeight ?? 1080,
          fps: d.fps ?? 30,
          clips,
          missingAssetIds,
        });
      } catch (err) {
        reject(err);
      }
    };
    r.onerror = reject;
    r.readAsText(file);
  });
}
