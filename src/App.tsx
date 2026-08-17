import { useCallback, useMemo, useState } from 'react';
import { validateGrid } from './engine/gridValidation';
import { runSearch } from './engine/search';
import { getScenario, SCENARIOS } from './engine/scenarios';
import { AlgorithmId, RowCol } from './engine/types';
import { Brush, editCell } from './engine/gridEdit';
import { useTraceAnimation } from './hooks/useTraceAnimation';
import { GridView } from './components/GridView';
import { AlgorithmToggle } from './components/AlgorithmToggle';
import { ScenarioBar } from './components/ScenarioBar';
import { PlaybackControls } from './components/PlaybackControls';
import { EditToolbar } from './components/EditToolbar';
import { Legend } from './components/Legend';
import { FrontierPanel } from './components/FrontierPanel';
import { SummaryPanel } from './components/SummaryPanel';
import { ValidationBanner } from './components/ValidationBanner';

const START_SCENARIO = 'weighted_choice';

export default function App() {
  const [rows, setRows] = useState<string[]>(() => getScenario(START_SCENARIO).rows.slice());
  const [activeScenarioId, setActiveScenarioId] = useState<string>(START_SCENARIO);
  const [algorithm, setAlgorithm] = useState<AlgorithmId>('BFS');
  const [brush, setBrush] = useState<Brush>('cycle');
  const [speedMs, setSpeedMs] = useState<number>(150);

  // Validate on every edit. This is the single gate: a grid must validate
  // before any search runs.
  const validation = useMemo(() => validateGrid(rows), [rows]);

  // Compute BOTH algorithms' results once per valid grid. The active result is
  // just an index into this — and it lets the comparison strip show BFS and
  // Dijkstra side by side for the same grid, which is the whole point of the lab.
  const comparison = useMemo(() => {
    if (!validation.valid) return null;
    return {
      BFS: runSearch('BFS', validation.grid, validation.start, validation.goal),
      DIJKSTRA: runSearch('DIJKSTRA', validation.grid, validation.start, validation.goal),
    };
  }, [validation]);

  const result = comparison ? comparison[algorithm] : null;
  const traceLength = result ? result.trace.length : 0;

  // A new grid or algorithm produces a new resetKey, which rewinds playback.
  const resetKey = `${algorithm}::${rows.join('/')}`;
  const anim = useTraceAnimation({ length: traceLength, speedMs, resetKey });

  // Robot position at each trace index = the latest cell that has been explored
  // up to and including that step (it starts sitting on S).
  const robotByIndex = useMemo<RowCol[] | null>(() => {
    if (!result || !validation.valid) return null;
    const arr: RowCol[] = [];
    let last: RowCol = validation.start;
    for (const step of result.trace) {
      if (step.type === 'explore') last = step.cell;
      arr.push(last);
    }
    return arr;
  }, [result, validation]);

  const robotCell =
    robotByIndex && robotByIndex.length > 0
      ? robotByIndex[Math.min(anim.index, robotByIndex.length - 1)]
      : validation.valid
        ? validation.start
        : null;

  const activeScenario = SCENARIOS.find((s) => s.id === activeScenarioId);
  const expectedForAlgo = activeScenario?.expected
    ? algorithm === 'BFS'
      ? activeScenario.expected.bfs
      : activeScenario.expected.dijkstra
    : undefined;

  const cols = rows.reduce((m, r) => Math.max(m, r.length), 0);

  const loadScenario = useCallback((id: string) => {
    setRows(getScenario(id).rows.slice());
    setActiveScenarioId(id);
  }, []);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      setRows((prev) => {
        const next = editCell(prev, r, c, brush);
        if (next !== prev) setActiveScenarioId('custom');
        return next;
      });
    },
    [brush],
  );

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__brand">
          <span className="topbar__logo" aria-hidden>🤖</span>
          <div>
            <h1 className="topbar__title">Robot Grid Search Laboratory</h1>
            <p className="topbar__sub">
              BFS vs. Dijkstra · deterministic replay · <span>SPR26_P01</span>
            </p>
          </div>
        </div>
      </header>

      <ScenarioBar activeId={activeScenarioId} onLoad={loadScenario} />
      {activeScenario && <p className="scenario-desc">{activeScenario.description}</p>}

      <div className="layout">
        {/* ---- Stage: grid + comparison + controls ---- */}
        <section className="stage">
          <ValidationBanner error={validation.valid ? null : validation.error} />

          {comparison && (
            <div className="compare">
              {(['BFS', 'DIJKSTRA'] as AlgorithmId[]).map((id) => {
                const r = comparison[id];
                const active = id === algorithm;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`compare__card ${active ? 'is-active' : ''}`}
                    onClick={() => setAlgorithm(id)}
                  >
                    <span className="compare__name">{id === 'BFS' ? 'BFS' : 'Dijkstra'}</span>
                    <span className="compare__nums">
                      <span><b>{r.moves ?? '—'}</b> moves</span>
                      <span><b>{r.cost ?? '—'}</b> cost</span>
                      <span><b>{r.exploredCount}</b> explored</span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="stage__grid">
            <GridView
              rows={rows}
              result={result}
              index={anim.index}
              robotCell={robotCell}
              onCellClick={handleCellClick}
            />
          </div>

          <PlaybackControls
            anim={anim}
            traceLength={traceLength}
            speedMs={speedMs}
            onSpeedChange={setSpeedMs}
            enabled={!!result}
          />

          <EditToolbar brush={brush} onBrushChange={setBrush} rows={rows.length} cols={cols} />
        </section>

        {/* ---- Sidebar: algorithm + panels ---- */}
        <aside className="sidebar">
          <div className="panel">
            <h3 className="panel__title">Algorithm</h3>
            <AlgorithmToggle value={algorithm} onChange={setAlgorithm} />
          </div>
          <SummaryPanel result={result} expected={expectedForAlgo} finished={anim.atEnd} />
          <FrontierPanel result={result} index={anim.index} />
          <Legend />
        </aside>
      </div>
    </div>
  );
}
