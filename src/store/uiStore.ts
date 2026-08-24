import { create } from 'zustand';

export type SheetId = 'left' | 'right' | null;

interface UiState {
  toastMsg: string;
  toastShow: boolean;
  sheet: SheetId;
  exportOpen: boolean;
  exportProgress: number;
  exportTitle: string;
  exportMsg: string;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

interface UiActions {
  toast: (msg: string) => void;
  setSheet: (which: SheetId) => void;
  toggleSheet: (which: SheetId) => void;
  openExportModal: (title: string, msg: string) => void;
  setExportProgress: (pct: number) => void;
  closeExportModal: () => void;
}

export const useUiStore = create<UiState & UiActions>((set, get) => ({
  toastMsg: '',
  toastShow: false,
  sheet: null,
  exportOpen: false,
  exportProgress: 0,
  exportTitle: '',
  exportMsg: '',

  toast: (msg) => {
    set({ toastMsg: msg, toastShow: true });
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => set({ toastShow: false }), 2600);
  },

  setSheet: (which) => set({ sheet: which }),
  toggleSheet: (which) => set({ sheet: get().sheet === which ? null : which }),

  openExportModal: (title, msg) => set({ exportOpen: true, exportTitle: title, exportMsg: msg, exportProgress: 0 }),
  setExportProgress: (pct) => set({ exportProgress: pct }),
  closeExportModal: () => set({ exportOpen: false }),
}));
