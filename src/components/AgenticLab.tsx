import { useEffect, useState } from 'react';
import { ArrowRight, Play, RotateCcw } from 'lucide-react';
import {
  AGENT_SCENARIOS,
  createAgentRun,
  stepAgentRun,
  type AgentRunState,
  type NodeStatus,
} from '../lib/agenticPlanner';

const STATUS_STYLE: Record<NodeStatus, { label: string; border: string; text: string }> = {
  pending: { label: 'Pending', border: 'border-zinc-200 bg-white', text: 'text-zinc-500' },
  running: { label: 'Running', border: 'border-blue-500 bg-blue-50/50', text: 'text-blue-700' },
  failed: { label: 'Error · Retry queued', border: 'border-rose-400 bg-rose-50', text: 'text-rose-700' },
  retrying: { label: 'Retrying', border: 'border-amber-400 bg-amber-50', text: 'text-amber-700' },
  done: { label: 'Completed', border: 'border-emerald-500 bg-emerald-50/50', text: 'text-emerald-700' },
};

export function AgenticLab() {
  const [scenarioId, setScenarioId] = useState(AGENT_SCENARIOS[0].id);
  const [injectFailure, setInjectFailure] = useState(true);
  const [run, setRun] = useState<AgentRunState>(() => createAgentRun(AGENT_SCENARIOS[0].id, true));
  const [autoRunning, setAutoRunning] = useState(false);

  useEffect(() => {
    if (!autoRunning) return;
    if (run.completed) {
      setAutoRunning(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setRun((prev) => stepAgentRun(prev));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [autoRunning, run]);

  const handleReset = (nextScenario = scenarioId, nextInject = injectFailure) => {
    setAutoRunning(false);
    setRun(createAgentRun(nextScenario, nextInject));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap items-center gap-3">
          <label htmlFor="agent-scenario" className="sr-only">
            Agentic workflow scenario
          </label>
          <select
            id="agent-scenario"
            value={scenarioId}
            onChange={(e) => {
              const next = e.target.value;
              setScenarioId(next);
              handleReset(next, injectFailure);
            }}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 text-xs font-medium text-zinc-900 focus:border-blue-600 focus:outline-none"
          >
            {AGENT_SCENARIOS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-700">
            <input
              type="checkbox"
              checked={injectFailure}
              onChange={(e) => {
                const next = e.target.checked;
                setInjectFailure(next);
                handleReset(scenarioId, next);
              }}
              className="h-3.5 w-3.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-600"
            />
            Inject tool error (test self-correction)
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRun((prev) => stepAgentRun(prev))}
            disabled={run.completed || autoRunning}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            Step
          </button>

          <button
            type="button"
            onClick={() => setAutoRunning(true)}
            disabled={run.completed || autoRunning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run DAG
          </button>

          <button
            type="button"
            onClick={() => handleReset()}
            aria-label="Reset agent workflow"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 hover:border-zinc-400 hover:text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* DAG Stage Grid */}
      <div className="grid gap-4 md:grid-cols-4" data-testid="agentic-dag">
        {run.tasks.map((task, idx) => {
          const style = STATUS_STYLE[task.status];
          return (
            <div key={task.id} className={`rounded-xl border p-4 transition-colors ${style.border}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-[11px] text-zinc-500">0{idx + 1} · {task.role}</span>
                <span className={`text-[11px] font-semibold ${style.text}`}>{style.label}</span>
              </div>
              <h4 className="mt-2 text-sm font-semibold text-zinc-950">{task.title}</h4>
              <p className="mt-1 font-mono text-[11px] text-zinc-500">tool: {task.tool}</p>
              <p className="mt-3 text-xs leading-relaxed text-zinc-700">
                {task.status === 'pending'
                  ? 'Waiting for upstream dependencies.'
                  : task.status === 'failed'
                    ? 'Type-check error intercepted. Diagnostic context passed back to retry loop.'
                    : task.output}
              </p>
              <p className="mt-3 font-mono text-[10px] text-zinc-400">
                Attempts: {task.attempts}
              </p>
            </div>
          );
        })}
      </div>

      {/* Execution Trace & Working Memory */}
      <div className="grid gap-8 border-t border-zinc-200 pt-6 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-2">
          <h4 className="text-xs font-semibold text-zinc-500">Execution Trace</h4>
          <div className="divide-y divide-zinc-100 border-t border-zinc-100 text-xs" data-testid="agentic-logs">
            {run.logs.map((entry, idx) => (
              <div key={`${entry.step}-${idx}`} className="flex gap-4 py-2.5">
                <span className="w-16 font-mono text-zinc-400 shrink-0">Step {entry.step}</span>
                <span className="w-20 font-medium text-zinc-950 shrink-0">{entry.role}</span>
                <span
                  className={
                    entry.tone === 'warn'
                      ? 'text-rose-700 font-medium'
                      : entry.tone === 'success'
                        ? 'text-zinc-800'
                        : 'text-zinc-600'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 space-y-2">
          <h4 className="text-xs font-semibold text-zinc-500">Shared Working Memory</h4>
          {run.memory.length === 0 ? (
            <p className="border-t border-zinc-100 pt-2.5 text-xs text-zinc-500">
              Memory fills as agents commit verified artifacts.
            </p>
          ) : (
            <ul className="divide-y divide-zinc-100 border-t border-zinc-100 text-xs text-zinc-700">
              {run.memory.map((item, idx) => (
                <li key={`${item}-${idx}`} className="py-2 font-mono text-[11px]">
                  {item}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
