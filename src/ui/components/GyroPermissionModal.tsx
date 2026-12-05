/**
 * Friendly iOS 13+ Gyroscope Explanation & Permission Dialog (Bibel §11)
 *
 * Explains clearly why motion sensors improve the handheld camera experience
 * before triggering Apple's native `DeviceOrientationEvent.requestPermission()`
 * on a direct user click, with a clear swipe-only alternative.
 */

import React from 'react';
import { Compass } from 'lucide-react';
import { useModalA11y } from '../hooks/useModalA11y';

interface GyroPermissionModalProps {
  onAccept: () => void;
  onDecline: () => void;
}

export const GyroPermissionModal: React.FC<GyroPermissionModalProps> = ({
  onAccept,
  onDecline,
}) => {
  const dialogRef = useModalA11y({ onClose: onDecline });

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-stone-950/75 p-5 outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gyro-dialog-title"
      data-testid="gyro-permission-modal"
    >
      <div className="w-full max-w-xs rounded-2xl border border-stone-700/80 bg-stone-900 p-6 text-center shadow-2xl">
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-full bg-amber-300/15 text-amber-200">
          <Compass className="h-6 w-6" />
        </div>
        <h2
          id="gyro-dialog-title"
          className="font-display text-lg font-bold text-stone-50"
        >
          Umschauen wie mit einer echten Kamera
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-300">
          Wenn du den Bewegungssensor erlaubst, schwenkst du dein Smartphone einfach im Hof
          herum. Du kannst die Sicht jederzeit auch per Wischen korrigieren.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onAccept}
            className="w-full rounded-xl bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-950 transition-colors hover:bg-white cursor-pointer"
          >
            Bewegungssensor aktivieren
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="w-full rounded-xl border border-stone-700 bg-stone-800/80 px-4 py-2.5 text-sm font-medium text-stone-200 transition-colors hover:bg-stone-800 cursor-pointer"
          >
            Lieber per Wischen steuern
          </button>
        </div>
      </div>
    </div>
  );
};
