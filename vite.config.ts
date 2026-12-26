import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {apiPlugin} from './vite-api-plugin.ts';

export default defineConfig(({ command }) => {
  return {
    plugins: [react(), tailwindcss(), ...(command === 'serve' ? [apiPlugin()] : [])],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1200,
      sourcemap: false,
      minify: 'esbuild',
      cssMinify: true,
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('three')) return 'vendor-three';
              if (id.includes('katex')) return 'vendor-katex';
              if (id.includes('pptxgenjs')) return 'vendor-pptx';
              if (id.includes('lucide-react')) return 'vendor-icons';
              if (id.includes('motion')) return 'vendor-motion';
              return 'vendor-core';
            }
            if (id.includes('/data/discoveries700.ts')) return 'data-700-discoveries';
            if (id.includes('/data/subjects.ts')) return 'data-curriculum-subjects';
            if (id.includes('/data/discoveries.ts')) return 'data-curated-discoveries';
          },
        },
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom/client',
        'three',
        'three/addons/controls/OrbitControls.js',
        'three/addons/environments/RoomEnvironment.js',
        'three/addons/lights/RectAreaLightUniformsLib.js',
        'lucide-react',
        'motion/react',
        'katex',
        'jspdf',
        'pptxgenjs',
        'chess.js',
        'zod',
        'firebase/app',
        'firebase/auth',
        'firebase/firestore',
      ],
    },
    server: {
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
