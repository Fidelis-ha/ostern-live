/**
 * Demo-Clip End Overlay
 */

import React from 'react';
import { RotateCcw, Share2, Smartphone } from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';

interface DemoEndOverlayProps {
  onPlayNow: () => void;
  onExportWhatsApp: () => void;
  onReplay: () => void;
}

export const DemoEndOverlay: React.FC<DemoEndOverlayProps> = ({
  onPlayNow,
  onExportWhatsApp,
  onReplay,
}) => {
  const dialogRef = useModalA11y({ onClose: onPlayNow });

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center bg-stone-950/65 p-5 outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-end-title"
      data-testid="demo-end-overlay"
    >
      <div className="w-full max-w-[330px] rounded-3xl border border-white/15 bg-stone-950/92 px-5 py-6 text-center shadow-2xl">
        <p className="text-xs font-medium tracking-wide text-amber-200/90">
          Demo-Story beendet
        </p>
        <h2
          id="demo-end-title"
          className="font-display mt-2 text-lg font-bold leading-snug text-stone-50"
        >
          Die Welt dreht sich weiter.
          <br />
          Für manche steht sie still.
        </h2>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onPlayNow}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-950 transition-colors hover:bg-white cursor-pointer whitespace-nowrap"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            Selbst erkunden &amp; filmen
          </button>

          <button
            type="button"
            onClick={onExportWhatsApp}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-amber-200/45 bg-amber-200/15 px-4 py-3 text-sm font-semibold text-amber-100 transition-colors hover:bg-amber-200/25 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 shrink-0" />
            Als WhatsApp-Status speichern
          </button>

          <button
            type="button"
            onClick={onReplay}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white/8 px-4 py-2.5 text-sm font-medium text-stone-200 transition-colors hover:bg-white/15 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4 shrink-0" />
            Nochmal ansehen
          </button>
        </div>
      </div>
    </div>
  );
};
