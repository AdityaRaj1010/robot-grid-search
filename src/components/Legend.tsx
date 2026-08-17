/**
 * Static legend pairing every visual state with a text label (never colour
 * alone), so the grid is readable without relying on colour perception.
 */
const ITEMS: { swatch: string; label: string; note: string }[] = [
  { swatch: 'lg-start', label: 'Start (S)', note: 'entered cost 0' },
  { swatch: 'lg-goal', label: 'Goal (G)', note: 'entered cost 1' },
  { swatch: 'lg-blocked', label: 'Blocked (#)', note: 'never entered' },
  { swatch: 'lg-terrain', label: 'Terrain 1–9', note: 'entered cost = digit' },
  { swatch: 'lg-frontier', label: 'Frontier', note: 'discovered, waiting' },
  { swatch: 'lg-explored', label: 'Explored', note: 'removed & processed' },
  { swatch: 'lg-path', label: 'Final path', note: 'shown when run ends' },
  { swatch: 'lg-robot', label: '🤖 Robot', note: 'cell being processed' },
];

export function Legend() {
  return (
    <div className="panel legend">
      <h3 className="panel__title">Legend</h3>
      <ul className="legend__list">
        {ITEMS.map((it) => (
          <li key={it.label} className="legend__item">
            <span className={`legend__swatch ${it.swatch}`} aria-hidden />
            <span className="legend__text">
              <span className="legend__label">{it.label}</span>
              <span className="legend__note">{it.note}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
