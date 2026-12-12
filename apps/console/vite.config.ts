import { defineConfig, loadEnv } from 'vite';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';
import { previewHeaders } from '../../scripts/hosting.mjs';

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET is not VITE_-prefixed, so it never reaches the browser bundle.
  const env = loadEnv(mode, process.cwd(), '');
  const apiTarget = env.API_PROXY_TARGET || 'http://localhost:5044';

  return {
    resolve: { alias: { '@console': fileURLToPath(new URL('./src', import.meta.url)) } },
    plugins: [react(), babel({ presets: [reactCompilerPreset()] }), tailwindcss()],
    server: {
      port: 5174,
      strictPort: true,
      proxy: { '/api': { target: apiTarget, changeOrigin: true } },
    },
    preview: { port: 4174, strictPort: true, headers: previewHeaders('console', env) },
    build: { target: 'es2023', sourcemap: 'hidden', manifest: true },
  };
});
