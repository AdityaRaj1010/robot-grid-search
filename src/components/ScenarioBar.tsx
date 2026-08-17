import { SCENARIOS } from '../engine/scenarios';

interface Props {
  activeId: string; // scenario id, or 'custom'
  onLoad: (id: string) => void;
}

/**
 * The five supplied scenarios, all loaded up-front (satisfying "load the
 * supplied scenarios in one action"). Each pill swaps the editable grid to that
 * scenario. Editing a grid switches the active pill to "custom".
 */
export function ScenarioBar({ activeId, onLoad }: Props) {
  return (
    <div className="scenario-bar">
      <div className="scenario-bar__label">Scenarios <span>· all 5 loaded</span></div>
      <div className="scenario-bar__pills">
        {SCENARIOS.map((s) => {
          const invalid = s.expectedValidationError !== undefined;
          return (
            <button
              key={s.id}
              type="button"
              className={`pill ${activeId === s.id ? 'is-active' : ''} ${invalid ? 'is-invalid-fixture' : ''}`}
              onClick={() => onLoad(s.id)}
              title={s.description}
            >
              {s.id}
              {invalid && <span className="pill__tag">invalid</span>}
            </button>
          );
        })}
        {activeId === 'custom' && <span className="pill is-active is-custom">custom</span>}
      </div>
    </div>
  );
}
