import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// Deployed to GitHub Pages at https://squidly1408.github.io/apps/Cutroom/,
// so asset URLs need that subpath baked in.
const base = '/apps/Cutroom/';

// https://vitejs.dev/config/
export default defineConfig({
  base,
  // Inlines all JS/CSS into index.html. Note: this plugin forces base to
  // './' internally (so its own inlining works from any deploy path) —
  // overrideConfig re-applies the real base afterwards.
  plugins: [react(), viteSingleFile({ overrideConfig: { base } })],
});
