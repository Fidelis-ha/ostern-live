/**
 * Preloads the bespoke generated 16:9 documentary plates and existing
 * ostern-live.de reference photography for deterministic Canvas 2D rendering.
 */

import courtyardWideUrl from '../assets/images/video_courtyard_wide_1796333207155.jpg';
import troughPitcherUrl from '../assets/images/video_trough_pitcher_1796333209284.jpg';
import smartphonePovUrl from '../assets/images/video_smartphone_pov_1796333207318.jpg';
import jerusalemHorizonUrl from '../assets/images/video_jerusalem_horizon_1796333209094.jpg';

export type VideoAssetKey =
  | 'courtyardWide'
  | 'konzeptbild'
  | 'troughPitcher'
  | 'smartphonePov'
  | 'jerusalemHorizon'
  | 'portraitMessenger'
  | 'portraitListener'
  | 'portraitCarpenter'
  | 'portraitGrain'
  | 'portraitWell'
  | 'propWell';

export type LoadedVideoAssets = Partial<Record<VideoAssetKey, HTMLImageElement>>;

const ASSET_URLS: Record<VideoAssetKey, string> = {
  courtyardWide: courtyardWideUrl,
  konzeptbild: '/video-assets/konzeptbild.jpg',
  troughPitcher: troughPitcherUrl,
  smartphonePov: smartphonePovUrl,
  jerusalemHorizon: jerusalemHorizonUrl,
  portraitMessenger: '/video-assets/npc_messenger_face_3quarter.jpg',
  portraitListener: '/video-assets/npc_listener_face_3quarter.jpg',
  portraitCarpenter: '/video-assets/npc_carpenter_face_3quarter.jpg',
  portraitGrain: '/video-assets/npc_grain_face_3quarter.jpg',
  portraitWell: '/video-assets/npc_well_1_face_3quarter.jpg',
  propWell: '/video-assets/prop_courtyard_well.jpg',
};

function loadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

let cachedPromise: Promise<LoadedVideoAssets> | null = null;

export function preloadVideoAssets(): Promise<LoadedVideoAssets> {
  if (cachedPromise) return cachedPromise;

  cachedPromise = (async () => {
    const entries = Object.entries(ASSET_URLS) as [VideoAssetKey, string][];
    const results = await Promise.all(
      entries.map(async ([key, url]) => [key, await loadImage(url)] as const),
    );
    const loaded: LoadedVideoAssets = {};
    for (const [key, img] of results) {
      if (img) loaded[key] = img;
    }
    return loaded;
  })();

  return cachedPromise;
}
