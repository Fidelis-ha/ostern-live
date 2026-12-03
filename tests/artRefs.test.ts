import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_PROMPTS_PATH = path.resolve(ROOT, 'docs/art/image_prompts.md');
const MAX_BYTES = 800 * 1024;

interface PromptEntry {
  id: string;
  output: string;
  category: string;
  prompt: string;
}

function parsePromptsMarkdown(markdown: string): PromptEntry[] {
  const entries: PromptEntry[] = [];
  const sectionRegex = /^###\s+`([^`]+)`\s*\n([\s\S]*?)(?=^###\s+`|^##\s+|(?![\s\S]))/gm;

  for (const match of markdown.matchAll(sectionRegex)) {
    const id = match[1].trim();
    const body = match[2];
    const output = body.match(/-\s+\*\*Output:\*\*\s+`([^`]+)`/)?.[1]?.trim() ?? '';
    const category = body.match(/-\s+\*\*Category:\*\*\s+`([^`]+)`/)?.[1]?.trim() ?? '';
    const prompt = body.match(/```prompt\s*\n([\s\S]*?)```/)?.[1]?.trim() ?? '';

    if (id && output && prompt) {
      entries.push({ id, output, category, prompt });
    }
  }
  return entries;
}

const ALL_TEN_CHARACTERS = [
  'npc_messenger',
  'npc_listener',
  'npc_well_1',
  'npc_well_2',
  'npc_well_3',
  'npc_carpenter',
  'npc_grain',
  'npc_passerby_1',
  'npc_passerby_2',
  'npc_passerby_3',
];

describe('Art Bible & Nano Banana Pro reference prompt catalog', () => {
  it('parses all 38 prompts cleanly from docs/art/image_prompts.md', () => {
    const md = fs.readFileSync(DEFAULT_PROMPTS_PATH, 'utf8');
    const entries = parsePromptsMarkdown(md);

    expect(entries.length).toBe(38);

    const ids = new Set(entries.map((e) => e.id));
    expect(ids.size).toBe(entries.length);

    for (const charSlug of ALL_TEN_CHARACTERS) {
      expect(ids.has(`${charSlug}_sheet`)).toBe(true);
      expect(ids.has(`${charSlug}_face_front`)).toBe(true);
      expect(ids.has(`${charSlug}_face_3quarter`)).toBe(true);
    }

    const fabrics = entries.filter((e) => e.category === 'fabrics');
    const props = entries.filter((e) => e.category === 'props');
    expect(fabrics.length).toBe(4);
    expect(props.length).toBe(4);

    for (const entry of entries) {
      expect(entry.output.startsWith(`docs/art/refs/${entry.category}/`)).toBe(true);
      expect(entry.output.endsWith('.jpg')).toBe(true);
      expect(entry.prompt.length).toBeGreaterThan(120);
    }
  });

  it('verifies all 38 generated JPG references exist and stay under 800 KB', () => {
    const md = fs.readFileSync(DEFAULT_PROMPTS_PATH, 'utf8');
    const entries = parsePromptsMarkdown(md);
    expect(entries.length).toBe(38);

    for (const entry of entries) {
      const abs = path.resolve(ROOT, entry.output);
      expect(fs.existsSync(abs), `Missing reference image: ${entry.output}`).toBe(true);
      const stat = fs.statSync(abs);
      expect(stat.size).toBeGreaterThan(10_000);
      expect(stat.size).toBeLessThan(MAX_BYTES);

      // Verify JPEG magic header (FF D8 FF)
      const header = Buffer.alloc(3);
      const fd = fs.openSync(abs, 'r');
      fs.readSync(fd, header, 0, 3, 0);
      fs.closeSync(fd);
      expect(header[0]).toBe(0xff);
      expect(header[1]).toBe(0xd8);
      expect(header[2]).toBe(0xff);
    }
  });

  it('ensures docs/ART_BIBLE.md covers all 10 NPCs and docs/CREDITS.md notes Nano Banana Pro (SynthID)', () => {
    const artBible = fs.readFileSync(path.resolve(ROOT, 'docs/ART_BIBLE.md'), 'utf8');
    for (const npc of [
      'NPC_Messenger',
      'NPC_Listener',
      'NPC_Well_1',
      'NPC_Well_2',
      'NPC_Well_3',
      'NPC_Carpenter',
      'NPC_Grain',
      'NPC_Passerby_1',
      'NPC_Passerby_2',
      'NPC_Passerby_3',
    ]) {
      expect(artBible).toContain(npc);
    }
    expect(artBible).toContain('26 mm');
    expect(artBible).toContain('1,62 m');

    const credits = fs.readFileSync(path.resolve(ROOT, 'docs/CREDITS.md'), 'utf8');
    expect(credits).toContain('Nano Banana Pro');
    expect(credits).toContain('SynthID');
  });
});
