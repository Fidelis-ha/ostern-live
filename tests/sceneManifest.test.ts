import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import Ajv2020 from 'ajv/dist/2020.js';
import { SCENE_NODE_PREFIXES, type SceneManifest } from '../src/engine/sceneManifest';

describe('sceneManifest & hof-am-brunnen scene.json', () => {
  it('validates public/scenes/hof-am-brunnen/scene.json against scene.schema.json', () => {
    const schemaPath = path.resolve(process.cwd(), 'public/scenes/scene.schema.json');
    const manifestPath = path.resolve(process.cwd(), 'public/scenes/hof-am-brunnen/scene.json');

    const schema = JSON.parse(fs.readFileSync(schemaPath, 'utf8'));
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as SceneManifest;

    const ajv = new Ajv2020({ allErrors: true, strict: false });
    const validate = ajv.compile(schema);
    const valid = validate(manifest);

    expect(validate.errors).toBeNull();
    expect(valid).toBe(true);
    expect(manifest.id).toBe('hof-am-brunnen');
    expect(manifest.player.eyeHeight).toBe(1.62);
    expect(SCENE_NODE_PREFIXES).toContain('SPAWN_Player');
  });
});
