import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, BarChart3, Grid3x3 } from 'lucide-react';
import {
  CELL_EMPTY,
  CELL_TRAFFIC,
  CELL_WALL,
  compareAllAlgorithms,
  createEmptyGrid,
  generateBraidedMaze,
  runPathfinding,
  seedShowcaseGrid,
  type CellWeight,
  type PathAlgorithm,
  type PathfindingResult,
} from '../lib/pathEngine';

const ROWS = 21;
const COLS = 37;
const START = { r: 1, c: 1 };
const END = { r: ROWS - 2, c: COLS - 2 };

type BrushMode = 'wall' | 'traffic' | 'erase';

const ALGO_LABELS: Record<PathAlgorithm, string> = {
  astar: 'A* Search',
  dijkstra: 'Dijkstra',
  bfs: 'BFS',
};

export function PathEngineLab() {
  const [grid, setGrid] = useState<CellWeight[][]>(() => seedShowcaseGrid(ROWS, COLS, START, END));
  const [algorithm, setAlgorithm] = useState<PathAlgorithm>('astar');
  const [brush, setBrush] = useState<BrushMode>('wall');
  const [isRunning, setIsRunning] = useState(false);
  const [activeResult, setActiveResult] = useState<PathfindingResult | null>(null);
  const [comparison, setComparison] = useState<Record<PathAlgorithm, PathfindingResult> | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<CellWeight[][]>(grid);
  const visitedRef = useRef<Set<number>>(new Set());
  const pathRef = useRef<Set<number>>(new Set());
  const isDrawingRef = useRef(false);
  const runTokenRef = useRef(0);
  const mazeSeedRef = useRef(17);

  gridRef.current = grid;

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cssWidth = parseFloat(canvas.style.width) || canvas.width;
    const cssHeight = parseFloat(canvas.style.height) || canvas.height;
    const cellW = cssWidth / COLS;
    const cellH = cssHeight / ROWS;

    ctx.fillStyle = '#09090B';
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    const g = gridRef.current;
    const vis = visitedRef.current;
    const pth = pathRef.current;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const id = r * COLS + c;
        const w = g[r][c];
        let fill = '#18181B';
        if (w === CELL_WALL) fill = '#52525B';
        else if (w === CELL_TRAFFIC) fill = '#7C2D12';

        if (vis.has(id) && w !== CELL_WALL) {
          fill = w === CELL_TRAFFIC ? '#9A3412' : '#1D4ED8';
        }
        if (pth.has(id)) {
          fill = '#FACC15';
        }
        if (r === START.r && c === START.c) fill = '#10B981';
        if (r === END.r && c === END.c) fill = '#F43F5E';

        ctx.fillStyle = fill;
        const pad = 1;
        ctx.fillRect(c * cellW + pad, r * cellH + pad, Math.max(1, cellW - pad * 2), Math.max(1, cellH - pad * 2));
      }
    }
  }, []);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const parentWidth = canvas.parentElement.clientWidth;
    const width = Math.max(300, parentWidth - 16);
    const cellSize = width / COLS;
    const height = Math.round(cellSize * ROWS);

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawCanvas();
  }, [drawCanvas]);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  // Seed initial visual run on mount so the canvas is never empty
  useEffect(() => {
    const res = runPathfinding(gridRef.current, START, END, 'astar');
    visitedRef.current = new Set(res.visitedOrder);
    pathRef.current = new Set(res.path);
    setActiveResult(res);
    setComparison(compareAllAlgorithms(gridRef.current, START, END));
    drawCanvas();
  }, [drawCanvas]);

  const paintAtClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const c = Math.floor(((clientX - rect.left) / rect.width) * COLS);
      const r = Math.floor(((clientY - rect.top) / rect.height) * ROWS);
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;
      if ((r === START.r && c === START.c) || (r === END.r && c === END.c)) return;

      const nextWeight: CellWeight =
        brush === 'wall' ? CELL_WALL : brush === 'traffic' ? CELL_TRAFFIC : CELL_EMPTY;

      if (gridRef.current[r][c] === nextWeight) return;

      runTokenRef.current++;
      setIsRunning(false);
      visitedRef.current.clear();
      pathRef.current.clear();

      setGrid((prev) => {
        const copy = prev.map((row) => [...row]);
        copy[r][c] = nextWeight;
        gridRef.current = copy;
        drawCanvas();
        return copy;
      });
      setComparison(null);
      setActiveResult(null);
    },
    [brush, drawCanvas],
  );

  useEffect(() => {
    const onUp = () => {
      isDrawingRef.current = false;
    };
    window.addEventListener('mouseup', onUp);
    return () => window.removeEventListener('mouseup', onUp);
  }, []);

  const runAnimated = useCallback(
    async (algoOverride?: PathAlgorithm) => {
      const selected = algoOverride ?? algorithm;
      const token = ++runTokenRef.current;
      setIsRunning(true);
      visitedRef.current.clear();
      pathRef.current.clear();
      drawCanvas();

      const res = runPathfinding(gridRef.current, START, END, selected);
      setActiveResult(res);

      const batchSize = 6;
      for (let i = 0; i < res.visitedOrder.length; i += batchSize) {
        if (runTokenRef.current !== token) return;
        for (let j = i; j < Math.min(i + batchSize, res.visitedOrder.length); j++) {
          visitedRef.current.add(res.visitedOrder[j]);
        }
        drawCanvas();
        await new Promise((r) => setTimeout(r, 10));
      }

      for (const id of res.path) {
        if (runTokenRef.current !== token) return;
        pathRef.current.add(id);
        drawCanvas();
        await new Promise((r) => setTimeout(r, 14));
      }

      setIsRunning(false);
    },
    [algorithm, drawCanvas],
  );

  const handleCompareAll = () => {
    runTokenRef.current++;
    setIsRunning(false);
    const all = compareAllAlgorithms(gridRef.current, START, END);
    setComparison(all);
    const selectedRes = all[algorithm];
    setActiveResult(selectedRes);
    visitedRef.current = new Set(selectedRes.visitedOrder);
    pathRef.current = new Set(selectedRes.path);
    drawCanvas();
  };

  const handleGenerateMaze = () => {
    runTokenRef.current++;
    setIsRunning(false);
    mazeSeedRef.current += 37;
    const maze = generateBraidedMaze(ROWS, COLS, START, END, mazeSeedRef.current);
    gridRef.current = maze;
    visitedRef.current.clear();
    pathRef.current.clear();
    setGrid(maze);
    const all = compareAllAlgorithms(maze, START, END);
    setComparison(all);
    const res = all[algorithm];
    visitedRef.current = new Set(res.visitedOrder);
    pathRef.current = new Set(res.path);
    setActiveResult(res);
    drawCanvas();
  };

  const handleClear = () => {
    runTokenRef.current++;
    setIsRunning(false);
    const empty = createEmptyGrid(ROWS, COLS);
    gridRef.current = empty;
    visitedRef.current.clear();
    pathRef.current.clear();
    setGrid(empty);
    setActiveResult(null);
    setComparison(null);
    drawCanvas();
  };

  const reductionPct =
    comparison && comparison.dijkstra.visitedOrder.length > 0
      ? Math.round(
          ((comparison.dijkstra.visitedOrder.length - comparison.astar.visitedOrder.length) /
            comparison.dijkstra.visitedOrder.length) *
            100,
        )
      : null;

  return (
    <div className="space-y-6">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg bg-zinc-100 p-1" role="group" aria-label="Grid brush tool">
            {(
              [
                { id: 'wall', label: 'Wall' },
                { id: 'traffic', label: 'Traffic (cost 5)' },
                { id: 'erase', label: 'Erase' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setBrush(item.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  brush === item.id
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <label htmlFor="lab-algo-select" className="sr-only">
            Pathfinding algorithm
          </label>
          <select
            id="lab-algo-select"
            value={algorithm}
            onChange={(e) => {
              const next = e.target.value as PathAlgorithm;
              setAlgorithm(next);
              if (comparison) {
                setActiveResult(comparison[next]);
                visitedRef.current = new Set(comparison[next].visitedOrder);
                pathRef.current = new Set(comparison[next].path);
                drawCanvas();
              }
            }}
            className="rounded-lg border border-zinc-200 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="astar">A* (Manhattan + Min-Heap)</option>
            <option value="dijkstra">Dijkstra (Weighted)</option>
            <option value="bfs">BFS (Unweighted)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleGenerateMaze}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
          >
            <Grid3x3 className="h-3.5 w-3.5" aria-hidden="true" />
            Generate Maze
          </button>

          <button
            type="button"
            onClick={handleCompareAll}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-800 transition-colors hover:border-zinc-400 whitespace-nowrap shrink-0"
          >
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Compare All
          </button>

          <button
            type="button"
            onClick={() => runAnimated()}
            disabled={isRunning}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            Run Search
          </button>

          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear grid"
            className="inline-flex items-center justify-center rounded-lg border border-zinc-200 bg-white p-2 text-zinc-600 transition-colors hover:border-zinc-400 hover:text-zinc-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* HiDPI Canvas Stage */}
      <div className="overflow-hidden rounded-xl bg-zinc-950 p-2">
        <canvas
          ref={canvasRef}
          data-testid="pathengine-canvas"
          onMouseDown={(e) => {
            isDrawingRef.current = true;
            paintAtClientCoords(e.clientX, e.clientY);
          }}
          onMouseMove={(e) => {
            if (isDrawingRef.current) paintAtClientCoords(e.clientX, e.clientY);
          }}
          className="block w-full cursor-crosshair rounded-lg touch-none"
        />
      </div>

      {/* Legend & Active Telemetry */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-600">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" aria-hidden="true" />
            Start
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-rose-500" aria-hidden="true" />
            Target
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-zinc-600" aria-hidden="true" />
            Wall
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-orange-900" aria-hidden="true" />
            Traffic (cost 5)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-blue-700" aria-hidden="true" />
            Explored
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-yellow-400" aria-hidden="true" />
            Shortest Path
          </span>
        </div>

        <div className="font-mono text-zinc-900" data-testid="pathengine-telemetry">
          {activeResult
            ? activeResult.found
              ? `${ALGO_LABELS[activeResult.algorithm]} · Explored ${activeResult.visitedOrder.length} · Cost ${activeResult.totalCost} · Heap Ops ${activeResult.heapOps} · ${activeResult.computeMs.toFixed(2)} ms`
              : `${ALGO_LABELS[activeResult.algorithm]} · No path found · Explored ${activeResult.visitedOrder.length}`
            : 'Draw on the canvas or click Run Search'}
        </div>
      </div>

      {/* Benchmark Comparison Table */}
      {comparison && (
        <div className="overflow-x-auto border-t border-zinc-200 pt-5" data-testid="pathengine-comparison">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="font-display text-sm font-semibold text-zinc-950">
              Side-by-side benchmark on the current grid
            </h4>
            {reductionPct !== null && comparison.astar.found && (
              <p className="font-mono text-xs text-blue-700">
                A* expands {reductionPct >= 0 ? `${reductionPct}% fewer` : `${Math.abs(reductionPct)}% more`} nodes than Dijkstra
              </p>
            )}
          </div>
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-200 text-zinc-500">
                <th className="py-2 pr-4 font-medium">Algorithm</th>
                <th className="py-2 pr-4 font-medium">Explored Nodes</th>
                <th className="py-2 pr-4 font-medium">Path Cost</th>
                <th className="py-2 pr-4 font-medium">Path Hops</th>
                <th className="py-2 pr-4 font-medium">Heap Ops</th>
                <th className="py-2 font-medium text-right">Compute</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 font-mono text-zinc-800">
              {(['bfs', 'dijkstra', 'astar'] as const).map((key) => {
                const row = comparison[key];
                const isSelected = algorithm === key;
                return (
                  <tr
                    key={key}
                    onClick={() => {
                      setAlgorithm(key);
                      setActiveResult(row);
                      visitedRef.current = new Set(row.visitedOrder);
                      pathRef.current = new Set(row.path);
                      drawCanvas();
                    }}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? 'bg-blue-50/70 font-semibold text-zinc-950' : 'hover:bg-zinc-50'
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-sans">{ALGO_LABELS[key]}</td>
                    <td className="py-2.5 pr-4">{row.visitedOrder.length}</td>
                    <td className="py-2.5 pr-4">{row.found ? row.totalCost : 'Blocked'}</td>
                    <td className="py-2.5 pr-4">{row.found ? Math.max(0, row.path.length - 1) : '—'}</td>
                    <td className="py-2.5 pr-4">{key === 'bfs' ? 'Queue (0)' : row.heapOps}</td>
                    <td className="py-2.5 text-right">{row.computeMs.toFixed(2)} ms</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
