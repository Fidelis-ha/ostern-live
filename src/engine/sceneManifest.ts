/**
 * Scene Package Manifest Types & Parser (Bibel §4 & §5)
 *
 * Every scene under `public/scenes/<sceneId>/` is described by a `scene.json`
 * validated against `public/scenes/scene.schema.json`.
 */

export type QualityTier = 'low' | 'medium' | 'high';
export type RenderQualityTier = QualityTier | 'ultra';

export type CharacterRole = 'hero' | 'npc' | 'passerby' | 'animal';

export type Vec3Tuple = [number, number, number];

/** Bibel §5 node naming prefixes (Blender ⇄ glTF ⇄ Code). */
export const SCENE_NODE_PREFIXES = [
  'ENV_',
  'PROP_',
  'NPC_',
  'ANIMAL_',
  'COL_',
  'NAV_',
  'POI_',
  'CAM_',
  'AUDIO_',
  'SPAWN_Player',
] as const;

export type SceneNodePrefix = (typeof SCENE_NODE_PREFIXES)[number];

export interface TierMap {
  low: string;
  medium: string;
  high: string;
}

export interface SunConfig {
  /** Normalized or world-space directional vector [x, y, z]. */
  direction: Vec3Tuple;
  /** Light intensity (e.g. 3.2). */
  intensity: number;
  /** Hex color string (e.g. "#fff6ea"). */
  color: string;
}

export interface ReflectionProbeConfig {
  /** Probe identifier (e.g. "WaterTrough", "CourtyardWell"). */
  id: string;
  /** World-space position or POI empty name. */
  position?: Vec3Tuple;
  poi?: string;
  /** Optional baked CubeMap / equirectangular / KTX2 environment texture path. */
  texture?: string;
  /** Resolution when captured locally at runtime (default 128). */
  resolution?: number;
  /** Mesh name substring(s) that receive this reflection probe. */
  targets?: string[];
}

export interface EnvironmentConfig {
  /** Relative paths to environment GLBs per quality tier. */
  tiers: TierMap;
  /** Relative directories (or files) for baked lightmaps per quality tier. */
  lightmaps?: Partial<TierMap>;
  /** Multiplier for baked lightmap intensity (default 1.0). */
  lightmapIntensity?: number;
  /** Relative path to HDRI / KTX2 environment map. */
  hdri: string;
  /** Optional legacy ambient occlusion texture (e.g. courtyard_ao.jpg). */
  groundAo?: string;
  /** Optional lighting metadata JSON (e.g. lightmap atlas map + L2-SH coefficients). */
  lightingConfig?: string;
  /** Optional baked L2 Spherical Harmonics light probe (9 RGB tuples). */
  lightProbeSH?: Vec3Tuple[];
  /** Optional local reflection probes for reflective water surfaces. */
  reflectionProbes?: ReflectionProbeConfig[];
  /** Directional sunlight configuration. */
  sun: SunConfig;
}

export interface CharacterLodAssets {
  lod0?: string;
  lod1?: string;
  lod2?: string;
}

export interface CharacterManifestEntry {
  /** Node / character ID following Bibel §5 (e.g. "NPC_Messenger"). */
  id: string;
  /** Relative path to primary character GLB (or embedded in environment if same/legacy). */
  asset: string;
  /** Optional lower-LOD character assets per quality tier. */
  tierAssets?: Partial<TierMap>;
  /** Optional explicit distance-based LOD meshes (LOD0/LOD1/LOD2). */
  lodAssets?: CharacterLodAssets;
  /** Spawn Empty node name in environment GLB (Bibel §5: `POI_*`). */
  spawn: string;
  /** Default animation clip name (Bibel §5: `<Rolle>_<Aktion>[_<Variante>]`). */
  defaultClip: string;
  /** Voice set identifier matching `voices_manifest.json`. */
  voiceSet?: string;
  /** Character importance role for LOD & budget allocation. */
  role: CharacterRole;
}

export interface ZoneManifestEntry {
  /** Unique zone identifier (e.g. "WaterTrough"). */
  id: string;
  /** Empty node name in environment GLB (Bibel §5: `POI_*`). */
  poi: string;
  /** Focus/trigger radius in meters (default 3.5 m per Bibel §9). */
  radius: number;
  /** Ambient audio clip IDs active in this zone. */
  ambient?: string[];
}

export interface AudioManifestConfig {
  /** Relative path to voices_manifest.json. */
  voices: string;
  /** Relative path to ambient_manifest.json (optional for legacy scenes). */
  ambient?: string;
}

export interface PlayerConfig {
  /** Spawn Empty node name (Bibel §5: `SPAWN_Player`). */
  spawn: string;
  /** Eye height in meters (1.62 m per Bibel §11). */
  eyeHeight: number;
}

export interface SceneNavigationConfig {
  /** Optional explicit XZ walkable perimeter bounds in world meters. */
  bounds?: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
  };
  /** Optional circular prop/landmark obstacles in world meters. */
  obstacles?: Array<{ x: number; z: number; r: number }>;
}

export interface SceneManifest {
  /** Optional JSON Schema reference. */
  $schema?: string;
  /** Unique scene slug (matches folder name under `public/scenes/<id>/`). */
  id: string;
  /** Human-readable scene title (e.g. "Hof am Brunnen"). */
  title: string;
  /** In-world time of day (HH:MM, e.g. "08:14"). */
  timeOfDay: string;
  /** Display location string (e.g. "Jerusalem · Hof am Brunnen"). */
  location: string;
  /** True while this scene still points to pre-M1 legacy assets. */
  legacy?: boolean;
  /** Environment geometry, lightmaps, HDRI, and sun setup. */
  environment: EnvironmentConfig;
  /** Characters present in the scene. */
  characters: CharacterManifestEntry[];
  /** Interactive / acoustic zones. */
  zones: ZoneManifestEntry[];
  /** Relative path to compiled Ink JSON (`dialog.json`), optional in legacy mode. */
  dialog?: string;
  /** Optional relative path to shared animation clip library GLB (unified 56-bone skeleton). */
  sharedAnimations?: string;
  /** Optional relative path to deterministic 22-second demo camera/voice timeline JSON. */
  demoTimeline?: string;
  /** Audio manifests for voices and ambient loops. */
  audio: AudioManifestConfig;
  /** Player spawn and camera height. */
  player: PlayerConfig;
  /** Optional scene-specific walkable bounds & circular obstacles. */
  navigation?: SceneNavigationConfig;
  /** Relative path to demo camera timeline JSON or legacy demo MP4. */
  demo?: string;
}

export class SceneManifestError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SceneManifestError';
  }
}

const VALID_ROLES = new Set<CharacterRole>(['hero', 'npc', 'passerby', 'animal']);
const ID_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
const COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function isFiniteNumber(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v);
}

function isVec3(v: unknown): v is Vec3Tuple {
  return (
    Array.isArray(v) &&
    v.length === 3 &&
    v.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function assertSafeAssetPath(sceneId: string, value: unknown, fieldName: string): void {
  if (!isNonEmptyString(value)) {
    throw new SceneManifestError(`${fieldName} must be a non-empty path.`);
  }
  resolveSceneAssetUrl(sceneId, value);
}

/**
 * Runtime validator & parser for `scene.json` (lightweight, browser-safe,
 * mirrors `public/scenes/scene.schema.json` without needing Ajv in the bundle).
 */
export function parseSceneManifest(raw: unknown): SceneManifest {
  if (!isRecord(raw)) {
    throw new SceneManifestError('Scene manifest must be a JSON object.');
  }

  if (typeof raw.id !== 'string' || !ID_REGEX.test(raw.id)) {
    throw new SceneManifestError(`Invalid scene id: ${String(raw.id)}`);
  }
  const sceneId = raw.id;

  if (!isNonEmptyString(raw.title)) {
    throw new SceneManifestError('Scene manifest requires a non-empty title.');
  }
  if (typeof raw.timeOfDay !== 'string' || !TIME_REGEX.test(raw.timeOfDay)) {
    throw new SceneManifestError(`Invalid timeOfDay (expected HH:MM): ${String(raw.timeOfDay)}`);
  }
  if (!isNonEmptyString(raw.location)) {
    throw new SceneManifestError('Scene manifest requires a non-empty location.');
  }
  if (raw.legacy !== undefined && typeof raw.legacy !== 'boolean') {
    throw new SceneManifestError('Scene manifest field "legacy" must be a boolean.');
  }

  if (!isRecord(raw.environment)) {
    throw new SceneManifestError('Scene manifest requires an environment section.');
  }
  const env = raw.environment;
  if (!isRecord(env.tiers)) {
    throw new SceneManifestError('environment.tiers is required.');
  }
  for (const tier of ['low', 'medium', 'high'] as const) {
    assertSafeAssetPath(sceneId, env.tiers[tier], `environment.tiers.${tier}`);
  }
  if (env.lightmaps !== undefined) {
    if (!isRecord(env.lightmaps)) {
      throw new SceneManifestError('environment.lightmaps must be an object.');
    }
    for (const tier of ['low', 'medium', 'high'] as const) {
      if (env.lightmaps[tier] !== undefined) {
        assertSafeAssetPath(sceneId, env.lightmaps[tier], `environment.lightmaps.${tier}`);
      }
    }
  }
  if (
    env.lightmapIntensity !== undefined &&
    (!isFiniteNumber(env.lightmapIntensity) ||
      env.lightmapIntensity < 0 ||
      env.lightmapIntensity > 5)
  ) {
    throw new SceneManifestError('environment.lightmapIntensity must be in range [0, 5].');
  }
  assertSafeAssetPath(sceneId, env.hdri, 'environment.hdri');
  if (env.groundAo !== undefined) {
    assertSafeAssetPath(sceneId, env.groundAo, 'environment.groundAo');
  }
  if (env.lightingConfig !== undefined) {
    assertSafeAssetPath(sceneId, env.lightingConfig, 'environment.lightingConfig');
  }
  if (env.reflectionProbes !== undefined) {
    if (!Array.isArray(env.reflectionProbes)) {
      throw new SceneManifestError('environment.reflectionProbes must be an array.');
    }
    for (const probe of env.reflectionProbes) {
      if (!isRecord(probe) || !isNonEmptyString(probe.id)) {
        throw new SceneManifestError('Each reflection probe requires a non-empty id.');
      }
      if (probe.texture !== undefined) {
        assertSafeAssetPath(sceneId, probe.texture, `environment.reflectionProbes.${probe.id}.texture`);
      }
    }
  }
  if (!isRecord(env.sun)) {
    throw new SceneManifestError('environment.sun is required.');
  }
  if (!isVec3(env.sun.direction)) {
    throw new SceneManifestError('environment.sun.direction must be a [x, y, z] tuple.');
  }
  if (!isFiniteNumber(env.sun.intensity) || env.sun.intensity < 0) {
    throw new SceneManifestError('environment.sun.intensity must be a non-negative number.');
  }
  if (typeof env.sun.color !== 'string' || !COLOR_REGEX.test(env.sun.color)) {
    throw new SceneManifestError(`Invalid sun color: ${String(env.sun.color)}`);
  }

  if (!Array.isArray(raw.characters)) {
    throw new SceneManifestError('Scene manifest requires a characters array.');
  }
  for (const ch of raw.characters) {
    if (!isRecord(ch)) {
      throw new SceneManifestError('Each character entry must be an object.');
    }
    if (typeof ch.id !== 'string' || !/^(NPC|ANIMAL)_[A-Za-z0-9_]+$/.test(ch.id)) {
      throw new SceneManifestError(`Invalid character id: ${String(ch.id)}`);
    }
    assertSafeAssetPath(sceneId, ch.asset, `characters.${ch.id}.asset`);
    if (ch.tierAssets !== undefined) {
      if (!isRecord(ch.tierAssets)) {
        throw new SceneManifestError(`Character ${ch.id} tierAssets must be an object.`);
      }
      for (const tier of ['low', 'medium', 'high'] as const) {
        if (ch.tierAssets[tier] !== undefined) {
          assertSafeAssetPath(sceneId, ch.tierAssets[tier], `characters.${ch.id}.tierAssets.${tier}`);
        }
      }
    }
    if (ch.lodAssets !== undefined) {
      if (!isRecord(ch.lodAssets)) {
        throw new SceneManifestError(`Character ${ch.id} lodAssets must be an object.`);
      }
      for (const lod of ['lod0', 'lod1', 'lod2'] as const) {
        if (ch.lodAssets[lod] !== undefined) {
          assertSafeAssetPath(sceneId, ch.lodAssets[lod], `characters.${ch.id}.lodAssets.${lod}`);
        }
      }
    }
    if (!isNonEmptyString(ch.spawn)) {
      throw new SceneManifestError(`Character ${ch.id} requires a non-empty spawn.`);
    }
    if (!isNonEmptyString(ch.defaultClip)) {
      throw new SceneManifestError(`Character ${ch.id} requires a non-empty defaultClip.`);
    }
    if (ch.voiceSet !== undefined && !isNonEmptyString(ch.voiceSet)) {
      throw new SceneManifestError(`Character ${ch.id} voiceSet must be a non-empty string.`);
    }
    if (!VALID_ROLES.has(ch.role as CharacterRole)) {
      throw new SceneManifestError(`Character ${ch.id} has invalid role: ${String(ch.role)}`);
    }
  }

  if (!Array.isArray(raw.zones)) {
    throw new SceneManifestError('Scene manifest requires a zones array.');
  }
  for (const z of raw.zones) {
    if (
      !isRecord(z) ||
      !isNonEmptyString(z.id) ||
      !isNonEmptyString(z.poi) ||
      !isFiniteNumber(z.radius) ||
      z.radius <= 0
    ) {
      throw new SceneManifestError('Invalid zone entry in scene manifest.');
    }
    if (z.ambient !== undefined) {
      if (!Array.isArray(z.ambient) || !z.ambient.every((a) => isNonEmptyString(a))) {
        throw new SceneManifestError(`Zone ${z.id} ambient must be an array of non-empty strings.`);
      }
    }
  }

  if (raw.dialog !== undefined) {
    assertSafeAssetPath(sceneId, raw.dialog, 'dialog');
  }
  if (raw.sharedAnimations !== undefined) {
    assertSafeAssetPath(sceneId, raw.sharedAnimations, 'sharedAnimations');
  }
  if (raw.demoTimeline !== undefined) {
    assertSafeAssetPath(sceneId, raw.demoTimeline, 'demoTimeline');
  }
  if (raw.demo !== undefined) {
    assertSafeAssetPath(sceneId, raw.demo, 'demo');
  }

  if (!isRecord(raw.audio)) {
    throw new SceneManifestError('Scene manifest requires an audio section.');
  }
  assertSafeAssetPath(sceneId, raw.audio.voices, 'audio.voices');
  if (raw.audio.ambient !== undefined) {
    assertSafeAssetPath(sceneId, raw.audio.ambient, 'audio.ambient');
  }

  if (!isRecord(raw.player) || !isNonEmptyString(raw.player.spawn) || !isFiniteNumber(raw.player.eyeHeight)) {
    throw new SceneManifestError('Scene manifest requires non-empty player.spawn and finite player.eyeHeight.');
  }
  if (raw.player.eyeHeight < 0.5 || raw.player.eyeHeight > 2.5) {
    throw new SceneManifestError(`player.eyeHeight out of range [0.5, 2.5]: ${raw.player.eyeHeight}`);
  }

  if (raw.navigation !== undefined) {
    if (!isRecord(raw.navigation)) {
      throw new SceneManifestError('Scene manifest navigation must be an object.');
    }
    if (raw.navigation.bounds !== undefined) {
      const b = raw.navigation.bounds;
      if (
        !isRecord(b) ||
        !isFiniteNumber(b.minX) ||
        !isFiniteNumber(b.maxX) ||
        !isFiniteNumber(b.minZ) ||
        !isFiniteNumber(b.maxZ) ||
        b.minX >= b.maxX ||
        b.minZ >= b.maxZ
      ) {
        throw new SceneManifestError('navigation.bounds requires valid minX < maxX and minZ < maxZ.');
      }
    }
    if (raw.navigation.obstacles !== undefined) {
      if (!Array.isArray(raw.navigation.obstacles)) {
        throw new SceneManifestError('navigation.obstacles must be an array.');
      }
      for (const ob of raw.navigation.obstacles) {
        if (
          !isRecord(ob) ||
          !isFiniteNumber(ob.x) ||
          !isFiniteNumber(ob.z) ||
          !isFiniteNumber(ob.r) ||
          ob.r <= 0
        ) {
          throw new SceneManifestError('Each navigation.obstacles entry requires finite x, z, and r > 0.');
        }
      }
    }
  }

  return raw as unknown as SceneManifest;
}

/**
 * Resolves a scene-relative path (including `../../shared/...`) against `/scenes/<sceneId>/`.
 * Clamps and rejects directory traversal escaping `/scenes/<sceneId>/` and `/shared/` (Review M6).
 */
export function resolveSceneAssetUrl(sceneId: string, relativePath: string): string {
  if (!isNonEmptyString(relativePath) || relativePath.includes('\0') || relativePath.includes('\\')) {
    throw new SceneManifestError(`Invalid asset path: ${String(relativePath)}`);
  }

  // External HTTP(S) and protocol-relative URLs pass through unchanged
  if (/^(https?:)?\/\//.test(relativePath)) {
    return relativePath;
  }

  // Root-relative URLs are normalized and checked against allowed /scenes/ or /shared/ roots
  if (relativePath.startsWith('/')) {
    const normalized: string[] = [];
    for (const seg of relativePath.split('/')) {
      if (!seg || seg === '.') continue;
      if (seg === '..') {
        if (normalized.length === 0) {
          throw new SceneManifestError(`Path traversal outside root rejected: ${relativePath}`);
        }
        normalized.pop();
      } else {
        normalized.push(seg);
      }
    }
    if (normalized[0] !== 'scenes' && normalized[0] !== 'shared') {
      throw new SceneManifestError(
        `Root-relative asset path must reside under /scenes/ or /shared/: ${relativePath}`,
      );
    }
    return `/${normalized.join('/')}`;
  }

  if (!ID_REGEX.test(sceneId)) {
    throw new SceneManifestError(`Invalid sceneId for asset resolution: ${sceneId}`);
  }

  const resolved = ['scenes', sceneId];
  const relSegments = relativePath.split('/');
  for (const seg of relSegments) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      if (resolved.length === 0) {
        throw new SceneManifestError(
          `Asset path traverses above allowed root: ${relativePath}`,
        );
      }
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }

  const isInOwnScene = resolved[0] === 'scenes' && resolved[1] === sceneId && resolved.length >= 3;
  const isInShared = resolved[0] === 'shared' && resolved.length >= 2;
  if (!isInOwnScene && !isInShared) {
    throw new SceneManifestError(
      `Asset path escapes /scenes/${sceneId}/ and /shared/: ${relativePath}`,
    );
  }

  return `/${resolved.join('/')}`;
}

/** Returns the resolved environment GLB URL for the requested quality tier. */
export function resolveEnvironmentAssetUrl(
  manifest: SceneManifest,
  tier: RenderQualityTier,
): string {
  const effectiveTier: QualityTier = tier === 'ultra' ? 'high' : tier;
  return resolveSceneAssetUrl(manifest.id, manifest.environment.tiers[effectiveTier]);
}

/** Returns the resolved lightmap directory URL for a quality tier, if configured. */
export function resolveLightmapBaseUrl(
  manifest: SceneManifest,
  tier: RenderQualityTier,
): string | null {
  const lm = manifest.environment.lightmaps;
  if (!lm) return null;
  const effectiveTier: QualityTier = tier === 'ultra' ? 'high' : tier;
  const chosen =
    lm[effectiveTier] ??
    (effectiveTier === 'high' ? lm.medium ?? lm.low : effectiveTier === 'medium' ? lm.low ?? lm.high : lm.medium ?? lm.high);
  return chosen ? resolveSceneAssetUrl(manifest.id, chosen) : null;
}

/** Returns the resolved character asset URL for a given quality tier. */
export function resolveCharacterAssetUrl(
  manifest: SceneManifest,
  entry: CharacterManifestEntry,
  tier: RenderQualityTier,
): string {
  const effectiveTier: QualityTier = tier === 'ultra' ? 'high' : tier;
  const tierAsset = entry.tierAssets?.[effectiveTier];
  return resolveSceneAssetUrl(manifest.id, tierAsset ?? entry.asset);
}
