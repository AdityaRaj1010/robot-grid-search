import { Grid, RowCol } from './types';

/**
 * Walks a parent-pointer grid backwards from `goal` to `start` and returns
 * the path in start->goal order (inclusive of both ends).
 *
 * Shared by BFS (step 2) and Dijkstra (step 3) — both algorithms use the
 * exact same parent-pointer technique to recover their path once the goal
 * is reached, so the reconstruction logic only needs to exist once.
 *
 * Caller's responsibility: only call this when the goal was actually
 * reached (i.e. `parent` was populated on a route from start to goal).
 */
export function reconstructPath(
  parent: (RowCol | null)[][],
  start: RowCol,
  goal: RowCol,
): RowCol[] {
  const path: RowCol[] = [];
  let current: RowCol | null = goal;

  while (current !== null) {
    path.push(current);
    if (current[0] === start[0] && current[1] === start[1]) break;
    current = parent[current[0]][current[1]];
  }

  path.reverse();
  return path;
}

/**
 * Sums the entered-cell cost along an ordered start->goal path. The start
 * cell contributes 0 (per contract) so summing every cell's own `cost`
 * field, start included, is already correct without special-casing it.
 */
export function pathCost(grid: Grid, path: RowCol[]): number {
  let total = 0;
  for (const [r, c] of path) {
    total += grid[r][c].cost;
  }
  return total;
}
