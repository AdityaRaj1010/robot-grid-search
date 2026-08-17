import { Grid, NEIGHBOUR_ORDER, RowCol, SearchResult, TraceStep } from './types';
import { pathCost, reconstructPath } from './pathUtils';

/**
 * Breadth-First Search over the grid — minimises move count, ignores cost.
 *
 * ---------------------------------------------------------------------
 * C++-style pseudocode :
 *
 *   queue<Cell> q;
 *   bool discovered[R][C] = {false};
 *   Cell parent[R][C];               // null until a cell is discovered
 *
 *   discovered[start.r][start.c] = true;
 *   q.push(start);
 *
 *   while (!q.empty()) {
 *       Cell cur = q.front(); q.pop();      // "explore" happens HERE
 *       exploredCount++;
 *       if (cur == goal) break;             // stop when goal is REMOVED
 *
 *       for (auto [dr, dc] : {UP, RIGHT, DOWN, LEFT}) {   // fixed order
 *           Cell nxt = {cur.r + dr, cur.c + dc};
 *           if (!inBounds(nxt) || isBlocked(nxt) || discovered[nxt.r][nxt.c])
 *               continue;
 *           discovered[nxt.r][nxt.c] = true;   // "discover" happens HERE
 *           parent[nxt.r][nxt.c] = cur;
 *           q.push(nxt);
 *       }
 *   }
 *   // Cost is never compared during the search. Only after a path is
 *   // reconstructed do we sum the entered-cell costs along it.
 * ---------------------------------------------------------------------
 *
 * Why BFS never needs "discard stale entries" (unlike Dijkstra in step 3):
 * the `discovered` check happens at enqueue time, so a cell can only ever
 * enter the queue once. Dijkstra can re-relax a cell after it's already in
 * the queue (a cheaper route found later), which is what creates duplicate,
 * stale entries — BFS structurally can't produce that situation.
 *
 * @param grid  A validated grid (from `validateGrid`).
 * @param start Start coordinate, as resolved by `validateGrid`.
 * @param goal  Goal coordinate, as resolved by `validateGrid`.
 */
export function runBFS(grid: Grid, start: RowCol, goal: RowCol): SearchResult {
  const rows = grid.length;
  const cols = grid[0].length;

  const discovered: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const parent: (RowCol | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));

  // Plain FIFO queue with a head index instead of Array.shift(), so dequeue
  // is O(1) rather than O(n). Irrelevant at a 20x20 grid, but it's the
  // correct habit for a queue-backed search.
  const queueItems: RowCol[] = [];
  let queueHead = 0;
  const enqueue = (cell: RowCol) => queueItems.push(cell);
  const dequeue = (): RowCol => queueItems[queueHead++];
  const isEmpty = () => queueHead >= queueItems.length;
  const frontierSnapshot = (): RowCol[] => queueItems.slice(queueHead);

  const trace: TraceStep[] = [];
  const exploredList: RowCol[] = [];

  const pushTrace = (type: TraceStep['type'], cell: RowCol) => {
    trace.push({
      index: trace.length,
      type,
      cell,
      frontierSnapshot: frontierSnapshot(),
      exploredSnapshot: exploredList.slice(),
    });
  };

  discovered[start[0]][start[1]] = true;
  enqueue(start);
  pushTrace('discover', start);

  let goalReached = false;

  while (!isEmpty()) {
    const current = dequeue();
    exploredList.push(current);
    pushTrace('explore', current);

    if (current[0] === goal[0] && current[1] === goal[1]) {
      goalReached = true;
      break; // "Stop when G is removed for processing."
    }

    for (const { dRow, dCol } of NEIGHBOUR_ORDER) {
      const nr = current[0] + dRow;
      const nc = current[1] + dCol;

      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc].kind === 'blocked') continue;
      if (discovered[nr][nc]) continue;

      discovered[nr][nc] = true;
      parent[nr][nc] = current;
      enqueue([nr, nc]);
      pushTrace('discover', [nr, nc]);
    }
  }

  if (!goalReached) {
    return {
      algorithm: 'BFS',
      status: 'unreachable',
      path: [],
      moves: null,
      cost: null,
      exploredCount: exploredList.length,
      trace,
    };
  }

  // BFS optimises for move count only — cost is computed after the fact,
  // by summing entered-cell costs along the specific path BFS found.
  const path = reconstructPath(parent, start, goal);
  return {
    algorithm: 'BFS',
    status: 'path_found',
    path,
    moves: path.length - 1,
    cost: pathCost(grid, path),
    exploredCount: exploredList.length,
    trace,
  };
}
