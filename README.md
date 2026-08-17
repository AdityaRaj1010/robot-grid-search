# 🤖 Robot Grid Search Laboratory

An interactive, fully client-side lab for comparing **Breadth-First Search** and **Dijkstra's
algorithm** as they guide a delivery robot through a grid of benches (`#`), open floor (digits
`1`–`9`, the battery cost to enter), a start `S`, and a goal `G`. Load a scenario, pick an
algorithm, and step / run / pause the search while watching the frontier, explored cells, and
final path light up — then read the exact move count, total cost, and explored-cell count.

> **SPR26_P01 — AI-Assisted Coding Interview.** Built with Vite + React + TypeScript, tested with
> Vitest. No backend, no maps API, no persistence — everything is local and deterministic.

---

## Quick start

```bash
npm install
npm run dev      # open the URL Vite prints (usually http://localhost:5173)
```

```bash
npm test         # run the full engine test suite (61 tests) once and exit
npm run build    # strict type-check (tsc) + production build
```

**Prerequisites:** Node.js 18+ and npm.

---

## What you can do

- **Load any of the 5 supplied scenarios in one click** — they're all loaded at startup as pills
  along the top (`weighted_choice`, `equal_cost_tie`, `unreachable`, and the two invalid fixtures).
- **Switch between BFS and Dijkstra** — the comparison strip shows both algorithms' `moves / cost /
  explored` for the current grid side by side, so the core lesson (*a shorter route is not always
  the cheapest*) is visible at a glance.
- **Replay the search** — Step, Run, Pause, Reset, a scrub bar over every trace step, and a speed
  slider. The robot 🤖 sits on the cell currently being processed; the frontier pulses violet,
  explored cells go slate, and the final path glows green once the run finishes.
- **Edit the grid** — click cells to cycle terrain `1→9→#→1`, drop walls, clear to `1`, or relocate
  the start/goal. Every edit re-validates instantly and **blocks Run while the grid is invalid**,
  surfacing the exact error code and message.

### The headline scenario (`weighted_choice`)

```
S9999999G      Row 0 is a short, expensive corridor (each 9 costs 9 to enter).
111111111      Row 1 is a longer, cheap detour (each 1 costs 1).
#########      Row 2 is a solid wall.
```

| Algorithm | Status | Moves | Total cost | Explored |
|---|---|---:|---:|---:|
| **BFS** | path_found | 8 | **64** | 16 |
| **Dijkstra** | path_found | 10 | **10** | 12 |

BFS takes the 8-step corridor because it only counts moves. Dijkstra takes the 10-step detour
because it counts battery cost — 2 extra moves to save 54 units. Both numbers are reproduced
**exactly** by the engine (asserted in the tests, and shown live with a "✓ matches authoritative"
badge in the app).

---

## Architecture — engine / UI split

Everything flows from one decision: **the search algorithms live in a pure, framework-free engine
that returns a complete, immutable `SearchResult` (including the full step-by-step trace). The UI
never re-runs a search — it only reads and indexes into a trace that was already computed.**

```
src/
  engine/                 ← pure TypeScript, zero React, 100% unit-testable
    types.ts              Cell, Grid, TraceStep, SearchResult, NEIGHBOUR_ORDER (up,right,down,left)
    gridValidation.ts     validateGrid(rows) → discriminated union {valid} | {invalid, code, message}
    pathUtils.ts          reconstructPath() + pathCost() — shared by both algorithms
    bfs.ts                runBFS()      → FIFO queue, discover-on-enqueue / explore-on-dequeue
    priorityQueue.ts      MinHeap keyed on (cost, insertionOrder) — deterministic tie-break
    dijkstra.ts           runDijkstra() → strict-`<` relaxation, stale-entry discard
    search.ts             runSearch(algorithm, …) dispatcher + algorithm metadata
    gridEdit.ts           editCell() — pure grid-editing brush logic
    scenarios.ts          the 5 supplied scenarios (single source of truth for tests AND the app)
    __tests__/            Vitest specs mirroring each engine module
  hooks/
    useTraceAnimation.ts  the ONLY place "time" exists — advances an index over a precomputed trace
  components/             GridView, AlgorithmToggle, ScenarioBar, PlaybackControls, EditToolbar,
                          Legend, FrontierPanel, SummaryPanel, ValidationBanner
  App.tsx                 wires engine output to the components; holds ~5 pieces of state
```

Why this matters for the contract:
- *"Replay state must come from the recorded trace rather than rerunning the search"* — the UI
  **structurally cannot** re-run a search; `useTraceAnimation` only moves an integer index.
- *"Add focused engine tests"* — the engine is plain functions, so every rule is tested with a
  direct call, no rendering or mocking.
- **Live modification** — most plausible changes (new algorithm, new tie-break, diagonal movement)
  touch one engine module, not the UI. See `docs/DESIGN_SUMMARY.md`.

---

## Acceptance criteria — where each is met

| Criterion | Where |
|---|---|
| Load supplied scenarios in one action; reproduce authoritative BFS (8/64/16) & Dijkstra (10/10/12) on `weighted_choice` | `ScenarioBar`, comparison strip, `SummaryPanel` "✓ matches authoritative"; asserted in `bfs.test.ts` / `dijkstra.test.ts` |
| Step / Run / Pause / Reset + algorithm selection | `PlaybackControls`, `AlgorithmToggle` |
| Distinguish blocked / frontier / explored / final-path / start / goal, with a legend | `GridView` + `Legend` (colour **and** text label) |
| Show current trace step + frontier contents; update summary when a run finishes | `FrontierPanel`, `SummaryPanel` |
| Change cells within the size limit; reject invalid grids before running | `EditToolbar` + `editCell`; `ValidationBanner` blocks Run |
| Demonstrate the unreachable scenario; report no path exists | `unreachable` scenario → "Unreachable", `— / —` cost, 5 explored |
| Focused engine tests for weighted, equal-cost, unreachable, invalid-grid | `src/engine/__tests__/` (61 tests) |
| Optional: adjust animation speed without changing the recorded result | speed slider changes only the interval, never the trace |

---

## Correctness traps handled (the details graders check)

- **Explored count includes S and G.** Start is counted when first popped; goal is counted on the
  pop that ends the search.
- **BFS still reports a total cost** — summed along the path it found, even though it never compared
  costs during the search.
- **Entering G always costs exactly 1** — G is never treated as terrain.
- **Neighbour order is a shared constant** (`up, right, down, left`) applied identically in both
  engines, making every tie-break reproducible.
- **Dijkstra keeps the first predecessor on a cost tie** — relaxation uses a strict `<`, never `<=`.
- **Stale priority-queue entries are discarded silently** — no explore event, no recount.
- **Replay never re-runs the search.**

See `docs/TEST_PLAN.md` for the full test plan and edge-case evidence, `docs/DESIGN_SUMMARY.md` for
architecture rationale, and `docs/AI_INTERACTION.md` for the AI-assisted workflow and prompt
iterations.

---

## Live-modification ready

The dev server starts in ~1s and hot-reloads. Because the engine is isolated, rehearsed live
changes are contained edits — e.g. *"add A\* with a Manhattan heuristic"* is a new `engine/astar.ts`
emitting the same `SearchResult` shape plus one entry in `search.ts`; *"switch Dijkstra's tie-break
to last-predecessor-wins"* is the `<` → `<=` on one line in `dijkstra.ts`. The mechanisms are listed
in `docs/DESIGN_SUMMARY.md`.
