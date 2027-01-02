import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/**
 * Mirrors Vercel's production routing locally in Vite dev & preview:
 * - `/demo` and `/demo/` serve the hidden 3D Story-Cam entry (`/demo/index.html`)
 *   with `X-Robots-Tag: noindex, nofollow`
 * - `/timeline` redirects 308 -> `/timeline/` so relative CSS/JS/JSON paths resolve
 * - `/timeline/` serves the static timeline page
 * Also prunes the unused archived M0.5 `spike/` directory from `dist/` after build.
 */
function osternSiteRoutingPlugin(): Plugin {
  const handleRouting = (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
    isPreview: boolean,
  ) => {
    const rawUrl = req.url || '/';
    const queryIdx = rawUrl.indexOf('?');
    const pathname = queryIdx >= 0 ? rawUrl.slice(0, queryIdx) : rawUrl;
    const search = queryIdx >= 0 ? rawUrl.slice(queryIdx) : '';

    if (pathname === '/timeline') {
      res.statusCode = 308;
      res.setHeader('Location', `/timeline/${search}`);
      res.end();
      return;
    }

    if (pathname === '/timeline/') {
      const timelineIndex = path.resolve(
        process.cwd(),
        isPreview ? 'dist/timeline/index.html' : 'public/timeline/index.html',
      );
      if (fs.existsSync(timelineIndex)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        fs.createReadStream(timelineIndex).pipe(res);
        return;
      }
    }

    if (pathname === '/demo' || pathname === '/demo/' || pathname === '/demo/index.html') {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      if (pathname !== '/demo/index.html') {
        req.url = `/demo/index.html${search}`;
      }
    }

    next();
  };

  return {
    name: 'ostern-site-routing',
    configureServer(server) {
      server.middlewares.use((req, res, next) => handleRouting(req, res, next, false));
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => handleRouting(req, res, next, true));
    },
    closeBundle() {
      const unusedSpikeDist = path.resolve(process.cwd(), 'dist/scenes/hof-am-brunnen/spike');
      if (fs.existsSync(unusedSpikeDist)) {
        fs.rmSync(unusedSpikeDist, { recursive: true, force: true });
      }
    },
  };
}

/**
 * Serves Three.js Basis/KTX2 transcoder files from node_modules at `/basis/`
 * in dev and emits them to `dist/basis/` during production builds so KTX2
 * lightmaps and textures work locally without duplicating binaries into public/.
 */
function basisTranscoderPlugin(): Plugin {
  const basisDir = path.resolve(
    process.cwd(),
    'node_modules/three/examples/jsm/libs/basis',
  );
  const files = ['basis_transcoder.js', 'basis_transcoder.wasm'];

  return {
    name: 'ostern-basis-transcoder',
    configureServer(server) {
      server.middlewares.use('/basis', (req, res, next) => {
        const clean = (req.url || '').split('?')[0].replace(/^\/+/, '');
        if (!files.includes(clean)) {
          next();
          return;
        }
        const filePath = path.join(basisDir, clean);
        if (!fs.existsSync(filePath)) {
          next();
          return;
        }
        res.setHeader(
          'Content-Type',
          clean.endsWith('.wasm') ? 'application/wasm' : 'application/javascript',
        );
        fs.createReadStream(filePath).pipe(res);
      });
    },
    generateBundle() {
      for (const file of files) {
        const filePath = path.join(basisDir, file);
        if (fs.existsSync(filePath)) {
          this.emitFile({
            type: 'asset',
            fileName: `basis/${file}`,
            source: fs.readFileSync(filePath),
          });
        }
      }
    },
  };
}

export default defineConfig(() => {
  return {
    appType: 'mpa',
    plugins: [react(), tailwindcss(), osternSiteRoutingPlugin(), basisTranscoderPlugin()],
    optimizeDeps: {
      exclude: ['recast-navigation', '@recast-navigation/core', '@recast-navigation/wasm'],
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: false,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: {
        ignored: [
          '**/.tmp.driveupload/**',
          '**/exports/**',
          '**/blender/**',
          '**/docs/gates/**',
        ],
      },
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      rollupOptions: {
        input: {
          main: path.resolve(process.cwd(), 'index.html'),
          demo: path.resolve(process.cwd(), 'demo/index.html'),
        },
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (id.includes('node_modules/three/examples/jsm')) return 'vendor-three-addons';
            if (
              id.includes('node_modules/three/build/three.webgpu') ||
              id.includes('node_modules/three/build/three.tsl')
            ) {
              return 'vendor-three-webgpu';
            }
            if (id.includes('node_modules/three/')) return 'vendor-three-core';
            if (id.includes('three-mesh-bvh')) {
              return 'vendor-bvh';
            }
            if (id.includes('recast-navigation') || id.includes('@recast-navigation')) {
              return 'vendor-recast';
            }
            if (id.includes('node_modules/inkjs')) return 'vendor-ink';
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/') ||
              id.includes('node_modules/zustand/')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/lucide-react') || id.includes('node_modules/idb')) {
              return 'vendor-ui';
            }
            return undefined;
          },
        },
      },
    },
  };
});
