export interface ProfileConfig {
  name: string;
  headline: string;
  role: string;
  location: string;
  availability: string;
  email: string;
  github: string;
  linkedin: string;
  bio: string;
  education: string;
  targetRoles: string;
}

export const DEFAULT_PROFILE: ProfileConfig = {
  name: 'Maya Laurent',
  headline: 'Building resilient web systems grounded in sound algorithms.',
  role: 'Software Engineer',
  location: 'Paris / Seattle-ready',
  availability: 'Open for Software Engineer roles',
  email: 'maya.laurent.dev@example.com',
  github: 'https://github.com/mayalaurent',
  linkedin: 'https://linkedin.com/in/mayalaurent',
  bio: 'Software engineer focused on TypeScript architectures, distributed state synchronization, and algorithmic performance. I bridge low-level data structures with responsive, accessible user experiences.',
  education: 'M.Sc. Computer Science — Distributed Systems & Algorithms',
  targetRoles: 'SWE Intern & Full-Time · Web Platform, Cloud Infrastructure, Developer Tools',
};

export const PROFILE_STORAGE_KEY = 'swe_portfolio_profile_v1';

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
  id: 'pathengine' | 'chronoskv' | 'syncflow';
  index: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  stack: string;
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

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: 'chronoskv',
    index: '01',
    title: 'ChronosKV',
    subtitle: 'Sharded in-memory cache, consistent hash ring, and token bucket limiter',
    category: 'Distributed Systems',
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
          'Sentinel nodes guarantee that every real cache node always has a non-null prev and next pointer. This removes fragile conditional branches during insertions, deletions, and head promotions, reducing bug surface and keeping the hot path branch-predictable.',
      },
      {
        question: 'How does virtual node hashing help under real production traffic?',
        answer:
          'With only one point per physical server on the ring, random hashing can leave one shard holding 60% of the keyspace. Adding virtual nodes per shard smooths variance across the 2^32 ring and makes draining a failed server distribute evenly across survivors.',
      },
      {
        question: 'What happens if a hot key still overwhelms one shard?',
        answer:
          'Consistent hashing solves keyspace balance, not skewed access frequency. In production, you pair it with a tiny L1 local cache, request coalescing (singleflight), or read-replica key salting for hot keys.',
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
}

public lookup(key: string): LookupResult {
  const hash = fnv1aHash32(key);
  let left = 0, right = this.ring.length - 1, matchIdx = 0;
  while (left <= right) {
    const mid = (left + right) >>> 1;
    if (this.ring[mid].hash >= hash) {
      matchIdx = mid;
      right = mid - 1;
    } else {
      left = mid + 1;
    }
  }
  return { nodeId: this.ring[matchIdx].nodeId, hash };
}`,
    xyzBullets: [
      'Engineered a zero-dependency distributed cache engine featuring an O(1) LRU cache (HashMap + Doubly Linked List) and a consistent hash ring with virtual nodes, reducing key remapping during cluster scaling from ~75% to <25%.',
      'Implemented a sub-millisecond Token Bucket rate limiter with injectable clocks and automated unit tests verifying strict TTL invalidation and 429 burst enforcement.',
    ],
    repoSlug: 'chronos-kv',
  },
  {
    id: 'pathengine',
    index: '02',
    title: 'PathEngine',
    subtitle: 'Weighted graph pathfinding and braided maze engine on HiDPI Canvas',
    category: 'Algorithms & Graphics',
    year: '2026',
    stack: 'TypeScript · HTML5 Canvas · Binary Min-Heap',
    summary:
      'High-throughput graph laboratory comparing BFS, Dijkstra, and A* across weighted traffic zones and braided mazes while decoupling algorithmic execution from 60 FPS canvas paint cycles.',
    problem:
      'DOM-based grid visualizers stall on dense traversals because hundreds of node style mutations trigger layout thrashing. Likewise, calling Array.sort inside a pathfinding loop degrades time complexity to O(V² log V).',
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
          'A heuristic h(n) is admissible if it never overestimates the true remaining cost. Manhattan distance on a 4-directional grid with minimum edge cost 1 is admissible, ensuring the target is never popped from the Min-Heap before any genuinely cheaper route.',
      },
      {
        question: 'Why use lazy deletion in the Min-Heap instead of decrease-key?',
        answer:
          'Supporting decrease-key requires tracking every node index in an auxiliary hash map and updating it on every heap swap. Pushing duplicate entries and skipping already-closed nodes on pop keeps code compact and faster in practice for sparse grid graphs.',
      },
      {
        question: 'When does BFS fail even though it finds the fewest steps?',
        answer:
          'BFS treats every edge as having equal weight. On graphs with variable traversal costs such as traffic delays or latency hops, fewer edges can produce a substantially higher total cost than a longer low-weight detour.',
      },
    ],
    codeFileName: 'src/lib/pathEngine.ts',
    codeExcerpt: `while (heap.size > 0) {
  const curr = heap.pop()!;
  if (closed[curr.id]) continue; // Lazy deletion guard
  closed[curr.id] = 1;
  visitedOrder.push(curr.id);
  if (curr.id === endId) break;

  const r = Math.floor(curr.id / cols);
  const c = curr.id % cols;
  for (const [dr, dc] of DIRS) {
    const nr = r + dr, nc = c + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
    const w = grid[nr][nc];
    if (w === CELL_WALL) continue;
    const nid = toId(nr, nc);
    if (closed[nid]) continue;

    const tentativeG = dist[curr.id] + w;
    if (tentativeG < dist[nid]) {
      dist[nid] = tentativeG;
      parent[nid] = curr.id;
      const h = heuristic(nr, nc);
      heap.push({ id: nid, f: tentativeG + h, h });
    }
  }
}`,
    xyzBullets: [
      'Built a HiDPI HTML5 Canvas graph engine comparing BFS, Dijkstra, and A* on weighted terrains with a custom Binary Min-Heap, reducing node expansions by up to 68% versus uniform-cost search.',
      'Implemented a braided Recursive Backtracker maze generator using typed arrays and lazy-deletion priority queues, achieving sub-2ms shortest-path computation across 800+ node grids.',
    ],
    repoSlug: 'path-engine',
  },
  {
    id: 'syncflow',
    index: '03',
    title: 'SyncFlow',
    subtitle: 'Lock-free RGA CRDT engine for offline-first collaborative editing',
    category: 'Concurrency & CRDTs',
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
          'If Alice deletes character X while Bob offline inserts character Y immediately after X, Bob’s operation still references X.id as its anchor. Removing X completely would orphan Y and break Strong Eventual Consistency.',
      },
      {
        question: 'How would you handle tombstone memory growth on a decade-old document?',
        answer:
          'Maintain periodic snapshot checkpoints with causal stability horizons (vector clock minimums across active peers). Any tombstone older than the minimum observed clock can be garbage collected safely, or compacted into server-signed baseline snapshots.',
      },
      {
        question: 'How does RGA compare to OT in products like VS Code Live Share or Figma?',
        answer:
          'OT requires strict central coordination and transformation functions for every operation pair, whereas CRDTs embed conflict resolution algebraically inside the data structure itself. This dramatically simplifies offline editing and peer-to-peer sync at the cost of higher metadata overhead.',
      },
    ],
    codeFileName: 'src/lib/syncFlowCRDT.ts',
    codeExcerpt: `private integrateInsert(newNode: RGANode): void {
  let insertPos = 0;

  if (newNode.afterId !== null) {
    const parentIdx = this.nodes.findIndex(
      (n) => idsEqual(n.id, newNode.afterId)
    );
    insertPos = parentIdx + 1;
  }

  // Deterministic tie-breaking: skip siblings with strictly higher NodeId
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
      'Operational Transformation requires a central authority to transform every concurrent index shift. Moving conflict resolution into algebraic RGA ordering with Lamport clocks lets replicas accept offline edits, tolerate packet reordering, and converge deterministically—trading tombstone metadata for availability during partitions.',
  },
  {
    index: '02',
    title: 'Eliminating Silent O(N²) Traps in Priority Queues and Cache Eviction',
    topic: 'Algorithmic Complexity',
    readTime: '3 min read',
    body:
      'Calling Array.prototype.sort inside a pathfinding loop quietly turns an O((V + E) log V) traversal into O(V² log V). Likewise, array-backed cache eviction shifts O(N) pointers on every hit. Pairing a HashMap with a sentinel-guarded Doubly Linked List keeps latency constant under peak throughput.',
  },
  {
    index: '03',
    title: 'Deterministic Testing Through Injectable Clocks and Pure State Cores',
    topic: 'Software Reliability',
    readTime: '3 min read',
    body:
      'Time-dependent tests built on setTimeout are flaky in CI. Injecting a clock function into TTL caches and Token Bucket rate limiters lets test suites step precisely across boundary milliseconds (1499ms vs 1501ms) in microseconds with zero sleeps or false failures.',
  },
];

export const CORE_FOUNDATIONS = [
  {
    index: '01',
    title: 'Data Structures & Algorithms',
    description:
      'Hands-on implementation of Binary Min-Heaps, sentinel Doubly Linked Lists, Consistent Hash Rings, weighted graph search (A*, Dijkstra, BFS), and Lamport-ordered CRDTs.',
    detail: 'Big-O Analysis · Graph Theory · CRDTs',
  },
  {
    index: '02',
    title: 'Web Platform & Performance',
    description:
      'Strict TypeScript architecture, devicePixelRatio-scaled HTML5 Canvas rendering, accessible semantic DOM interfaces, and deterministic client state machines.',
    detail: 'TypeScript · React · HTML5 Canvas',
  },
  {
    index: '03',
    title: 'Systems & Verification',
    description:
      'Sharded in-memory caching, burst rate limiting, causal message buffering, and zero-flake automated unit test suites built with native Node testing primitives.',
    detail: 'Caching · Rate Limiting · node:test',
  },
];
