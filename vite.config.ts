import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// https://vitejs.dev/config/
export default defineConfig({
  // Relative asset paths, and everything (JS/CSS) inlined into index.html,
  // so `dist/index.html` works opened directly via file:// — no server
  // needed — same as the original single-file app.
  base: './',
  plugins: [react(), viteSingleFile()],
});
