/**
 * Root React 19 Application (Bibel §2, DEC-002)
 *
 * Strictly DOM-UI layer:
 * - Mounts the fullscreen `<canvas>` once inside an isolated container and
 *   bootstraps the Vanilla-TS `EngineAppController`.
 * - Subscribes to Zustand state (`useAppStore`) updated at low cadence.
 * - Renders responsive `PhoneFrame` (portrait 100dvh full-bleed, widescreen
 *   SVG smartphone chassis + blurred side wings), `ViewfinderHud`, Start/Demo/Loading/Error
 *   screens, iOS 13+ Gyro explanation modal, SettingsDrawer, DebugOverlay (?debug=1),
 *   StoryEditorModal, and StoryArchiveModal.
 */

import React, { Suspense, useCallback, useEffect, useRef } from 'react';
import { EngineAppController } from '../engine/appController';
import type { QualityTier } from '../engine/sceneManifest';
import {
  exportStoryForWhatsApp,
  listAllStories,
  PREINSTALLED_DEMO_STORY,
} from '../media/storyStore';
import type { DialogChoice } from '../game/dialogRuntime';
import { useAppStore } from './store';
import { PhoneFrame } from './components/PhoneFrame';
import { ViewfinderHud } from './components/ViewfinderHud';
import { LoadingScreen } from './components/LoadingScreen';
import { ErrorScreen } from './components/ErrorScreen';
import { StartOverlay } from './components/StartOverlay';
import { DemoEndOverlay } from './components/DemoEndOverlay';
import { GyroPermissionModal } from './components/GyroPermissionModal';

const SettingsDrawer = React.lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer })),
);
const DebugOverlay = React.lazy(() =>
  import('./components/DebugOverlay').then((m) => ({ default: m.DebugOverlay })),
);
const StoryEditorModal = React.lazy(() =>
  import('./components/StoryEditorModal').then((m) => ({ default: m.StoryEditorModal })),
);
const StoryArchiveModal = React.lazy(() =>
  import('./components/StoryArchiveModal').then((m) => ({ default: m.StoryArchiveModal })),
);

export const App: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const controllerRef = useRef<EngineAppController | null>(null);

  const phase = useAppStore((s) => s.phase);
  const manifest = useAppStore((s) => s.manifest);
  const backend = useAppStore((s) => s.backend);
  const loadProgress = useAppStore((s) => s.loadProgress);
  const error = useAppStore((s) => s.error);
  const showGyroModal = useAppStore((s) => s.showGyroModal);
  const showSettings = useAppStore((s) => s.showSettings);
  const pointerLockActive = useAppStore((s) => s.pointerLockActive);
  const editorRecording = useAppStore((s) => s.editorRecording);
  const archiveOpen = useAppStore((s) => s.archiveOpen);
  const archiveStories = useAppStore((s) => s.archiveStories);

  const refreshArchiveStories = useCallback(async () => {
    try {
      const stories = await listAllStories();
      useAppStore.getState().setArchiveStories(stories);
    } catch (err) {
      console.warn('[App] Could not list local stories:', err);
    }
  }, []);

  // Load saved stories & initialize Vanilla-TS 3D Engine once on mount
  useEffect(() => {
    void refreshArchiveStories();

    const canvas = canvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    let activeController: EngineAppController | null = null;
    const params = new URLSearchParams(window.location.search);
    const autoStart = params.get('autostart') === '1';
    const captureDemo = params.get('captureDemo') === '1';

    // Defer engine creation by one microtask so React StrictMode's synchronous
    // dev mount->cleanup->remount cancels before allocating WebGL/WebGPU or fetching (Review N4).
    queueMicrotask(() => {
      if (cancelled) return;

      const controller = new EngineAppController(canvas, {
        onLoadProgress: (progress) => {
          if (cancelled) return;
          useAppStore.getState().setLoadProgress(progress);
        },
        onSceneReady: (sceneManifest, initialTier, activeBackend) => {
          if (cancelled) return;
          const store = useAppStore.getState();
          store.setSceneReady(sceneManifest, initialTier, activeBackend);
          controller.setReduceMotion(store.reduceMotion);

          if (captureDemo) {
            store.setPhase('demo');
          } else if (autoStart) {
            controller.startFreePlay();
            store.setPhase('playing');
          }
        },
        onFatalError: (title, message, kind) => {
          if (cancelled) return;
          useAppStore.getState().setError({ title, message, kind });
        },
        onGyroStatusChange: (status) => {
          if (cancelled) return;
          useAppStore.getState().setGyroStatus(status);
        },
        onPointerLockChange: (locked) => {
          if (cancelled) return;
          useAppStore.getState().setPointerLockActive(locked);
        },
        onFocusedNpcChange: (npc) => {
          if (cancelled) return;
          useAppStore.getState().setFocusedNpc(npc);
        },
        onDialogueChange: (dialogue) => {
          if (cancelled) return;
          useAppStore.getState().setActiveDialogue(dialogue);
        },
        onSubtitleChange: (speaker, text) => {
          if (cancelled) return;
          useAppStore.getState().setSubtitle(speaker, text);
        },
        onDemoVisualsChange: (stickerTop, endCardText, progress) => {
          if (cancelled) return;
          useAppStore.getState().setDemoVisuals(stickerTop, endCardText, progress);
        },
        onDemoComplete: () => {
          if (cancelled) return;
          useAppStore.getState().setPhase('demo-end');
        },
        onRecordingProgress: (elapsedSec, ratio) => {
          if (cancelled) return;
          useAppStore.getState().setRecordingState(true, elapsedSec, ratio);
        },
        onRecordingFinished: (result) => {
          if (cancelled) return;
          const store = useAppStore.getState();
          store.setRecordingState(false, 0, 0);
          store.setEditorRecording(result);
          controller.pauseForMenu();
        },
        onRecordingError: (message) => {
          if (cancelled) return;
          const store = useAppStore.getState();
          store.setRecordingState(false, 0, 0);
          store.setRecordingError(message);
        },
        onDebugTelemetry: (telemetry) => {
          if (cancelled) return;
          useAppStore.getState().setDebugTelemetry(telemetry);
        },
        onQualityTierChange: (tier, manualOverride) => {
          if (cancelled) return;
          useAppStore.getState().setQualityTier(tier, manualOverride);
        },
      });

      activeController = controller;
      controllerRef.current = controller;
      void controller.init();
    });

    return () => {
      cancelled = true;
      if (activeController) {
        activeController.dispose();
        if (controllerRef.current === activeController) {
          controllerRef.current = null;
        }
        activeController = null;
      }
    };
  }, [refreshArchiveStories]);

  const enterFreePlayNow = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    controller.startFreePlay();
    useAppStore.getState().setPhase('playing');
  }, []);

  const handleStartPlay = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (controller.needsIosGyroPrompt()) {
      useAppStore.getState().setShowGyroModal(true);
      return;
    }
    enterFreePlayNow();
  }, [enterFreePlayNow]);

  const handleAcceptGyro = useCallback(async () => {
    const controller = controllerRef.current;
    useAppStore.getState().setShowGyroModal(false);
    if (!controller) return;
    try {
      await controller.requestGyroPermission();
    } catch (err) {
      console.warn('[App] Gyro permission request failed:', err);
    } finally {
      enterFreePlayNow();
    }
  }, [enterFreePlayNow]);

  const handleDeclineGyro = useCallback(() => {
    const controller = controllerRef.current;
    useAppStore.getState().setShowGyroModal(false);
    if (!controller) return;
    controller.declineGyroPermission();
    enterFreePlayNow();
  }, [enterFreePlayNow]);

  const handleStartDemo = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    useAppStore.getState().setPhase('demo');
    controller.startDemoClip();
  }, []);

  const handleOpenIntro = useCallback(() => {
    controllerRef.current?.pauseForMenu();
    useAppStore.getState().setPhase('start');
  }, []);

  const handleToggleMute = useCallback(() => {
    const controller = controllerRef.current;
    if (!controller) return;
    const muted = controller.toggleMute();
    useAppStore.getState().setMuted(muted);
  }, []);

  const handleSetZoom = useCallback((z: 1 | 2) => {
    controllerRef.current?.setZoom(z);
    useAppStore.getState().setZoomLevel(z);
  }, []);

  const handleToggleReduceMotion = useCallback((val: boolean) => {
    controllerRef.current?.setReduceMotion(val);
    useAppStore.getState().setReduceMotion(val);
  }, []);

  const handleSelectQuality = useCallback((tier: QualityTier | 'auto') => {
    controllerRef.current?.setQualityTier(tier);
  }, []);

  const handleInteractNpc = useCallback(() => {
    controllerRef.current?.openFocusedNpcDialogue();
  }, []);

  const handleSelectDialogueChoice = useCallback((choice: DialogChoice) => {
    controllerRef.current?.selectDialogueChoice(choice);
  }, []);

  const handleCloseDialogue = useCallback(() => {
    controllerRef.current?.closeDialogue();
    controllerRef.current?.focusCanvas();
  }, []);

  const handleToggleGyro = useCallback((enabled: boolean) => {
    const controller = controllerRef.current;
    if (!controller) return;
    if (enabled && controller.needsIosGyroPrompt()) {
      useAppStore.getState().setShowSettings(false);
      useAppStore.getState().setShowGyroModal(true);
      return;
    }
    void controller.setGyroEnabled(enabled).catch((err) => {
      console.warn('[App] Gyro toggle failed:', err);
    });
  }, []);

  const handleRecenterGyro = useCallback(() => {
    controllerRef.current?.recenterGyro();
  }, []);

  const handleTogglePointerLock = useCallback(() => {
    controllerRef.current?.togglePointerLock();
  }, []);

  const handleToggleShutter = useCallback(async () => {
    const controller = controllerRef.current;
    if (!controller) return;
    try {
      const started = await controller.toggleRecording();
      if (started) {
        useAppStore.getState().setRecordingState(true, 0, 0);
      }
    } catch (err) {
      const store = useAppStore.getState();
      store.setRecordingState(false, 0, 0);
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Die Videoaufnahme konnte in diesem Browser nicht gestartet werden.';
      store.setRecordingError(message);
      console.warn('[App] Recording toggle failed:', err);
    }
  }, []);

  const handleOpenArchive = useCallback(() => {
    controllerRef.current?.pauseForMenu();
    void refreshArchiveStories();
    useAppStore.getState().setArchiveOpen(true);
  }, [refreshArchiveStories]);

  const handleCloseArchive = useCallback(() => {
    useAppStore.getState().setArchiveOpen(false);
    if (useAppStore.getState().phase === 'playing') {
      controllerRef.current?.startFreePlay();
    }
  }, []);

  const handleCloseEditor = useCallback(() => {
    useAppStore.getState().setEditorRecording(null);
    if (useAppStore.getState().phase === 'playing') {
      controllerRef.current?.startFreePlay();
    }
  }, []);

  const handleRetryError = useCallback(() => {
    window.location.reload();
  }, []);

  const handleExportDemoWhatsApp = useCallback(async () => {
    try {
      await exportStoryForWhatsApp(PREINSTALLED_DEMO_STORY);
    } catch (err) {
      const message =
        err instanceof Error && err.message
          ? err.message
          : 'Die Beispiel-Story konnte nicht exportiert werden.';
      useAppStore.getState().setRecordingError(message);
      console.warn('[App] Demo WhatsApp export failed:', err);
    }
  }, []);

  return (
    <div
      className="relative h-dvh w-screen overflow-hidden bg-[#121110] text-stone-100 select-none"
      data-phase={phase}
      data-backend={backend}
      data-testid="app-root"
    >
      {/* Isolated Fullscreen 3D Canvas — Never unmounted by UI state transitions */}
      <div className="fixed inset-0 z-0">
        <canvas
          ref={canvasRef}
          id="world-canvas"
          tabIndex={0}
          className="block h-full w-full touch-none outline-none"
          aria-label="3D-Ansicht Hof am Brunnen"
        />
      </div>

      {/* Responsive Portrait 100dvh / Widescreen SVG Smartphone Frame + Blurred Wings */}
      <PhoneFrame
        showDesktopMouseToggle={phase === 'playing'}
        pointerLockActive={pointerLockActive}
        onTogglePointerLock={handleTogglePointerLock}
      >
        <ViewfinderHud
          onToggleMute={handleToggleMute}
          onOpenSettings={() => {
            controllerRef.current?.exitPointerLock();
            useAppStore.getState().setShowSettings(true);
          }}
          onOpenIntro={handleOpenIntro}
          onSetZoom={handleSetZoom}
          onInteractNpc={handleInteractNpc}
          onSelectDialogueChoice={handleSelectDialogueChoice}
          onCloseDialogue={handleCloseDialogue}
          onToggleShutter={() => void handleToggleShutter()}
          onOpenArchive={handleOpenArchive}
          onSkipDemo={
            typeof window !== 'undefined' &&
            new URLSearchParams(window.location.search).get('captureDemo') === '1'
              ? undefined
              : enterFreePlayNow
          }
        />

        {phase === 'loading' ? <LoadingScreen progress={loadProgress} /> : null}

        {phase === 'error' && error ? (
          <ErrorScreen error={error} onRetry={handleRetryError} />
        ) : null}

        {phase === 'start' ? (
          <StartOverlay
            manifest={manifest}
            onStartPlay={handleStartPlay}
            onStartDemo={handleStartDemo}
          />
        ) : null}

        {phase === 'demo-end' ? (
          <DemoEndOverlay
            onPlayNow={enterFreePlayNow}
            onExportWhatsApp={handleExportDemoWhatsApp}
            onReplay={handleStartDemo}
          />
        ) : null}

        {showGyroModal ? (
          <GyroPermissionModal
            onAccept={() => void handleAcceptGyro()}
            onDecline={handleDeclineGyro}
          />
        ) : null}

        <Suspense fallback={null}>
          {showSettings ? (
            <SettingsDrawer
              onClose={() => {
                useAppStore.getState().setShowSettings(false);
                if (useAppStore.getState().phase === 'playing') {
                  controllerRef.current?.focusCanvas();
                }
              }}
              onToggleReduceMotion={handleToggleReduceMotion}
              onSelectQuality={handleSelectQuality}
              onToggleGyro={handleToggleGyro}
              onRecenterGyro={handleRecenterGyro}
              hasGyroApi={controllerRef.current?.hasGyroApi() ?? true}
            />
          ) : null}

          {editorRecording ? (
            <StoryEditorModal
              recording={editorRecording}
              onClose={handleCloseEditor}
              onSaved={() => void refreshArchiveStories()}
            />
          ) : null}

          {archiveOpen ? (
            <StoryArchiveModal
              stories={archiveStories}
              onClose={handleCloseArchive}
              onRefreshStories={refreshArchiveStories}
              onFallbackLiveDemo={handleStartDemo}
            />
          ) : null}
        </Suspense>
      </PhoneFrame>

      {/* Optional Engine Debug Overlay (?debug=1) */}
      <Suspense fallback={null}>
        <DebugOverlay onSelectQuality={handleSelectQuality} />
      </Suspense>
    </div>
  );
};
