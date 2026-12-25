import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import {
  CELL_EMPTY,
  CELL_WALL,
  createEmptyGrid,
  runPathfinding,
  type CellWeight,
  type PathAlgorithm,
} from '../lib/pathEngine';

const ROWS = 11;
const COLS = 16;
const START = { r: 2, c: 2 };
const END = { r: 8, c: 13 };

function createSeedGrid(): CellWeight[][] {
  const g = createEmptyGrid(ROWS, COLS);
  for (let r = 1; r <= 8; r++) g[r][7] = CELL_WALL;
  g[5][7] = CELL_EMPTY;
  for (let c = 4; c <= 10; c++) g[8][c] = CELL_WALL;
  return g;
}

export function HeroPathSandbox() {
  const [grid, setGrid] = useState<CellWeight[][]>(() => createSeedGrid());
  const [algo, setAlgo] = useState<PathAlgorithm>('astar');
  const [visited, setVisited] = useState<Set<number>>(() => new Set());
  const [path, setPath] = useState<Set<number>>(() => new Set());
  const [stats, setStats] = useState<{ visited: number; steps: number; ms: string } | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  const isDrawingRef = useRef(false);
  const drawModeRef = useRef<CellWeight>(CELL_WALL);
  const runIdRef = useRef(0);

  const clearTrace = useCallback(() => {
    runIdRef.current++;
    setIsRunning(false);
    setVisited(new Set());
    setPath(new Set());
    setStats(null);
  }, []);

  const execute = useCallback(
    async (selectedAlgo: PathAlgorithm, sourceGrid: CellWeight[][]) => {
      const id = ++runIdRef.current;
      setIsRunning(true);
      setVisited(new Set());
      setPath(new Set());

      const res = runPathfinding(sourceGrid, START, END, selectedAlgo);

      const seen = new Set<number>();
      for (let i = 0; i < res.visitedOrder.length; i += 2) {
        if (runIdRef.current !== id) return;
        for (let j = i; j < Math.min(i + 2, res.visitedOrder.length); j++) {
          seen.add(res.visitedOrder[j]);
        }
        setVisited(new Set(seen));
        await new Promise((r) => setTimeout(r, 14));
      }

      if (runIdRef.current !== id) return;

      const builtPath = new Set<number>();
      for (const cellId of res.path) {
        if (runIdRef.current !== id) return;
        builtPath.add(cellId);
        setPath(new Set(builtPath));
        await new Promise((r) => setTimeout(r, 18));
      }

      setStats({
        visited: res.visitedOrder.length,
        steps: res.found ? Math.max(0, res.path.length - 1) : 0,
        ms: res.computeMs.toFixed(2),
      });
      setIsRunning(false);
    },
    [],
  );

  // Run one clean initial preview once on mount so recruiters immediately see A* in action
  useEffect(() => {
    const initial = createSeedGrid();
    const res = runPathfinding(initial, START, END, 'astar');
    setVisited(new Set(res.visitedOrder));
    setPath(new Set(res.path));
    setStats({
      visited: res.visitedOrder.length,
      steps: Math.max(0, res.path.length - 1),
      ms: res.computeMs.toFixed(2),
    });
  }, []);

  useEffect(() => {
    const onUp = () => {
      isDrawingRef.current = false;
    };
    window.addEventListener('mouseup', onUp);
    return () => window.removeEventListener('mouseup', onUp);
  }, []);

  const isEndpoint = (r: number, c: number) =>
    (r === START.r && c === START.c) || (r === END.r && c === END.c);

  const toggleCell = (r: number, c: number, nextVal: CellWeight) => {
    if (isEndpoint(r, c)) return;
    clearTrace();
    setGrid((prev) => {
      if (prev[r][c] === nextVal) return prev;
      const copy = prev.map((row) => [...row]);
      copy[r][c] = nextVal;
      return copy;
    });
  };

  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-zinc-500">Interactive Min-Heap Preview</p>
          <p className="text-sm font-semibold text-zinc-900">Click grid cells to toggle obstacles</p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="hero-algo-select" className="sr-only">
            Select pathfinding algorithm
          </label>
          <select
            id="hero-algo-select"
            value={algo}
            onChange={(e) => {
              const next = e.target.value as PathAlgorithm;
              setAlgo(next);
              execute(next, grid);
            }}
            className="rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 font-mono text-xs text-zinc-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="astar">A* Search</option>
            <option value="dijkstra">Dijkstra</option>
            <option value="bfs">BFS</option>
          </select>

          <button
            type="button"
            onClick={() => execute(algo, grid)}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run
          </button>

          <button
            type="button"
            onClick={() => {
              clearTrace();
              const fresh = createSeedGrid();
              setGrid(fresh);
              execute(algo, fresh);
            }}
            aria-label="Reset hero pathfinding grid"
            className="inline-flex items-center justify-center rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:border-zinc-300 hover:text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="grid select-none gap-[3px] rounded-xl bg-zinc-950 p-3"
        style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }}
        data-testid="hero-path-grid"
      >
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const id = r * COLS + c;
            const isStart = r === START.r && c === START.c;
            const isEnd = r === END.r && c === END.c;
            const isWall = cell === CELL_WALL;
            const onPath = path.has(id) && !isStart && !isEnd;
            const isVis = visited.has(id) && !onPath && !isStart && !isEnd && !isWall;

            let bg = 'bg-zinc-800/85 hover:bg-zinc-700';
            if (isWall) bg = 'bg-zinc-500';
            else if (isVis) bg = 'bg-blue-500/45';
            if (onPath) bg = 'bg-amber-400';
            if (isStart) bg = 'bg-emerald-500';
            if (isEnd) bg = 'bg-rose-500';

            return (
              <button
                key={id}
                type="button"
                aria-label={
                  isStart
                    ? 'Start node'
                    : isEnd
                      ? 'Target node'
                      : isWall
                        ? `Remove wall at row ${r + 1}, column ${c + 1}`
                        : `Add wall at row ${r + 1}, column ${c + 1}`
                }
                onMouseDown={(e) => {
                  e.preventDefault();
                  if (isEndpoint(r, c)) return;
                  isDrawingRef.current = true;
                  const nextVal = cell === CELL_WALL ? CELL_EMPTY : CELL_WALL;
                  drawModeRef.current = nextVal;
                  toggleCell(r, c, nextVal);
                }}
                onMouseEnter={() => {
                  if (!isDrawingRef.current || isEndpoint(r, c)) return;
                  toggleCell(r, c, drawModeRef.current);
                }}
                className={`aspect-square rounded-[3px] transition-colors duration-100 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-400 ${bg}`}
              />
            );
          }),
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-zinc-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-emerald-500" aria-hidden="true" />
            Start
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-rose-500" aria-hidden="true" />
            Target
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[2px] bg-amber-400" aria-hidden="true" />
            Path
          </span>
        </div>
        <div className="font-mono text-zinc-700" data-testid="hero-path-stats">
          {stats ? `Explored ${stats.visited} · ${stats.steps} steps · ${stats.ms} ms` : 'Ready'}
        </div>
      </div>
    </div>
  );
}
