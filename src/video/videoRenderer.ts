/**
 * Full-HD 1920x1080 deterministic Canvas 2D documentary motion-design renderer
 * for the ostern-live.de contributor presentation video.
 *
 * Strictly honors docs/ART_BIBLE.md:
 *  - Bright neutral 5600K spring daylight photography, pale limestone #CFC3B4,
 *    obsidian cinema framing #121110, warm ochre accent #D6B68A.
 *  - Zero pathos, zero sepia filter, zero god rays, zero neon pills.
 */

import {
  PITCH_CHAPTERS,
  VIDEO_DURATION_SEC,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
  clamp01,
  clampTime,
  computeDeterministicSpeechEnergy,
  easeInOutCubic,
  easeOutCubic,
  easeOutExpo,
  formatTimecode,
  getActiveSubtitle,
  getChapterAtTime,
  segmentProgress,
} from './timeline';
import type { LoadedVideoAssets, VideoAssetKey } from './videoAssets';

const COLOR_BG = '#121110';
const COLOR_SURFACE = '#1B1917';
const COLOR_INK = '#F6F3EE';
const COLOR_LIMESTONE = '#CFC3B4';
const COLOR_MUTED = '#9E9386';
const COLOR_ACCENT = '#D6B68A';
const COLOR_HAIRLINE = 'rgba(207, 195, 180, 0.24)';

const FONT_DISPLAY = '"Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_SANS = '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
const FONT_MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

export interface RenderFrameOptions {
  showSubtitles: boolean;
  isPoster?: boolean;
  overlayOnly?: boolean;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  opts: {
    scale?: number;
    focusX?: number;
    focusY?: number;
    alpha?: number;
    radius?: number;
  } = {},
): void {
  if (!img || !img.naturalWidth || !img.naturalHeight) return;
  const { scale = 1, focusX = 0.5, focusY = 0.5, alpha = 1, radius = 0 } = opts;
  if (alpha <= 0.001) return;

  const imgAspect = img.naturalWidth / img.naturalHeight;
  const boxAspect = w / h;

  let drawW = w;
  let drawH = h;
  if (imgAspect > boxAspect) {
    drawH = h * scale;
    drawW = drawH * imgAspect;
  } else {
    drawW = w * scale;
    drawH = drawW / imgAspect;
  }

  const dx = x + (w - drawW) * focusX;
  const dy = y + (h - drawH) * focusY;

  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);
  if (radius > 0) {
    roundRectPath(ctx, x, y, w, h, radius);
  } else {
    ctx.beginPath();
    ctx.rect(x, y, w, h);
  }
  ctx.clip();
  ctx.drawImage(img, dx, dy, drawW, drawH);
  ctx.restore();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const next = `${current} ${words[i]}`;
      if (ctx.measureText(next).width <= maxWidth) {
        current = next;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  align: CanvasTextAlign = 'left',
): number {
  const lines = wrapLines(ctx, text, maxWidth);
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x, y + i * lineHeight);
  }
  return lines.length * lineHeight;
}

function drawKicker(
  ctx: CanvasRenderingContext2D,
  label: string,
  x: number,
  y: number,
  alpha: number,
  align: CanvasTextAlign = 'left',
): void {
  if (alpha <= 0.005) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);
  ctx.font = `600 20px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_ACCENT;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(label, x, y);
  ctx.restore();
}

function drawPortraitPlate(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  name: string,
  subtitle: string,
  alpha: number,
  speaking: boolean,
  t: number,
  speechEnergy: number,
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  ctx.fillStyle = 'rgba(18, 17, 16, 0.90)';
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fill();

  drawImageCover(ctx, img, x + 10, y + 10, w - 20, h - 108, {
    scale: 1.04,
    focusX: 0.5,
    focusY: 0.22,
    radius: 12,
  });

  ctx.strokeStyle = speaking ? 'rgba(214, 182, 138, 0.65)' : COLOR_HAIRLINE;
  ctx.lineWidth = speaking ? 2 : 1;
  roundRectPath(ctx, x, y, w, h, 18);
  ctx.stroke();

  ctx.font = `700 24px ${FONT_DISPLAY}`;
  ctx.fillStyle = COLOR_INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(name, x + 22, y + h - 82);

  ctx.font = `400 18px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_LIMESTONE;
  ctx.fillText(subtitle, x + 22, y + h - 48);

  // Live documentary waveform bars
  const barCount = 14;
  const barW = 4;
  const barGap = 4;
  const waveW = barCount * (barW + barGap);
  const waveX = x + w - waveW - 22;
  const waveMidY = y + h - 54;

  for (let i = 0; i < barCount; i++) {
    const phase = Math.sin(t * 10 + i * 0.7) * 0.5 + 0.5;
    const hBar = speaking
      ? Math.max(4, (6 + 26 * speechEnergy * (0.45 + 0.55 * phase)))
      : 4;
    ctx.fillStyle = speaking ? COLOR_ACCENT : 'rgba(207, 195, 180, 0.24)';
    ctx.fillRect(waveX + i * (barW + barGap), waveMidY - hBar / 2, barW, hBar);
  }

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 1 (00:00 – 10:00): EIN GEWÖHNLICHER MORGEN [ZIEL]
   ========================================================================== */
function renderChapterOpening(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
  overlayOnly: boolean,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  const p = segmentProgress(t, 0, 10);
  if (!overlayOnly) {
    drawImageCover(ctx, assets.courtyardWide, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
      scale: 1.03 + 0.07 * easeInOutCubic(p),
      focusX: 0.48 + 0.04 * p,
      focusY: 0.52 - 0.03 * p,
      alpha: 1,
    });
  }

  // Soft documentary scrim protecting left typography without muddying daylight
  const scrim = ctx.createLinearGradient(0, 0, VIDEO_WIDTH * 0.78, VIDEO_HEIGHT);
  scrim.addColorStop(0, 'rgba(18, 17, 16, 0.74)');
  scrim.addColorStop(0.52, 'rgba(18, 17, 16, 0.48)');
  scrim.addColorStop(1, 'rgba(18, 17, 16, 0.62)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  // Beat 1A (0.6..2.8s): Subtle documentary time/place stamp
  const stampIn = easeOutCubic(segmentProgress(t, 0.5, 1.5));
  if (stampIn > 0.01) {
    drawKicker(ctx, 'Jerusalem · Hof am Brunnen · 08:14 Uhr', 120, 316 + (1 - stampIn) * 16, stampIn);
  }

  // Beat 1B (1.4..9.8s): Core goal opening statement positioned cleanly above subtitle safe area
  const titleIn = easeOutCubic(segmentProgress(t, 1.4, 2.5));
  if (titleIn > 0.01) {
    const yOff = (1 - titleIn) * 24;
    ctx.save();
    ctx.globalAlpha *= titleIn;
    ctx.font = `700 68px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    const h = drawWrappedText(
      ctx,
      'Was wäre, wenn du am\nOstermorgen einfach\ndort wärst?',
      120,
      376 + yOff,
      1060,
      80,
    );

    const subIn = easeOutCubic(segmentProgress(t, 2.8, 3.8));
    ctx.globalAlpha = clamp01(alpha) * subIn;
    ctx.font = `400 28px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    drawWrappedText(
      ctx,
      'Kein Museum. Keine Inszenierung. Ein gewöhnlicher Hof im hellen Frühlingslicht – während sich alles verändert.',
      120,
      376 + h + 30 + yOff,
      920,
      40,
    );
    ctx.restore();
  }

  // Gentle opening fade-in from obsidian
  if (!overlayOnly) {
    const startFade = 1 - easeOutCubic(segmentProgress(t, 0, 0.85));
    if (startFade > 0.005) {
      ctx.fillStyle = `rgba(18, 17, 16, ${startFade})`;
      ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    }
  }

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 2 (10:00 – 24:00): DER KONTRAST AM WASSERTROG [ZIEL]
   ========================================================================== */
function renderChapterContrast(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
  overlayOnly: boolean,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  if (!overlayOnly) {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

    const troughCut = easeInOutCubic(segmentProgress(t, 18.4, 19.6));
    const glideA = easeInOutCubic(segmentProgress(t, 10, 19.4));
    const driftB = segmentProgress(t, 18.4, 24.5);

    if (1 - troughCut > 0.005) {
      drawImageCover(ctx, assets.konzeptbild, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
        scale: 1.04 + 0.06 * glideA,
        focusX: 0.5,
        focusY: 0.24 + 0.44 * glideA,
        alpha: 1 - troughCut,
      });
    }

    if (troughCut > 0.005) {
      drawImageCover(ctx, assets.troughPitcher, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
        scale: 1.04 + 0.07 * driftB,
        focusX: 0.48 + 0.04 * driftB,
        focusY: 0.52 - 0.04 * driftB,
        alpha: troughCut,
      });
    }
  }

  // Measured side & bottom scrims for crisp documentary legibility
  const topLeftScrim = ctx.createLinearGradient(0, 0, VIDEO_WIDTH * 0.62, VIDEO_HEIGHT * 0.62);
  topLeftScrim.addColorStop(0, 'rgba(18, 17, 16, 0.82)');
  topLeftScrim.addColorStop(0.55, 'rgba(18, 17, 16, 0.34)');
  topLeftScrim.addColorStop(1, 'rgba(18, 17, 16, 0)');
  ctx.fillStyle = topLeftScrim;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const bottomScrim = ctx.createLinearGradient(0, VIDEO_HEIGHT * 0.55, 0, VIDEO_HEIGHT);
  bottomScrim.addColorStop(0, 'rgba(18, 17, 16, 0)');
  bottomScrim.addColorStop(1, 'rgba(18, 17, 16, 0.86)');
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const headIn = easeOutCubic(segmentProgress(t, 10.3, 11.4));
  if (headIn > 0.01) {
    const yOff = (1 - headIn) * 20;
    drawKicker(ctx, '02 · Das Herzstück · Dokumentarischer Kontrast', 120, 108 + yOff, headIn);

    ctx.save();
    ctx.globalAlpha *= headIn;
    ctx.font = `700 58px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    drawWrappedText(
      ctx,
      'Der Hof macht weiter.\nAm Trog steht die Zeit still.',
      120,
      152 + yOff,
      900,
      70,
    );

    const detailIn = easeOutCubic(segmentProgress(t, 11.2, 12.2));
    ctx.globalAlpha = clamp01(alpha) * detailIn;
    ctx.font = `400 25px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    drawWrappedText(
      ctx,
      'Kein dramatischer Effekt, keine Pathos-Musik – die Spannung entsteht allein durch Verhalten und Tempo.',
      120,
      308 + yOff,
      760,
      36,
    );
    ctx.restore();
  }

  // Portrait inset card on right — Maria (11.0..19.0s) transitioning to Jona (18.9..24.0s)
  const energy = computeDeterministicSpeechEnergy(t);
  const mariaIn = easeOutCubic(segmentProgress(t, 11.0, 11.8));
  const mariaOut = 1 - easeInOutCubic(segmentProgress(t, 18.6, 19.3));
  const mariaAlpha = mariaIn * mariaOut;

  if (mariaAlpha > 0.01) {
    const xSlide = (1 - mariaIn) * 32;
    drawPortraitPlate(
      ctx,
      assets.portraitMessenger,
      1410 + xSlide,
      116,
      390,
      500,
      'Maria',
      'Augenzeugin vom Grab',
      mariaAlpha,
      t >= 11.4 && t <= 18.85,
      t,
      energy,
    );
  }

  const jonaIn = easeOutCubic(segmentProgress(t, 18.9, 19.7));
  if (jonaIn > 0.01) {
    const xSlide = (1 - jonaIn) * 32;
    drawPortraitPlate(
      ctx,
      assets.portraitListener,
      1410 + xSlide,
      116,
      390,
      500,
      'Jona',
      'Am Wassertrog',
      jonaIn,
      t >= 19.3 && t <= 23.8,
      t,
      energy,
    );
  }

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 3 (24:00 – 37:00): MITTENDRIN STATT NUR ZUSCHAUER [ZIEL]
   ========================================================================== */
function renderChapterExperience(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
  overlayOnly: boolean,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  if (!overlayOnly) {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

    const localP = segmentProgress(t, 24, 37);
    drawImageCover(ctx, assets.smartphonePov, 780, 0, 1140, VIDEO_HEIGHT, {
      scale: 1.03 + 0.06 * localP,
      focusX: 0.52 - 0.03 * localP,
      focusY: 0.48 + 0.03 * localP,
      alpha: 1,
    });
  } else {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, 780, VIDEO_HEIGHT);
  }

  const blend = ctx.createLinearGradient(740, 0, 1120, 0);
  blend.addColorStop(0, COLOR_BG);
  blend.addColorStop(0.35, 'rgba(18, 17, 16, 0.92)');
  blend.addColorStop(0.75, 'rgba(18, 17, 16, 0.32)');
  blend.addColorStop(1, 'rgba(18, 17, 16, 0)');
  ctx.fillStyle = blend;
  ctx.fillRect(740, 0, 420, VIDEO_HEIGHT);

  const cardIn = easeOutCubic(segmentProgress(t, 29.5, 30.6));
  if (cardIn > 0.01) {
    const cx = 1368;
    const cy = 796 + (1 - cardIn) * 24;
    const cw = 432;
    const ch = 152;
    ctx.save();
    ctx.globalAlpha *= cardIn;
    ctx.fillStyle = 'rgba(18, 17, 16, 0.88)';
    roundRectPath(ctx, cx, cy, cw, ch, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214, 182, 138, 0.45)';
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, cx, cy, cw, ch, 16);
    ctx.stroke();

    ctx.font = `600 17px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_ACCENT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Interaktive Gesprächsoption', cx + 22, cy + 20);

    ctx.font = `600 22px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    drawWrappedText(
      ctx,
      '„Dein Krug auf dem Steinrand – er läuft aus.“',
      cx + 22,
      cy + 52,
      cw - 44,
      30,
    );

    ctx.font = `400 16px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.fillText('9:16 Story-Aufnahme · Direkt teilbar', cx + 22, cy + 114);
    ctx.restore();
  }

  const headIn = easeOutCubic(segmentProgress(t, 24.3, 25.4));
  drawKicker(ctx, '03 · Das Erlebnis · 9:16 Story-Cam im Browser', 120, 128, headIn);

  ctx.save();
  ctx.globalAlpha *= headIn;
  ctx.font = `700 56px ${FONT_DISPLAY}`;
  ctx.fillStyle = COLOR_INK;
  const h = drawWrappedText(
    ctx,
    'Kein Bibelfilm.\nKein Pathos.\nMittendrin.',
    120,
    174 + (1 - headIn) * 20,
    720,
    68,
  );
  ctx.restore();

  const pillars = [
    {
      num: '01',
      title: 'Frei bewegen & lauschen',
      desc: 'Durch den Hof gehen, Gespräche im Vorbeigehen mithören und selbst entscheiden, wo du stehenbleibst.',
      start: 26.0,
    },
    {
      num: '02',
      title: 'Echte Begegnungen',
      desc: 'Bewohner bemerken das „seltsame leuchtende Kästchen“ in deiner Hand und sprechen direkt mit dir.',
      start: 28.4,
    },
    {
      num: '03',
      title: 'Eigene Story teilen',
      desc: 'Persönliche 9:16-Momente aus dem Hof aufnehmen und direkt über WhatsApp oder Social Media weitergeben.',
      start: 30.8,
    },
  ];

  const listTop = 174 + h + 56;
  pillars.forEach((item, idx) => {
    const pIn = easeOutCubic(segmentProgress(t, item.start, item.start + 0.9));
    if (pIn <= 0.01) return;
    const py = listTop + idx * 158;
    const yOff = (1 - pIn) * 20;

    ctx.save();
    ctx.globalAlpha *= pIn;

    ctx.strokeStyle = COLOR_HAIRLINE;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(120, py + yOff);
    ctx.lineTo(120 + 680 * pIn, py + yOff);
    ctx.stroke();

    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.fillStyle = COLOR_ACCENT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(item.num, 120, py + 24 + yOff);

    ctx.font = `700 28px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    ctx.fillText(item.title, 180, py + 20 + yOff);

    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    drawWrappedText(ctx, item.desc, 180, py + 60 + yOff, 610, 32);

    ctx.restore();
  });

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 4 (37:00 – 48:00): WARUM WIR DAS BAUEN [ZIEL — VISION 2027]
   ========================================================================== */
function renderChapterVision(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
  overlayOnly: boolean,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  const horizonMix = easeInOutCubic(segmentProgress(t, 41.6, 42.9));

  if (1 - horizonMix > 0.005) {
    ctx.save();
    ctx.globalAlpha *= 1 - horizonMix;

    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

    const headIn = easeOutCubic(segmentProgress(t, 37.2, 38.2));
    drawKicker(ctx, '04 · Das Ensemble · Zehn Menschen im Hof', 120, 102, headIn);

    ctx.font = `700 54px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Historisch plausibel. Menschlich nahbar.', 120, 146);

    const cast: { key: VideoAssetKey; name: string; role: string }[] = [
      { key: 'portraitMessenger', name: 'Maria', role: 'Botin vom Grab' },
      { key: 'portraitListener', name: 'Jona', role: 'Am Wassertrog' },
      { key: 'portraitCarpenter', name: 'Handwerker', role: 'An der Werkbank' },
      { key: 'portraitGrain', name: 'Nachbarin', role: 'Beim Getreide' },
      { key: 'portraitWell', name: 'Junge Frau', role: 'Am Brunnen' },
    ];

    const driftX = -46 * segmentProgress(t, 37.0, 42.8);
    const cardW = 318;
    const cardH = 540;
    const gap = 28;
    const startX = 120 + driftX;

    cast.forEach((person, idx) => {
      const pIn = easeOutCubic(segmentProgress(t, 37.3 + idx * 0.16, 38.2 + idx * 0.16));
      if (pIn <= 0.01) return;
      const px = startX + idx * (cardW + gap);
      const py = 266 + (1 - pIn) * 34;

      ctx.save();
      ctx.globalAlpha *= pIn;
      ctx.fillStyle = COLOR_SURFACE;
      roundRectPath(ctx, px, py, cardW, cardH, 14);
      ctx.fill();

      drawImageCover(ctx, assets[person.key], px + 10, py + 10, cardW - 20, cardH - 102, {
        scale: 1.04,
        focusX: 0.5,
        focusY: 0.24,
        radius: 10,
      });

      ctx.strokeStyle = COLOR_HAIRLINE;
      ctx.lineWidth = 1;
      roundRectPath(ctx, px, py, cardW, cardH, 14);
      ctx.stroke();

      ctx.font = `700 22px ${FONT_DISPLAY}`;
      ctx.fillStyle = COLOR_INK;
      ctx.fillText(person.name, px + 20, py + cardH - 76);

      ctx.font = `400 17px ${FONT_SANS}`;
      ctx.fillStyle = COLOR_LIMESTONE;
      ctx.fillText(person.role, px + 20, py + cardH - 44);
      ctx.restore();
    });

    ctx.font = `400 24px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.fillText(
      'Alltagsrealismus statt Schaufenster-Ästhetik – jede Figur trägt eine eigene Perspektive auf denselben Morgen.',
      120,
      862,
    );

    ctx.restore();
  }

  if (horizonMix > 0.005) {
    ctx.save();
    ctx.globalAlpha *= horizonMix;

    if (!overlayOnly) {
      const pB = segmentProgress(t, 41.6, 48.2);
      drawImageCover(ctx, assets.jerusalemHorizon, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
        scale: 1.1 - 0.07 * pB,
        focusX: 0.54 - 0.06 * pB,
        focusY: 0.52,
        alpha: 1,
      });
    }

    const scrim = ctx.createLinearGradient(0, VIDEO_HEIGHT * 0.28, 0, VIDEO_HEIGHT);
    scrim.addColorStop(0, 'rgba(18, 17, 16, 0.14)');
    scrim.addColorStop(0.5, 'rgba(18, 17, 16, 0.52)');
    scrim.addColorStop(1, 'rgba(18, 17, 16, 0.90)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

    const textIn = easeOutCubic(segmentProgress(t, 42.3, 43.4));
    const baseY = 588 + (1 - textIn) * 24;
    drawKicker(ctx, '04 · Warum wir das bauen · Vision Ostern 2027', 120, baseY - 46, textIn);

    ctx.save();
    ctx.globalAlpha *= textIn;
    ctx.font = `700 62px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    const h = drawWrappedText(
      ctx,
      'Ostern erlebbar machen – für Menschen, die sonst keinen Zugang finden.',
      120,
      baseY,
      1320,
      74,
    );

    const metaIn = easeOutCubic(segmentProgress(t, 43.4, 44.5));
    ctx.globalAlpha = clamp01(alpha) * horizonMix * metaIn;
    ctx.strokeStyle = COLOR_HAIRLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(120, baseY + h + 28);
    ctx.lineTo(120 + 1240 * metaIn, baseY + h + 28);
    ctx.stroke();

    ctx.font = `500 24px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.fillText(
      'Direkt im Browser   ·   Kostenfrei & ohne App-Download   ·   Mittelklasse-Smartphones   ·   Mehrere Schauplätze zu Ostern 2027',
      120,
      baseY + h + 52,
    );
    ctx.restore();

    ctx.restore();
  }

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 5 (48:00 – 57:00): DER WEG – KURZ & KLAR [WEG — KNAPP!]
   ========================================================================== */
function renderChapterPath(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  ctx.fillStyle = '#151412';
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.strokeStyle = 'rgba(207, 195, 180, 0.05)';
  ctx.lineWidth = 1;
  for (let gx = 120; gx < VIDEO_WIDTH; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, VIDEO_HEIGHT);
    ctx.stroke();
  }
  for (let gy = 120; gy < VIDEO_HEIGHT; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(VIDEO_WIDTH, gy);
    ctx.stroke();
  }

  const headIn = easeOutCubic(segmentProgress(t, 48.2, 49.1));
  drawKicker(ctx, '05 · Der Weg – kurz & klar', 120, 108, headIn);

  ctx.save();
  ctx.globalAlpha *= headIn;
  ctx.font = `700 58px ${FONT_DISPLAY}`;
  ctx.fillStyle = COLOR_INK;
  drawWrappedText(
    ctx,
    'Modular, offen und in klaren Etappen.',
    120,
    154 + (1 - headIn) * 18,
    1020,
    70,
  );
  ctx.restore();

  const plateIn = easeOutCubic(segmentProgress(t, 48.7, 49.7));
  if (plateIn > 0.01) {
    ctx.save();
    ctx.globalAlpha *= plateIn;
    const px = 1340;
    const py = 104;
    const pw = 460;
    const ph = 248;
    ctx.fillStyle = '#201E1B';
    roundRectPath(ctx, px, py, pw, ph, 14);
    ctx.fill();
    drawImageCover(ctx, assets.propWell, px + 8, py + 8, pw - 16, ph - 46, {
      scale: 1.03,
      focusX: 0.5,
      focusY: 0.5,
      radius: 10,
    });
    ctx.strokeStyle = COLOR_HAIRLINE;
    ctx.lineWidth = 1;
    roundRectPath(ctx, px, py, pw, ph, 14);
    ctx.stroke();

    ctx.font = `400 15px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Referenz-Handwerk · Gebackenes Tageslicht & glTF-Assets', px + 16, py + ph - 28);
    ctx.restore();
  }

  const cols = [
    {
      idx: '01',
      title: 'Web-3D & Licht',
      body: 'Three.js im Browser mit vorgebackenem Tageslicht – 30 FPS auf normalen Smartphones, null Installation.',
      start: 49.0,
    },
    {
      idx: '02',
      title: 'Modulare Szenen',
      body: 'Wiederverwendbare 3D-Bibliothek, pflegbare Ink-Dialoge und 1:1 austauschbare echte Sprecherstimmen.',
      start: 49.8,
    },
    {
      idx: '03',
      title: 'Arbeitsteilige Qualität',
      body: 'Feste Art-Bible, klare Sicht-Gates und offener Entwicklungsstand – jeder Beitrag passt nahtlos ins Ganze.',
      start: 50.6,
    },
  ];

  const colW = 520;
  const colGap = 60;
  const colY = 414;

  cols.forEach((col, i) => {
    const cIn = easeOutCubic(segmentProgress(t, col.start, col.start + 0.8));
    if (cIn <= 0.01) return;
    const cx = 120 + i * (colW + colGap);
    const cy = colY + (1 - cIn) * 20;

    ctx.save();
    ctx.globalAlpha *= cIn;

    ctx.strokeStyle = COLOR_HAIRLINE;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + colW * cIn, cy);
    ctx.stroke();

    ctx.font = `600 20px ${FONT_MONO}`;
    ctx.fillStyle = COLOR_ACCENT;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(col.idx, cx, cy + 24);

    ctx.font = `700 30px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    ctx.fillText(col.title, cx, cy + 62);

    ctx.font = `400 22px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    drawWrappedText(ctx, col.body, cx, cy + 112, colW - 10, 34);
    ctx.restore();
  });

  const trackProgress = easeOutExpo(segmentProgress(t, 51.4, 54.4));
  const trackY = 796;
  const trackX1 = 120;
  const trackX2 = 1800;

  ctx.save();
  ctx.strokeStyle = 'rgba(207, 195, 180, 0.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(trackX1, trackY);
  ctx.lineTo(trackX2, trackY);
  ctx.stroke();

  ctx.strokeStyle = COLOR_ACCENT;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(trackX1, trackY);
  ctx.lineTo(trackX1 + (trackX2 - trackX1) * trackProgress, trackY);
  ctx.stroke();

  const milestones = [
    { x: 120, date: 'Heute', label: 'Lauffähiger 3D-Prototyp, Drehbuch & Art-Bible', threshold: 0.05 },
    { x: 960, date: '31. Januar 2027', label: 'Präsentations-Demo „Hof am Brunnen“', threshold: 0.5 },
    { x: 1800, date: '28. März 2027', label: 'Vollversion mit mehreren Schauplätzen zu Ostern', threshold: 0.92 },
  ];

  milestones.forEach((m, i) => {
    const mAlpha = easeOutCubic(segmentProgress(trackProgress, m.threshold - 0.08, m.threshold + 0.14));
    if (mAlpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= mAlpha;

    ctx.fillStyle = COLOR_BG;
    ctx.beginPath();
    ctx.arc(m.x, trackY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = COLOR_ACCENT;
    ctx.lineWidth = 3;
    ctx.stroke();

    const align: CanvasTextAlign = i === 0 ? 'left' : i === 1 ? 'center' : 'right';
    ctx.textAlign = align;
    ctx.textBaseline = 'top';

    ctx.font = `700 26px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    ctx.fillText(m.date, m.x, trackY + 26);

    ctx.font = `400 20px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.fillText(m.label, m.x, trackY + 62);
    ctx.restore();
  });
  ctx.restore();

  ctx.restore();
}

/* ==========================================================================
   CHAPTER 6 (57:00 – 64:00): MITWIRKENDE GESUCHT [EINLADUNG]
   ========================================================================== */
function renderChapterJoin(
  ctx: CanvasRenderingContext2D,
  t: number,
  assets: LoadedVideoAssets,
  alpha: number,
  overlayOnly: boolean,
): void {
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha *= clamp01(alpha);

  if (!overlayOnly) {
    const p = segmentProgress(t, 57, 64);
    drawImageCover(ctx, assets.courtyardWide, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
      scale: 1.09 - 0.06 * p,
      focusX: 0.5,
      focusY: 0.5,
      alpha: 1,
    });
  }

  const scrim = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  scrim.addColorStop(0, 'rgba(18, 17, 16, 0.72)');
  scrim.addColorStop(0.5, 'rgba(18, 17, 16, 0.78)');
  scrim.addColorStop(1, 'rgba(18, 17, 16, 0.92)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  const headIn = easeOutCubic(segmentProgress(t, 57.3, 58.3));
  const rolesIn = easeOutCubic(segmentProgress(t, 58.3, 59.4));
  const brandIn = easeOutCubic(segmentProgress(t, 59.3, 60.4));

  const centerX = VIDEO_WIDTH / 2;

  drawKicker(ctx, '06 · Mitwirkende gesucht', centerX, 276 + (1 - headIn) * 18, headIn, 'center');

  ctx.save();
  ctx.globalAlpha *= headIn;
  ctx.font = `700 74px ${FONT_DISPLAY}`;
  ctx.fillStyle = COLOR_INK;
  drawWrappedText(
    ctx,
    'Bring deine Gabe in diesen Morgen ein.',
    centerX,
    326 + (1 - headIn) * 20,
    1360,
    88,
    'center',
  );
  ctx.restore();

  if (rolesIn > 0.01) {
    ctx.save();
    ctx.globalAlpha *= rolesIn;
    ctx.font = `500 26px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_LIMESTONE;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(
      'Stimmen & Schauspiel   ·   3D & Animation   ·   Theologie & Text',
      centerX,
      542 + (1 - rolesIn) * 14,
    );
    ctx.fillText(
      'Web-Entwicklung   ·   Audio & Klangraum   ·   Gemeinden & Partner',
      centerX,
      588 + (1 - rolesIn) * 14,
    );
    ctx.restore();
  }

  if (brandIn > 0.01) {
    ctx.save();
    ctx.globalAlpha *= brandIn;

    const ruleW = 240 * brandIn;
    ctx.strokeStyle = COLOR_ACCENT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(centerX - ruleW / 2, 682);
    ctx.lineTo(centerX + ruleW / 2, 682);
    ctx.stroke();

    ctx.font = `800 54px ${FONT_DISPLAY}`;
    ctx.fillStyle = COLOR_INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('ostern-live.de', centerX, 718);

    ctx.font = `400 24px ${FONT_SANS}`;
    ctx.fillStyle = COLOR_MUTED;
    ctx.fillText('Präsentations-Demo Januar 2027   ·   Vollversion Ostern 2027', centerX, 792);
    ctx.restore();
  }

  if (!overlayOnly) {
    const endFade = easeInOutCubic(segmentProgress(t, 63.2, 64.0));
    if (endFade > 0.001) {
      ctx.fillStyle = `rgba(18, 17, 16, ${endFade})`;
      ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
    }
  }

  ctx.restore();
}

/* ==========================================================================
   DOCUMENTARY SUBTITLE & SUBTLE FRAME CHROME
   ========================================================================== */
function renderSubtitles(ctx: CanvasRenderingContext2D, t: number): void {
  const cue = getActiveSubtitle(t);
  if (!cue) return;

  const fadeIn = easeOutCubic(segmentProgress(t, cue.startSec, cue.startSec + 0.25));
  const fadeOut = 1 - easeInOutCubic(segmentProgress(t, cue.endSec - 0.25, cue.endSec));
  const alpha = fadeIn * fadeOut;
  if (alpha <= 0.01) return;

  ctx.save();
  ctx.globalAlpha = alpha;

  ctx.font = `500 30px ${FONT_SANS}`;
  const maxTextW = 1220;
  const lines = wrapLines(ctx, cue.text, maxTextW);
  const lineH = 40;
  const textBlockH = lines.length * lineH;
  const boxW = Math.min(1320, Math.max(640, ...lines.map((l) => ctx.measureText(l).width + 96)));
  const boxH = textBlockH + 62;
  const bx = (VIDEO_WIDTH - boxW) / 2;
  const by = VIDEO_HEIGHT - boxH - 54;

  ctx.fillStyle = 'rgba(18, 17, 16, 0.84)';
  roundRectPath(ctx, bx, by, boxW, boxH, 14);
  ctx.fill();

  ctx.strokeStyle = 'rgba(207, 195, 180, 0.22)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, bx, by, boxW, boxH, 14);
  ctx.stroke();

  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_ACCENT;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${cue.speaker} · ${cue.role}`, VIDEO_WIDTH / 2, by + 16);

  ctx.font = `500 30px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_INK;
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], VIDEO_WIDTH / 2, by + 44 + i * lineH);
  }

  ctx.restore();
}

function renderTopChapterBar(
  ctx: CanvasRenderingContext2D,
  t: number,
  overlayOnly = false,
): void {
  const progress = clamp01(t / VIDEO_DURATION_SEC);
  const { chapter } = getChapterAtTime(t);

  ctx.save();
  const uiIn = easeOutCubic(segmentProgress(t, 2.2, 3.0));
  const uiOut = 1 - easeInOutCubic(segmentProgress(t, 62.6, 63.4));
  const uiAlpha = uiIn * uiOut;
  if (uiAlpha > 0.01) {
    const topScrim = ctx.createLinearGradient(0, 0, 0, 110);
    topScrim.addColorStop(0, `rgba(18, 17, 16, ${0.62 * uiAlpha})`);
    topScrim.addColorStop(1, 'rgba(18, 17, 16, 0)');
    ctx.fillStyle = topScrim;
    ctx.fillRect(0, 0, VIDEO_WIDTH, 110);

    ctx.globalAlpha = uiAlpha * 0.94;
    ctx.font = `500 18px ${FONT_MONO}`;
    ctx.fillStyle = COLOR_INK;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    const label = overlayOnly
      ? `${chapter.numberLabel} / 06  ·  ${chapter.focusLabel}`
      : `${chapter.numberLabel} / 06  ·  ${chapter.focusLabel}  ·  ${formatTimecode(t)}`;
    ctx.fillText(label, VIDEO_WIDTH - 64, 30);
  }

  if (!overlayOnly) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(246, 243, 238, 0.14)';
    ctx.fillRect(0, 0, VIDEO_WIDTH, 4);
    ctx.fillStyle = COLOR_ACCENT;
    ctx.fillRect(0, 0, VIDEO_WIDTH * progress, 4);
  }
  ctx.restore();
}

function renderPosterFrame(ctx: CanvasRenderingContext2D, assets: LoadedVideoAssets): void {
  drawImageCover(ctx, assets.courtyardWide, 0, 0, VIDEO_WIDTH, VIDEO_HEIGHT, {
    scale: 1.04,
    focusX: 0.5,
    focusY: 0.5,
    alpha: 1,
  });

  const scrim = ctx.createLinearGradient(0, 0, 0, VIDEO_HEIGHT);
  scrim.addColorStop(0, 'rgba(18, 17, 16, 0.42)');
  scrim.addColorStop(0.5, 'rgba(18, 17, 16, 0.28)');
  scrim.addColorStop(1, 'rgba(18, 17, 16, 0.72)');
  ctx.fillStyle = scrim;
  ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);

  ctx.save();
  ctx.font = `500 22px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_ACCENT;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('Jerusalem · Hof am Brunnen · 08:14 Uhr', 84, 68);

  ctx.font = `400 24px ${FONT_SANS}`;
  ctx.fillStyle = COLOR_LIMESTONE;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(
    'Der Hof macht weiter – nur am Wassertrog steht die Zeit still.',
    84,
    VIDEO_HEIGHT - 56,
  );
  ctx.restore();
}

export function renderPitchVideoFrame(
  ctx: CanvasRenderingContext2D,
  timeSec: number,
  assets: LoadedVideoAssets,
  options: RenderFrameOptions = { showSubtitles: true },
): void {
  const t = clampTime(timeSec);
  const overlayOnly = Boolean(options.overlayOnly);

  ctx.save();
  if (overlayOnly) {
    ctx.clearRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  } else {
    ctx.fillStyle = COLOR_BG;
    ctx.fillRect(0, 0, VIDEO_WIDTH, VIDEO_HEIGHT);
  }

  if (options.isPoster) {
    renderPosterFrame(ctx, assets);
    ctx.restore();
    return;
  }

  const fadeWindow = 0.65;

  const drawChapterById = (
    id: (typeof PITCH_CHAPTERS)[number]['id'],
    alpha: number,
  ) => {
    switch (id) {
      case 'opening':
        renderChapterOpening(ctx, t, assets, alpha, overlayOnly);
        break;
      case 'contrast':
        renderChapterContrast(ctx, t, assets, alpha, overlayOnly);
        break;
      case 'experience':
        renderChapterExperience(ctx, t, assets, alpha, overlayOnly);
        break;
      case 'vision':
        renderChapterVision(ctx, t, assets, alpha, overlayOnly);
        break;
      case 'path':
        renderChapterPath(ctx, t, assets, alpha);
        break;
      case 'join':
        renderChapterJoin(ctx, t, assets, alpha, overlayOnly);
        break;
    }
  };

  for (let i = 0; i < PITCH_CHAPTERS.length; i++) {
    const ch = PITCH_CHAPTERS[i];
    const inStart = i === 0 ? 0 : ch.startSec - fadeWindow * 0.5;
    const outEnd = i === PITCH_CHAPTERS.length - 1 ? VIDEO_DURATION_SEC : ch.endSec + fadeWindow * 0.5;

    if (t < inStart || t > outEnd) continue;

    let chAlpha = 1;
    if (i > 0 && t < ch.startSec + fadeWindow * 0.5) {
      chAlpha = easeInOutCubic(segmentProgress(t, inStart, ch.startSec + fadeWindow * 0.5));
    } else if (i < PITCH_CHAPTERS.length - 1 && t > ch.endSec - fadeWindow * 0.5) {
      chAlpha = 1 - easeInOutCubic(segmentProgress(t, ch.endSec - fadeWindow * 0.5, outEnd));
    }

    drawChapterById(ch.id, chAlpha);
  }

  renderTopChapterBar(ctx, t, overlayOnly);

  if (options.showSubtitles) {
    renderSubtitles(ctx, t);
  }

  ctx.restore();
}
