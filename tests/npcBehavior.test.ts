import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { EngineClock, SeededRng } from '../src/engine/clock';
import {
  NpcBehaviorSystem,
  classifyNpcArchetype,
  computePlayerAvoidanceSteering,
} from '../src/game/npcBehavior';
import { computeClampedLookAngles, DEFAULT_LOOK_AT_LIMITS } from '../src/game/lookAt';
import { MIN_NPC_COLLISION_RADIUS_M, NavigationSystem } from '../src/game/navigation';
import { DemoDirector } from '../src/game/demoDirector';
import type { CourtyardSoundscape } from '../src/game/soundscape';

function makeActorNode(name: string, x: number, y: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  return g;
}

describe('NPC Behavior State Machines & Tempo-Kontrastprinzip', () => {
  it('classifies courtyard NPCs and animals into the expected archetypes', () => {
    expect(classifyNpcArchetype('NPC_Messenger')).toBe('trough_messenger');
    expect(classifyNpcArchetype('NPC_Listener')).toBe('trough_listener');
    expect(classifyNpcArchetype('NPC_Well_1')).toBe('well_woman');
    expect(classifyNpcArchetype('NPC_Carpenter')).toBe('carpenter');
    expect(classifyNpcArchetype('NPC_Grain')).toBe('grain_woman');
    expect(classifyNpcArchetype('NPC_Passerby_2')).toBe('passerby');
    expect(classifyNpcArchetype('ANIMAL_Goat')).toBe('goat');
    expect(classifyNpcArchetype('ANIMAL_Chicken_1')).toBe('chicken');
  });

  it('enforces Tempo-Kontrastprinzip: Botin & Mann am Trog stay completely still except breathing & gaze', () => {
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 0.1 });
    const rng = new SeededRng(0x1001).fork('trough-stillness-test');
    const system = new NpcBehaviorSystem(clock, rng);

    const messenger = makeActorNode('NPC_Messenger', 0.55, 0, 3.85);
    const listener = makeActorNode('NPC_Listener', -0.45, 0, 3.9);
    const well1 = makeActorNode('NPC_Well_1', 1.35, 0, -0.55);
    const passerby = makeActorNode('NPC_Passerby_1', -2.4, 0, -4.1);

    system.bindActors(
      new Map<string, THREE.Object3D>([
        ['NPC_Messenger', messenger],
        ['NPC_Listener', listener],
        ['NPC_Well_1', well1],
        ['NPC_Passerby_1', passerby],
      ]),
    );

    const playerPos = new THREE.Vector3(0, 1.62, 0.5);
    const wellStatesSeen = new Set<string>();
    const messengerStart = messenger.position.clone();
    const listenerStart = listener.position.clone();
    const passerbyStart = passerby.position.clone();
    let maxPasserbyDist = 0;

    // Simulate 25 seconds at 10 Hz
    for (let i = 0; i < 250; i++) {
      clock.step(0.1);
      system.update({
        playerPos,
        activeDialogueNpcId: null,
        activeDialogueZone: null,
        isDemoRunning: false,
      });

      const mDir = system.getDirective('NPC_Messenger')!;
      const lDir = system.getDirective('NPC_Listener')!;
      const wDir = system.getDirective('NPC_Well_1')!;

      expect(mDir.state).toBe('still_trough');
      expect(lDir.state).toBe('still_trough');
      expect(mDir.isMoving).toBe(false);
      expect(lDir.isMoving).toBe(false);
      wellStatesSeen.add(wDir.state);
      maxPasserbyDist = Math.max(maxPasserbyDist, passerby.position.distanceTo(passerbyStart));
    }

    // Trough pair never translated by even 1 mm
    expect(messenger.position.distanceTo(messengerStart)).toBe(0);
    expect(listener.position.distanceTo(listenerStart)).toBe(0);

    // Courtyard bustles: well woman cycled across draw_water/chat/laugh and passerby walked around
    expect(wellStatesSeen.size).toBeGreaterThanOrEqual(2);
    expect(maxPasserbyDist).toBeGreaterThan(0.8);
  });

  it('makes Handwerker glance up briefly when player approaches < 3.5 m, then return to planing', () => {
    const clock = new EngineClock({ mode: 'fixed-step', fixedStepSec: 0.1 });
    const rng = new SeededRng(0x2002).fork('carpenter-test');
    const system = new NpcBehaviorSystem(clock, rng);

    const carp = makeActorNode('NPC_Carpenter', 3.4, 0, -1.0);
    system.bindActors(new Map([['NPC_Carpenter', carp]]));

    // Initially far away -> plane_wood
    clock.step(0.1);
    system.update({
      playerPos: new THREE.Vector3(-4, 1.62, -4),
      activeDialogueNpcId: null,
      activeDialogueZone: null,
      isDemoRunning: false,
    });
    expect(system.getDirective('NPC_Carpenter')!.state).toBe('plane_wood');

    // Player walks within 2.0 m -> glances up toward camera
    clock.step(0.1);
    system.update({
      playerPos: new THREE.Vector3(1.8, 1.62, -1.0),
      activeDialogueNpcId: null,
      activeDialogueZone: null,
      isDemoRunning: false,
    });
    const glancing = system.getDirective('NPC_Carpenter')!;
    expect(glancing.state).toBe('glance_up');
    expect(glancing.desiredLookTarget).toBe('camera');

    // After ~3.5 seconds, returns to planing wood
    for (let i = 0; i < 36; i++) {
      clock.step(0.1);
      system.update({
        playerPos: new THREE.Vector3(1.8, 1.62, -1.0),
        activeDialogueNpcId: null,
        activeDialogueZone: null,
        isDemoRunning: false,
      });
    }
    expect(system.getDirective('NPC_Carpenter')!.state).toBe('plane_wood');
  });

  it('steers walking passersby smoothly around the player when inside avoidance radius', () => {
    // Actor walking straight north (+Z) toward player standing directly ahead at (0, 1.0)
    const steered = computePlayerAvoidanceSteering({
      actorX: 0,
      actorZ: 0,
      desiredDirX: 0,
      desiredDirZ: 1,
      playerX: 0,
      playerZ: 1.0,
      avoidRadius: 1.75,
    });

    expect(steered.isYielding).toBe(true);
    expect(Math.abs(steered.dirX)).toBeGreaterThan(0.2); // Side-steps laterally around player
    expect(steered.speedMultiplier).toBeLessThan(1.0);
  });

  it('clamps Look-At head and eye target angles within anatomical limits', () => {
    // Target to the side (~80 deg right) and high above -> inside comfort cone but beyond headMaxYawRad
    const sideTarget = computeClampedLookAngles({
      actorPos: new THREE.Vector3(0, 1.5, 0),
      actorWorldYaw: 0,
      targetPos: new THREE.Vector3(4.0, 4.5, 0.5),
      limits: DEFAULT_LOOK_AT_LIMITS,
    });

    expect(sideTarget.inComfortCone).toBe(true);
    expect(Math.abs(sideTarget.headYaw)).toBeLessThanOrEqual(DEFAULT_LOOK_AT_LIMITS.headMaxYawRad + 1e-6);
    expect(sideTarget.headPitch).toBeLessThanOrEqual(DEFAULT_LOOK_AT_LIMITS.headMaxPitchRad + 1e-6);
    expect(sideTarget.headPitch).toBeGreaterThanOrEqual(DEFAULT_LOOK_AT_LIMITS.headMinPitchRad - 1e-6);
    expect(Math.abs(sideTarget.eyeYaw)).toBeLessThanOrEqual(DEFAULT_LOOK_AT_LIMITS.eyeMaxYawRad + 1e-6);

    // Target directly behind actor -> falls outside comfort cone, returns neutral 0
    const behindTarget = computeClampedLookAngles({
      actorPos: new THREE.Vector3(0, 1.5, 0),
      actorWorldYaw: 0,
      targetPos: new THREE.Vector3(0, 1.5, -4.0),
      limits: DEFAULT_LOOK_AT_LIMITS,
    });
    expect(behindTarget.inComfortCone).toBe(false);
    expect(behindTarget.headYaw).toBe(0);
    expect(behindTarget.eyeYaw).toBe(0);
  });

  it('enforces >= 0.85 m minimum NPC body clearance in NavigationSystem', () => {
    const nav = new NavigationSystem();
    nav.setDynamicNpcObstacles([
      { x: 0.5, z: 3.8, r: 0.5 }, // intentionally smaller than MIN_NPC_COLLISION_RADIUS_M
      { x: -0.5, z: 4.3, r: 0.9 },
    ]);

    // Attempt to step directly into NPC_Messenger's sleeve (0.25 m from root)
    const resolved = nav.resolveCollisions(0.5, 3.55, 0.5, 2.8);
    const dist = Math.hypot(resolved.x - 0.5, resolved.z - 3.8);
    expect(dist).toBeGreaterThanOrEqual(MIN_NPC_COLLISION_RADIUS_M - 1e-4);
  });

  it('advances live DemoDirector at true 1x wall-clock speed even at 4 FPS software WebGL', () => {
    let wallMs = 1000;
    const clock = new EngineClock({
      mode: 'realtime',
      maxDeltaSec: 0.05,
      nowProvider: () => wallMs,
    });
    const cam = new THREE.PerspectiveCamera(62, 9 / 16, 0.1, 100);
    let completed = false;
    const fakeSoundscape = {
      setDemoMode: () => {},
      playVoiceLine: async () => ({ entry: null, durationSec: 5 }),
    } as unknown as CourtyardSoundscape;

    const demo = new DemoDirector(cam, fakeSoundscape, clock, () => {
      completed = true;
    });

    clock.step(); // initialize wall clock
    demo.startLive();

    // Simulate 88 frames at 4 FPS (250 ms/frame = 22.0 real seconds)
    let sawAct2Messenger = false;
    let sawAct3Listener = false;
    for (let i = 0; i < 88; i++) {
      wallMs += 250;
      clock.step();
      const st = demo.updateLive();
      if (st?.subtitle?.speaker === 'Botin am Wassertrog') sawAct2Messenger = true;
      if (st?.subtitle?.speaker === 'Mann am Wassertrog') sawAct3Listener = true;
    }

    expect(sawAct2Messenger).toBe(true);
    expect(sawAct3Listener).toBe(true);
    expect(completed).toBe(true);
  });
});
