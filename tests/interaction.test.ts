import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { EngineClock } from '../src/engine/clock';
import type { DialogChoice, DialogLine, DialogRuntime, DialogStepResult } from '../src/game/dialogRuntime';
import { InteractionController, type ActiveDialogueState } from '../src/game/interaction';
import type { CourtyardSoundscape } from '../src/game/soundscape';
import type { NpcConfig } from '../src/types';

function makeNpc(overrides: Partial<NpcConfig> = {}): NpcConfig {
  return {
    id: 'NPC_Messenger',
    name: 'Maria (Botin)',
    role: 'Aufgelöste Botin am Wassertrog',
    nodeName: 'NPC_Messenger',
    zone: 'WaterTrough',
    position: new THREE.Vector3(1.1, 0, 4.0),
    initialReactionVoiceId: 'messenger_react',
    choices: [
      {
        id: 'ask_tomb',
        label: 'Was ist am Grab passiert?',
        npcReplyVoiceId: 'messenger_tomb',
        followUpChoices: [
          {
            id: 'ask_stone',
            label: 'Der Stein war wirklich weg?',
            npcReplyVoiceId: 'messenger_stone',
          },
        ],
      },
      {
        id: 'stay_quiet',
        label: 'Ruhig weiterfilmen',
        npcReplyVoiceId: 'messenger_quiet',
      },
    ],
    ...overrides,
  };
}

function makeMockSoundscape(durationSec = 2.0) {
  const setInterviewMode = vi.fn();
  const playVoiceLine = vi.fn().mockResolvedValue({
    durationSec,
    lipsync: null,
  });

  const soundscape = {
    manifest: {
      lines: {
        messenger_react: {
          text: 'Du musst mir glauben!',
          speaker: 'NPC_Messenger',
          file: 'messenger_react.mp3',
        },
        messenger_tomb: {
          text: 'Das Grab ist leer!',
          speaker: 'NPC_Messenger',
          file: 'messenger_tomb.mp3',
        },
        messenger_stone: {
          text: 'Der schwere Stein lag daneben.',
          speaker: 'NPC_Messenger',
          file: 'messenger_stone.mp3',
        },
        messenger_quiet: {
          text: 'Hörst du mich überhaupt?',
          speaker: 'NPC_Messenger',
          file: 'messenger_quiet.mp3',
        },
      },
    },
    setInterviewMode,
    playVoiceLine,
  } as unknown as CourtyardSoundscape;

  return { soundscape, setInterviewMode, playVoiceLine };
}

function makeMockDialogRuntime(options: {
  loaded: boolean;
  startResult?: DialogStepResult | null;
  chooseResult?: DialogStepResult;
}) {
  const startNpcDialogue = vi.fn().mockReturnValue(options.startResult ?? null);
  const choose = vi.fn().mockReturnValue(
    options.chooseResult ?? { lines: [], choices: [], isEnded: true },
  );
  const endSession = vi.fn();

  const runtime = {
    isLoaded: vi.fn().mockReturnValue(options.loaded),
    startNpcDialogue,
    choose,
    endSession,
  } as unknown as DialogRuntime;

  return { runtime, startNpcDialogue, choose, endSession };
}

function makeLine(audioId: string, text: string, speakerId = 'NPC_Messenger'): DialogLine {
  return {
    text,
    speakerId,
    speakerLabel: 'Maria',
    audioId,
    animClip: 'Messenger_Talk',
    lookTarget: 'camera',
    emotion: 'atemlos_dringlich',
  };
}

describe('InteractionController', () => {
  it('opens a legacy fallback dialogue and progresses through follow-up choices to closing', async () => {
    const clock = new EngineClock();
    const { soundscape, setInterviewMode, playVoiceLine } = makeMockSoundscape();
    const { runtime } = makeMockDialogRuntime({ loaded: false });
    const states: Array<ActiveDialogueState | null> = [];
    const directives: Array<DialogLine | null> = [];

    const controller = new InteractionController(
      soundscape,
      runtime,
      clock,
      (s) => states.push(s),
      (d) => directives.push(d),
    );

    const npc = makeNpc();
    controller.openInterview(npc);

    expect(setInterviewMode).toHaveBeenCalledWith(true, 'WaterTrough');
    expect(controller.activeDialogue?.isInkBacked).toBe(false);
    expect(controller.activeDialogue?.isClosingStep).toBe(false);
    expect(controller.activeDialogue?.choices).toHaveLength(2);
    expect(playVoiceLine).toHaveBeenCalledWith(
      'messenger_react',
      expect.objectContaining({ fallbackSpeakerId: 'NPC_Messenger', fallbackZone: 'WaterTrough' }),
    );
    expect(directives[0]?.audioId).toBe('messenger_react');

    // Select first choice (has followUpChoices)
    const firstChoice: DialogChoice = controller.activeDialogue!.choices[0];
    controller.selectChoice(firstChoice);
    expect(controller.activeDialogue?.isClosingStep).toBe(false);
    expect(controller.activeDialogue?.choices).toHaveLength(1);
    expect(controller.activeDialogue?.choices[0].id).toBe('ask_stone');

    // Select follow-up choice (no further choices -> closing step)
    controller.selectChoice(controller.activeDialogue!.choices[0]);
    expect(controller.activeDialogue?.isClosingStep).toBe(true);
    expect(controller.activeDialogue?.choices).toHaveLength(0);
    expect(states.length).toBeGreaterThanOrEqual(3);
  });

  it('closes cleanly if an unknown legacy choice id is selected', () => {
    const clock = new EngineClock();
    const { soundscape, setInterviewMode } = makeMockSoundscape();
    const { runtime, endSession } = makeMockDialogRuntime({ loaded: false });
    const onChange = vi.fn();

    const controller = new InteractionController(soundscape, runtime, clock, onChange);
    controller.openInterview(makeNpc());
    controller.selectChoice({ index: 99, id: 'nonexistent', label: '???' });

    expect(controller.activeDialogue).toBeNull();
    expect(endSession).toHaveBeenCalledTimes(1);
    expect(setInterviewMode).toHaveBeenLastCalledWith(false, null);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('runs Ink-backed dialogues and advances multi-line responses deterministically via EngineClock', async () => {
    const clock = new EngineClock({ mode: 'fixed-step' });
    const { soundscape, playVoiceLine } = makeMockSoundscape(1.5);
    const line1 = makeLine('line_01', 'Erster Satz');
    const line2 = makeLine('line_02', 'Zweiter Satz');
    const { runtime } = makeMockDialogRuntime({
      loaded: true,
      startResult: {
        lines: [line1, line2],
        choices: [{ index: 0, id: 'ink_0', label: 'Weiterfragen' }],
        isEnded: false,
      },
    });
    const directives: Array<DialogLine | null> = [];

    const controller = new InteractionController(
      soundscape,
      runtime,
      clock,
      () => {},
      (d) => directives.push(d),
    );

    controller.openInterview(makeNpc());
    expect(controller.activeDialogue?.isInkBacked).toBe(true);
    expect(controller.activeDialogue?.currentLine?.audioId).toBe('line_01');
    expect(playVoiceLine).toHaveBeenCalledTimes(1);

    // Wait for playVoiceLine microtask promise to resolve and schedule line2 at t = 0 + (1.5 + 0.15) = 1.65s
    await Promise.resolve();
    await Promise.resolve();

    // Advance clock to 1.0s -> still on line_01
    clock.step(1.0);
    controller.update();
    expect(controller.activeDialogue?.currentLine?.audioId).toBe('line_01');
    expect(playVoiceLine).toHaveBeenCalledTimes(1);

    // Advance clock past 1.65s -> triggers line_02
    clock.step(0.7);
    controller.update();
    expect(controller.activeDialogue?.currentLine?.audioId).toBe('line_02');
    expect(playVoiceLine).toHaveBeenCalledTimes(2);
    expect(directives.map((d) => d?.audioId)).toEqual(['line_01', 'line_02']);
  });

  it('closes immediately when an Ink choice ends with zero spoken lines', () => {
    const clock = new EngineClock();
    const { soundscape, setInterviewMode } = makeMockSoundscape();
    const { runtime, choose } = makeMockDialogRuntime({
      loaded: true,
      startResult: {
        lines: [makeLine('intro', 'Hallo!')],
        choices: [{ index: 0, id: 'nod', label: '[Ruhig nicken und weiterfilmen]' }],
        isEnded: false,
      },
      chooseResult: {
        lines: [],
        choices: [],
        isEnded: true,
      },
    });
    const onChange = vi.fn();

    const controller = new InteractionController(soundscape, runtime, clock, onChange);
    controller.openInterview(makeNpc());
    controller.selectChoice({ index: 0, id: 'nod', label: '[Ruhig nicken und weiterfilmen]' });

    expect(choose).toHaveBeenCalledWith(0);
    expect(controller.activeDialogue).toBeNull();
    expect(setInterviewMode).toHaveBeenLastCalledWith(false, null);
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('politely ends dialogue on walk-away and cancels any queued lines', async () => {
    const clock = new EngineClock({ mode: 'fixed-step' });
    const { soundscape, setInterviewMode, playVoiceLine } = makeMockSoundscape(1.0);
    const { runtime, endSession } = makeMockDialogRuntime({
      loaded: true,
      startResult: {
        lines: [makeLine('a', 'Satz A'), makeLine('b', 'Satz B')],
        choices: [],
        isEnded: false,
      },
    });
    const directives: Array<DialogLine | null> = [];

    const controller = new InteractionController(
      soundscape,
      runtime,
      clock,
      () => {},
      (d) => directives.push(d),
    );

    controller.openInterview(makeNpc());
    await Promise.resolve();
    await Promise.resolve();

    controller.endPolitelyByWalkAway();
    expect(controller.activeDialogue).toBeNull();
    expect(endSession).toHaveBeenCalledTimes(1);
    expect(setInterviewMode).toHaveBeenLastCalledWith(false, null);
    expect(directives[directives.length - 1]).toBeNull();

    // Advancing clock after close must never fire queued line B
    clock.step(5.0);
    controller.update();
    expect(playVoiceLine).toHaveBeenCalledTimes(1);
  });
});
