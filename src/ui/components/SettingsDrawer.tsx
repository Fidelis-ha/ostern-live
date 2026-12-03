/**
 * Settings Drawer: "Bewegung reduzieren", Quality Tier Override, Gyroscope & Controls Info
 * (Bibel §6 & §11)
 */

import React from 'react';
import { Compass, Crosshair, Gauge, Sparkles, X } from 'lucide-react';
import type { QualityTier } from '../../engine/sceneManifest';
import { useAppStore } from '../store';

interface SettingsDrawerProps {
  onClose: () => void;
  onToggleReduceMotion: (val: boolean) => void;
  onSelectQuality: (tier: QualityTier | 'auto') => void;
  onToggleGyro: (enabled: boolean) => void;
  onRecenterGyro: () => void;
  hasGyroApi: boolean;
}

const TIER_OPTIONS: Array<{ value: QualityTier | 'auto'; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'low', label: 'Niedrig' },
  { value: 'medium', label: 'Mittel' },
  { value: 'high', label: 'Hoch' },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  onClose,
  onToggleReduceMotion,
  onSelectQuality,
  onToggleGyro,
  onRecenterGyro,
  hasGyroApi,
}) => {
  const reduceMotion = useAppStore((s) => s.reduceMotion);
  const qualityTier = useAppStore((s) => s.qualityTier);
  const manualQualityOverride = useAppStore((s) => s.manualQualityOverride);
  const gyroStatus = useAppStore((s) => s.gyroStatus);

  const selectedTierValue: QualityTier | 'auto' = manualQualityOverride ? qualityTier : 'auto';
  const gyroIsOn = gyroStatus === 'granted' || gyroStatus === 'listening';

  const gyroStatusDescription = (() => {
    switch (gyroStatus) {
      case 'granted':
        return 'Aktiv · Schwenke dein Gerät (Quaternion-Tracking) oder wische zur Korrektur.';
      case 'listening':
        return 'Suche Bewegungssensor…';
      case 'needs-permission':
        return 'Tippe den Schalter an, um den Bewegungssensor freizugeben.';
      case 'blocked-iframe':
        return 'In der Vorschau (iFrame) blockiert – öffne die direkte URL im Browser-Tab oder nutze Wischen.';
      case 'no-signal':
        return 'Kein Bewegungssensor erkannt – Wischen oder Maus-Steuerung ist aktiv.';
      case 'denied':
        return 'Abgelehnt · Wischen / Maus-Drag ist aktiv.';
      case 'off':
        return 'Ausgeschaltet · Du kannst das Gyroskop jederzeit manuell einschalten.';
      default:
        return 'Auf diesem Gerät per Wischen oder Maus-Steuerung.';
    }
  })();

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-45 flex items-end justify-center bg-stone-950/60 p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      data-testid="settings-drawer"
    >
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-stone-950/96 p-5 text-stone-100 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h2 id="settings-title" className="font-display text-base font-bold">
            Einstellungen
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Einstellungen schließen"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-stone-300 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Reduce Motion ("Bewegung reduzieren") */}
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-1.5 text-sm font-medium text-stone-100">
                <Sparkles className="h-4 w-4 text-amber-200" />
                <span>Bewegung reduzieren</span>
              </div>
              <p className="text-xs text-stone-400">
                Schaltet das sanfte Handheld-Wackeln und Gehen-Wiegen der Kamera ab.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reduceMotion}
              aria-label="Bewegung reduzieren"
              onClick={() => onToggleReduceMotion(!reduceMotion)}
              className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                reduceMotion ? 'bg-amber-200' : 'bg-stone-700'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-stone-950 transition-transform ${
                  reduceMotion ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Quality Tier Selector */}
          <div className="space-y-2 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between text-sm font-medium">
              <span className="flex items-center gap-1.5">
                <Gauge className="h-4 w-4 text-amber-200" />
                Grafikqualität
              </span>
              <span className="text-xs text-stone-400">
                Aktiv: {qualityTier === 'low' ? 'Niedrig' : qualityTier === 'high' ? 'Hoch' : 'Mittel'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-stone-900 p-1">
              {TIER_OPTIONS.map((opt) => {
                const active = selectedTierValue === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onSelectQuality(opt.value)}
                    className={`rounded-lg py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-stone-100 text-stone-950'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gyroscope Manual Toggle, Status & Re-Center */}
          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-sm font-medium">
                  <Compass className="h-4 w-4 text-amber-200" />
                  <span>Gyroskop-Steuerung</span>
                </div>
                <p className="text-xs text-stone-400" data-testid="gyro-status-text">
                  {gyroStatusDescription}
                </p>
              </div>
              {hasGyroApi ? (
                <button
                  type="button"
                  role="switch"
                  aria-checked={gyroIsOn}
                  aria-label="Gyroskop-Steuerung umschalten"
                  data-testid="gyro-toggle-switch"
                  onClick={() => onToggleGyro(!gyroIsOn)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition-colors cursor-pointer ${
                    gyroIsOn ? 'bg-amber-200' : 'bg-stone-700'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-stone-950 transition-transform ${
                      gyroIsOn ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              ) : null}
            </div>

            {gyroStatus === 'granted' ? (
              <button
                type="button"
                onClick={onRecenterGyro}
                data-testid="gyro-recenter-btn"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-amber-200/35 bg-amber-200/12 px-3 py-2 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-200/20 cursor-pointer"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Blickrichtung neu zentrieren</span>
              </button>
            ) : null}
          </div>

          <p className="border-t border-white/10 pt-3 text-xs leading-relaxed text-stone-400">
            Steuerung: Tippen, Bodenklick oder WASD zum Gehen. Wischen, Maus ziehen oder [M] für
            freie Mauskamera zum Umschauen &amp; Drehen.
          </p>
        </div>
      </div>
    </div>
  );
};
