/**
 * Top-level view switch preserving the existing 3D Story-Cam app intact while
 * presenting the contributor showcase video by default at `/`.
 *
 * URL routing preserved:
 *  - `?renderPitch=1` -> Deterministic 1920x1080 headless render harness
 *  - `?view=story-cam`, `?autostart=1`, `?captureDemo=1`, `?debug=1`, `?scene=...`
 *    -> Directly mounts the existing 3D Story-Cam App without regressions
 *  - Default `/` -> Contributor Video Showcase with 1-click "3D-Demo starten"
 */

import React, { Suspense, useEffect, useState } from 'react';
import { VideoShowcasePage } from './VideoShowcasePage';

const StoryCamApp = React.lazy(() =>
  import('./App').then((m) => ({ default: m.App })),
);
const HeadlessPitchRenderer = React.lazy(() =>
  import('./HeadlessPitchRenderer').then((m) => ({ default: m.HeadlessPitchRenderer })),
);

type ActiveView = 'showcase' | 'story-cam' | 'render-pitch';

function resolveInitialView(): ActiveView {
  const params = new URLSearchParams(window.location.search);
  if (params.get('renderPitch') === '1') return 'render-pitch';
  if (
    params.get('view') === 'story-cam' ||
    params.get('autostart') === '1' ||
    params.get('captureDemo') === '1' ||
    params.get('debug') === '1' ||
    params.has('scene')
  ) {
    return 'story-cam';
  }
  return 'showcase';
}

const LazyFallback: React.FC = () => (
  <div className="flex h-dvh w-screen items-center justify-center bg-[#121110] text-xs font-medium text-stone-300">
    Lade 3D-Ansicht…
  </div>
);

export const RootApp: React.FC = () => {
  const [view, setView] = useState<ActiveView>(resolveInitialView);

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

  if (view === 'story-cam') {
    return (
      <Suspense fallback={<LazyFallback />}>
        <StoryCamApp />
        <button
          type="button"
          onClick={() => setView('showcase')}
          className="fixed right-4 top-4 z-50 inline-flex items-center gap-2 rounded-lg border border-[#CFC3B4]/25 bg-[#121110]/85 px-3.5 py-2 text-xs font-semibold text-[#F6F3EE] shadow-md backdrop-blur-md transition hover:border-[#D6B68A]"
        >
          <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
          <span>Projektfilm</span>
        </button>
      </Suspense>
    );
  }

  return <VideoShowcasePage onOpenStoryCam={() => setView('story-cam')} />;
};
