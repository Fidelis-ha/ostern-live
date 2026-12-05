import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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
    plugins: [react(), tailwindcss(), basisTranscoderPlugin()],
    optimizeDeps: {
      exclude: ['recast-navigation', '@recast-navigation/core', '@recast-navigation/wasm'],
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      strictPort: false,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      ws: process.env.DISABLE_HMR !== 'true',
    },
    preview: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
    },
    build: {
      target: 'es2022',
      sourcemap: false,
    },
  };
});
