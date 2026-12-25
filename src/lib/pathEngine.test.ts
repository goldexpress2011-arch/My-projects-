import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BinaryMinHeap,
  CELL_TRAFFIC,
  CELL_WALL,
  compareAllAlgorithms,
  createEmptyGrid,
  generateBraidedMaze,
  runPathfinding,
} from './pathEngine';

test('BinaryMinHeap extracts items in ascending f-score with h-score tie-breaking', () => {
  const heap = new BinaryMinHeap();
  heap.push({ id: 1, f: 10, h: 5 });
  heap.push({ id: 2, f: 6, h: 4 });
  heap.push({ id: 3, f: 6, h: 2 });
  heap.push({ id: 4, f: 12, h: 1 });

  assert.equal(heap.pop()?.id, 3);
  assert.equal(heap.pop()?.id, 2);
  assert.equal(heap.pop()?.id, 1);
  assert.equal(heap.pop()?.id, 4);
  assert.equal(heap.pop(), null);
});

test('Dijkstra and A* avoid heavy traffic when a lower-cost detour exists, unlike BFS', () => {
  const grid = createEmptyGrid(5, 7);
  // Put expensive traffic directly along row 2 between (2,0) and (2,6)
  for (let c = 1; c <= 5; c++) {
    grid[2][c] = CELL_TRAFFIC;
  }

  const results = compareAllAlgorithms(grid, { r: 2, c: 0 }, { r: 2, c: 6 });

  assert.equal(results.bfs.found, true);
  assert.equal(results.dijkstra.found, true);
  assert.equal(results.astar.found, true);

  // BFS minimizes hop count (6 hops), crossing 5 traffic cells -> cost = 5*5 + 1 = 26
  assert.equal(results.bfs.totalCost, 26);
  // Dijkstra and A* detour by 1 row up/down (8 hops, all weight 1) -> cost = 8
  assert.equal(results.dijkstra.totalCost, 8);
  assert.equal(results.astar.totalCost, 8);
});

test('A* returns found=false cleanly when target is completely enclosed by walls', () => {
  const grid = createEmptyGrid(5, 5);
  grid[3][4] = CELL_WALL;
  grid[4][3] = CELL_WALL;

  const res = runPathfinding(grid, { r: 0, c: 0 }, { r: 4, c: 4 }, 'astar');
  assert.equal(res.found, false);
  assert.equal(res.path.length, 0);
  assert.equal(res.totalCost, Infinity);
});

test('generateBraidedMaze always preserves traversable start and end coordinates', () => {
  const start = { r: 1, c: 1 };
  const end = { r: 19, c: 33 };
  const grid = generateBraidedMaze(21, 35, start, end, 42);

  assert.notEqual(grid[start.r][start.c], CELL_WALL);
  assert.notEqual(grid[end.r][end.c], CELL_WALL);
  const res = runPathfinding(grid, start, end, 'astar');
  assert.equal(res.found, true);
});
