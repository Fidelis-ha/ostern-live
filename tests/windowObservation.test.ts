import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NavigationSystem } from '../src/game/navigation';
import {
  WindowObservationDirector,
  type CourtyardZoneTarget,
  type WindowPortal,
} from '../src/game/windowObservation';

const ALIYAH_PORTALS: WindowPortal[] = [
  {
    id: 'POI_Window_Main',
    position: new THREE.Vector3(-0.35, 4.35, 7.12),
    outwardNormal: new THREE.Vector3(0, 0, -1),
    halfWidth: 1.45,
  },
  {
    id: 'POI_Window_West',
    position: new THREE.Vector3(-3.0, 4.3, 7.12),
    outwardNormal: new THREE.Vector3(0, 0, -1),
    halfWidth: 0.65,
  },
];

const COURTYARD_ZONES: CourtyardZoneTarget[] = [
  { id: 'WaterTrough', x: 1.16, y: 1.1, z: 1.2 },
  { id: 'CourtyardWell', x: -0.3, y: 1.1, z: -5.6 },
  { id: 'CarpenterBench', x: 3.45, y: 1.1, z: -6.55 },
  { id: 'GrainCorner', x: -2.8, y: 1.1, z: -0.65 },
];

describe('WindowObservationDirector (DEC-017 indoor Aliyah observation)', () => {
  it('holds the hero courtyard scene while player explores the back of the room looking away from the window', () => {
    const dir = new WindowObservationDirector();
    dir.configure({
      portals: ALIYAH_PORTALS,
      messengerEntrancePos: new THREE.Vector3(-2.65, 0, -6.2),
      messengerTargetPos: new THREE.Vector3(0.02, 0, 1.05),
    });

    expect(dir.isIndoorWindowScene()).toBe(true);
    expect(dir.getPhase()).toBe('waiting_for_window_gaze');

    // Standing inside the Aliyah looking South (+Z, back wall / scroll niche) for 3 seconds
    let snap = dir.update({
      playerPos: new THREE.Vector3(-0.35, 4.47, 10.1),
      cameraForward: new THREE.Vector3(0, 0, 1),
      courtyardZones: COURTYARD_ZONES,
      dt: 0.5,
      allowTrigger: true,
    });
    for (let i = 0; i < 6; i++) {
      snap = dir.update({
        playerPos: new THREE.Vector3(-0.35, 4.47, 10.1),
        cameraForward: new THREE.Vector3(0, 0, 1),
        courtyardZones: COURTYARD_ZONES,
        dt: 0.5,
        allowTrigger: true,
      });
    }

    expect(snap.lookingThroughWindow).toBe(false);
    expect(snap.phase).toBe('waiting_for_window_gaze');
    expect(snap.windowClarity).toBeLessThan(0.45);
    expect(snap.justTriggeredHeroScene).toBe(false);

    // Messenger waits at archway entrance
    const pos = new THREE.Vector3();
    const pose = dir.evaluateMessengerPose(pos);
    expect(pose?.isRunning).toBe(false);
    expect(pos.x).toBeCloseTo(-2.65, 3);
    expect(pos.z).toBeCloseTo(-6.2, 3);
  });

  it('automatically triggers Messenger arrival and hero WaterTrough scene when player looks out the window', () => {
    const dir = new WindowObservationDirector();
    dir.configure({
      portals: ALIYAH_PORTALS,
      messengerEntrancePos: new THREE.Vector3(-2.65, 0, -6.2),
      messengerTargetPos: new THREE.Vector3(0.02, 0, 1.05),
    });

    // Player steps near main courtyard window and looks North (-Z) slightly downward toward WaterTrough
    const camPos = new THREE.Vector3(-0.35, 4.47, 7.68);
    const lookDir = new THREE.Vector3(0.12, -0.35, -0.93).normalize();

    let snap = dir.update({
      playerPos: camPos,
      cameraForward: lookDir,
      courtyardZones: COURTYARD_ZONES,
      dt: 0.3,
      allowTrigger: true,
    });
    expect(snap.lookingThroughWindow).toBe(true);
    expect(snap.atWindow).toBe(true);
    expect(snap.phase).toBe('messenger_arriving');

    // Halfway through arrival: Messenger is running across the courtyard toward WaterTrough
    snap = dir.update({
      playerPos: camPos,
      cameraForward: lookDir,
      courtyardZones: COURTYARD_ZONES,
      dt: 1.2,
      allowTrigger: true,
    });
    expect(snap.phase).toBe('messenger_arriving');
    const midPos = new THREE.Vector3();
    const midPose = dir.evaluateMessengerPose(midPos);
    expect(midPose?.isRunning).toBe(true);
    expect(midPos.z).toBeGreaterThan(-6.0);
    expect(midPos.z).toBeLessThan(1.0);

    // Arrival completes -> automatically fires `justTriggeredHeroScene` once!
    snap = dir.update({
      playerPos: camPos,
      cameraForward: lookDir,
      courtyardZones: COURTYARD_ZONES,
      dt: 1.3,
      allowTrigger: true,
    });
    expect(snap.phase).toBe('courtyard_scene_active');
    expect(snap.justTriggeredHeroScene).toBe(true);
    expect(snap.windowClarity).toBeGreaterThan(0.85);
    expect(snap.observedCourtyardZoneId).toBe('WaterTrough');

    // Subsequent ticks keep scene active without re-firing `justTriggeredHeroScene`
    const nextSnap = dir.update({
      playerPos: camPos,
      cameraForward: lookDir,
      courtyardZones: COURTYARD_ZONES,
      dt: 0.1,
      allowTrigger: true,
    });
    expect(nextSnap.justTriggeredHeroScene).toBe(false);
    expect(nextSnap.phase).toBe('courtyard_scene_active');
  });

  it('shifts acoustic courtyard zone focus naturally when panning between West window (GrainCorner) and Main window (WaterTrough)', () => {
    const dir = new WindowObservationDirector();
    dir.configure({ portals: ALIYAH_PORTALS });

    // Look out West window down at GrainCorner (-2.8, 1.1, -0.65)
    const westCam = new THREE.Vector3(-3.0, 4.47, 7.68);
    const toGrain = new THREE.Vector3(-2.8 - westCam.x, 1.1 - westCam.y, -0.65 - westCam.z).normalize();
    const westSnap = dir.update({
      playerPos: westCam,
      cameraForward: toGrain,
      courtyardZones: COURTYARD_ZONES,
      dt: 0.1,
      allowTrigger: true,
    });
    expect(westSnap.activeWindowId).toBe('POI_Window_West');
    expect(westSnap.observedCourtyardZoneId).toBe('GrainCorner');
  });

  it('keeps elevated Aliyah navigation strictly inside the room and blocks walking out into the courtyard', async () => {
    const nav = new NavigationSystem();
    const roomFloorGeo = new THREE.PlaneGeometry(5.6, 3.0);
    roomFloorGeo.rotateX(-Math.PI / 2);
    const roomFloor = new THREE.Mesh(roomFloorGeo);
    roomFloor.name = 'NAV_Courtyard';
    // Room spans X in [-3.65, +1.95], Z in [7.70, 10.70] at Y = 2.85 m
    roomFloor.position.set(-0.85, 2.85, 9.2);
    roomFloor.updateMatrixWorld(true);

    const northWallGeo = new THREE.BoxGeometry(7.0, 3.0, 0.4);
    const northWall = new THREE.Mesh(northWallGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    northWall.name = 'COL_Interior_NorthWall';
    northWall.position.set(-0.85, 4.35, 7.45);
    northWall.updateMatrixWorld(true);

    await nav.buildFromScene({
      navMeshes: [roomFloor],
      colMeshes: [northWall],
      envRoot: null,
      isLegacy: false,
      sceneId: 'hof-am-brunnen',
    });

    expect(nav.floorY).toBeCloseTo(2.85, 2);
    // Attempting to walk North (-Z) out through the window into the courtyard (Z=1.0) is clamped inside the room
    const blocked = nav.resolveCollisions(-0.35, 1.0, -0.35, 8.2);
    expect(blocked.z).toBeGreaterThanOrEqual(7.6);
    expect(nav.obstacles).toEqual([]);

    nav.dispose();
    roomFloorGeo.dispose();
    northWallGeo.dispose();
  });
});
