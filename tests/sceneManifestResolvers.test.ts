import { describe, expect, it } from 'vitest';
import {
  parseSceneManifest,
  resolveCharacterAssetUrl,
  resolveLightmapBaseUrl,
  resolveSceneAssetUrl,
  SceneManifestError,
  type SceneManifest,
} from '../src/engine/sceneManifest';

function validRaw(): Record<string, unknown> {
  return {
    id: 'test-hof',
    title: 'Testhof',
    timeOfDay: '08:14',
    location: 'Jerusalem · Testhof',
    environment: {
      tiers: {
        low: 'env_low.glb',
        medium: 'env_med.glb',
        high: 'env_high.glb',
      },
      hdri: '../../shared/hdri/morning_sky.hdr',
      sun: { direction: [0, 1, 0], intensity: 2.5, color: '#fff6ea' },
    },
    characters: [
      {
        id: 'NPC_Test',
        asset: 'characters/test.glb',
        spawn: 'POI_Test',
        defaultClip: 'Idle_Test',
        role: 'npc',
      },
    ],
    zones: [{ id: 'TestZone', poi: 'POI_Test', radius: 3.5 }],
    audio: { voices: 'audio/voices_manifest.json' },
    player: { spawn: 'SPAWN_Player', eyeHeight: 1.62 },
  };
}

function parseWith(mutator: (raw: Record<string, unknown>) => void): SceneManifest {
  const raw = validRaw();
  mutator(raw);
  return parseSceneManifest(raw);
}

describe('resolveSceneAssetUrl path handling', () => {
  it('keeps absolute, root-relative and protocol-relative URLs untouched', () => {
    expect(resolveSceneAssetUrl('test-hof', 'https://cdn.example/asset.glb')).toBe(
      'https://cdn.example/asset.glb',
    );
    expect(resolveSceneAssetUrl('test-hof', '/shared/asset.glb')).toBe('/shared/asset.glb');
    expect(resolveSceneAssetUrl('test-hof', '//cdn.example/asset.glb')).toBe(
      '//cdn.example/asset.glb',
    );
  });

  it('normalizes relative, shared and repeated parent segments', () => {
    expect(resolveSceneAssetUrl('test-hof', 'audio/../lightmaps/1k')).toBe(
      '/scenes/test-hof/lightmaps/1k',
    );
    expect(resolveSceneAssetUrl('test-hof', '../../shared/hdri/sky.hdr')).toBe(
      '/shared/hdri/sky.hdr',
    );
    expect(resolveSceneAssetUrl('test-hof', './characters/./test.glb')).toBe(
      '/scenes/test-hof/characters/test.glb',
    );
  });
});

describe('resolveLightmapBaseUrl fallbacks', () => {
  it('returns null when the manifest has no lightmaps', () => {
    expect(resolveLightmapBaseUrl(parseSceneManifest(validRaw()), 'high')).toBeNull();
  });

  it('falls back to the next available tier when a requested tier is missing', () => {
    const raw = validRaw();
    (raw.environment as Record<string, unknown>).lightmaps = { medium: 'lightmaps/1k' };
    const manifest = parseSceneManifest(raw);

    expect(resolveLightmapBaseUrl(manifest, 'low')).toBe('/scenes/test-hof/lightmaps/1k');
    expect(resolveLightmapBaseUrl(manifest, 'medium')).toBe('/scenes/test-hof/lightmaps/1k');
    expect(resolveLightmapBaseUrl(manifest, 'high')).toBe('/scenes/test-hof/lightmaps/1k');
    expect(resolveLightmapBaseUrl(manifest, 'ultra')).toBe('/scenes/test-hof/lightmaps/1k');
  });
});

describe('resolveCharacterAssetUrl tier selection', () => {
  it('uses tierAssets when present and falls back to the primary asset otherwise', () => {
    const raw = validRaw();
    (raw.characters as Array<Record<string, unknown>>)[0].tierAssets = {
      low: 'characters/test_lod1.glb',
    };
    const manifest = parseSceneManifest(raw);

    expect(resolveCharacterAssetUrl(manifest, manifest.characters[0], 'low')).toBe(
      '/scenes/test-hof/characters/test_lod1.glb',
    );
    expect(resolveCharacterAssetUrl(manifest, manifest.characters[0], 'medium')).toBe(
      '/scenes/test-hof/characters/test.glb',
    );
    expect(resolveCharacterAssetUrl(manifest, manifest.characters[0], 'ultra')).toBe(
      '/scenes/test-hof/characters/test.glb',
    );
  });
});

describe('parseSceneManifest negative validation', () => {
  it('rejects invalid character roles', () => {
    expect(() =>
      parseWith((raw) => {
        (raw.characters as Array<Record<string, unknown>>)[0].role = 'villain';
      }),
    ).toThrow(SceneManifestError);
  });

  it('rejects malformed sun color and direction', () => {
    expect(() =>
      parseWith((raw) => {
        const sun = (raw.environment as Record<string, Record<string, unknown>>).sun;
        sun.color = 'fff6ea';
      }),
    ).toThrow(SceneManifestError);
    expect(() =>
      parseWith((raw) => {
        const sun = (raw.environment as Record<string, Record<string, unknown>>).sun;
        sun.direction = [0, 1];
      }),
    ).toThrow(SceneManifestError);
  });

  it('rejects zones without a positive radius and eye heights outside the Bibel range', () => {
    expect(() =>
      parseWith((raw) => {
        (raw.zones as Array<Record<string, unknown>>)[0].radius = 0;
      }),
    ).toThrow(SceneManifestError);
    expect(() =>
      parseWith((raw) => {
        (raw.player as Record<string, unknown>).eyeHeight = 3.5;
      }),
    ).toThrow(SceneManifestError);
  });

  it('rejects ids with uppercase characters or spaces, and invalid times', () => {
    expect(() => parseWith((raw) => (raw.id = 'Test Hof'))).toThrow(SceneManifestError);
    expect(() => parseWith((raw) => (raw.timeOfDay = '24:00'))).toThrow(SceneManifestError);
    expect(() => parseWith((raw) => (raw.location = '   '))).toThrow(SceneManifestError);
  });

  it('rejects path traversal escaping /scenes/<id> and /shared (Review M6)', () => {
    expect(() => resolveSceneAssetUrl('test-hof', '../../../etc/passwd')).toThrow(
      SceneManifestError,
    );
    expect(() => resolveSceneAssetUrl('test-hof', '../../other-scene/secret.glb')).toThrow(
      SceneManifestError,
    );
    expect(() => resolveSceneAssetUrl('test-hof', '../other-scene/env.glb')).toThrow(
      SceneManifestError,
    );
    expect(() => resolveSceneAssetUrl('test-hof', '/etc/passwd')).toThrow(SceneManifestError);
    expect(() =>
      parseWith((raw) => {
        (raw.environment as Record<string, Record<string, unknown>>).tiers.low =
          '../../../secret.glb';
      }),
    ).toThrow(SceneManifestError);
  });

  it('rejects missing character spawn/defaultClip and malformed optional navigation config (Review M6)', () => {
    expect(() =>
      parseWith((raw) => {
        (raw.characters as Array<Record<string, unknown>>)[0].spawn = '';
      }),
    ).toThrow(SceneManifestError);
    expect(() =>
      parseWith((raw) => {
        (raw.characters as Array<Record<string, unknown>>)[0].defaultClip = '';
      }),
    ).toThrow(SceneManifestError);
    expect(() =>
      parseWith((raw) => {
        raw.navigation = { bounds: { minX: 5, maxX: -5, minZ: -5, maxZ: 5 } };
      }),
    ).toThrow(SceneManifestError);
  });
});
