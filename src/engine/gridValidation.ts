import {
  ALLOWED_SYMBOLS,
  Cell,
  CellKind,
  Grid,
  MAX_GRID_DIMENSION,
  MIN_GRID_DIMENSION,
  RowCol,
  ValidationResult,
} from './types';

type ValidationErrorCode =
  | 'INVALID_DIMENSIONS'
  | 'RAGGED_ROWS'
  | 'INVALID_SYMBOL'
  | 'START_COUNT'
  | 'GOAL_COUNT';

function invalid(code: ValidationErrorCode, message: string): { valid: false; error: { code: ValidationErrorCode; message: string } } {
  return { valid: false, error: { code, message } };
}

function symbolToKind(symbol: string): CellKind {
  if (symbol === 'S') return 'start';
  if (symbol === 'G') return 'goal';
  if (symbol === '#') return 'blocked';
  return 'terrain';
}

function symbolToCost(symbol: string): number {
  if (symbol === 'S') return 0;
  if (symbol === 'G') return 1;
  if (symbol === '#') return 0; // unused: blocked cells are never entered
  return Number(symbol); // '1'-'9'
}

/**
 * Validates a raw grid (one string per row) against the contract:
 *  - 2-20 rows, 2-20 columns, every row the same length
 *  - only S, G, #, and digits 1-9 are allowed symbols
 *  - exactly one S and exactly one G
 *
 * Checks run in a fixed order (dimensions -> shape -> symbols -> markers) so
 * that a grid with multiple problems always reports the same, deterministic
 * first error.
 *
 * On success, returns the fully typed Grid plus the resolved start/goal
 * coordinates so downstream code (the future BFS/Dijkstra engines) never has
 * to re-scan the grid to find them.
 */
export function validateGrid(rows: string[]): ValidationResult {
  if (!rows || rows.length === 0) {
    return invalid(
      'INVALID_DIMENSIONS',
      `Grid must contain between ${MIN_GRID_DIMENSION} and ${MAX_GRID_DIMENSION} rows; received 0 rows.`,
    );
  }

  const rowCount = rows.length;
  const colCount = rows[0].length;

  const raggedIndex = rows.findIndex((row) => row.length !== colCount);
  if (raggedIndex !== -1) {
    return invalid(
      'RAGGED_ROWS',
      `All rows must have the same number of columns. Row 0 has ${colCount} columns but row ${raggedIndex} has ${rows[raggedIndex].length}.`,
    );
  }

  if (
    rowCount < MIN_GRID_DIMENSION ||
    rowCount > MAX_GRID_DIMENSION ||
    colCount < MIN_GRID_DIMENSION ||
    colCount > MAX_GRID_DIMENSION
  ) {
    return invalid(
      'INVALID_DIMENSIONS',
      `Grid dimensions must be between ${MIN_GRID_DIMENSION} and ${MAX_GRID_DIMENSION} rows and columns; received ${rowCount} rows and ${colCount} columns.`,
    );
  }

  for (let r = 0; r < rowCount; r++) {
    for (let c = 0; c < colCount; c++) {
      const symbol = rows[r][c];
      if (!ALLOWED_SYMBOLS.has(symbol)) {
        return invalid(
          'INVALID_SYMBOL',
          `Grid contains a symbol outside the allowed symbols (S, G, #, 1-9): found "${symbol}" at row ${r}, col ${c}.`,
        );
      }
    }
  }

  let startCount = 0;
  let goalCount = 0;
  let start: RowCol | null = null;
  let goal: RowCol | null = null;

  for (let r = 0; r < rowCount; r++) {
    for (let c = 0; c < colCount; c++) {
      const symbol = rows[r][c];
      if (symbol === 'S') {
        startCount++;
        start = [r, c];
      } else if (symbol === 'G') {
        goalCount++;
        goal = [r, c];
      }
    }
  }

  if (startCount !== 1) {
    return invalid(
      'START_COUNT',
      `Grid must contain exactly one start cell (S); found ${startCount}.`,
    );
  }

  if (goalCount !== 1) {
    return invalid(
      'GOAL_COUNT',
      `Grid must contain exactly one goal cell (G); found ${goalCount}.`,
    );
  }

  const grid: Grid = [];
  for (let r = 0; r < rowCount; r++) {
    const gridRow: Cell[] = [];
    for (let c = 0; c < colCount; c++) {
      const symbol = rows[r][c];
      gridRow.push({
        row: r,
        col: c,
        kind: symbolToKind(symbol),
        cost: symbolToCost(symbol),
        symbol,
      });
    }
    grid.push(gridRow);
  }

  return {
    valid: true,
    grid,
    rows: rowCount,
    cols: colCount,
    // start/goal are guaranteed non-null here: startCount === 1 and goalCount === 1
    start: start as RowCol,
    goal: goal as RowCol,
  };
}
