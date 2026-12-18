/**
 * Collapsible 0-EUR Google AI Pro Film-Studio Drawer for ostern-live.de.
 *
 * Lets the creator upgrade the 54-second 1080p brand film step-by-step at 0 EUR:
 *  - Copy ready-to-paste Google Flow / Veo 3.1 prompts (with native ambient audio
 *    directions and "No background music") for all 5 scenes
 *  - Import real MP4/MOV clips directly from Google Flow
 *  - Generate free-tier German studio voiceover via Gemini 3.8 Flash TTS (or upload WAV/MP3)
 *  - Copy MusicFX prompt or upload a custom instrumental track
 *  - Click "Master-Film jetzt schneiden" to re-render the 1080p MP4 on the server
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BRAND_SCENES,
  MUSIC_FX_PROMPT,
  STUDIO_CLIP_SLOTS,
  VOICEOVER_DIRECTION_GERMAN,
  formatBrandTimecode,
  type BrandAudioSlotId,
  type BrandClipSlotId,
} from '../studio/brandFilm';

export type StudioSlotId = BrandClipSlotId | BrandAudioSlotId;

export interface StudioSlotStatus {
  slotId: StudioSlotId;
  hasCustomFile: boolean;
  sourceKind: 'default' | 'uploaded' | 'generated';
  fileName: string | null;
  durationSec: number | null;
  updatedAt: string | null;
}

export interface StudioStatusPayload {
  isRendering: boolean;
  hasGeminiKey: boolean;
  master: {
    exists: boolean;
    url: string;
    vttUrl: string;
    version: number;
    durationSec: number;
    sizeBytes: number;
    updatedAt: string | null;
  };
  slots: Record<StudioSlotId, StudioSlotStatus>;
}

interface FilmStudioDrawerProps {
  status: StudioStatusPayload | null;
  onStatusUpdated: (next: StudioStatusPayload) => void;
}

export const FilmStudioDrawer: React.FC<FilmStudioDrawerProps> = ({
  status,
  onStatusUpdated,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [uploadingSlot, setUploadingSlot] = useState<StudioSlotId | null>(null);
  const [isGeneratingVoice, setIsGeneratingVoice] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'error'; text: string } | null>(
    null,
  );

  const fileInputsRef = useRef<Record<string, HTMLInputElement | null>>({});
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
        copyTimerRef.current = null;
      }
    };
  }, []);

  const customClipCount = useMemo(() => {
    if (!status) return 0;
    return STUDIO_CLIP_SLOTS.filter((s) => status.slots[s.slotId]?.hasCustomFile).length;
  }, [status]);

  const fullVoiceoverScript = useMemo(() => {
    const lines = BRAND_SCENES.map(
      (s) =>
        `[${formatBrandTimecode(s.voiceStartSec)} – ${formatBrandTimecode(s.voiceEndSec)}] ${s.chapterTitle}\n${s.voiceoverText}`,
    );
    return `Regieanweisung:\n${VOICEOVER_DIRECTION_GERMAN}\n\n${lines.join('\n\n')}`;
  }, []);

  const copyText = async (id: string, text: string) => {
    let ok = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }

    if (!ok) {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2200);
    } else {
      setFeedback({
        kind: 'error',
        text: 'Zwischenablage nicht verfügbar – bitte Text manuell markieren.',
      });
    }
  };

  const handleUploadFile = async (slotId: StudioSlotId, file: File) => {
    setUploadingSlot(slotId);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`/api/studio/upload/${slotId}`, {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Upload fehlgeschlagen.');
      }
      if (data.status) onStatusUpdated(data.status);
      setFeedback({
        kind: 'ok',
        text: `„${file.name}“ gespeichert. Klicke unten auf „Master-Film jetzt schneiden“, um die neue Version zu rendern.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Upload fehlgeschlagen.',
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleResetSlot = async (slotId: StudioSlotId) => {
    setUploadingSlot(slotId);
    setFeedback(null);
    try {
      const res = await fetch(`/api/studio/upload/${slotId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Zurücksetzen fehlgeschlagen.');
      if (data.status) onStatusUpdated(data.status);
      setFeedback({
        kind: 'ok',
        text: 'Slot auf Standard zurückgesetzt.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Zurücksetzen fehlgeschlagen.',
      });
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleGenerateVoiceover = async () => {
    setIsGeneratingVoice(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/studio/generate-voiceover', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Stimm-Erzeugung fehlgeschlagen.');
      }
      if (data.status) onStatusUpdated(data.status);
      setFeedback({
        kind: 'ok',
        text: 'Deutsche Studio-Stimme per Gemini TTS erzeugt. Klicke auf „Master-Film jetzt schneiden“, um sie einzumischen.',
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Stimm-Erzeugung fehlgeschlagen.',
      });
    } finally {
      setIsGeneratingVoice(false);
    }
  };

  const handleRenderMaster = async () => {
    setIsRendering(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/studio/render', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Schnitt fehlgeschlagen.');
      }
      if (data.status) onStatusUpdated(data.status);
      setFeedback({
        kind: 'ok',
        text: `Neuer 1080p-Master-Film (${Number(data.durationSec ?? 54).toFixed(0)} s) fertig geschnitten und im Player geladen.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Master-Schnitt fehlgeschlagen.',
      });
    } finally {
      setIsRendering(false);
    }
  };

  const voiceSlot = status?.slots.voiceover;
  const musicSlot = status?.slots.music;

  return (
    <div className="mt-5 rounded-xl border border-[#CFC3B4]/16 bg-[#131210]">
      {/* Collapsed / Expanded Header Bar */}
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-[#191714]"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
            <span className="font-mono text-xs text-[#D6B68A]">AI-PRO FILM-STUDIO</span>
            <span className="text-sm font-semibold text-[#F6F3EE]">
              Echte Google-Flow-Videos &amp; Stimme einbinden (0 € Workflow)
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#9E9386]">
            {customClipCount} / 5 eigene Flow-Clips importiert ·{' '}
            {voiceSlot?.hasCustomFile ? 'Studio-Stimme aktiv' : 'Stimme optional hinzufügen'} ·
            Automatischer 1080p-Masterschnitt
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFC3B4]/20 px-3 py-1.5 text-xs font-medium text-[#F6F3EE] whitespace-nowrap">
          <span>{isOpen ? 'Schließen' : 'Studio öffnen'}</span>
          <svg
            className={`h-3.5 w-3.5 fill-none stroke-current transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
          </svg>
        </span>
      </button>

      {isOpen && (
        <div className="border-t border-[#CFC3B4]/14 px-4 pb-5 pt-4 sm:px-5">
          {/* Concise 3-Step 0-EUR AI Pro Workflow Strip */}
          <div className="grid gap-4 border-b border-[#CFC3B4]/12 pb-5 md:grid-cols-3">
            <div>
              <p className="font-mono text-[11px] text-[#D6B68A]">01 · GOOGLE FLOW (AI PRO)</p>
              <p className="mt-1 text-xs leading-relaxed text-[#CFC3B4]">
                Öffne <strong className="font-semibold text-[#F6F3EE]">labs.google/flow</strong> mit
                deinem Google AI Pro Abo (1.000 Credits/Monat), kopiere die 5 Prompts und lade die
                16:9-MP4-Clips inkl. realistischem O-Ton herunter.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] text-[#D6B68A]">02 · STIMME &amp; MUSIK (0 €)</p>
              <p className="mt-1 text-xs leading-relaxed text-[#CFC3B4]">
                Erzeuge die deutsche Stimme direkt per kostenfreiem Gemini TTS oder lade eine
                eigene Aufnahme / MusicFX-Spur hoch.
              </p>
            </div>
            <div>
              <p className="font-mono text-[11px] text-[#D6B68A]">03 · STUDIO-MASTERSCHNITT</p>
              <p className="mt-1 text-xs leading-relaxed text-[#CFC3B4]">
                Ein Klick schneidet alle Clips nahtlos auf 54 s zusammen – inkl. Push-Einblendungen,
                Typografie und automatischer Karfreitags-Stille (18,8–21,4 s).
              </p>
            </div>
          </div>

          {/* 5 Clip Slots */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-sm font-bold text-[#F6F3EE]">
                5 Video-Sequenzen (Google Flow / Veo 3.1)
              </h3>
              <span className="text-xs text-[#9E9386]">
                Alle Prompts enthalten realistischen O-Ton ohne Hintergrundmusik
              </span>
            </div>

            <div className="mt-3 grid gap-3">
              {STUDIO_CLIP_SLOTS.map((slot) => {
                const slotState = status?.slots[slot.slotId];
                const isUploaded = Boolean(slotState?.hasCustomFile);
                const isBusy = uploadingSlot === slot.slotId;

                return (
                  <div
                    key={slot.slotId}
                    className="rounded-lg border border-[#CFC3B4]/14 bg-[#0D0C0B] p-3.5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="font-mono text-xs tabular-nums text-[#D6B68A]">
                            {slot.timestampLabel}
                          </span>
                          <span className="text-sm font-semibold text-[#F6F3EE]">
                            {slot.title}
                          </span>
                          <span className="text-xs text-[#9E9386]">
                            · {slot.flowDurationHint}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#9E9386]">
                          Status:{' '}
                          <span className={isUploaded ? 'text-[#D6B68A]' : 'text-[#CFC3B4]'}>
                            {isUploaded
                              ? `Eigener Flow-Clip (${slotState?.fileName}${
                                  slotState?.durationSec ? ` · ${slotState.durationSec}s` : ''
                                })`
                              : 'Standard-Kamerafahrt aktiv (jederzeit durch Flow-MP4 ersetzbar)'}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => copyText(slot.slotId, slot.flowPrompt)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#CFC3B4]/22 bg-[#171614] px-3 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A] whitespace-nowrap"
                        >
                          {copiedId === slot.slotId ? 'Prompt kopiert' : 'Flow-Prompt kopieren'}
                        </button>

                        <input
                          ref={(el) => {
                            fileInputsRef.current[slot.slotId] = el;
                          }}
                          type="file"
                          accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleUploadFile(slot.slotId, f);
                            e.target.value = '';
                          }}
                        />

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => fileInputsRef.current[slot.slotId]?.click()}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#F6F3EE] px-3 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E7DED1] disabled:opacity-50 whitespace-nowrap"
                        >
                          {isBusy ? 'Lädt …' : isUploaded ? 'MP4 ersetzen' : 'MP4 importieren'}
                        </button>

                        {isUploaded && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleResetSlot(slot.slotId)}
                            className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/16 px-2.5 text-xs text-[#9E9386] transition hover:border-[#CFC3B4]/35 hover:text-[#F6F3EE]"
                          >
                            Zurücksetzen
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="mt-2.5 border-t border-[#CFC3B4]/10 pt-2 font-mono text-[11px] leading-relaxed text-[#9E9386] line-clamp-2">
                      {slot.flowPrompt}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Audio Tracks (Voiceover & Music) */}
          <div className="mt-5 grid gap-3 md:grid-cols-2">
            {/* Voiceover Card */}
            <div className="rounded-lg border border-[#CFC3B4]/14 bg-[#0D0C0B] p-4">
              <p className="font-mono text-[11px] text-[#D6B68A]">SPRECHER-SPUR (DEUTSCH)</p>
              <h4 className="mt-1 font-display text-sm font-bold text-[#F6F3EE]">
                Studio-Voiceover (0 €)
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#9E9386]">
                Status:{' '}
                <span className={voiceSlot?.hasCustomFile ? 'text-[#D6B68A]' : 'text-[#CFC3B4]'}>
                  {voiceSlot?.hasCustomFile
                    ? voiceSlot.sourceKind === 'generated'
                      ? 'Per Gemini 3.8 Flash TTS erzeugt'
                      : `Eigene Aufnahme (${voiceSlot.fileName})`
                    : 'Noch keine Sprecher-Spur (Film läuft mit Untertiteln & Musik)'}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isGeneratingVoice}
                  onClick={() => void handleGenerateVoiceover()}
                  className="inline-flex h-8 items-center rounded-lg bg-[#D6B68A] px-3 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E2C79E] disabled:opacity-50 whitespace-nowrap"
                >
                  {isGeneratingVoice ? 'Erzeuge Stimme …' : 'Stimme per Gemini TTS (0 €)'}
                </button>

                <input
                  ref={(el) => {
                    fileInputsRef.current.voiceover = el;
                  }}
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadFile('voiceover', f);
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  disabled={uploadingSlot === 'voiceover'}
                  onClick={() => fileInputsRef.current.voiceover?.click()}
                  className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/22 px-3 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A] whitespace-nowrap"
                >
                  WAV/MP3 laden
                </button>

                <button
                  type="button"
                  onClick={() => copyText('script', fullVoiceoverScript)}
                  className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/16 px-2.5 text-xs text-[#CFC3B4] transition hover:text-[#F6F3EE] whitespace-nowrap"
                >
                  {copiedId === 'script' ? 'Skript kopiert' : 'Sprechertext kopieren'}
                </button>

                {voiceSlot?.hasCustomFile && (
                  <button
                    type="button"
                    onClick={() => void handleResetSlot('voiceover')}
                    className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/16 px-2.5 text-xs text-[#9E9386] hover:text-[#F6F3EE]"
                  >
                    Entfernen
                  </button>
                )}
              </div>
            </div>

            {/* Music Card */}
            <div className="rounded-lg border border-[#CFC3B4]/14 bg-[#0D0C0B] p-4">
              <p className="font-mono text-[11px] text-[#D6B68A]">MARKENFILM-MUSIK</p>
              <h4 className="mt-1 font-display text-sm font-bold text-[#F6F3EE]">
                Minimaler Score (App selbst bleibt ohne Musik)
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-[#9E9386]">
                Status:{' '}
                <span className={musicSlot?.hasCustomFile ? 'text-[#D6B68A]' : 'text-[#CFC3B4]'}>
                  {musicSlot?.hasCustomFile
                    ? `Eigene Musik (${musicSlot.fileName}) · Karfreitag 18,8–21,4 s automatisch stumm`
                    : 'Integrierter Studio-Piano-Score aktiv · Karfreitag 18,8–21,4 s stumm'}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => copyText('musicfx', MUSIC_FX_PROMPT)}
                  className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/22 bg-[#171614] px-3 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A] whitespace-nowrap"
                >
                  {copiedId === 'musicfx' ? 'Prompt kopiert' : 'MusicFX-Prompt kopieren'}
                </button>

                <input
                  ref={(el) => {
                    fileInputsRef.current.music = el;
                  }}
                  type="file"
                  accept="audio/*,.wav,.mp3,.m4a"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadFile('music', f);
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  disabled={uploadingSlot === 'music'}
                  onClick={() => fileInputsRef.current.music?.click()}
                  className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/22 px-3 text-xs font-medium text-[#F6F3EE] transition hover:border-[#D6B68A] whitespace-nowrap"
                >
                  Eigene Musik laden
                </button>

                {musicSlot?.hasCustomFile && (
                  <button
                    type="button"
                    onClick={() => void handleResetSlot('music')}
                    className="inline-flex h-8 items-center rounded-lg border border-[#CFC3B4]/16 px-2.5 text-xs text-[#9E9386] hover:text-[#F6F3EE]"
                  >
                    Standard-Score
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Feedback & Master Render Action */}
          {feedback && (
            <p
              role={feedback.kind === 'error' ? 'alert' : 'status'}
              className={`mt-4 text-xs font-medium ${
                feedback.kind === 'error' ? 'text-[#F0A882]' : 'text-[#D6B68A]'
              }`}
            >
              {feedback.text}
            </p>
          )}

          <div className="mt-4 flex flex-col items-start justify-between gap-3 border-t border-[#CFC3B4]/12 pt-4 sm:flex-row sm:items-center">
            <p className="text-xs text-[#9E9386]">
              Kein alter Demo-Ton enthalten · Export: 1920×1080 H.264 / AAC · 54 Sekunden
            </p>

            <button
              type="button"
              disabled={isRendering || Boolean(status?.isRendering)}
              onClick={() => void handleRenderMaster()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#F6F3EE] px-4 py-2.5 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E7DED1] disabled:opacity-50 whitespace-nowrap"
            >
              {isRendering || status?.isRendering ? (
                <span>Master-Film wird geschnitten (~45 s) …</span>
              ) : (
                <span>Master-Film jetzt schneiden (1080p MP4)</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
