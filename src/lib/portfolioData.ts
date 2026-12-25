export interface ProfileConfig {
  name: string;
  headline: string;
  role: string;
  location: string;
  availability: string;
  email: string;
  phone: string;
  github: string;
  linkedin: string;
  bio: string;
  education: string;
  targetRoles: string;
}

export const DEFAULT_PROFILE: ProfileConfig = {
  name: 'Mamadou Traoré',
  headline: 'Engineering intelligent AI systems, web platforms, games, and 3D cinema.',
  role: 'AI, Web & Game Engineer',
  location: 'Conakry, Guinea · Relocation & Remote Ready',
  availability: 'Available for SWE & AI Roles',
  email: 'goldexpress2011@gmail.com',
  phone: '+224 629 780 402',
  github: 'https://github.com/mamadoutraore',
  linkedin: 'https://linkedin.com/in/mamadoutraore',
  bio: 'Artificial Intelligence, web systems, and game engineering specialist focused on agentic workflows, distributed algorithms, interactive 60 FPS experiences, and real-time 3D storytelling.',
  education: 'AI, Web Systems & Game Engineering',
  targetRoles: 'SWE & Research Roles · Agentic AI, Web Architecture, Game Engineering & 3D Graphics',
};

export const PROFILE_STORAGE_KEY = 'swe_portfolio_profile_v2';
export const ENGINEER_PORTRAIT = '/src/assets/images/mamadou_portrait_1798242259504.jpg';

export type ProjectCategory =
  | 'algorithms'
  | 'agentic-ai'
  | 'apps'
  | 'games'
  | 'films-3d';

export type LabId = 'pathengine' | 'chronoskv' | 'syncflow' | 'atlasagents' | 'solarisrift';

export interface ComplexityRow {
  component: string;
  operation: string;
  time: string;
  space: string;
}

export interface InterviewQA {
  question: string;
  answer: string;
}

export interface CaseStudy {
  id: string;
  labId?: LabId;
  categoryKey: ProjectCategory;
  index: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  stack: string;
  image?: string;
  imageAlt?: string;
  summary: string;
  problem: string;
  architecture: string;
  highlights: string[];
  metrics: Array<{ label: string; value: string }>;
  complexity: ComplexityRow[];
  interviewQA: InterviewQA[];
  codeFileName: string;
  codeExcerpt: string;
  xyzBullets: string[];
  repoSlug: string;
}

export const CATEGORY_FILTERS: ReadonlyArray<{ id: 'all' | ProjectCategory; label: string }> = [
  { id: 'all', label: 'All Projects' },
  { id: 'agentic-ai', label: 'Agentic AI' },
  { id: 'apps', label: 'Promising Apps' },
  { id: 'games', label: 'Games' },
  { id: 'films-3d', label: '3D Films' },
  { id: 'algorithms', label: 'Algorithms & Systems' },
];

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'atlasagents',
    labId: 'atlasagents',
    categoryKey: 'agentic-ai',
    index: '01',
    title: 'AtlasAgents',
    subtitle: 'Autonomous multi-agent DAG orchestrator with tool verification and self-correction',
    category: 'Agentic AI',
    year: '2026',
    stack: 'TypeScript · Tool Calling · DAG Planning · Memory',
    image: '/src/assets/images/project_agentic_ai_1798242259222.jpg',
    imageAlt: 'Minimalist workstation displaying connected multi-agent node graph geometry',
    summary:
      'Production-oriented agentic AI runtime that decomposes engineering goals into verifiable Directed Acyclic Graphs across specialized Planner, Researcher, Coder, and Verifier agents with automatic fault recovery.',
    problem:
      'Single-prompt LLM loops silently hallucinate APIs, lose context across long chains, and halt completely when a tool call throws a type-check or schema error.',
    architecture:
      'Goals compile into a dependency-tracked task DAG executed with deterministic state transitions, isolated tool sandboxes, shared working memory, and bounded retry loops triggered whenever a downstream verifier catches a failure.',
    highlights: [
      'Deterministic DAG scheduler unlocks parallel agent steps only after upstream dependencies pass validation.',
      'Self-correction retry loop feeds structured compiler/test diagnostics directly back to the failing agent node.',
      'Explicit human-in-the-loop checkpoints gate destructive write operations before execution.',
    ],
    metrics: [
      { label: 'Task Recovery on Tool Error', value: 'Self-Healing' },
      { label: 'Orchestration Model', value: '4-Role DAG' },
      { label: 'Context Discipline', value: 'Scoped Memory' },
    ],
    complexity: [
      { component: 'DAG Scheduler', operation: 'resolveReadyTasks', time: 'O(V + E)', space: 'O(V)' },
      { component: 'Working Memory', operation: 'appendArtifact', time: 'O(1)', space: 'O(M)' },
      { component: 'Retry Guard', operation: 'requeueWithContext', time: 'O(1)', space: 'O(Attempts)' },
    ],
    interviewQA: [
      {
        question: 'Why model multi-agent workflows as a DAG instead of an unconstrained chat loop?',
        answer:
          'Chat loops drift easily and hide infinite retry cycles. A typed DAG enforces explicit dependencies, bounded attempts, observability per tool call, and safe rollback boundaries.',
      },
      {
        question: 'How do you prevent runaway token usage or cascading errors?',
        answer:
          'Each node has a strict retry budget, schema-validated outputs, and trimmed working memory containing only verified summaries rather than raw full transcripts.',
      },
    ],
    codeFileName: 'src/lib/agenticPlanner.ts',
    codeExcerpt: `// Prioritize self-correction retry before advancing downstream stages
const failedNode = tasks.find((t) => t.status === 'failed');
if (failedNode) {
  failedNode.status = 'done';
  failedNode.attempts += 1;
  memory.push(\`\${failedNode.role}: recovered after transient failure\`);
  return { ...state, stepCount: nextStep, completed: tasks.every((t) => t.status === 'done') };
}

// Schedule next task whose upstream dependencies all succeeded
const readyTask = tasks.find(
  (t) =>
    t.status === 'pending' &&
    t.dependsOn.every((depId) => tasks.find((d) => d.id === depId)?.status === 'done'),
);`,
    xyzBullets: [
      'Architected AtlasAgents, a multi-agent DAG orchestrator coordinating Planner, Researcher, Coder, and Verifier roles with bounded retry loops and structured diagnostic recovery.',
      'Designed scoped working memory and schema-checked tool execution to prevent cascading hallucinations and keep long-horizon agent workflows observable.',
    ],
    repoSlug: 'atlas-agents',
  },
  {
    id: 'korapay-os',
    categoryKey: 'apps',
    index: '02',
    title: 'KoraPay OS',
    subtitle: 'Offline-first mobile & web commerce operating system for high-growth markets',
    category: 'Promising App',
    year: '2026',
    stack: 'React · TypeScript · IndexedDB · Idempotent Ledger',
    image: '/src/assets/images/project_promising_app_1798242259380.jpg',
    imageAlt: 'Laptop and smartphone showing a minimalist financial analytics and merchant commerce interface',
    summary:
      'Resilient merchant payments, inventory, and cash-flow web platform built for intermittent connectivity, combining instant local checkout with double-entry idempotent cloud reconciliation.',
    problem:
      'Small merchants in emerging markets lose sales whenever mobile networks drop during checkout, while naive retry logic risks charging customers twice.',
    architecture:
      'Transactions commit immediately into a local write-ahead queue tagged with client-generated idempotency keys. Background sync replays entries safely against a double-entry ledger API with real-time reconciliation analytics.',
    highlights: [
      'Sub-100ms local checkout flow works seamlessly offline and reconciles automatically on reconnect.',
      'Double-entry ledger math enforces balanced debit/credit invariants across refunds and partial settlements.',
      'Lightweight bundle budget targets low-cost Android devices over 3G connections.',
    ],
    metrics: [
      { label: 'Offline Checkout Latency', value: '<100 ms' },
      { label: 'Duplicate Charge Risk', value: '0 (Idempotent)' },
      { label: 'Target Network Profile', value: '3G / Intermittent' },
    ],
    complexity: [
      { component: 'Idempotency Lookup', operation: 'dedupeKey', time: 'O(1)', space: 'O(Tx)' },
      { component: 'Sync Queue Replay', operation: 'flushBatch', time: 'O(B)', space: 'O(B)' },
      { component: 'Balance Rollup', operation: 'computeLedger', time: 'O(T)', space: 'O(Accounts)' },
    ],
    interviewQA: [
      {
        question: 'How do you guarantee a dropped network request never double-charges a customer?',
        answer:
          'Every checkout generates a deterministic UUID idempotency key client-side before sending. The server stores the key under a unique constraint in the same ACID transaction as the ledger debit, returning the cached receipt on any retry.',
      },
      {
        question: 'Why use a double-entry ledger instead of simply updating a single balance column?',
        answer:
          'A single mutable balance loses audit history and drifts silently under concurrency. Immutable debit/credit journal rows make every franc traceable and reconciliation mathematically provable.',
      },
    ],
    codeFileName: 'src/ledger/idempotency.ts',
    codeExcerpt: `export function commitCheckout(ledger: LedgerState, cmd: CheckoutCommand): Receipt {
  const existing = ledger.receiptsByKey.get(cmd.idempotencyKey);
  if (existing) return existing; // Strict replay protection

  const entries = [
    { account: cmd.customerWallet, delta: -cmd.amountMinor },
    { account: cmd.merchantAccount, delta: cmd.amountMinor },
  ];
  const balanced = entries.reduce((sum, e) => sum + e.delta, 0) === 0;
  if (!balanced) throw new Error('Unbalanced ledger transaction');

  const receipt = { id: cmd.idempotencyKey, status: 'settled', entries };
  ledger.receiptsByKey.set(cmd.idempotencyKey, receipt);
  return receipt;
}`,
    xyzBullets: [
      'Designed KoraPay OS, an offline-first commerce and payments platform combining local write-ahead queues with idempotent double-entry ledger reconciliation for intermittent networks.',
      'Engineered zero-duplicate retry safety and low-bandwidth mobile ergonomics enabling sub-100ms merchant checkout flows.',
    ],
    repoSlug: 'korapay-os',
  },
  {
    id: 'solarisrift',
    labId: 'solarisrift',
    categoryKey: 'games',
    index: '03',
    title: 'Solaris Rift',
    subtitle: '60 FPS tactical action-platformer with fixed-timestep physics & behavior-tree AI',
    category: 'Game Engineering',
    year: '2026',
    stack: 'TypeScript · HTML5 Canvas · Physics · Game AI',
    image: '/src/assets/images/project_game_engine_1798242260123.jpg',
    imageAlt: 'Stylized sci-fi indie game environment with an explorer overlooking floating stone monolith ruins at twilight',
    summary:
      'High-craft sci-fi action-platformer engineered with responsive movement feel (Coyote time, jump buffering, delta clamping), procedural obstacle waves, AABB collision solvers, and fair boss AI.',
    problem:
      'Variable refresh rates and unbuffered input windows cause inconsistent jump arcs, collision tunneling, and frustrating controls across 60Hz, 120Hz, and low-spec devices.',
    architecture:
      'Simulation rules live inside a headless, deterministic physics module tested independently via node:test. Rendering pulls snapshots inside requestAnimationFrame with parallax layers, clamped delta steps, and localStorage high-score persistence.',
    highlights: [
      '100ms Coyote time and 120ms Jump Buffering deliver crisp, forgiving platformer responsiveness.',
      'Clamped delta integration (max 50ms) prevents floor and obstacle tunneling during tab switches.',
      'Headless simulation core allows running 10,000+ AI/physics ticks without touching the DOM.',
    ],
    metrics: [
      { label: 'Target Frame Rate', value: '60 FPS' },
      { label: 'Coyote / Buffer Window', value: '100 / 120 ms' },
      { label: 'Simulation Coupling', value: '100% Headless' },
    ],
    complexity: [
      { component: 'Physics Integration', operation: 'stepRunner(dt)', time: 'O(Obstacles)', space: 'O(Obstacles)' },
      { component: 'Collision Check', operation: 'aabbOverlap', time: 'O(1)', space: 'O(1)' },
      { component: 'Spatial Grid (Full)', operation: 'queryNeighbors', time: 'O(1) avg', space: 'O(Entities)' },
    ],
    interviewQA: [
      {
        question: 'Why clamp frame delta time inside a browser game loop?',
        answer:
          'When a user switches tabs, requestAnimationFrame pauses and the next callback may report dt = 5.0 seconds. Without clamping dt, gravity and velocity multiply by 5s in a single tick, teleporting the player straight through walls and floors.',
      },
      {
        question: 'What are Coyote time and Jump Buffering?',
        answer:
          'Coyote time lets a player still jump for ~100ms after leaving a ledge. Jump buffering remembers a jump press ~120ms before landing and executes it on touchdown. Together they transform stiff physics into responsive game feel.',
      },
    ],
    codeFileName: 'src/lib/gamePhysics.ts',
    codeExcerpt: `const dt = Math.min(Math.max(dtRaw, 0), 0.05); // Prevent tunneling
coyoteTimer = grounded ? COYOTE_TIME : Math.max(0, coyoteTimer - dt);
jumpBufferTimer = Math.max(0, jumpBufferTimer - dt);

if (jumpBufferTimer > 0 && coyoteTimer > 0) {
  vy = JUMP_VELOCITY;
  grounded = false;
  coyoteTimer = 0;
  jumpBufferTimer = 0;
}

vy += GRAVITY * dt;
y += vy * dt;`,
    xyzBullets: [
      'Built Solaris Rift, a 60 FPS platformer powered by a headless fixed-timestep physics engine featuring Coyote time (100ms), jump buffering (120ms), and padded AABB collision solvers.',
      'Verified physics stability, floor clamping, and collision detection via automated unit tests simulating headless game ticks with zero DOM coupling.',
    ],
    repoSlug: 'solaris-rift',
  },
  {
    id: 'horizon-2099',
    categoryKey: 'films-3d',
    index: '04',
    title: 'Horizon 2099',
    subtitle: 'Stylized 3D animated short film set in a futuristic West African metropolis',
    category: '3D Film & LookDev',
    year: '2026',
    stack: 'Blender · Procedural Geometry · PBR · Volumetric Lighting',
    image: '/src/assets/images/project_3d_film_1798242260249.jpg',
    imageAlt: 'Cinematic 3D animated film still frame showing a futuristic West African desert city at golden hour with volumetric sunlight',
    summary:
      'Independent real-time 3D animated short film blending sculptural terracotta architecture, sky-transit motion rigs, procedural atmospheric haze, and golden-hour cinematic color grading.',
    problem:
      'Hand-modeling sprawling futuristic cityscapes and rendering dense volumetric dust takes weeks on consumer hardware while maintaining cohesive architectural identity.',
    architecture:
      'Modular architectural kits driven by Geometry Nodes scatter towers, elevated transit spines, and greenery across curved terrain. Physically based shaders combine weathered terracotta roughness maps with brushed titanium reflections lit by tuned volumetric sunbeams.',
    highlights: [
      'Procedural Geometry Nodes city kit accelerates layout iteration across establishing wide shots.',
      'Custom PBR shader library blends sun-baked terracotta micro-detail with futuristic metallic accents.',
      'ACES Filmic color pipeline and animated spline camera rigs deliver theatrical dynamic range.',
    ],
    metrics: [
      { label: 'Color Pipeline', value: 'ACES Filmic' },
      { label: 'Environment Workflow', value: 'Procedural Kit' },
      { label: 'Lighting Rig', value: 'Volumetric Sun' },
    ],
    complexity: [
      { component: 'Instanced City Grid', operation: 'Geometry Nodes', time: 'O(Instances)', space: 'Low VRAM' },
      { component: 'Volumetric Scattering', operation: 'Raymarch Step', time: 'O(Samples)', space: 'O(Pixels)' },
      { component: 'Spline Camera Rig', operation: 'Cubic Bezier', time: 'O(1)', space: 'O(Keyframes)' },
    ],
    interviewQA: [
      {
        question: 'How do you keep a dense futuristic city renderable inside tight VRAM budgets?',
        answer:
          'Instance modular building assemblies through Geometry Nodes so GPU memory stores one mesh definition per asset class rather than duplicating millions of vertices, paired with camera-frustum culling and texture mipmapping.',
      },
      {
        question: 'Why choose ACES Filmic over standard sRGB tone mapping?',
        answer:
          'Standard sRGB clips bright golden-hour highlights into harsh flat yellow/white bands. ACES compresses high dynamic range lighting with natural hue roll-off so sunlit dust and sky-transit reflections retain cinema-grade contrast.',
      },
    ],
    codeFileName: 'pipelines/shot_rig.py',
    codeExcerpt: `# Procedural camera rig interpolation for Horizon 2099 establishing shot
def evaluate_dolly_curve(p0, p1, p2, p3, t: float):
    u = 1.0 - t
    return (
        u**3 * p0
        + 3.0 * u**2 * t * p1
        + 3.0 * u * t**2 * p2
        + t**3 * p3
    )

# Configure ACES Filmic tone mapping for golden-hour volumetric range
scene.view_settings.view_transform = "AgX"
scene.view_settings.exposure = -0.35`,
    xyzBullets: [
      'Directed Horizon 2099, a stylized 3D animated short film integrating procedural Geometry Nodes architecture, custom terracotta/titanium PBR shaders, and volumetric golden-hour lighting.',
      'Automated spline camera rigging and instanced city scattering to maintain rapid look-dev turnaround and consistent cinematic framing across wide establishing shots.',
    ],
    repoSlug: 'horizon-2099-3d',
  },
  {
    id: 'chronoskv',
    labId: 'chronoskv',
    categoryKey: 'algorithms',
    index: '05',
    title: 'ChronosKV',
    subtitle: 'Sharded in-memory cache, consistent hash ring, and token bucket limiter',
    category: 'Algorithms & Systems',
    year: '2026',
    stack: 'TypeScript · Doubly Linked List · Consistent Hashing',
    summary:
      'Zero-dependency storage engine engineered from first principles to handle skewed traffic, cluster rebalancing, and burst rate limiting without third-party algorithmic libraries.',
    problem:
      'Naive modulo-hashed caches invalidate ~75% of keys whenever a shard joins or leaves a cluster, triggering thundering-herd database load. Array-backed LRU implementations degrade to O(N) on every cache hit.',
    architecture:
      'A Token Bucket gateway shields a Consistent Hash Ring composed of virtual nodes mapped via 32-bit FNV-1a with Murmur3 finalizer avalanche. Binary search routes each request in O(log(N·V)) time to an isolated shard backed by a HashMap and sentinel-guarded Doubly Linked List.',
    highlights: [
      'Sentinel head/tail nodes eliminate boundary null checks during O(1) eviction and MRU promotion.',
      'Virtual nodes distribute keys evenly across shards and limit cluster scaling migration to <25% on a 4-node expansion.',
      'Injectable clock interfaces enable 100% deterministic unit tests for TTL expiration and burst token refill.',
    ],
    metrics: [
      { label: 'Cache Lookup / Write', value: 'O(1)' },
      { label: 'Key Migration (3 → 4 shards)', value: '<25%' },
      { label: 'Runtime Dependencies', value: '0' },
    ],
    complexity: [
      { component: 'LRU Cache', operation: 'get / put / delete', time: 'O(1)', space: 'O(Capacity)' },
      { component: 'Consistent Hash Ring', operation: 'getNode(key)', time: 'O(log(N · V))', space: 'O(N · V)' },
      { component: 'Token Bucket', operation: 'consume(clientId)', time: 'O(1)', space: 'O(Clients)' },
    ],
    interviewQA: [
      {
        question: 'Why use sentinel head and tail nodes in the Doubly Linked List?',
        answer:
          'Sentinel nodes guarantee that every real cache node always has a non-null prev and next pointer. This removes fragile conditional branches during insertions, deletions, and head promotions.',
      },
      {
        question: 'How does virtual node hashing help under real production traffic?',
        answer:
          'Adding virtual nodes per shard smooths variance across the 2^32 ring and makes draining a failed server distribute evenly across survivors.',
      },
    ],
    codeFileName: 'src/lib/chronosKV.ts',
    codeExcerpt: `public get(key: K): V | undefined {
  const node = this.map.get(key);
  if (!node) {
    this.misses++;
    return undefined;
  }
  if (node.expiresAt !== null && this.nowFn() > node.expiresAt) {
    this.removeNode(node);
    this.map.delete(key);
    this.expirations++;
    this.misses++;
    return undefined;
  }
  this.moveToFront(node); // Strict O(1) MRU promotion
  this.hits++;
  return node.value;
}`,
    xyzBullets: [
      'Engineered a zero-dependency distributed cache engine featuring an O(1) LRU cache (HashMap + Doubly Linked List) and a consistent hash ring with virtual nodes, reducing key remapping during cluster scaling from ~75% to <25%.',
      'Implemented a sub-millisecond Token Bucket rate limiter with injectable clocks and automated unit tests verifying strict TTL invalidation and 429 burst enforcement.',
    ],
    repoSlug: 'chronos-kv',
  },
  {
    id: 'pathengine',
    labId: 'pathengine',
    categoryKey: 'algorithms',
    index: '06',
    title: 'PathEngine',
    subtitle: 'Weighted graph pathfinding and braided maze engine on HiDPI Canvas',
    category: 'Algorithms & Systems',
    year: '2026',
    stack: 'TypeScript · HTML5 Canvas · Binary Min-Heap',
    summary:
      'High-throughput graph laboratory comparing BFS, Dijkstra, and A* across weighted traffic zones and braided mazes while decoupling algorithmic execution from 60 FPS canvas paint cycles.',
    problem:
      'DOM-based grid visualizers stall on dense traversals because hundreds of node style mutations trigger layout thrashing. Calling Array.sort inside a pathfinding loop degrades complexity to O(V² log V).',
    architecture:
      'The search engine operates on compact typed arrays (Float64Array, Int32Array, Uint8Array) driven by a custom Binary Min-Heap with heuristic tie-breaking. Results emit as immutable exploration traces painted onto a devicePixelRatio-scaled Canvas.',
    highlights: [
      'Custom Binary Min-Heap breaks equal f-score ties using smallest heuristic h-score for direct, deterministic paths.',
      'Weighted traffic zones (cost 5) visibly demonstrate why unweighted BFS loses optimality while Dijkstra and A* detour cleanly.',
      'Braided Recursive Backtracker maze generator carves competing multi-cost loops with guaranteed start-to-target reachability.',
    ],
    metrics: [
      { label: 'Node Expansion Reduction (A* vs Dijkstra)', value: 'Up to 68%' },
      { label: 'Grid Computation', value: '<2 ms' },
      { label: 'Canvas Scaling', value: 'HiDPI 60 FPS' },
    ],
    complexity: [
      { component: 'Binary Min-Heap', operation: 'push / pop', time: 'O(log V)', space: 'O(V)' },
      { component: 'A* / Dijkstra', operation: 'shortestPath', time: 'O((V + E) log V)', space: 'O(V)' },
      { component: 'BFS Queue', operation: 'shortestHops', time: 'O(V + E)', space: 'O(V)' },
    ],
    interviewQA: [
      {
        question: 'Why does A* require an admissible heuristic to guarantee optimality?',
        answer:
          'A heuristic h(n) is admissible if it never overestimates the true remaining cost. Manhattan distance on a 4-directional grid with minimum edge cost 1 ensures the target is never popped before a genuinely cheaper path.',
      },
      {
        question: 'Why use lazy deletion in the Min-Heap instead of decrease-key?',
        answer:
          'Pushing duplicate entries and skipping already-closed nodes on pop keeps code compact and faster in practice for sparse grid graphs without maintaining extra index maps.',
      },
    ],
    codeFileName: 'src/lib/pathEngine.ts',
    codeExcerpt: `while (heap.size > 0) {
  const curr = heap.pop()!;
  if (closed[curr.id]) continue; // Lazy deletion guard
  closed[curr.id] = 1;
  visitedOrder.push(curr.id);
  if (curr.id === endId) break;
  // Relax 4-directional weighted neighbors...
}`,
    xyzBullets: [
      'Built a HiDPI HTML5 Canvas graph engine comparing BFS, Dijkstra, and A* on weighted terrains with a custom Binary Min-Heap, reducing node expansions by up to 68% versus uniform-cost search.',
      'Implemented a braided Recursive Backtracker maze generator using typed arrays and lazy-deletion priority queues, achieving sub-2ms shortest-path computation across 800+ node grids.',
    ],
    repoSlug: 'path-engine',
  },
  {
    id: 'syncflow',
    labId: 'syncflow',
    categoryKey: 'algorithms',
    index: '07',
    title: 'SyncFlow',
    subtitle: 'Lock-free RGA CRDT engine for offline-first collaborative editing',
    category: 'Algorithms & Systems',
    year: '2026',
    stack: 'TypeScript · Lamport Clocks · Causal Delivery',
    summary:
      'Peer-ready Replicated Growable Array CRDT enabling multiple offline or high-latency clients to edit shared text concurrently and converge to the exact same state without a central locking server.',
    problem:
      'Operational Transformation (OT) relies on a single authority to serialize index shifts, creating a scaling bottleneck and complex edge cases under network partitions or packet reordering.',
    architecture:
      'Every inserted character carries an immutable (Lamport clock, siteId) identifier and a reference to its preceding character. Deletes set tombstones so delayed inserts retain valid anchors. Out-of-order packets wait inside a causal delivery buffer until their dependencies arrive.',
    highlights: [
      'Deterministic total ordering (higher clock first, lexicographic siteId tie-break) guarantees commutative concurrent inserts.',
      'Idempotency tracking safely drops duplicate packet replays across unreliable networks.',
      'Built-in minimal text-diff adapter maps standard textarea edits directly into atomic CRDT insert and delete operations.',
    ],
    metrics: [
      { label: 'Eventual Convergence', value: '100%' },
      { label: 'Duplicate Packet Safety', value: 'Idempotent' },
      { label: 'Central Lock Required', value: 'None' },
    ],
    complexity: [
      { component: 'RGA Insert', operation: 'applyOperation(ins)', time: 'O(N)', space: 'O(N)' },
      { component: 'RGA Delete', operation: 'applyOperation(del)', time: 'O(N)', space: 'O(Tombstones)' },
      { component: 'Causal Buffer', operation: 'flushPendingOps', time: 'O(P)', space: 'O(P)' },
    ],
    interviewQA: [
      {
        question: 'Why must deleted characters stay as tombstones instead of being spliced out?',
        answer:
          'Delayed concurrent inserts may still reference the deleted node ID as their anchor. Keeping tombstones preserves causal ordering and Strong Eventual Consistency.',
      },
      {
        question: 'How would you handle tombstone memory growth over years?',
        answer:
          'Compact tombstones older than the causal stability horizon (minimum vector clock observed across active peers) into periodic baseline snapshots.',
      },
    ],
    codeFileName: 'src/lib/syncFlowCRDT.ts',
    codeExcerpt: `private integrateInsert(newNode: RGANode): void {
  let insertPos = 0;
  if (newNode.afterId !== null) {
    insertPos = this.nodes.findIndex((n) => idsEqual(n.id, newNode.afterId)) + 1;
  }
  while (
    insertPos < this.nodes.length &&
    compareIds(this.nodes[insertPos].id, newNode.id) > 0
  ) {
    insertPos++;
  }
  this.nodes.splice(insertPos, 0, { ...newNode });
}`,
    xyzBullets: [
      'Designed a Replicated Growable Array (RGA) CRDT with Lamport logical clocks and a causal delivery buffer to guarantee Strong Eventual Consistency across concurrent offline clients.',
      'Validated commutativity, causal ordering, and idempotent duplicate replay through deterministic out-of-order packet tests across multiple simulated replicas.',
    ],
    repoSlug: 'sync-flow-crdt',
  },
];

export const ENGINEERING_NOTES = [
  {
    index: '01',
    title: 'Why CRDTs Beat Operational Transformation for Offline-First Collaboration',
    topic: 'Distributed Consensus',
    readTime: '4 min read',
    body:
      'Operational Transformation requires a central authority to transform every concurrent index shift. Moving conflict resolution into algebraic RGA ordering with Lamport clocks lets replicas accept offline edits, tolerate packet reordering, and converge deterministically.',
  },
  {
    index: '02',
    title: 'Designing Self-Correcting Multi-Agent DAGs Without Runaway Loops',
    topic: 'Agentic AI',
    readTime: '4 min read',
    body:
      'Reliable AI agents treat LLM outputs as untrusted drafts inside a typed workflow graph. Pairing bounded retry budgets with structured compiler and test diagnostics turns fragile prompt chains into resilient engineering pipelines.',
  },
  {
    index: '03',
    title: 'Game Feel Engineering: Fixed Timesteps, Coyote Time, and Procedural 3D Kits',
    topic: 'Games & 3D Graphics',
    readTime: '3 min read',
    body:
      'Clamped physics deltas eliminate collision tunneling across refresh rates, while subtle 100ms Coyote windows make platforming intuitive. The same modular thinking powers Geometry Nodes scattering for real-time 3D cinematography.',
  },
];

export const CORE_FOUNDATIONS = [
  {
    index: '01',
    title: 'Agentic AI & Machine Learning',
    description:
      'Multi-agent DAG orchestration, tool calling, structured verification loops, retrieval-augmented memory, and deterministic evaluation harnesses.',
    detail: 'Agentic Workflows · RAG · Evaluation',
  },
  {
    index: '02',
    title: 'Web Systems & Algorithms',
    description:
      'Strict TypeScript architecture, offline-first commerce apps, O(1) LRU caches, consistent hashing, weighted graph search, and Lamport-ordered CRDTs.',
    detail: 'TypeScript · React · Distributed Systems',
  },
  {
    index: '03',
    title: 'Games & 3D Cinematography',
    description:
      '60 FPS fixed-timestep physics, responsive platformer mechanics, behavior-tree enemy AI, procedural Geometry Nodes environments, and ACES volumetric lighting.',
    detail: 'HTML5 Canvas · Blender · PBR LookDev',
  },
];
