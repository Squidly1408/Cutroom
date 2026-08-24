/**
 * The preview <canvas> lives inside PreviewStage, but export (and other
 * app-level code) needs direct access to it for captureStream(). This tiny
 * registry lets PreviewStage publish its element without prop-drilling.
 */
let canvas: HTMLCanvasElement | null = null;

export function registerPreviewCanvas(el: HTMLCanvasElement | null): void {
  canvas = el;
}

export function getPreviewCanvas(): HTMLCanvasElement | null {
  return canvas;
}
