import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  parseSceneManifest,
  resolveCharacterAssetUrl,
  resolveEnvironmentAssetUrl,
  resolveLightmapBaseUrl,
  resolveSceneAssetUrl,
  SceneManifestError,
} from '../src/engine/sceneManifest';

describe('SceneManifest parser & asset URL resolvers', () => {
  it('parses the real hof-am-brunnen scene.json and resolves relative & shared paths', () => {
    const raw = JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), 'public/scenes/hof-am-brunnen/scene.json'),
        'utf-8',
      ),
    );
    const manifest = parseSceneManifest(raw);
    expect(manifest.id).toBe('hof-am-brunnen');
    expect(manifest.player.eyeHeight).toBeCloseTo(1.62, 2);

    expect(resolveSceneAssetUrl(manifest.id, 'legacy/innenhof.glb')).toBe(
      '/scenes/hof-am-brunnen/legacy/innenhof.glb',
    );
    expect(resolveSceneAssetUrl(manifest.id, '../../shared/hdri/morning_sky.hdr')).toBe(
      '/shared/hdri/morning_sky.hdr',
    );
    expect(resolveEnvironmentAssetUrl(manifest, 'low')).toBe(
      '/scenes/hof-am-brunnen/env_low.glb',
    );
    expect(resolveEnvironmentAssetUrl(manifest, 'medium')).toBe(
      '/scenes/hof-am-brunnen/env_med.glb',
    );
    expect(resolveEnvironmentAssetUrl(manifest, 'high')).toBe(
      '/scenes/hof-am-brunnen/env_high.glb',
    );
    expect(resolveEnvironmentAssetUrl(manifest, 'ultra')).toBe(
      resolveEnvironmentAssetUrl(manifest, 'high'),
    );
    expect(resolveLightmapBaseUrl(manifest, 'medium')).toBe(
      '/scenes/hof-am-brunnen/lightmaps/1k',
    );
    expect(manifest.environment.reflectionProbes).toHaveLength(2);
  });

  it('resolves tier-specific lightmaps and character tierAssets cleanly', () => {
    const manifest = parseSceneManifest({
      id: 'markt-am-tor',
      title: 'Markt am Tor',
      timeOfDay: '09:30',
      location: 'Jerusalem · Markt am Tor',
      environment: {
        tiers: {
          low: 'env_low.glb',
          medium: 'env_med.glb',
          high: 'env_high.glb',
        },
        lightmaps: {
          low: 'lightmaps/512',
          medium: 'lightmaps/1k',
          high: 'lightmaps/2k',
        },
        hdri: '../../shared/hdri/morning_sky.hdr',
        sun: {
          direction: [0.4, 0.8, 0.3],
          intensity: 3.1,
          color: '#fff6ea',
        },
      },
      characters: [
        {
          id: 'NPC_Messenger',
          asset: 'characters/messenger_lod0.glb',
          tierAssets: {
            low: 'characters/messenger_lod1.glb',
            medium: 'characters/messenger_lod0.glb',
          },
          spawn: 'POI_MarketGate',
          defaultClip: 'Messenger_Idle',
          role: 'hero',
        },
      ],
      zones: [{ id: 'MarketGate', poi: 'POI_MarketGate', radius: 3.5 }],
      audio: { voices: 'audio/voices_manifest.json' },
      player: { spawn: 'SPAWN_Player', eyeHeight: 1.62 },
    });

    expect(resolveEnvironmentAssetUrl(manifest, 'low')).toBe('/scenes/markt-am-tor/env_low.glb');
    expect(resolveEnvironmentAssetUrl(manifest, 'high')).toBe('/scenes/markt-am-tor/env_high.glb');
    expect(resolveLightmapBaseUrl(manifest, 'low')).toBe('/scenes/markt-am-tor/lightmaps/512');
    expect(resolveLightmapBaseUrl(manifest, 'medium')).toBe('/scenes/markt-am-tor/lightmaps/1k');
    expect(resolveLightmapBaseUrl(manifest, 'ultra')).toBe('/scenes/markt-am-tor/lightmaps/2k');
    expect(resolveCharacterAssetUrl(manifest, manifest.characters[0], 'low')).toBe(
      '/scenes/markt-am-tor/characters/messenger_lod1.glb',
    );
    expect(resolveCharacterAssetUrl(manifest, manifest.characters[0], 'high')).toBe(
      '/scenes/markt-am-tor/characters/messenger_lod0.glb',
    );
  });

  it('rejects malformed scene manifests with SceneManifestError', () => {
    expect(() => parseSceneManifest(null)).toThrow(SceneManifestError);
    expect(() => parseSceneManifest({ id: 'Invalid ID!' })).toThrow(SceneManifestError);
    expect(() =>
      parseSceneManifest({
        id: 'test-scene',
        title: 'Test',
        timeOfDay: '25:99',
        location: 'Loc',
      }),
    ).toThrow(SceneManifestError);
  });
});
