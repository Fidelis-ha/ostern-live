/**
 * React 19 Story Archive Player ("Deine Storys")
 *
 * Full migration of legacy StoryArchivePlayer:
 * - Segmented Instagram-style progress bars
 * - Hold-to-pause, tap left/right navigation
 * - Delete user stories (preinstalled demo protected)
 * - WhatsApp-Status export + live 3D demo fallback if pre-rendered MP4 is absent
 */

import React, { useEffect, useRef, useState } from 'react';
import { Camera, Film, Play, Trash2, X } from 'lucide-react';
import type { SavedStoryRecord } from '../../types';
import { deleteUserStory, exportStoryForWhatsApp } from '../../media/storyStore';
import { useModalA11y } from '../hooks/useModalA11y';

interface StoryArchiveModalProps {
  stories: SavedStoryRecord[];
  onClose: () => void;
  onRefreshStories: () => Promise<void>;
  onFallbackLiveDemo: () => void;
}

export const StoryArchiveModal: React.FC<StoryArchiveModalProps> = ({
  stories,
  onClose,
  onRefreshStories,
  onFallbackLiveDemo,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoUnavailable, setVideoUnavailable] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const wasHoldingRef = useRef(false);
  const dialogRef = useModalA11y({ onClose });

  useEffect(() => {
    return () => {
      if (holdTimerRef.current !== null) {
        clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
    };
  }, []);

  const currentStory = stories[currentIndex];

  useEffect(() => {
    if (!currentStory) {
      onClose();
      return;
    }

    let cancelled = false;
    let blobUrl: string | null = null;
    setProgressPct(0);
    setVideoSrc(null);
    setVideoUnavailable(false);
    setActionError(null);

    const resolveSrc = async () => {
      if (currentStory.blob) {
        blobUrl = URL.createObjectURL(currentStory.blob);
        if (!cancelled) setVideoSrc(blobUrl);
        return;
      }

      if (currentStory.preinstalledUrl) {
        try {
          const head = await fetch(currentStory.preinstalledUrl, { method: 'HEAD' });
          const contentType = (head.headers.get('content-type') ?? '').toLowerCase();
          const isRealVideo =
            head.ok &&
            (contentType.startsWith('video/') || contentType === 'application/octet-stream');
          if (!isRealVideo) {
            if (!cancelled) setVideoUnavailable(true);
            return;
          }
          if (!cancelled) setVideoSrc(currentStory.preinstalledUrl);
        } catch {
          if (!cancelled) setVideoUnavailable(true);
        }
      } else {
        if (!cancelled) setVideoUnavailable(true);
      }
    };

    void resolveSrc();

    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [currentStory, onClose]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoSrc) return;
    v.currentTime = 0;
    v.muted = false;
    void v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => {});
    });

    const interval = window.setInterval(() => {
      if (v.duration > 0) {
        setProgressPct(Math.min(100, (v.currentTime / v.duration) * 100));
      }
    }, 100);

    return () => window.clearInterval(interval);
  }, [videoSrc]);

  if (!currentStory) return null;

  const handleDelete = async () => {
    if (currentStory.isDemoStory) return;
    setActionError(null);
    try {
      await deleteUserStory(currentStory.id);
      await onRefreshStories();
      setCurrentIndex((i) => Math.max(0, Math.min(stories.length - 2, i)));
    } catch (err) {
      console.warn('[StoryArchive] Failed to delete story:', err);
      setActionError('Die Story konnte nicht gelöscht werden. Bitte versuche es erneut.');
    }
  };

  const handleShareWhatsApp = async () => {
    setActionError(null);
    try {
      await exportStoryForWhatsApp(currentStory);
    } catch (err) {
      console.warn('[StoryArchive] WhatsApp export failed:', err);
      setActionError('Der Export für WhatsApp-Status ist leider fehlgeschlagen.');
    }
  };

  const handleTapDown = () => {
    wasHoldingRef.current = false;
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
    }
    holdTimerRef.current = window.setTimeout(() => {
      holdTimerRef.current = null;
      wasHoldingRef.current = true;
      videoRef.current?.pause();
    }, 210);
  };

  const handleHoldCancel = () => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasHoldingRef.current) {
      wasHoldingRef.current = false;
      void videoRef.current?.play().catch(() => {});
    }
  };

  const handleTapUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasHoldingRef.current) {
      wasHoldingRef.current = false;
      void videoRef.current?.play().catch(() => {});
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    if (relX < 0.35) {
      if (currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      } else if (videoRef.current) {
        videoRef.current.currentTime = 0;
      }
    } else if (currentIndex < stories.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      onClose();
    }
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 z-50 flex flex-col justify-between bg-stone-950 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Deine Storys"
      data-testid="story-archive"
    >
      {/* Segmented progress bars */}
      <div className="absolute left-2.5 right-2.5 top-[calc(env(safe-area-inset-top,0px)+20px)] z-20 flex gap-1">
        {stories.map((st, idx) => (
          <div key={st.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className="h-full bg-white"
              style={{
                width:
                  idx < currentIndex
                    ? '100%'
                    : idx === currentIndex
                      ? `${progressPct.toFixed(1)}%`
                      : '0%',
              }}
            />
          </div>
        ))}
      </div>

      {/* Top author & close/delete controls */}
      <header className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-3.5 pb-3 pt-[calc(env(safe-area-inset-top,0px)+32px)]">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white">
            <Camera className="h-4 w-4" />
          </span>
          <div>
            <div className="text-xs font-bold text-white">{currentStory.title}</div>
            <div className="text-[11px] text-stone-300">
              {currentStory.isDemoStory
                ? 'Vorinstallierte Beispiel-Story · 9:16'
                : `Privat lokal gespeichert · ${currentStory.durationSec}s`}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!currentStory.isDemoStory ? (
            <button
              type="button"
              onClick={() => void handleDelete()}
              aria-label="Story löschen"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-stone-950/70 text-white cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            aria-label="Archiv schließen"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-stone-950/70 text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Tap navigation video stage */}
      <div
        className="absolute inset-0 z-10"
        onPointerDown={!videoUnavailable ? handleTapDown : undefined}
        onPointerUp={!videoUnavailable ? handleTapUp : undefined}
        onPointerCancel={!videoUnavailable ? handleHoldCancel : undefined}
        onPointerLeave={!videoUnavailable ? handleHoldCancel : undefined}
      >
        {videoUnavailable ? (
          <div
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-stone-900 via-stone-950 to-black px-7 text-center"
            data-testid="archive-video-fallback"
          >
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/35 bg-amber-200/12 text-amber-200">
              <Film className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-bold tracking-tight text-stone-100">
              {currentStory.isDemoStory ? 'Live-3D Beispiel-Story' : 'Video nicht verfügbar'}
            </h2>
            <p className="mt-2 max-w-[280px] text-xs leading-relaxed text-stone-300">
              {currentStory.isDemoStory
                ? 'Der vorab gerenderte Demo-Clip ist offline nicht eingebettet. Du kannst die 22-Sekunden-Szene direkt live in 3D ansehen.'
                : 'Diese gespeicherte Videodatei konnte im Browser nicht geladen werden.'}
            </p>
            {currentStory.isDemoStory ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onFallbackLiveDemo();
                }}
                data-testid="archive-fallback-live-demo-btn"
                className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-stone-100 px-5 py-3 text-xs font-semibold text-stone-950 shadow-lg transition-colors hover:bg-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Live-Demo in 3D abspielen (22 Sek.)</span>
              </button>
            ) : null}
          </div>
        ) : videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            playsInline
            onError={() => {
              setVideoSrc(null);
              setVideoUnavailable(true);
            }}
            onEnded={() => {
              if (currentIndex < stories.length - 1) {
                setCurrentIndex((i) => i + 1);
              } else {
                onClose();
              }
            }}
            className="h-full w-full object-cover"
          />
        ) : null}
      </div>

      {/* Share footer */}
      <footer className="relative z-20 space-y-2 bg-gradient-to-t from-black/80 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+18px)] pt-3">
        {actionError ? (
          <p role="alert" className="text-center text-xs font-medium text-amber-200">
            {actionError}
          </p>
        ) : null}
        {videoSrc && !videoUnavailable ? (
          <button
            type="button"
            onClick={() => void handleShareWhatsApp()}
            className="w-full rounded-xl bg-[#25d366] py-3 text-sm font-bold text-emerald-950 cursor-pointer"
          >
            Für WhatsApp-Status speichern / teilen
          </button>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl border border-white/20 bg-stone-900/90 py-3 text-sm font-semibold text-stone-100 transition-colors hover:bg-stone-800 cursor-pointer"
          >
            Zurück in den Hof · Eigene Story filmen
          </button>
        )}
      </footer>
    </div>
  );
};
