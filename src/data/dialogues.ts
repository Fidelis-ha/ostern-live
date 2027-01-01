import * as THREE from 'three';
import { NpcConfig, OverhearLoopConfig } from '../types';

/**
 * Fallback & metadata configuration aligned 1:1 with:
 * - `public/scenes/hof-am-brunnen/audio/voices/voices_manifest.json` (42 Gemini-TTS lines)
 * - `content/scenes/hof-am-brunnen/dialog.ink` (canonical Ink script)
 * - M2/M3 courtyard POI coordinates (runtime re-syncs exact world positions from GLB POIs)
 */
export const OVERHEAR_ZONES: OverhearLoopConfig[] = [
  {
    zone: 'WaterTrough',
    center: new THREE.Vector3(1.16, 0, 1.2),
    triggerRadius: 4.3,
    voiceIds: [
      'messenger_overhear_01',
      'listener_overhear_01',
      'messenger_overhear_02',
      'listener_overhear_02',
      'messenger_overhear_03',
    ],
    pauseBetweenSec: 1.6,
  },
  {
    zone: 'CourtyardWell',
    center: new THREE.Vector3(-0.3, 0, -5.6),
    triggerRadius: 4.6,
    voiceIds: [
      'well1_overhear_01',
      'well2_overhear_01',
      'well3_overhear_01',
      'well1_overhear_02',
    ],
    pauseBetweenSec: 2.2,
  },
  {
    zone: 'CarpenterBench',
    center: new THREE.Vector3(3.45, 0, -6.55),
    triggerRadius: 4.2,
    voiceIds: [
      'carpenter_overhear_01',
      'carpenter_overhear_02',
      'carpenter_overhear_03',
    ],
    pauseBetweenSec: 4.2,
  },
  {
    zone: 'GrainCorner',
    center: new THREE.Vector3(-2.8, 0, -0.65),
    triggerRadius: 4.0,
    voiceIds: [
      'grain_overhear_01',
      'grain_overhear_02',
      'grain_overhear_03',
    ],
    pauseBetweenSec: 4.8,
  },
];

export const INTERACTIVE_NPCS: NpcConfig[] = [
  {
    id: 'NPC_Messenger',
    nodeName: 'NPC_Messenger',
    displayName: 'Botin am Wassertrog',
    zone: 'WaterTrough',
    interactPrompt: 'Ansprechen / Filmen · Am Wassertrog',
    position: new THREE.Vector3(0.02, 0, 1.05),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'messenger_react_01',
    choices: [
      {
        id: 'messenger_empathy',
        tag: 'Empathisch',
        playerLine: '„Ich höre dir zu. Erzähl mir genau, was passiert ist – ich halte es fest.“',
        npcReplyVoiceId: 'messenger_reply_01',
        targetSpeaker: 'NPC_Messenger',
        followUpChoices: [
          {
            id: 'messenger_whats_next',
            tag: 'Nachfragen',
            playerLine: '„Und was machst du jetzt – wo gehst du hin?“',
            npcReplyVoiceId: 'messenger_reply_03',
            targetSpeaker: 'NPC_Messenger',
          },
          {
            id: 'ask_listener_pitcher',
            tag: 'An den Mann',
            playerLine: '„Dein Krug auf dem Steinrand – er läuft aus.“',
            npcReplyVoiceId: 'listener_reply_01',
            targetSpeaker: 'NPC_Listener',
          },
        ],
      },
      {
        id: 'messenger_device',
        tag: 'Auf das Gerät eingehen',
        playerLine: '„Das hier bewahrt diesen Augenblick. Was sollen andere sehen?“',
        npcReplyVoiceId: 'messenger_reply_02',
        targetSpeaker: 'NPC_Messenger',
        followUpChoices: [
          {
            id: 'ask_listener_after_device',
            tag: 'An den Mann',
            playerLine: '„Dein Krug auf dem Steinrand – er läuft aus.“',
            npcReplyVoiceId: 'listener_reply_01',
            targetSpeaker: 'NPC_Listener',
          },
        ],
      },
      {
        id: 'ask_listener_direct',
        tag: 'Zum Mann blicken',
        playerLine: '„Schau mal – sein Krug auf dem Rand läuft aus…“',
        npcReplyVoiceId: 'listener_reply_01',
        targetSpeaker: 'NPC_Listener',
      },
    ],
  },
  {
    id: 'NPC_Listener',
    nodeName: 'NPC_Listener',
    displayName: 'Mann am Wassertrog',
    zone: 'WaterTrough',
    interactPrompt: 'Ansprechen / Filmen · Mann am Krug',
    position: new THREE.Vector3(-0.88, 0, 1.9),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'listener_react_01',
    choices: [
      {
        id: 'listener_pitcher_first',
        tag: 'Aufmerksam',
        playerLine: '„Dein Krug auf dem Steinrand – er läuft aus.“',
        npcReplyVoiceId: 'listener_reply_01',
        targetSpeaker: 'NPC_Listener',
        followUpChoices: [
          {
            id: 'listener_why_not_important',
            tag: 'Leise nachfragen',
            playerLine: '„Warum ist es jetzt nicht mehr wichtig?“',
            npcReplyVoiceId: 'listener_reply_03',
            targetSpeaker: 'NPC_Listener',
          },
        ],
      },
      {
        id: 'listener_ask_still',
        tag: 'Ruhig fragen',
        playerLine: '„Was hat dich so still gemacht?“',
        npcReplyVoiceId: 'listener_reply_02',
        targetSpeaker: 'NPC_Listener',
        followUpChoices: [
          {
            id: 'listener_pitcher_after_friday',
            tag: 'Auf den Krug zeigen',
            playerLine: '„Dein Krug auf dem Rand läuft über…“',
            npcReplyVoiceId: 'listener_reply_01',
            targetSpeaker: 'NPC_Listener',
          },
        ],
      },
      {
        id: 'messenger_from_listener',
        tag: 'Zur Botin wenden',
        playerLine: '„Ich höre euch zu. Erzähl mir, was am Grab passiert ist.“',
        npcReplyVoiceId: 'messenger_reply_01',
        targetSpeaker: 'NPC_Messenger',
      },
    ],
  },
  {
    id: 'NPC_Well_1',
    nodeName: 'NPC_Well_1',
    displayName: 'Nachbarinnen am Brunnen',
    zone: 'CourtyardWell',
    interactPrompt: 'Ansprechen / Filmen · Am Brunnen',
    position: new THREE.Vector3(-1.42, 0, -5.35),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'well1_react_01',
    choices: [
      {
        id: 'well_humor',
        tag: 'Humorvoll',
        playerLine: '„Ihr habt hier als Einzige den Überblick – das muss man einfach festhalten.“',
        npcReplyVoiceId: 'well1_reply_01',
        targetSpeaker: 'NPC_Well_1',
      },
      {
        id: 'well_warm',
        tag: 'Herzlich',
        playerLine: '„Ich sammle Eindrücke aus der Stadt. Euer Hof wirkt heute erstaunlich lebendig.“',
        npcReplyVoiceId: 'well1_reply_02',
        targetSpeaker: 'NPC_Well_1',
      },
      {
        id: 'well_curious',
        tag: 'Neugierig',
        playerLine: '„Wisst ihr, was drüben am Wassertrog los ist? Die beiden wirken ganz anders.“',
        npcReplyVoiceId: 'well1_reply_03',
        targetSpeaker: 'NPC_Well_1',
      },
    ],
  },
  {
    id: 'NPC_Carpenter',
    nodeName: 'NPC_Carpenter',
    displayName: 'Handwerker an der Werkbank',
    zone: 'CarpenterBench',
    interactPrompt: 'Ansprechen / Filmen · Werkbank',
    position: new THREE.Vector3(4.12, 0, -6.45),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'carpenter_react_01',
    choices: [
      {
        id: 'carp_respect',
        tag: 'Respektvoll',
        playerLine: '„Entschuldige, ich geh einen Schritt zurück. Saubere Arbeit – ich schau dir nur kurz zu.“',
        npcReplyVoiceId: 'carpenter_reply_01',
        targetSpeaker: 'NPC_Carpenter',
      },
      {
        id: 'carp_pragmatic',
        tag: 'Pragmatisch',
        playerLine: '„Ich halte dich nicht auf. Merkst du heute etwas Besonderes in der Stadt?“',
        npcReplyVoiceId: 'carpenter_reply_02',
        targetSpeaker: 'NPC_Carpenter',
      },
      {
        id: 'carp_ask_listener',
        tag: 'Nachfragen',
        playerLine: '„Kennst du den Mann drüben am Trog? Er bewegt sich gar nicht mehr.“',
        npcReplyVoiceId: 'carpenter_reply_03',
        targetSpeaker: 'NPC_Carpenter',
      },
    ],
  },
  {
    id: 'NPC_Grain',
    nodeName: 'NPC_Grain',
    displayName: 'Frau beim Getreide',
    zone: 'GrainCorner',
    interactPrompt: 'Ansprechen / Filmen · Getreideecke',
    position: new THREE.Vector3(-2.6, 0, -1.18),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'grain_react_01',
    choices: [
      {
        id: 'grain_kind',
        tag: 'Freundlich',
        playerLine: '„Ich schaue nur still zu. Man sieht selten, wie viel Ruhe im täglichen Brot steckt.“',
        npcReplyVoiceId: 'grain_reply_01',
        targetSpeaker: 'NPC_Grain',
      },
      {
        id: 'grain_attentive',
        tag: 'Aufmerksam',
        playerLine: '„Du hast vorhin zum Trog geschaut. Was denkst du, was dort passiert ist?“',
        npcReplyVoiceId: 'grain_reply_02',
        targetSpeaker: 'NPC_Grain',
      },
    ],
  },
  {
    id: 'NPC_Passerby_1',
    nodeName: 'NPC_Passerby_1',
    displayName: 'Passant auf dem Hofweg',
    zone: 'CourtyardWell',
    interactPrompt: 'Ansprechen / Filmen · Im Hof',
    position: new THREE.Vector3(-2.35, 0, -2.85),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'passerby1_react_01',
    choices: [
      {
        id: 'passerby_charm',
        tag: 'Charmant',
        playerLine: '„Keine Sorge – ich halte nur fest, wie Jerusalem an diesem Morgen aussieht.“',
        npcReplyVoiceId: 'passerby1_reply_01',
        targetSpeaker: 'NPC_Passerby_1',
      },
      {
        id: 'passerby_ask',
        tag: 'Nachfragen',
        playerLine: '„Man hört am Tor seltsame Dinge heute Morgen – hast du etwas mitbekommen?“',
        npcReplyVoiceId: 'passerby1_reply_02',
        targetSpeaker: 'NPC_Passerby_1',
      },
    ],
  },
];
