/**
 * Deterministic Full-HD 1920x1080 Headless Render Harness (?renderPitch=1).
 * Exposes exact single-frame and transparent-overlay rendering so FFmpeg can
 * composite crisp 1080p typography & portrait plates onto smooth 30fps Ken Burns
 * photography without CPU starvation.
 */

import React, { useEffect, useRef } from 'react';
import { VIDEO_HEIGHT, VIDEO_WIDTH } from '../video/timeline';
import { preloadVideoAssets, type LoadedVideoAssets } from '../video/videoAssets';
import { renderPitchVideoFrame } from '../video/videoRenderer';

declare global {
  interface Window {
    __pitchRenderReady?: boolean;
    __pitchRenderFrame?: (
      timeSec: number,
      showSubtitles?: boolean,
      overlayOnly?: boolean,
    ) => void;
    __pitchGetDataUrl?: (
      timeSec: number,
      showSubtitles?: boolean,
      overlayOnly?: boolean,
    ) => string;
  }
}

export const HeadlessPitchRenderer: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    let assets: LoadedVideoAssets = {};

    const boot = async () => {
      if (document.fonts && typeof document.fonts.ready !== 'undefined') {
        await document.fonts.ready.catch(() => {});
      }
      assets = await preloadVideoAssets();
      if (cancelled) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderPitchVideoFrame(ctx, 0, assets, { showSubtitles: true });

      window.__pitchRenderFrame = (
        timeSec: number,
        showSubtitles = true,
        overlayOnly = false,
      ) => {
        renderPitchVideoFrame(ctx, timeSec, assets, { showSubtitles, overlayOnly });
      };

      window.__pitchGetDataUrl = (
        timeSec: number,
        showSubtitles = true,
        overlayOnly = false,
      ) => {
        renderPitchVideoFrame(ctx, timeSec, assets, { showSubtitles, overlayOnly });
        return canvas.toDataURL('image/png');
      };

      window.__pitchRenderReady = true;
    };

    void boot();

    return () => {
      cancelled = true;
      window.__pitchRenderReady = false;
      delete window.__pitchRenderFrame;
      delete window.__pitchGetDataUrl;
    };
  }, []);

  return (
    <div className="fixed inset-0 m-0 flex items-center justify-center overflow-hidden bg-transparent p-0">
      <canvas
        ref={canvasRef}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
        className="block h-full w-full object-contain"
      />
    </div>
  );
};
