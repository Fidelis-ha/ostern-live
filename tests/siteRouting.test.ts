import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();

describe('ostern-live.de site & unlisted /demo subpage', () => {
  it('serves the existing ostern-live.de landing page at root without linking to /demo', () => {
    const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('Erlebe die Ostergeschichte in Echtzeit');
    expect(html).toContain('https://whatsapp.com/channel/0029Vb8MtBe7j6fzcqb0901A');
    expect(html).toContain('https://t.me/EasterStoryLive_bot');
    expect(html).toContain('href="/timeline/"');
    expect(html).toContain('href="/impressum.html"');
    expect(html).toContain('href="/datenschutz.html"');
    expect(html.toLowerCase()).not.toContain('/demo');
  });

  it('includes all static ostern-live.de pages, timeline data, and valid self-hosted WOFF2 fonts without /demo links', () => {
    const publicFiles = [
      'public/fonts.css',
      'public/style.css',
      'public/impressum.html',
      'public/datenschutz.html',
      'public/timeline/index.html',
      'public/timeline/style.css',
      'public/timeline/script.js',
      'public/content/ereignisse.json',
    ];

    for (const rel of publicFiles) {
      const fullPath = path.join(ROOT, rel);
      expect(fs.existsSync(fullPath), `${rel} should exist`).toBe(true);
      const content = fs.readFileSync(fullPath, 'utf8');
      expect(content.toLowerCase(), `${rel} must not link to /demo`).not.toContain('/demo');
    }

    const events = JSON.parse(
      fs.readFileSync(path.join(ROOT, 'public/content/ereignisse.json'), 'utf8'),
    );
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);
    expect(events[0]).toHaveProperty('titel');
    expect(events[0]).toHaveProperty('zeitpunkt');

    const fontFiles = [
      'public/fonts/playfair-display-latin.woff2',
      'public/fonts/playfair-display-latin-ext.woff2',
      'public/fonts/source-sans-3-latin.woff2',
      'public/fonts/source-sans-3-latin-ext.woff2',
    ];
    for (const fontRel of fontFiles) {
      const buf = fs.readFileSync(path.join(ROOT, fontRel));
      expect(buf.subarray(0, 4).toString('ascii'), `${fontRel} must be valid WOFF2`).toBe('wOF2');
    }
  });

  it('mounts the 3D Story-Cam demo app at demo/index.html with noindex/nofollow', () => {
    const demoHtml = fs.readFileSync(path.join(ROOT, 'demo/index.html'), 'utf8');
    expect(demoHtml).toContain('<meta name="robots" content="noindex, nofollow" />');
    expect(demoHtml).toContain('<div id="root"></div>');
    expect(demoHtml).toContain('src="/src/main.tsx"');
  });

  it('configures Vercel rewrites and noindex headers for /demo and redirect for /timeline', () => {
    const config = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8')) as {
      outputDirectory: string;
      redirects: Array<{ source: string; destination: string; statusCode?: number }>;
      rewrites: Array<{ source: string; destination: string }>;
      headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
    };

    expect(config.outputDirectory).toBe('dist');
    expect(config.redirects).toContainEqual({
      source: '/timeline',
      destination: '/timeline/',
      statusCode: 308,
    });
    expect(config.rewrites).toContainEqual({
      source: '/demo',
      destination: '/demo/index.html',
    });
    expect(config.rewrites).toContainEqual({
      source: '/demo/',
      destination: '/demo/index.html',
    });

    const demoHeaderRule = config.headers.find((h) => h.source === '/demo');
    expect(demoHeaderRule?.headers).toContainEqual({
      key: 'X-Robots-Tag',
      value: 'noindex, nofollow',
    });
  });
});
