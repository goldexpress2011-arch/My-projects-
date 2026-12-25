export const CELL_EMPTY = 1;
export const CELL_TRAFFIC = 5;
export const CELL_WALL = Infinity;

export type CellWeight = typeof CELL_EMPTY | typeof CELL_TRAFFIC | typeof CELL_WALL;
export type PathAlgorithm = 'astar' | 'dijkstra' | 'bfs';

export interface GridCoord {
  r: number;
  c: number;
}

export interface HeapEntry {
  id: number;
  f: number;
  h: number;
}

export class BinaryMinHeap {
  private readonly items: HeapEntry[] = [];
  public operations = 0;

  public get size(): number {
    return this.items.length;
  }

  public push(entry: HeapEntry): void {
    this.items.push(entry);
    this.bubbleUp(this.items.length - 1);
  }

  public pop(): HeapEntry | null {
    if (this.items.length === 0) return null;
    const min = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      this.sinkDown(0);
    }
    return min;
  }

  private less(a: HeapEntry, b: HeapEntry): boolean {
    return a.f !== b.f ? a.f < b.f : a.h < b.h;
  }

  private bubbleUp(idx: number): void {
    while (idx > 0) {
      this.operations++;
      const parent = (idx - 1) >> 1;
      if (!this.less(this.items[idx], this.items[parent])) break;
      const tmp = this.items[idx];
      this.items[idx] = this.items[parent];
      this.items[parent] = tmp;
      idx = parent;
    }
  }

  private sinkDown(idx: number): void {
    const n = this.items.length;
    while (true) {
      this.operations++;
      let smallest = idx;
      const left = idx * 2 + 1;
      const right = idx * 2 + 2;
      if (left < n && this.less(this.items[left], this.items[smallest])) smallest = left;
      if (right < n && this.less(this.items[right], this.items[smallest])) smallest = right;
      if (smallest === idx) break;
      const tmp = this.items[idx];
      this.items[idx] = this.items[smallest];
      this.items[smallest] = tmp;
      idx = smallest;
    }
  }
}

export interface PathfindingResult {
  algorithm: PathAlgorithm;
  found: boolean;
  visitedOrder: number[];
  path: number[];
  totalCost: number;
  heapOps: number;
  computeMs: number;
}

const DIRS: ReadonlyArray<readonly [number, number]> = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

export function createEmptyGrid(rows: number, cols: number): CellWeight[][] {
  return Array.from({ length: rows }, () => Array<CellWeight>(cols).fill(CELL_EMPTY));
}

export function seedShowcaseGrid(rows: number, cols: number, start: GridCoord, end: GridCoord): CellWeight[][] {
  const grid = createEmptyGrid(rows, cols);
  const midCol = Math.floor(cols * 0.42);
  const topWall = Math.max(1, Math.floor(rows * 0.14));
  const botWall = Math.min(rows - 2, Math.floor(rows * 0.82));

  // Primary vertical barrier with a narrow gap near the top and wide traffic zone in the center
  for (let r = topWall; r <= botWall; r++) {
    if (r !== topWall + 1 && r !== botWall) {
      grid[r][midCol] = CELL_WALL;
    }
  }

  // Secondary offset wall encouraging detour around heavy traffic
  const secCol = Math.floor(cols * 0.7);
  for (let r = Math.floor(rows * 0.25); r <= Math.floor(rows * 0.88); r++) {
    if (r !== Math.floor(rows * 0.68)) {
      grid[r][secCol] = CELL_WALL;
    }
  }

  // Heavy traffic belt directly between start & end so BFS picks higher cost than A*/Dijkstra
  for (let r = Math.floor(rows * 0.25); r <= Math.floor(rows * 0.62); r++) {
    for (let c = midCol + 2; c < secCol - 1; c++) {
      grid[r][c] = CELL_TRAFFIC;
    }
  }

  grid[start.r][start.c] = CELL_EMPTY;
  grid[end.r][end.c] = CELL_EMPTY;
  return grid;
}

export function runPathfinding(
  grid: CellWeight[][],
  start: GridCoord,
  end: GridCoord,
  algorithm: PathAlgorithm,
  nowFn: () => number = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()),
): PathfindingResult {
  const rows = grid.length;
  const cols = grid[0].length;
  const total = rows * cols;

  const toId = (r: number, c: number) => r * cols + c;
  const startId = toId(start.r, start.c);
  const endId = toId(end.r, end.c);

  const dist = new Float64Array(total).fill(Infinity);
  const parent = new Int32Array(total).fill(-1);
  const closed = new Uint8Array(total);
  const visitedOrder: number[] = [];

  const heuristic = (r: number, c: number): number =>
    algorithm === 'astar' ? Math.abs(r - end.r) + Math.abs(c - end.c) : 0;

  const heap = new BinaryMinHeap();
  const t0 = nowFn();
  dist[startId] = 0;

  if (algorithm === 'bfs') {
    const queue: number[] = [startId];
    let head = 0;
    closed[startId] = 1;

    while (head < queue.length) {
      const currId = queue[head++];
      visitedOrder.push(currId);
      if (currId === endId) break;

      const r = Math.floor(currId / cols);
      const c = currId % cols;

      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const w = grid[nr][nc];
        if (w === CELL_WALL) continue;
        const nid = toId(nr, nc);
        if (!closed[nid]) {
          closed[nid] = 1;
          parent[nid] = currId;
          dist[nid] = dist[currId] + w;
          queue.push(nid);
        }
      }
    }
  } else {
    const hStart = heuristic(start.r, start.c);
    heap.push({ id: startId, f: hStart, h: hStart });

    while (heap.size > 0) {
      const curr = heap.pop()!;
      if (closed[curr.id]) continue;
      closed[curr.id] = 1;
      visitedOrder.push(curr.id);

      if (curr.id === endId) break;

      const r = Math.floor(curr.id / cols);
      const c = curr.id % cols;

      for (const [dr, dc] of DIRS) {
        const nr = r + dr;
        const nc = c + dc;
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
    }
  }

  const computeMs = Math.max(0, nowFn() - t0);
  const found = startId === endId || parent[endId] !== -1;
  const path: number[] = [];

  if (found) {
    let trace = endId;
    while (trace !== -1) {
      path.push(trace);
      if (trace === startId) break;
      trace = parent[trace];
    }
    path.reverse();
  }

  return {
    algorithm,
    found,
    visitedOrder,
    path,
    totalCost: found ? dist[endId] : Infinity,
    heapOps: heap.operations,
    computeMs,
  };
}

/** Deterministic-capable seeded PRNG (Mulberry32) */
function createRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), t | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

/** Braided Recursive Backtracker Maze Generator supporting weighted traffic tiles */
export function generateBraidedMaze(
  rows: number,
  cols: number,
  start: GridCoord,
  end: GridCoord,
  seed: number = Date.now(),
): CellWeight[][] {
  const rng = createRng(seed);
  const grid: CellWeight[][] = Array.from({ length: rows }, () =>
    Array<CellWeight>(cols).fill(CELL_WALL),
  );

  const stack: Array<[number, number]> = [[start.r, start.c]];
  grid[start.r][start.c] = CELL_EMPTY;

  const carveDirs: Array<[number, number]> = [
    [-2, 0],
    [2, 0],
    [0, -2],
    [0, 2],
  ];

  while (stack.length > 0) {
    const [r, c] = stack[stack.length - 1];
    // Fisher-Yates shuffle for unbiased corridors
    for (let i = carveDirs.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = carveDirs[i];
      carveDirs[i] = carveDirs[j];
      carveDirs[j] = tmp;
    }

    let carved = false;
    for (const [dr, dc] of carveDirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && grid[nr][nc] === CELL_WALL) {
        grid[r + dr / 2][c + dc / 2] = CELL_EMPTY;
        grid[nr][nc] = rng() < 0.16 ? CELL_TRAFFIC : CELL_EMPTY;
        stack.push([nr, nc]);
        carved = true;
        break;
      }
    }
    if (!carved) stack.pop();
  }

  // Braid 10% of interior walls to create competing multi-cost routes
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      if (grid[r][c] === CELL_WALL && rng() < 0.1) {
        grid[r][c] = rng() < 0.2 ? CELL_TRAFFIC : CELL_EMPTY;
      }
    }
  }

  grid[start.r][start.c] = CELL_EMPTY;
  grid[end.r][end.c] = CELL_EMPTY;
  return grid;
}

export function compareAllAlgorithms(
  grid: CellWeight[][],
  start: GridCoord,
  end: GridCoord,
): Record<PathAlgorithm, PathfindingResult> {
  return {
    bfs: runPathfinding(grid, start, end, 'bfs'),
    dijkstra: runPathfinding(grid, start, end, 'dijkstra'),
    astar: runPathfinding(grid, start, end, 'astar'),
  };
}
