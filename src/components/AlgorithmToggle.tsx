import { AlgorithmId } from '../engine/types';
import { ALGORITHMS } from '../engine/search';

interface Props {
  value: AlgorithmId;
  onChange: (id: AlgorithmId) => void;
}

/** Segmented BFS / Dijkstra selector with a one-line explanation of the active choice. */
export function AlgorithmToggle({ value, onChange }: Props) {
  const active = ALGORITHMS.find((a) => a.id === value)!;
  return (
    <div className="algo-toggle">
      <div className="segmented" role="tablist" aria-label="Algorithm">
        {ALGORITHMS.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={a.id === value}
            className={`segmented__btn ${a.id === value ? 'is-active' : ''}`}
            onClick={() => onChange(a.id)}
          >
            {a.id === 'BFS' ? 'BFS' : 'Dijkstra'}
          </button>
        ))}
      </div>
      <p className="algo-toggle__blurb">
        <strong>{active.label}.</strong> {active.blurb}
      </p>
    </div>
  );
}
