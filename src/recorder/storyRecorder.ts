import { SubtitleCue } from '../types';

export interface RawRecordingResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  subtitleCues: SubtitleCue[];
  thumbnailDataUrl: string;
}

export function pickSupportedVideoMime(): string {
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function') {
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) {
        return mime;
      }
    }
  }
  return 'video/webm';
}

/**
 * Composites the central 9:16 crop of the live WebGL canvas into a crisp
 * dedicated 720x1280 Story canvas at 30 FPS + mixes spatial WebAudio stream.
 */
export class StoryCamRecorder {
  public readonly width = 720;
  public readonly height = 1280;
  public readonly maxDurationSec = 20;

  private compCanvas: HTMLCanvasElement;
  private compCtx: CanvasRenderingContext2D;
  private mediaRecorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private rafId: number | null = null;
  private startTimeMs = 0;
  public isRecording = false;

  private onProgress?: (elapsedSec: number, ratio: number) => void;
  private onAutoFinish?: (result: RawRecordingResult) => void;

  constructor(
    private sourceCanvas: HTMLCanvasElement,
    private audioDestination: MediaStreamAudioDestinationNode,
    private getSubtitleNow: () => { speaker: string | null; text: string | null },
    private getRecordedCues: () => SubtitleCue[],
  ) {
    this.compCanvas = document.createElement('canvas');
    this.compCanvas.width = this.width;
    this.compCanvas.height = this.height;
    const ctx = this.compCanvas.getContext('2d');
    if (!ctx) throw new Error('2D compositing context unavailable');
    this.compCtx = ctx;
  }

  public setCallbacks(
    onProgress: (elapsedSec: number, ratio: number) => void,
    onAutoFinish: (result: RawRecordingResult) => void,
  ): void {
    this.onProgress = onProgress;
    this.onAutoFinish = onAutoFinish;
  }

  private drawCropFrame(): void {
    const sw = this.sourceCanvas.width;
    const sh = this.sourceCanvas.height;
    const targetAspect = 9 / 16;
    const srcAspect = sw / Math.max(1, sh);

    let sx = 0;
    let sy = 0;
    let sWidth = sw;
    let sHeight = sh;

    if (srcAspect > targetAspect) {
      // Desktop widescreen: crop exact central 9:16 smartphone region!
      sWidth = Math.round(sh * targetAspect);
      sx = Math.round((sw - sWidth) / 2);
    } else {
      sHeight = Math.round(sw / targetAspect);
      sy = Math.round((sh - sHeight) / 2);
    }

    this.compCtx.drawImage(
      this.sourceCanvas,
      sx,
      sy,
      sWidth,
      sHeight,
      0,
      0,
      this.width,
      this.height,
    );

    // Subtle authentic watermark in bottom-right corner of raw capture
    this.compCtx.save();
    this.compCtx.font = '600 18px -apple-system, BlinkMacSystemFont, sans-serif';
    this.compCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    this.compCtx.textAlign = 'right';
    this.compCtx.fillText('ostern-live.de', this.width - 24, this.height - 26);
    this.compCtx.restore();
  }

  public start(): void {
    if (this.isRecording) return;
    this.drawCropFrame();
    const thumbnailDataUrl = this.compCanvas.toDataURL('image/jpeg', 0.72);

    const videoStream = this.compCanvas.captureStream(30);
    const combinedTracks = [
      ...videoStream.getVideoTracks(),
      ...this.audioDestination.stream.getAudioTracks(),
    ];
    const mixedStream = new MediaStream(combinedTracks);

    const mimeType = pickSupportedVideoMime();
    this.chunks = [];
    this.mediaRecorder = new MediaRecorder(mixedStream, {
      mimeType,
      videoBitsPerSecond: 3_500_000,
    });

    this.mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    const capturedThumb = thumbnailDataUrl;
    this.mediaRecorder.onstop = () => {
      const dur = Math.max(0.8, (performance.now() - this.startTimeMs) / 1000);
      const finalMime = this.mediaRecorder?.mimeType || mimeType;
      const blob = new Blob(this.chunks, { type: finalMime });
      this.onAutoFinish?.({
        blob,
        mimeType: finalMime,
        durationSec: Math.min(this.maxDurationSec, Number(dur.toFixed(1))),
        subtitleCues: [...this.getRecordedCues()],
        thumbnailDataUrl: capturedThumb,
      });
    };

    this.isRecording = true;
    this.startTimeMs = performance.now();
    this.mediaRecorder.start(200);

    const pump = () => {
      if (!this.isRecording) return;
      this.drawCropFrame();
      const elapsed = (performance.now() - this.startTimeMs) / 1000;
      this.onProgress?.(elapsed, Math.min(1, elapsed / this.maxDurationSec));
      if (elapsed >= this.maxDurationSec) {
        this.stop();
        return;
      }
      this.rafId = requestAnimationFrame(pump);
    };
    this.rafId = requestAnimationFrame(pump);
  }

  public stop(): void {
    if (!this.isRecording) return;
    this.isRecording = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }
}
