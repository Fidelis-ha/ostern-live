/**
 * Express + Vite full-stack server for ostern-live.de (port 3000).
 *
 * Exposes the AI-Pro Film-Studio API (`/api/studio/*`) for:
 *  - Listing slot & master MP4 status (`GET /api/studio/status`)
 *  - Importing Google Flow / Veo 3.1 MP4 clips & audio (`POST /api/studio/upload/:slot`)
 *  - Resetting slots (`DELETE /api/studio/upload/:slot`)
 *  - Generating free-tier German studio voiceover (`POST /api/studio/generate-voiceover`)
 *  - Rendering the 54-second 1080p studio master MP4 (`POST /api/studio/render`)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import {
  clearSlotFile,
  generateGermanStudioVoiceover,
  getStudioPaths,
  getStudioStatus,
  isValidStudioSlot,
  saveUploadedSlotFile,
  triggerMasterRender,
} from './server/studioService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = __dirname;
const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  const studioPaths = getStudioPaths(ROOT_DIR);
  const uploadTmpDir = path.join(studioPaths.workDir, 'tmp-uploads');
  fs.mkdirSync(uploadTmpDir, { recursive: true });

  const upload = multer({
    dest: uploadTmpDir,
    limits: {
      fileSize: 220 * 1024 * 1024, // Up to 220 MB per HD Flow clip
    },
  });

  // Always serve rendered videos with fresh headers & HTTP byte-range support
  const publicVideoDir = path.join(ROOT_DIR, 'public', 'video');
  fs.mkdirSync(publicVideoDir, { recursive: true });
  app.use(
    '/video',
    express.static(publicVideoDir, {
      setHeaders(res) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      },
    }),
  );

  // --- AI-Pro Film-Studio API ---
  app.get('/api/studio/status', async (_req, res) => {
    try {
      const status = await getStudioStatus(ROOT_DIR);
      res.json(status);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Status konnte nicht geladen werden.',
      });
    }
  });

  app.post(
    '/api/studio/upload/:slot',
    upload.single('file'),
    async (req, res) => {
      const slot = String(req.params.slot ?? '');
      if (!isValidStudioSlot(slot)) {
        if (req.file?.path && fs.existsSync(req.file.path)) {
          fs.unlinkSync(req.file.path);
        }
        res.status(400).json({ error: 'Ungültiger Studio-Slot.' });
        return;
      }

      if (!req.file) {
        res.status(400).json({ error: 'Keine Datei empfangen.' });
        return;
      }

      try {
        const slotStatus = await saveUploadedSlotFile(
          ROOT_DIR,
          slot,
          req.file.path,
          req.file.originalname,
        );
        const status = await getStudioStatus(ROOT_DIR);
        res.json({ ok: true, slot: slotStatus, status });
      } catch (err) {
        res.status(400).json({
          error:
            err instanceof Error
              ? err.message
              : 'Datei konnte nicht verarbeitet werden.',
        });
      }
    },
  );

  app.delete('/api/studio/upload/:slot', async (req, res) => {
    const slot = String(req.params.slot ?? '');
    if (!isValidStudioSlot(slot)) {
      res.status(400).json({ error: 'Ungültiger Studio-Slot.' });
      return;
    }
    try {
      clearSlotFile(ROOT_DIR, slot);
      const status = await getStudioStatus(ROOT_DIR);
      res.json({ ok: true, status });
    } catch (err) {
      res.status(500).json({
        error:
          err instanceof Error ? err.message : 'Slot konnte nicht zurückgesetzt werden.',
      });
    }
  });

  app.post('/api/studio/generate-voiceover', async (_req, res) => {
    try {
      const result = await generateGermanStudioVoiceover(ROOT_DIR);
      const status = await getStudioStatus(ROOT_DIR);
      res.json({
        ok: true,
        durationSec: result.durationSec,
        status,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Voiceover konnte nicht erzeugt werden.';
      const code = msg.includes('GEMINI_API_KEY') ? 503 : 500;
      res.status(code).json({ error: msg });
    }
  });

  app.post('/api/studio/render', async (_req, res) => {
    try {
      const result = await triggerMasterRender(ROOT_DIR);
      const status = await getStudioStatus(ROOT_DIR);
      res.json({
        ok: true,
        durationSec: result.durationSec,
        sizeBytes: result.sizeBytes,
        usedClipSlots: result.usedClipSlots,
        usedVoiceover: result.usedVoiceover,
        usedCustomMusic: result.usedCustomMusic,
        status,
      });
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Master-Film konnte nicht gerendert werden.';
      const code = msg.includes('läuft bereits') ? 409 : 500;
      res.status(code).json({ error: msg });
    }
  });

  // Frontend serving: Vite middleware in development, static dist/ in production
  if (!IS_PROD) {
    // HMR is disabled in this environment; serve a WebSocket-free @vite/client
    // module that keeps dev CSS injection (updateStyle/removeStyle) working
    // without triggering WebSocket connection errors in proxied previews.
    const noWsViteClient = `
const sheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
  } else {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return pathname + "?" + queryToInject + (search ? "&" + search.slice(1) : "") + (hash || "");
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export class ErrorOverlay extends HTMLElement {}
`;

    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(noWsViteClient);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.get('/timeline', (req, res) => {
      const qs = req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '';
      res.redirect(308, `/timeline/${qs}`);
    });
    app.get(['/demo', '/demo/'], (_req, res) => {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      res.sendFile(path.join(distDir, 'demo', 'index.html'));
    });
    app.use(express.static(distDir));
    app.get('/', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[ostern-live studio] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[ostern-live studio] Failed to start server:', err);
  process.exit(1);
});
