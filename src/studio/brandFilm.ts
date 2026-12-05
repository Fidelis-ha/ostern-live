/**
 * Pure, deterministic storyboard and timing model for the 54-second
 * studio-grade brand film of ostern-live.de (16:9, 1920x1080, 30 FPS).
 *
 * Focuses on the complete overarching ostern-live.de app vision:
 *  - Real-time push notifications at exact historical timestamps
 *  - Instant smartphone-camera immersion across Maundy Thursday, Good Friday,
 *    and Easter Morning
 *  - Minimalist brand-studio restraint (1-4 word title cards, zero clutter)
 *  - 0-EUR Google AI Pro workflow (ready-to-copy Google Flow / Veo 3.1 prompts
 *    with native soundscape direction + free Gemini 3.8 Flash TTS voiceover)
 */

export const BRAND_FILM_WIDTH = 1920;
export const BRAND_FILM_HEIGHT = 1080;
export const BRAND_FILM_FPS = 30;
export const BRAND_FILM_DURATION_SEC = 54;

export type BrandSceneId =
  | 'hook'
  | 'thursday'
  | 'friday'
  | 'easter'
  | 'vision'
  | 'path'
  | 'join';

export type BrandClipSlotId = 'clip1' | 'clip2' | 'clip3' | 'clip4' | 'clip5';
export type BrandAudioSlotId = 'voiceover' | 'music';
export type BrandFocusCategory = 'goal' | 'path' | 'join';

export interface BrandSceneSpec {
  id: BrandSceneId;
  numberLabel: string;
  shortTitle: string;
  chapterTitle: string;
  focusLabel: string;
  category: BrandFocusCategory;
  startSec: number;
  endSec: number;
  clipSlot: BrandClipSlotId | null;
  notificationStamp?: {
    day: string;
    time: string;
    message: string;
  };
  minimalTitle: string;
  minimalSubline?: string;
  voiceoverText: string;
  voiceStartSec: number;
  voiceEndSec: number;
  musicSilenceWindow?: { startSec: number; endSec: number };
  flowPrompt?: string;
  flowDurationHint?: string;
  defaultPlateFile?: string;
}

export const BRAND_SCENES: readonly BrandSceneSpec[] = [
  {
    id: 'hook',
    numberLabel: '01',
    shortTitle: 'Benachrichtigung',
    chapterTitle: '01. Der Moment passiert live',
    focusLabel: 'Die Idee',
    category: 'goal',
    startSec: 0,
    endSec: 7,
    clipSlot: 'clip1',
    notificationStamp: {
      day: 'Gründonnerstag',
      time: '21:42',
      message: 'Jetzt live im Garten Gethsemane',
    },
    minimalTitle: '',
    voiceoverText:
      'Was wäre, wenn Ostern nicht nur im Kalender steht – sondern genau dann passiert, wenn es damals geschah?',
    voiceStartSec: 0.9,
    voiceEndSec: 6.4,
    flowDurationHint: '8 Sekunden · 16:9',
    defaultPlateFile: 'src/assets/images/brand_push_evening_1796380731601.jpg',
    flowPrompt:
      'Cinematic minimalist commercial film shot, 16:9. A sleek dark matte modern smartphone rests on a warm oak table in a quiet contemporary living room at blue-hour dusk, soft twilight from a window and warm blurred lamp bokeh in the background. The phone screen softly lights up with a subtle glow; a human hand enters calmly from the right, picks up the phone and taps the screen. Smooth subtle push-in, Leica 50mm lens, Apple-style clean restraint. Natural audio: one quiet soft smartphone vibration buzz and gentle indoor room silence. No background music, no text on screen.',
  },
  {
    id: 'thursday',
    numberLabel: '02',
    shortTitle: 'Gründonnerstag',
    chapterTitle: '02. Gründonnerstag · 21:42',
    focusLabel: 'Echtzeit',
    category: 'goal',
    startSec: 7,
    endSec: 16,
    clipSlot: 'clip2',
    minimalTitle: 'Echtzeit.',
    minimalSubline: 'Gründonnerstag · 21:42',
    voiceoverText:
      'Gründonnerstag, später Abend. Eine Benachrichtigung. Ein Tippen – und dein Handy wird zum Fenster nach Jerusalem.',
    voiceStartSec: 7.7,
    voiceEndSec: 15.1,
    flowDurationHint: '8–10 Sekunden · 16:9',
    defaultPlateFile: 'src/assets/images/brand_thursday_gethsemane_1796380731975.jpg',
    flowPrompt:
      'Cinematic documentary film shot, 16:9. Over-the-shoulder handheld view of a modern person holding up a smartphone vertically at night inside an ancient Jerusalem olive grove. Gnarled ancient olive trunks and weathered limestone terraces are lit by cool silver moonlight and warm flickering distant oil lanterns along a stone path. The camera glides gently forward through the grove as if filming live on location. Natural documentary film grain, no fantasy glow. Natural audio: quiet Mediterranean nighttime crickets, soft breeze rustling olive leaves, slow footsteps on gravel. No background music.',
  },
  {
    id: 'friday',
    numberLabel: '03',
    shortTitle: 'Karfreitag',
    chapterTitle: '03. Karfreitag · 15:00',
    focusLabel: 'Mittendrin',
    category: 'goal',
    startSec: 16,
    endSec: 25,
    clipSlot: 'clip3',
    notificationStamp: {
      day: 'Karfreitag',
      time: '15:00',
      message: 'Jerusalem · In den Gassen der Stadt',
    },
    minimalTitle: 'Mittendrin.',
    minimalSubline: 'Karfreitag · 15:00',
    voiceoverText:
      'Karfreitag, fünfzehn Uhr. Du schaust nicht nur zu. Du stehst in der Gasse – und filmst den Moment mit deinen eigenen Augen.',
    voiceStartSec: 16.9,
    voiceEndSec: 24.4,
    musicSilenceWindow: { startSec: 18.8, endSec: 21.4 },
    flowDurationHint: '8–10 Sekunden · 16:9',
    defaultPlateFile: 'src/assets/images/brand_friday_alley_1796380732489.jpg',
    flowPrompt:
      'Authentic first-person handheld smartphone camera perspective, 16:9, moving slowly through a narrow weathered pale limestone arched alley in 1st-century Jerusalem on a solemn overcast Friday afternoon. Ordinary Jewish bystanders in natural muted unbleached linen and wool tunics pause quietly and look down the cobblestone street. Subtle handheld camera breathing, natural muted daylight, zero sepia filter. Natural audio: realistic footsteps on stone, low wind through stone arches, hushed distant crowd murmur. Strictly no background music.',
  },
  {
    id: 'easter',
    numberLabel: '04',
    shortTitle: 'Ostermorgen',
    chapterTitle: '04. Ostermorgen · 08:14',
    focusLabel: 'Dein Moment',
    category: 'goal',
    startSec: 25,
    endSec: 36,
    clipSlot: 'clip4',
    notificationStamp: {
      day: 'Ostersonntag',
      time: '08:14',
      message: 'Hof am Brunnen · Etwas hat sich verändert',
    },
    minimalTitle: 'Kein Film. Dein Moment.',
    minimalSubline: 'Ostersonntag · 08:14',
    voiceoverText:
      'Ostermorgen, acht Uhr vierzehn. Helles Frühlingslicht. Ganz normaler Alltag. Direkt im Browser – kostenfrei und ohne App-Download.',
    voiceStartSec: 26.2,
    voiceEndSec: 35.1,
    flowDurationHint: '10 Sekunden · 16:9',
    defaultPlateFile: 'src/assets/images/video_smartphone_pov_1796333207318.jpg',
    flowPrompt:
      'Documentary over-the-shoulder commercial shot, 16:9, bright neutral 5600K spring morning daylight. Hands hold a sleek dark smartphone vertically framing a lively 1st-century Jerusalem pale limestone courtyard with a stone well, clay jars, linen drying overhead, and neighbors in muted linen tunics going about morning chores as an excited woman walks in sharing urgent news. Crisp natural daylight, no sepia, no god rays. Natural audio: bright spring morning birds, water pouring into a stone trough, lively everyday courtyard voices in the distance. No background music.',
  },
  {
    id: 'vision',
    numberLabel: '05',
    shortTitle: 'Das Ziel',
    chapterTitle: '05. Die ganze Karwoche',
    focusLabel: 'Vision',
    category: 'goal',
    startSec: 36,
    endSec: 42,
    clipSlot: 'clip5',
    minimalTitle: 'ostern-live.de',
    minimalSubline: 'Die ganze Karwoche in Echtzeit.',
    voiceoverText:
      'Unser Ziel: Ostern für eine ganze Generation neu erlebbar machen – genau dort, wo sie jeden Tag hinschaut.',
    voiceStartSec: 36.6,
    voiceEndSec: 41.6,
    flowDurationHint: '6–8 Sekunden · 16:9',
    defaultPlateFile: 'src/assets/images/video_jerusalem_horizon_1796333209094.jpg',
    flowPrompt:
      'Wide serene cinematic aerial tracking shot, 16:9, gliding smoothly over sunlit rocky Jerusalem limestone hills, silver-green olive groves, and a quiet rock-cut garden tomb with a rolled stone in clear neutral spring morning sunlight. Crisp blue sky, natural documentary color grading, no lens flare or sepia. Natural audio: open morning spring wind across olive trees and soft distant birdsong. No background music.',
  },
  {
    id: 'path',
    numberLabel: '06',
    shortTitle: 'Der Weg',
    chapterTitle: '06. Der Weg bis 2027',
    focusLabel: 'Der Weg',
    category: 'path',
    startSec: 42,
    endSec: 47,
    clipSlot: null,
    minimalTitle: 'In drei Schritten.',
    minimalSubline: 'Prototyp steht  ·  Demo Jan. 2027  ·  Vollversion Ostern 2027',
    voiceoverText:
      'Der erste Prototyp steht. Bis Januar 2027 entsteht die Demo – zu Ostern 2027 die ganze Woche.',
    voiceStartSec: 42.5,
    voiceEndSec: 46.7,
  },
  {
    id: 'join',
    numberLabel: '07',
    shortTitle: 'Mitwirken',
    chapterTitle: '07. Mach Ostern erlebbar',
    focusLabel: 'Mitwirken',
    category: 'join',
    startSec: 47,
    endSec: 54,
    clipSlot: null,
    minimalTitle: 'Mach Ostern erlebbar.',
    minimalSubline: '3D · Stimmen · Story · Code · Audio · Gemeinden',
    voiceoverText:
      'Dafür suchen wir Menschen mit Herz und Handwerk. Bring deine Gabe ein – auf ostern-live.de.',
    voiceStartSec: 47.6,
    voiceEndSec: 52.8,
    defaultPlateFile: 'src/assets/images/video_courtyard_wide_1796333207155.jpg',
  },
] as const;

export const MUSIC_FX_PROMPT =
  'Minimalist modern editorial brand film instrumental, warm intimate felt piano chords paired with subtle sustained warm cello pad and gentle organic pulse, restrained contemplative atmosphere transitioning smoothly from quiet evening wonder to bright hopeful morning clarity, Leica commercial style, no drums, no vocals, 60 seconds.';

export const VOICEOVER_DIRECTION_GERMAN =
  'Ruhige, warme, authentische deutsche Dokumentar- und Markenfilm-Stimme. Natürliches Tempo, klare Pausen zwischen den Sätzen, nahbar und ernsthaft – kein übertriebenes Werbe-Pathos, kein Kirchenjargon.';

export interface StudioClipSlotInfo {
  slotId: BrandClipSlotId;
  sceneId: BrandSceneId;
  title: string;
  timestampLabel: string;
  durationSec: number;
  flowDurationHint: string;
  flowPrompt: string;
}

export const STUDIO_CLIP_SLOTS: readonly StudioClipSlotInfo[] = BRAND_SCENES.filter(
  (s): s is BrandSceneSpec & { clipSlot: BrandClipSlotId; flowPrompt: string } =>
    s.clipSlot !== null && Boolean(s.flowPrompt),
).map((s) => ({
  slotId: s.clipSlot,
  sceneId: s.id,
  title: s.chapterTitle,
  timestampLabel: `${formatBrandTimecode(s.startSec)} – ${formatBrandTimecode(s.endSec)}`,
  durationSec: s.endSec - s.startSec,
  flowDurationHint: s.flowDurationHint ?? '8 Sekunden · 16:9',
  flowPrompt: s.flowPrompt,
}));

export function clampBrandTime(timeSec: number): number {
  if (!Number.isFinite(timeSec)) return 0;
  return Math.max(0, Math.min(BRAND_FILM_DURATION_SEC, timeSec));
}

export function formatBrandTimecode(timeSec: number): string {
  const clamped = clampBrandTime(timeSec);
  const totalSeconds = Math.floor(clamped + 0.0001);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatVttTimestamp(timeSec: number): string {
  const clamped = Math.max(0, timeSec);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = Math.floor(clamped % 60);
  const ms = Math.round((clamped - Math.floor(clamped)) * 1000);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function generateBrandFilmWebVtt(
  scenes: readonly BrandSceneSpec[] = BRAND_SCENES,
): string {
  const lines: string[] = ['WEBVTT', ''];
  scenes.forEach((scene, idx) => {
    lines.push(String(idx + 1));
    lines.push(
      `${formatVttTimestamp(scene.voiceStartSec)} --> ${formatVttTimestamp(scene.voiceEndSec)}`,
    );
    lines.push(scene.voiceoverText);
    lines.push('');
  });
  return lines.join('\n');
}

export function getBrandSceneAtTime(timeSec: number): {
  scene: BrandSceneSpec;
  index: number;
} {
  const t = clampBrandTime(timeSec);
  for (let i = 0; i < BRAND_SCENES.length; i++) {
    const s = BRAND_SCENES[i];
    const isLast = i === BRAND_SCENES.length - 1;
    if (t >= s.startSec && (isLast ? t <= s.endSec : t < s.endSec)) {
      return { scene: s, index: i };
    }
  }
  return { scene: BRAND_SCENES[BRAND_SCENES.length - 1], index: BRAND_SCENES.length - 1 };
}

export function computeBrandFilmFocusSplit(): {
  goalSec: number;
  pathSec: number;
  joinSec: number;
  goalShare: number;
  pathShare: number;
  joinShare: number;
} {
  let goalSec = 0;
  let pathSec = 0;
  let joinSec = 0;
  for (const s of BRAND_SCENES) {
    const d = s.endSec - s.startSec;
    if (s.category === 'goal') goalSec += d;
    else if (s.category === 'path') pathSec += d;
    else joinSec += d;
  }
  return {
    goalSec,
    pathSec,
    joinSec,
    goalShare: goalSec / BRAND_FILM_DURATION_SEC,
    pathShare: pathSec / BRAND_FILM_DURATION_SEC,
    joinShare: joinSec / BRAND_FILM_DURATION_SEC,
  };
}
