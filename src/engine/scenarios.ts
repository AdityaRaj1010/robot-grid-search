import { RowCol, SearchStatus, ValidationErrorCode } from './types';

/**
 * Single source of truth for the five scenarios given in the problem
 * statement's "Included Data" section. Both the Vitest suite and the App
 * preview screen read from this file so the fixture data is never
 * duplicated (and can't drift) between "what we test" and "what we show."
 *
 * `expected` (BFS/Dijkstra outcomes) describes data that steps 2-3 will
 * produce and verify against — it is not exercised by anything in step 1,
 * but is defined now so it lives in the same place as the grid it belongs to.
 */

export interface ScenarioExpectedAlgorithmResult {
  status: SearchStatus;
  moves: number | null;
  cost: number | null;
  exploredCount: number;
  path: RowCol[];
}

export interface ScenarioExpectedValidationError {
  code: ValidationErrorCode;
  messageContains: string;
}

export interface Scenario {
  id: string;
  description: string;
  /** Raw grid rows exactly as reproduced in the problem statement. */
  rows: string[];
  /** Present only for scenarios that are expected to validate successfully. */
  expected?: {
    bfs: ScenarioExpectedAlgorithmResult;
    dijkstra: ScenarioExpectedAlgorithmResult;
  };
  /** Present only for scenarios that are expected to fail validation. */
  expectedValidationError?: ScenarioExpectedValidationError;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'weighted_choice',
    description:
      "BFS prefers fewer moves through expensive terrain; Dijkstra prefers a longer low-cost route.",
    rows: ['S9999999G', '111111111', '#########'],
    expected: {
      bfs: {
        status: 'path_found',
        moves: 8,
        cost: 64,
        exploredCount: 16,
        path: [
          [0, 0], [0, 1], [0, 2], [0, 3], [0, 4],
          [0, 5], [0, 6], [0, 7], [0, 8],
        ],
      },
      dijkstra: {
        status: 'path_found',
        moves: 10,
        cost: 10,
        exploredCount: 12,
        path: [
          [0, 0], [1, 0], [1, 1], [1, 2], [1, 3],
          [1, 4], [1, 5], [1, 6], [1, 7], [1, 8], [0, 8],
        ],
      },
    },
  },
  {
    id: 'equal_cost_tie',
    description:
      'Uniform costs provide multiple shortest paths; fixed neighbour ordering selects one deterministically.',
    rows: ['S11', '111', '11G'],
    expected: {
      bfs: {
        status: 'path_found',
        moves: 4,
        cost: 4,
        exploredCount: 9,
        path: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
      },
      dijkstra: {
        status: 'path_found',
        moves: 4,
        cost: 4,
        exploredCount: 9,
        path: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
      },
    },
  },
  {
    id: 'unreachable',
    description: 'A complete wall separates start and goal.',
    rows: ['S1111', '#####', '1111G'],
    expected: {
      bfs: { status: 'unreachable', moves: null, cost: null, exploredCount: 5, path: [] },
      dijkstra: { status: 'unreachable', moves: null, cost: null, exploredCount: 5, path: [] },
    },
  },
  {
    id: 'invalid_multiple_starts',
    description: 'Validation fixture; execution must not begin.',
    rows: ['S1S', '111', '11G'],
    expectedValidationError: { code: 'START_COUNT', messageContains: 'exactly one start' },
  },
  {
    id: 'invalid_symbol',
    description: 'Validation fixture; execution must not begin.',
    rows: ['S1X', '111', '11G'],
    expectedValidationError: { code: 'INVALID_SYMBOL', messageContains: 'allowed symbols' },
  },
];

export function getScenario(id: string): Scenario {
  const scenario = SCENARIOS.find((s) => s.id === id);
  if (!scenario) {
    throw new Error(`Unknown scenario id: "${id}"`);
  }
  return scenario;
}
