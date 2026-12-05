/**
 * Zustand Store for React 19 DOM-UI (Bibel §2, DEC-002)
 *
 * Strictly UI state — zero Three.js objects stored here.
 */

import { create } from 'zustand';
import type { AssetLoadProgress } from '../engine/assetLoader';
import type { DebugTelemetry } from '../engine/appController';
import type { ActiveBackend } from '../engine/renderer';
import type { QualityTier, SceneManifest } from '../engine/sceneManifest';
import type { ActiveDialogueState } from '../game/interaction';
import type { GyroStatus } from '../game/player';
import type { RawRecordingResult } from '../media/storyRecorder';
import type { NpcConfig, SavedStoryRecord } from '../types';

export type AppPhase = 'loading' | 'start' | 'playing' | 'demo' | 'demo-end' | 'error';
export type SubtitleSize = 'sm' | 'md' | 'lg';

export interface UiErrorState {
  title: string;
  message: string;
  kind: 'graphics' | 'load';
}

export interface AppUiState {
  phase: AppPhase;
  manifest: SceneManifest | null;
  backend: ActiveBackend;
  loadProgress: AssetLoadProgress;
  error: UiErrorState | null;

  // Controls, Motion, Subtitles & Quality
  reduceMotion: boolean;
  subtitlesEnabled: boolean;
  subtitleSize: SubtitleSize;
  qualityTier: QualityTier;
  manualQualityOverride: boolean;
  zoomLevel: 1 | 2;
  muted: boolean;
  gyroStatus: GyroStatus;
  showGyroModal: boolean;
  gyroNoticeKind: 'none' | 'denied' | 'blocked-iframe' | 'no-signal';
  pointerLockActive: boolean;
  showSettings: boolean;

  // Viewfinder HUD
  focusedNpc: NpcConfig | null;
  activeDialogue: ActiveDialogueState | null;
  subtitle: { speaker: string | null; text: string | null };
  demoStickerTop: string | null;
  demoEndCardText: string | null;
  demoProgress: number;

  // Recording, Editor & Archive
  isRecording: boolean;
  recElapsedSec: number;
  recRatio: number;
  recordingError: string | null;
  editorRecording: RawRecordingResult | null;
  archiveOpen: boolean;
  archiveStories: SavedStoryRecord[];

  // Debug Overlay (?debug=1)
  debugEnabled: boolean;
  debugTelemetry: DebugTelemetry | null;

  // Actions
  setPhase: (phase: AppPhase) => void;
  setLoadProgress: (p: AssetLoadProgress) => void;
  setSceneReady: (m: SceneManifest, tier: QualityTier, backend: ActiveBackend) => void;
  setError: (err: UiErrorState | null) => void;
  setReduceMotion: (val: boolean) => void;
  setSubtitlesEnabled: (enabled: boolean) => void;
  setSubtitleSize: (size: SubtitleSize) => void;
  setQualityTier: (tier: QualityTier, manual: boolean) => void;
  setZoomLevel: (z: 1 | 2) => void;
  setMuted: (m: boolean) => void;
  setGyroStatus: (st: GyroStatus) => void;
  setShowGyroModal: (open: boolean) => void;
  dismissGyroNotice: () => void;
  setPointerLockActive: (locked: boolean) => void;
  setShowSettings: (open: boolean) => void;
  setFocusedNpc: (npc: NpcConfig | null) => void;
  setActiveDialogue: (dlg: ActiveDialogueState | null) => void;
  setSubtitle: (speaker: string | null, text: string | null) => void;
  setDemoVisuals: (
    stickerTop: string | null,
    endCardText: string | null,
    progress?: number,
  ) => void;
  setRecordingState: (active: boolean, elapsedSec?: number, ratio?: number) => void;
  setRecordingError: (message: string | null) => void;
  dismissRecordingError: () => void;
  setEditorRecording: (rec: RawRecordingResult | null) => void;
  setArchiveOpen: (open: boolean) => void;
  setArchiveStories: (stories: SavedStoryRecord[]) => void;
  setDebugEnabled: (enabled: boolean) => void;
  setDebugTelemetry: (telemetry: DebugTelemetry) => void;
}

const prefersReducedMotionInitial =
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const debugParamInitial =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('debug') === '1';

function readStoredSubtitleEnabled(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const raw = window.localStorage.getItem('ostern_subtitles_enabled');
    if (raw === '0' || raw === 'false') return false;
    return true; // Default ON per Bibel §9
  } catch {
    return true;
  }
}

function readStoredSubtitleSize(): SubtitleSize {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return 'md';
    const raw = window.localStorage.getItem('ostern_subtitles_size');
    if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
    return 'md';
  } catch {
    return 'md';
  }
}

export const useAppStore = create<AppUiState>((set) => ({
  phase: 'loading',
  manifest: null,
  backend: 'WebGL2 (Fallback)',
  loadProgress: {
    phase: 'manifest',
    percent: 0,
    loadedBytes: 0,
    totalBytes: 0,
    message: 'Initialisiere 3D-Hof…',
  },
  error: null,

  reduceMotion: prefersReducedMotionInitial,
  subtitlesEnabled: readStoredSubtitleEnabled(),
  subtitleSize: readStoredSubtitleSize(),
  qualityTier: 'medium',
  manualQualityOverride: false,
  zoomLevel: 1,
  muted: false,
  gyroStatus: 'unknown',
  showGyroModal: false,
  gyroNoticeKind: 'none',
  pointerLockActive: false,
  showSettings: false,

  focusedNpc: null,
  activeDialogue: null,
  subtitle: { speaker: null, text: null },
  demoStickerTop: null,
  demoEndCardText: null,
  demoProgress: 0,

  isRecording: false,
  recElapsedSec: 0,
  recRatio: 0,
  recordingError: null,
  editorRecording: null,
  archiveOpen: false,
  archiveStories: [],

  debugEnabled: debugParamInitial,
  debugTelemetry: null,

  setPhase: (phase) => set({ phase }),
  setLoadProgress: (loadProgress) => set({ loadProgress }),
  setSceneReady: (manifest, qualityTier, backend) =>
    set((s) => ({
      manifest,
      qualityTier,
      backend,
      phase: s.phase === 'loading' ? 'start' : s.phase,
    })),
  setError: (error) => set({ error, phase: error ? 'error' : 'start' }),
  setReduceMotion: (reduceMotion) => set({ reduceMotion }),
  setSubtitlesEnabled: (subtitlesEnabled) => {
    try {
      window.localStorage?.setItem('ostern_subtitles_enabled', subtitlesEnabled ? '1' : '0');
    } catch {
      // ignore storage errors
    }
    set({ subtitlesEnabled });
  },
  setSubtitleSize: (subtitleSize) => {
    try {
      window.localStorage?.setItem('ostern_subtitles_size', subtitleSize);
    } catch {
      // ignore storage errors
    }
    set({ subtitleSize });
  },
  setQualityTier: (qualityTier, manualQualityOverride) =>
    set({ qualityTier, manualQualityOverride }),
  setZoomLevel: (zoomLevel) => set({ zoomLevel }),
  setMuted: (muted) => set({ muted }),
  setGyroStatus: (gyroStatus) =>
    set((s) => {
      if (gyroStatus === 'granted' || gyroStatus === 'off' || gyroStatus === 'listening') {
        return { gyroStatus, gyroNoticeKind: 'none' };
      }
      if (
        (gyroStatus === 'denied' ||
          gyroStatus === 'blocked-iframe' ||
          gyroStatus === 'no-signal') &&
        s.gyroStatus !== gyroStatus
      ) {
        return { gyroStatus, gyroNoticeKind: gyroStatus };
      }
      return { gyroStatus };
    }),
  setShowGyroModal: (showGyroModal) => set({ showGyroModal }),
  dismissGyroNotice: () => set({ gyroNoticeKind: 'none' }),
  setPointerLockActive: (pointerLockActive) => set({ pointerLockActive }),
  setShowSettings: (showSettings) => set({ showSettings }),
  setFocusedNpc: (focusedNpc) => set({ focusedNpc }),
  setActiveDialogue: (activeDialogue) => set({ activeDialogue }),
  setSubtitle: (speaker, text) => set({ subtitle: { speaker, text } }),
  setDemoVisuals: (demoStickerTop, demoEndCardText, progress = 0) =>
    set((s) => {
      const quantized = Math.round(Math.min(1, Math.max(0, progress)) * 200) / 200;
      if (
        s.demoStickerTop === demoStickerTop &&
        s.demoEndCardText === demoEndCardText &&
        s.demoProgress === quantized
      ) {
        return s;
      }
      return { demoStickerTop, demoEndCardText, demoProgress: quantized };
    }),
  setRecordingState: (isRecording, recElapsedSec = 0, recRatio = 0) =>
    set({
      isRecording,
      recElapsedSec,
      recRatio,
      ...(isRecording ? { recordingError: null } : {}),
    }),
  setRecordingError: (recordingError) => set({ recordingError }),
  dismissRecordingError: () => set({ recordingError: null }),
  setEditorRecording: (editorRecording) => set({ editorRecording }),
  setArchiveOpen: (archiveOpen) => set({ archiveOpen }),
  setArchiveStories: (archiveStories) => set({ archiveStories }),
  setDebugEnabled: (debugEnabled) => set({ debugEnabled }),
  setDebugTelemetry: (debugTelemetry) => set({ debugTelemetry }),
}));
