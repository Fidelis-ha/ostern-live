/**
 * Local Private Story Storage (IndexedDB via `idb`) & WhatsApp/Share Export (Bibel §2 & §10)
 */

import { openDB, type IDBPDatabase } from 'idb';
import type { SavedStoryRecord } from '../types';

const DB_NAME = 'ostern-live-stories-db';
const STORE_NAME = 'stories';
const DB_VERSION = 1;

export const PREINSTALLED_DEMO_STORY: SavedStoryRecord = {
  id: 'demo-story-jerusalem-0814',
  title: 'Beispiel-Story · Hof am Brunnen',
  createdAt: 1764720000000,
  durationSec: 22,
  mimeType: 'video/mp4',
  preinstalledUrl: '/scenes/hof-am-brunnen/legacy/demo/ostern-live-demo-9x16.mp4',
  isDemoStory: true,
};

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('createdAt', 'createdAt');
        }
      },
    });
  }
  return dbPromise;
}

export async function listAllStories(): Promise<SavedStoryRecord[]> {
  try {
    const db = await getDb();
    const userStories: SavedStoryRecord[] = await db.getAll(STORE_NAME);
    userStories.sort((a, b) => b.createdAt - a.createdAt);
    return [...userStories, PREINSTALLED_DEMO_STORY];
  } catch {
    return [PREINSTALLED_DEMO_STORY];
  }
}

export async function saveUserStory(story: SavedStoryRecord): Promise<void> {
  const db = await getDb();
  await db.put(STORE_NAME, story);
}

export async function deleteUserStory(id: string): Promise<void> {
  if (id === PREINSTALLED_DEMO_STORY.id) return;
  const db = await getDb();
  await db.delete(STORE_NAME, id);
}

export async function exportStoryForWhatsApp(story: SavedStoryRecord): Promise<void> {
  let blob = story.blob;
  if (!blob && story.preinstalledUrl) {
    const resp = await fetch(story.preinstalledUrl);
    if (resp.ok) {
      blob = await resp.blob();
    }
  }
  if (!blob) {
    throw new Error('Kein Videoclip zum Exportieren verfügbar.');
  }

  const isMp4 = story.mimeType.includes('mp4') || (blob.type && blob.type.includes('mp4'));
  const ext = isMp4 ? 'mp4' : 'webm';
  const cleanType = isMp4 ? 'video/mp4' : 'video/webm';
  const fileName = `ostern-live-story-${new Date().toISOString().slice(0, 10)}.${ext}`;

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      const videoFile = new File([blob], fileName, { type: cleanType });
      if (navigator.canShare({ files: [videoFile] })) {
        await navigator.share({
          title: 'ostern-live.de · Story aus Jerusalem',
          text: 'Die Welt dreht sich weiter. Für manche steht sie still. · ostern-live.de',
          files: [videoFile],
        });
        return;
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return;
      // Fall through cleanly to local download fallback
    }
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
