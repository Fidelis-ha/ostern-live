/**
 * Engine Debug Overlay (Prompt 11 §4, Bibel §6)
 *
 * Rendered ONLY when `?debug=1` is present in the URL.
 * Displays FPS, accurate Draw Calls (immune to WebGPURenderer counting bugs),
 * Triangles, Active Quality Tier + manual switches, DPR, Backend (WebGPU/WebGL2),
 * Recast NavMesh status, and 10-character LOD breakdown.
 */

import React from 'react';
import type { QualityTier } from '../../engine/sceneManifest';
import { useAppStore } from '../store';

interface DebugOverlayProps {
  onSelectQuality: (tier: QualityTier | 'auto') => void;
}

export const DebugOverlay: React.FC<DebugOverlayProps> = ({ onSelectQuality }) => {
  const debugEnabled = useAppStore((s) => s.debugEnabled);
  const telemetry = useAppStore((s) => s.debugTelemetry);
  const backend = useAppStore((s) => s.backend);
  const qualityTier = useAppStore((s) => s.qualityTier);

  if (!debugEnabled) return null;

  const t = telemetry;
  const activeTier = t?.tier ?? qualityTier;

  return (
    <aside
      className="pointer-events-auto fixed left-3 top-[78px] z-50 w-[240px] rounded-xl border border-white/20 bg-stone-950/90 p-3 font-mono text-[11px] leading-relaxed text-stone-100 shadow-2xl tabular-nums md:top-3 md:w-64"
      data-testid="debug-overlay"
      aria-label="Engine Debug Overlay"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-white/15 pb-1 text-[10px] font-bold tracking-wider text-amber-200">
        <span className="shrink-0">OSTERN ENGINE</span>
        <span className="truncate text-right text-stone-200">{t?.backend ?? backend}</span>
      </div>

      <dl className="grid grid-cols-2 gap-x-2 gap-y-0.5">
        <dt className="text-stone-400">FPS</dt>
        <dd className="text-right font-semibold" data-testid="debug-fps">
          {t ? t.fps : '—'}
        </dd>

        <dt className="text-stone-400">Draw Calls</dt>
        <dd className="text-right font-semibold" data-testid="debug-drawcalls">
          {t ? t.drawCalls : '—'}
        </dd>

        <dt className="text-stone-400">Triangles</dt>
        <dd className="text-right font-semibold" data-testid="debug-tris">
          {t ? t.triangles.toLocaleString('de-DE') : '—'}
        </dd>

        <dt className="text-stone-400">Tier / DPR</dt>
        <dd className="text-right font-semibold" data-testid="debug-tier">
          {activeTier.toUpperCase()} · {t ? t.dpr.toFixed(2) : '1.00'}
        </dd>

        <dt className="text-stone-400">NavMesh</dt>
        <dd className="text-right">{t?.hasNavMesh ? 'Recast' : 'BVH'}</dd>

        <dt className="text-stone-400">NPC LODs</dt>
        <dd className="text-right">
          {t
            ? `L0:${t.lodSummary.lod0} L1:${t.lodSummary.lod1} L2:${t.lodSummary.lod2}`
            : '—'}
        </dd>
      </dl>

      <div className="mt-2 grid grid-cols-4 gap-1 border-t border-white/15 pt-2">
        {(['auto', 'low', 'medium', 'high'] as const).map((tierOpt) => {
          const isSelected =
            (tierOpt === 'auto' && !t?.manualOverride) ||
            (t?.manualOverride && activeTier === tierOpt);
          return (
            <button
              key={tierOpt}
              type="button"
              onClick={() => onSelectQuality(tierOpt)}
              className={`rounded px-1 py-0.5 text-[10px] font-semibold uppercase cursor-pointer ${
                isSelected
                  ? 'bg-amber-200 text-stone-950'
                  : 'bg-white/10 text-stone-300 hover:bg-white/20'
              }`}
            >
              {tierOpt}
            </button>
          );
        })}
      </div>
    </aside>
  );
};
