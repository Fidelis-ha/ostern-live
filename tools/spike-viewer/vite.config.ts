import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const basisDir = path.join(repoRoot, 'node_modules/three/examples/jsm/libs/basis');

function serveBasisTranscoderPlugin(): Plugin {
  return {
    name: 'serve-basis-transcoder',
    configureServer(server) {
      server.middlewares.use('/basis', (req, res, next) => {
        const cleanUrl = (req.url || '').split('?')[0].replace(/^\/+/, '');
        const filePath = path.join(basisDir, cleanUrl);
        if (cleanUrl && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader(
            'Content-Type',
            ext === '.wasm' ? 'application/wasm' : 'application/javascript; charset=utf-8',
          );
          fs.createReadStream(filePath).pipe(res);
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  root: __dirname,
  publicDir: path.join(repoRoot, 'public'),
  plugins: [serveBasisTranscoderPlugin()],
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: false,
    fs: {
      allow: [repoRoot],
    },
  },
  build: {
    target: 'es2022',
    outDir: path.join(repoRoot, 'dist-spike-viewer'),
    emptyOutDir: true,
  },
});
