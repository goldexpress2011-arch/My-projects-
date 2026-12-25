export type AgentRole = 'Planner' | 'Researcher' | 'Coder' | 'Verifier';
export type NodeStatus = 'pending' | 'running' | 'failed' | 'retrying' | 'done';

export interface AgentTaskNode {
  id: string;
  role: AgentRole;
  title: string;
  tool: string;
  status: NodeStatus;
  attempts: number;
  output: string;
  dependsOn: string[];
}

export interface AgentLogEntry {
  step: number;
  role: AgentRole;
  message: string;
  tone: 'info' | 'warn' | 'success';
}

export interface AgentScenario {
  id: string;
  label: string;
  goal: string;
  tasks: Omit<AgentTaskNode, 'status' | 'attempts'>[];
}

export interface AgentRunState {
  scenarioId: string;
  stepCount: number;
  completed: boolean;
  injectFailureOnce: boolean;
  failureTriggered: boolean;
  tasks: AgentTaskNode[];
  logs: AgentLogEntry[];
  memory: string[];
}

export const AGENT_SCENARIOS: AgentScenario[] = [
  {
    id: 'secure-api',
    label: 'Ship Rate-Limited API',
    goal: 'Design, implement, and verify a production rate-limited REST endpoint with automated tests.',
    tasks: [
      {
        id: 'plan',
        role: 'Planner',
        title: 'Decompose architecture DAG',
        tool: 'dag.decompose',
        dependsOn: [],
        output: 'Generated 3-stage pipeline: spec audit -> middleware synthesis -> boundary load tests.',
      },
      {
        id: 'research',
        role: 'Researcher',
        title: 'Audit quota & header specs',
        tool: 'docs.retrieve',
        dependsOn: ['plan'],
        output: 'Selected Token Bucket (RFC 9110 Retry-After + X-RateLimit-Remaining headers).',
      },
      {
        id: 'code',
        role: 'Coder',
        title: 'Synthesize middleware & types',
        tool: 'code.patch',
        dependsOn: ['research'],
        output: 'Implemented O(1) TokenBucketRateLimiter with injectable clock and strict TypeScript types.',
      },
      {
        id: 'verify',
        role: 'Verifier',
        title: 'Execute burst & recovery suite',
        tool: 'test.runner',
        dependsOn: ['code'],
        output: 'Passed 14/14 assertions: burst cap enforced with HTTP 429 and deterministic refill.',
      },
    ],
  },
  {
    id: 'sql-tuning',
    label: 'Fix Latency Bottleneck',
    goal: 'Diagnose p99 query latency regression and apply a verified composite index migration.',
    tasks: [
      {
        id: 'plan',
        role: 'Planner',
        title: 'Isolate profiling checklist',
        tool: 'dag.decompose',
        dependsOn: [],
        output: 'Scoped investigation to EXPLAIN ANALYZE plan, cardinality skew, and write amplification.',
      },
      {
        id: 'research',
        role: 'Researcher',
        title: 'Inspect sequential scan traces',
        tool: 'sql.explain',
        dependsOn: ['plan'],
        output: 'Detected 1.4M-row sequential scan on orders(tenant_id, created_at DESC).',
      },
      {
        id: 'code',
        role: 'Coder',
        title: 'Author zero-downtime migration',
        tool: 'code.patch',
        dependsOn: ['research'],
        output: 'Drafted CONCURRENTLY composite B-tree index + rollback script.',
      },
      {
        id: 'verify',
        role: 'Verifier',
        title: 'Benchmark p99 under replay',
        tool: 'bench.replay',
        dependsOn: ['code'],
        output: 'p99 latency dropped from 418ms to 6.4ms with zero lock contention.',
      },
    ],
  },
  {
    id: 'game-ai',
    label: 'Tune Game Boss AI',
    goal: 'Refactor enemy behavior tree for fairer telegraph windows and smooth 60 FPS navigation.',
    tasks: [
      {
        id: 'plan',
        role: 'Planner',
        title: 'Map combat state invariants',
        tool: 'dag.decompose',
        dependsOn: [],
        output: 'Defined telegraph duration >= 350ms and max frame budget < 1.5ms for AI ticks.',
      },
      {
        id: 'research',
        role: 'Researcher',
        title: 'Review player hit telemetry',
        tool: 'telemetry.query',
        dependsOn: ['plan'],
        output: 'Found dash attack spawned without anticipation frames in 28% of transitions.',
      },
      {
        id: 'code',
        role: 'Coder',
        title: 'Update Behavior Tree & A*',
        tool: 'code.patch',
        dependsOn: ['research'],
        output: 'Inserted Anticipation node + throttled path repathing every 6 ticks.',
      },
      {
        id: 'verify',
        role: 'Verifier',
        title: 'Run headless soak simulation',
        tool: 'sim.soak',
        dependsOn: ['code'],
        output: '10,000 ticks simulated at 0.42ms/tick avg with zero unreachable states.',
      },
    ],
  },
];

export function createAgentRun(scenarioId: string, injectFailureOnce = true): AgentRunState {
  const scenario = AGENT_SCENARIOS.find((s) => s.id === scenarioId) ?? AGENT_SCENARIOS[0];
  return {
    scenarioId: scenario.id,
    stepCount: 0,
    completed: false,
    injectFailureOnce,
    failureTriggered: false,
    tasks: scenario.tasks.map((t) => ({
      ...t,
      status: 'pending',
      attempts: 0,
    })),
    logs: [
      {
        step: 0,
        role: 'Planner',
        message: `Initialized goal: ${scenario.goal}`,
        tone: 'info',
      },
    ],
    memory: [],
  };
}

export function stepAgentRun(state: AgentRunState): AgentRunState {
  if (state.completed) return state;

  const nextStep = state.stepCount + 1;
  const tasks = state.tasks.map((t) => ({ ...t }));
  const logs = [...state.logs];
  const memory = [...state.memory];

  // Prioritize retrying a failed node first (self-correction loop)
  const failedNode = tasks.find((t) => t.status === 'failed');
  if (failedNode) {
    failedNode.status = 'done';
    failedNode.attempts += 1;
    logs.push({
      step: nextStep,
      role: failedNode.role,
      message: `Self-correction succeeded on ${failedNode.tool} (attempt ${failedNode.attempts}): ${failedNode.output}`,
      tone: 'success',
    });
    memory.push(`${failedNode.role}: recovered after transient failure`);
    const allDone = tasks.every((t) => t.status === 'done');
    return {
      ...state,
      stepCount: nextStep,
      completed: allDone,
      tasks,
      logs,
      memory,
    };
  }

  // Pick next pending task whose dependencies are all done
  const readyTask = tasks.find(
    (t) =>
      t.status === 'pending' &&
      t.dependsOn.every((depId) => tasks.find((d) => d.id === depId)?.status === 'done'),
  );

  if (!readyTask) {
    return {
      ...state,
      completed: true,
    };
  }

  // Optionally inject a realistic transient failure on the Coder step to demonstrate self-correction
  if (
    state.injectFailureOnce &&
    !state.failureTriggered &&
    readyTask.id === 'code'
  ) {
    readyTask.status = 'failed';
    readyTask.attempts += 1;
    logs.push({
      step: nextStep,
      role: readyTask.role,
      message: `Tool ${readyTask.tool} hit a type-check error — queuing automated retry with diagnostic context.`,
      tone: 'warn',
    });
    memory.push(`Error captured at ${readyTask.tool} -> scheduled self-repair`);
    return {
      ...state,
      stepCount: nextStep,
      failureTriggered: true,
      tasks,
      logs,
      memory,
    };
  }

  readyTask.status = 'done';
  readyTask.attempts += 1;
  logs.push({
    step: nextStep,
    role: readyTask.role,
    message: `${readyTask.tool} completed: ${readyTask.output}`,
    tone: 'success',
  });
  memory.push(`${readyTask.role}: ${readyTask.title}`);

  const completed = tasks.every((t) => t.status === 'done');
  return {
    ...state,
    stepCount: nextStep,
    completed,
    tasks,
    logs,
    memory,
  };
}
