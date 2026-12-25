import { useEffect, useState } from 'react';
import { X, Copy, Check, ArrowUpRight } from 'lucide-react';
import type { CaseStudy, LabId } from '../lib/portfolioData';

interface CaseStudyModalProps {
  study: CaseStudy | null;
  githubUrl: string;
  onClose: () => void;
  onLaunchLab: (labId: LabId) => void;
}

type ModalTab = 'overview' | 'code' | 'interview';

export function CaseStudyModal({ study, githubUrl, onClose, onLaunchLab }: CaseStudyModalProps) {
  const [tab, setTab] = useState<ModalTab>('overview');
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    setTab('overview');
    setCopiedCode(false);
  }, [study?.id]);

  useEffect(() => {
    if (!study) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [study, onClose]);

  if (!study) return null;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(study.codeExcerpt);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      setCopiedCode(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 px-6 py-5">
          <div>
            <p className="text-xs text-zinc-500">
              {study.category} · {study.year} · {study.stack}
            </p>
            <h2
              id="case-study-modal-title"
              className="mt-1 font-display text-2xl font-bold tracking-tight text-zinc-950"
            >
              {study.title}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-600">{study.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="rounded-lg p-2 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-950"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-200 px-6 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1" role="tablist" aria-label="Case study sections">
            {(
              [
                { id: 'overview', label: 'Architecture' },
                { id: 'code', label: 'Source Excerpt' },
                { id: 'interview', label: 'Interview Q&A' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={tab === item.id}
                onClick={() => setTab(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  tab === item.id ? 'bg-white text-zinc-950 shadow-sm' : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {study.labId && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onLaunchLab(study.labId!);
              }}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Open Live Lab
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {tab === 'overview' && (
            <>
              {study.image && (
                <div className="overflow-hidden rounded-xl bg-zinc-100">
                  <img
                    src={study.image}
                    alt={study.imageAlt ?? study.title}
                    referrerPolicy="no-referrer"
                    className="aspect-video w-full object-cover"
                  />
                </div>
              )}
              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold text-zinc-500">Problem Statement</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700">{study.problem}</p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-zinc-500">System Architecture</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700">{study.architecture}</p>
                </div>
              </div>

              <div className="border-t border-zinc-200 pt-5">
                <h3 className="text-xs font-semibold text-zinc-500">Key Engineering Decisions</h3>
                <ul className="mt-3 space-y-2 text-sm leading-relaxed text-zinc-800">
                  {study.highlights.map((h) => (
                    <li key={h} className="flex gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" aria-hidden="true" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-zinc-200 pt-5">
                <h3 className="mb-3 text-xs font-semibold text-zinc-500">Complexity Breakdown</h3>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[440px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-200 text-zinc-500">
                        <th className="py-2 pr-4 font-medium">Component</th>
                        <th className="py-2 pr-4 font-medium">Operation</th>
                        <th className="py-2 pr-4 font-medium">Time</th>
                        <th className="py-2 font-medium">Space</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-zinc-800">
                      {study.complexity.map((row) => (
                        <tr key={row.component + row.operation}>
                          <td className="py-2.5 pr-4 font-medium text-zinc-950">{row.component}</td>
                          <td className="py-2.5 pr-4 font-mono text-zinc-600">{row.operation}</td>
                          <td className="py-2.5 pr-4 font-mono font-semibold text-blue-700">{row.time}</td>
                          <td className="py-2.5 font-mono text-zinc-600">{row.space}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {tab === 'code' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-zinc-600">{study.codeFileName}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-400"
                >
                  {copiedCode ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy snippet
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
                <code>{study.codeExcerpt}</code>
              </pre>
            </div>
          )}

          {tab === 'interview' && (
            <div className="divide-y divide-zinc-200">
              {study.interviewQA.map((item) => (
                <div key={item.question} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="text-sm font-semibold text-zinc-950">{item.question}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700">{item.answer}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-4">
          <a
            href={`${githubUrl.replace(/\/$/, '')}/${study.repoSlug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-700 hover:text-zinc-950 hover:underline underline-offset-4"
          >
            GitHub Repository Template
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:border-zinc-400"
            >
              Close
            </button>
            {study.labId && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onLaunchLab(study.labId!);
                }}
                className="rounded-lg bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
              >
                Try Live Lab
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
