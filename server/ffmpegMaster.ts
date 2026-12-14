/**
 * Broadcast-grade 16:9 (1920x1080, 30 FPS, 54.0s) FFmpeg master composer
 * for the ostern-live.de brand film.
 *
 * - Renders razor-sharp transparent 1920x1080 studio title & push-notification
 *   overlay PNG plates via ImageMagick `convert` using system Noto Sans fonts
 * - Seamlessly composites either user-imported Google Flow / Veo 3.1 MP4 clips
 *   (preserving their native ambient audio!) OR smooth 30fps Ken Burns motion
 *   from our high-resolution 16:9 master plates
 * - Cuts all 7 scenes with smooth 0.5s crossfades, subtle top champagne progress
 *   hairline, and broadcast 3-layer stereo audio mixing (Voiceover + Native/SFX
 *   Atmo + Brand Music with automatic ducking & Good Friday 18.8-21.4s silence)
 * - Uses `-threads 2 -preset superfast -crf 19` to keep CPU safe and fast (~45s)
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_FILM_FPS,
  BRAND_FILM_HEIGHT,
  BRAND_FILM_WIDTH,
  BRAND_SCENES,
  generateBrandFilmWebVtt,
  type BrandClipSlotId,
  type BrandSceneSpec,
} from '../src/studio/brandFilm.ts';
import {
  generateStudioScoreWav,
  generateStudioSfxAtmoWav,
} from './soundDesign.ts';

const execFileAsync = promisify(execFile);

const FONT_BOLD = '/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf';
const FONT_REGULAR = '/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf';
const FONT_MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';

const XFADE_SEC = 0.5;

export interface MasterRenderPaths {
  rootDir: string;
  uploadsDir: string;
  generatedDir: string;
  workDir: string;
  outputMp4Path: string;
  outputVttPath: string;
  artifactCopyPath?: string;
}

export interface MasterRenderResult {
  outputMp4Path: string;
  outputVttPath: string;
  durationSec: number;
  sizeBytes: number;
  usedClipSlots: BrandClipSlotId[];
  usedVoiceover: boolean;
  usedCustomMusic: boolean;
}

async function runTool(cmd: string, args: string[]): Promise<string> {
  const { stdout } = await execFileAsync(cmd, args, {
    maxBuffer: 16 * 1024 * 1024,
  });
  return stdout;
}

export async function probeMediaDuration(filePath: string): Promise<number> {
  try {
    const out = await runTool('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath,
    ]);
    const parsed = Number.parseFloat(out.trim());
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

async function hasAudioStream(filePath: string): Promise<boolean> {
  try {
    const out = await runTool('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'a',
      '-show_entries',
      'stream=codec_type',
      '-of',
      'csv=p=0',
      filePath,
    ]);
    return out.trim().length > 0;
  } catch {
    return false;
  }
}

function findUploadedFile(dir: string, baseName: string): string | null {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir);
  const match = entries.find((f) => f.startsWith(`${baseName}.`));
  return match ? path.join(dir, match) : null;
}

/**
 * Generates all 7 razor-sharp 1920x1080 PNG overlay plates (or full studio
 * slate for Scene 6) via ImageMagick `convert` using Noto Sans TTF fonts.
 */
async function generateStudioOverlayPlates(workDir: string): Promise<Record<string, string>> {
  const platesDir = path.join(workDir, 'plates');
  fs.mkdirSync(platesDir, { recursive: true });
  const paths: Record<string, string> = {};

  // Plate 1: Hook — Sleek Apple-style dark glass push notification card
  const hookPlate = path.join(platesDir, 'plate_hook.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    // Subtle dark editorial top/bottom atmospheric scrim
    '-fill',
    'rgba(10,9,8,0.22)',
    '-draw',
    'rectangle 0,0 1920,1080',
    // Frosted dark obsidian notification card (centered upper-middle)
    '-fill',
    'rgba(16,15,14,0.88)',
    '-stroke',
    'rgba(214,182,138,0.42)',
    '-strokewidth',
    '2',
    '-draw',
    'roundrectangle 500,152 1420,356 26,26',
    // Champagne gold left accent bar inside card
    '-stroke',
    'none',
    '-fill',
    '#D6B68A',
    '-draw',
    'roundrectangle 536,192 544,316 4,4',
    // Top metadata line inside notification
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+574+190',
    'OSTERN-LIVE.DE',
    '-fill',
    'rgba(246,243,238,0.68)',
    '-gravity',
    'NorthEast',
    '-annotate',
    '+540+190',
    'JETZT · 21:42',
    // Notification headline
    '-font',
    FONT_BOLD,
    '-pointsize',
    '36',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+574+232',
    'Gründonnerstag · Garten Gethsemane',
    // Notification body
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '26',
    '-fill',
    'rgba(246,243,238,0.82)',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+574+286',
    'Tippe jetzt, um direkt vor Ort einzutauchen.',
    hookPlate,
  ]);
  paths.hook = hookPlate;

  // Plate 2: Gründonnerstag · 21:42 — Minimal bottom-left editorial lockup
  const thursdayPlate = path.join(platesDir, 'plate_thursday.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    '-fill',
    'rgba(11,10,9,0.58)',
    '-draw',
    'rectangle 0,780 1920,1080',
    '-fill',
    '#D6B68A',
    '-draw',
    'rectangle 112,836 164,840',
    '-font',
    FONT_MONO,
    '-pointsize',
    '24',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+184+824',
    'GRÜNDONNERSTAG · 21:42',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '86',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+112+868',
    'Echtzeit.',
    thursdayPlate,
  ]);
  paths.thursday = thursdayPlate;

  // Plate 3: Karfreitag · 15:00 — Compact top notification bar + minimal bottom-left word
  const fridayPlate = path.join(platesDir, 'plate_friday.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    // Compact glass notification strip at top center
    '-fill',
    'rgba(14,13,12,0.84)',
    '-stroke',
    'rgba(214,182,138,0.34)',
    '-strokewidth',
    '1.5',
    '-draw',
    'roundrectangle 580,68 1340,148 20,20',
    '-stroke',
    'none',
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+614+94',
    'KARFREITAG · 15:00',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '22',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthEast',
    '-annotate',
    '+614+94',
    'Jerusalem · In den Gassen',
    // Bottom-left minimal word
    '-fill',
    'rgba(11,10,9,0.58)',
    '-draw',
    'rectangle 0,780 1920,1080',
    '-fill',
    '#D6B68A',
    '-draw',
    'rectangle 112,836 164,840',
    '-font',
    FONT_MONO,
    '-pointsize',
    '24',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+184+824',
    'KARFREITAG · 15:00',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '86',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+112+868',
    'Mittendrin.',
    fridayPlate,
  ]);
  paths.friday = fridayPlate;

  // Plate 4: Ostermorgen · 08:14 — Top notification + minimal 4-word claim
  const easterPlate = path.join(platesDir, 'plate_easter.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    '-fill',
    'rgba(14,13,12,0.84)',
    '-stroke',
    'rgba(214,182,138,0.38)',
    '-strokewidth',
    '1.5',
    '-draw',
    'roundrectangle 540,68 1380,148 20,20',
    '-stroke',
    'none',
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+574+94',
    'OSTERSONNTAG · 08:14',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '22',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthEast',
    '-annotate',
    '+574+94',
    'Hof am Brunnen · Live',
    '-fill',
    'rgba(11,10,9,0.62)',
    '-draw',
    'rectangle 0,775 1920,1080',
    '-fill',
    '#D6B68A',
    '-draw',
    'rectangle 112,832 164,836',
    '-font',
    FONT_MONO,
    '-pointsize',
    '24',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+184+820',
    'OSTERSONNTAG · 08:14',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '78',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+112+868',
    'Kein Film. Dein Moment.',
    easterPlate,
  ]);
  paths.easter = easterPlate;

  // Plate 5: Das Ziel — Clean centered lower-third lockup over wide Jerusalem horizon
  const visionPlate = path.join(platesDir, 'plate_vision.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    '-fill',
    'rgba(11,10,9,0.56)',
    '-draw',
    'rectangle 0,720 1920,1080',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '86',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'North',
    '-annotate',
    '+0+782',
    'ostern-live.de',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '34',
    '-fill',
    '#D6B68A',
    '-gravity',
    'North',
    '-annotate',
    '+0+896',
    'Die ganze Karwoche in Echtzeit.',
    visionPlate,
  ]);
  paths.vision = visionPlate;

  // Plate 6: Der Weg — Full studio dark obsidian architectural timeline slate
  const pathPlate = path.join(platesDir, 'plate_path.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:#0B0A09',
    // Subtle center horizontal architectural hairline
    '-fill',
    'rgba(214,182,138,0.28)',
    '-draw',
    'rectangle 160,556 1760,558',
    // Section eyebrow & concise title
    '-font',
    FONT_MONO,
    '-pointsize',
    '24',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+160+210',
    'DER WEG BIS OSTERN 2027',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '78',
    '-fill',
    '#F6F3EE',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+160+264',
    'In drei Schritten.',
    // Step 01
    '-fill',
    '#D6B68A',
    '-draw',
    'circle 172,557 172,547',
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-gravity',
    'NorthWest',
    '-annotate',
    '+160+606',
    '01 · HEUTE',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '38',
    '-fill',
    '#F6F3EE',
    '-annotate',
    '+160+650',
    'Prototyp steht',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '25',
    '-fill',
    'rgba(246,243,238,0.72)',
    '-annotate',
    '+160+708',
    'Echtzeit-3D direkt im Browser',
    // Step 02
    '-fill',
    '#D6B68A',
    '-draw',
    'circle 742,557 742,547',
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-annotate',
    '+730+606',
    '02 · JANUAR 2027',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '38',
    '-fill',
    '#F6F3EE',
    '-annotate',
    '+730+650',
    'Demo „Hof am Brunnen“',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '25',
    '-fill',
    'rgba(246,243,238,0.72)',
    '-annotate',
    '+730+708',
    'Erster vollständiger Schauplatz',
    // Step 03
    '-fill',
    '#F6F3EE',
    '-draw',
    'circle 1312,557 1312,547',
    '-font',
    FONT_MONO,
    '-pointsize',
    '22',
    '-fill',
    '#D6B68A',
    '-annotate',
    '+1300+606',
    '03 · OSTERN 2027',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '38',
    '-fill',
    '#F6F3EE',
    '-annotate',
    '+1300+650',
    'Die ganze Karwoche',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '25',
    '-fill',
    'rgba(246,243,238,0.72)',
    '-annotate',
    '+1300+708',
    'Kostenfrei & ohne App-Download',
    pathPlate,
  ]);
  paths.path = pathPlate;

  // Plate 7: Mitwirken Endcard — Editorial centered call to action over sunlit courtyard
  const joinPlate = path.join(platesDir, 'plate_join.png');
  await runTool('convert', [
    '-size',
    '1920x1080',
    'xc:none',
    '-fill',
    'rgba(11,10,9,0.64)',
    '-draw',
    'rectangle 0,0 1920,1080',
    '-font',
    FONT_MONO,
    '-pointsize',
    '24',
    '-fill',
    '#D6B68A',
    '-gravity',
    'Center',
    '-annotate',
    '+0-132',
    'MITWIRKEN',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '92',
    '-fill',
    '#F6F3EE',
    '-annotate',
    '+0-42',
    'Mach Ostern erlebbar.',
    '-font',
    FONT_REGULAR,
    '-pointsize',
    '30',
    '-fill',
    'rgba(246,243,238,0.84)',
    '-annotate',
    '+0+58',
    '3D  ·  Stimmen  ·  Story  ·  Code  ·  Audio  ·  Gemeinden',
    '-fill',
    'rgba(214,182,138,0.45)',
    '-draw',
    'rectangle 840,656 1080,658',
    '-font',
    FONT_BOLD,
    '-pointsize',
    '40',
    '-fill',
    '#D6B68A',
    '-annotate',
    '+0+176',
    'ostern-live.de',
    joinPlate,
  ]);
  paths.join = joinPlate;

  return paths;
}

/**
 * Renders a single scene segment with smooth camera movement (or real uploaded
 * Flow/Veo clip) + animated studio overlay PNG into seg_X.mp4.
 */
async function renderSceneSegment(
  scene: BrandSceneSpec,
  index: number,
  segDuration: number,
  platePath: string,
  paths: MasterRenderPaths,
): Promise<{ videoPath: string; nativeAudioPath: string | null; usedUpload: boolean }> {
  const videoPath = path.join(paths.workDir, `seg_${index}.mp4`);
  const uploadedClip = scene.clipSlot
    ? findUploadedFile(paths.uploadsDir, scene.clipSlot)
    : null;

  const totalFrames = Math.round(segDuration * BRAND_FILM_FPS);
  const overlayFadeInStart = scene.id === 'hook' ? 1.4 : 0.35;

  // Scene 6 ("path") is a clean full-frame obsidian typography slate
  if (scene.id === 'path') {
    await runTool('ffmpeg', [
      '-y',
      '-loop',
      '1',
      '-t',
      segDuration.toFixed(3),
      '-framerate',
      String(BRAND_FILM_FPS),
      '-i',
      platePath,
      '-vf',
      `scale=${BRAND_FILM_WIDTH}:${BRAND_FILM_HEIGHT},format=yuv420p`,
      '-c:v',
      'libx264',
      '-preset',
      'superfast',
      '-crf',
      '18',
      '-threads',
      '2',
      '-an',
      videoPath,
    ]);
    return { videoPath, nativeAudioPath: null, usedUpload: false };
  }

  let nativeAudioPath: string | null = null;

  if (uploadedClip) {
    // Use real uploaded Google Flow / Veo 3.1 MP4 clip!
    const clipDur = await probeMediaDuration(uploadedClip);
    const needsLoop = clipDur > 0 && clipDur < segDuration;
    const inputArgs = needsLoop
      ? ['-stream_loop', '-1', '-i', uploadedClip]
      : ['-i', uploadedClip];

    const filterComplex = [
      `[0:v]scale=${BRAND_FILM_WIDTH}:${BRAND_FILM_HEIGHT}:force_original_aspect_ratio=increase,crop=${BRAND_FILM_WIDTH}:${BRAND_FILM_HEIGHT},fps=${BRAND_FILM_FPS},trim=duration=${segDuration.toFixed(3)},setpts=PTS-STARTPTS[base]`,
      `[1:v]format=rgba,fade=t=in:st=${overlayFadeInStart.toFixed(2)}:d=0.45:alpha=1[ov]`,
      `[base][ov]overlay=0:0:shortest=1,format=yuv420p[vout]`,
    ].join(';');

    await runTool('ffmpeg', [
      '-y',
      ...inputArgs,
      '-loop',
      '1',
      '-t',
      segDuration.toFixed(3),
      '-i',
      platePath,
      '-filter_complex',
      filterComplex,
      '-map',
      '[vout]',
      '-t',
      segDuration.toFixed(3),
      '-c:v',
      'libx264',
      '-preset',
      'superfast',
      '-crf',
      '18',
      '-threads',
      '2',
      '-an',
      videoPath,
    ]);

    // Extract native Veo ambient audio if present
    if (await hasAudioStream(uploadedClip)) {
      const audioOut = path.join(paths.workDir, `seg_${index}_native.wav`);
      await runTool('ffmpeg', [
        '-y',
        ...inputArgs,
        '-t',
        segDuration.toFixed(3),
        '-vn',
        '-ar',
        '48000',
        '-ac',
        '2',
        '-af',
        `afade=t=in:st=0:d=0.25,afade=t=out:st=${Math.max(0, segDuration - 0.35).toFixed(2)}:d=0.35`,
        audioOut,
      ]);
      nativeAudioPath = audioOut;
    }

    return { videoPath, nativeAudioPath, usedUpload: true };
  }

  // High-resolution fallback plate with smooth 30fps Ken Burns motion
  const imageRel = scene.defaultPlateFile ?? 'src/assets/images/video_courtyard_wide_1796333207155.jpg';
  const imageAbs = path.join(paths.rootDir, imageRel);

  // Subtle alternating dolly push-in / gentle drift per scene
  const zoomExpr =
    index % 2 === 0
      ? `1.00+0.075*(on/${totalFrames})`
      : `1.075-0.065*(on/${totalFrames})`;
  const xExpr =
    index % 3 === 0
      ? `(iw-iw/zoom)/2`
      : index % 3 === 1
        ? `(iw-iw/zoom)*0.42+(iw-iw/zoom)*0.16*(on/${totalFrames})`
        : `(iw-iw/zoom)*0.58-(iw-iw/zoom)*0.16*(on/${totalFrames})`;
  const yExpr = `(ih-ih/zoom)/2`;

  const filterComplex = [
    `[0:v]scale=2304:1296:force_original_aspect_ratio=increase,crop=2304:1296,zoompan=z='${zoomExpr}':x='${xExpr}':y='${yExpr}':d=${totalFrames}:s=${BRAND_FILM_WIDTH}x${BRAND_FILM_HEIGHT}:fps=${BRAND_FILM_FPS},setsar=1[base]`,
    `[1:v]format=rgba,fade=t=in:st=${overlayFadeInStart.toFixed(2)}:d=0.45:alpha=1[ov]`,
    `[base][ov]overlay=0:0:shortest=1,format=yuv420p[vout]`,
  ].join(';');

  await runTool('ffmpeg', [
    '-y',
    '-i',
    imageAbs,
    '-loop',
    '1',
    '-t',
    segDuration.toFixed(3),
    '-i',
    platePath,
    '-filter_complex',
    filterComplex,
    '-map',
    '[vout]',
    '-t',
    segDuration.toFixed(3),
    '-c:v',
    'libx264',
    '-preset',
    'superfast',
    '-crf',
    '18',
    '-threads',
    '2',
    '-an',
    videoPath,
  ]);

  return { videoPath, nativeAudioPath: null, usedUpload: false };
}

/**
 * Renders the complete 54-second 1080p studio master MP4 + WebVTT subtitles.
 */
export async function renderBrandFilmMaster(
  paths: MasterRenderPaths,
): Promise<MasterRenderResult> {
  fs.mkdirSync(paths.workDir, { recursive: true });
  fs.mkdirSync(path.dirname(paths.outputMp4Path), { recursive: true });

  // 1. Generate clean studio overlay plates (7 PNGs)
  const overlayPlates = await generateStudioOverlayPlates(paths.workDir);

  // 2. Render each of the 7 segments with xfade overlap padding
  const usedClipSlots: BrandClipSlotId[] = [];
  const segVideos: string[] = [];
  const nativeAudioCues: Array<{ filePath: string; startSec: number }> = [];

  for (let i = 0; i < BRAND_SCENES.length; i++) {
    const scene = BRAND_SCENES[i];
    const isLast = i === BRAND_SCENES.length - 1;
    const rawDur = scene.endSec - scene.startSec;
    const segDur = isLast ? rawDur : rawDur + XFADE_SEC;
    const platePath = overlayPlates[scene.id];

    const segRes = await renderSceneSegment(scene, i, segDur, platePath, paths);
    segVideos.push(segRes.videoPath);
    if (segRes.usedUpload && scene.clipSlot) {
      usedClipSlots.push(scene.clipSlot);
    }
    if (segRes.nativeAudioPath) {
      nativeAudioCues.push({
        filePath: segRes.nativeAudioPath,
        startSec: scene.startSec,
      });
    }
  }

  // 3. Build studio audio stems (ZERO old demo audio!)
  const defaultScoreWav = path.join(paths.workDir, 'studio_score.wav');
  const sfxAtmoWav = path.join(paths.workDir, 'studio_sfx_atmo.wav');
  generateStudioScoreWav(defaultScoreWav);
  generateStudioSfxAtmoWav(sfxAtmoWav);

  const customMusicFile = findUploadedFile(paths.uploadsDir, 'music');
  const uploadedVoiceFile = findUploadedFile(paths.uploadsDir, 'voiceover');
  const generatedVoiceFile = path.join(paths.generatedDir, 'voiceover.wav');
  const voiceFile =
    uploadedVoiceFile ??
    (fs.existsSync(generatedVoiceFile) ? generatedVoiceFile : null);

  // 4. Mix final broadcast 48kHz stereo master audio WAV
  const masterAudioWav = path.join(paths.workDir, 'master_audio.wav');
  const audioInputs: string[] = [];
  const audioFilters: string[] = [];
  const mixLabels: string[] = [];

  // Input 0: Music track (custom MusicFX upload or synthesized felt-piano score)
  const musicSource = customMusicFile ?? defaultScoreWav;
  const musicGain = voiceFile ? 0.32 : 0.72;
  audioInputs.push('-i', musicSource);
  // Enforce Good Friday silence window (18.8s - 21.4s) even for custom MusicFX uploads!
  const customSilenceFilter = customMusicFile
    ? `,volume='if(between(t,18.8,21.4),0,if(between(t,18.4,18.8),(18.8-t)/0.4,if(between(t,21.4,21.9),(t-21.4)/0.5,1)))':eval=frame`
    : '';
  audioFilters.push(
    `[0:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${BRAND_FILM_DURATION_SEC},apad=whole_dur=${BRAND_FILM_DURATION_SEC},afade=t=in:st=0:d=0.4,afade=t=out:st=${BRAND_FILM_DURATION_SEC - 1.2}:d=1.2${customSilenceFilter},volume=${musicGain.toFixed(2)}[mus]`,
  );
  mixLabels.push('[mus]');

  // Input 1: Clean SFX + Spatial Atmo (push pings + subtle air)
  audioInputs.push('-i', sfxAtmoWav);
  audioFilters.push(
    `[1:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${BRAND_FILM_DURATION_SEC},volume=${voiceFile ? '0.68' : '0.88'}[sfx]`,
  );
  mixLabels.push('[sfx]');

  let nextIdx = 2;

  // Optional Voiceover (uploaded WAV/MP3 or Gemini 3.8 Flash TTS WAV)
  if (voiceFile) {
    audioInputs.push('-i', voiceFile);
    audioFilters.push(
      `[${nextIdx}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${BRAND_FILM_DURATION_SEC},apad=whole_dur=${BRAND_FILM_DURATION_SEC},volume=1.12[vox]`,
    );
    mixLabels.push('[vox]');
    nextIdx++;
  }

  // Optional native Veo ambient audio cues from uploaded Flow clips
  for (let c = 0; c < nativeAudioCues.length; c++) {
    const cue = nativeAudioCues[c];
    const delayMs = Math.round(cue.startSec * 1000);
    audioInputs.push('-i', cue.filePath);
    audioFilters.push(
      `[${nextIdx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},apad=whole_dur=${BRAND_FILM_DURATION_SEC},volume=0.58[nat${c}]`,
    );
    mixLabels.push(`[nat${c}]`);
    nextIdx++;
  }

  audioFilters.push(
    `${mixLabels.join('')}amix=inputs=${mixLabels.length}:duration=first:normalize=0,alimiter=limit=0.95:attack=5:release=60[aout]`,
  );

  await runTool('ffmpeg', [
    '-y',
    ...audioInputs,
    '-filter_complex',
    audioFilters.join(';'),
    '-map',
    '[aout]',
    '-t',
    String(BRAND_FILM_DURATION_SEC),
    '-ar',
    '48000',
    '-ac',
    '2',
    masterAudioWav,
  ]);

  // 5. Assemble final 54.000s 1080p MP4 with smooth 0.5s xfade cuts + audio
  const tempOutputMp4 = path.join(paths.workDir, 'ostern-live-master-temp.mp4');
  const videoInputs: string[] = [];
  for (const seg of segVideos) {
    videoInputs.push('-i', seg);
  }
  videoInputs.push('-i', masterAudioWav);
  const audioInputIdx = segVideos.length;

  const xfadeChains: string[] = [];
  let prevLabel = '[0:v]';
  for (let i = 1; i < BRAND_SCENES.length; i++) {
    const offset = BRAND_SCENES[i].startSec;
    const outLabel = i === BRAND_SCENES.length - 1 ? '[vcat]' : `[vx${i}]`;
    xfadeChains.push(
      `${prevLabel}[${i}:v]xfade=transition=fade:duration=${XFADE_SEC.toFixed(2)}:offset=${offset.toFixed(2)}${outLabel}`,
    );
    prevLabel = outLabel;
  }

  // Gentle opening fade-in (0.45s) & serene closing fade-to-black (0.9s)
  xfadeChains.push(
    `[vcat]fade=t=in:st=0:d=0.45,fade=t=out:st=${(BRAND_FILM_DURATION_SEC - 0.9).toFixed(2)}:d=0.9,format=yuv420p[vfinal]`,
  );

  await runTool('ffmpeg', [
    '-y',
    ...videoInputs,
    '-filter_complex',
    xfadeChains.join(';'),
    '-map',
    '[vfinal]',
    '-map',
    `${audioInputIdx}:a`,
    '-t',
    String(BRAND_FILM_DURATION_SEC),
    '-r',
    String(BRAND_FILM_FPS),
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '23',
    '-maxrate',
    '2600k',
    '-bufsize',
    '5200k',
    '-pix_fmt',
    'yuv420p',
    '-threads',
    '2',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    tempOutputMp4,
  ]);

  // Atomically publish MP4 & WebVTT
  fs.renameSync(tempOutputMp4, paths.outputMp4Path);
  const vttContent = generateBrandFilmWebVtt();
  fs.writeFileSync(paths.outputVttPath, vttContent, 'utf8');

  if (paths.artifactCopyPath) {
    try {
      fs.mkdirSync(path.dirname(paths.artifactCopyPath), { recursive: true });
      fs.copyFileSync(paths.outputMp4Path, paths.artifactCopyPath);
    } catch {
      // Non-fatal if artifact directory is unavailable
    }
  }

  const stat = fs.statSync(paths.outputMp4Path);
  const actualDuration = await probeMediaDuration(paths.outputMp4Path);

  return {
    outputMp4Path: paths.outputMp4Path,
    outputVttPath: paths.outputVttPath,
    durationSec: actualDuration || BRAND_FILM_DURATION_SEC,
    sizeBytes: stat.size,
    usedClipSlots,
    usedVoiceover: Boolean(voiceFile),
    usedCustomMusic: Boolean(customMusicFile),
  };
}
