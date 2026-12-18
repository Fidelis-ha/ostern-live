/**
 * Minimalist Brand-Studio Contributor Showcase Page for ostern-live.de.
 *
 * Centers on the complete overarching ostern-live.de app vision:
 *  - Real-time push notifications at the exact historical timestamps of Holy Week
 *  - Instant smartphone-camera immersion across Maundy Thursday, Good Friday,
 *    and Easter Morning (zero music in the finished app)
 *  - Anchored by the 54-second 16:9 studio master film + collapsible 0-EUR
 *    AI-Pro Film-Studio drawer + concise 3-step roadmap + contributor section
 *  - 1-click transition to the live 3D Story-Cam prototype
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  CONTRIBUTOR_ROLES,
  filterContributorRoles,
  type ContributorRole,
} from '../video/timeline';
import { BrandCinemaPlayer } from './BrandCinemaPlayer';
import { FilmStudioDrawer, type StudioStatusPayload } from './FilmStudioDrawer';

interface VideoShowcasePageProps {
  onOpenStoryCam: () => void;
}

type RoleFilter = 'all' | ContributorRole['category'];

const FILTER_OPTIONS: { id: RoleFilter; label: string }[] = [
  { id: 'all', label: 'Alle Bereiche' },
  { id: 'audio-text', label: 'Stimme & Text' },
  { id: '3d-art', label: '3D & Handwerk' },
  { id: 'tech', label: 'Technik & Audio' },
  { id: 'community', label: 'Gemeinden' },
];

const KEY_MOMENTS = [
  {
    stamp: 'Gründonnerstag · 21:42',
    title: 'Garten Gethsemane',
    text: 'Später Abend. Dein Handy vibriert – ein Tippen öffnet den Blick in den mondbeschienenen Olivenhain.',
  },
  {
    stamp: 'Karfreitag · 15:00',
    title: 'In den Gassen Jerusalems',
    text: 'Keine Musik, kein Pathos. Nur Schritte auf Stein, Wind und die Stille einer Stadt im Umbruch.',
  },
  {
    stamp: 'Ostersonntag · 08:14',
    title: 'Hof am Brunnen',
    text: 'Helles Frühlingslicht, normaler Morgenalltag – bis die erste Nachricht vom leeren Grab den Hof erreicht.',
  },
] as const;

export const VideoShowcasePage: React.FC<VideoShowcasePageProps> = ({ onOpenStoryCam }) => {
  const [studioStatus, setStudioStatus] = useState<StudioStatusPayload | null>(null);

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [selectedRoleId, setSelectedRoleId] = useState<string>(CONTRIBUTOR_ROLES[0].id);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<string | null>(null);

  const isStudioDevEnabled = import.meta.env.DEV;

  useEffect(() => {
    if (!isStudioDevEnabled) return;
    let active = true;
    fetch('/api/studio/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StudioStatusPayload | null) => {
        if (active && data) setStudioStatus(data);
      })
      .catch(() => {
        // Fallback to static master URL when API is unavailable
      });
    return () => {
      active = false;
    };
  }, [isStudioDevEnabled]);

  const visibleRoles = useMemo(() => filterContributorRoles(roleFilter), [roleFilter]);

  const handleChooseRole = (role: ContributorRole) => {
    setSelectedRoleId(role.id);
    setSubmittedSummary(null);
    const formEl = document.getElementById('mitwirken-kontakt');
    formEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    if (!trimmedName || !trimmedEmail.includes('@')) {
      setFormError('Bitte gib deinen Namen und eine gültige E-Mail-Adresse an.');
      return;
    }
    setFormError(null);
    const chosen = CONTRIBUTOR_ROLES.find((r) => r.id === selectedRoleId) ?? CONTRIBUTOR_ROLES[0];
    const subject = encodeURIComponent(`Mitwirken bei ostern-live.de – ${chosen.title}`);
    const body = encodeURIComponent(
      `Hallo ostern-live.de Team,\n\nich möchte gerne im Bereich „${chosen.title}“ mitwirken.\n\nName: ${trimmedName}\nE-Mail: ${trimmedEmail}\nNachricht:\n${note.trim() || 'Freue mich auf ein kurzes Kennenlernen!'}\n`,
    );
    setSubmittedSummary(
      `Danke, ${trimmedName}! Dein Entwurf für „${chosen.title}“ ist bereit – du kannst ihn direkt über dein E-Mail-Programm absenden.`,
    );
    window.location.href = `mailto:mitwirken@ostern-live.de?subject=${subject}&body=${body}`;
  };

  const masterUrl =
    studioStatus?.master.url ?? '/video/ostern-live-projektvorstellung.mp4';
  const masterVttUrl =
    studioStatus?.master.vttUrl ?? '/video/ostern-live-projektvorstellung.vtt';
  const masterVersion = studioStatus?.master.version ?? 1;

  return (
    <div className="min-h-screen bg-[#0B0A09] text-[#F6F3EE]">
      {/* Strict 3-Zone Editorial Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#CFC3B4]/12 bg-[#0B0A09]/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <a
            href="#film"
            className="font-display text-base font-bold tracking-tight text-[#F6F3EE] whitespace-nowrap"
          >
            ostern-live.de
          </a>

          <nav aria-label="Hauptnavigation" className="hidden items-center gap-7 text-sm text-[#CFC3B4] md:flex">
            <a href="#film" className="transition hover:text-[#F6F3EE]">
              Film
            </a>
            <a href="#idee" className="transition hover:text-[#F6F3EE]">
              Die Idee
            </a>
            <a href="#weg" className="transition hover:text-[#F6F3EE]">
              Der Weg
            </a>
            <a href="#mitwirken" className="transition hover:text-[#F6F3EE]">
              Mitwirken
            </a>
          </nav>

          <button
            type="button"
            onClick={onOpenStoryCam}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F6F3EE] px-4 py-2 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E7DED1] whitespace-nowrap"
          >
            <svg className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="7" y="2" width="10" height="20" rx="2" />
              <path d="M12 18h.01" />
            </svg>
            <span>3D-Demo starten</span>
          </button>
        </div>
      </header>

      <main>
        {/* Above-the-Fold 16:9 Cinema Hero + Collapsible AI-Pro Film-Studio */}
        <section id="film" className="mx-auto max-w-[1000px] px-5 pb-14 pt-5 sm:px-8 sm:pt-6">
          <div className="mb-3.5 flex flex-col justify-between gap-1.5 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] tracking-wide text-[#D6B68A]">
                PROJEKTFILM FÜR MITWIRKENDE · 00:54 · 16:9 FULL HD
              </p>
              <h1 className="mt-1 font-display text-xl font-bold tracking-tight text-[#F6F3EE] sm:text-2xl">
                Ostern live erleben – genau dann, wenn es geschah.
              </h1>
            </div>
            <p className="text-xs text-[#9E9386] sm:text-right sm:whitespace-nowrap">
              Echtzeit-Push · Kamera vor Ort
            </p>
          </div>

          <BrandCinemaPlayer
            videoUrl={masterUrl}
            vttUrl={masterVttUrl}
            version={masterVersion}
            sizeBytes={studioStatus?.master.sizeBytes}
          />

          {isStudioDevEnabled ? (
            <FilmStudioDrawer
              status={studioStatus}
              onStatusUpdated={setStudioStatus}
            />
          ) : null}
        </section>

        {/* Section 1: Die Idee (Das große Ganze) */}
        <section id="idee" className="border-t border-[#CFC3B4]/12 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5">
                <p className="font-mono text-xs text-[#D6B68A]">01 · DAS GROSSE GANZE</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F6F3EE] sm:text-4xl">
                  Eine Nachricht. Ein Tippen. Du stehst in Jerusalem.
                </h2>
                <p className="mt-5 text-base leading-relaxed text-[#CFC3B4]">
                  <strong className="font-semibold text-[#F6F3EE]">ostern-live.de</strong> bringt
                  die ganze Karwoche in Echtzeit auf das Smartphone: Immer genau zu dem Zeitpunkt,
                  an dem die Ereignisse stattfanden, meldet sich eine kurze Benachrichtigung.
                </p>
                <p className="mt-4 text-base leading-relaxed text-[#CFC3B4]">
                  Wer tippt, taucht direkt im Browser mit seiner Handykamera in die Szene ein – so,
                  als stünde man selbst vor Ort und würde den Moment filmen. Unverstellt, im
                  natürlichen Licht,{' '}
                  <strong className="font-semibold text-[#F6F3EE]">
                    bewusst ohne Hintergrundmusik
                  </strong>{' '}
                  in der fertigen App.
                </p>
              </div>

              {/* Three Key Moments of Holy Week */}
              <div className="grid gap-6 lg:col-span-7">
                {KEY_MOMENTS.map((moment) => (
                  <div
                    key={moment.stamp}
                    className="border-t border-[#CFC3B4]/16 pt-5"
                  >
                    <p className="font-mono text-xs text-[#D6B68A]">{moment.stamp}</p>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-[#F6F3EE]">
                      {moment.title}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#CFC3B4]">
                      {moment.text}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Clean Architectural Metrics Strip */}
            <div className="mt-12 grid grid-cols-2 gap-6 border-t border-[#CFC3B4]/14 pt-8 sm:grid-cols-4">
              <div>
                <p className="font-display text-xl font-bold text-[#F6F3EE]">Echtzeit-Push</p>
                <p className="mt-1 text-xs text-[#9E9386]">
                  Benachrichtigungen genau zur historischen Uhrzeit
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#F6F3EE]">Handy-Kamera</p>
                <p className="mt-1 text-xs text-[#9E9386]">
                  Frei in der Szene bewegen und eigene Momente filmen
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#F6F3EE]">0 € · Browser</p>
                <p className="mt-1 text-xs text-[#9E9386]">
                  Kostenfrei, offen &amp; ohne App-Download nutzbar
                </p>
              </div>
              <div>
                <p className="font-display text-xl font-bold text-[#F6F3EE]">Ostern 2027</p>
                <p className="mt-1 text-xs text-[#9E9386]">
                  Vollversion über die gesamte Karwoche
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Der Weg (Intentionally Ultra-Concise) */}
        <section id="weg" className="border-t border-[#CFC3B4]/12 bg-[#121110] py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <p className="font-mono text-xs text-[#D6B68A]">02 · DER WEG – KURZ &amp; KLAR</p>
                <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F6F3EE] sm:text-3xl">
                  In drei Schritten bis Ostern 2027
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenStoryCam}
                className="text-left text-xs font-semibold text-[#D6B68A] transition hover:text-[#F6F3EE] sm:text-right"
              >
                Aktuellen 3D-Prototyp direkt testen →
              </button>
            </div>

            <div className="mt-8 grid gap-8 border-t border-[#CFC3B4]/14 pt-8 md:grid-cols-3">
              <div>
                <p className="font-mono text-xs text-[#D6B68A]">01 · HEUTE</p>
                <h3 className="mt-2 font-display text-base font-bold text-[#F6F3EE]">
                  Prototyp steht
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CFC3B4]">
                  Die mobile Echtzeit-3D-Engine läuft bereits direkt im Browser – inklusive
                  freier Smartphone-Kamerasteuerung.
                </p>
              </div>

              <div>
                <p className="font-mono text-xs text-[#D6B68A]">02 · JANUAR 2027</p>
                <h3 className="mt-2 font-display text-base font-bold text-[#F6F3EE]">
                  Präsentations-Demo „Hof am Brunnen“
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CFC3B4]">
                  Ein erster vollständiger Ostermorgen-Schauplatz mit echten Stimmen, räumlichem
                  O-Ton und finaler Bildqualität.
                </p>
              </div>

              <div>
                <p className="font-mono text-xs text-[#D6B68A]">03 · OSTERN 2027</p>
                <h3 className="mt-2 font-display text-base font-bold text-[#F6F3EE]">
                  Vollversion: Die ganze Karwoche
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CFC3B4]">
                  Mehrere Schauplätze von Gründonnerstag bis Ostermorgen – live per
                  Benachrichtigung erlebbar für alle.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Mitwirken */}
        <section id="mitwirken" className="border-t border-[#CFC3B4]/12 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <p className="font-mono text-xs text-[#D6B68A]">03 · MITWIRKEN</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F6F3EE] sm:text-4xl">
                  Mach Ostern erlebbar.
                </h2>
                <p className="mt-3 text-base text-[#CFC3B4]">
                  Ob wenige Stunden für eine Sprechrolle oder längerfristig in 3D, Code, Audio oder
                  Gemeindearbeit – wähle einen Bereich und melde dich unverbindlich.
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="tablist" aria-label="Bereiche filtern">
                {FILTER_OPTIONS.map((opt) => {
                  const active = roleFilter === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setRoleFilter(opt.id)}
                      className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition whitespace-nowrap ${
                        active
                          ? 'border-[#D6B68A] bg-[#D6B68A]/14 text-[#F6F3EE]'
                          : 'border-[#CFC3B4]/16 bg-[#131210] text-[#CFC3B4] hover:border-[#CFC3B4]/35 hover:text-[#F6F3EE]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {visibleRoles.map((role) => {
                const isSelected = selectedRoleId === role.id;
                return (
                  <article
                    key={role.id}
                    className={`flex flex-col justify-between rounded-xl border p-6 transition ${
                      isSelected
                        ? 'border-[#D6B68A]/65 bg-[#181614]'
                        : 'border-[#CFC3B4]/14 bg-[#121110] hover:border-[#CFC3B4]/30'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#D6B68A]">{role.categoryLabel}</span>
                        <span className="text-[#9E9386]">{role.commitment}</span>
                      </div>
                      <h3 className="mt-3 font-display text-lg font-bold text-[#F6F3EE]">
                        {role.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#CFC3B4]">{role.summary}</p>
                      <p className="mt-4 border-t border-[#CFC3B4]/10 pt-3 text-xs text-[#9E9386]">
                        <span className="font-medium text-[#CFC3B4]">Erster Schritt:</span>{' '}
                        {role.firstTask}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleChooseRole(role)}
                      className="mt-5 inline-flex items-center justify-center rounded-lg border border-[#CFC3B4]/22 bg-[#1B1917] px-4 py-2 text-xs font-semibold text-[#F6F3EE] transition hover:border-[#D6B68A] hover:bg-[#24211E]"
                    >
                      Für diesen Bereich melden
                    </button>
                  </article>
                );
              })}
            </div>

            {/* Direct Contact Composer */}
            <div
              id="mitwirken-kontakt"
              className="mt-12 grid gap-8 rounded-2xl border border-[#CFC3B4]/14 bg-[#121110] p-6 sm:p-8 lg:grid-cols-12"
            >
              <div className="lg:col-span-5">
                <p className="font-mono text-xs text-[#D6B68A]">UNVERBINDLICH KONTAKT AUFNEHMEN</p>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#F6F3EE]">
                  Kurze Nachricht reicht.
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#CFC3B4]">
                  Schreib uns, was dich an der Vision reizt und wo du dich einbringen möchtest. Du
                  bekommst direkten Einblick in den aktuellen Stand und kannst den 3D-Prototyp testen.
                </p>
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={onOpenStoryCam}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#CFC3B4]/24 px-4 py-2.5 text-xs font-semibold text-[#F6F3EE] transition hover:border-[#D6B68A]"
                  >
                    Aktuellen 3D-Prototyp ansehen
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="grid gap-4 lg:col-span-7" noValidate>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-[#CFC3B4]">Dein Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="z. B. Hannah Weber"
                      className="mt-1.5 w-full rounded-lg border border-[#CFC3B4]/18 bg-[#0B0A09] px-3.5 py-2.5 text-sm text-[#F6F3EE] placeholder-[#9E9386]/60 focus:border-[#D6B68A] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#CFC3B4]">E-Mail-Adresse</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@beispiel.de"
                      className="mt-1.5 w-full rounded-lg border border-[#CFC3B4]/18 bg-[#0B0A09] px-3.5 py-2.5 text-sm text-[#F6F3EE] placeholder-[#9E9386]/60 focus:border-[#D6B68A] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#CFC3B4]">Bereich</span>
                  <select
                    value={selectedRoleId}
                    onChange={(e) => setSelectedRoleId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#CFC3B4]/18 bg-[#0B0A09] px-3.5 py-2.5 text-sm text-[#F6F3EE] focus:border-[#D6B68A] focus:outline-none"
                  >
                    {CONTRIBUTOR_ROLES.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.categoryLabel})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-[#CFC3B4]">
                    Kurze Notiz (optional)
                  </span>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Erfahrung, Link zu Arbeitsproben oder einfach erste Fragen …"
                    className="mt-1.5 w-full rounded-lg border border-[#CFC3B4]/18 bg-[#0B0A09] px-3.5 py-2.5 text-sm text-[#F6F3EE] placeholder-[#9E9386]/60 focus:border-[#D6B68A] focus:outline-none"
                  />
                </label>

                {formError && (
                  <p role="alert" className="text-xs font-medium text-[#F0A882]">
                    {formError}
                  </p>
                )}

                {submittedSummary && (
                  <p role="status" className="text-xs font-medium text-[#D6B68A]">
                    {submittedSummary}
                  </p>
                )}

                <div className="flex items-center justify-between gap-4 pt-1">
                  <span className="text-xs text-[#9E9386]">
                    Direkt an <span className="text-[#CFC3B4]">mitwirken@ostern-live.de</span>
                  </span>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F6F3EE] px-5 py-2.5 text-xs font-semibold text-[#0B0A09] transition hover:bg-[#E7DED1]"
                  >
                    Nachricht vorbereiten
                  </button>
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#CFC3B4]/12 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-xs text-[#9E9386] sm:flex-row sm:px-8">
          <p>ostern-live.de · Die ganze Karwoche in Echtzeit erleben</p>
          <p>Demo Jan. 2027 · Vollversion Ostern 2027</p>
        </div>
      </footer>
    </div>
  );
};
