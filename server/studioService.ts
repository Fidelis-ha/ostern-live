/**
 * AI-Pro Film-Studio backend service for ostern-live.de.
 *
 * Manages:
 *  - Persistent local clip & audio uploads (`studio-media/uploads/`)
 *  - Free-tier German studio voiceover generation via `gemini-3.8-flash-tts`
 *    (`v1beta`, `User-Agent: 'aistudio-build'`) when GEMINI_API_KEY is present
 *  - Automated 54-second 1080p studio master rendering via FFmpeg
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { GoogleGenAI } from '@google/genai';
import {
  BRAND_FILM_DURATION_SEC,
  BRAND_SCENES,
  STUDIO_CLIP_SLOTS,
  VOICEOVER_DIRECTION_GERMAN,
  type BrandAudioSlotId,
  type BrandClipSlotId,
} from '../src/studio/brandFilm.ts';
import {
  probeMediaDuration,
  renderBrandFilmMaster,
  type MasterRenderPaths,
} from './ffmpegMaster.ts';

const execFileAsync = promisify(execFile);

export type StudioSlotId = BrandClipSlotId | BrandAudioSlotId;

const ALLOWED_SLOTS = new Set<StudioSlotId>([
  'clip1',
  'clip2',
  'clip3',
  'clip4',
  'clip5',
  'voiceover',
  'music',
]);

export function isValidStudioSlot(slot: string): slot is StudioSlotId {
  return ALLOWED_SLOTS.has(slot as StudioSlotId);
}

export interface StudioSlotStatus {
  slotId: StudioSlotId;
  hasCustomFile: boolean;
  sourceKind: 'default' | 'uploaded' | 'generated';
  fileName: string | null;
  durationSec: number | null;
  updatedAt: string | null;
}

export interface StudioStatusPayload {
  isRendering: boolean;
  hasGeminiKey: boolean;
  master: {
    exists: boolean;
    url: string;
    vttUrl: string;
    version: number;
    durationSec: number;
    sizeBytes: number;
    updatedAt: string | null;
  };
  slots: Record<StudioSlotId, StudioSlotStatus>;
}

export function getStudioPaths(rootDir: string): MasterRenderPaths {
  const studioDir = path.join(rootDir, 'studio-media');
  return {
    rootDir,
    uploadsDir: path.join(studioDir, 'uploads'),
    generatedDir: path.join(studioDir, 'generated'),
    workDir: path.join(studioDir, 'work'),
    outputMp4Path: path.join(
      rootDir,
      'public',
      'video',
      'ostern-live-projektvorstellung.mp4',
    ),
    outputVttPath: path.join(
      rootDir,
      'public',
      'video',
      'ostern-live-projektvorstellung.vtt',
    ),
    artifactCopyPath: path.join(
      rootDir,
      '.aistudio',
      'artifacts',
      'computer_use',
      'ostern-live-projektvorstellung.mp4',
    ),
  };
}

let renderInProgress = false;

function findSlotFile(dir: string, slotId: StudioSlotId): string | null {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir);
  const found = entries.find((f) => f.startsWith(`${slotId}.`));
  return found ? path.join(dir, found) : null;
}

function removeExistingSlotFiles(dir: string, slotId: StudioSlotId): void {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    if (entry.startsWith(`${slotId}.`)) {
      fs.unlinkSync(path.join(dir, entry));
    }
  }
}

export async function getStudioStatus(
  rootDir: string,
): Promise<StudioStatusPayload> {
  const paths = getStudioPaths(rootDir);
  fs.mkdirSync(paths.uploadsDir, { recursive: true });
  fs.mkdirSync(paths.generatedDir, { recursive: true });

  const slots = {} as Record<StudioSlotId, StudioSlotStatus>;
  const allSlots: StudioSlotId[] = [
    ...STUDIO_CLIP_SLOTS.map((s) => s.slotId),
    'voiceover',
    'music',
  ];

  for (const slotId of allSlots) {
    const uploaded = findSlotFile(paths.uploadsDir, slotId);
    const generated =
      slotId === 'voiceover'
        ? findSlotFile(paths.generatedDir, 'voiceover')
        : null;
    const active = uploaded ?? generated;

    if (active && fs.existsSync(active)) {
      const stat = fs.statSync(active);
      const dur = await probeMediaDuration(active);
      slots[slotId] = {
        slotId,
        hasCustomFile: true,
        sourceKind: uploaded ? 'uploaded' : 'generated',
        fileName: path.basename(active),
        durationSec: dur > 0 ? Number(dur.toFixed(1)) : null,
        updatedAt: stat.mtime.toISOString(),
      };
    } else {
      slots[slotId] = {
        slotId,
        hasCustomFile: false,
        sourceKind: 'default',
        fileName: null,
        durationSec: null,
        updatedAt: null,
      };
    }
  }

  let masterExists = false;
  let sizeBytes = 0;
  let updatedAt: string | null = null;
  let version = 1;
  let durationSec = BRAND_FILM_DURATION_SEC;

  if (fs.existsSync(paths.outputMp4Path)) {
    const stat = fs.statSync(paths.outputMp4Path);
    if (stat.size > 1024) {
      masterExists = true;
      sizeBytes = stat.size;
      updatedAt = stat.mtime.toISOString();
      version = Math.floor(stat.mtimeMs);
      const probed = await probeMediaDuration(paths.outputMp4Path);
      if (probed > 0) durationSec = Number(probed.toFixed(1));
    }
  }

  return {
    isRendering: renderInProgress,
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    master: {
      exists: masterExists,
      url: `/video/ostern-live-projektvorstellung.mp4?v=${version}`,
      vttUrl: `/video/ostern-live-projektvorstellung.vtt?v=${version}`,
      version,
      durationSec,
      sizeBytes,
      updatedAt,
    },
    slots,
  };
}

export async function saveUploadedSlotFile(
  rootDir: string,
  slotId: StudioSlotId,
  tempFilePath: string,
  originalName: string,
): Promise<StudioSlotStatus> {
  const paths = getStudioPaths(rootDir);
  fs.mkdirSync(paths.uploadsDir, { recursive: true });

  const isVideoSlot = slotId.startsWith('clip');
  const rawExt = path.extname(originalName).toLowerCase().replace(/[^.a-z0-9]/g, '');
  const allowedExts = isVideoSlot
    ? ['.mp4', '.mov', '.webm', '.m4v']
    : ['.wav', '.mp3', '.m4a', '.ogg', '.aac'];
  const ext = allowedExts.includes(rawExt)
    ? rawExt
    : isVideoSlot
      ? '.mp4'
      : '.wav';

  // Verify the uploaded file is valid readable media via ffprobe
  const duration = await probeMediaDuration(tempFilePath);
  if (duration <= 0.2) {
    fs.unlinkSync(tempFilePath);
    throw new Error(
      isVideoSlot
        ? 'Die hochgeladene Videodatei konnte nicht gelesen werden. Bitte nutze MP4, MOV oder WebM.'
        : 'Die hochgeladene Audiodatei konnte nicht gelesen werden. Bitte nutze WAV, MP3 oder M4A.',
    );
  }

  removeExistingSlotFiles(paths.uploadsDir, slotId);
  const destPath = path.join(paths.uploadsDir, `${slotId}${ext}`);
  fs.renameSync(tempFilePath, destPath);
  const stat = fs.statSync(destPath);

  return {
    slotId,
    hasCustomFile: true,
    sourceKind: 'uploaded',
    fileName: path.basename(destPath),
    durationSec: Number(duration.toFixed(1)),
    updatedAt: stat.mtime.toISOString(),
  };
}

export function clearSlotFile(rootDir: string, slotId: StudioSlotId): void {
  const paths = getStudioPaths(rootDir);
  removeExistingSlotFiles(paths.uploadsDir, slotId);
  if (slotId === 'voiceover') {
    removeExistingSlotFiles(paths.generatedDir, 'voiceover');
  }
}

function wrapPcm24kMonoToWav(pcmBuffer: Buffer): Buffer {
  const sampleRate = 24000;
  const channels = 1;
  const bitsPerSample = 16;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuffer.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * (bitsPerSample / 8), 28);
  header.writeUInt16LE(channels * (bitsPerSample / 8), 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuffer.length, 40);
  return Buffer.concat([header, pcmBuffer]);
}

/**
 * Generates a free-tier German studio voiceover using `gemini-3.8-flash-tts`
 * (`v1beta`, `User-Agent: 'aistudio-build'`), placing each spoken block at its
 * exact storyboard timestamp across the 54-second master timeline.
 */
export async function generateGermanStudioVoiceover(
  rootDir: string,
): Promise<{ filePath: string; durationSec: number }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY ist auf dem Server nicht gesetzt. Hinterlege deinen kostenfreien Gemini API Key oder lade direkt eine eigene WAV/MP3-Sprachaufnahme hoch.',
    );
  }

  const paths = getStudioPaths(rootDir);
  fs.mkdirSync(paths.generatedDir, { recursive: true });
  const voxWorkDir = path.join(paths.workDir, 'tts');
  fs.mkdirSync(voxWorkDir, { recursive: true });

  const ttsAi = new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const lineFiles: Array<{ filePath: string; startSec: number }> = [];

  for (let i = 0; i < BRAND_SCENES.length; i++) {
    const scene = BRAND_SCENES[i];
    const prompt = `${VOICEOVER_DIRECTION_GERMAN}\n\nSprich exakt folgenden deutschen Satz klar und ruhig ein:\n„${scene.voiceoverText}“`;

    const response = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-tts',
      contents: [{ parts: [{ text: prompt }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const b64 =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!b64) {
      throw new Error(
        `Gemini TTS lieferte für Szene ${scene.numberLabel} keine Audiodaten zurück.`,
      );
    }

    const pcm = Buffer.from(b64, 'base64');
    const wavPath = path.join(voxWorkDir, `line_${i}.wav`);
    fs.writeFileSync(wavPath, wrapPcm24kMonoToWav(pcm));
    lineFiles.push({ filePath: wavPath, startSec: scene.voiceStartSec });
  }

  // Place all 7 spoken lines at their exact storyboard timestamps into a 54s 48kHz stereo WAV
  const outVoicePath = path.join(paths.generatedDir, 'voiceover.wav');
  const inputs: string[] = [];
  const filters: string[] = [];
  const labels: string[] = [];

  lineFiles.forEach((line, idx) => {
    const delayMs = Math.round(line.startSec * 1000);
    inputs.push('-i', line.filePath);
    filters.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},apad=whole_dur=${BRAND_FILM_DURATION_SEC}[v${idx}]`,
    );
    labels.push(`[v${idx}]`);
  });

  filters.push(
    `${labels.join('')}amix=inputs=${labels.length}:duration=longest:normalize=0,atrim=0:${BRAND_FILM_DURATION_SEC},alimiter=limit=0.94[vout]`,
  );

  await execFileAsync(
    'ffmpeg',
    [
      '-y',
      ...inputs,
      '-filter_complex',
      filters.join(';'),
      '-map',
      '[vout]',
      '-t',
      String(BRAND_FILM_DURATION_SEC),
      '-ar',
      '48000',
      '-ac',
      '2',
      outVoicePath,
    ],
    { maxBuffer: 16 * 1024 * 1024 },
  );

  // Clear any previous manual voiceover upload so generated voiceover takes priority
  removeExistingSlotFiles(paths.uploadsDir, 'voiceover');
  const durationSec = await probeMediaDuration(outVoicePath);

  return { filePath: outVoicePath, durationSec: durationSec || BRAND_FILM_DURATION_SEC };
}

export async function triggerMasterRender(rootDir: string) {
  if (renderInProgress) {
    throw new Error('Ein Master-Schnitt läuft bereits. Bitte kurz warten.');
  }
  renderInProgress = true;
  try {
    const paths = getStudioPaths(rootDir);
    return await renderBrandFilmMaster(paths);
  } finally {
    renderInProgress = false;
  }
}
