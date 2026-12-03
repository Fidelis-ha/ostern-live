/**
 * Friendly German Error Screens (missing WebGL/WebGPU, scene load failure)
 */

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import type { UiErrorState } from '../store';

interface ErrorScreenProps {
  error: UiErrorState;
  onRetry: () => void;
}

export const ErrorScreen: React.FC<ErrorScreenProps> = ({ error, onRetry }) => {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-50 flex items-center justify-center bg-stone-950/95 p-6"
      role="alert"
      data-testid="error-screen"
    >
      <div className="w-full max-w-sm rounded-2xl border border-stone-800 bg-stone-900 p-6 text-center shadow-2xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/15 text-amber-300">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="font-display text-lg font-bold text-stone-50">{error.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-stone-300">{error.message}</p>

        {error.kind === 'graphics' ? (
          <p className="mt-3 text-xs leading-relaxed text-stone-400">
            Tipp: Aktiviere in den Browser-Einstellungen die Hardwarebeschleunigung oder öffne
            ostern-live.de in einem aktuellen Safari-, Chrome- oder Firefox-Browser.
          </p>
        ) : null}

        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-stone-100 px-4 py-3 text-sm font-semibold text-stone-950 transition-colors hover:bg-white cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          Erneut versuchen
        </button>
      </div>
    </div>
  );
};
