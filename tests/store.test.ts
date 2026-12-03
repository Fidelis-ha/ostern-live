import { beforeEach, describe, expect, it } from 'vitest';
import type { SceneManifest } from '../src/engine/sceneManifest';
import { useAppStore } from '../src/ui/store';

const manifest = {
  id: 'test-hof',
  title: 'Testhof',
} as unknown as SceneManifest;

beforeEach(() => {
  useAppStore.setState({
    phase: 'loading',
    manifest: null,
    error: null,
    gyroStatus: 'unknown',
    gyroNoticeKind: 'none',
    qualityTier: 'medium',
    manualQualityOverride: false,
    showGyroModal: false,
    showSettings: false,
    archiveOpen: false,
    isRecording: false,
    recElapsedSec: 0,
    recRatio: 0,
  });
});

describe('Zustand UI store transitions (React 19 migration)', () => {
  it('moves from loading to start on scene ready and never overrides an active phase', () => {
    useAppStore.getState().setSceneReady(manifest, 'high', 'WebGPU');
    expect(useAppStore.getState().phase).toBe('start');
    expect(useAppStore.getState().qualityTier).toBe('high');
    expect(useAppStore.getState().backend).toBe('WebGPU');
    expect(useAppStore.getState().manifest).toBe(manifest);

    useAppStore.getState().setPhase('playing');
    useAppStore.getState().setSceneReady(manifest, 'medium', 'WebGL2 (Fallback)');
    expect(useAppStore.getState().phase).toBe('playing');
    expect(useAppStore.getState().qualityTier).toBe('medium');
  });

  it('switches to the error phase and back to start on retry reset', () => {
    const error = { title: 'Fehler', message: 'Szene fehlt', kind: 'load' as const };
    useAppStore.getState().setError(error);
    expect(useAppStore.getState().phase).toBe('error');
    expect(useAppStore.getState().error).toEqual(error);

    useAppStore.getState().setError(null);
    expect(useAppStore.getState().phase).toBe('start');
    expect(useAppStore.getState().error).toBeNull();
  });

  it('shows a gyro notice once per failure and clears it on recovery', () => {
    useAppStore.getState().setGyroStatus('denied');
    expect(useAppStore.getState().gyroNoticeKind).toBe('denied');

    useAppStore.getState().dismissGyroNotice();
    expect(useAppStore.getState().gyroNoticeKind).toBe('none');

    // Repeating the same status must not nag the user again.
    useAppStore.getState().setGyroStatus('denied');
    expect(useAppStore.getState().gyroNoticeKind).toBe('none');

    useAppStore.getState().setGyroStatus('no-signal');
    expect(useAppStore.getState().gyroNoticeKind).toBe('no-signal');
    useAppStore.getState().setGyroStatus('granted');
    expect(useAppStore.getState().gyroNoticeKind).toBe('none');
  });

  it('tracks recording progress atomically', () => {
    useAppStore.getState().setRecordingState(true, 4.2, 0.21);
    expect(useAppStore.getState().isRecording).toBe(true);
    expect(useAppStore.getState().recElapsedSec).toBe(4.2);
    expect(useAppStore.getState().recRatio).toBe(0.21);

    useAppStore.getState().setRecordingState(false);
    expect(useAppStore.getState().isRecording).toBe(false);
    expect(useAppStore.getState().recElapsedSec).toBe(0);
    expect(useAppStore.getState().recRatio).toBe(0);
  });
});
