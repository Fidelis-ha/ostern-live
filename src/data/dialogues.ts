import * as THREE from 'three';
import { NpcConfig, OverhearLoopConfig } from '../types';

export const OVERHEAR_ZONES: OverhearLoopConfig[] = [
  {
    zone: 'WaterTrough',
    center: new THREE.Vector3(0.35, 0, 4.15),
    triggerRadius: 4.3,
    voiceIds: ['trough_overhear_1', 'trough_overhear_2', 'trough_overhear_3'],
    pauseBetweenSec: 1.6,
  },
  {
    zone: 'CourtyardWell',
    center: new THREE.Vector3(-0.15, 0, -1.85),
    triggerRadius: 4.6,
    voiceIds: ['well_overhear_1', 'well_overhear_2', 'well_overhear_3'],
    pauseBetweenSec: 2.2,
  },
  {
    zone: 'CarpenterBench',
    center: new THREE.Vector3(3.85, 0, -2.15),
    triggerRadius: 4.2,
    voiceIds: ['carpenter_overhear_1'],
    pauseBetweenSec: 4.5,
  },
  {
    zone: 'GrainCorner',
    center: new THREE.Vector3(-3.55, 0, 1.25),
    triggerRadius: 4.0,
    voiceIds: ['grain_overhear_1'],
    pauseBetweenSec: 5.0,
  },
];

export const INTERACTIVE_NPCS: NpcConfig[] = [
  {
    id: 'NPC_Messenger',
    nodeName: 'NPC_Messenger',
    displayName: 'Botin & Mann am Steintrog',
    zone: 'WaterTrough',
    interactPrompt: 'Ansprechen / Filmen · Am Wassertrog',
    position: new THREE.Vector3(0.55, 0, 3.85),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'messenger_cam_react',
    choices: [
      {
        id: 'messenger_empathy',
        tag: 'Empathisch',
        playerLine: '„Ich höre dir zu. Erzähl mir genau, was passiert ist – ich halte das fest.“',
        npcReplyVoiceId: 'messenger_reply_empathy',
        targetSpeaker: 'NPC_Messenger',
        followUpChoices: [
          {
            id: 'ask_listener_pitcher',
            tag: 'An den Mann',
            playerLine: '„Dein Krug läuft über den Steinrand aus…“',
            npcReplyVoiceId: 'listener_reply_pitcher',
            targetSpeaker: 'NPC_Listener',
          },
        ],
      },
      {
        id: 'ask_listener_direct',
        tag: 'Ruhig fragen',
        playerLine: '„Dein Krug läuft aus… willst du ihn nicht aufheben?“',
        npcReplyVoiceId: 'listener_reply_pitcher',
        targetSpeaker: 'NPC_Listener',
        followUpChoices: [
          {
            id: 'messenger_after_pitcher',
            tag: 'Zur Botin',
            playerLine: '„Ich bleibe hier und höre euch zu. Was hast du am Grab gesehen?“',
            npcReplyVoiceId: 'messenger_reply_empathy',
            targetSpeaker: 'NPC_Messenger',
          },
        ],
      },
    ],
  },
  {
    id: 'NPC_Listener',
    nodeName: 'NPC_Listener',
    displayName: 'Erstarrter Mann am Trog',
    zone: 'WaterTrough',
    interactPrompt: 'Ansprechen / Filmen · Mann am Krug',
    position: new THREE.Vector3(-0.48, 0, 4.35),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'messenger_cam_react',
    choices: [
      {
        id: 'listener_pitcher_first',
        tag: 'Aufmerksam',
        playerLine: '„Dein Krug läuft aus…“',
        npcReplyVoiceId: 'listener_reply_pitcher',
        targetSpeaker: 'NPC_Listener',
        followUpChoices: [
          {
            id: 'messenger_followup',
            tag: 'Empathisch',
            playerLine: '„Ich höre dir zu. Erzähl mir genau, was draußen am Grab passiert ist.“',
            npcReplyVoiceId: 'messenger_reply_empathy',
            targetSpeaker: 'NPC_Messenger',
          },
        ],
      },
      {
        id: 'messenger_empathy_alt',
        tag: 'Empathisch',
        playerLine: '„Ich glaube euch. Erzählt mir, was gerade geschehen ist – ich halte das fest.“',
        npcReplyVoiceId: 'messenger_reply_empathy',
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
    position: new THREE.Vector3(-0.98, 0, -1.28),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'well_cam_react',
    choices: [
      {
        id: 'well_humor',
        tag: 'Humorvoll',
        playerLine: '„Ihr seid die Einzigen hier, die noch den Überblick behalten – das muss festgehalten werden!“',
        npcReplyVoiceId: 'well_reply_humor',
        targetSpeaker: 'NPC_Well_1',
      },
      {
        id: 'well_warm',
        tag: 'Herzlich',
        playerLine: '„Ich sammle echte Stimmen aus der Stadt. Euer Hof hat das beste Leben.“',
        npcReplyVoiceId: 'well_reply_warm',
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
    position: new THREE.Vector3(3.95, 0, -2.15),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'carpenter_cam_react',
    choices: [
      {
        id: 'carp_respect',
        tag: 'Respektvoll',
        playerLine: '„Starke Arbeit – ich bleibe aus dem Weg, zeig mir nur kurz, woran du arbeitest.“',
        npcReplyVoiceId: 'carpenter_reply_respect',
        targetSpeaker: 'NPC_Carpenter',
      },
      {
        id: 'carp_pragmatic',
        tag: 'Pragmatisch',
        playerLine: '„Ich halte dich keine Minute auf, ich wollte nur hören, was die Stadt heute bewegt.“',
        npcReplyVoiceId: 'carpenter_reply_pragmatic',
        targetSpeaker: 'NPC_Carpenter',
      },
    ],
  },
  {
    id: 'NPC_Grain',
    nodeName: 'NPC_Grain',
    displayName: 'Frau beim Getreidesortieren',
    zone: 'GrainCorner',
    interactPrompt: 'Ansprechen / Filmen · Getreideecke',
    position: new THREE.Vector3(-3.45, 0, 1.35),
    lookAtPlayerOnTalk: true,
    initialReactionVoiceId: 'grain_cam_react',
    choices: [
      {
        id: 'grain_kind',
        tag: 'Freundlich',
        playerLine: '„Ich schaue nur kurz zu – man sieht selten, wie viel Ruhe und Mühe im täglichen Brot steckt.“',
        npcReplyVoiceId: 'grain_reply_kind',
        targetSpeaker: 'NPC_Grain',
      },
    ],
  },
];
