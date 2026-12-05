import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { NavigationSystem } from '../src/game/navigation';

describe('NavigationSystem world-space wall slide & data-driven bounds (Review H4 & N2)', () => {
  it('slides cleanly along a 45-degree rotated COL_* wall using world-space normal (Review H4)', async () => {
    const nav = new NavigationSystem();

    // Create a vertical wall plane rotated 45° around Y (world normal = (1/sqrt(2), 0, 1/sqrt(2)))
    // Placed so the plane passes through (0, 0.9, 0)
    const wallGeo = new THREE.PlaneGeometry(10, 4);
    const wall = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    wall.name = 'COL_DiagonalWall';
    wall.rotation.y = Math.PI / 4;
    wall.scale.set(1.5, 1.0, 1.0);
    wall.position.set(0, 1.0, 0);
    wall.updateMatrixWorld(true);

    await nav.buildFromScene({
      navMeshes: [],
      colMeshes: [wall],
      envRoot: null,
      isLegacy: false,
      sceneId: 'custom-scene',
      navigation: {
        bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
        obstacles: [],
      },
    });

    // Player starts on the +X,+Z side of the diagonal wall at (0.3, 0.3) and moves purely along -X toward (-0.5, 0.3).
    // Expected world-space slide along tangent (-1/sqrt(2), +1/sqrt(2)):
    // dx = -0.8, dz = 0, world normal n = (0.707, 0.707), dot = -0.566
    // slide = (-0.8, 0) - (-0.566)*(0.707, 0.707) = (-0.4, +0.4) -> new pos (-0.1, 0.7)!
    const prevX = 0.3;
    const prevZ = 0.3;
    const res = nav.resolveCollisions(prevX - 0.8, prevZ, prevX, prevZ);

    // Must slide along +Z (parallel to the 45° wall), not along local Z (which would keep z == 0.3)
    expect(res.z).toBeGreaterThan(prevZ + 0.25);
    expect(res.x).toBeLessThan(prevX - 0.25);
    // And must stay on the positive side of the wall plane (x + z >= 0)
    expect(res.x + res.z).toBeGreaterThanOrEqual(0.5);

    nav.dispose();
    wallGeo.dispose();
  });

  it('derives bounds and empty obstacles from NAV_* meshes for non-legacy scenes (Review N2)', async () => {
    const nav = new NavigationSystem();
    const floorGeo = new THREE.PlaneGeometry(20, 12);
    floorGeo.rotateX(-Math.PI / 2);
    const floor = new THREE.Mesh(floorGeo);
    floor.name = 'NAV_GardenFloor';
    floor.position.set(10, 0, -5);
    floor.updateMatrixWorld(true);

    await nav.buildFromScene({
      navMeshes: [floor],
      colMeshes: [],
      envRoot: null,
      isLegacy: false,
      sceneId: 'olivenhain',
    });

    expect(nav.bounds.minX).toBeCloseTo(0.25, 2);
    expect(nav.bounds.maxX).toBeCloseTo(19.75, 2);
    expect(nav.bounds.minZ).toBeCloseTo(-10.75, 2);
    expect(nav.bounds.maxZ).toBeCloseTo(0.75, 2);
    expect(nav.obstacles).toEqual([]);
    expect(nav.getDynamicNpcObstacles()).toEqual([]);

    nav.dispose();
    floorGeo.dispose();
  });

  it('respects explicit navigation bounds & obstacles from scene.json manifest (Review N2)', async () => {
    const nav = new NavigationSystem();
    await nav.buildFromScene({
      navMeshes: [],
      colMeshes: [],
      envRoot: null,
      isLegacy: false,
      sceneId: 'marktplatz',
      navigation: {
        bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
        obstacles: [{ x: 0, z: 0, r: 1.5 }],
      },
    });

    expect(nav.bounds).toEqual({ minX: -8, maxX: 8, minZ: -6, maxZ: 6 });
    expect(nav.obstacles).toEqual([{ x: 0, z: 0, r: 1.5 }]);

    // Attempting to walk inside obstacle (0,0,r=1.5) pushes player out
    const pushed = nav.resolveCollisions(0.5, 0);
    expect(Math.hypot(pushed.x, pushed.z)).toBeGreaterThanOrEqual(1.49);

    nav.dispose();
  });
});
