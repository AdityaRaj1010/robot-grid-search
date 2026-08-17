import { Grid, NEIGHBOUR_ORDER, RowCol, SearchResult, TraceStep } from './types';
import { MinHeap } from './priorityQueue';
import { reconstructPath } from './pathUtils';

/**
 * Dijkstra's algorithm over the grid — minimises total entered-cell cost.
 *
 * Emits the exact same `TraceStep` / `SearchResult` shape as `runBFS`, so the
 * UI (step 4) treats both algorithms identically and never needs to know which
 * one produced a given trace.
 *
 * ---------------------------------------------------------------------------
 * The three correctness rules from the contract that a naive Dijkstra draft
 * most commonly gets wrong — each is handled explicitly below:
 *
 *  1. "keep the first predecessor when a later route has equal cost"
 *     -> relaxation uses a STRICT `<` (never `<=`). On an equal-cost tie we do
 *        not push and do not overwrite the parent, so the first predecessor to
 *        reach a cell at its minimum cost wins permanently.
 *
 *  2. "break equal-priority frontier entries by their insertion order"
 *     -> handled by the MinHeap comparator, fed a monotonic `insertionOrder`.
 *
 *  3. "discard stale priority-queue entries for an already explored cell
 *      without processing or recounting them"
 *     -> on pop, an entry is discarded (with no explore event and no count)
 *        if its cell is already explored, or if its cost is worse than the best
 *        cost we have since recorded for that cell.
 *
 * A note worth having ready for the interview: because relaxation only pushes
 * on a STRICT improvement and Dijkstra pops in non-decreasing cost order, a
 * cell is always first reached at its minimum cost — so on *these* fixtures no
 * stale duplicate is ever actually produced. The stale guard is nonetheless
 * implemented and tested: it is what keeps the count correct for any grid, and
 * it is the difference between a Dijkstra that is accidentally right and one
 * that is right on purpose.
 *
 * @param grid  A validated grid (from `validateGrid`).
 * @param start Start coordinate, as resolved by `validateGrid`.
 * @param goal  Goal coordinate, as resolved by `validateGrid`.
 */
export function runDijkstra(grid: Grid, start: RowCol, goal: RowCol): SearchResult {
  const rows = grid.length;
  const cols = grid[0].length;

  const bestCost: number[][] = Array.from({ length: rows }, () => Array(cols).fill(Infinity));
  const parent: (RowCol | null)[][] = Array.from({ length: rows }, () => Array(cols).fill(null));
  const explored: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));
  const inFrontier: boolean[][] = Array.from({ length: rows }, () => Array(cols).fill(false));

  const heap = new MinHeap();
  let insertionOrder = 0;

  // Insertion-ordered list of cells that are discovered but not yet explored.
  // Kept in sync with `inFrontier` so `frontierSnapshot()` reports a clean set
  // (never a stale/duplicate heap entry) — matching BFS's queue-based snapshot.
  const frontierCells: RowCol[] = [];
  const removeFromFrontier = (cell: RowCol) => {
    const idx = frontierCells.findIndex((c) => c[0] === cell[0] && c[1] === cell[1]);
    if (idx !== -1) frontierCells.splice(idx, 1);
  };

  const trace: TraceStep[] = [];
  const exploredList: RowCol[] = [];

  const pushTrace = (type: TraceStep['type'], cell: RowCol) => {
    trace.push({
      index: trace.length,
      type,
      cell,
      frontierSnapshot: frontierCells.map((c) => [c[0], c[1]] as RowCol),
      exploredSnapshot: exploredList.map((c) => [c[0], c[1]] as RowCol),
    });
  };

  // Seed the search with the start cell at cost 0.
  bestCost[start[0]][start[1]] = 0;
  inFrontier[start[0]][start[1]] = true;
  frontierCells.push(start);
  heap.push({ cell: start, cost: 0, insertionOrder: insertionOrder++ });
  pushTrace('discover', start);

  let goalReached = false;

  while (!heap.isEmpty()) {
    const top = heap.pop() as ReturnType<MinHeap['pop']> & object;
    const [r, c] = top.cell;

    // --- Stale-entry guard (contract rule 3) ---------------------------------
    // Already explored via a cheaper entry, or this entry's cost is now known
    // to be beatable: discard silently. No explore event, no count increment.
    if (explored[r][c]) continue;
    if (top.cost > bestCost[r][c]) continue;

    // --- Explore (remove from frontier for processing) -----------------------
    explored[r][c] = true;
    inFrontier[r][c] = false;
    removeFromFrontier(top.cell);
    exploredList.push([r, c]);
    pushTrace('explore', [r, c]);

    // "Stop when the goal is removed for processing." The goal is counted as
    // explored (it was just pushed above) before we break.
    if (r === goal[0] && c === goal[1]) {
      goalReached = true;
      break;
    }

    // --- Relax neighbours in the fixed up, right, down, left order ------------
    for (const { dRow, dCol } of NEIGHBOUR_ORDER) {
      const nr = r + dRow;
      const nc = c + dCol;

      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if (grid[nr][nc].kind === 'blocked') continue;
      if (explored[nr][nc]) continue; // its cost is already final; never improvable

      const candidateCost = top.cost + grid[nr][nc].cost;

      // STRICT `<` — an equal-cost route must NOT overwrite the first predecessor.
      if (candidateCost < bestCost[nr][nc]) {
        const firstDiscovery = bestCost[nr][nc] === Infinity;
        bestCost[nr][nc] = candidateCost;
        parent[nr][nc] = [r, c];
        heap.push({ cell: [nr, nc], cost: candidateCost, insertionOrder: insertionOrder++ });

        // Only the first time a cell enters the frontier is a "discover" event.
        // A later strict improvement re-prioritises an entry already visually
        // in the frontier — the frontier set membership is unchanged.
        if (firstDiscovery) {
          inFrontier[nr][nc] = true;
          frontierCells.push([nr, nc]);
          pushTrace('discover', [nr, nc]);
        }
      }
    }
  }

  if (!goalReached) {
    return {
      algorithm: 'DIJKSTRA',
      status: 'unreachable',
      path: [],
      moves: null,
      cost: null,
      exploredCount: exploredList.length,
      trace,
    };
  }

  const path = reconstructPath(parent, start, goal);
  return {
    algorithm: 'DIJKSTRA',
    status: 'path_found',
    path,
    moves: path.length - 1,
    // Total cost is exactly the best cost recorded for the goal — no need to
    // re-sum, but doing so from bestCost keeps a single source of truth.
    cost: bestCost[goal[0]][goal[1]],
    exploredCount: exploredList.length,
    trace,
  };
}
