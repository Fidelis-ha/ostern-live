import fs from 'node:fs';
import path from 'node:path';
import { Compiler } from 'inkjs/full';
import { describe, expect, it } from 'vitest';
import {
  DialogRuntime,
  buildLegacyDialogLine,
  convertLegacyChoices,
  getSpeakerLabel,
  parseChoiceLabel,
  parseInkTags,
  type DialogStepResult,
} from '../src/game/dialogRuntime';
import { INTERACTIVE_NPCS } from '../src/data/dialogues';

const DIALOG_INK_PATH = path.resolve(
  process.cwd(),
  'content/scenes/hof-am-brunnen/dialog.ink',
);

function compileHofDialogJson(): string {
  const source = fs.readFileSync(DIALOG_INK_PATH, 'utf8');
  const story = new Compiler(source).Compile();
  return story.ToJson();
}

const INTERACTIVE_KNOTS = [
  'interact_NPC_Messenger',
  'interact_NPC_Listener',
  'interact_NPC_Well_1',
  'interact_NPC_Carpenter',
  'interact_NPC_Grain',
  'interact_NPC_Passerby_1',
] as const;

const OVERHEAR_KNOTS = [
  'overhear_CourtyardWell',
  'overhear_CarpenterBench',
  'overhear_GrainCorner',
  'overhear_CourtyardPath',
  'overhear_WaterTrough',
] as const;

interface TraversalStats {
  routesCompleted: number;
  maxDepth: number;
  linesValidated: number;
}

/**
 * Exhaustively explores every choice branch starting from a given Ink knot,
 * asserting that EVERY single route reaches a clean `isEnded === true` end
 * without dead ends, infinite loops, or unparsed Bibel §9 tags.
 */
function exploreAllRoutesFromKnot(
  compiledJson: string,
  knotName: string,
): TraversalStats {
  const MAX_DEPTH = 12;
  let routesCompleted = 0;
  let maxDepth = 0;
  let linesValidated = 0;

  const validateStepLines = (step: DialogStepResult, pathTrace: string) => {
    for (const line of step.lines) {
      expect(line.text.length, `Empty line text at ${pathTrace}`).toBeGreaterThan(0);
      expect(line.speakerId, `Missing # speaker tag at ${pathTrace}`).toBeTruthy();
      expect(line.speakerLabel.length, `Missing speaker label at ${pathTrace}`).toBeGreaterThan(0);
      expect(line.audioId, `Missing # audio tag at ${pathTrace}`).toBeTruthy();
      expect(line.animClip, `Missing # anim tag at ${pathTrace}`).toBeTruthy();
      expect(line.lookTarget, `Missing # look tag at ${pathTrace}`).toBeTruthy();
      expect(line.emotion, `Missing # emotion tag at ${pathTrace}`).toBeTruthy();
      linesValidated++;
    }
  };

  const dfs = (runtime: DialogRuntime, step: DialogStepResult, depth: number, trace: string) => {
    expect(depth, `Exceeded max depth (possible cycle) at ${trace}`).toBeLessThanOrEqual(MAX_DEPTH);
    maxDepth = Math.max(maxDepth, depth);
    validateStepLines(step, trace);

    if (step.isEnded) {
      expect(step.choices).toHaveLength(0);
      routesCompleted++;
      return;
    }

    // Must never get stuck with neither choices nor clean END
    expect(step.choices.length, `Dead end (0 choices & !isEnded) at ${trace}`).toBeGreaterThan(0);

    const savedState = runtime.saveStateJson();
    expect(savedState).toBeTruthy();

    for (const choice of step.choices) {
      expect(choice.text.length, `Empty choice text at ${trace}`).toBeGreaterThan(0);

      // Clone runtime from snapshot so sibling branches stay isolated
      const branchRuntime = new DialogRuntime();
      branchRuntime.loadFromJson(compiledJson);
      branchRuntime.loadStateJson(savedState!);

      const nextStep = branchRuntime.choose(choice.index);
      dfs(branchRuntime, nextStep, depth + 1, `${trace} -> [${choice.index}:${choice.tag ?? choice.text.slice(0, 16)}]`);
    }
  };

  const rootRuntime = new DialogRuntime();
  rootRuntime.loadFromJson(compiledJson);
  const initialStep = rootRuntime.startKnot(knotName);
  dfs(rootRuntime, initialStep, 0, knotName);

  return { routesCompleted, maxDepth, linesValidated };
}

describe('DialogRuntime & Ink Dialog-Flow (Bibel §9)', () => {
  const compiledJson = compileHofDialogJson();

  it('parses Bibel §9 line tags (# speaker, # audio, # anim, # look, # emotion)', () => {
    const parsed = parseInkTags([
      'speaker:NPC_Messenger',
      'audio:messenger_react_01',
      'anim:Messenger_Turn_To_Camera',
      'look:camera',
      'emotion:atemlos_flehend',
    ]);

    expect(parsed.speaker).toBe('NPC_Messenger');
    expect(parsed.audio).toBe('messenger_react_01');
    expect(parsed.anim).toBe('Messenger_Turn_To_Camera');
    expect(parsed.look).toBe('camera');
    expect(parsed.emotion).toBe('atemlos_flehend');
    expect(parsed.rawTags).toHaveLength(5);
  });

  it('splits Instagram-style choice tags and labels cleanly', () => {
    const tagged = parseChoiceLabel(
      'Empathisch: „Ich höre dir zu. Erzähl mir genau, was passiert ist.“',
      0,
    );
    expect(tagged.tag).toBe('Empathisch');
    expect(tagged.text).toBe('„Ich höre dir zu. Erzähl mir genau, was passiert ist.“');
    expect(tagged.index).toBe(0);

    const plain = parseChoiceLabel('Ruhig nicken und weiterfilmen', 2);
    expect(plain.tag).toBeNull();
    expect(plain.text).toBe('Ruhig nicken und weiterfilmen');
  });

  it('reaches a clean END on every route from every interactive NPC knot without dead ends', () => {
    let totalRoutes = 0;

    for (const knot of INTERACTIVE_KNOTS) {
      const stats = exploreAllRoutesFromKnot(compiledJson, knot);
      expect(stats.routesCompleted, `${knot} must complete at least 1 route`).toBeGreaterThan(0);
      expect(stats.linesValidated, `${knot} must emit tagged lines`).toBeGreaterThan(0);
      totalRoutes += stats.routesCompleted;
    }

    // Sanity check: Messenger + Listener cross-branching yields rich multi-route coverage
    expect(totalRoutes).toBeGreaterThanOrEqual(20);
  });

  it('reaches a clean END on every route from the global start knot (including demo_clip and overhears)', () => {
    const stats = exploreAllRoutesFromKnot(compiledJson, 'start');
    expect(stats.routesCompleted).toBeGreaterThanOrEqual(25);
    expect(stats.linesValidated).toBeGreaterThan(40);
  });

  it('reads all 5 passive overhear zones with complete Bibel §9 tags without mutating active state', () => {
    const runtime = new DialogRuntime();
    runtime.loadFromJson(compiledJson);

    // Start an active interactive conversation first
    const active = runtime.startNpcDialogue('NPC_Messenger');
    expect(active).not.toBeNull();
    expect(runtime.getVariable('met_messenger')).toBe(true);

    // Reading overhear lines must not disrupt active conversation
    let totalOverhearLines = 0;
    for (const knot of OVERHEAR_KNOTS) {
      const zoneId = knot.replace(/^overhear_/, '');
      const lines = runtime.readOverhearLines(zoneId);
      expect(lines.length, `Zone ${zoneId} should have overhear lines`).toBeGreaterThanOrEqual(3);
      for (const line of lines) {
        expect(line.speakerId).toBeTruthy();
        expect(line.audioId).toBeTruthy();
        expect(line.animClip).toBeTruthy();
        expect(line.lookTarget).toBeTruthy();
        expect(line.emotion).toBeTruthy();
      }
      totalOverhearLines += lines.length;
    }
    expect(totalOverhearLines).toBe(19);

    // Active conversation can still choose cleanly afterwards
    const afterChoice = runtime.choose(0);
    expect(afterChoice.lines.length).toBeGreaterThan(0);
  });

  it('supports polite exit at any time and clean re-entry into another NPC knot while preserving Ink variables', () => {
    const runtime = new DialogRuntime();
    runtime.loadFromJson(compiledJson);

    // Enter Messenger, pick pitcher branch, then walk away mid-dialogue
    const step1 = runtime.startNpcDialogue('NPC_Messenger');
    expect(step1).not.toBeNull();
    expect(step1!.choices.length).toBe(3);

    const step2 = runtime.choose(2); // "Zum Mann blicken" -> listener_pitcher_moment
    expect(step2.lines[0]?.speakerId).toBe('NPC_Listener');
    expect(step2.lines[0]?.lookTarget).toBe('PROP_SpilledPitcher');
    expect(runtime.getVariable('heard_pitcher_line')).toBe(true);

    // Walk away before finishing
    runtime.endSession();
    expect(runtime.getActiveKnot()).toBeNull();

    // Talk to Carpenter right afterwards without any error or dead end
    const carpStep = runtime.startNpcDialogue('NPC_Carpenter');
    expect(carpStep).not.toBeNull();
    expect(carpStep!.lines[0]?.speakerId).toBe('NPC_Carpenter');
    expect(carpStep!.choices.length).toBe(3);

    // Alias mapping: NPC_Well_2 routes to interact_NPC_Well_1
    const well2Step = runtime.startNpcDialogue('NPC_Well_2');
    expect(well2Step).not.toBeNull();
    expect(runtime.getActiveKnot()).toBe('interact_NPC_Well_1');
  });

  it('synthesizes consistent legacy fallback lines and choices', () => {
    const messenger = INTERACTIVE_NPCS.find((n) => n.id === 'NPC_Messenger')!;
    const line = buildLegacyDialogLine({
      npc: messenger,
      voiceId: messenger.initialReactionVoiceId,
      text: 'Warte – du bleibst stehen?',
      isReaction: true,
    });
    expect(line.speakerId).toBe('NPC_Messenger');
    expect(line.speakerLabel).toBe(getSpeakerLabel('NPC_Messenger'));
    expect(line.lookTarget).toBe('camera');
    expect(line.emotion).toBe('atemlos_flehend');

    const choices = convertLegacyChoices(messenger.choices);
    expect(choices).toHaveLength(messenger.choices.length);
    expect(choices[0].tag).toBe(messenger.choices[0].tag);
  });
});
