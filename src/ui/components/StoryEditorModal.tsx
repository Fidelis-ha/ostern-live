/**
 * React 19 Story Editor Modal (Bibel §10)
 *
 * Full migration of the legacy DOM StoryEditorController:
 * - Video preview with draggable text & sticker overlays
 * - Font style switcher (Klar / Editorial / Notiz)
 * - Original audio & subtitle burn-in toggles
 * - Start/End trim sliders
 * - Local Story post (IndexedDB) & WhatsApp-Status export
 */

import React, { useEffect, useRef, useState } from 'react';
import { MapPin, X } from 'lucide-react';
import type { SavedStoryRecord, StoryOverlayElement } from '../../types';
import type { RawRecordingResult } from '../../media/storyRecorder';
import { burnOverlaysIntoVideo } from '../../media/videoBurnIn';
import { exportStoryForWhatsApp, saveUserStory } from '../../media/storyStore';
import { useModalA11y } from '../hooks/useModalA11y';

interface StoryEditorModalProps {
  recording: RawRecordingResult;
  onClose: () => void;
  onSaved: () => void;
}

const STICKER_PRESETS = [
  'Jerusalem · Hof am Brunnen',
  '08:14 Uhr · Sonntagmorgen',
  'Alle machen einfach weiter…',
  'Der Krug läuft einfach über.',
];

export const StoryEditorModal: React.FC<StoryEditorModalProps> = ({
  recording,
  onClose,
  onSaved,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [overlays, setOverlays] = useState<StoryOverlayElement[]>([
    {
      id: 'stk-initial',
      kind: 'sticker',
      text: 'Jerusalem · Hof am Brunnen',
      fontStyle: 'sticker',
      nx: 0.5,
      ny: 0.16,
      scale: 1.0,
    },
  ]);

  const [keepOriginalAudio, setKeepOriginalAudio] = useState(true);
  const [burnInSubtitles, setBurnInSubtitles] = useState(true);
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'text' | 'sticker'>('none');
  const [draftText, setDraftText] = useState('');
  const [selectedFont, setSelectedFont] = useState<'modern' | 'serif' | 'typewriter'>('modern');
  const [trimStartPct, setTrimStartPct] = useState(0);
  const [trimEndPct, setTrimEndPct] = useState(100);
  const [rendering, setRendering] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const dragIdRef = useRef<string | null>(null);
  const nextIdRef = useRef(1);

  useEffect(() => {
    const url = URL.createObjectURL(recording.blob);
    setVideoUrl(url);
    return () => {
      setVideoUrl(null);
      URL.revokeObjectURL(url);
    };
  }, [recording]);

  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoUrl) return;
    v.muted = !keepOriginalAudio;
    void v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => {});
    });
  }, [videoUrl, keepOriginalAudio]);

  const handleAddText = () => {
    const clean = draftText.trim();
    if (!clean) return;
    nextIdRef.current += 1;
    setOverlays((prev) => [
      ...prev,
      {
        id: `txt-${nextIdRef.current}`,
        kind: 'text',
        text: clean,
        fontStyle: selectedFont,
        nx: 0.5,
        ny: 0.52,
        scale: 1.0,
      },
    ]);
    setDraftText('');
    setActiveDrawer('none');
  };

  const handleAddSticker = (text: string) => {
    nextIdRef.current += 1;
    setOverlays((prev) => [
      ...prev,
      {
        id: `stk-${nextIdRef.current}`,
        kind: 'sticker',
        text,
        fontStyle: 'sticker',
        nx: 0.5,
        ny: 0.28 + (prev.length % 3) * 0.11,
        scale: 1.0,
      },
    ]);
    setActiveDrawer('none');
  };

  const handleOverlayPointerMove = (e: React.PointerEvent, id: string) => {
    if (dragIdRef.current !== id || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const nx = Math.min(0.9, Math.max(0.1, (e.clientX - rect.left) / rect.width));
    const ny = Math.min(0.86, Math.max(0.1, (e.clientY - rect.top) / rect.height));
    setOverlays((prev) => prev.map((o) => (o.id === id ? { ...o, nx, ny } : o)));
  };

  const finalizeStory = async (): Promise<SavedStoryRecord> => {
    setRendering(true);
    setSaveError(null);
    try {
      const startSec = (trimStartPct / 100) * recording.durationSec;
      const endSec = Math.max(startSec + 0.6, (trimEndPct / 100) * recording.durationSec);

      let finalBlob = recording.blob;
      let finalMime = recording.mimeType;

      try {
        const burned = await burnOverlaysIntoVideo({
          raw: recording,
          overlays,
          startSec,
          endSec,
          keepOriginalAudio,
          burnInSubtitles,
        });
        finalBlob = burned.blob;
        finalMime = burned.mimeType;
      } catch (err) {
        console.warn('[StoryEditor] Overlay burn fallback to raw clip:', err);
      }

      const now = new Date();
      const record: SavedStoryRecord = {
        id: `story-${now.getTime()}`,
        title: `Deine Story · ${now.toLocaleTimeString('de-DE', {
          hour: '2-digit',
          minute: '2-digit',
        })} Uhr`,
        createdAt: now.getTime(),
        durationSec: Number((endSec - startSec).toFixed(1)),
        mimeType: finalMime,
        blob: finalBlob,
        thumbnailDataUrl: recording.thumbnailDataUrl,
      };

      await saveUserStory(record);
      return record;
    } finally {
      setRendering(false);
    }
  };

  const handleSaveLocal = async () => {
    try {
      await finalizeStory();
      onSaved();
      onClose();
    } catch (err) {
      console.warn('[StoryEditor] Save local failed:', err);
      setSaveError('Die Story konnte nicht im Browser gespeichert werden.');
    }
  };

  const handleExportWhatsApp = async () => {
    try {
      const saved = await finalizeStory();
      await exportStoryForWhatsApp(saved);
      onSaved();
      onClose();
    } catch (err) {
      console.warn('[StoryEditor] Export WhatsApp failed:', err);
      setSaveError('Der Export für WhatsApp-Status konnte nicht abgeschlossen werden.');
    }
  };

  const t0 = ((trimStartPct / 100) * recording.durationSec).toFixed(1);
  const t1 = ((trimEndPct / 100) * recording.durationSec).toFixed(1);

  const dialogRef = useModalA11y({
    onClose: () => {
      if (!rendering) onClose();
    },
  });

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="pointer-events-auto absolute inset-0 z-50 flex flex-col justify-between bg-stone-950 outline-none"
      role="dialog"
      aria-modal="true"
      aria-label="Story-Editor"
      data-testid="story-editor"
    >
      {videoUrl ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={recording.thumbnailDataUrl || undefined}
          preload="metadata"
          playsInline
          loop
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}

      {/* Draggable Overlays Stage */}
      <div ref={stageRef} className="absolute inset-0 z-10 overflow-hidden">
        {overlays.map((ov) => (
          <div
            key={ov.id}
            onPointerDown={(e) => {
              e.stopPropagation();
              dragIdRef.current = ov.id;
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => handleOverlayPointerMove(e, ov.id)}
            onPointerUp={() => {
              dragIdRef.current = null;
            }}
            onDoubleClick={() => setOverlays((prev) => prev.filter((x) => x.id !== ov.id))}
            title="Ziehen zum Verschieben · Doppelklick zum Entfernen"
            className={`absolute max-w-[84%] cursor-grab rounded-xl px-3.5 py-2 text-center shadow-lg touch-none ${
              ov.kind === 'sticker'
                ? 'bg-white/92 text-xs font-bold text-stone-900'
                : ov.fontStyle === 'serif'
                  ? 'bg-stone-100/92 font-serif text-base italic text-stone-900'
                  : ov.fontStyle === 'typewriter'
                    ? 'bg-amber-200/95 font-mono text-sm font-bold text-stone-950'
                    : 'bg-stone-950/85 text-sm font-bold text-white'
            }`}
            style={{
              left: `${ov.nx * 100}%`,
              top: `${ov.ny * 100}%`,
              transform: `translate(-50%, -50%) scale(${ov.scale})`,
            }}
          >
            {ov.text}
          </div>
        ))}
      </div>

      {/* Top Tools */}
      <header className="relative z-20 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-3.5 pb-3 pt-[calc(env(safe-area-inset-top,0px)+32px)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Verwerfen"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-stone-950/75 text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveDrawer((d) => (d === 'text' ? 'none' : 'text'))}
            aria-label="Text hinzufügen"
            className={`h-9 rounded-full border px-3 text-xs font-bold cursor-pointer ${
              activeDrawer === 'text'
                ? 'border-white bg-white text-stone-950'
                : 'border-white/25 bg-stone-950/70 text-white'
            }`}
          >
            Aa
          </button>

          <button
            type="button"
            onClick={() => setActiveDrawer((d) => (d === 'sticker' ? 'none' : 'sticker'))}
            aria-label="Sticker hinzufügen"
            className={`flex h-9 w-9 items-center justify-center rounded-full border cursor-pointer ${
              activeDrawer === 'sticker'
                ? 'border-white bg-white text-stone-950'
                : 'border-white/25 bg-stone-950/70 text-white'
            }`}
          >
            <MapPin className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setKeepOriginalAudio((a) => !a)}
            className={`h-9 rounded-full border px-3 text-xs font-bold cursor-pointer ${
              keepOriginalAudio
                ? 'border-white bg-white text-stone-950'
                : 'border-white/25 bg-stone-950/70 text-white'
            }`}
          >
            {keepOriginalAudio ? 'TON' : 'STUMM'}
          </button>

          <button
            type="button"
            onClick={() => setBurnInSubtitles((b) => !b)}
            className={`h-9 rounded-full border px-3 text-xs font-bold cursor-pointer ${
              burnInSubtitles
                ? 'border-white bg-white text-stone-950'
                : 'border-white/25 bg-stone-950/70 text-white'
            }`}
          >
            CC
          </button>
        </div>
      </header>

      {/* Text / Sticker Drawer */}
      {activeDrawer === 'text' ? (
        <div className="relative z-20 mx-3.5 space-y-2.5 rounded-2xl border border-white/15 bg-stone-950/95 p-3.5">
          <input
            type="text"
            maxLength={90}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder="Dein Gedanke zur Szene…"
            className="w-full rounded-xl border border-white/20 bg-white/8 px-3 py-2 text-sm text-white placeholder:text-stone-400"
          />
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                ['modern', 'Klar'],
                ['serif', 'Editorial'],
                ['typewriter', 'Notiz'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setSelectedFont(val)}
                className={`rounded-lg border py-1.5 text-xs font-semibold cursor-pointer ${
                  selectedFont === val
                    ? 'border-amber-200 bg-amber-200 text-stone-950'
                    : 'border-white/20 text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={handleAddText}
            className="w-full rounded-xl bg-stone-100 py-2 text-xs font-bold text-stone-950 cursor-pointer"
          >
            Hinzufügen
          </button>
        </div>
      ) : null}

      {activeDrawer === 'sticker' ? (
        <div className="relative z-20 mx-3.5 space-y-2 rounded-2xl border border-white/15 bg-stone-950/95 p-3.5">
          {STICKER_PRESETS.map((stk) => (
            <button
              key={stk}
              type="button"
              onClick={() => handleAddSticker(stk)}
              className="w-full rounded-xl bg-white/92 px-3 py-2 text-left text-xs font-bold text-stone-900 cursor-pointer"
            >
              {stk}
            </button>
          ))}
        </div>
      ) : null}

      {/* Trim & Publish Footer */}
      <footer className="relative z-20 space-y-2.5 bg-gradient-to-t from-black/85 to-transparent px-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+18px)] pt-3">
        <div className="flex items-center gap-2 text-xs text-stone-300 tabular-nums">
          <span>Schnitt:</span>
          <input
            type="range"
            min={0}
            max={90}
            value={trimStartPct}
            onChange={(e) => {
              const next = Number(e.target.value);
              setTrimStartPct(next);
              if (trimEndPct <= next + 10) setTrimEndPct(Math.min(100, next + 10));
            }}
            aria-label="Startpunkt"
            className="flex-1 accent-amber-200"
          />
          <input
            type="range"
            min={10}
            max={100}
            value={trimEndPct}
            onChange={(e) => {
              const next = Number(e.target.value);
              setTrimEndPct(Math.max(trimStartPct + 10, next));
            }}
            aria-label="Endpunkt"
            className="flex-1 accent-amber-200"
          />
          <span>
            {t0}s – {t1}s
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={rendering}
            onClick={() => void handleSaveLocal()}
            className="rounded-xl bg-stone-100 px-3 py-3 text-xs font-bold text-stone-950 disabled:opacity-50 cursor-pointer"
          >
            Lokal posten
          </button>
          <button
            type="button"
            disabled={rendering}
            onClick={() => void handleExportWhatsApp()}
            className="rounded-xl bg-[#25d366] px-3 py-3 text-xs font-bold text-emerald-950 disabled:opacity-50 cursor-pointer"
          >
            WhatsApp-Status
          </button>
        </div>

        {rendering ? (
          <p className="text-center text-xs text-amber-200">
            Brenne Overlays ins 9:16-Video ein…
          </p>
        ) : null}

        {saveError ? (
          <p role="alert" className="text-center text-xs font-medium text-amber-200">
            {saveError}
          </p>
        ) : null}
      </footer>
    </div>
  );
};
