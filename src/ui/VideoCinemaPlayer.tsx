/**
 * Interactive Full-HD 1920x1080 Cinema Video Player for ostern-live.de.
 * Renders the live 64s documentary motion-design video at 30 FPS synced with
 * real courtyard ambience and German voice recordings, with unobstructed poster
 * view, docked bottom transport deck, chapter strip, subtitle toggle, and
 * 1-click Full-HD MP4 download.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  PITCH_CHAPTERS,
  VIDEO_DURATION_SEC,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  clampTime,
  formatTimecode,
  getChapterAtTime,
} from '../video/timeline';
import { preloadVideoAssets, type LoadedVideoAssets } from '../video/videoAssets';
import { PitchVideoAudio } from '../video/videoAudio';
import { downloadOrExportPitchVideo } from '../video/videoExporter';
import { renderPitchVideoFrame } from '../video/videoRenderer';

const TARGET_FRAME_INTERVAL_MS = 1000 / 30;

export const VideoCinemaPlayer: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<PitchVideoAudio | null>(null);
  const assetsRef = useRef<LoadedVideoAssets>({});

  const rafRef = useRef<number | null>(null);
  const playStartPerfRef = useRef<number>(0);
  const playStartOffsetRef = useRef<number>(0);
  const lastDrawPerfRef = useRef<number>(0);
  const lastUiSyncPerfRef = useRef<number>(0);
  const currentTimeRef = useRef<number>(0);
  const isPlayingRef = useRef<boolean>(false);
  const exportTimerRef = useRef<number | null>(null);

  const [assetsReady, setAssetsReady] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [muted, setMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [exportStatus, setExportStatus] = useState<string | null>(null);

  const showSubtitlesRef = useRef(showSubtitles);
  showSubtitlesRef.current = showSubtitles;

  const hasStartedRef = useRef(hasStarted);
  hasStartedRef.current = hasStarted;

  const drawAt = useCallback((t: number, posterMode?: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const isPoster = posterMode ?? (!hasStartedRef.current && t <= 0.01 && !isPlayingRef.current);
    renderPitchVideoFrame(ctx, t, assetsRef.current, {
      showSubtitles: showSubtitlesRef.current,
      isPoster,
    });
  }, []);

  useEffect(() => {
    let alive = true;
    audioRef.current = new PitchVideoAudio();

    const init = async () => {
      if (document.fonts && typeof document.fonts.ready !== 'undefined') {
        await document.fonts.ready.catch(() => {});
      }
      const loaded = await preloadVideoAssets();
      if (!alive) return;
      assetsRef.current = loaded;
      setAssetsReady(true);
      drawAt(0, true);
    };

    void init();

    return () => {
      alive = false;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      if (exportTimerRef.current !== null) {
        clearTimeout(exportTimerRef.current);
        exportTimerRef.current = null;
      }
      audioRef.current?.dispose();
      audioRef.current = null;
    };
  }, [drawAt]);

  useEffect(() => {
    if (assetsReady && !isPlaying) {
      drawAt(currentTimeRef.current);
    }
  }, [showSubtitles, assetsReady, isPlaying, drawAt]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    isPlayingRef.current = false;
    setIsPlaying(false);
    audioRef.current?.stop();
  }, []);

  const startFrom = useCallback(
    async (offsetSec: number) => {
      const startSec = offsetSec >= VIDEO_DURATION_SEC - 0.1 ? 0 : clampTime(offsetSec);
      hasStartedRef.current = true;
      setHasStarted(true);
      currentTimeRef.current = startSec;
      setCurrentTime(startSec);

      playStartOffsetRef.current = startSec;
      playStartPerfRef.current = performance.now();
      lastDrawPerfRef.current = 0;
      lastUiSyncPerfRef.current = 0;
      isPlayingRef.current = true;
      setIsPlaying(true);

      drawAt(startSec, false);
      await audioRef.current?.playFrom(startSec);

      if (!isPlayingRef.current) return;

      const tick = (now: number) => {
        if (!isPlayingRef.current) return;
        const elapsed = (now - playStartPerfRef.current) / 1000;
        const t = Math.min(VIDEO_DURATION_SEC, playStartOffsetRef.current + elapsed);
        currentTimeRef.current = t;

        if (now - lastDrawPerfRef.current >= TARGET_FRAME_INTERVAL_MS || t >= VIDEO_DURATION_SEC) {
          lastDrawPerfRef.current = now;
          drawAt(t, false);
          audioRef.current?.updateMixAtTime(t);
        }

        if (now - lastUiSyncPerfRef.current >= 120 || t >= VIDEO_DURATION_SEC) {
          lastUiSyncPerfRef.current = now;
          setCurrentTime(t);
        }

        if (t >= VIDEO_DURATION_SEC) {
          stopLoop();
          setCurrentTime(VIDEO_DURATION_SEC);
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(tick);
    },
    [drawAt, stopLoop],
  );

  const togglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stopLoop();
      drawAt(currentTimeRef.current, false);
    } else {
      void startFrom(currentTimeRef.current);
    }
  }, [drawAt, startFrom, stopLoop]);

  const seekTo = useCallback(
    (targetSec: number) => {
      const clamped = clampTime(targetSec);
      hasStartedRef.current = true;
      setHasStarted(true);
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      if (isPlayingRef.current) {
        void startFrom(clamped);
      } else {
        drawAt(clamped, false);
      }
    },
    [drawAt, startFrom],
  );

  const handleRestart = useCallback(() => {
    void startFrom(0);
  }, [startFrom]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      audioRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
    } else if (el.requestFullscreen) {
      void el.requestFullscreen().catch(() => {});
    }
  }, []);

  const handleDownload = useCallback(async () => {
    if (exportStatus) return;
    if (exportTimerRef.current !== null) {
      clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    setExportStatus('Bereite MP4 vor …');
    try {
      await downloadOrExportPitchVideo({
        assets: assetsRef.current,
        showSubtitles: showSubtitlesRef.current,
        onProgress: (_p, label) => setExportStatus(label),
      });
      exportTimerRef.current = window.setTimeout(() => {
        exportTimerRef.current = null;
        setExportStatus(null);
      }, 2600);
    } catch {
      setExportStatus('Export fehlgeschlagen');
      exportTimerRef.current = window.setTimeout(() => {
        exportTimerRef.current = null;
        setExportStatus(null);
      }, 3000);
    }
  }, [exportStatus]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo(currentTimeRef.current + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo(currentTimeRef.current - 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seekTo, togglePlay]);

  const { chapter: activeChapter } = getChapterAtTime(currentTime);
  const isPosterVisible = !hasStarted && !isPlaying && currentTime <= 0.01;

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        className="overflow-hidden rounded-2xl border border-[#CFC3B4]/15 bg-[#121110] shadow-[0_24px_70px_rgba(0,0,0,0.55)]"
      >
        {/* Unobstructed 16:9 Cinema Stage */}
        <div className="relative aspect-video w-full bg-[#121110]">
          <canvas
            ref={canvasRef}
            width={VIDEO_WIDTH}
            height={VIDEO_HEIGHT}
            onClick={togglePlay}
            className="block h-full w-full cursor-pointer object-contain"
            aria-label="Projektvorstellung ostern-live.de Video-Canvas"
          />

          {/* Clean Poster Play Overlay — shown only before playback begins */}
          {isPosterVisible && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4">
              <button
                type="button"
                onClick={togglePlay}
                className="pointer-events-auto inline-flex items-center gap-2.5 rounded-full bg-[#F6F3EE] px-4 py-2.5 text-xs font-semibold text-[#121110] shadow-lg transition hover:bg-[#E7DED1] focus:outline-none focus:ring-2 focus:ring-[#D6B68A] whitespace-nowrap sm:gap-3 sm:px-7 sm:py-3.5 sm:text-sm"
              >
                <svg className="h-3.5 w-3.5 shrink-0 fill-current sm:h-4 sm:w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5.14v14l11-7-11-7z" />
                </svg>
                <span>Projektvorstellung abspielen (01:04)</span>
              </button>
              <p className="mt-2.5 rounded-md bg-[#121110]/70 px-2.5 py-1 text-[11px] text-[#CFC3B4] backdrop-blur-sm sm:mt-3 sm:px-3 sm:text-xs">
                Mit authentischem Hof-O-Ton und Untertiteln
              </p>
            </div>
          )}
        </div>

        {/* Docked Transport Deck — strictly below the 16:9 canvas so zero overlap occurs */}
        <div className="border-t border-[#CFC3B4]/12 bg-[#161513] px-4 py-3 sm:px-5">
          {/* Segmented Chapter Scrubber */}
          <div
            className="mb-3 grid grid-cols-6 gap-1.5"
            role="group"
            aria-label="Kapitel-Fortschrittsleiste"
          >
            {PITCH_CHAPTERS.map((ch) => {
              const dur = ch.endSec - ch.startSec;
              const fill = Math.max(0, Math.min(1, (currentTime - ch.startSec) / dur));
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => seekTo(ch.startSec)}
                  title={`${ch.fullTitle} (${formatTimecode(ch.startSec)})`}
                  className="group relative h-2 overflow-hidden rounded-full bg-[#F6F3EE]/12 transition hover:bg-[#F6F3EE]/20 focus:outline-none focus:ring-1 focus:ring-[#D6B68A]"
                >
                  <span
                    className="block h-full rounded-full bg-[#D6B68A] transition-[width] duration-75"
                    style={{ width: `${fill * 100}%` }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Abspielen'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#F6F3EE] text-[#121110] transition hover:bg-[#E7DED1]"
              >
                {isPlaying ? (
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5.14v14l11-7-11-7z" />
                  </svg>
                )}
              </button>

              <button
                type="button"
                onClick={handleRestart}
                aria-label="Von vorne abspielen"
                title="Von vorne abspielen"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#CFC3B4] transition hover:bg-[#F6F3EE]/10 hover:text-[#F6F3EE]"
              >
                <svg className="h-4 w-4 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5" />
                </svg>
              </button>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={muted ? 'Ton einschalten' : 'Stummschalten'}
                title={muted ? 'Ton einschalten' : 'Stummschalten'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#CFC3B4] transition hover:bg-[#F6F3EE]/10 hover:text-[#F6F3EE]"
              >
                {muted ? (
                  <svg className="h-4 w-4 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zM23 9l-6 6M17 9l6 6" />
                  </svg>
                ) : (
                  <svg className="h-4 w-4 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5zm4.54 3.46a5 5 0 0 1 0 7.07m2.83-9.9a9 9 0 0 1 0 12.73" />
                  </svg>
                )}
              </button>

              <span className="font-mono text-xs tabular-nums text-[#F6F3EE]">
                {formatTimecode(currentTime)}{' '}
                <span className="text-[#9E9386]">/ {formatTimecode(VIDEO_DURATION_SEC)}</span>
              </span>

              <span className="hidden text-xs text-[#9E9386] md:inline">
                {activeChapter.fullTitle}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSubtitles((v) => !v)}
                aria-pressed={showSubtitles}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition whitespace-nowrap ${
                  showSubtitles
                    ? 'border-[#D6B68A]/50 bg-[#D6B68A]/12 text-[#F6F3EE]'
                    : 'border-[#CFC3B4]/18 bg-transparent text-[#9E9386] hover:text-[#F6F3EE]'
                }`}
              >
                <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M7 15h4M13 15h4M7 11h10" />
                </svg>
                <span>Untertitel</span>
              </button>

              <button
                type="button"
                onClick={() => void handleDownload()}
                disabled={Boolean(exportStatus)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#CFC3B4]/22 bg-[#211F1C] px-3.5 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A]/60 hover:bg-[#2A2723] disabled:opacity-60 whitespace-nowrap"
              >
                <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
                </svg>
                <span>{exportStatus ?? 'MP4 herunterladen'}</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label="Vollbild umschalten"
                title="Vollbild umschalten"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#CFC3B4] transition hover:bg-[#F6F3EE]/10 hover:text-[#F6F3EE]"
              >
                <svg className="h-4 w-4 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Concise 6-Chapter Navigation Strip */}
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {PITCH_CHAPTERS.map((ch) => {
          const isActive = activeChapter.id === ch.id && hasStarted;
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => seekTo(ch.startSec)}
              className={`group rounded-xl border px-3 py-2.5 text-left transition ${
                isActive
                  ? 'border-[#D6B68A]/70 bg-[#201D19]'
                  : 'border-[#CFC3B4]/12 bg-[#161513] hover:border-[#CFC3B4]/30 hover:bg-[#1C1A17]'
              }`}
            >
              <div className="flex items-center justify-between gap-1 font-mono text-[10px] text-[#9E9386] whitespace-nowrap">
                <span className={`truncate ${isActive ? 'text-[#D6B68A]' : 'text-[#9E9386]'}`}>
                  {ch.numberLabel} · {ch.focusLabel}
                </span>
                <span className="shrink-0">{formatTimecode(ch.startSec)}</span>
              </div>
              <div className="mt-1 truncate text-xs font-semibold text-[#F6F3EE]">
                {ch.shortTitle}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
