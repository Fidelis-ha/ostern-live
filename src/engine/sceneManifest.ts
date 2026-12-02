/**
 * Scene Package Manifest Types (Bibel §4)
 *
 * Every scene under `public/scenes/<sceneId>/` is described by a `scene.json`
 * validated against `public/scenes/scene.schema.json`.
 */

export type QualityTier = 'low' | 'medium' | 'high';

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
  /** Directional sunlight configuration. */
  sun: SunConfig;
}

export interface CharacterManifestEntry {
  /** Node / character ID following Bibel §5 (e.g. "NPC_Messenger"). */
  id: string;
  /** Relative path to primary character GLB (or embedded in environment if empty/legacy). */
  asset: string;
  /** Optional lower-LOD character assets per quality tier. */
  tierAssets?: Partial<TierMap>;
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
  /** Audio manifests for voices and ambient loops. */
  audio: AudioManifestConfig;
  /** Player spawn and camera height. */
  player: PlayerConfig;
  /** Relative path to demo camera timeline JSON or legacy demo MP4. */
  demo?: string;
}
