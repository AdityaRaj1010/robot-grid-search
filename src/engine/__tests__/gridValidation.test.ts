import { describe, expect, it } from 'vitest';
import { validateGrid } from '../gridValidation';
import { SCENARIOS, getScenario } from '../scenarios';

describe('validateGrid — scenario fixtures', () => {
  it('accepts weighted_choice and resolves start/goal/dimensions correctly', () => {
    const result = validateGrid(getScenario('weighted_choice').rows);
    expect(result.valid).toBe(true);
    if (!result.valid) return; // type narrowing for TS
    expect(result.rows).toBe(3);
    expect(result.cols).toBe(9);
    expect(result.start).toEqual([0, 0]);
    expect(result.goal).toEqual([0, 8]);
  });

  it('accepts equal_cost_tie', () => {
    const result = validateGrid(getScenario('equal_cost_tie').rows);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.rows).toBe(3);
    expect(result.cols).toBe(3);
    expect(result.start).toEqual([0, 0]);
    expect(result.goal).toEqual([2, 2]);
  });

  it('accepts unreachable (validation only cares about shape, not connectivity)', () => {
    const result = validateGrid(getScenario('unreachable').rows);
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.rows).toBe(3);
    expect(result.cols).toBe(5);
    expect(result.start).toEqual([0, 0]);
    expect(result.goal).toEqual([2, 4]);
  });

  it('rejects invalid_multiple_starts with START_COUNT', () => {
    const result = validateGrid(getScenario('invalid_multiple_starts').rows);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('START_COUNT');
    expect(result.error.message).toContain('exactly one start');
  });

  it('rejects invalid_symbol with INVALID_SYMBOL', () => {
    const result = validateGrid(getScenario('invalid_symbol').rows);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_SYMBOL');
    expect(result.error.message).toContain('allowed symbols');
  });

  it('every scenario in the fixture file is internally consistent (valid XOR has a validation error expectation)', () => {
    for (const scenario of SCENARIOS) {
      const hasExpected = scenario.expected !== undefined;
      const hasExpectedError = scenario.expectedValidationError !== undefined;
      expect(hasExpected !== hasExpectedError).toBe(true);

      const result = validateGrid(scenario.rows);
      if (hasExpected) {
        expect(result.valid).toBe(true);
      } else {
        expect(result.valid).toBe(false);
        if (!result.valid) {
          expect(result.error.code).toBe(scenario.expectedValidationError!.code);
          expect(result.error.message).toContain(scenario.expectedValidationError!.messageContains);
        }
      }
    }
  });
});

describe('validateGrid — cell typing correctness', () => {
  it('assigns correct kind and cost per symbol', () => {
    const result = validateGrid(['S9G', '1#1']);
    expect(result.valid).toBe(true);
    if (!result.valid) return;

    const [row0, row1] = result.grid;
    expect(row0[0]).toMatchObject({ kind: 'start', cost: 0, symbol: 'S' });
    expect(row0[1]).toMatchObject({ kind: 'terrain', cost: 9, symbol: '9' });
    expect(row0[2]).toMatchObject({ kind: 'goal', cost: 1, symbol: 'G' });
    expect(row1[0]).toMatchObject({ kind: 'terrain', cost: 1, symbol: '1' });
    expect(row1[1]).toMatchObject({ kind: 'blocked', symbol: '#' });
  });

  it('stamps every cell with its own row/col coordinates', () => {
    const result = validateGrid(['S1', '1G']);
    expect(result.valid).toBe(true);
    if (!result.valid) return;

    expect(result.grid[0][0]).toMatchObject({ row: 0, col: 0 });
    expect(result.grid[0][1]).toMatchObject({ row: 0, col: 1 });
    expect(result.grid[1][0]).toMatchObject({ row: 1, col: 0 });
    expect(result.grid[1][1]).toMatchObject({ row: 1, col: 1 });
  });
});

describe('validateGrid — dimension and shape edge cases', () => {
  it('rejects an empty grid', () => {
    const result = validateGrid([]);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_DIMENSIONS');
  });

  it('rejects a grid with only 1 row (below the 2-row minimum)', () => {
    const result = validateGrid(['SG']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_DIMENSIONS');
  });

  it('rejects a grid with only 1 column (below the 2-column minimum)', () => {
    const result = validateGrid(['S', 'G']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_DIMENSIONS');
  });

  it('rejects a grid with more than 20 rows', () => {
    const rows = Array.from({ length: 21 }, () => '11');
    rows[0] = 'S1';
    rows[20] = 'G1';
    const result = validateGrid(rows);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_DIMENSIONS');
  });

  it('rejects a grid with more than 20 columns', () => {
    const row = 'S' + '1'.repeat(19) + 'G'; // 21 columns
    const result = validateGrid([row, row]);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_DIMENSIONS');
  });

  it('accepts a grid at exactly the 20x20 upper bound', () => {
    const rows = Array.from({ length: 20 }, () => '1'.repeat(20));
    rows[0] = 'S' + '1'.repeat(19);
    rows[19] = '1'.repeat(19) + 'G';
    const result = validateGrid(rows);
    expect(result.valid).toBe(true);
  });

  it('accepts a grid at exactly the 2x2 lower bound', () => {
    const result = validateGrid(['SG', '11']);
    expect(result.valid).toBe(true);
  });

  it('rejects ragged rows (inconsistent column counts) before checking dimensions', () => {
    const result = validateGrid(['S1G', '11']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('RAGGED_ROWS');
  });
});

describe('validateGrid — marker count edge cases', () => {
  it('rejects a grid with zero start cells', () => {
    const result = validateGrid(['111', '11G']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('START_COUNT');
    expect(result.error.message).toContain('exactly one start');
  });

  it('rejects a grid with zero goal cells', () => {
    const result = validateGrid(['S11', '111']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('GOAL_COUNT');
  });

  it('rejects a grid with multiple goal cells', () => {
    const result = validateGrid(['S1G', '11G']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('GOAL_COUNT');
  });

  it('reports INVALID_SYMBOL before marker counts when both problems are present', () => {
    // Two starts AND an invalid symbol -> symbol check runs first (fixed check order).
    const result = validateGrid(['S1S', '1X1', '11G']);
    expect(result.valid).toBe(false);
    if (result.valid) return;
    expect(result.error.code).toBe('INVALID_SYMBOL');
  });
});
