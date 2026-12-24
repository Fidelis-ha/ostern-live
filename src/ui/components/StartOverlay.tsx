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
import { useModalA11y } from '../hooks/useModalA11y';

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
  const dialogRef = useModalA11y();
  const locationText = manifest?.location ?? 'Jerusalem · Hof am Brunnen';
  const timeText = manifest?.timeOfDay ?? '08:14';
  const isTouchDevice =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 z-40 flex items-end justify-center bg-gradient-to-t from-stone-950/85 via-stone-950/35 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+28px)] pt-12 outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="start-title"
      data-testid="start-overlay"
    >
      <div className="w-full max-w-[336px] rounded-3xl border border-white/15 bg-stone-950/90 px-5 py-5 text-center shadow-2xl">
        <p className="text-[11px] font-medium tracking-wide text-amber-200/90">
          {locationText} · {timeText} Uhr
        </p>
        <h1
          id="start-title"
          className="font-display mt-1.5 text-2xl font-bold tracking-tight text-stone-50"
        >
          ostern-live.de
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-stone-300">
          Du stehst mit deiner Kamera in einem Jerusalemer Obergemach am frühen Morgen nach dem
          Sabbat. Im Raum liegt noch die Ruhe des Morgens – doch durch das offene Fenster dringen
          Stimmen aus dem Innenhof herauf.
        </p>

        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={onStartPlay}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-950 transition-colors hover:bg-white active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            Selbst erkunden &amp; filmen
          </button>

          <button
            type="button"
            onClick={onStartDemo}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/45 bg-amber-200/15 px-4 py-2.5 text-sm font-semibold text-amber-100 transition-colors hover:bg-amber-200/25 active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <Play className="h-4 w-4 shrink-0 fill-current" />
            Demo-Clip ansehen (22 Sek.)
          </button>
        </div>

        <p
          className="mt-3 text-[11px] leading-snug text-stone-400"
          data-testid="start-controls-hint"
        >
          {isTouchDevice
            ? 'Tippen zum Gehen · Wischen oder Schwenken zum Umschauen'
            : 'WASD oder Klick zum Gehen · Maus ziehen zum Umschauen'}
        </p>
      </div>
    </div>
  );
};
