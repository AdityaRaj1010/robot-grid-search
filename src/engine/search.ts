import { AlgorithmId, Grid, RowCol, SearchResult } from './types';
import { runBFS } from './bfs';
import { runDijkstra } from './dijkstra';

/**
 * Single entry point the UI uses to run a search. Keeping the BFS/Dijkstra
 * choice behind one dispatcher means the components never import the concrete
 * algorithms directly — they ask for "the result for algorithm X" and get back
 * the identical `SearchResult` shape regardless of which engine ran.
 */
export function runSearch(
  algorithm: AlgorithmId,
  grid: Grid,
  start: RowCol,
  goal: RowCol,
): SearchResult {
  switch (algorithm) {
    case 'BFS':
      return runBFS(grid, start, goal);
    case 'DIJKSTRA':
      return runDijkstra(grid, start, goal);
    default: {
      // Exhaustiveness guard: if a new AlgorithmId is added, this line stops
      // compiling until the switch handles it.
      const unreachable: never = algorithm;
      throw new Error(`Unknown algorithm: ${String(unreachable)}`);
    }
  }
}

export const ALGORITHMS: { id: AlgorithmId; label: string; blurb: string }[] = [
  {
    id: 'BFS',
    label: 'Breadth-First Search',
    blurb: 'Minimises the number of moves. Ignores terrain cost when choosing a path.',
  },
  {
    id: 'DIJKSTRA',
    label: "Dijkstra's Algorithm",
    blurb: 'Minimises total entered-cell cost. A longer route can be cheaper.',
  },
];
