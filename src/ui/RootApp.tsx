/**
 * Top-level view switch: mounts the interactive 3D Story-Cam directly at `/`
 * while keeping the contributor pitch showcase & studio reachable on demand.
 *
 * URL routing:
 *  - Default `/` (plus `?view=story-cam`, `?autostart=1`, `?captureDemo=1`, `?debug=1`, `?scene=...`)
 *    -> Directly mounts the 3D Story-Cam App
 *  - `?view=film` or `?view=showcase`
 *    -> Opens the contributor Projektfilm showcase & AI-Pro studio
 *  - `?renderPitch=1`
 *    -> Deterministic 1920x1080 headless render harness
 */

import React, { Suspense, useEffect, useState } from 'react';
import { VideoShowcasePage } from './VideoShowcasePage';

const StoryCamApp = React.lazy(() =>
  import('./App').then((m) => ({ default: m.App })),
);
const HeadlessPitchRenderer = React.lazy(() =>
  import('./HeadlessPitchRenderer').then((m) => ({ default: m.HeadlessPitchRenderer })),
);

export type ActiveView = 'showcase' | 'story-cam' | 'render-pitch';

export function resolveInitialView(
  search: string = typeof window !== 'undefined' ? window.location.search : '',
): ActiveView {
  const params = new URLSearchParams(search);
  if (params.get('renderPitch') === '1') return 'render-pitch';
  const requestedView = params.get('view');
  if (requestedView === 'film' || requestedView === 'showcase') {
    return 'showcase';
  }
  return 'story-cam';
}

const LazyFallback: React.FC = () => (
  <div className="flex h-dvh w-screen items-center justify-center bg-[#121110] text-xs font-medium text-stone-300">
    Lade 3D-Ansicht…
  </div>
);

export const RootApp: React.FC = () => {
  const [view, setView] = useState<ActiveView>(() => resolveInitialView());

  useEffect(() => {
    const isScrollableShowcase = view === 'showcase';
    document.documentElement.classList.toggle('showcase-mode', isScrollableShowcase);
    document.body.classList.toggle('showcase-mode', isScrollableShowcase);
    return () => {
      document.documentElement.classList.remove('showcase-mode');
      document.body.classList.remove('showcase-mode');
    };
  }, [view]);

  if (view === 'render-pitch') {
    return (
      <Suspense fallback={<LazyFallback />}>
        <HeadlessPitchRenderer />
      </Suspense>
    );
  }

  const isHeadlessDemoCapture =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('captureDemo') === '1';

  if (view === 'story-cam') {
    return (
      <Suspense fallback={<LazyFallback />}>
        <StoryCamApp />
        {import.meta.env.DEV && !isHeadlessDemoCapture ? (
          <button
            type="button"
            onClick={() => setView('showcase')}
            className="fixed right-4 top-4 z-50 hidden items-center gap-2 rounded-lg border border-[#CFC3B4]/25 bg-[#121110]/85 px-3.5 py-2 text-xs font-semibold text-[#F6F3EE] shadow-md backdrop-blur-md transition hover:border-[#D6B68A] md:inline-flex"
          >
            <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
            <span>Projektfilm</span>
          </button>
        ) : null}
      </Suspense>
    );
  }

  return <VideoShowcasePage onOpenStoryCam={() => setView('story-cam')} />;
};
