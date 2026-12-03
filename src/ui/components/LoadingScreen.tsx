/**
 * Loading Screen with Granular Progress Bar (Bibel §6: playable <= 15 MB)
 */

import React from 'react';
import type { AssetLoadProgress } from '../../engine/assetLoader';

interface LoadingScreenProps {
  progress: AssetLoadProgress;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress }) => {
  const pct = Math.max(0, Math.min(100, Math.round(progress.percent)));

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-stone-950/92 px-6"
      role="status"
      aria-live="polite"
      data-testid="loading-screen"
    >
      <div className="w-full max-w-xs space-y-5 text-center">
        <div className="space-y-1.5">
          <p className="text-xs font-medium tracking-widest text-amber-200/80">
            Jerusalem · 08:14 Uhr
          </p>
          <h1 className="font-display text-2xl font-bold tracking-tight text-stone-50">
            ostern-live.de
          </h1>
        </div>

        <div className="space-y-2">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
            <div
              className="h-full rounded-full bg-amber-200 transition-transform duration-200 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-xs text-stone-300 tabular-nums">
            <span>{progress.message}</span>
            <span>{pct} %</span>
          </div>
        </div>
      </div>
    </div>
  );
};
