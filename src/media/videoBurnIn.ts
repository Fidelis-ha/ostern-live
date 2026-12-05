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
  /** Maximum wait for `loadedmetadata` in ms (default 10000). */
  timeoutMs?: number;
}

export function burnOverlaysIntoVideo(
  options: BurnInOptions,
): Promise<{ blob: Blob; mimeType: string }> {
  const {
    raw,
    overlays,
    startSec,
    endSec,
    keepOriginalAudio,
    burnInSubtitles,
    timeoutMs = 10_000,
  } = options;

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

    if (typeof MediaRecorder === 'undefined') {
      reject(new Error('Video-Export (MediaRecorder) wird von diesem Browser nicht unterstützt'));
      return;
    }
    if (typeof canvas.captureStream !== 'function') {
      reject(new Error('Canvas-Stream für Video-Export wird von diesem Browser nicht unterstützt'));
      return;
    }

    const mimeType = pickSupportedVideoMime();
    if (!mimeType) {
      reject(new Error('Kein unterstütztes Videoformat für den Export verfügbar'));
      return;
    }

    const tempVid = document.createElement('video');
    tempVid.playsInline = true;
    tempVid.muted = !keepOriginalAudio;
    const srcUrl = URL.createObjectURL(raw.blob);

    let settled = false;
    let rafId: number | null = null;
    let metadataTimer: ReturnType<typeof setTimeout> | null = null;
    let playbackTimer: ReturnType<typeof setTimeout> | null = null;
    let stallTimer: ReturnType<typeof setTimeout> | null = null;
    let audioCtx: AudioContext | null = null;
    let stream: MediaStream | null = null;
    let rec: MediaRecorder | null = null;

    const cleanup = () => {
      if (metadataTimer !== null) {
        clearTimeout(metadataTimer);
        metadataTimer = null;
      }
      if (playbackTimer !== null) {
        clearTimeout(playbackTimer);
        playbackTimer = null;
      }
      if (stallTimer !== null) {
        clearTimeout(stallTimer);
        stallTimer = null;
      }
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      tempVid.onloadedmetadata = null;
      tempVid.onerror = null;
      tempVid.onabort = null;
      tempVid.onstalled = null;
      tempVid.onended = null;
      try {
        tempVid.pause();
        tempVid.removeAttribute('src');
        if (typeof tempVid.load === 'function') tempVid.load();
      } catch {
        // ignore video teardown errors
      }
      if (stream) {
        for (const track of stream.getTracks()) {
          try {
            track.stop();
          } catch {
            // ignore
          }
        }
        stream = null;
      }
      if (audioCtx) {
        void audioCtx.close().catch(() => {});
        audioCtx = null;
      }
      URL.revokeObjectURL(srcUrl);
    };

    const fail = (err: unknown) => {
      if (settled) return;
      settled = true;
      if (rec && rec.state !== 'inactive') {
        try {
          rec.onstop = null;
          rec.onerror = null;
          rec.stop();
        } catch {
          // ignore stop errors during failure cleanup
        }
      }
      cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    };

    const finish = (result: { blob: Blob; mimeType: string }) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const stopRecorderSafely = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      try {
        tempVid.pause();
      } catch {
        // ignore
      }
      if (rec && rec.state !== 'inactive') {
        try {
          rec.stop();
        } catch (err) {
          fail(err);
        }
      }
    };

    metadataTimer = setTimeout(() => {
      fail(new Error('Zeitüberschreitung beim Laden der Video-Metadaten'));
    }, timeoutMs);

    tempVid.onerror = () => {
      fail(new Error('Fehler beim Laden der Videoaufnahme'));
    };
    tempVid.onabort = () => {
      fail(new Error('Laden der Videoaufnahme wurde abgebrochen'));
    };
    tempVid.onstalled = () => {
      if (settled || stallTimer !== null) return;
      stallTimer = setTimeout(() => {
        fail(new Error('Wiedergabe beim Video-Export ist hängen geblieben'));
      }, Math.min(timeoutMs, 6_000));
    };

    tempVid.onloadedmetadata = async () => {
      if (settled) return;
      if (metadataTimer !== null) {
        clearTimeout(metadataTimer);
        metadataTimer = null;
      }

      try {
        tempVid.currentTime = startSec;
        stream = canvas.captureStream(30);

        if (keepOriginalAudio) {
          try {
            audioCtx = new AudioContext();
            const srcNode = audioCtx.createMediaElementSource(tempVid);
            const destNode = audioCtx.createMediaStreamDestination();
            srcNode.connect(destNode);
            destNode.stream.getAudioTracks().forEach((t) => stream?.addTrack(t));
          } catch {
            // ignore if browser restricts media element audio capture
          }
        }

        rec = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 3_500_000,
        });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        rec.onerror = (ev) => {
          const rawErr = (ev as Event & { error?: Error }).error;
          fail(rawErr ?? new Error('Fehler bei der Video-Codierung'));
        };
        rec.onstop = () => {
          const finalMime = rec?.mimeType || mimeType;
          finish({
            blob: new Blob(chunks, { type: finalMime }),
            mimeType: finalMime,
          });
        };

        tempVid.onended = () => {
          stopRecorderSafely();
        };

        const clipDurationMs = Math.max(1_000, Math.ceil(Math.max(0.5, endSec - startSec) * 1000));
        playbackTimer = setTimeout(() => {
          fail(new Error('Zeitüberschreitung beim Rendern des Video-Exports'));
        }, Math.max(timeoutMs, clipDurationMs * 2 + 5_000));

        const renderFrame = () => {
          if (settled) return;
          if (stallTimer !== null) {
            clearTimeout(stallTimer);
            stallTimer = null;
          }
          if (tempVid.paused || tempVid.ended || tempVid.currentTime >= endSec) {
            stopRecorderSafely();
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

          rafId = requestAnimationFrame(renderFrame);
        };

        rec.start(200);
        await tempVid.play();
        if (!settled) {
          renderFrame();
        }
      } catch (err) {
        fail(err);
      }
    };

    tempVid.src = srcUrl;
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
