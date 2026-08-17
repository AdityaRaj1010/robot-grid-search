import { Brush, BRUSHES } from '../engine/gridEdit';

interface Props {
  brush: Brush;
  onBrushChange: (b: Brush) => void;
  rows: number;
  cols: number;
}

/**
 * The grid editor's brush palette. Picking a brush changes what a cell click
 * does; the actual mutation lives in the pure `editCell` helper. After any edit
 * the grid is re-validated and Run is blocked while it is invalid.
 */
export function EditToolbar({ brush, onBrushChange, rows, cols }: Props) {
  const active = BRUSHES.find((b) => b.id === brush)!;
  return (
    <div className="edit-toolbar">
      <div className="edit-toolbar__row">
        <span className="edit-toolbar__label">Edit grid</span>
        <span className="edit-toolbar__dims">{rows} × {cols}</span>
      </div>
      <div className="brushes" role="group" aria-label="Edit brush">
        {BRUSHES.map((b) => (
          <button
            key={b.id}
            type="button"
            className={`brush ${b.id === brush ? 'is-active' : ''}`}
            onClick={() => onBrushChange(b.id)}
            title={b.hint}
          >
            {b.label}
          </button>
        ))}
      </div>
      <p className="edit-toolbar__hint">
        Click a cell — <em>{active.hint}</em>.
      </p>
    </div>
  );
}
