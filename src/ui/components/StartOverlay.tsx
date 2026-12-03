/**
 * Start / Welcome Overlay (Prompt 11 §7)
 *
 * Clear two-action entry:
 * - Primary: "Selbst erkunden & filmen"
 * - Secondary: "Demo-Clip ansehen (22 Sek.)"
 */

import React from 'react';
import { Play, Smartphone } from 'lucide-react';
import type { SceneManifest } from '../../engine/sceneManifest';

interface StartOverlayProps {
  manifest: SceneManifest | null;
  onStartPlay: () => void;
  onStartDemo: () => void;
}

export const StartOverlay: React.FC<StartOverlayProps> = ({
  manifest,
  onStartPlay,
  onStartDemo,
}) => {
  const locationText = manifest?.location ?? 'Jerusalem · Hof am Brunnen';
  const timeText = manifest?.timeOfDay ?? '08:14';

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-stone-950/60 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-title"
      data-testid="start-overlay"
    >
      <div className="w-full max-w-[340px] rounded-3xl border border-white/15 bg-stone-950/92 px-5 py-6 text-center shadow-2xl">
        <p className="text-xs font-medium tracking-wide text-amber-200/90">
          {locationText} · {timeText} Uhr
        </p>
        <h1
          id="start-title"
          className="font-display mt-2 text-2xl font-bold tracking-tight text-stone-50"
        >
          ostern-live.de
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-stone-300">
          Du stehst mit deiner Smartphone-Kamera mitten in einem gewöhnlichen Nachbarschaftshof.
          Überall geht der laute Alltag weiter – nur am steinernen Wassertrog steht für zwei
          Menschen die Welt still.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartPlay}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-100 px-4 py-3.5 text-sm font-semibold text-stone-950 transition-colors hover:bg-white active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            Selbst erkunden &amp; filmen
          </button>

          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/45 bg-amber-200/15 px-4 py-3 text-sm font-semibold text-amber-100 transition-colors hover:bg-amber-200/25 active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Play className="h-4 w-4 shrink-0 fill-current" />
            Demo-Clip ansehen (22 Sek.)
          </button>
        </div>

        <p className="mt-3.5 text-xs text-stone-400">
          Bereit · Tippen zum Gehen · Wischen oder Schwenken zum Umschauen
        </p>
      </div>
    </div>
  );
};
