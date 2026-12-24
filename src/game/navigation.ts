/**
 * Navigation & Collision System (Bibel §2 & §11, DEC-008)
 *
 * - Builds a Recast NavMesh (`recast-navigation` + `@recast-navigation/three`) from
 *   `NAV_*` meshes (with automatic synthetic courtyard floor fallback for legacy scenes).
 * - Accelerates ground & wall raycasts with `three-mesh-bvh` (`MeshBVH`, `acceleratedRaycast`).
 * - Provides smooth multi-waypoint pathfinding + circle/BVH sliding collision resolution
 *   so the player never clips into walls, well, water trough, or characters.
 */

import * as THREE from 'three';
import {
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
} from 'three-mesh-bvh';
import type { NavMesh, NavMeshQuery } from 'recast-navigation';

// Patch Three.js BufferGeometry & Mesh prototypes once for BVH-accelerated raycasts
(THREE.BufferGeometry.prototype as unknown as { computeBoundsTree: typeof computeBoundsTree }).computeBoundsTree =
  computeBoundsTree;
(THREE.BufferGeometry.prototype as unknown as { disposeBoundsTree: typeof disposeBoundsTree }).disposeBoundsTree =
  disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

export interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

export interface WalkableBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

const DEFAULT_COURTYARD_BOUNDS: WalkableBounds = {
  minX: -4.45,
  maxX: 4.35,
  minZ: -5.45,
  maxZ: 8.15,
};

const DEFAULT_COURTYARD_OBSTACLES: ObstacleCircle[] = [
  { x: -0.15, z: -1.85, r: 1.48 }, // CourtyardWell
  { x: 1.48, z: 4.45, r: 1.05 },   // WaterTrough
  { x: 4.05, z: -2.15, r: 1.15 },  // CarpenterBench
  { x: -3.75, z: 1.15, r: 1.18 },  // GrainCorner baskets/sacks
];

const DEFAULT_NPC_OBSTACLES: ObstacleCircle[] = [
  { x: 0.52, z: 3.85, r: 0.85 },   // NPC_Messenger fallback
  { x: -0.48, z: 4.35, r: 0.85 },  // NPC_Listener fallback
];

export const MIN_NPC_COLLISION_RADIUS_M = 0.85;

/**
 * Unpacks quantized (`KHR_mesh_quantization` with `normalized: true` Int16/Uint16)
 * or interleaved `position` attributes into a plain world-space Float32Array mesh
 * so `@recast-navigation/three` never feeds raw `[-32767..32767]` integers into Recast.
 */
export function dequantizeNavMeshForRecast(mesh: THREE.Mesh): {
  mesh: THREE.Mesh;
  dispose: () => void;
} {
  mesh.updateWorldMatrix(true, false);
  const srcPos = mesh.geometry.getAttribute('position');
  const count = srcPos ? srcPos.count : 0;
  const floatPositions = new Float32Array(count * 3);
  const v = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(srcPos, i);
    v.applyMatrix4(mesh.matrixWorld);
    floatPositions[i * 3] = v.x;
    floatPositions[i * 3 + 1] = v.y;
    floatPositions[i * 3 + 2] = v.z;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(floatPositions, 3));
  const srcIdx = mesh.geometry.getIndex();
  if (srcIdx) {
    geo.setIndex(srcIdx.clone());
  }

  const tmpMesh = new THREE.Mesh(geo);
  tmpMesh.updateMatrixWorld(true);
  return {
    mesh: tmpMesh,
    dispose: () => geo.dispose(),
  };
}

let recastInitialized = false;

export class NavigationSystem {
  private navMesh: NavMesh | null = null;
  private navQuery: NavMeshQuery | null = null;
  private bvhGroundMeshes: THREE.Mesh[] = [];
  private bvhColliderMeshes: THREE.Mesh[] = [];
  private syntheticNavMesh: THREE.Mesh | null = null;

  public bounds: WalkableBounds = { ...DEFAULT_COURTYARD_BOUNDS };
  public floorY = 0;
  public obstacles: ObstacleCircle[] = DEFAULT_COURTYARD_OBSTACLES.map((o) => ({ ...o }));
  private npcObstacles: ObstacleCircle[] = DEFAULT_NPC_OBSTACLES.map((o) => ({ ...o }));

  /**
   * Registers stationary NPC body circles (enforcing >= 0.85 m clearance)
   * so the first-person camera never clips into NPC arms, sleeves, or torsos.
   */
  public setDynamicNpcObstacles(circles: readonly ObstacleCircle[]): void {
    this.npcObstacles = circles.map((c) => ({
      x: c.x,
      z: c.z,
      r: Math.max(MIN_NPC_COLLISION_RADIUS_M, c.r),
    }));
  }

  public getDynamicNpcObstacles(): readonly ObstacleCircle[] {
    return this.npcObstacles;
  }

  private readonly raycaster = new THREE.Raycaster();
  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly _rayOrigin = new THREE.Vector3();
  private readonly _rayDir = new THREE.Vector3();
  private readonly _normalMatrix = new THREE.Matrix3();
  private readonly _wallNormal = new THREE.Vector3();

  constructor() {
    (this.raycaster as THREE.Raycaster & { firstHitOnly?: boolean }).firstHitOnly = true;
  }

  /**
   * Builds BVH acceleration structures on `NAV_*`, `COL_*`, and ground meshes,
   * derives walkable bounds/obstacles from scene manifest or `NAV_*` geometry
   * (falling back to Hof am Brunnen defaults only in legacy mode),
   * and generates a Recast SoloNavMesh asynchronously.
   */
  public async buildFromScene(options: {
    navMeshes: THREE.Mesh[];
    colMeshes: THREE.Mesh[];
    envRoot: THREE.Object3D | null;
    isLegacy?: boolean;
    sceneId?: string;
    navigation?: {
      bounds?: WalkableBounds;
      obstacles?: ObstacleCircle[];
    };
  }): Promise<void> {
    this.dispose();

    const { navMeshes, colMeshes, envRoot, isLegacy, sceneId, navigation } = options;

    // 1. Collect BVH ground targets
    const groundTargets: THREE.Mesh[] = [...navMeshes];
    if (groundTargets.length === 0 && envRoot) {
      envRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          if (
            m.name === 'CourtyardGround' ||
            m.name.startsWith('ENV_Ground') ||
            m.name.toLowerCase().includes('ground')
          ) {
            groundTargets.push(m);
          }
        }
      });
    }

    // Build BVH trees on ground & collider meshes
    for (const m of groundTargets) {
      this.ensureBvh(m);
    }
    for (const c of colMeshes) {
      c.updateWorldMatrix(true, false);
      this.ensureBvh(c);
    }
    this.bvhGroundMeshes = groundTargets;
    this.bvhColliderMeshes = [...colMeshes];

    // 2. Derive scene-specific walkable floor elevation, bounds & obstacles (Review N2, DEC-017)
    if (navMeshes.length > 0) {
      const navBox = new THREE.Box3();
      for (const m of navMeshes) {
        m.updateWorldMatrix(true, false);
        navBox.expandByObject(m);
      }
      this.floorY = navBox.isEmpty() ? 0 : (navBox.min.y + navBox.max.y) * 0.5;
    } else {
      this.floorY = 0;
    }
    this.groundPlane.constant = -this.floorY;

    const useLegacyDefaults =
      Boolean(isLegacy) || (sceneId === 'hof-am-brunnen' && navMeshes.length === 0);
    if (navigation?.bounds) {
      this.bounds = { ...navigation.bounds };
    } else if (navMeshes.length > 0) {
      this.bounds = this.computeBoundsFromMeshes(navMeshes, 0.25);
    } else if (useLegacyDefaults) {
      this.bounds = { ...DEFAULT_COURTYARD_BOUNDS };
    } else if (groundTargets.length > 0) {
      this.bounds = this.computeBoundsFromMeshes(groundTargets, 0.35);
    } else {
      this.bounds = { ...DEFAULT_COURTYARD_BOUNDS };
    }

    if (navigation?.obstacles) {
      this.obstacles = navigation.obstacles.map((o) => ({ ...o }));
    } else if (useLegacyDefaults) {
      this.obstacles = DEFAULT_COURTYARD_OBSTACLES.map((o) => ({ ...o }));
    } else {
      // Non-legacy scenes rely on BVH COL_* geometry or explicit manifest obstacles
      this.obstacles = [];
    }

    this.npcObstacles = useLegacyDefaults
      ? DEFAULT_NPC_OBSTACLES.map((o) => ({ ...o }))
      : [];

    // 3. Build Recast NavMesh from `NAV_*` (or synthetic walkable ground mesh)
    let navSourceMeshes: THREE.Mesh[] = navMeshes;
    if (navSourceMeshes.length === 0) {
      const geo = new THREE.PlaneGeometry(
        Math.max(0.5, this.bounds.maxX - this.bounds.minX),
        Math.max(0.5, this.bounds.maxZ - this.bounds.minZ),
        4,
        4,
      );
      geo.rotateX(-Math.PI / 2);
      const cx = (this.bounds.minX + this.bounds.maxX) / 2;
      const cz = (this.bounds.minZ + this.bounds.maxZ) / 2;
      const synth = new THREE.Mesh(geo);
      synth.position.set(cx, 0, cz);
      synth.updateMatrixWorld(true);
      this.syntheticNavMesh = synth;
      navSourceMeshes = [synth];
    }

    try {
      const [recastMod, recastThreeMod] = await Promise.all([
        import('recast-navigation'),
        import('@recast-navigation/three'),
      ]);

      if (!recastInitialized) {
        await recastMod.init();
        recastInitialized = true;
      }

      // Unpack quantized (KHR_mesh_quantization normalized Int16) / interleaved position attributes
      // into world-space Float32Array geometries because @recast-navigation/three copies raw
      // positionAttribute.array without respecting `normalized: true`.
      const unpacked = navSourceMeshes
        .filter((m) => Boolean(m.geometry?.getAttribute('position')))
        .map((m) => dequantizeNavMeshForRecast(m));

      try {
        const result = recastThreeMod.threeToSoloNavMesh(
          unpacked.map((u) => u.mesh),
          {
            cs: 0.15,
            ch: 0.1,
            walkableSlopeAngle: 35,
            walkableHeight: 16,
            walkableClimb: 3,
            walkableRadius: 3,
            maxEdgeLen: 12,
            maxSimplificationError: 1.3,
            minRegionArea: 4,
            mergeRegionArea: 10,
          },
        );

        if (result.success && result.navMesh) {
          this.navMesh = result.navMesh;
          this.navQuery = new recastMod.NavMeshQuery(result.navMesh);
        }
      } finally {
        for (const u of unpacked) {
          u.dispose();
        }
      }
    } catch (err) {
      // Graceful fallback: BVH + obstacle avoidance still works cleanly
      console.warn('[NavigationSystem] Recast NavMesh fallback to BVH steering:', err);
      this.navMesh = null;
      this.navQuery = null;
    }
  }

  private computeBoundsFromMeshes(meshes: THREE.Mesh[], inset: number): WalkableBounds {
    const box = new THREE.Box3();
    for (const m of meshes) {
      m.updateWorldMatrix(true, false);
      box.expandByObject(m);
    }
    if (box.isEmpty()) {
      return { ...DEFAULT_COURTYARD_BOUNDS };
    }
    const widthX = box.max.x - box.min.x;
    const widthZ = box.max.z - box.min.z;
    const padX = widthX > inset * 3 ? inset : 0;
    const padZ = widthZ > inset * 3 ? inset : 0;
    return {
      minX: box.min.x + padX,
      maxX: box.max.x - padX,
      minZ: box.min.z + padZ,
      maxZ: box.max.z - padZ,
    };
  }

  public hasRecastNavMesh(): boolean {
    return this.navQuery !== null;
  }

  /**
   * Raycasts screen NDC coordinates onto walkable ground (via three-mesh-bvh,
   * falling back to mathematical Y=0 plane).
   */
  public raycastGround(
    ndc: THREE.Vector2,
    camera: THREE.Camera,
  ): THREE.Vector3 | null {
    this.raycaster.setFromCamera(ndc, camera);
    if (this.raycaster.ray.direction.y >= -0.04) {
      return null; // Clicked sky / upper walls above horizon
    }

    if (this.bvhGroundMeshes.length > 0) {
      const hits = this.raycaster.intersectObjects(this.bvhGroundMeshes, false);
      if (hits.length > 0) {
        return hits[0].point.clone();
      }
    }

    const hit = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.groundPlane, hit)) {
      return hit;
    }
    return null;
  }

  /**
   * Computes a walkable path of XZ waypoints from `start` to `goal` using Recast NavMesh
   * when available, refined through obstacle collision clamping.
   */
  public findPath(start: THREE.Vector3, goal: THREE.Vector3): THREE.Vector3[] {
    const safeGoal = this.resolveCollisions(goal.x, goal.z);

    if (this.navQuery) {
      try {
        const res = this.navQuery.computePath(
          { x: start.x, y: this.floorY, z: start.z },
          { x: safeGoal.x, y: this.floorY, z: safeGoal.z },
        );
        if (res.success && res.path && res.path.length > 0) {
          const waypoints: THREE.Vector3[] = [];
          for (let i = 1; i < res.path.length; i++) {
            const p = res.path[i];
            const resolved = this.resolveCollisions(p.x, p.z);
            waypoints.push(new THREE.Vector3(resolved.x, this.floorY, resolved.z));
          }
          if (waypoints.length > 0) {
            return waypoints;
          }
        }
      } catch {
        // Fall through to obstacle-aware direct waypoint
      }
    }

    return [new THREE.Vector3(safeGoal.x, this.floorY, safeGoal.z)];
  }

  /**
   * Resolves player XZ movement against BVH `COL_*` walls, circular props/NPCs,
   * and courtyard perimeter bounds.
   */
  public resolveCollisions(
    nx: number,
    nz: number,
    prevX?: number,
    prevZ?: number,
  ): { x: number; z: number } {
    let x = THREE.MathUtils.clamp(nx, this.bounds.minX, this.bounds.maxX);
    let z = THREE.MathUtils.clamp(nz, this.bounds.minZ, this.bounds.maxZ);

    // BVH wall ray check when `COL_*` meshes exist
    if (
      this.bvhColliderMeshes.length > 0 &&
      prevX !== undefined &&
      prevZ !== undefined
    ) {
      const dx = x - prevX;
      const dz = z - prevZ;
      const moveDist = Math.hypot(dx, dz);
      if (moveDist > 1e-4) {
        const wallClearance = 0.35;
        this._rayOrigin.set(prevX, this.floorY + 0.9, prevZ);
        this._rayDir.set(dx / moveDist, 0, dz / moveDist);
        this.raycaster.set(this._rayOrigin, this._rayDir);
        this.raycaster.far = moveDist + wallClearance;
        const wallHits = this.raycaster.intersectObjects(this.bvhColliderMeshes, false);
        if (wallHits.length > 0 && wallHits[0].distance < moveDist + wallClearance) {
          // Transform local face normal into world space via normalMatrix (Review H4)
          const hit = wallHits[0];
          const localNormal = hit.face?.normal;
          if (localNormal) {
            hit.object.updateWorldMatrix(true, false);
            this._normalMatrix.getNormalMatrix(hit.object.matrixWorld);
            this._wallNormal.copy(localNormal).applyMatrix3(this._normalMatrix);
            this._wallNormal.y = 0;
            const nLenSq = this._wallNormal.lengthSq();
            if (nLenSq > 1e-6) {
              this._wallNormal.multiplyScalar(1 / Math.sqrt(nLenSq));
              let dot = dx * this._wallNormal.x + dz * this._wallNormal.z;
              // Handle double-sided collider back-faces so normal always opposes movement
              if (dot > 0) {
                this._wallNormal.negate();
                dot = -dot;
              }
              const slideX = dx - dot * this._wallNormal.x;
              const slideZ = dz - dot * this._wallNormal.z;
              x = prevX + slideX;
              z = prevZ + slideZ;

              // Verify the slid position does not penetrate another collider (corner safety)
              const slideDist = Math.hypot(slideX, slideZ);
              if (slideDist > 1e-4) {
                this._rayDir.set(slideX / slideDist, 0, slideZ / slideDist);
                this.raycaster.set(this._rayOrigin, this._rayDir);
                this.raycaster.far = slideDist + wallClearance;
                const secondHits = this.raycaster.intersectObjects(this.bvhColliderMeshes, false);
                if (secondHits.length > 0 && secondHits[0].distance < slideDist + wallClearance) {
                  x = prevX;
                  z = prevZ;
                }
              }
            } else {
              x = prevX;
              z = prevZ;
            }
          } else {
            x = prevX;
            z = prevZ;
          }
        }
        this.raycaster.far = Infinity;
      }
    }

    // Circular obstacle push-out (2 passes so overlapping NPC/prop circles settle cleanly)
    for (let pass = 0; pass < 2; pass++) {
      for (const ob of this.obstacles) {
        const dx = x - ob.x;
        const dz = z - ob.z;
        const d = Math.hypot(dx, dz);
        if (d < ob.r && d > 1e-4) {
          x = ob.x + (dx / d) * ob.r;
          z = ob.z + (dz / d) * ob.r;
        }
      }
      for (const ob of this.npcObstacles) {
        const dx = x - ob.x;
        const dz = z - ob.z;
        const d = Math.hypot(dx, dz);
        if (d < ob.r) {
          const dirX = d > 1e-4 ? dx / d : 0;
          const dirZ = d > 1e-4 ? dz / d : -1;
          x = ob.x + dirX * ob.r;
          z = ob.z + dirZ * ob.r;
        }
      }
    }

    return {
      x: THREE.MathUtils.clamp(x, this.bounds.minX, this.bounds.maxX),
      z: THREE.MathUtils.clamp(z, this.bounds.minZ, this.bounds.maxZ),
    };
  }

  public dispose(): void {
    this.navQuery?.destroy();
    this.navQuery = null;
    this.navMesh?.destroy();
    this.navMesh = null;
    if (this.syntheticNavMesh) {
      this.syntheticNavMesh.geometry.dispose();
      this.syntheticNavMesh = null;
    }
    this.bvhGroundMeshes = [];
    this.bvhColliderMeshes = [];
  }

  private ensureBvh(mesh: THREE.Mesh): void {
    const geo = mesh.geometry as THREE.BufferGeometry & {
      boundsTree?: unknown;
      computeBoundsTree?: () => void;
    };
    if (geo && !geo.boundsTree && typeof geo.computeBoundsTree === 'function') {
      geo.computeBoundsTree();
    }
  }
}
