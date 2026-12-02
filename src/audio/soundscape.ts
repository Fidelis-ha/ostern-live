import * as THREE from 'three';
import { VoicesManifest, VoiceLineEntry, SubtitleCue } from '../types';
import { OVERHEAR_ZONES } from '../data/dialogues';

interface ZoneAudioNodes {
  ambient?: THREE.PositionalAudio;
  voiceSpeaker: THREE.PositionalAudio;
  analyser: AnalyserNode;
  timeData: Uint8Array<ArrayBuffer>;
  anchor: THREE.Object3D;
}

export class CourtyardSoundscape {
  public readonly listener: THREE.AudioListener;
  public readonly recordDestination: MediaStreamAudioDestinationNode;
  public manifest: VoicesManifest | null = null;
  public muted = false;

  private audioLoader = new THREE.AudioLoader();
  private bufferCache = new Map<string, AudioBuffer>();
  private zoneNodes = new Map<string, ZoneAudioNodes>();
  private globalMurmur?: THREE.Audio;
  private footstepBuffer?: AudioBuffer;
  private footstepAudio?: THREE.Audio;

  private initialized = false;
  private demoModeActive = false;
  private activeInterview = false;
  private overhearCooldowns = new Map<string, number>();
  private overhearCursor = new Map<string, number>();

  private currentSubtitle: { speaker: string; text: string; until: number } | null = null;
  public recordedSubtitleCues: SubtitleCue[] = [];
  private recordingStartAudioTime: number | null = null;

  private onSubtitleChange?: (speaker: string | null, text: string | null) => void;
  private onSpeakerTalking?: (speakerId: string | null) => void;

  constructor(camera: THREE.Camera) {
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    const ctx = this.listener.context;
    this.recordDestination = ctx.createMediaStreamDestination();
    // Route master AudioListener gain ALSO into MediaStreamDestination so MediaRecorder captures full 3D spatial mix!
    this.listener.gain.connect(this.recordDestination);
  }

  public setCallbacks(
    onSub: (speaker: string | null, text: string | null) => void,
    onTalk: (speakerId: string | null) => void,
  ) {
    this.onSubtitleChange = onSub;
    this.onSpeakerTalking = onTalk;
  }

  public async preloadManifest(): Promise<void> {
    const res = await fetch('/scenes/hof-am-brunnen/legacy/audio/voices/voices_manifest.json');
    this.manifest = (await res.json()) as VoicesManifest;
  }

  private loadBuffer(url: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(url);
    if (cached) return Promise.resolve(cached);
    return new Promise((resolve, reject) => {
      this.audioLoader.load(
        url,
        (buf) => {
          this.bufferCache.set(url, buf);
          resolve(buf);
        },
        undefined,
        (err) => reject(err),
      );
    });
  }

  public async unlockAndStartAmbient(scene: THREE.Scene): Promise<void> {
    const ctx = this.listener.context;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (this.initialized) return;
    this.initialized = true;

    // 1. Global bustling courtyard open-air murmur
    try {
      const murmurBuf = await this.loadBuffer('/scenes/hof-am-brunnen/legacy/audio/ambient/courtyard_murmur.mp3');
      this.globalMurmur = new THREE.Audio(this.listener);
      this.globalMurmur.setBuffer(murmurBuf);
      this.globalMurmur.setLoop(true);
      this.globalMurmur.setVolume(0.34);
      this.globalMurmur.play();
    } catch (e) {
      console.warn('Could not load courtyard_murmur.mp3', e);
    }

    // 2. Footstep sample
    try {
      this.footstepBuffer = await this.loadBuffer('/scenes/hof-am-brunnen/legacy/audio/ambient/footstep_earth.mp3');
      this.footstepAudio = new THREE.Audio(this.listener);
      this.footstepAudio.setBuffer(this.footstepBuffer);
      this.footstepAudio.setVolume(0.24);
    } catch {
      // ignore
    }

    // 3. Positional spatial ambient emitters + voice anchors in the 4 courtyard zones
    const spatialZones: Array<{
      zone: string;
      pos: THREE.Vector3;
      ambientUrl?: string;
      refDist: number;
      vol: number;
    }> = [
      {
        zone: 'WaterTrough',
        pos: new THREE.Vector3(1.15, 0.72, 4.15),
        ambientUrl: '/scenes/hof-am-brunnen/legacy/audio/ambient/water_spill_loop.mp3',
        refDist: 1.6,
        vol: 0.78,
      },
      {
        zone: 'CourtyardWell',
        pos: new THREE.Vector3(-0.15, 1.25, -1.85),
        ambientUrl: '/scenes/hof-am-brunnen/legacy/audio/ambient/chickens_goat_loop.mp3',
        refDist: 2.6,
        vol: 0.52,
      },
      {
        zone: 'CarpenterBench',
        pos: new THREE.Vector3(4.05, 1.05, -2.15),
        ambientUrl: '/scenes/hof-am-brunnen/legacy/audio/ambient/carpenter_work_loop.mp3',
        refDist: 2.4,
        vol: 0.68,
      },
      {
        zone: 'GrainCorner',
        pos: new THREE.Vector3(-3.65, 0.95, 1.25),
        refDist: 2.2,
        vol: 0.45,
      },
    ];

    for (const sz of spatialZones) {
      const anchor = new THREE.Object3D();
      anchor.name = `AudioAnchor_${sz.zone}`;
      anchor.position.copy(sz.pos);
      scene.add(anchor);

      const voiceSpeaker = new THREE.PositionalAudio(this.listener);
      voiceSpeaker.setRefDistance(2.4);
      voiceSpeaker.setMaxDistance(16.0);
      voiceSpeaker.setRolloffFactor(1.45);
      voiceSpeaker.setVolume(1.0);
      anchor.add(voiceSpeaker);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      voiceSpeaker.getOutput().connect(analyser);
      const timeData = new Uint8Array(analyser.fftSize);

      let ambientNode: THREE.PositionalAudio | undefined;
      if (sz.ambientUrl) {
        try {
          const abuf = await this.loadBuffer(sz.ambientUrl);
          ambientNode = new THREE.PositionalAudio(this.listener);
          ambientNode.setBuffer(abuf);
          ambientNode.setRefDistance(sz.refDist);
          ambientNode.setMaxDistance(15.0);
          ambientNode.setRolloffFactor(1.35);
          ambientNode.setLoop(true);
          ambientNode.setVolume(sz.vol);
          anchor.add(ambientNode);
          ambientNode.play();
        } catch (err) {
          console.warn('Ambient load error:', sz.ambientUrl, err);
        }
      }

      this.zoneNodes.set(sz.zone, { ambient: ambientNode, voiceSpeaker, analyser, timeData, anchor });
    }
  }

  /** Returns [0..1] live speech amplitude envelope for real-time lip-sync morphs! */
  public getActiveSpeechLevel(): number {
    if (!this.initialized) return 0;
    let maxRms = 0;
    for (const zn of this.zoneNodes.values()) {
      if (!zn.voiceSpeaker.isPlaying) continue;
      zn.analyser.getByteTimeDomainData(zn.timeData);
      let sumSq = 0;
      for (let i = 0; i < zn.timeData.length; i++) {
        const v = (zn.timeData[i] - 128) / 128;
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / zn.timeData.length);
      if (rms > maxRms) maxRms = rms;
    }
    return Math.min(1.0, maxRms * 4.2);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    this.listener.setMasterVolume(this.muted ? 0 : 1);
    return this.muted;
  }

  public playFootstep(): void {
    if (!this.initialized || this.muted || !this.footstepAudio || !this.footstepBuffer) return;
    if (this.footstepAudio.isPlaying) {
      this.footstepAudio.stop();
    }
    this.footstepAudio.setPlaybackRate(0.92 + Math.random() * 0.18);
    this.footstepAudio.play();
  }

  public setRecordingState(recording: boolean): void {
    if (recording) {
      this.recordedSubtitleCues = [];
      this.recordingStartAudioTime = this.listener.context.currentTime;
      // If a subtitle is already active when recording starts, include it from 0s!
      if (this.currentSubtitle) {
        const rem = Math.max(0.5, (this.currentSubtitle.until - performance.now()) / 1000);
        this.recordedSubtitleCues.push({
          startSec: 0,
          endSec: rem,
          speaker: this.currentSubtitle.speaker,
          text: this.currentSubtitle.text,
        });
      }
    } else {
      this.recordingStartAudioTime = null;
    }
  }

  public setInterviewMode(active: boolean): void {
    this.activeInterview = active;
  }

  public setDemoMode(active: boolean): void {
    this.demoModeActive = active;
    if (active) {
      this.stopAllZoneVoices();
    }
  }

  public stopAllZoneVoices(): void {
    for (const zn of this.zoneNodes.values()) {
      if (zn.voiceSpeaker.isPlaying) {
        zn.voiceSpeaker.stop();
      }
    }
    this.currentSubtitle = null;
    this.onSubtitleChange?.(null, null);
    this.onSpeakerTalking?.(null);
  }

  public async playVoiceLine(
    voiceId: string,
    options?: { overrideSubtitle?: boolean; volume?: number },
  ): Promise<VoiceLineEntry | null> {
    if (!this.manifest) return null;
    const entry = this.manifest.lines[voiceId];
    if (!entry) return null;

    if (!this.initialized) return entry;
    const ctx = this.listener.context;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    const buf = await this.loadBuffer(entry.file);
    const zNode = this.zoneNodes.get(entry.zone) ?? this.zoneNodes.get('WaterTrough');
    if (!zNode) return entry;

    if (zNode.voiceSpeaker.isPlaying) {
      zNode.voiceSpeaker.stop();
    }
    zNode.voiceSpeaker.setBuffer(buf);
    zNode.voiceSpeaker.setVolume(options?.volume ?? 1.05);
    zNode.voiceSpeaker.play();

    const showSub = options?.overrideSubtitle !== false;
    if (showSub) {
      const durMs = buf.duration * 1000;
      this.currentSubtitle = {
        speaker: entry.speakerLabel,
        text: entry.text,
        until: performance.now() + durMs + 250,
      };
      this.onSubtitleChange?.(entry.speakerLabel, entry.text);
      this.onSpeakerTalking?.(entry.speaker);

      if (this.recordingStartAudioTime !== null) {
        const startRel = Math.max(0, ctx.currentTime - this.recordingStartAudioTime);
        this.recordedSubtitleCues.push({
          startSec: startRel,
          endSec: startRel + buf.duration,
          speaker: entry.speakerLabel,
          text: entry.text,
        });
      }
    }

    return entry;
  }

  public update(playerPos: THREE.Vector3, nowMs: number): void {
    if (this.currentSubtitle && nowMs > this.currentSubtitle.until) {
      this.currentSubtitle = null;
      this.onSubtitleChange?.(null, null);
      this.onSpeakerTalking?.(null);
    }

    if (!this.initialized || this.demoModeActive || this.activeInterview || !this.manifest) {
      return;
    }

    // Find closest zone within trigger radius for natural passive eavesdropping ("Lauschen")
    let closestZone: (typeof OVERHEAR_ZONES)[0] | null = null;
    let closestDist = Infinity;
    for (const oz of OVERHEAR_ZONES) {
      const d = playerPos.distanceTo(oz.center);
      if (d < oz.triggerRadius && d < closestDist) {
        closestDist = d;
        closestZone = oz;
      }
    }

    if (!closestZone) {
      // Clear passive subtitle smoothly if player walked far away from all eavesdrop zones
      let minDistAny = Infinity;
      for (const oz of OVERHEAR_ZONES) {
        minDistAny = Math.min(minDistAny, playerPos.distanceTo(oz.center));
      }
      if (minDistAny > 5.2 && this.currentSubtitle) {
        this.stopAllZoneVoices();
      }
      return;
    }
    if (this.currentSubtitle) return; // Wait until current nearby phrase finishes

    const nextAllowed = this.overhearCooldowns.get(closestZone.zone) ?? 0;
    if (nowMs < nextAllowed) return;

    const idx = this.overhearCursor.get(closestZone.zone) ?? 0;
    const vid = closestZone.voiceIds[idx % closestZone.voiceIds.length];
    this.overhearCursor.set(closestZone.zone, idx + 1);

    const entry = this.manifest.lines[vid];
    const durSec = entry ? entry.duration : 6.0;
    this.overhearCooldowns.set(
      closestZone.zone,
      nowMs + (durSec + closestZone.pauseBetweenSec) * 1000,
    );

    void this.playVoiceLine(vid);
  }
}
