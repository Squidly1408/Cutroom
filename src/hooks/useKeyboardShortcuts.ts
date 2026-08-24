import { useEffect } from 'react';
import { useProjectStore, totalDuration } from '../store/projectStore';
import { togglePlay, seek } from '../playback/playbackController';

export function useKeyboardShortcuts(): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const store = useProjectStore.getState();
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        store.deleteSelected();
      } else if (e.key === 's' || e.key === 'S') {
        if (!e.ctrlKey && !e.metaKey) store.splitAtPlayhead();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.duplicateSelected();
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        store.redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        store.undo();
      } else if (e.key === 'ArrowLeft') {
        seek(store.playhead - (e.shiftKey ? 1 : 1 / store.fps));
      } else if (e.key === 'ArrowRight') {
        seek(store.playhead + (e.shiftKey ? 1 : 1 / store.fps));
      } else if (e.key === 'Home') {
        seek(0);
      } else if (e.key === 'End') {
        seek(totalDuration());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
