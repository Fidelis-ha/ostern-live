/**
 * Studio-grade 16:9 HTML5 <video> Cinema Player for the 54-second
 * ostern-live.de brand film.
 *
 * Plays the real rendered 1080p MP4 master with synchronized German WebVTT
 * subtitles, unobstructed Leica/Apple-style poster frame, docked transport
 * deck, keyboard shortcuts, 1-click MP4 download, and a crisp 7-scene chapter
 * strip.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import posterEveningImg from '../assets/images/brand_push_evening_1796380731601.jpg';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_SCENES,
  formatBrandTimecode,
  getBrandSceneAtTime,
} from '../studio/brandFilm';

export interface BrandCinemaPlayerProps {
  videoUrl: string;
  vttUrl: string;
  version: number;
  sizeBytes?: number;
}

export const BrandCinemaPlayer: React.FC<BrandCinemaPlayerProps> = ({
  videoUrl,
  vttUrl,
  version,
  sizeBytes,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(BRAND_FILM_DURATION_SEC);
  const [isMuted, setIsMuted] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const activeSceneInfo = useMemo(
    () => getBrandSceneAtTime(currentTime),
    [currentTime],
  );

  // Sync WebVTT subtitle track mode cleanly
  const syncSubtitleTrack = useCallback((enabled: boolean) => {
    const vid = videoRef.current;
    if (!vid || !vid.textTracks || vid.textTracks.length === 0) return;
    for (let i = 0; i < vid.textTracks.length; i++) {
      vid.textTracks[i].mode = enabled ? 'showing' : 'hidden';
    }
  }, []);

  const showSubtitlesRef = useRef(showSubtitles);
  showSubtitlesRef.current = showSubtitles;
  const loadedSourceRef = useRef<{ videoUrl: string; version: number }>({
    videoUrl,
    version,
  });

  useEffect(() => {
    syncSubtitleTrack(showSubtitles);
  }, [showSubtitles, syncSubtitleTrack, version]);

  // Reload video smoothly ONLY when videoUrl or master render version changes (Fix H6)
  useEffect(() => {
    const prev = loadedSourceRef.current;
    if (prev.videoUrl === videoUrl && prev.version === version) {
      return;
    }
    loadedSourceRef.current = { videoUrl, version };

    const vid = videoRef.current;
    if (!vid) return;
    const prevTime = vid.currentTime;
    const wasPlaying = !vid.paused && !vid.ended;
    vid.load();

    const restore = () => {
      if (prevTime > 0 && Number.isFinite(prevTime)) {
        vid.currentTime = Math.min(prevTime, vid.duration || BRAND_FILM_DURATION_SEC);
      }
      syncSubtitleTrack(showSubtitlesRef.current);
      if (wasPlaying) {
        void vid.play().catch(() => {});
      }
    };
    vid.addEventListener('loadedmetadata', restore, { once: true });
    return () => {
      vid.removeEventListener('loadedmetadata', restore);
    };
  }, [videoUrl, version, syncSubtitleTrack]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused || vid.ended) {
      if (vid.ended || vid.currentTime >= (vid.duration || BRAND_FILM_DURATION_SEC) - 0.1) {
        vid.currentTime = 0;
      }
      setHasStarted(true);
      void vid.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      vid.pause();
    }
  }, []);

  const restartFilm = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    setCurrentTime(0);
    setHasStarted(true);
    void vid.play().catch(() => {});
  }, []);

  const seekTo = useCallback((sec: number) => {
    const vid = videoRef.current;
    if (!vid) return;
    const maxSec = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : BRAND_FILM_DURATION_SEC;
    const clamped = Math.max(0, Math.min(maxSec, sec));
    vid.currentTime = clamped;
    setCurrentTime(clamped);
    setHasStarted(true);
  }, []);

  const toggleMute = useCallback(() => {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    const vid = videoRef.current as
      | (HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
          webkitExitFullscreen?: () => void;
          webkitDisplayingFullscreen?: boolean;
        })
      | null;
    if (document.fullscreenElement) {
      void document.exitFullscreen?.().catch(() => {});
      return;
    }
    if (el?.requestFullscreen) {
      void el.requestFullscreen().catch(() => {
        vid?.webkitEnterFullscreen?.();
      });
      return;
    }
    if (vid?.webkitDisplayingFullscreen && vid.webkitExitFullscreen) {
      vid.webkitExitFullscreen();
    } else if (vid?.webkitEnterFullscreen) {
      vid.webkitEnterFullscreen();
    }
  }, []);

  // Keyboard shortcuts: Space = play/pause, Left/Right = ±5s
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        seekTo((videoRef.current?.currentTime ?? 0) + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        seekTo((videoRef.current?.currentTime ?? 0) - 5);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [seekTo, togglePlay]);

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const sizeLabel =
    sizeBytes && sizeBytes > 0
      ? `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`
      : '1080p MP4';

  return (
    <div ref={containerRef} className="w-full">
      {/* 16:9 Cinema Stage */}
      <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#CFC3B4]/16 bg-[#070606] shadow-md">
        <video
          ref={videoRef}
          className="h-full w-full object-cover"
          src={videoUrl}
          poster={posterEveningImg}
          playsInline
          preload="metadata"
          crossOrigin="anonymous"
          onClick={togglePlay}
          onLoadedMetadata={(e) => {
            const vid = e.currentTarget;
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setDuration(vid.duration);
            }
            syncSubtitleTrack(showSubtitles);
          }}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onPlay={() => {
            setIsPlaying(true);
            setHasStarted(true);
            syncSubtitleTrack(showSubtitles);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
        >
          <track
            kind="subtitles"
            label="Deutsch"
            srcLang="de"
            src={vttUrl}
            default
          />
        </video>

        {/* Clean Unobstructed Center Play Overlay before start */}
        {!hasStarted && !isPlaying && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#0B0A09]/35 transition">
            <button
              type="button"
              onClick={togglePlay}
              aria-label="Projektfilm abspielen"
              className="group inline-flex items-center gap-3 rounded-full border border-[#F6F3EE]/35 bg-[#0B0A09]/82 px-6 py-3.5 text-sm font-semibold text-[#F6F3EE] shadow-md backdrop-blur-md transition hover:scale-[1.02] hover:border-[#D6B68A] hover:bg-[#141210]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F6F3EE] text-[#0B0A09] transition group-hover:bg-[#D6B68A]">
                <svg className="ml-0.5 h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
              </span>
              <span className="whitespace-nowrap">Projektfilm abspielen (00:54)</span>
            </button>
          </div>
        )}
      </div>

      {/* Docked Studio Transport Deck */}
      <div className="mt-3 rounded-xl border border-[#CFC3B4]/14 bg-[#141311] px-4 py-3">
        {/* Hairline Scrub Bar */}
        <div className="relative flex items-center">
          <div className="h-1 w-full overflow-hidden rounded-full bg-[#CFC3B4]/18">
            <div
              className="h-full bg-[#D6B68A] transition-[width] duration-100"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={duration || BRAND_FILM_DURATION_SEC}
            step={0.1}
            value={currentTime}
            aria-label="Videoposition"
            onChange={(e) => seekTo(Number(e.target.value))}
            className="absolute inset-0 h-4 w-full cursor-pointer opacity-0"
          />
        </div>

        {/* Transport Controls Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Abspielen'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F6F3EE] px-3 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E7DED1] whitespace-nowrap"
            >
              {isPlaying ? (
                <>
                  <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M6 5h4v14H6zm8 0h4v14h-4z" />
                  </svg>
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                  <span>Abspielen</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={restartFilm}
              title="Von vorne starten"
              aria-label="Von vorne starten"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFC3B4]/18 text-[#CFC3B4] transition hover:border-[#CFC3B4]/40 hover:text-[#F6F3EE]"
            >
              <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3v5h5" />
              </svg>
            </button>

            <button
              type="button"
              onClick={toggleMute}
              title={isMuted ? 'Ton einschalten' : 'Ton stumm'}
              aria-label={isMuted ? 'Ton einschalten' : 'Ton stumm'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFC3B4]/18 text-[#CFC3B4] transition hover:border-[#CFC3B4]/40 hover:text-[#F6F3EE]"
            >
              {isMuted ? (
                <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M23 9l-6 6M17 9l6 6" />
                </svg>
              ) : (
                <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5L6 9H2v6h4l5 4V5z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.5 8.5a5 5 0 0 1 0 7" />
                </svg>
              )}
            </button>

            <span className="ml-1 font-mono text-xs tabular-nums text-[#CFC3B4]">
              {formatBrandTimecode(currentTime)} / {formatBrandTimecode(duration)}
            </span>

            <span className="hidden text-xs text-[#9E9386] sm:inline">
              · {activeSceneInfo.scene.chapterTitle}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSubtitles((s) => !s)}
              aria-pressed={showSubtitles}
              className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-medium transition whitespace-nowrap ${
                showSubtitles
                  ? 'border-[#D6B68A]/65 bg-[#D6B68A]/12 text-[#F6F3EE]'
                  : 'border-[#CFC3B4]/18 text-[#9E9386] hover:text-[#F6F3EE]'
              }`}
            >
              UT
            </button>

            <a
              href={videoUrl}
              download="ostern-live-projektvorstellung.mp4"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CFC3B4]/20 px-3 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A] hover:text-[#D6B68A] whitespace-nowrap"
            >
              <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v12m0 0l-4-4m4 4l4-4M4 19h16" />
              </svg>
              <span>MP4 ({sizeLabel})</span>
            </a>

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Vollbild beenden' : 'Vollbild'}
              aria-label={isFullscreen ? 'Vollbild beenden' : 'Vollbild'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#CFC3B4]/18 text-[#CFC3B4] transition hover:border-[#CFC3B4]/40 hover:text-[#F6F3EE]"
            >
              <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* 7-Scene Precision Chapter Strip */}
      <div
        className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4 lg:grid-cols-7"
        role="tablist"
        aria-label="Filmkapitel"
      >
        {BRAND_SCENES.map((scene) => {
          const isActive = activeSceneInfo.scene.id === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                seekTo(scene.startSec);
                const vid = videoRef.current;
                if (vid && vid.paused) {
                  void vid.play().catch(() => {});
                }
              }}
              className={`group relative overflow-hidden rounded-lg border px-2.5 py-2 text-left transition ${
                isActive
                  ? 'border-[#D6B68A]/55 bg-[#1B1916]'
                  : 'border-[#CFC3B4]/12 bg-[#121110] hover:border-[#CFC3B4]/30'
              }`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-0.5 transition ${
                  isActive ? 'bg-[#D6B68A]' : 'bg-transparent group-hover:bg-[#CFC3B4]/25'
                }`}
              />
              <div className="flex items-center justify-between gap-1 font-mono text-[10px] tabular-nums">
                <span className={isActive ? 'text-[#D6B68A]' : 'text-[#9E9386]'}>
                  {scene.numberLabel}
                </span>
                <span className="text-[#9E9386]">{formatBrandTimecode(scene.startSec)}</span>
              </div>
              <p
                className={`mt-1 truncate text-xs font-medium ${
                  isActive ? 'text-[#F6F3EE]' : 'text-[#CFC3B4]'
                }`}
              >
                {scene.shortTitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
