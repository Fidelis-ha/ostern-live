/**
 * NPC Interaction & Charisma Dialogue Coordinator (Bibel §9)
 *
 * Manages active dialogue sessions and choices without touching the DOM directly.
 * Ready to load compiled Ink JSON (`dialog.json`) when supplied by a scene manifest.
 */

import type { CharismaChoice, NpcConfig } from '../types';
import type { CourtyardSoundscape } from './soundscape';

export interface ActiveDialogueState {
  npc: NpcConfig;
  choices: CharismaChoice[];
  isClosingStep: boolean;
}

export class InteractionController {
  public activeDialogue: ActiveDialogueState | null = null;

  constructor(
    private readonly soundscape: CourtyardSoundscape,
    private readonly onDialogueChange: (state: ActiveDialogueState | null) => void,
  ) {}

  public openInterview(npc: NpcConfig): void {
    this.soundscape.setInterviewMode(true);
    this.activeDialogue = {
      npc,
      choices: npc.choices,
      isClosingStep: false,
    };
    this.onDialogueChange(this.activeDialogue);
    void this.soundscape.playVoiceLine(npc.initialReactionVoiceId);
  }

  public selectChoice(choice: CharismaChoice): void {
    if (!this.activeDialogue) return;
    void this.soundscape.playVoiceLine(choice.npcReplyVoiceId);

    if (choice.followUpChoices && choice.followUpChoices.length > 0) {
      this.activeDialogue = {
        ...this.activeDialogue,
        choices: choice.followUpChoices,
        isClosingStep: false,
      };
    } else {
      this.activeDialogue = {
        ...this.activeDialogue,
        choices: [],
        isClosingStep: true,
      };
    }
    this.onDialogueChange(this.activeDialogue);
  }

  public closeDialogue(): void {
    if (!this.activeDialogue) return;
    this.activeDialogue = null;
    this.soundscape.setInterviewMode(false);
    this.onDialogueChange(null);
  }
}
