/**
 * Video download & export helper for the ostern-live.de pitch video.
 * Prefers the pre-rendered 1080p H.264/AAC MP4 at /video/ostern-live-projektvorstellung.mp4
 * and provides a real client-side MediaRecorder capture fallback if not present.
 */

import { VIDEO_DURATION_SEC, VIDEO_HEIGHT, VIDEO_WIDTH } from './timeline';
import type { LoadedVideoAssets } from './videoAssets';
import { PitchVideoAudio } from './videoAudio';
import { renderPitchVideoFrame } from './videoRenderer';

const PREBUILT_MP4_URL = '/video/ostern-live-projektvorstellung.mp4';
const DOWNLOAD_FILENAME = 'ostern-live-projektvorstellung.mp4';

function triggerDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function hasPrebuiltMp4(): Promise<boolean> {
  try {
    const res = await fetch(PREBUILT_MP4_URL, { method: 'HEAD' });
    if (!res.ok) return false;
    const contentType = res.headers.get('content-type') ?? '';
    return contentType.includes('video/') || contentType.includes('octet-stream');
  } catch {
    return false;
  }
}

export async function downloadOrExportPitchVideo(options: {
  assets: LoadedVideoAssets;
  showSubtitles: boolean;
  onProgress?: (progress01: number, label: string) => void;
}): Promise<{ mode: 'prebuilt-mp4' | 'recorded-webm' }> {
  const { assets, showSubtitles, onProgress } = options;

  onProgress?.(0.15, 'Prüfe Full-HD MP4 …');
  if (await hasPrebuiltMp4()) {
    onProgress?.(1, 'Download gestartet');
    triggerDownload(PREBUILT_MP4_URL, DOWNLOAD_FILENAME);
    return { mode: 'prebuilt-mp4' };
  }

  // Fallback: real client-side Canvas + WebAudio MediaRecorder export
  const canvas = document.createElement('canvas');
  canvas.width = VIDEO_WIDTH;
  canvas.height = VIDEO_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for export');

  const audio = new PitchVideoAudio();
  await audio.ensureLoaded();
  const audioDest = audio.getMediaStreamDestination();

  const videoStream = canvas.captureStream(30);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
  if (audioDest) {
    tracks.push(...audioDest.stream.getAudioTracks());
  }
  const combined = new MediaStream(tracks);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';

  const chunks: Blob[] = [];
  const recorder = new MediaRecorder(combined, {
    mimeType,
    videoBitsPerSecond: 6_500_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(500);
  await audio.playFrom(0);

  const startMs = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const elapsedSec = (performance.now() - startMs) / 1000;
      const t = Math.min(VIDEO_DURATION_SEC, elapsedSec);
      renderPitchVideoFrame(ctx, t, assets, { showSubtitles });
      audio.updateMixAtTime(t);
      onProgress?.(t / VIDEO_DURATION_SEC, `Exportiere Video (${Math.round((t / VIDEO_DURATION_SEC) * 100)}%) …`);
      if (t >= VIDEO_DURATION_SEC) {
        resolve();
      } else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });

  audio.stop();
  recorder.stop();
  await stopped;
  audio.dispose();

  const blob = new Blob(chunks, { type: mimeType });
  const blobUrl = URL.createObjectURL(blob);
  triggerDownload(blobUrl, 'ostern-live-projektvorstellung.webm');
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  onProgress?.(1, 'Video exportiert');

  return { mode: 'recorded-webm' };
}
