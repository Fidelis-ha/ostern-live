/**
 * Story-Cam Viewfinder HUD (Bibel §1, §9, §10, §11)
 *
 * - Strictly NO virtual joystick (DEC-008).
 * - Clean documentary viewfinder:
 *   - Top status & audio/settings/menu buttons
 *   - Center focus reticle + "🎙️ Ansprechen / Filmen" proximity prompt (< 3.5 m)
 *   - Bottom flex stack guaranteeing zero overlap between Live Subtitles (speaker label +
 *     adjustable size) and subtle Instagram-style dialogue choice chips in both layouts
 *   - Bottom 1x/2x zoom, archive & shutter ring
 * - Uses solid/rgba translucent fills (avoiding per-element backdrop-blur over WebGL).
 */

import React from 'react';
import {
  Film,
  Mic,
  Play,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useAppStore, type SubtitleSize } from '../store';
import type { DialogChoice } from '../../game/dialogRuntime';

interface ViewfinderHudProps {
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onOpenIntro: () => void;
  onSetZoom: (z: 1 | 2) => void;
  onInteractNpc: () => void;
  onSelectDialogueChoice: (choice: DialogChoice) => void;
  onCloseDialogue: () => void;
  onToggleShutter: () => void;
  onOpenArchive: () => void;
  onSkipDemo?: () => void;
}

const SHUTTER_RADIUS = 40;
const SHUTTER_CIRCUMFERENCE = 2 * Math.PI * SHUTTER_RADIUS;

const SUBTITLE_TEXT_CLASS: Record<SubtitleSize, string> = {
  sm: 'text-[12px] leading-snug',
  md: 'text-[14px] leading-relaxed',
  lg: 'text-[16px] leading-relaxed',
};

const SUBTITLE_SPEAKER_CLASS: Record<SubtitleSize, string> = {
  sm: 'text-[10px]',
  md: 'text-[11px]',
  lg: 'text-[12px]',
};

export const ViewfinderHud: React.FC<ViewfinderHudProps> = ({
  onToggleMute,
  onOpenSettings,
  onOpenIntro,
  onSetZoom,
  onInteractNpc,
  onSelectDialogueChoice,
  onCloseDialogue,
  onToggleShutter,
  onOpenArchive,
  onSkipDemo,
}) => {
  const phase = useAppStore((s) => s.phase);
  const manifest = useAppStore((s) => s.manifest);
  const muted = useAppStore((s) => s.muted);
  const subtitlesEnabled = useAppStore((s) => s.subtitlesEnabled);
  const subtitleSize = useAppStore((s) => s.subtitleSize);
  const zoomLevel = useAppStore((s) => s.zoomLevel);
  const focusedNpc = useAppStore((s) => s.focusedNpc);
  const activeDialogue = useAppStore((s) => s.activeDialogue);
  const subtitle = useAppStore((s) => s.subtitle);
  const demoStickerTop = useAppStore((s) => s.demoStickerTop);
  const demoEndCardText = useAppStore((s) => s.demoEndCardText);
  const demoProgress = useAppStore((s) => s.demoProgress);
  const isRecording = useAppStore((s) => s.isRecording);
  const recElapsedSec = useAppStore((s) => s.recElapsedSec);
  const recRatio = useAppStore((s) => s.recRatio);
  const archiveStories = useAppStore((s) => s.archiveStories);
  const gyroNoticeKind = useAppStore((s) => s.gyroNoticeKind);
  const dismissGyroNotice = useAppStore((s) => s.dismissGyroNotice);
  const recordingError = useAppStore((s) => s.recordingError);
  const dismissRecordingError = useAppStore((s) => s.dismissRecordingError);
  const pointerLockActive = useAppStore((s) => s.pointerLockActive);

  const timeLabel = manifest?.timeOfDay ?? '08:14';
  const latestThumb = archiveStories.find((s) => s.thumbnailDataUrl)?.thumbnailDataUrl;
  const formattedRecTime = `00:${String(Math.floor(recElapsedSec)).padStart(2, '0')}`;
  const dashOffset = SHUTTER_CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, recRatio)));
  const isDemo = phase === 'demo';

  const hideChrome = phase === 'loading' || phase === 'error';
  if (hideChrome) return null;

  return (
    <div className="pointer-events-none relative flex h-full w-full flex-col justify-between">
      {/* Story-Style Top Progress Bar during Live 22s Demo */}
      {isDemo ? (
        <div
          className="pointer-events-none absolute left-3 right-3 top-[calc(env(safe-area-inset-top,0px)+18px)] z-30 h-[3px] overflow-hidden rounded-full bg-white/30"
          role="progressbar"
          aria-label="Demo-Clip Fortschritt"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(demoProgress * 100)}
          data-testid="demo-progress-bar"
        >
          <div
            className="h-full bg-white transition-[width] duration-150 ease-linear"
            style={{ width: `${(demoProgress * 100).toFixed(1)}%` }}
          />
        </div>
      ) : null}

      {/* Top Story Camera Bar */}
      <header className="pointer-events-none z-20 flex items-center justify-between bg-gradient-to-b from-black/55 to-transparent px-3.5 pb-3 pt-[calc(env(safe-area-inset-top,0px)+32px)]">
        <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/15 bg-stone-950/75 px-3 py-1.5 text-xs font-semibold tracking-wide text-stone-100 tabular-nums">
          {isRecording ? (
            <>
              <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
              <span className="text-red-300">REC · {formattedRecTime}</span>
            </>
          ) : isDemo ? (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-300" aria-hidden="true" />
              <span>Demo · {timeLabel}</span>
            </>
          ) : (
            <span>Story · {timeLabel}</span>
          )}
        </div>

        {!(isDemo && !onSkipDemo) ? (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Ton einschalten' : 'Ton stummschalten'}
              title={muted ? 'Ton einschalten' : 'Ton stummschalten'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-stone-950/75 text-stone-100 transition-colors hover:bg-stone-900 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              data-testid="settings-btn"
              aria-label="Einstellungen öffnen"
              title="Einstellungen (Untertitel, Qualität, Bewegung, Sensor)"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-stone-950/75 text-stone-100 transition-colors hover:bg-stone-900 cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onOpenIntro}
              aria-label="Menü & Demo-Clip"
              title="Menü & Demo-Clip"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-stone-950/75 text-stone-100 transition-colors hover:bg-stone-900 cursor-pointer"
            >
              <Film className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </header>

      {/* Friendly Gyro Fallback / Preview-iFrame Notice */}
      {gyroNoticeKind !== 'none' && phase === 'playing' ? (
        <div
          className="pointer-events-auto absolute left-3.5 right-3.5 top-[calc(env(safe-area-inset-top,0px)+82px)] z-30 flex items-center justify-between gap-2 rounded-2xl border border-amber-200/30 bg-stone-950/90 px-3.5 py-2.5 text-xs leading-snug text-stone-200 shadow-lg"
          role="status"
          data-testid="gyro-notice"
        >
          <span>
            {gyroNoticeKind === 'blocked-iframe'
              ? 'Bewegungssensor wird in der Vorschau (iFrame) blockiert – zum Schwenken bitte die direkte App-URL im Browser-Tab öffnen oder per Wischen umschauen.'
              : gyroNoticeKind === 'no-signal'
                ? 'Kein Bewegungssensor-Signal empfangen – du kannst dich jederzeit per Wischen oder Maus umschauen.'
                : 'Bewegungssensor deaktiviert – du kannst dich jederzeit per Wischen umschauen und per Tippen gehen.'}
          </span>
          <button
            type="button"
            onClick={dismissGyroNotice}
            aria-label="Hinweis schließen"
            className="shrink-0 rounded-full p-1 text-stone-400 hover:text-stone-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Recording Error Banner (MediaRecorder / captureStream unavailable or failed) */}
      {recordingError && phase === 'playing' ? (
        <div
          className="pointer-events-auto absolute left-3.5 right-3.5 top-[calc(env(safe-area-inset-top,0px)+82px)] z-35 flex items-center justify-between gap-2 rounded-2xl border border-red-400/45 bg-stone-950/95 px-3.5 py-2.5 text-xs leading-snug text-red-100 shadow-lg"
          role="alert"
          data-testid="recording-error-banner"
        >
          <span>{recordingError}</span>
          <button
            type="button"
            onClick={dismissRecordingError}
            aria-label="Fehlermeldung schließen"
            className="shrink-0 rounded-full p-1 text-red-200/80 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* Quiet Pointer-Lock Active Indicator */}
      {pointerLockActive && phase === 'playing' ? (
        <div
          className="pointer-events-none absolute left-1/2 top-[calc(env(safe-area-inset-top,0px)+78px)] z-25 -translate-x-1/2 whitespace-nowrap rounded-full border border-amber-200/45 bg-stone-950/85 px-3 py-1 text-[11px] font-medium text-amber-100"
          data-testid="pointer-lock-banner"
        >
          Mauskamera aktiv · Esc zum Beenden
        </div>
      ) : null}

      {/* Center Focus Reticle & NPC Proximity Prompt (< 3.5 m & central viewfinder) */}
      {phase === 'playing' && !activeDialogue ? (
        <div className="pointer-events-none absolute left-1/2 top-[45%] z-15 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2.5">
          <div
            className={`h-9 w-9 rounded-xl border-[1.5px] transition-transform duration-150 ${
              focusedNpc
                ? 'scale-110 border-amber-200/90'
                : 'scale-100 border-white/35'
            }`}
            aria-hidden="true"
          />
          {focusedNpc ? (
            <button
              type="button"
              onClick={onInteractNpc}
              data-testid="interact-npc-btn"
              aria-label={`Ansprechen / Filmen: ${focusedNpc.displayName}`}
              className="pointer-events-auto flex flex-col items-center rounded-2xl border border-amber-200/75 bg-stone-950/88 px-4 py-2 text-center shadow-xl transition-colors hover:bg-stone-900 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tracking-tight text-white">
                <Mic className="h-3.5 w-3.5 shrink-0 text-amber-300" aria-hidden="true" />
                <span>Ansprechen / Filmen</span>
              </span>
              <span className="mt-0.5 text-[10px] font-medium text-amber-200/90">
                {focusedNpc.displayName}
              </span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Live Demo Top Sticker Layer */}
      {demoStickerTop ? (
        <div className="pointer-events-none absolute inset-0 z-16">
          <div className="absolute left-1/2 top-[13%] -translate-x-1/2 rounded-xl bg-white/92 px-3.5 py-1.5 text-xs font-bold tracking-tight text-stone-900 shadow-lg">
            {demoStickerTop}
          </div>
        </div>
      ) : null}

      {/* Bottom Viewfinder Stack: Demo End-Card + Live Subtitles + Choice Chips + Camera Bar */}
      <div className="pointer-events-none z-20 flex flex-col">
        {/* Stacked Overlays (guaranteed zero overlap in portrait or widescreen) */}
        <div className="flex flex-col gap-2 px-3 pb-2">
          {demoEndCardText ? (
            <div
              className="pointer-events-none mx-auto w-full max-w-[360px] rounded-xl border border-white/20 bg-stone-950/90 px-4 py-2.5 text-center text-xs font-semibold leading-relaxed text-stone-100 shadow-xl"
              data-testid="demo-end-card"
            >
              {demoEndCardText}
            </div>
          ) : null}

          {/* Live Subtitles Box (Default ON, adjustable size, clear speaker label) */}
          {(phase === 'playing' || phase === 'demo') && subtitlesEnabled && subtitle.text ? (
            <div
              className="pointer-events-none mx-auto w-full max-w-[360px] rounded-2xl border border-white/15 bg-stone-950/88 px-3.5 py-2.5 text-center shadow-lg"
              aria-live="polite"
              data-testid="subtitle-box"
              data-subtitle-size={subtitleSize}
            >
              {subtitle.speaker ? (
                <div
                  className={`mb-0.5 font-semibold uppercase tracking-wider text-amber-200 ${SUBTITLE_SPEAKER_CLASS[subtitleSize]}`}
                  data-testid="subtitle-speaker"
                >
                  {subtitle.speaker}
                </div>
              ) : null}
              <div
                className={`font-medium text-white [text-shadow:0_1px_2px_rgba(0,0,0,0.85)] ${SUBTITLE_TEXT_CLASS[subtitleSize]}`}
                data-testid="subtitle-text"
              >
                {subtitle.text}
              </div>
            </div>
          ) : null}

          {/* Subtle Instagram-Style Dialogue Choice Chips (hidden while actively recording) */}
          {activeDialogue && !isRecording ? (
            <section
              className="pointer-events-auto mx-auto flex w-full max-w-[360px] flex-col gap-1.5"
              aria-label="Antwortoptionen"
              data-testid="dialogue-sheet"
            >
              <div className="flex items-center justify-between px-1">
                <span className="rounded-full bg-stone-950/75 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber-200/95">
                  {activeDialogue.npc.displayName}
                </span>
                <button
                  type="button"
                  onClick={onCloseDialogue}
                  aria-label="Gespräch beenden und weitergehen"
                  data-testid="dialogue-close-btn"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-stone-950/75 px-2.5 py-0.5 text-[11px] font-medium text-stone-200 transition-colors hover:bg-stone-900 hover:text-white cursor-pointer"
                >
                  <span>Weitergehen</span>
                  <X className="h-3 w-3" />
                </button>
              </div>

              <div className="flex flex-col gap-1.5">
                {activeDialogue.isClosingStep ? (
                  <button
                    type="button"
                    onClick={onCloseDialogue}
                    data-testid="dialogue-finish-chip"
                    className="w-full rounded-2xl border border-amber-200/45 bg-stone-950/82 px-3.5 py-2 text-left text-xs leading-snug text-white shadow-md transition-colors hover:border-amber-200/80 hover:bg-stone-900 cursor-pointer"
                  >
                    <span className="mr-1.5 inline-block rounded-full bg-amber-200/20 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                      Weiterfilmen
                    </span>
                    <span>Ruhig nicken und den Hof weiter erkunden</span>
                  </button>
                ) : (
                  activeDialogue.choices.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectDialogueChoice(ch)}
                      data-testid="dialogue-choice-chip"
                      className="w-full rounded-2xl border border-white/20 bg-stone-950/80 px-3.5 py-2 text-left text-xs leading-snug text-white shadow-md transition-colors hover:border-amber-200/75 hover:bg-stone-900/95 active:scale-[0.99] cursor-pointer"
                    >
                      {ch.tag ? (
                        <span className="mr-1.5 inline-block rounded-full bg-white/12 px-2 py-0.5 text-[10px] font-semibold text-amber-200">
                          {ch.tag}
                        </span>
                      ) : null}
                      <span>{ch.text}</span>
                    </button>
                  ))
                )}
              </div>
            </section>
          ) : null}
        </div>

        {/* Bottom Camera Controls (only shown during live play; clean Skip button during Demo; hidden behind Start/Demo-End overlays) */}
        {isDemo ? (
          <footer className="pointer-events-none flex justify-center bg-gradient-to-t from-black/75 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+22px)] pt-3">
            {onSkipDemo ? (
              <button
                type="button"
                onClick={onSkipDemo}
                data-testid="demo-skip-btn"
                className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-white/25 bg-stone-950/85 px-4 py-2 text-xs font-semibold text-stone-100 shadow-lg transition-colors hover:border-amber-200/70 hover:bg-stone-900 cursor-pointer"
              >
                <span>Überspringen · Selbst erkunden</span>
                <SkipForward className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
              </button>
            ) : null}
          </footer>
        ) : phase === 'playing' ? (
          <footer className="pointer-events-none flex flex-col gap-2.5 bg-gradient-to-t from-black/75 to-transparent px-4 pb-[calc(env(safe-area-inset-bottom,0px)+18px)] pt-2">
            {phase === 'playing' && (!activeDialogue || isRecording) ? (
              <div className="pointer-events-auto flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => onSetZoom(1)}
                  aria-pressed={zoomLevel === 1}
                  className={`h-8 w-8 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                    zoomLevel === 1
                      ? 'border-white bg-white text-stone-950'
                      : 'border-white/25 bg-stone-950/70 text-white/85 hover:bg-stone-900'
                  }`}
                >
                  1x
                </button>
                <button
                  type="button"
                  onClick={() => onSetZoom(2)}
                  aria-pressed={zoomLevel === 2}
                  className={`h-8 w-8 rounded-full border text-xs font-bold transition-colors cursor-pointer ${
                    zoomLevel === 2
                      ? 'border-white bg-white text-stone-950'
                      : 'border-white/25 bg-stone-950/70 text-white/85 hover:bg-stone-900'
                  }`}
                >
                  2x
                </button>
              </div>
            ) : null}

            <div className="pointer-events-auto grid grid-cols-3 items-center">
              {/* Archive button */}
              <button
                type="button"
                onClick={onOpenArchive}
                title="Deine Storys"
                className="flex items-center gap-2 justify-self-start text-left text-stone-100 cursor-pointer"
              >
                <div
                  className="flex h-12 w-9 items-center justify-center rounded-lg border-2 border-white/80 bg-gradient-to-br from-stone-600 to-stone-900 bg-cover bg-center shadow-md"
                  style={latestThumb ? { backgroundImage: `url(${latestThumb})` } : undefined}
                >
                  <Play className="h-3.5 w-3.5 fill-white text-white" />
                </div>
                <span className="text-[11px] leading-tight text-stone-100">
                  Deine Storys{' '}
                  <span className="font-bold tabular-nums text-amber-200">
                    ({archiveStories.length})
                  </span>
                </span>
              </button>

              {/* Center Shutter Button */}
              <button
                type="button"
                onClick={onToggleShutter}
                aria-label={isRecording ? 'Aufnahme beenden' : 'Story aufnehmen'}
                className="relative flex h-[74px] w-[74px] items-center justify-center justify-self-center rounded-full cursor-pointer"
              >
                <svg
                  className="absolute inset-0 h-full w-full -rotate-90"
                  viewBox="0 0 88 88"
                  aria-hidden="true"
                >
                  <circle
                    cx="44"
                    cy="44"
                    r={SHUTTER_RADIUS}
                    fill="none"
                    stroke="rgba(255,255,255,0.88)"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="44"
                    cy="44"
                    r={SHUTTER_RADIUS}
                    fill="none"
                    stroke="#ff3b30"
                    strokeWidth="5"
                    strokeDasharray={SHUTTER_CIRCUMFERENCE}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                </svg>
                <span
                  className={`transition-all duration-150 ${
                    isRecording
                      ? 'h-7 w-7 rounded-lg bg-red-500'
                      : 'h-14 w-14 rounded-full bg-white'
                  }`}
                />
              </button>

              {/* Right Mode Label */}
              <div className="flex flex-col items-end justify-self-end text-right">
                <span className="text-[11px] font-bold tracking-wider text-stone-100">STORY</span>
                <span className="text-[10px] text-stone-300/80">9:16 Live</span>
              </div>
            </div>
          </footer>
        ) : null}
      </div>
    </div>
  );
};
