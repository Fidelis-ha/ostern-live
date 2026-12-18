/**
 * Pure, deterministic documentary video timeline for ostern-live.de.
 *
 * Structure: 64.0 seconds total (1920x1080, 30 FPS)
 *  - ~75% Goal & Vision (Chapters 1–4: 00:00–00:48, 48s)
 *  - ~14% Brief Path / Approach (Chapter 5: 00:48–00:57, 9s)
 *  - ~11% Contributor Call-to-Action (Chapter 6: 00:57–01:04, 7s)
 */

import {
  resolveSceneAssetUrl,
  type SceneManifest,
} from '../engine/sceneManifest';

export const VIDEO_WIDTH = 1920;
export const VIDEO_HEIGHT = 1080;
export const VIDEO_FPS = 30;
export const VIDEO_DURATION_SEC = 64;
export const PITCH_SCENE_ID = 'hof-am-brunnen';

export type ChapterId = 'opening' | 'contrast' | 'experience' | 'vision' | 'path' | 'join';
export type ChapterCategory = 'goal' | 'path' | 'join';

export interface VideoChapter {
  id: ChapterId;
  numberLabel: string;
  shortTitle: string;
  fullTitle: string;
  focusLabel: string;
  category: ChapterCategory;
  startSec: number;
  endSec: number;
  summary: string;
}

export interface VoiceCue {
  id: string;
  audioUrl: string;
  startSec: number;
  endSec: number;
  gain: number;
  speaker: string;
  role: string;
  subtitle: string;
  ducksAmbience: boolean;
}

export interface AmbientTrackSpec {
  id: string;
  audioUrl: string;
  baseGain: number;
}

export interface ContributorRole {
  id: string;
  category: 'audio-text' | '3d-art' | 'tech' | 'community';
  categoryLabel: string;
  title: string;
  commitment: string;
  summary: string;
  firstTask: string;
}

export const PITCH_CHAPTERS: readonly VideoChapter[] = [
  {
    id: 'opening',
    numberLabel: '01',
    shortTitle: 'Der Morgen',
    fullTitle: '01. Ein gewöhnlicher Morgen',
    focusLabel: 'Das Ziel',
    category: 'goal',
    startSec: 0,
    endSec: 10,
    summary: 'Jerusalem, 08:14 Uhr: Hühner, Hobelspäne, Stimmen am Brunnen – Ostern beginnt mitten im Alltag.',
  },
  {
    id: 'contrast',
    numberLabel: '02',
    shortTitle: 'Am Wassertrog',
    fullTitle: '02. Der Kontrast am Wassertrog',
    focusLabel: 'Das Ziel',
    category: 'goal',
    startSec: 10,
    endSec: 24,
    summary: 'Der Hof macht weiter – nur am Wassertrog steht die Zeit still und ein Tonkrug läuft über.',
  },
  {
    id: 'experience',
    numberLabel: '03',
    shortTitle: 'Story-Cam',
    fullTitle: '03. Mittendrin statt Zuschauer',
    focusLabel: 'Das Ziel',
    category: 'goal',
    startSec: 24,
    endSec: 37,
    summary: 'Direkt im Smartphone-Browser frei umhergehen, lauschen, antworten und eigene 9:16-Momente teilen.',
  },
  {
    id: 'vision',
    numberLabel: '04',
    shortTitle: 'Vision 2027',
    fullTitle: '04. Warum wir das bauen',
    focusLabel: 'Das Ziel',
    category: 'goal',
    startSec: 37,
    endSec: 48,
    summary: 'Zehn glaubwürdige Menschen im Hof – Ostern erlebbar machen für Menschen ohne klassischen Zugang.',
  },
  {
    id: 'path',
    numberLabel: '05',
    shortTitle: 'Der Weg',
    fullTitle: '05. Der Weg – kurz & klar',
    focusLabel: 'Der Weg',
    category: 'path',
    startSec: 48,
    endSec: 57,
    summary: 'Web-3D mit gebackenem Tageslicht, modulare Szenen und klare Etappen bis Ostern 2027.',
  },
  {
    id: 'join',
    numberLabel: '06',
    shortTitle: 'Mitwirken',
    fullTitle: '06. Mitwirkende gesucht',
    focusLabel: 'Mitwirken',
    category: 'join',
    startSec: 57,
    endSec: 64,
    summary: 'Stimmen, 3D, Text, Web, Audio & Gemeinden – bring deine Gabe in diesen Morgen ein.',
  },
] as const;

type PitchManifestLike = Pick<SceneManifest, 'id' | 'audio'>;

const DEFAULT_PITCH_AUDIO_CONFIG: PitchManifestLike = {
  id: PITCH_SCENE_ID,
  audio: {
    voices: 'legacy/audio/voices/voices_manifest.json',
  },
};

function dirNameOf(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  const idx = clean.lastIndexOf('/');
  return idx >= 0 ? clean.slice(0, idx) : '';
}

function resolveAudioDirectories(manifest?: PitchManifestLike): {
  sceneId: string;
  voicesDir: string;
  ambientDir: string;
} {
  const effective = manifest ?? DEFAULT_PITCH_AUDIO_CONFIG;
  const sceneId = effective.id || PITCH_SCENE_ID;
  const voicesDir = dirNameOf(effective.audio.voices) || 'audio/voices';
  const ambientDir = effective.audio.ambient
    ? dirNameOf(effective.audio.ambient) || 'audio/ambient'
    : voicesDir.endsWith('/voices')
      ? `${voicesDir.slice(0, -'/voices'.length)}/ambient`
      : 'audio/ambient';
  return { sceneId, voicesDir, ambientDir };
}

interface VoiceCueTemplate extends Omit<VoiceCue, 'audioUrl'> {
  audioFile: string;
}

interface AmbientTrackTemplate extends Omit<AmbientTrackSpec, 'audioUrl'> {
  audioFile: string;
}

const VOICE_CUE_TEMPLATES: readonly VoiceCueTemplate[] = [
  {
    id: 'well-chatter',
    audioFile: 'well_overhear_1.mp3',
    startSec: 2.6,
    endSec: 9.2,
    gain: 0.42,
    speaker: 'Nachbarin am Brunnen',
    role: 'Alltagsgespräch im Hof',
    subtitle: '„Hast du das Mehl schon gesiebt? Die Sonne steht schon hoch – der Bäcker wartet nicht.“',
    ducksAmbience: false,
  },
  {
    id: 'maria-trough',
    audioFile: 'demo_messenger_urgent.mp3',
    startSec: 11.4,
    endSec: 18.85,
    gain: 1.0,
    speaker: 'Maria',
    role: 'Augenzeugin vom Grab',
    subtitle: '„Glaubst du mir wenigstens? Der Stein am Grab war weggerollt – er lebt, und hier machen alle einfach weiter!“',
    ducksAmbience: true,
  },
  {
    id: 'jona-reply',
    audioFile: 'listener_reply_pitcher.mp3',
    startSec: 19.3,
    endSec: 23.8,
    gain: 1.0,
    speaker: 'Jona',
    role: 'Am Wassertrog',
    subtitle: '„Dein Krug … er läuft aus. Warte kurz – sag mir das noch einmal von Anfang an.“',
    ducksAmbience: true,
  },
];

const AMBIENT_TRACK_TEMPLATES: readonly AmbientTrackTemplate[] = [
  {
    id: 'courtyard',
    audioFile: 'courtyard_murmur.mp3',
    baseGain: 0.22,
  },
  {
    id: 'water',
    audioFile: 'water_spill_loop.mp3',
    baseGain: 0.14,
  },
  {
    id: 'carpenter',
    audioFile: 'carpenter_work_loop.mp3',
    baseGain: 0.12,
  },
  {
    id: 'animals',
    audioFile: 'chickens_goat_loop.mp3',
    baseGain: 0.1,
  },
];

export function resolvePitchAudioFromManifest(manifest?: PitchManifestLike): {
  voiceCues: VoiceCue[];
  ambientTracks: AmbientTrackSpec[];
} {
  const { sceneId, voicesDir, ambientDir } = resolveAudioDirectories(manifest);
  const voiceCues: VoiceCue[] = VOICE_CUE_TEMPLATES.map(({ audioFile, ...rest }) => ({
    ...rest,
    audioUrl: resolveSceneAssetUrl(sceneId, `${voicesDir}/${audioFile}`),
  }));
  const ambientTracks: AmbientTrackSpec[] = AMBIENT_TRACK_TEMPLATES.map(({ audioFile, ...rest }) => ({
    ...rest,
    audioUrl: resolveSceneAssetUrl(sceneId, `${ambientDir}/${audioFile}`),
  }));
  return { voiceCues, ambientTracks };
}

const DEFAULT_PITCH_AUDIO = resolvePitchAudioFromManifest(DEFAULT_PITCH_AUDIO_CONFIG);

export const VOICE_CUES: readonly VoiceCue[] = DEFAULT_PITCH_AUDIO.voiceCues;

export const AMBIENT_TRACKS: readonly AmbientTrackSpec[] = DEFAULT_PITCH_AUDIO.ambientTracks;

export const CONTRIBUTOR_ROLES: readonly ContributorRole[] = [
  {
    id: 'voice-acting',
    category: 'audio-text',
    categoryLabel: 'Stimme & Text',
    title: 'Sprecherinnen & Sprecher',
    commitment: 'Ab 2–3 Stunden Aufnahme',
    summary: 'Natürliche, ungekünstelte Stimmen für zehn Nachbarn im Hof – dokumentarisch statt Theaterpathos.',
    firstTask: 'Kurze Stimmprobe zu einer 20-Sekunden-Szene am Brunnen oder Wassertrog.',
  },
  {
    id: '3d-environment',
    category: '3d-art',
    categoryLabel: '3D & Handwerk',
    title: '3D-Artists, Props & Animation',
    commitment: 'Flexibel pro Asset-Paket',
    summary: 'Jerusalemer Kalkstein, Tonkrüge, Leinenkleidung, Figuren-Rigs und zurückhaltende Alltagsanimationen in Blender.',
    firstTask: 'Ein einzelnes Requisit oder einen Animations-Loop nach bestehender Art-Bible ausarbeiten.',
  },
  {
    id: 'theology-script',
    category: 'audio-text',
    categoryLabel: 'Stimme & Text',
    title: 'Theologie, Geschichte & Dialoge',
    commitment: 'Punktuelle Reviews & Schreibsprints',
    summary: 'Historisch plausible Alltagsdetails aus dem 1. Jahrhundert und feinfühlige Ink-Dialoge ohne Kirchenjargon.',
    firstTask: 'Gegenlesen des Drehbuchs „Hof am Brunnen“ auf sprachliche Natürlichkeit.',
  },
  {
    id: 'web-engineering',
    category: 'tech',
    categoryLabel: 'Technik & Audio',
    title: 'Web-3D & Frontend (Three.js / TS)',
    commitment: 'Kleine, abgegrenzte PRs',
    summary: 'Flüssige 30 FPS auf Mittelklasse-Smartphones, Licht-Baking-Integration, NavMesh und 9:16-Story-Export.',
    firstTask: 'Einstieg über klar dokumentierte Architektur-Module und automatisierte Tests.',
  },
  {
    id: 'sound-design',
    category: 'tech',
    categoryLabel: 'Technik & Audio',
    title: 'Audio & räumlicher Klangraum',
    commitment: 'Szenenweise Mitarbeit',
    summary: 'Authentischer Hof-O-Ton: Wasserplätschern, Holzbearbeitung, Schritte auf Staub und feines räumliches Mixing.',
    firstTask: 'Feinabstimmung der Raum-Loops und Sprach-Ducking-Übergänge.',
  },
  {
    id: 'church-partners',
    category: 'community',
    categoryLabel: 'Gemeinden & Partner',
    title: 'Gemeinden, Jugendarbeit & Multiplikatoren',
    commitment: 'Ab Demo-Phase Jan. 2027',
    summary: 'Praxistests mit Jugendlichen und Interessierten sowie Verbreitung der kostenfreien Vollversion zu Ostern 2027.',
    firstTask: 'Als Pilot-Gemeinde oder Testgruppe für die Januar-Demo vormerken lassen.',
  },
] as const;

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function clampTime(timeSec: number): number {
  if (!Number.isFinite(timeSec)) return 0;
  return Math.max(0, Math.min(VIDEO_DURATION_SEC, timeSec));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutExpo(t: number): number {
  const x = clamp01(t);
  return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
}

export function segmentProgress(timeSec: number, startSec: number, endSec: number): number {
  if (endSec <= startSec) return timeSec >= endSec ? 1 : 0;
  return clamp01((timeSec - startSec) / (endSec - startSec));
}

export function formatTimecode(timeSec: number): string {
  const clamped = clampTime(timeSec);
  const totalSeconds = Math.floor(clamped + 0.0001);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getChapterAtTime(timeSec: number): {
  chapter: VideoChapter;
  index: number;
  localProgress: number;
} {
  const t = clampTime(timeSec);
  for (let i = 0; i < PITCH_CHAPTERS.length; i++) {
    const ch = PITCH_CHAPTERS[i];
    const isLast = i === PITCH_CHAPTERS.length - 1;
    if (t >= ch.startSec && (isLast ? t <= ch.endSec : t < ch.endSec)) {
      return {
        chapter: ch,
        index: i,
        localProgress: segmentProgress(t, ch.startSec, ch.endSec),
      };
    }
  }
  const last = PITCH_CHAPTERS[PITCH_CHAPTERS.length - 1];
  return { chapter: last, index: PITCH_CHAPTERS.length - 1, localProgress: 1 };
}

export interface ActiveSubtitle {
  cueId: string;
  speaker: string;
  role: string;
  text: string;
  startSec: number;
  endSec: number;
}

export function getActiveSubtitle(timeSec: number): ActiveSubtitle | null {
  const t = clampTime(timeSec);
  for (const cue of VOICE_CUES) {
    if (t >= cue.startSec && t <= cue.endSec) {
      return {
        cueId: cue.id,
        speaker: cue.speaker,
        role: cue.role,
        text: cue.subtitle,
        startSec: cue.startSec,
        endSec: cue.endSec,
      };
    }
  }
  return null;
}

export function computeAmbientDuckMultiplier(timeSec: number): number {
  const t = clampTime(timeSec);
  const fadeIn = segmentProgress(t, 0, 1.4);
  const fadeOut = 1 - segmentProgress(t, VIDEO_DURATION_SEC - 2.4, VIDEO_DURATION_SEC);
  const envelope = Math.min(fadeIn, fadeOut);

  let duck = 1.0;
  for (const cue of VOICE_CUES) {
    if (!cue.ducksAmbience) continue;
    const rampIn = segmentProgress(t, cue.startSec - 0.3, cue.startSec + 0.15);
    const rampOut = 1 - segmentProgress(t, cue.endSec - 0.15, cue.endSec + 0.35);
    const active = Math.min(rampIn, rampOut);
    if (active > 0) {
      duck = Math.min(duck, 1 - 0.55 * active);
    }
  }
  return clamp01(envelope * duck);
}

export function computeDeterministicSpeechEnergy(timeSec: number): number {
  const cue = getActiveSubtitle(timeSec);
  if (!cue) return 0;
  const edgeIn = segmentProgress(timeSec, cue.startSec, cue.startSec + 0.25);
  const edgeOut = 1 - segmentProgress(timeSec, cue.endSec - 0.25, cue.endSec);
  const env = Math.min(edgeIn, edgeOut);
  const wave =
    0.45 +
    0.28 * Math.sin(timeSec * 14.2) +
    0.18 * Math.sin(timeSec * 23.7 + 1.1) +
    0.09 * Math.cos(timeSec * 37.3);
  return clamp01(env * wave);
}

export function computeGoalVsPathRatio(): {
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
  for (const ch of PITCH_CHAPTERS) {
    const dur = ch.endSec - ch.startSec;
    if (ch.category === 'goal') goalSec += dur;
    else if (ch.category === 'path') pathSec += dur;
    else joinSec += dur;
  }
  return {
    goalSec,
    pathSec,
    joinSec,
    goalShare: goalSec / VIDEO_DURATION_SEC,
    pathShare: pathSec / VIDEO_DURATION_SEC,
    joinShare: joinSec / VIDEO_DURATION_SEC,
  };
}

export function filterContributorRoles(
  category: 'all' | ContributorRole['category'],
): readonly ContributorRole[] {
  if (category === 'all') return CONTRIBUTOR_ROLES;
  return CONTRIBUTOR_ROLES.filter((role) => role.category === category);
}
