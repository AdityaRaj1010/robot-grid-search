import { SearchResult } from '../engine/types';
import { ScenarioExpectedAlgorithmResult } from '../engine/scenarios';

interface Props {
  result: SearchResult | null;
  /** Expected authoritative result for the active scenario+algorithm, if known. */
  expected: ScenarioExpectedAlgorithmResult | undefined;
  /** True once playback has reached the final step (summary reflects the finished run). */
  finished: boolean;
}

function matchesExpected(result: SearchResult, expected: ScenarioExpectedAlgorithmResult): boolean {
  return (
    result.status === expected.status &&
    result.moves === expected.moves &&
    result.cost === expected.cost &&
    result.exploredCount === expected.exploredCount &&
    JSON.stringify(result.path) === JSON.stringify(expected.path)
  );
}

const fmt = (n: number | null) => (n === null ? '—' : String(n));

/**
 * Final path / cost / explored summary. Updated to the finished run's numbers,
 * and — for the supplied scenarios whose authoritative results are known —
 * a badge asserting the live engine reproduces them exactly.
 */
export function SummaryPanel({ result, expected, finished }: Props) {
  if (!result) {
    return (
      <div className="panel summary">
        <h3 className="panel__title">Result summary</h3>
        <p className="panel__empty">Fix the grid to run a search.</p>
      </div>
    );
  }

  const found = result.status === 'path_found';
  const match = expected ? matchesExpected(result, expected) : null;

  return (
    <div className="panel summary">
      <h3 className="panel__title">Result summary</h3>

      <div className="summary__status-row">
        <span className={`status-badge ${found ? 'ok' : 'bad'}`}>
          {found ? 'Path found' : 'Unreachable'}
        </span>
        {match !== null && (
          <span className={`status-badge ${match ? 'authoritative' : 'bad'}`} title="Compared against the problem statement's authoritative numbers">
            {match ? '✓ matches authoritative' : '✗ differs from expected'}
          </span>
        )}
      </div>

      <dl className="summary__stats">
        <div><dt>Moves</dt><dd>{fmt(result.moves)}</dd></div>
        <div><dt>Total cost</dt><dd>{fmt(result.cost)}</dd></div>
        <div><dt>Explored</dt><dd>{result.exploredCount}</dd></div>
        <div><dt>Path length</dt><dd>{result.path.length || '—'}</dd></div>
      </dl>

      {!finished && found && (
        <p className="summary__hint">Final path highlights when playback reaches the last step.</p>
      )}
      {!found && (
        <p className="summary__hint summary__hint--warn">
          No path exists — {result.exploredCount} cells explored, no cost invented.
        </p>
      )}
    </div>
  );
}
