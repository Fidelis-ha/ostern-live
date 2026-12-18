/**
 * NPC Interaction & Ink Dialogue Coordinator (Bibel §9)
 *
 * - Runs compiled Ink stories via `DialogRuntime` when `dialog.json` is provided by `scene.json`.
 * - Falls back transparently to legacy `INTERACTIVE_NPCS` when `dialog.json` is absent.
 * - Evaluates all line tags (`speaker`, `audio`, `anim`, `look`, `emotion`) and emits them to
 *   NPC facial/animation/look-at systems via `onLineDirective`.
 * - Supports multi-line Ink continuations cleanly and NEVER locks the player into a dead end:
 *   walking away (> 4.4 m) politely ends the conversation.
 */

import type { EngineClock } from '../engine/clock';
import type { CharismaChoice, NpcConfig } from '../types';
import type { CourtyardSoundscape } from './soundscape';
import {
  buildLegacyDialogLine,
  convertLegacyChoices,
  DialogRuntime,
  type DialogChoice,
  type DialogLine,
} from './dialogRuntime';

export interface ActiveDialogueState {
  npc: NpcConfig;
  choices: DialogChoice[];
  isClosingStep: boolean;
  /** Currently active spoken line metadata (speaker, anim, look, emotion). */
  currentLine: DialogLine | null;
  /** True when backed by compiled Ink `dialog.json`. */
  isInkBacked: boolean;
}

export class InteractionController {
  public activeDialogue: ActiveDialogueState | null = null;

  private legacyChoicesMap = new Map<string, CharismaChoice>();
  private pendingLineQueue: DialogLine[] = [];
  private nextQueuedLineAtSec = Infinity;
  private isInkSession = false;
  private voicePlaySeq = 0;

  constructor(
    private readonly soundscape: CourtyardSoundscape,
    private readonly dialogRuntime: DialogRuntime,
    private readonly clock: EngineClock,
    private readonly onDialogueChange: (state: ActiveDialogueState | null) => void,
    private readonly onLineDirective?: (line: DialogLine | null) => void,
  ) {}

  public openInterview(npc: NpcConfig): void {
    this.voicePlaySeq += 1;
    this.pendingLineQueue = [];
    this.nextQueuedLineAtSec = Infinity;
    this.legacyChoicesMap.clear();
    this.soundscape.setInterviewMode(true, npc.zone);

    // 1. Prefer compiled Ink dialog.json if loaded and knot exists
    if (this.dialogRuntime.isLoaded()) {
      const step = this.dialogRuntime.startNpcDialogue(npc.id);
      if (step) {
        this.isInkSession = true;
        this.applyInkStep(npc, step.lines, step.choices, step.isEnded);
        return;
      }
    }

    // 2. Graceful legacy fallback
    this.isInkSession = false;
    for (const ch of npc.choices) {
      this.legacyChoicesMap.set(ch.id, ch);
    }

    const manifestEntry = this.soundscape.manifest?.lines[npc.initialReactionVoiceId];
    const line = buildLegacyDialogLine({
      npc,
      voiceId: npc.initialReactionVoiceId,
      text: manifestEntry?.text,
      speakerId: manifestEntry?.speaker ?? npc.id,
      isReaction: true,
    });

    this.activeDialogue = {
      npc,
      choices: convertLegacyChoices(npc.choices),
      isClosingStep: false,
      currentLine: line,
      isInkBacked: false,
    };
    this.onDialogueChange(this.activeDialogue);
    this.playDialogLine(line, npc.zone);
  }

  public selectChoice(choice: DialogChoice): void {
    if (!this.activeDialogue) return;
    const npc = this.activeDialogue.npc;
    this.pendingLineQueue = [];
    this.nextQueuedLineAtSec = Infinity;

    if (this.isInkSession && this.dialogRuntime.isLoaded()) {
      const step = this.dialogRuntime.choose(choice.index);
      this.applyInkStep(npc, step.lines, step.choices, step.isEnded);
      return;
    }

    // Legacy fallback choice selection
    const legacy = this.legacyChoicesMap.get(choice.id);
    if (!legacy) {
      this.closeDialogue();
      return;
    }

    const manifestEntry = this.soundscape.manifest?.lines[legacy.npcReplyVoiceId];
    const line = buildLegacyDialogLine({
      npc,
      voiceId: legacy.npcReplyVoiceId,
      text: manifestEntry?.text,
      speakerId: legacy.targetSpeaker ?? manifestEntry?.speaker ?? npc.id,
      isReaction: false,
    });

    this.legacyChoicesMap.clear();
    if (legacy.followUpChoices && legacy.followUpChoices.length > 0) {
      for (const fch of legacy.followUpChoices) {
        this.legacyChoicesMap.set(fch.id, fch);
      }
      this.activeDialogue = {
        ...this.activeDialogue,
        choices: convertLegacyChoices(legacy.followUpChoices),
        isClosingStep: false,
        currentLine: line,
      };
    } else {
      this.activeDialogue = {
        ...this.activeDialogue,
        choices: [],
        isClosingStep: true,
        currentLine: line,
      };
    }

    this.onDialogueChange(this.activeDialogue);
    this.playDialogLine(line, npc.zone);
  }

  /** Advances multi-line Ink responses sequentially using `EngineClock`. */
  public update(): void {
    if (!this.activeDialogue || this.pendingLineQueue.length === 0) return;
    const nowSec = this.clock.now();
    if (nowSec >= this.nextQueuedLineAtSec) {
      const nextLine = this.pendingLineQueue.shift()!;
      this.activeDialogue = {
        ...this.activeDialogue,
        currentLine: nextLine,
      };
      this.onDialogueChange(this.activeDialogue);
      this.playDialogLine(nextLine, this.activeDialogue.npc.zone);
    }
  }

  /**
   * Politely ends the dialogue when the player walks away (> 4.4 m) from the NPC.
   * Restores ambient soundscape mix without harsh cutoffs or deadlocks.
   */
  public endPolitelyByWalkAway(): void {
    if (!this.activeDialogue) return;
    this.closeDialogue(true);
  }

  public closeDialogue(keepCurrentVoiceFading = false): void {
    if (!this.activeDialogue) return;
    this.voicePlaySeq += 1;
    this.pendingLineQueue = [];
    this.nextQueuedLineAtSec = Infinity;
    this.legacyChoicesMap.clear();
    this.activeDialogue = null;
    this.isInkSession = false;
    this.dialogRuntime.endSession();
    this.soundscape.setInterviewMode(false, null);
    if (!keepCurrentVoiceFading) {
      this.soundscape.stopAllZoneVoices?.();
    }
    this.onLineDirective?.(null);
    this.onDialogueChange(null);
  }

  private applyInkStep(
    npc: NpcConfig,
    lines: DialogLine[],
    choices: DialogChoice[],
    isEnded: boolean,
  ): void {
    const firstLine = lines[0] ?? null;
    if (lines.length > 1) {
      this.pendingLineQueue = lines.slice(1);
    }

    // If the choice ended immediately with no spoken reply (e.g. "[Ruhig nicken und weiterfilmen]"), close cleanly
    if (isEnded && lines.length === 0) {
      this.closeDialogue();
      return;
    }

    this.activeDialogue = {
      npc,
      choices,
      isClosingStep: isEnded || choices.length === 0,
      currentLine: firstLine,
      isInkBacked: true,
    };
    this.onDialogueChange(this.activeDialogue);

    if (firstLine) {
      this.playDialogLine(firstLine, npc.zone);
    }
  }

  private playDialogLine(line: DialogLine, fallbackZone: string): void {
    const seq = ++this.voicePlaySeq;
    this.onLineDirective?.(line);

    void this.soundscape
      .playVoiceLine(line.audioId, {
        fallbackSpeakerId: line.speakerId,
        fallbackSpeakerLabel: line.speakerLabel,
        fallbackText: line.text,
        fallbackZone,
      })
      .then(({ durationSec }) => {
        if (seq !== this.voicePlaySeq || !this.activeDialogue) {
          return;
        }
        if (this.pendingLineQueue.length > 0) {
          this.nextQueuedLineAtSec = this.clock.now() + Math.max(0.8, durationSec + 0.15);
        }
      })
      .catch((err) => {
        console.warn('[InteractionController] Voice line playback failed:', err);
      });
  }
}
