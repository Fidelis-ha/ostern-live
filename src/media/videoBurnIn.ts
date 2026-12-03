/**
 * 720×1280 Story Overlay & Subtitle Burn-In Pipeline (Bibel §10)
 */

import type { StoryOverlayElement } from '../types';
import { pickSupportedVideoMime, type RawRecordingResult } from './storyRecorder';

export interface BurnInOptions {
  raw: RawRecordingResult;
  overlays: StoryOverlayElement[];
  startSec: number;
  endSec: number;
  keepOriginalAudio: boolean;
  burnInSubtitles: boolean;
}

export function burnOverlaysIntoVideo(
  options: BurnInOptions,
): Promise<{ blob: Blob; mimeType: string }> {
  const { raw, overlays, startSec, endSec, keepOriginalAudio, burnInSubtitles } = options;

  return new Promise((resolve, reject) => {
    const w = 720;
    const h = 1280;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('2D-Canvas für Video-Export nicht verfügbar'));
      return;
    }

    const tempVid = document.createElement('video');
    tempVid.playsInline = true;
    tempVid.muted = !keepOriginalAudio;
    const srcUrl = URL.createObjectURL(raw.blob);
    tempVid.src = srcUrl;

    tempVid.onloadedmetadata = async () => {
      tempVid.currentTime = startSec;
      const stream = canvas.captureStream(30);

      let audioCtx: AudioContext | null = null;
      if (keepOriginalAudio) {
        try {
          audioCtx = new AudioContext();
          const srcNode = audioCtx.createMediaElementSource(tempVid);
          const destNode = audioCtx.createMediaStreamDestination();
          srcNode.connect(destNode);
          destNode.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
        } catch {
          // ignore if browser restricts media element audio capture
        }
      }

      const mimeType = pickSupportedVideoMime();
      const rec = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 3_500_000,
      });
      const chunks: BlobPart[] = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        URL.revokeObjectURL(srcUrl);
        if (audioCtx) void audioCtx.close();
        const finalMime = rec.mimeType || mimeType;
        resolve({
          blob: new Blob(chunks, { type: finalMime }),
          mimeType: finalMime,
        });
      };

      const renderFrame = () => {
        if (tempVid.paused || tempVid.ended || tempVid.currentTime >= endSec) {
          if (rec.state !== 'inactive') rec.stop();
          tempVid.pause();
          return;
        }

        ctx.drawImage(tempVid, 0, 0, w, h);

        if (burnInSubtitles) {
          const t = tempVid.currentTime;
          const cue = raw.subtitleCues.find((c) => t >= c.startSec && t <= c.endSec);
          if (cue) {
            drawWrappedBox(
              ctx,
              `${cue.speaker}: ${cue.text}`,
              w * 0.5,
              h * 0.82,
              w * 0.86,
              'rgba(14,13,11,0.82)',
              '#ffffff',
              '600 22px sans-serif',
            );
          }
        }

        for (const ov of overlays) {
          const bg =
            ov.fontStyle === 'sticker'
              ? 'rgba(255,255,255,0.92)'
              : ov.fontStyle === 'serif'
                ? 'rgba(250,246,238,0.92)'
                : ov.fontStyle === 'typewriter'
                  ? 'rgba(229,184,121,0.94)'
                  : 'rgba(18,17,15,0.84)';
          const fg = ov.fontStyle === 'modern' ? '#ffffff' : '#161412';
          const fontSpec =
            ov.fontStyle === 'serif'
              ? 'italic 600 28px Georgia, serif'
              : ov.fontStyle === 'typewriter'
                ? '700 24px monospace'
                : '700 25px sans-serif';
          drawWrappedBox(
            ctx,
            ov.text,
            ov.nx * w,
            ov.ny * h,
            w * 0.82,
            bg,
            fg,
            fontSpec,
          );
        }

        requestAnimationFrame(renderFrame);
      };

      rec.start(200);
      try {
        await tempVid.play();
        renderFrame();
      } catch (err) {
        if (rec.state !== 'inactive') rec.stop();
        reject(err);
      }
    };

    tempVid.onerror = () => {
      URL.revokeObjectURL(srcUrl);
      reject(new Error('Fehler beim Laden der Videoaufnahme'));
    };
  });
}

function drawWrappedBox(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  cy: number,
  maxW: number,
  bg: string,
  fg: string,
  font: string,
): void {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const wd of words) {
    const test = cur ? `${cur} ${wd}` : wd;
    if (ctx.measureText(test).width > maxW - 36 && cur) {
      lines.push(cur);
      cur = wd;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);

  const lineH = 32;
  const boxW = Math.min(
    maxW,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + 38,
  );
  const boxH = lines.length * lineH + 22;

  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(cx - boxW / 2, cy - boxH / 2, boxW, boxH, 16);
  ctx.fill();

  ctx.fillStyle = fg;
  lines.forEach((ln, i) => {
    const ly = cy - ((lines.length - 1) * lineH) / 2 + i * lineH;
    ctx.fillText(ln, cx, ly);
  });
  ctx.restore();
}
