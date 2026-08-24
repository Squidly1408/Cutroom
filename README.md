# Cutroom

A fully local, in-browser video editor. Nothing is uploaded — everything
(media, rendering, export) runs on your device.

- Import video / image / audio, drag onto a multi-track timeline
- Trim, split, duplicate, and detach audio from clips
- Text overlays with fonts, color, stroke, background, and drag-to-position
- Transform (scale/rotate/position), filters (brightness/contrast/saturation/blur), and per-clip volume/fades
- Undo/redo, save/load project as JSON
- Export to `.webm` via `canvas.captureStream()` + `MediaRecorder`
- Responsive: desktop three-pane layout, mobile slide-up sheets

## Stack

React + TypeScript, [Zustand](https://github.com/pmndrs/zustand) for state,
[Vite](https://vitejs.dev) for dev/build. No backend — the whole app is
static files.

## Getting started

```sh
npm install
npm run dev      # start the dev server
npm run build    # type-check + production build to dist/
npm run preview  # serve the production build locally
```

`npm run build` produces a single self-contained `dist/index.html` (JS/CSS
inlined via `vite-plugin-singlefile`), so it can be opened directly —
double-click, or drag into a browser — with no server required, the same
as the original single-file app. `npm run preview` also works if you'd
rather serve it.

## Project layout

```
src/
  types.ts                 Clip / Asset / Track / project-file types
  store/                    Zustand stores: project, assets, undo/redo history, UI (toasts/sheets)
  lib/                      Pure helpers: clip math, snapping, file loading, project save/load
  audio/audioEngine.ts      WebAudio graph (one gain node per media asset)
  render/canvasRenderer.ts  Draws the composited frame + selection handles onto <canvas>
  playback/                 Play/pause/seek/scrub, driven by requestAnimationFrame
  export/                   canvas.captureStream() + MediaRecorder export pipeline
  components/               UI: TopBar, MediaLibrary, Preview, Inspector, Timeline, modals
  styles/global.css         App-wide styles (dark theme, responsive breakpoints)
```

Media assets (and the WebAudio/`<video>`/`<audio>` elements backing them)
are kept out of undo/redo history and out of saved project files — a saved
project only stores clip layout; media is re-linked by name when you reopen
a project and re-import the same files.
