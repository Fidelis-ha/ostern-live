/**
 * Responsive 9:16 Viewfinder Shell + Realistic SVG Smartphone Frame (Bibel §11)
 *
 * - Portrait (< 1:1): Fullscreen 100dvh viewfinder with safe-area insets.
 * - Widescreen (>= 1:1): Fullscreen 3D canvas remains visible behind soft blurred &
 *   desaturated side/top/bottom wings (`backdrop-filter: blur(12px) saturate(0.75)`),
 *   framing a centered realistic SVG smartphone housing the entire Story-Cam UI.
 */

import React from 'react';
import { MousePointer2 } from 'lucide-react';

interface PhoneFrameProps {
  children: React.ReactNode;
  showDesktopMouseToggle?: boolean;
  pointerLockActive?: boolean;
  onTogglePointerLock?: () => void;
}

export const PhoneFrame: React.FC<PhoneFrameProps> = ({
  children,
  showDesktopMouseToggle = false,
  pointerLockActive = false,
  onTogglePointerLock,
}) => {
  return (
    <>
      {/* Widescreen blurred + subtly desaturated backdrop outside central 9:16 rounded cutout */}
      <div className="widescreen-blur-backdrop" aria-hidden="true" />

      {/* Quiet desktop orientation hint outside the phone frame */}
      <aside className="desktop-side-hint">
        <span className="text-xs font-semibold tracking-wide text-stone-100">
          ostern-live.de
        </span>
        <span className="text-xs leading-snug text-stone-300/85">
          WASD / Pfeile oder Bodenklick zum Gehen · Maus ziehen zum Umschauen &amp; Drehen
        </span>
        {showDesktopMouseToggle && onTogglePointerLock ? (
          <button
            type="button"
            onClick={onTogglePointerLock}
            data-testid="desktop-pointer-lock-btn"
            className={`pointer-events-auto mt-1.5 inline-flex w-fit items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
              pointerLockActive
                ? 'border-amber-200/70 bg-amber-200/20 text-amber-100'
                : 'border-white/15 bg-stone-950/75 text-stone-200 hover:bg-stone-900'
            }`}
          >
            <MousePointer2 className="h-3.5 w-3.5 shrink-0" />
            <span>
              {pointerLockActive
                ? 'Mauskamera aktiv (Esc)'
                : 'Freie Mauskamera [M]'}
            </span>
          </button>
        ) : null}
      </aside>

      {/* Central 9:16 Smartphone Shell (full-bleed 100dvh on portrait, realistic SVG frame on widescreen) */}
      <div className="phone-shell-frame" data-testid="phone-shell">
        {/* Realistic Smartphone Chassis SVG (rendered on widescreen only via CSS) */}
        <svg
          className="phone-svg-bezel"
          viewBox="0 0 420 880"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="chassisRim" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#4c4a46" />
              <stop offset="30%" stopColor="#232220" />
              <stop offset="70%" stopColor="#161514" />
              <stop offset="100%" stopColor="#3c3a36" />
            </linearGradient>
            <linearGradient id="innerBezel" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#121211" />
              <stop offset="100%" stopColor="#090908" />
            </linearGradient>
            <mask id="screenCutout">
              <rect x="0" y="0" width="420" height="880" fill="white" />
              <rect x="14" y="14" width="392" height="852" rx="42" ry="42" fill="black" />
            </mask>
          </defs>

          {/* Outer anodized frame & screen bezel with transparent screen cutout */}
          <g mask="url(#screenCutout)">
            <rect
              x="2"
              y="2"
              width="416"
              height="876"
              rx="52"
              ry="52"
              fill="url(#innerBezel)"
              stroke="url(#chassisRim)"
              strokeWidth="4"
            />
            <rect
              x="12"
              y="12"
              width="396"
              height="856"
              rx="44"
              ry="44"
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="1.2"
            />
          </g>

          {/* Hardware side buttons (volume & power) */}
          <rect x="0" y="158" width="2.5" height="44" rx="1.2" fill="#3a3834" />
          <rect x="0" y="216" width="2.5" height="68" rx="1.2" fill="#3a3834" />
          <rect x="417.5" y="196" width="2.5" height="86" rx="1.2" fill="#3a3834" />

          {/* Dynamic Island / Ear Speaker + Front Camera Lens */}
          <rect x="160" y="24" width="100" height="24" rx="12" fill="#0b0b0a" />
          <rect x="186" y="34" width="32" height="4" rx="2" fill="#242321" />
          <circle cx="240" cy="36" r="5" fill="#131924" stroke="#263144" strokeWidth="1" />
          <circle cx="238.5" cy="34.5" r="1.4" fill="#4f74a8" opacity="0.7" />

          {/* Subtle home indicator bar at bottom */}
          <rect x="155" y="852" width="110" height="4" rx="2" fill="rgba(255,255,255,0.34)" />
        </svg>

        {/* Interactive 9:16 Story-Cam Viewport */}
        <div className="story-viewport-inner" data-testid="story-viewport">
          {children}
        </div>
      </div>
    </>
  );
};
