import { create } from 'zustand';
import type { Asset } from '../types';

interface AssetsState {
  assets: Record<string, Asset>;
  addAsset: (asset: Asset) => void;
  removeAsset: (id: string) => void;
  patchAsset: (id: string, patch: Partial<Asset>) => void;
}

export const useAssetsStore = create<AssetsState>((set) => ({
  assets: {},
  addAsset: (asset) => set((s) => ({ assets: { ...s.assets, [asset.id]: asset } })),
  removeAsset: (id) =>
    set((s) => {
      const next = { ...s.assets };
      delete next[id];
      return { assets: next };
    }),
  patchAsset: (id, patch) =>
    set((s) => {
      const cur = s.assets[id];
      if (!cur) return s;
      return { assets: { ...s.assets, [id]: { ...cur, ...patch } } };
    }),
}));

/** Non-reactive read, for use in imperative code (rendering, export, etc). */
export const getAsset = (id: string | undefined | null): Asset | undefined =>
  id ? useAssetsStore.getState().assets[id] : undefined;

export const getAllAssets = (): Asset[] => Object.values(useAssetsStore.getState().assets);
