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
import { Camera, Trash2, X } from 'lucide-react';
import type { SavedStoryRecord } from '../../types';
import { deleteUserStory, exportStoryForWhatsApp } from '../../media/storyStore';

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
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const wasHoldingRef = useRef(false);

  const currentStory = stories[currentIndex];

  useEffect(() => {
    if (!currentStory) {
      onClose();
      return;
    }

    let cancelled = false;
    let blobUrl: string | null = null;
    setProgressPct(0);

    const resolveSrc = async () => {
      if (currentStory.blob) {
        blobUrl = URL.createObjectURL(currentStory.blob);
        if (!cancelled) setVideoSrc(blobUrl);
        return;
      }

      if (currentStory.preinstalledUrl) {
        try {
          const head = await fetch(currentStory.preinstalledUrl, { method: 'HEAD' });
          if (!head.ok) {
            if (!cancelled) {
              onClose();
              onFallbackLiveDemo();
            }
            return;
          }
          if (!cancelled) setVideoSrc(currentStory.preinstalledUrl);
        } catch {
          if (!cancelled) {
            onClose();
            onFallbackLiveDemo();
          }
        }
      }
    };

    void resolveSrc();

    return () => {
      cancelled = true;
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [currentStory, onClose, onFallbackLiveDemo]);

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
    await deleteUserStory(currentStory.id);
    await onRefreshStories();
    setCurrentIndex((i) => Math.max(0, Math.min(stories.length - 2, i)));
  };

  const handleTapDown = () => {
    wasHoldingRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      wasHoldingRef.current = true;
      videoRef.current?.pause();
    }, 210);
  };

  const handleTapUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimerRef.current !== null) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (wasHoldingRef.current) {
      void videoRef.current?.play();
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
      className="pointer-events-auto absolute inset-0 z-50 flex flex-col justify-between bg-stone-950"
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
        onPointerDown={handleTapDown}
        onPointerUp={handleTapUp}
      >
        {videoSrc ? (
          <video
            ref={videoRef}
            src={videoSrc}
            playsInline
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
      <footer className="relative z-20 bg-gradient-to-t from-black/80 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+18px)] pt-3">
        <button
          type="button"
          onClick={() => void exportStoryForWhatsApp(currentStory)}
          className="w-full rounded-xl bg-[#25d366] py-3 text-sm font-bold text-emerald-950 cursor-pointer"
        >
          Für WhatsApp-Status speichern / teilen
        </button>
      </footer>
    </div>
  );
};
