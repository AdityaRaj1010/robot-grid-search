import { describe, expect, it } from 'vitest';
import { validateGrid } from '../gridValidation';
import { runBFS } from '../bfs';
import { getScenario, SCENARIOS } from '../scenarios';
import { RowCol } from '../types';

/** Small helper: validate a scenario's rows and fail loudly if that itself is broken. */
function loadValidScenario(id: string) {
  const scenario = getScenario(id);
  const result = validateGrid(scenario.rows);
  if (!result.valid) {
    throw new Error(`Fixture "${id}" was expected to be a valid grid but failed validation: ${result.error.code}`);
  }
  return { scenario, grid: result.grid, start: result.start, goal: result.goal };
}

describe('runBFS — authoritative scenario results', () => {
  it('reproduces weighted_choice exactly: 8 moves, cost 64, 16 explored', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    expect(result.algorithm).toBe('BFS');
    expect(result.status).toBe('path_found');
    expect(result.moves).toBe(8);
    expect(result.cost).toBe(64);
    expect(result.exploredCount).toBe(16);
    expect(result.path).toEqual([
      [0, 0], [0, 1], [0, 2], [0, 3], [0, 4],
      [0, 5], [0, 6], [0, 7], [0, 8],
    ]);
  });

  it('reproduces equal_cost_tie exactly: 4 moves, cost 4, 9 explored, tie-broken via up/right/down/left', () => {
    const { grid, start, goal } = loadValidScenario('equal_cost_tie');
    const result = runBFS(grid, start, goal);

    expect(result.status).toBe('path_found');
    expect(result.moves).toBe(4);
    expect(result.cost).toBe(4);
    expect(result.exploredCount).toBe(9);
    expect(result.path).toEqual([[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]);
  });

  it('reproduces unreachable exactly: no path, 5 explored, no fabricated cost', () => {
    const { grid, start, goal } = loadValidScenario('unreachable');
    const result = runBFS(grid, start, goal);

    expect(result.status).toBe('unreachable');
    expect(result.path).toEqual([]);
    expect(result.moves).toBeNull();
    expect(result.cost).toBeNull();
    expect(result.exploredCount).toBe(5);
  });

  it('matches every `expected.bfs` entry declared in scenarios.ts, for every runnable scenario', () => {
    for (const scenario of SCENARIOS) {
      if (!scenario.expected) continue; // skip the two invalid-grid fixtures
      const result = validateGrid(scenario.rows);
      if (!result.valid) throw new Error(`"${scenario.id}" should validate but didn't`);

      const bfs = runBFS(result.grid, result.start, result.goal);
      expect(bfs.status).toBe(scenario.expected.bfs.status);
      expect(bfs.moves).toBe(scenario.expected.bfs.moves);
      expect(bfs.cost).toBe(scenario.expected.bfs.cost);
      expect(bfs.exploredCount).toBe(scenario.expected.bfs.exploredCount);
      expect(bfs.path).toEqual(scenario.expected.bfs.path);
    }
  });
});

describe('runBFS — neighbour order & discover/explore sequencing', () => {
  it('discovers neighbours in the fixed up, right, down, left order', () => {
    // 2x3 grid: S at (0,0), G immediately to its right at (0,1).
    // From start, "up" is out of bounds, so the first real neighbour
    // discovered must be "right" (0,1), then "down" (1,0).
    const result = validateGrid(['SG1', '111']);
    expect(result.valid).toBe(true);
    if (!result.valid) return;

    const bfs = runBFS(result.grid, result.start, result.goal);

    // trace[0] = discover(start), trace[1] = explore(start),
    // trace[2] = discover(right neighbour), trace[3] = discover(down neighbour)
    expect(bfs.trace[0]).toMatchObject({ type: 'discover', cell: [0, 0] });
    expect(bfs.trace[1]).toMatchObject({ type: 'explore', cell: [0, 0] });
    expect(bfs.trace[2]).toMatchObject({ type: 'discover', cell: [0, 1] }); // right, before down
    expect(bfs.trace[3]).toMatchObject({ type: 'discover', cell: [1, 0] }); // down
  });

  it('never discovers the same cell twice across the whole trace', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    const discoverCells = result.trace
      .filter((step) => step.type === 'discover')
      .map((step) => step.cell.join(','));

    expect(new Set(discoverCells).size).toBe(discoverCells.length);
  });

  it('stops immediately once the goal is explored — no trace steps after it', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    const lastStep = result.trace[result.trace.length - 1];
    expect(lastStep.type).toBe('explore');
    expect(lastStep.cell).toEqual(goal);
  });
});

describe('runBFS — trace snapshot invariants', () => {
  it('frontier and explored sets are always disjoint at every trace step', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    for (const step of result.trace) {
      const exploredKeys = new Set(step.exploredSnapshot.map((c: RowCol) => c.join(',')));
      const overlap = step.frontierSnapshot.filter((c: RowCol) => exploredKeys.has(c.join(',')));
      expect(overlap).toEqual([]);
    }
  });

  it('exploredSnapshot only grows (or stays the same) as the trace progresses', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    let previousLength = 0;
    for (const step of result.trace) {
      expect(step.exploredSnapshot.length).toBeGreaterThanOrEqual(previousLength);
      previousLength = step.exploredSnapshot.length;
    }
  });

  it('exploredSnapshot length matches the count of explore-type steps seen so far', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const result = runBFS(grid, start, goal);

    let exploreCountSoFar = 0;
    for (const step of result.trace) {
      if (step.type === 'explore') exploreCountSoFar++;
      expect(step.exploredSnapshot.length).toBe(exploreCountSoFar);
    }
  });
});

describe('runBFS — determinism', () => {
  it('produces an identical SearchResult (including the full trace) across repeated runs', () => {
    const { grid, start, goal } = loadValidScenario('weighted_choice');
    const first = runBFS(grid, start, goal);
    const second = runBFS(grid, start, goal);
    expect(second).toEqual(first);
  });
});
