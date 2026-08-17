import { describe, expect, it } from 'vitest';
import { validateGrid } from '../gridValidation';
import { runDijkstra } from '../dijkstra';
import { getScenario, SCENARIOS } from '../scenarios';
import { RowCol } from '../types';

function loadValidScenario(id: string) {
  const scenario = getScenario(id);
  const result = validateGrid(scenario.rows);
  if (!result.valid) {
    throw new Error(`Fixture "${id}" was expected to be a valid grid but failed validation: ${result.error.code}`);
  }
  return { scenario, grid: result.grid, start: result.start, goal: result.goal };
}

describe('runDijkstra — authoritative scenario results', () => {
  it('reproduces weighted_choice exactly: 10 moves, cost 10, 12 explored, low-cost detour path', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runDijkstra(grid, start, goal);

    expect(result.algorithm).toBe('DIJKSTRA');
    expect(result.status).toBe('path_found');
    expect(result.moves).toBe(10);
    expect(result.cost).toBe(10);
    expect(result.exploredCount).toBe(12);
    expect(result.path).toEqual([
      [0, 0], [1, 0], [1, 1], [1, 2], [1, 3],
      [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [0, 8],
    ]);
  });

  it('reproduces equal_cost_tie exactly and picks the SAME tie-broken path as BFS', () => {
    const { grid, start, goal } = loadValidScenario('equal_cost_tie');
    const result = runDijkstra(grid, start, goal);

    expect(result.status).toBe('path_found');
    expect(result.moves).toBe(4);
    expect(result.cost).toBe(4);
    expect(result.exploredCount).toBe(9);
    expect(result.path).toEqual([[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]);
  });

  it('reproduces unreachable exactly: no path, 5 explored, no fabricated cost', () => {
    const { grid, start, goal } = loadValidScenario('unreachable');
    const result = runDijkstra(grid, start, goal);

    expect(result.status).toBe('unreachable');
    expect(result.path).toEqual([]);
    expect(result.moves).toBeNull();
    expect(result.cost).toBeNull();
    expect(result.exploredCount).toBe(5);
  });

  it('matches every `expected.dijkstra` entry declared in scenarios.ts', () => {
    for (const scenario of SCENARIOS) {
      if (!scenario.expected) continue;
      const result = validateGrid(scenario.rows);
      if (!result.valid) throw new Error(`"${scenario.id}" should validate but didn't`);

      const d = runDijkstra(result.grid, result.start, result.goal);
      expect(d.status).toBe(scenario.expected.dijkstra.status);
      expect(d.moves).toBe(scenario.expected.dijkstra.moves);
      expect(d.cost).toBe(scenario.expected.dijkstra.cost);
      expect(d.exploredCount).toBe(scenario.expected.dijkstra.exploredCount);
      expect(d.path).toEqual(scenario.expected.dijkstra.path);
    }
  });
});

describe('runDijkstra — the weighted_choice divergence from BFS', () => {
  it('is genuinely different from BFS: a longer 10-move route that costs 6.4x less', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const d = runDijkstra(grid, start, goal);
    // BFS on this grid: 8 moves / cost 64. Dijkstra trades 2 extra moves for
    // a 54-unit cost saving — the whole point of the scenario.
    expect(d.moves).toBe(10);
    expect(d.cost).toBe(10);
    expect(d.moves! > 8).toBe(true);
    expect(d.cost! < 64).toBe(true);
  });
});

describe('runDijkstra — stale-entry handling (no double counting)', () => {
  it('never explores the same cell twice on any runnable scenario', () => {
    for (const scenario of SCENARIOS) {
      if (!scenario.expected) continue;
      const { grid, start, goal } = loadValidScenario(scenario.id);
      const result = runDijkstra(grid, start, goal);

      const exploreEvents = result.trace.filter((s) => s.type === 'explore').map((s) => s.cell.join(','));
      // If a stale entry were ever processed, a cell would appear twice here.
      expect(new Set(exploreEvents).size).toBe(exploreEvents.length);
      // And the reported count must equal the number of distinct explore events.
      expect(result.exploredCount).toBe(exploreEvents.length);
      expect(result.exploredCount).toBe(new Set(exploreEvents).size);
    }
  });

  // This test is a check on the exploredCount metric. It should always include both S and G if the search was successful, because both are explored in that case.
  it('explored count includes both S and G on a successful search', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runDijkstra(grid, start, goal);
    const exploredKeys = new Set(
      result.trace.filter((s) => s.type === 'explore').map((s) => s.cell.join(',')),
    );
    expect(exploredKeys.has(start.join(','))).toBe(true);
    expect(exploredKeys.has(goal.join(','))).toBe(true);
  });
});

describe('runDijkstra — trace snapshot invariants (shared shape with BFS)', () => {
  it('frontier and explored sets are disjoint at every trace step', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runDijkstra(grid, start, goal);
    for (const step of result.trace) {
      const exploredKeys = new Set(step.exploredSnapshot.map((c: RowCol) => c.join(',')));
      const overlap = step.frontierSnapshot.filter((c: RowCol) => exploredKeys.has(c.join(',')));
      expect(overlap).toEqual([]);
    }
  });

  it('exploredSnapshot length matches the count of explore-type steps seen so far', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runDijkstra(grid, start, goal);
    let exploreCountSoFar = 0;
    for (const step of result.trace) {
      if (step.type === 'explore') exploreCountSoFar++;
      expect(step.exploredSnapshot.length).toBe(exploreCountSoFar);
    }
  });

  it('stops immediately once the goal is explored — the last trace step is exploring G', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runDijkstra(grid, start, goal);
    const lastStep = result.trace[result.trace.length - 1];
    expect(lastStep.type).toBe('explore');
    expect(lastStep.cell).toEqual(goal);
  });

  it('produces an identical SearchResult across repeated runs (determinism)', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const first = runDijkstra(grid, start, goal);
    const second = runDijkstra(grid, start, goal);
    expect(second).toEqual(first);
  });
});
