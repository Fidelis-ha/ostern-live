/**
 * Ink Dialog Runtime & Tag Parser (Bibel §2 & §9)
 *
 * - Loads compiled Ink JSON (`dialog.json`) specified in `scene.json`.
 * - Evaluates Bibel §9 tags per spoken line:
 *   `# speaker:<ID> # audio:<id> # anim:<Clip> # look:<Ziel> # emotion:<Stimmung>`
 * - Parses Instagram-friendly player choice chips (`[Tag: „Text“]` or plain text).
 * - Supports jumping directly to character/overhear knots (`interact_<npcId>`, `overhear_<zoneId>`)
 *   and cleanly exits/resets on walk-away or manual close without ever hitting a dead end.
 */

import { Story } from 'inkjs';
import { resolveSceneAssetUrl, type SceneManifest } from '../engine/sceneManifest';
import type { CharismaChoice, NpcConfig } from '../types';

export interface DialogLineTags {
  speaker: string | null;
  audio: string | null;
  anim: string | null;
  look: string | null;
  emotion: string | null;
  rawTags: string[];
}

export interface DialogLine {
  text: string;
  speakerId: string | null;
  speakerLabel: string;
  audioId: string | null;
  animClip: string | null;
  lookTarget: string | null;
  emotion: string | null;
  tags: DialogLineTags;
}

export interface DialogChoice {
  index: number;
  id: string;
  tag: string | null;
  text: string;
  rawText: string;
}

export interface DialogStepResult {
  lines: DialogLine[];
  choices: DialogChoice[];
  isEnded: boolean;
}

export const SPEAKER_DISPLAY_LABELS: Record<string, string> = {
  NPC_Messenger: 'Botin am Wassertrog',
  NPC_Listener: 'Mann am Wassertrog',
  NPC_Well_1: 'Nachbarin am Brunnen',
  NPC_Well_2: 'Zweite Nachbarin',
  NPC_Well_3: 'Dritte Nachbarin',
  NPC_Carpenter: 'Handwerker an der Werkbank',
  NPC_Grain: 'Frau beim Getreide',
  NPC_Helper: 'Hofbewohner',
  NPC_Passerby_1: 'Passant im Hof',
  NPC_Passerby_2: 'Passantin mit Korb',
  NPC_Passerby_3: 'Passant vom Tor',
};

/** Maps secondary NPCs that share an interactive Ink knot with a primary group lead. */
const NPC_KNOT_ALIASES: Record<string, string> = {
  NPC_Well_2: 'interact_NPC_Well_1',
  NPC_Well_3: 'interact_NPC_Well_1',
  NPC_Passerby_2: 'interact_NPC_Passerby_1',
  NPC_Passerby_3: 'interact_NPC_Passerby_1',
};

/**
 * Pure parser for Bibel §9 Ink line tags:
 * `speaker:NPC_Messenger`, `audio:messenger_react_01`, `anim:Messenger_Talk_Urgent_01`,
 * `look:camera`, `emotion:atemlos_flehend`.
 */
export function parseInkTags(tags: readonly string[] | null | undefined): DialogLineTags {
  const result: DialogLineTags = {
    speaker: null,
    audio: null,
    anim: null,
    look: null,
    emotion: null,
    rawTags: [],
  };

  if (!tags || tags.length === 0) return result;

  for (const raw of tags) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    result.rawTags.push(trimmed);

    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) continue;

    const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();
    if (!value) continue;

    switch (key) {
      case 'speaker':
        result.speaker = value;
        break;
      case 'audio':
        result.audio = value;
        break;
      case 'anim':
        result.anim = value;
        break;
      case 'look':
        result.look = value;
        break;
      case 'emotion':
        result.emotion = value;
        break;
      default:
        break;
    }
  }

  return result;
}

/**
 * Splits Ink choice text like `Humorvoll: „Ihr habt hier...“` into a clean chip tag and body text.
 */
export function parseChoiceLabel(
  rawText: string,
  index: number,
): DialogChoice {
  const clean = rawText.trim();
  const colonIdx = clean.indexOf(':');

  if (colonIdx > 0 && colonIdx <= 28) {
    const candidateTag = clean.slice(0, colonIdx).trim();
    const rest = clean.slice(colonIdx + 1).trim();
    if (rest.length > 0 && !candidateTag.includes('„') && !candidateTag.includes('"')) {
      return {
        index,
        id: `ink_choice_${index}`,
        tag: candidateTag,
        text: rest,
        rawText: clean,
      };
    }
  }

  return {
    index,
    id: `ink_choice_${index}`,
    tag: null,
    text: clean,
    rawText: clean,
  };
}

export function getSpeakerLabel(speakerId: string | null | undefined): string {
  if (!speakerId) return '';
  return SPEAKER_DISPLAY_LABELS[speakerId] ?? speakerId.replace(/^NPC_/, '').replace(/_/g, ' ');
}

/**
 * Ink-backed Dialog Runtime.
 * Keeps Ink variables (`met_messenger`, `heard_pitcher_line`, etc.) alive across knots
 * while allowing non-destructive jumping to any NPC or overhear zone knot.
 */
export class DialogRuntime {
  private story: Story | null = null;
  private storyJson: string | Record<string, unknown> | null = null;
  private activeKnot: string | null = null;

  /** Loads compiled Ink JSON directly (used in tests and when pre-fetched). */
  public loadFromJson(json: string | Record<string, unknown>): void {
    this.storyJson = json;
    this.story = typeof json === 'string' ? new Story(json) : new Story(json);
    this.activeKnot = null;
  }

  /** Fetches and initializes `manifest.dialog` from `scene.json` if configured. */
  public async loadFromManifest(manifest: SceneManifest): Promise<boolean> {
    if (!manifest.dialog) {
      this.story = null;
      this.storyJson = null;
      return false;
    }

    const dialogUrl = resolveSceneAssetUrl(manifest.id, manifest.dialog);
    try {
      const res = await fetch(dialogUrl);
      if (!res.ok) {
        console.warn(`[DialogRuntime] dialog.json not available at ${dialogUrl} (${res.status})`);
        this.story = null;
        return false;
      }
      const rawJson = (await res.json()) as Record<string, unknown>;
      this.loadFromJson(rawJson);
      return true;
    } catch (err) {
      console.warn(`[DialogRuntime] Failed to load dialog.json from ${dialogUrl}:`, err);
      this.story = null;
      return false;
    }
  }

  public isLoaded(): boolean {
    return this.story !== null;
  }

  public getActiveKnot(): string | null {
    return this.activeKnot;
  }

  /** Checks whether a knot exists in the compiled Ink story container. */
  public hasKnot(knotName: string): boolean {
    if (!this.story) return false;
    const namedContent = this.story.mainContentContainer?.namedContent;
    if (!namedContent) return false;
    return namedContent.has(knotName);
  }

  /** Resolves the interactive Ink knot name for a given NPC ID (if present in the story). */
  public resolveNpcKnot(npcId: string): string | null {
    if (!this.story) return null;
    const direct = `interact_${npcId}`;
    if (this.hasKnot(direct)) return direct;
    const alias = NPC_KNOT_ALIASES[npcId];
    if (alias && this.hasKnot(alias)) return alias;
    return null;
  }

  /** Resolves the passive overhear knot name for a given zone ID. */
  public resolveOverhearKnot(zoneId: string): string | null {
    if (!this.story) return null;
    const knot = `overhear_${zoneId}`;
    return this.hasKnot(knot) ? knot : null;
  }

  /** Starts or jumps to a knot while preserving story global variables. */
  public startKnot(knotName: string): DialogStepResult {
    if (!this.story) {
      throw new Error('DialogRuntime: No Ink story loaded.');
    }
    if (!this.hasKnot(knotName)) {
      throw new Error(`DialogRuntime: Knot "${knotName}" not found in Ink story.`);
    }

    this.story.ChoosePathString(knotName, true);
    this.activeKnot = knotName;
    return this.collectStep();
  }

  /** Starts an interactive conversation with an NPC by ID, returning null if no knot exists. */
  public startNpcDialogue(npcId: string): DialogStepResult | null {
    const knot = this.resolveNpcKnot(npcId);
    if (!knot) return null;
    return this.startKnot(knot);
  }

  /** Collects all passive overhear lines for a zone without mutating active interactive flow. */
  public readOverhearLines(zoneId: string): DialogLine[] {
    if (!this.storyJson) return [];
    const knot = this.resolveOverhearKnot(zoneId);
    if (!knot) return [];

    // Use a lightweight isolated Story instance so reading overhear lines never disturbs active state
    const tempStory =
      typeof this.storyJson === 'string' ? new Story(this.storyJson) : new Story(this.storyJson);
    tempStory.ChoosePathString(knot, true);
    const lines: DialogLine[] = [];
    let guard = 0;
    while (tempStory.canContinue && guard < 64) {
      guard++;
      const text = (tempStory.Continue() ?? '').trim();
      const tags = parseInkTags(tempStory.currentTags);
      if (text.length > 0 || tags.audio) {
        lines.push({
          text,
          speakerId: tags.speaker,
          speakerLabel: getSpeakerLabel(tags.speaker),
          audioId: tags.audio,
          animClip: tags.anim,
          lookTarget: tags.look,
          emotion: tags.emotion,
          tags,
        });
      }
    }
    return lines;
  }

  /** Selects a player choice by index and advances the Ink story until the next choice point or END. */
  public choose(choiceIndex: number): DialogStepResult {
    if (!this.story) {
      throw new Error('DialogRuntime: No Ink story loaded.');
    }
    if (choiceIndex < 0 || choiceIndex >= this.story.currentChoices.length) {
      throw new Error(
        `DialogRuntime: Choice index ${choiceIndex} out of bounds (available: ${this.story.currentChoices.length}).`,
      );
    }

    this.story.ChooseChoiceIndex(choiceIndex);
    return this.collectStep();
  }

  /** Politely ends the current dialogue session while keeping learned story variables intact. */
  public endSession(): void {
    this.activeKnot = null;
  }

  /** Reads an Ink global variable (useful for tests and reactive hooks). */
  public getVariable(name: string): unknown {
    if (!this.story) return undefined;
    return this.story.variablesState.$(name);
  }

  /** Full story reset (including variables). */
  public resetAll(): void {
    if (this.story) {
      this.story.ResetState();
    }
    this.activeKnot = null;
  }

  /** Serializes current Ink state for replay/save support. */
  public saveStateJson(): string | null {
    return this.story ? this.story.state.ToJson() : null;
  }

  /** Restores previously serialized Ink state. */
  public loadStateJson(stateJson: string): void {
    if (this.story) {
      this.story.state.LoadJson(stateJson);
    }
  }

  private collectStep(): DialogStepResult {
    if (!this.story) {
      return { lines: [], choices: [], isEnded: true };
    }

    const lines: DialogLine[] = [];
    let safety = 0;

    while (this.story.canContinue && safety < 64) {
      safety++;
      const rawLine = this.story.Continue() ?? '';
      const text = rawLine.trim();
      const tags = parseInkTags(this.story.currentTags);

      if (text.length > 0 || tags.audio || tags.speaker) {
        lines.push({
          text,
          speakerId: tags.speaker,
          speakerLabel: getSpeakerLabel(tags.speaker),
          audioId: tags.audio,
          animClip: tags.anim,
          lookTarget: tags.look,
          emotion: tags.emotion,
          tags,
        });
      }
    }

    const choices: DialogChoice[] = this.story.currentChoices.map((c, idx) =>
      parseChoiceLabel(c.text, idx),
    );

    const isEnded = !this.story.canContinue && choices.length === 0;
    if (isEnded) {
      this.activeKnot = null;
    }

    return { lines, choices, isEnded };
  }
}

/**
 * Helper to synthesize a `DialogLine` for legacy fallback scenes without `dialog.json`,
 * ensuring tags (`speaker`, `audio`, `anim`, `look`, `emotion`) still drive Look-At,
 * emotions, and animation consistently.
 */
export function buildLegacyDialogLine(params: {
  npc: NpcConfig;
  voiceId: string;
  text?: string;
  speakerId?: string;
  isReaction?: boolean;
}): DialogLine {
  const speakerId = params.speakerId ?? params.npc.id;
  const emotionByNpc: Record<string, string> = {
    NPC_Messenger: params.isReaction ? 'atemlos_flehend' : 'dringlich_ergreifend',
    NPC_Listener: 'ruhig_tief',
    NPC_Well_1: 'ueberrascht_amuesiert',
    NPC_Well_2: 'neckend_herzlich',
    NPC_Carpenter: params.isReaction ? 'brummig_skeptisch' : 'stolz_knorrig',
    NPC_Grain: 'warm_ruhig',
    NPC_Passerby_1: 'verdutzt_freundlich',
  };
  const animByNpc: Record<string, string> = {
    NPC_Messenger: params.isReaction ? 'Messenger_Turn_To_Camera' : 'Messenger_Talk_Urgent_01',
    NPC_Listener:
      params.voiceId.includes('pitcher') || params.voiceId.includes('reply_01')
        ? 'Listener_Look_Pitcher'
        : 'Listener_Frozen_Breath',
    NPC_Well_1: 'Well_Chat_Laugh',
    NPC_Carpenter: 'Carpenter_Look_Up_Skeptical',
    NPC_Grain: 'Grain_Sort_Loop',
    NPC_Passerby_1: 'Passerby_Walk',
  };
  const lookTarget =
    speakerId === 'NPC_Listener' &&
    (params.voiceId.includes('pitcher') || params.voiceId.includes('reply_01'))
      ? 'PROP_SpilledPitcher'
      : 'camera';
  const emotion = emotionByNpc[speakerId] ?? 'ruhig';
  const anim = animByNpc[speakerId] ?? null;

  return {
    text: params.text ?? '',
    speakerId,
    speakerLabel: getSpeakerLabel(speakerId),
    audioId: params.voiceId,
    animClip: anim,
    lookTarget,
    emotion,
    tags: {
      speaker: speakerId,
      audio: params.voiceId,
      anim,
      look: lookTarget,
      emotion,
      rawTags: [
        `speaker:${speakerId}`,
        `audio:${params.voiceId}`,
        ...(anim ? [`anim:${anim}`] : []),
        `look:${lookTarget}`,
        `emotion:${emotion}`,
      ],
    },
  };
}

/** Converts legacy `CharismaChoice[]` into unified `DialogChoice[]`. */
export function convertLegacyChoices(choices: CharismaChoice[]): DialogChoice[] {
  return choices.map((ch, index) => ({
    index,
    id: ch.id,
    tag: ch.tag,
    text: ch.playerLine,
    rawText: `${ch.tag}: ${ch.playerLine}`,
  }));
}
