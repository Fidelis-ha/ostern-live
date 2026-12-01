import { StoryOverlayElement, SavedStoryRecord } from '../types';
import { RawRecordingResult, pickSupportedVideoMime } from '../recorder/storyRecorder';
import { saveUserStory, exportStoryForWhatsApp } from '../storage/storyStore';

export class StoryEditorController {
  private currentRaw: RawRecordingResult | null = null;
  private rawUrl: string | null = null;
  private overlays: StoryOverlayElement[] = [];
  private keepOriginalAudio = true;
  private burnInSubtitles = true;
  private selectedFont: 'modern' | 'serif' | 'typewriter' = 'modern';

  private modalEl: HTMLElement;
  private videoEl: HTMLVideoElement;
  private stageEl: HTMLElement;
  private textDrawerEl: HTMLElement;
  private stickerDrawerEl: HTMLElement;
  private textInputEl: HTMLInputElement;
  private trimStartEl: HTMLInputElement;
  private trimEndEl: HTMLInputElement;
  private trimLabelEl: HTMLElement;
  private statusEl: HTMLElement;

  private onPostedCallback?: () => void;

  constructor(onPosted: () => void) {
    this.onPostedCallback = onPosted;
    this.modalEl = document.getElementById('story-editor')!;
    this.videoEl = document.getElementById('editor-preview-video') as HTMLVideoElement;
    this.stageEl = document.getElementById('editor-overlay-stage')!;
    this.textDrawerEl = document.getElementById('editor-text-drawer')!;
    this.stickerDrawerEl = document.getElementById('editor-sticker-drawer')!;
    this.textInputEl = document.getElementById('editor-text-input') as HTMLInputElement;
    this.trimStartEl = document.getElementById('trim-start') as HTMLInputElement;
    this.trimEndEl = document.getElementById('trim-end') as HTMLInputElement;
    this.trimLabelEl = document.getElementById('trim-label')!;
    this.statusEl = document.getElementById('editor-render-status')!;

    this.bindUi();
  }

  public open(raw: RawRecordingResult): void {
    this.cleanupUrl();
    this.currentRaw = raw;
    this.overlays = [
      {
        id: `stk-${Date.now()}`,
        kind: 'sticker',
        text: '📍 Jerusalem · Hof am Brunnen',
        fontStyle: 'sticker',
        nx: 0.5,
        ny: 0.16,
        scale: 1.0,
      },
    ];
    this.keepOriginalAudio = true;
    this.burnInSubtitles = true;
    this.trimStartEl.value = '0';
    this.trimEndEl.value = '100';
    this.updateTrimLabel();

    document.getElementById('btn-editor-audio')?.classList.add('active');
    document.getElementById('btn-editor-subs')?.classList.add('active');
    this.textDrawerEl.classList.add('hidden');
    this.stickerDrawerEl.classList.add('hidden');
    this.statusEl.classList.add('hidden');

    this.rawUrl = URL.createObjectURL(raw.blob);
    this.videoEl.src = this.rawUrl;
    this.videoEl.muted = false;
    void this.videoEl.play().catch(() => {
      this.videoEl.muted = true;
      void this.videoEl.play();
    });

    this.renderStageOverlays();
    this.modalEl.classList.remove('hidden');
  }

  public close(): void {
    this.videoEl.pause();
    this.cleanupUrl();
    this.currentRaw = null;
    this.modalEl.classList.add('hidden');
  }

  private cleanupUrl(): void {
    if (this.rawUrl) {
      URL.revokeObjectURL(this.rawUrl);
      this.rawUrl = null;
    }
  }

  private updateTrimLabel(): void {
    if (!this.currentRaw) return;
    let sPct = Number(this.trimStartEl.value);
    let ePct = Number(this.trimEndEl.value);
    if (ePct <= sPct + 10) {
      ePct = Math.min(100, sPct + 10);
      this.trimEndEl.value = String(ePct);
    }
    const dur = this.currentRaw.durationSec;
    const t0 = ((sPct / 100) * dur).toFixed(1);
    const t1 = ((ePct / 100) * dur).toFixed(1);
    this.trimLabelEl.textContent = `${t0}s – ${t1}s`;
  }

  private bindUi(): void {
    document.getElementById('btn-editor-discard')?.addEventListener('click', () => this.close());

    document.getElementById('btn-editor-text')?.addEventListener('click', () => {
      this.stickerDrawerEl.classList.add('hidden');
      this.textDrawerEl.classList.toggle('hidden');
      if (!this.textDrawerEl.classList.contains('hidden')) {
        this.textInputEl.focus();
      }
    });

    document.getElementById('btn-editor-stickers')?.addEventListener('click', () => {
      this.textDrawerEl.classList.add('hidden');
      this.stickerDrawerEl.classList.toggle('hidden');
    });

    const audioBtn = document.getElementById('btn-editor-audio')!;
    audioBtn.addEventListener('click', () => {
      this.keepOriginalAudio = !this.keepOriginalAudio;
      this.videoEl.muted = !this.keepOriginalAudio;
      audioBtn.classList.toggle('active', this.keepOriginalAudio);
      audioBtn.textContent = this.keepOriginalAudio ? 'TON' : 'STUMM';
    });

    const subsBtn = document.getElementById('btn-editor-subs')!;
    subsBtn.addEventListener('click', () => {
      this.burnInSubtitles = !this.burnInSubtitles;
      subsBtn.classList.toggle('active', this.burnInSubtitles);
    });

    document.querySelectorAll<HTMLButtonElement>('.font-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.font-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        this.selectedFont = (chip.dataset.font as 'modern' | 'serif' | 'typewriter') || 'modern';
      });
    });

    document.getElementById('btn-add-text-confirm')?.addEventListener('click', () => {
      const txt = this.textInputEl.value.trim();
      if (!txt) return;
      this.overlays.push({
        id: `txt-${Date.now()}`,
        kind: 'text',
        text: txt,
        fontStyle: this.selectedFont,
        nx: 0.5,
        ny: 0.52,
        scale: 1.0,
      });
      this.textInputEl.value = '';
      this.textDrawerEl.classList.add('hidden');
      this.renderStageOverlays();
    });

    document.querySelectorAll<HTMLButtonElement>('.sticker-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const stk = btn.dataset.sticker;
        if (!stk) return;
        this.overlays.push({
          id: `stk-${Date.now()}`,
          kind: 'sticker',
          text: stk,
          fontStyle: 'sticker',
          nx: 0.5,
          ny: 0.28 + (this.overlays.length % 3) * 0.11,
          scale: 1.0,
        });
        this.stickerDrawerEl.classList.add('hidden');
        this.renderStageOverlays();
      });
    });

    this.trimStartEl.addEventListener('input', () => this.updateTrimLabel());
    this.trimEndEl.addEventListener('input', () => this.updateTrimLabel());

    document.getElementById('btn-save-story')?.addEventListener('click', async () => {
      const saved = await this.finalizeStory();
      if (saved) {
        this.close();
        this.onPostedCallback?.();
      }
    });

    document.getElementById('btn-export-whatsapp')?.addEventListener('click', async () => {
      const saved = await this.finalizeStory();
      if (saved) {
        await exportStoryForWhatsApp(saved);
        this.close();
        this.onPostedCallback?.();
      }
    });
  }

  private renderStageOverlays(): void {
    this.stageEl.innerHTML = '';
    for (const ov of this.overlays) {
      const el = document.createElement('div');
      el.className = `draggable-overlay-item ${
        ov.kind === 'sticker' ? 'sticker-pill' : `font-${ov.fontStyle}`
      }`;
      el.textContent = ov.text;
      el.style.left = `${ov.nx * 100}%`;
      el.style.top = `${ov.ny * 100}%`;
      el.style.transform = `translate(-50%, -50%) scale(${ov.scale})`;

      // Drag to reposition inside 9:16 stage; double-tap to remove
      let dragging = false;
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        dragging = true;
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const rect = this.stageEl.getBoundingClientRect();
        ov.nx = Math.min(0.9, Math.max(0.1, (e.clientX - rect.left) / rect.width));
        ov.ny = Math.min(0.86, Math.max(0.1, (e.clientY - rect.top) / rect.height));
        el.style.left = `${ov.nx * 100}%`;
        el.style.top = `${ov.ny * 100}%`;
      });
      el.addEventListener('pointerup', () => {
        dragging = false;
      });
      el.addEventListener('dblclick', () => {
        this.overlays = this.overlays.filter((x) => x.id !== ov.id);
        this.renderStageOverlays();
      });

      this.stageEl.appendChild(el);
    }
  }

  /**
   * Burns stickers, user text, and optional live subtitles directly into a 720x1280 video
   * (fast real-time pass if overlays/trim changed, or instant save if unmodified!).
   */
  private async finalizeStory(): Promise<SavedStoryRecord | null> {
    if (!this.currentRaw) return null;
    this.statusEl.classList.remove('hidden');

    const raw = this.currentRaw;
    const sPct = Number(this.trimStartEl.value) / 100;
    const ePct = Number(this.trimEndEl.value) / 100;
    const startSec = sPct * raw.durationSec;
    const endSec = Math.max(startSec + 0.6, ePct * raw.durationSec);

    let finalBlob = raw.blob;
    let finalMime = raw.mimeType;

    // Burn overlays & subtitles onto 720x1280 canvas
    try {
      const burned = await this.burnOverlaysIntoVideo(raw, startSec, endSec);
      finalBlob = burned.blob;
      finalMime = burned.mimeType;
    } catch (err) {
      console.warn('Overlay burn fallback to raw video:', err);
    }

    const record: SavedStoryRecord = {
      id: `story-${Date.now()}`,
      title: `Deine Story · ${new Date().toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
      })} Uhr`,
      createdAt: Date.now(),
      durationSec: Number((endSec - startSec).toFixed(1)),
      mimeType: finalMime,
      blob: finalBlob,
      thumbnailDataUrl: raw.thumbnailDataUrl,
    };

    await saveUserStory(record);
    this.statusEl.classList.add('hidden');
    return record;
  }

  private burnOverlaysIntoVideo(
    raw: RawRecordingResult,
    startSec: number,
    endSec: number,
  ): Promise<{ blob: Blob; mimeType: string }> {
    return new Promise((resolve, reject) => {
      const w = 720;
      const h = 1280;
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('No 2d ctx'));
        return;
      }

      const tempVid = document.createElement('video');
      tempVid.playsInline = true;
      tempVid.muted = !this.keepOriginalAudio;
      const srcUrl = URL.createObjectURL(raw.blob);
      tempVid.src = srcUrl;

      tempVid.onloadedmetadata = async () => {
        tempVid.currentTime = startSec;
        const stream = canvas.captureStream(30);

        // Capture audio track from tempVid if keepOriginalAudio
        let audioCtx: AudioContext | null = null;
        if (this.keepOriginalAudio) {
          try {
            audioCtx = new AudioContext();
            const srcNode = audioCtx.createMediaElementSource(tempVid);
            const destNode = audioCtx.createMediaStreamDestination();
            srcNode.connect(destNode);
            destNode.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
          } catch {
            // ignore if media element capture restricted
          }
        }

        const mimeType = pickSupportedVideoMime();
        const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000 });
        const chunks: BlobPart[] = [];
        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data);
        };
        rec.onstop = () => {
          URL.revokeObjectURL(srcUrl);
          if (audioCtx) void audioCtx.close();
          resolve({ blob: new Blob(chunks, { type: rec.mimeType || mimeType }), mimeType: rec.mimeType || mimeType });
        };

        const renderFrame = () => {
          if (tempVid.paused || tempVid.ended || tempVid.currentTime >= endSec) {
            if (rec.state !== 'inactive') rec.stop();
            tempVid.pause();
            return;
          }

          ctx.drawImage(tempVid, 0, 0, w, h);

          // Draw burned-in subtitles if enabled
          if (this.burnInSubtitles) {
            const t = tempVid.currentTime;
            const cue = raw.subtitleCues.find((c) => t >= c.startSec && t <= c.endSec);
            if (cue) {
              this.drawWrappedPill(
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

          // Draw user stickers & text overlays
          for (const ov of this.overlays) {
            const bg =
              ov.fontStyle === 'sticker'
                ? 'rgba(255,255,255,0.92)'
                : ov.fontStyle === 'serif'
                  ? 'rgba(250,246,238,0.92)'
                  : ov.fontStyle === 'typewriter'
                    ? 'rgba(229,184,121,0.94)'
                    : 'rgba(18,17,15,0.84)';
            const fg =
              ov.fontStyle === 'modern' ? '#ffffff' : '#161412';
            const fontSpec =
              ov.fontStyle === 'serif'
                ? 'italic 600 28px Georgia, serif'
                : ov.fontStyle === 'typewriter'
                  ? '700 24px monospace'
                  : '700 25px sans-serif';
            this.drawWrappedPill(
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
        reject(new Error('Video load error'));
      };
    });
  }

  private drawWrappedPill(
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
}
