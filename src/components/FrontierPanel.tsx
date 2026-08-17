import { SearchResult } from '../engine/types';

interface Props {
  result: SearchResult | null;
  index: number;
}

/**
 * Live view of the current trace step: what just happened (a discover or an
 * explore, and on which cell), the frontier contents right now, and how many
 * cells have been explored so far.
 */
export function FrontierPanel({ result, index }: Props) {
  const step = result && result.trace[index] ? result.trace[index] : null;

  return (
    <div className="panel frontier">
      <h3 className="panel__title">Frontier &amp; step</h3>

      {!step ? (
        <p className="panel__empty">Run a valid grid to see the frontier evolve.</p>
      ) : (
        <>
          <div className="frontier__event">
            <span className={`event-tag event-${step.type}`}>{step.type}</span>
            <span className="frontier__cell">
              cell ({step.cell[0]}, {step.cell[1]})
            </span>
          </div>

          <div className="frontier__meta">
            <span>step {index} / {result!.trace.length - 1}</span>
            <span>explored {step.exploredSnapshot.length}</span>
          </div>

          <div className="frontier__chips-label">
            Frontier ({step.frontierSnapshot.length})
          </div>
          <div className="frontier__chips">
            {step.frontierSnapshot.length === 0 ? (
              <span className="panel__empty">empty</span>
            ) : (
              step.frontierSnapshot.map(([r, c]) => (
                <span key={`${r},${c}`} className="chip">{r},{c}</span>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
