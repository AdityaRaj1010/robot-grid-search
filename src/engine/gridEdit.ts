/**
 * The editing brushes the grid editor exposes. Kept as pure data + a pure
 * transform so cell editing can be unit tested without rendering anything.
 */
export type Brush = 'cycle' | 'wall' | 'clear' | 'start' | 'goal';

export const BRUSHES: { id: Brush; label: string; hint: string }[] = [
  { id: 'cycle', label: 'Cycle', hint: 'terrain 1→9 → wall → 1' },
  { id: 'wall', label: 'Wall #', hint: 'block the cell' },
  { id: 'clear', label: 'Clear 1', hint: 'cheapest terrain' },
  { id: 'start', label: 'Move S', hint: 'relocate the start' },
  { id: 'goal', label: 'Move G', hint: 'relocate the goal' },
];

const isDigit = (ch: string) => ch >= '1' && ch <= '9';

function withChar(row: string, col: number, ch: string): string {
  return row.slice(0, col) + ch + row.slice(col + 1);
}

/** Replace every occurrence of `marker` with plain terrain `1`. */
function clearMarker(rows: string[], marker: 'S' | 'G'): string[] {
  return rows.map((row) => row.split('').map((ch) => (ch === marker ? '1' : ch)).join(''));
}

/**
 * Applies a brush to one cell and returns a NEW rows array (never mutates the
 * input). All of the grid editor's mutation logic lives here so the component
 * stays a thin click handler and the rules are directly testable.
 *
 * Rules:
 *  - `cycle`  advances terrain 1→…→9→#→1; any invalid/foreign char becomes 1.
 *             Start/goal cells are left untouched (use the Move brushes).
 *  - `wall`   sets `#`; `clear` sets `1`. Both leave start/goal untouched.
 *  - `start`  relocates S to the clicked cell (old S becomes plain terrain `1`).
 *             No-op if the clicked cell is the goal, to avoid destroying G.
 *  - `goal`   relocates G symmetrically. No-op if the clicked cell is the start.
 */
export function editCell(rows: string[], r: number, c: number, brush: Brush): string[] {
  const current = rows[r][c];

  if (brush === 'start' || brush === 'goal') {
    const marker = brush === 'start' ? 'S' : 'G';
    const other = brush === 'start' ? 'G' : 'S';
    if (current === other) return rows; // never overwrite the opposite marker

    // Remove EVERY existing occurrence of this marker, then place exactly one at
    // the clicked cell. Collapsing duplicates is what lets the editor repair the
    // multiple-starts fixture: "Move S" onto any cell yields exactly one start.
    const next = clearMarker(rows, marker);
    next[r] = withChar(next[r], c, marker);
    return next;
  }

  // Non-marker brushes never disturb S / G.
  if (current === 'S' || current === 'G') return rows;

  let nextChar: string;
  if (brush === 'wall') {
    nextChar = '#';
  } else if (brush === 'clear') {
    nextChar = '1';
  } else {
    // cycle
    if (isDigit(current)) {
      nextChar = current === '9' ? '#' : String(Number(current) + 1);
    } else if (current === '#') {
      nextChar = '1';
    } else {
      // foreign / invalid symbol -> normalise to cheapest terrain (also the
      // way to repair the invalid_symbol fixture by clicking its bad cell)
      nextChar = '1';
    }
  }

  const next = rows.slice();
  next[r] = withChar(next[r], c, nextChar);
  return next;
}
