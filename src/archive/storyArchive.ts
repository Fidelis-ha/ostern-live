import { SavedStoryRecord } from '../types';
import {
  listAllStories,
  deleteUserStory,
  exportStoryForWhatsApp,
} from '../storage/storyStore';

export class StoryArchivePlayer {
  private modalEl: HTMLElement;
  private videoEl: HTMLVideoElement;
  private barsEl: HTMLElement;
  private titleEl: HTMLElement;
  private metaEl: HTMLElement;
  private deleteBtn: HTMLElement;
  private tapAreaEl: HTMLElement;

  private stories: SavedStoryRecord[] = [];
  private currentIndex = 0;
  private activeBlobUrl: string | null = null;
  private rafId: number | null = null;
  private holdTimer: number | null = null;
  private wasHolding = false;

  private onPlayLiveDemoFallback?: () => void;
  private onArchiveChanged?: () => void;

  constructor(onPlayLiveDemoFallback: () => void, onArchiveChanged: () => void) {
    this.onPlayLiveDemoFallback = onPlayLiveDemoFallback;
    this.onArchiveChanged = onArchiveChanged;

    this.modalEl = document.getElementById('story-archive-player')!;
    this.videoEl = document.getElementById('archive-video') as HTMLVideoElement;
    this.barsEl = document.getElementById('archive-progress-bars')!;
    this.titleEl = document.getElementById('archive-story-title')!;
    this.metaEl = document.getElementById('archive-story-meta')!;
    this.deleteBtn = document.getElementById('btn-archive-delete')!;
    this.tapAreaEl = document.getElementById('archive-tap-area')!;

    this.bindUi();
  }

  public async open(startAtIndex = 0): Promise<void> {
    this.stories = await listAllStories();
    if (this.stories.length === 0) return;
    this.currentIndex = Math.min(this.stories.length - 1, Math.max(0, startAtIndex));
    this.modalEl.classList.remove('hidden');
    await this.loadCurrentStory();
  }

  public close(): void {
    this.stopProgressLoop();
    this.videoEl.pause();
    this.cleanupBlobUrl();
    this.modalEl.classList.add('hidden');
  }

  private cleanupBlobUrl(): void {
    if (this.activeBlobUrl) {
      URL.revokeObjectURL(this.activeBlobUrl);
      this.activeBlobUrl = null;
    }
  }

  private renderBars(): void {
    this.barsEl.innerHTML = '';
    this.stories.forEach((_, idx) => {
      const seg = document.createElement('div');
      seg.className = 'archive-seg';
      const fill = document.createElement('div');
      fill.className = 'archive-seg-fill';
      fill.style.width = idx < this.currentIndex ? '100%' : '0%';
      seg.appendChild(fill);
      this.barsEl.appendChild(seg);
    });
  }

  private async loadCurrentStory(): Promise<void> {
    this.stopProgressLoop();
    this.cleanupBlobUrl();
    this.renderBars();

    const st = this.stories[this.currentIndex];
    if (!st) {
      this.close();
      return;
    }

    this.titleEl.textContent = st.title;
    this.metaEl.textContent = st.isDemoStory
      ? 'Vorinstallierte Beispiel-Story · 9:16'
      : `Privat lokal gespeichert · ${st.durationSec}s`;
    this.deleteBtn.classList.toggle('hidden', Boolean(st.isDemoStory));

    if (st.blob) {
      this.activeBlobUrl = URL.createObjectURL(st.blob);
      this.videoEl.src = this.activeBlobUrl;
    } else if (st.preinstalledUrl) {
      // Check if pre-rendered MP4 exists; if not, launch live in-engine 3D choreography!
      try {
        const head = await fetch(st.preinstalledUrl, { method: 'HEAD' });
        if (!head.ok) {
          this.close();
          this.onPlayLiveDemoFallback?.();
          return;
        }
        this.videoEl.src = st.preinstalledUrl;
      } catch {
        this.close();
        this.onPlayLiveDemoFallback?.();
        return;
      }
    }

    this.videoEl.currentTime = 0;
    this.videoEl.muted = false;
    try {
      await this.videoEl.play();
    } catch {
      this.videoEl.muted = true;
      await this.videoEl.play().catch(() => {});
    }
    this.startProgressLoop();
  }

  private startProgressLoop(): void {
    const tick = () => {
      const fills = this.barsEl.querySelectorAll<HTMLElement>('.archive-seg-fill');
      const curFill = fills[this.currentIndex];
      if (curFill && this.videoEl.duration > 0) {
        const pct = Math.min(100, (this.videoEl.currentTime / this.videoEl.duration) * 100);
        curFill.style.width = `${pct.toFixed(1)}%`;
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopProgressLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private bindUi(): void {
    document.getElementById('btn-archive-close')?.addEventListener('click', () => this.close());

    this.deleteBtn.addEventListener('click', async () => {
      const st = this.stories[this.currentIndex];
      if (!st || st.isDemoStory) return;
      await deleteUserStory(st.id);
      this.onArchiveChanged?.();
      this.stories = await listAllStories();
      if (this.stories.length === 0) {
        this.close();
        return;
      }
      this.currentIndex = Math.min(this.stories.length - 1, this.currentIndex);
      await this.loadCurrentStory();
    });

    document.getElementById('btn-archive-share')?.addEventListener('click', async () => {
      const st = this.stories[this.currentIndex];
      if (!st) return;
      await exportStoryForWhatsApp(st);
    });

    this.videoEl.addEventListener('ended', () => {
      if (this.currentIndex < this.stories.length - 1) {
        this.currentIndex += 1;
        void this.loadCurrentStory();
      } else {
        this.close();
      }
    });

    // Instagram Story navigation: Hold to pause, Tap left = prev, Tap right = next
    this.tapAreaEl.addEventListener('pointerdown', (e) => {
      this.wasHolding = false;
      this.holdTimer = window.setTimeout(() => {
        this.wasHolding = true;
        this.videoEl.pause();
      }, 210);
      this.tapAreaEl.setPointerCapture(e.pointerId);
    });

    this.tapAreaEl.addEventListener('pointerup', (e) => {
      if (this.holdTimer !== null) {
        clearTimeout(this.holdTimer);
        this.holdTimer = null;
      }
      if (this.wasHolding) {
        void this.videoEl.play();
        return;
      }
      const rect = this.tapAreaEl.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.35) {
        if (this.currentIndex > 0) {
          this.currentIndex -= 1;
          void this.loadCurrentStory();
        } else {
          this.videoEl.currentTime = 0;
        }
      } else {
        if (this.currentIndex < this.stories.length - 1) {
          this.currentIndex += 1;
          void this.loadCurrentStory();
        } else {
          this.close();
        }
      }
    });
  }
}
