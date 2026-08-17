import { useMemo } from 'react';
import { RowCol, SearchResult } from '../engine/types';

interface GridViewProps {
  /** Raw editable rows — the single source of truth for what characters exist. */
  rows: string[];
  /** The precomputed search result, or null when the grid is invalid. */
  result: SearchResult | null;
  /** Current index into `result.trace`. */
  index: number;
  /** Where the robot currently sits (latest explored cell up to `index`). */
  robotCell: RowCol | null;
  /** Called when a cell is clicked (grid editing). */
  onCellClick: (r: number, c: number) => void;
}

const key = (r: number, c: number) => `${r},${c}`;

type Fill = 'idle' | 'frontier' | 'explored' | 'path' | 'blocked';

interface CellVisual {
  char: string;
  kind: 'start' | 'goal' | 'blocked' | 'terrain' | 'other';
  fill: Fill;
  isCurrent: boolean;
  hasRobot: boolean;
  cost: number | null;
}

function kindOf(ch: string): CellVisual['kind'] {
  if (ch === 'S') return 'start';
  if (ch === 'G') return 'goal';
  if (ch === '#') return 'blocked';
  if (ch >= '1' && ch <= '9') return 'terrain';
  return 'other';
}

/**
 * Pure visualization of the grid. Given the raw rows and a trace index it
 * derives every cell's appearance *only* by reading the recorded trace step at
 * that index — it never calls a search. Move the index and the picture changes;
 * the algorithm is never consulted again.
 */
export function GridView({ rows, result, index, robotCell, onCellClick }: GridViewProps) {
  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);

  const visuals = useMemo<CellVisual[][]>(() => {
    const step = result && result.trace[index] ? result.trace[index] : null;
    const exploredSet = new Set(step ? step.exploredSnapshot.map(([r, c]) => key(r, c)) : []);
    const frontierSet = new Set(step ? step.frontierSnapshot.map(([r, c]) => key(r, c)) : []);
    const currentKey = step ? key(step.cell[0], step.cell[1]) : null;

    // Final path only lights up once we've reached the very last step of a
    // successful run — exactly the contract's "overlay the final path only when
    // traceIndex reaches the final step" rule.
    const atEnd = result ? index >= result.trace.length - 1 : false;
    const showPath = atEnd && result?.status === 'path_found';
    const pathSet = new Set(showPath ? result!.path.map(([r, c]) => key(r, c)) : []);

    const robotKey = robotCell ? key(robotCell[0], robotCell[1]) : null;

    return rows.map((row, r) =>
      Array.from({ length: cols }, (_, c) => {
        const char = row[c] ?? ' ';
        const kind = kindOf(char);
        const k = key(r, c);

        let fill: Fill = 'idle';
        if (kind === 'blocked') {
          fill = 'blocked';
        } else if (pathSet.has(k)) {
          fill = 'path';
        } else if (exploredSet.has(k)) {
          fill = 'explored';
        } else if (frontierSet.has(k)) {
          fill = 'frontier';
        }

        return {
          char,
          kind,
          fill,
          isCurrent: currentKey === k && kind !== 'blocked',
          hasRobot: robotKey === k,
          cost: kind === 'terrain' ? Number(char) : null,
        };
      }),
    );
  }, [rows, cols, result, index, robotCell]);

  return (
    <div className="grid" style={{ ['--cols' as string]: cols }} role="grid" aria-label="Search grid">
      {visuals.map((row, r) =>
        row.map((cell, c) => {
          const label =
            cell.kind === 'start'
              ? 'Start'
              : cell.kind === 'goal'
                ? 'Goal'
                : cell.kind === 'blocked'
                  ? 'Blocked'
                  : cell.kind === 'terrain'
                    ? `Terrain cost ${cell.cost}`
                    : `Cell ${cell.char}`;

          return (
            <button
              key={key(r, c)}
              type="button"
              className={[
                'cell',
                `kind-${cell.kind}`,
                `fill-${cell.fill}`,
                cell.isCurrent ? 'is-current' : '',
                cell.hasRobot ? 'has-robot' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={cell.cost ? ({ ['--heat' as string]: (cell.cost - 1) / 8 } as object) : undefined}
              onClick={() => onCellClick(r, c)}
              aria-label={`Row ${r}, column ${c}: ${label}`}
              title={`(${r}, ${c}) · ${label}`}
            >
              <span className="cell__content">
                {cell.hasRobot ? (
                  <span className="cell__robot" aria-hidden>🤖</span>
                ) : cell.kind === 'start' ? (
                  'S'
                ) : cell.kind === 'goal' ? (
                  <span className="cell__goal" aria-hidden>◎</span>
                ) : cell.kind === 'terrain' ? (
                  cell.char
                ) : cell.kind === 'other' ? (
                  <span className="cell__bad">{cell.char}</span>
                ) : (
                  ''
                )}
              </span>
            </button>
          );
        }),
      )}
    </div>
  );
}
