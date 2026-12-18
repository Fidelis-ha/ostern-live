/**
 * Synchronized Web Audio API playback engine for the ostern-live.de pitch video.
 * Plays authentic courtyard ambience loops (no pathos music per ART_BIBLE)
 * and real German character voice cues synchronized to the video playhead.
 */

import { parseSceneManifest } from '../engine/sceneManifest';
import {
  AMBIENT_TRACKS,
  PITCH_SCENE_ID,
  VOICE_CUES,
  computeAmbientDuckMultiplier,
  resolvePitchAudioFromManifest,
  type AmbientTrackSpec,
  type VoiceCue,
} from './timeline';

export class PitchVideoAudio {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGroupGain: GainNode | null = null;
  private mediaDest: MediaStreamAudioDestinationNode | null = null;

  private ambientTracks: readonly AmbientTrackSpec[] = AMBIENT_TRACKS;
  private voiceCues: readonly VoiceCue[] = VOICE_CUES;
  private ambientBuffers = new Map<string, AudioBuffer>();
  private voiceBuffers = new Map<string, AudioBuffer>();
  private activeSources: AudioBufferSourceNode[] = [];
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private muted = false;

  public async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 1;
        this.ambientGroupGain = this.ctx.createGain();
        this.ambientGroupGain.gain.value = 1;
        this.ambientGroupGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      const decodeUrl = async (url: string): Promise<AudioBuffer | null> => {
        try {
          const res = await fetch(url);
          if (!res.ok) return null;
          const arr = await res.arrayBuffer();
          if (!this.ctx) return null;
          return await this.ctx.decodeAudioData(arr);
        } catch {
          return null;
        }
      };

      try {
        const res = await fetch(`/scenes/${PITCH_SCENE_ID}/scene.json`);
        if (res.ok) {
          const manifest = parseSceneManifest(await res.json());
          const resolved = resolvePitchAudioFromManifest(manifest);
          this.ambientTracks = resolved.ambientTracks;
          this.voiceCues = resolved.voiceCues;
        }
      } catch {
        // Fallback to default manifest paths
      }

      await Promise.all([
        ...this.ambientTracks.map(async (track) => {
          const buf = await decodeUrl(track.audioUrl);
          if (buf) this.ambientBuffers.set(track.id, buf);
        }),
        ...this.voiceCues.map(async (cue) => {
          const buf = await decodeUrl(cue.audioUrl);
          if (buf) this.voiceBuffers.set(cue.id, buf);
        }),
      ]);

      this.loaded = true;
    })();

    return this.loadingPromise;
  }

  public getMediaStreamDestination(): MediaStreamAudioDestinationNode | null {
    if (!this.ctx || !this.masterGain) return null;
    if (!this.mediaDest) {
      this.mediaDest = this.ctx.createMediaStreamDestination();
      this.masterGain.connect(this.mediaDest);
    }
    return this.mediaDest;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.03);
    }
  }

  public stop(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeSources = [];
  }

  public async playFrom(offsetSec: number): Promise<void> {
    await this.ensureLoaded();
    if (!this.ctx || !this.masterGain || !this.ambientGroupGain) return;
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume().catch(() => {});
    }

    this.stop();
    const now = this.ctx.currentTime;
    const clampedOffset = Math.max(0, offsetSec);

    // Start ambient loops
    for (const track of this.ambientTracks) {
      const buf = this.ambientBuffers.get(track.id);
      if (!buf) continue;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = this.ctx.createGain();
      gain.gain.value = track.baseGain;
      src.connect(gain);
      gain.connect(this.ambientGroupGain);
      src.start(now, clampedOffset % Math.max(0.1, buf.duration));
      this.activeSources.push(src);
    }

    // Schedule voice cues relative to playhead offset
    for (const cue of this.voiceCues) {
      const buf = this.voiceBuffers.get(cue.id);
      if (!buf) continue;
      if (clampedOffset >= cue.endSec) continue;

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const gain = this.ctx.createGain();
      gain.gain.value = cue.gain;
      src.connect(gain);
      gain.connect(this.masterGain);

      if (clampedOffset <= cue.startSec) {
        const delay = cue.startSec - clampedOffset;
        const maxDur = Math.min(buf.duration, cue.endSec - cue.startSec);
        src.start(now + delay, 0, maxDur);
      } else {
        const skip = clampedOffset - cue.startSec;
        const remaining = Math.min(buf.duration - skip, cue.endSec - clampedOffset);
        if (remaining > 0.05) {
          src.start(now, skip, remaining);
        }
      }
      this.activeSources.push(src);
    }

    this.updateMixAtTime(clampedOffset);
  }

  public updateMixAtTime(timeSec: number): void {
    if (!this.ctx || !this.ambientGroupGain) return;
    const mult = computeAmbientDuckMultiplier(timeSec);
    this.ambientGroupGain.gain.setTargetAtTime(mult, this.ctx.currentTime, 0.08);
  }

  public dispose(): void {
    this.stop();
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
