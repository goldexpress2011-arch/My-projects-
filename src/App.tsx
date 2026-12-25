import { useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Check, Copy, Mail, Phone, SlidersHorizontal } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { HeroPathSandbox } from './components/HeroPathSandbox';
import { PathEngineLab } from './components/PathEngineLab';
import { ChronosKVLab } from './components/ChronosKVLab';
import { SyncFlowLab } from './components/SyncFlowLab';
import { AgenticLab } from './components/AgenticLab';
import { GameLab } from './components/GameLab';
import { CaseStudyModal } from './components/CaseStudyModal';
import { ProfileEditorModal } from './components/ProfileEditorModal';
import {
  CASE_STUDIES,
  CATEGORY_FILTERS,
  CORE_FOUNDATIONS,
  DEFAULT_PROFILE,
  ENGINEER_PORTRAIT,
  ENGINEERING_NOTES,
  PROFILE_STORAGE_KEY,
  type CaseStudy,
  type LabId,
  type ProfileConfig,
  type ProjectCategory,
} from './lib/portfolioData';

const LAB_TABS: ReadonlyArray<{ id: LabId; label: string; caption: string }> = [
  { id: 'atlasagents', label: 'AtlasAgents', caption: 'Multi-agent AI DAG planner with self-correction loop' },
  { id: 'solarisrift', label: 'Solaris Rift', caption: 'Playable 60 FPS fixed-timestep physics runner' },
  { id: 'pathengine', label: 'PathEngine', caption: 'HiDPI Canvas weighted graphs & braided mazes' },
  { id: 'chronoskv', label: 'ChronosKV', caption: 'Consistent hash ring, O(1) LRU cache & rate limiter' },
  { id: 'syncflow', label: 'SyncFlow', caption: 'Lock-free RGA CRDT with simulated partitions' },
];

function loadProfile(): ProfileConfig {
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<ProfileConfig>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function App() {
  const [profile, setProfile] = useState<ProfileConfig>(() => loadProfile());
  const [activeLab, setActiveLab] = useState<LabId>('atlasagents');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProjectCategory>('all');
  const [selectedStudy, setSelectedStudy] = useState<CaseStudy | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedBullets, setCopiedBullets] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    document.title = `${profile.name} — ${profile.role}`;
  }, [profile.name, profile.role]);

  const handleSaveProfile = (next: ProfileConfig) => {
    setProfile(next);
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const launchLab = (labId: LabId) => {
    setActiveLab(labId);
    document.getElementById('labs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      setCopiedEmail(false);
    }
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(profile.phone);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      setCopiedPhone(false);
    }
  };

  const handleCopyResumeBullets = async () => {
    const formatted = CASE_STUDIES.map(
      (study) => `${study.title} (${study.stack})\n${study.xyzBullets.map((b) => `- ${b}`).join('\n')}`,
    ).join('\n\n');
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedBullets(true);
      window.setTimeout(() => setCopiedBullets(false), 2000);
    } catch {
      setCopiedBullets(false);
    }
  };

  const filteredStudies =
    categoryFilter === 'all'
      ? CASE_STUDIES
      : CASE_STUDIES.filter((s) => s.categoryKey === categoryFilter);

  const featuredVisualStudies = filteredStudies.filter((s) => Boolean(s.image));
  const systemStudies = filteredStudies.filter((s) => !s.image);

  const initials = profile.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  const telHref = `tel:${profile.phone.replace(/[^\d+]/g, '')}`;

  return (
    <div id="top" className="min-h-screen bg-[#FAFAFA] text-zinc-950">
      <Navbar
        name={profile.name}
        onOpenContact={() => {
          document.getElementById('resume')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <main>
        {/* Hero Split */}
        <section className="mx-auto max-w-6xl px-6 pb-16 pt-12 lg:pb-20 lg:pt-20">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-stretch">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium text-zinc-500">
                  {profile.role} · {profile.location}
                </p>

                <h1 className="mt-5 max-w-xl font-display text-[clamp(2.2rem,3.6vw,3.25rem)] font-bold leading-[1.08] tracking-tight text-zinc-950 [text-wrap:balance]">
                  {profile.headline}
                </h1>

                <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-600">
                  {profile.bio}
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => launchLab('atlasagents')}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
                  >
                    Launch Interactive Labs
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <a
                    href="#work"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
                  >
                    Explore All Projects
                  </a>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-zinc-600">
                <a
                  href={`mailto:${profile.email}`}
                  className="font-medium text-zinc-800 transition-colors hover:text-blue-600"
                >
                  {profile.email}
                </a>
                <a
                  href={telHref}
                  className="font-mono text-xs text-zinc-600 transition-colors hover:text-blue-600"
                >
                  {profile.phone}
                </a>
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 transition-colors hover:text-zinc-950"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Customize Profile
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroPathSandbox />
            </div>
          </div>

          {/* Full-width Discipline & Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 gap-8 border-t border-zinc-200 pt-8 md:grid-cols-4">
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950">7 Projects</div>
              <p className="mt-1 text-xs text-zinc-500">Agentic AI, Apps, Games, 3D Films &amp; Algorithms</p>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950">5 Live Labs</div>
              <p className="mt-1 text-xs text-zinc-500">Playable physics game, AI DAG &amp; systems workbenches</p>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950">O(1) / 60 FPS</div>
              <p className="mt-1 text-xs text-zinc-500">Constant-time caching paired with smooth Canvas rendering</p>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-zinc-950">100%</div>
              <p className="mt-1 text-xs text-zinc-500">Deterministic CRDT convergence &amp; self-healing DAG retries</p>
            </div>
          </div>
        </section>

        {/* Selected Work (Visual Bento + Filterable Index) */}
        <section id="work" className="scroll-mt-16 border-t border-zinc-200 bg-white py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="space-y-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-blue-700">01. Selected Work</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl [text-wrap:balance]">
                  AI, apps, games, 3D films, and core algorithms.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Filter by discipline and open any project to inspect system architecture, source code excerpts, and interview walkthroughs.
                </p>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-100 p-1"
                role="tablist"
                aria-label="Filter projects by discipline"
              >
                {CATEGORY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="tab"
                    aria-selected={categoryFilter === f.id}
                    onClick={() => setCategoryFilter(f.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === f.id
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Showcase Grid for AI, App, Game, and 3D Film */}
            {featuredVisualStudies.length > 0 && (
              <div className="mt-12 grid gap-8 md:grid-cols-2">
                {featuredVisualStudies.map((study) => (
                  <article key={study.id} className="group flex flex-col">
                    <button
                      type="button"
                      onClick={() => setSelectedStudy(study)}
                      className="block w-full overflow-hidden rounded-2xl bg-zinc-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
                    >
                      {study.image && !brokenImages[study.id] ? (
                        <img
                          src={study.image}
                          alt={study.imageAlt ?? study.title}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [study.id]: true }))
                          }
                          className="aspect-video w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                        />
                      ) : (
                        <div className="flex aspect-video w-full items-center justify-center bg-zinc-900 text-sm font-medium text-zinc-300">
                          {study.title}
                        </div>
                      )}
                    </button>

                    <div className="mt-4 flex flex-1 flex-col justify-between gap-4">
                      <div>
                        <p className="text-xs text-zinc-500">
                          {study.category} · {study.year} · {study.stack}
                        </p>
                        <h3 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-zinc-950">
                          {study.title}
                        </h3>
                        <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                          {study.summary}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-3">
                        <span className="font-mono text-xs text-zinc-700">
                          {study.metrics[0]?.label}: <strong>{study.metrics[0]?.value}</strong>
                        </span>
                        <div className="flex items-center gap-4">
                          <button
                            type="button"
                            onClick={() => setSelectedStudy(study)}
                            className="text-xs font-semibold text-zinc-950 hover:text-blue-600 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
                          >
                            Read Case Study
                          </button>
                          {study.labId && (
                            <button
                              type="button"
                              onClick={() => launchLab(study.labId!)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 whitespace-nowrap shrink-0"
                            >
                              Try Lab
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {/* Structured Index Rows for Core Algorithmic & Distributed Systems */}
            {systemStudies.length > 0 && (
              <div className={`${featuredVisualStudies.length > 0 ? 'mt-16' : 'mt-12'}`}>
                {featuredVisualStudies.length > 0 && (
                  <p className="mb-4 text-xs font-semibold text-zinc-500">
                    Core Algorithms &amp; Distributed Systems
                  </p>
                )}
                <div className="divide-y divide-zinc-200 border-t border-b border-zinc-200">
                  {systemStudies.map((study) => (
                    <article
                      key={study.id}
                      className="grid gap-8 py-8 lg:grid-cols-12 lg:items-start"
                    >
                      <div className="lg:col-span-5 space-y-2">
                        <p className="text-xs text-zinc-500">
                          {study.index}. {study.category} · {study.year}
                        </p>
                        <h3 className="font-display text-2xl font-bold tracking-tight text-zinc-950">
                          {study.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-zinc-600">{study.summary}</p>
                        <p className="font-mono text-xs text-zinc-500">{study.stack}</p>
                      </div>

                      <div className="lg:col-span-4 space-y-2.5">
                        {study.metrics.map((metric) => (
                          <div
                            key={metric.label}
                            className="flex items-baseline justify-between gap-4 border-b border-zinc-100 pb-2 last:border-b-0 last:pb-0"
                          >
                            <span className="text-xs text-zinc-500">{metric.label}</span>
                            <span className="font-mono text-sm font-semibold text-zinc-950">
                              {metric.value}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 lg:col-span-3 lg:justify-end">
                        <button
                          type="button"
                          onClick={() => setSelectedStudy(study)}
                          className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-600 whitespace-nowrap shrink-0"
                        >
                          Read Case Study
                        </button>
                        {study.labId && (
                          <button
                            type="button"
                            onClick={() => launchLab(study.labId!)}
                            className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
                          >
                            Open Lab
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* Core Foundations Row */}
            <div className="mt-16 grid gap-10 md:grid-cols-3">
              {CORE_FOUNDATIONS.map((item) => (
                <div key={item.index} className="space-y-3">
                  <p className="font-mono text-xs text-zinc-500">{item.index}</p>
                  <h3 className="font-display text-lg font-semibold text-zinc-950">{item.title}</h3>
                  <p className="text-sm leading-relaxed text-zinc-600">{item.description}</p>
                  <p className="pt-1 font-mono text-xs text-zinc-500">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Systems Labs */}
        <section id="labs" className="scroll-mt-16 border-t border-zinc-200 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="space-y-6">
              <div className="max-w-2xl">
                <p className="text-xs font-medium text-blue-700">02. Live Engineering Workbench</p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 sm:text-4xl [text-wrap:balance]">
                  Test every engine directly in your browser.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                  Run the agentic AI workflow, play the physics game prototype, draw weighted mazes, scale a consistent hash ring, or break a CRDT network partition.
                </p>
              </div>

              <div
                className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 p-1"
                role="tablist"
                aria-label="Interactive engineering labs"
              >
                {LAB_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeLab === tab.id}
                    onClick={() => setActiveLab(tab.id)}
                    className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      activeLab === tab.id
                        ? 'bg-white text-zinc-950 shadow-sm'
                        : 'text-zinc-600 hover:text-zinc-950'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-zinc-950">
                  {LAB_TABS.find((t) => t.id === activeLab)?.label}
                </h3>
                <p className="text-xs text-zinc-500">
                  {LAB_TABS.find((t) => t.id === activeLab)?.caption}
                </p>
              </div>

              {activeLab === 'atlasagents' && <AgenticLab />}
              {activeLab === 'solarisrift' && <GameLab />}
              {activeLab === 'pathengine' && <PathEngineLab />}
              {activeLab === 'chronoskv' && <ChronosKVLab />}
              {activeLab === 'syncflow' && <SyncFlowLab />}
            </div>
          </div>
        </section>

        {/* Engineering Notes */}
        <section id="notes" className="scroll-mt-16 border-t border-zinc-200 bg-white py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-blue-700">03. Engineering Notes</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-zinc-950 [text-wrap:balance]">
                How I evaluate architectural trade-offs.
              </h2>
            </div>

            <div className="mt-12 grid gap-10 md:grid-cols-3">
              {ENGINEERING_NOTES.map((note) => (
                <article key={note.index} className="flex flex-col border-t border-zinc-200 pt-6">
                  <p className="text-xs text-zinc-500">
                    {note.topic} · {note.readTime}
                  </p>
                  <h3 className="mt-3 font-display text-lg font-semibold leading-snug text-zinc-950">
                    {note.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-600">{note.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Resume & Contact */}
        <section id="resume" className="scroll-mt-16 border-t border-zinc-200 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-5 space-y-6">
                <p className="text-xs font-medium text-blue-700">04. Resume &amp; Contact</p>

                <div className="flex items-center gap-5">
                  {portraitFailed ? (
                    <div
                      className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-zinc-200 font-display text-xl font-bold text-zinc-700"
                      aria-hidden="true"
                    >
                      {initials}
                    </div>
                  ) : (
                    <img
                      src={ENGINEER_PORTRAIT}
                      alt={`Portrait of ${profile.name}`}
                      referrerPolicy="no-referrer"
                      onError={() => setPortraitFailed(true)}
                      className="h-20 w-20 shrink-0 rounded-2xl object-cover"
                    />
                  )}
                  <div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-zinc-950">
                      {profile.name}
                    </h2>
                    <p className="text-sm text-zinc-600">{profile.education}</p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-zinc-600">
                  {profile.targetRoles}. Ready to deliver across agentic AI products, high-throughput web applications, interactive games, and 3D pipelines.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${profile.email}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-600 whitespace-nowrap shrink-0"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Email Me
                  </a>

                  <a
                    href={telHref}
                    className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call
                  </a>
                </div>

                <div className="space-y-2 border-t border-zinc-200 pt-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-zinc-700">{profile.email}</span>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-800"
                    >
                      {copiedEmail ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-zinc-700">{profile.phone}</span>
                    <button
                      type="button"
                      onClick={handleCopyPhone}
                      className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-800"
                    >
                      {copiedPhone ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-zinc-950">
                      ATS-Ready Resume Bullets (Google XYZ Format)
                    </h3>
                    <p className="text-xs text-zinc-500">
                      Covering AI agents, web apps, games, 3D films, and core algorithms.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyResumeBullets}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
                  >
                    {copiedBullets ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        Copied All
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy All Bullets
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-6">
                  {CASE_STUDIES.slice(0, 5).map((study) => (
                    <div key={study.id} className="space-y-1.5">
                      <p className="text-sm font-semibold text-zinc-950">
                        {study.title}{' '}
                        <span className="font-normal text-zinc-500">— {study.category}</span>
                      </p>
                      <ul className="space-y-1.5 text-sm leading-relaxed text-zinc-700">
                        {study.xyzBullets.slice(0, 1).map((bullet) => (
                          <li key={bullet} className="flex gap-2.5">
                            <span className="mt-2 h-1.5 w-1.5 rounded-full bg-zinc-400 shrink-0" aria-hidden="true" />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 text-xs text-zinc-500">
          <span>
            {profile.name} · {profile.role} · 2026
          </span>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="hover:text-zinc-950 hover:underline underline-offset-4"
            >
              Customize Profile
            </button>
            <a
              href={`mailto:${profile.email}`}
              className="hover:text-zinc-950 hover:underline underline-offset-4"
            >
              Email
            </a>
            <a
              href={telHref}
              className="hover:text-zinc-950 hover:underline underline-offset-4"
            >
              {profile.phone}
            </a>
          </div>
        </div>
      </footer>

      <CaseStudyModal
        study={selectedStudy}
        githubUrl={profile.github}
        onClose={() => setSelectedStudy(null)}
        onLaunchLab={launchLab}
      />

      <ProfileEditorModal
        open={editorOpen}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={() => setEditorOpen(false)}
      />
    </div>
  );
}
