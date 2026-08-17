/**
 * Domain model for the Robot Grid Search Laboratory.
 *
 * These types are the contract shared by the grid validator (this step), the
 * BFS/Dijkstra engines (steps 2-3), and the UI (step 4). Nothing in here
 * depends on React or any other framework — the whole `engine/` folder is
 * plain TypeScript so it can be unit tested with direct function calls.
 */

/** What a cell represents, independent of its raw source character. */
export type CellKind = 'start' | 'goal' | 'blocked' | 'terrain';

export interface Cell {
  row: number;
  col: number;
  kind: CellKind;
  /**
   * Cost to ENTER this cell (not to leave it).
   * - start  -> 0
   * - goal   -> 1
   * - terrain -> the digit's integer value (1-9)
   * - blocked -> 0 (never enterable; the value is unused by the algorithms)
   */
  cost: number;
  /** Raw source character ('S', 'G', '#', or '1'-'9'), kept for display. */
  symbol: string;
}

export type Grid = Cell[][];

export type RowCol = [row: number, col: number];

/**
 * The fixed neighbour exploration order mandated by the contract. Both BFS
 * and Dijkstra (steps 2-3) must generate neighbours in exactly this order so
 * that every tie-break in the fixtures is reproducible.
 */
export const NEIGHBOUR_ORDER: ReadonlyArray<{ dRow: number; dCol: number; label: string }> = [
  { dRow: -1, dCol: 0, label: 'up' },
  { dRow: 0, dCol: 1, label: 'right' },
  { dRow: 1, dCol: 0, label: 'down' },
  { dRow: 0, dCol: -1, label: 'left' },
];

export const MIN_GRID_DIMENSION = 2;
export const MAX_GRID_DIMENSION = 20;

/** Symbols allowed in a raw grid row string. */
export const ALLOWED_SYMBOLS = new Set(['S', 'G', '#', '1', '2', '3', '4', '5', '6', '7', '8', '9']);

export type ValidationErrorCode =
  | 'INVALID_DIMENSIONS'
  | 'RAGGED_ROWS'
  | 'INVALID_SYMBOL'
  | 'START_COUNT'
  | 'GOAL_COUNT';

export interface ValidationError {
  code: ValidationErrorCode;
  message: string;
}

export interface ValidGridResult {
  valid: true;
  grid: Grid;
  rows: number;
  cols: number;
  start: RowCol;
  goal: RowCol;
}

export interface InvalidGridResult {
  valid: false;
  error: ValidationError;
}

/** Discriminated union — callers must check `.valid` before reading `.grid` or `.error`. */
export type ValidationResult = ValidGridResult | InvalidGridResult;

// ---------------------------------------------------------------------------
// Forward declarations for steps 2-3 (BFS / Dijkstra).
// Declared now so `scenarios.ts` can describe expected algorithm results as
// data in this step, even though nothing produces a SearchResult yet.
// ---------------------------------------------------------------------------

export type AlgorithmId = 'BFS' | 'DIJKSTRA';

export type SearchStatus = 'path_found' | 'unreachable';

export type TraceEventType = 'discover' | 'explore';

export interface TraceStep {
  index: number;
  type: TraceEventType;
  cell: RowCol;
  /** Cells currently in the frontier immediately after this event. */
  frontierSnapshot: RowCol[];
  /** Cells explored so far (inclusive of this event, if it's an 'explore'). */
  exploredSnapshot: RowCol[];
}

export interface SearchResult {
  algorithm: AlgorithmId;
  status: SearchStatus;
  /** Ordered path including S and G. Empty when unreachable. */
  path: RowCol[];
  moves: number | null;
  cost: number | null;
  exploredCount: number;
  trace: TraceStep[];
}
