import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';

const configDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(configDir, 'dist');
          const srcAssets = path.resolve(configDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(configDir, '.'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            const normalized = id.replace(/\\/g, '/');
            if (
              normalized.includes('/node_modules/react/') ||
              normalized.includes('/node_modules/react-dom/') ||
              normalized.includes('/node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            if (normalized.includes('/node_modules/lucide-react/')) {
              return 'vendor-lucide';
            }
            if (normalized.includes('/node_modules/katex/')) {
              return 'vendor-katex';
            }
            if (
              normalized.includes('/src/data/curriculumData') ||
              normalized.includes('/src/data/cppPart1Data') ||
              normalized.includes('/src/data/cppPart2Data') ||
              normalized.includes('/src/data/cppPhaB1Data') ||
              normalized.includes('/src/data/toeicPhaB1BridgeLessons') ||
              normalized.includes('/src/data/toeicCurriculum')
            ) {
              return 'curriculum-data';
            }
            if (normalized.includes('/src/data/calculus')) {
              return 'calculus-data';
            }
            if (normalized.includes('/src/data/discrete')) {
              return 'discrete-data';
            }
            if (normalized.includes('/src/data/cppSemesterBridgeData')) {
              return 'cpp-bridge-data';
            }
            if (normalized.includes('/src/data/cppExamSetsData')) {
              return 'cpp-exam-data';
            }
            if (normalized.includes('/src/data/cppLessonGraphData')) {
              return 'cpp-graph-data';
            }
            if (normalized.includes('/src/data/mathLessonGraphData')) {
              return 'math-graph-data';
            }
            if (normalized.includes('/src/data/cppPracticeArenaData')) {
              return 'cpp-arena-data';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
