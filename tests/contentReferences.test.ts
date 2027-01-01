import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { INTERACTIVE_NPCS, OVERHEAR_ZONES } from '../src/data/dialogues';
import { parseSceneManifest, resolveSceneAssetUrl } from '../src/engine/sceneManifest';
import type { CharismaChoice, VoicesManifest } from '../src/types';

const ROOT = process.cwd();
const SCENE_DIR = path.join(ROOT, 'public/scenes/hof-am-brunnen');

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
}

function publicFileForUrl(url: string): string {
  return path.join(ROOT, 'public', url.replace(/^\/+/, ''));
}

function collectReplyVoiceIds(choices: CharismaChoice[]): string[] {
  return choices.flatMap((choice) => [
    choice.npcReplyVoiceId,
    ...(choice.followUpChoices ? collectReplyVoiceIds(choice.followUpChoices) : []),
  ]);
}

function readGlbJson(filePath: string): {
  nodes?: Array<{ name?: string }>;
  animations?: Array<{ name?: string }>;
} {
  const buffer = fs.readFileSync(filePath);
  expect(buffer.toString('ascii', 0, 4)).toBe('glTF');
  expect(buffer.readUInt32LE(4)).toBe(2);
  const jsonLength = buffer.readUInt32LE(12);
  expect(buffer.toString('ascii', 16, 20)).toBe('JSON');
  return JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
}

describe('Content reference integrity (Bibel §5, §9, §10)', () => {
  const scene = parseSceneManifest(readJson<unknown>(path.join(SCENE_DIR, 'scene.json')));
  const voices = readJson<VoicesManifest>(
    publicFileForUrl(resolveSceneAssetUrl(scene.id, scene.audio.voices)),
  );
  const sceneCharacterIds = new Set(scene.characters.map((character) => character.id));
  const sceneZoneIds = new Set(scene.zones.map((zone) => zone.id));

  it('only references voice lines that exist in the scene voices manifest', () => {
    const referenced = new Set<string>();

    for (const zone of OVERHEAR_ZONES) {
      for (const voiceId of zone.voiceIds) {
        referenced.add(voiceId);
      }
    }

    for (const npc of INTERACTIVE_NPCS) {
      referenced.add(npc.initialReactionVoiceId);
      for (const voiceId of collectReplyVoiceIds(npc.choices)) {
        referenced.add(voiceId);
      }
    }

    // Demo voice IDs live in demo_timeline.json (and DEFAULT_DEMO_TIMELINE).
    const demoTimelinePath = path.join(SCENE_DIR, 'demo_timeline.json');
    if (fs.existsSync(demoTimelinePath)) {
      const timeline = readJson<{ voices?: Array<{ id: string }> }>(demoTimelinePath);
      for (const cue of timeline.voices ?? []) {
        referenced.add(cue.id);
      }
    }

    expect(referenced.size).toBeGreaterThan(20);
    for (const voiceId of referenced) {
      expect(voices.lines[voiceId], `Unknown voice line: ${voiceId}`).toBeDefined();
    }
  });

  it('ships every referenced voice file and assigns it to a real scene zone', () => {
    for (const line of Object.values(voices.lines)) {
      const assetUrl = resolveSceneAssetUrl(scene.id, line.file);
      expect(fs.existsSync(publicFileForUrl(assetUrl)), `Missing voice asset: ${line.file}`).toBe(
        true,
      );
      expect(sceneZoneIds.has(line.zone), `Unknown zone "${line.zone}" for ${line.id}`).toBe(true);
    }
  });

  it('keeps interactive NPCs, overhear zones and speakers wired to scene entries', () => {
    for (const npc of INTERACTIVE_NPCS) {
      expect(sceneCharacterIds.has(npc.nodeName), `Unknown NPC node: ${npc.nodeName}`).toBe(true);
      expect(sceneZoneIds.has(npc.zone), `Unknown NPC zone: ${npc.zone}`).toBe(true);
      for (const choice of npc.choices) {
        if (choice.targetSpeaker) {
          expect(
            sceneCharacterIds.has(choice.targetSpeaker),
            `Unknown target speaker: ${choice.targetSpeaker}`,
          ).toBe(true);
        }
      }
    }

    for (const zone of OVERHEAR_ZONES) {
      expect(sceneZoneIds.has(zone.zone), `Unknown overhear zone: ${zone.zone}`).toBe(true);
    }
  });

  it('matches every authored character/clip against its character GLB and POIs against environment GLB', () => {
    const glbCache = new Map<string, { nodes: Set<string>; clips: Set<string> }>();
    const loadGlbIndex = (relAsset: string) => {
      const fullPath = publicFileForUrl(resolveSceneAssetUrl(scene.id, relAsset));
      if (!glbCache.has(fullPath)) {
        const glb = readGlbJson(fullPath);
        glbCache.set(fullPath, {
          nodes: new Set((glb.nodes ?? []).map((node) => node.name).filter(Boolean)),
          clips: new Set((glb.animations ?? []).map((clip) => clip.name).filter(Boolean)),
        });
      }
      return glbCache.get(fullPath)!;
    };

    const envIndex = loadGlbIndex(scene.environment.tiers.medium);
    expect(envIndex.nodes.size).toBeGreaterThan(100);
    expect(envIndex.clips.size).toBeGreaterThan(0);

    for (const character of scene.characters) {
      const charIndex = loadGlbIndex(character.asset);
      expect(
        charIndex.nodes.has(character.id),
        `Missing character node: ${character.id} in ${character.asset}`,
      ).toBe(true);
      expect(
        charIndex.clips.has(character.defaultClip),
        `Missing default clip "${character.defaultClip}" for ${character.id} in ${character.asset}`,
      ).toBe(true);
      expect(
        envIndex.nodes.has(character.spawn),
        `Missing character spawn POI "${character.spawn}" for ${character.id} in environment GLB`,
      ).toBe(true);
    }

    for (const zone of scene.zones) {
      expect(envIndex.nodes.has(zone.poi), `Missing zone POI node: ${zone.poi}`).toBe(true);
    }
  });

  it('ships the preinstalled demo story video referenced by the archive', () => {
    const storyStoreSource = fs.readFileSync(
      path.join(ROOT, 'src/media/storyStore.ts'),
      'utf8',
    );
    const match = storyStoreSource.match(
      /preinstalledUrl:\s*'([^']+)'/,
    );
    expect(match).not.toBeNull();
    expect(fs.existsSync(publicFileForUrl(match![1]))).toBe(true);
  });
});
