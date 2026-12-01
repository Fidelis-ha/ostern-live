import * as THREE from 'three';

export type ControlMode = 'joystick' | 'camera';

export interface VoiceLineEntry {
  id: string;
  file: string;
  speaker: string;
  speakerLabel: string;
  voice: string;
  zone: string;
  rate: string;
  pitch: string;
  duration: number;
  text: string;
}

export interface VoicesManifest {
  generatedWith: string;
  replaceableHint: string;
  cast: Record<string, string>;
  lines: Record<string, VoiceLineEntry>;
}

export interface CharismaChoice {
  id: string;
  tag: string;
  playerLine: string;
  npcReplyVoiceId: string;
  targetSpeaker?: string;
  followUpChoices?: CharismaChoice[];
}

export interface NpcConfig {
  id: string;
  nodeName: string;
  displayName: string;
  zone: string;
  interactPrompt: string;
  position: THREE.Vector3;
  lookAtPlayerOnTalk: boolean;
  initialReactionVoiceId: string;
  choices: CharismaChoice[];
}

export interface OverhearLoopConfig {
  zone: string;
  center: THREE.Vector3;
  triggerRadius: number;
  voiceIds: string[];
  pauseBetweenSec: number;
}

export interface StoryOverlayElement {
  id: string;
  kind: 'text' | 'sticker';
  text: string;
  fontStyle: 'modern' | 'serif' | 'typewriter' | 'sticker';
  /** Normalized coordinates (0..1) inside the 9:16 frame */
  nx: number;
  ny: number;
  scale: number;
}

export interface SubtitleCue {
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}

export interface SavedStoryRecord {
  id: string;
  title: string;
  createdAt: number;
  durationSec: number;
  mimeType: string;
  blob?: Blob;
  preinstalledUrl?: string;
  isDemoStory?: boolean;
  thumbnailDataUrl?: string;
}
