import { useCallback, useEffect, useState } from 'react';

export interface TraceAnimation {
  /** Current index into the trace array. */
  index: number;
  playing: boolean;
  atStart: boolean;
  atEnd: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  /** Advance one trace step (pauses playback). */
  stepForward: () => void;
  /** Go back one trace step (pauses playback). */
  stepBack: () => void;
  /** Return to the first step (pauses playback). */
  reset: () => void;
  /** Jump to a specific step (pauses playback) — used by the scrubber. */
  goTo: (i: number) => void;
}

interface Options {
  /** Number of steps in the current trace (0 when there is no runnable result). */
  length: number;
  /** Delay between auto-advances while playing, in milliseconds. */
  speedMs: number;
  /**
   * Changes whenever the underlying result changes (new grid / algorithm).
   * When it changes, playback resets to the first step and pauses — so a new
   * search never continues an old animation.
   */
  resetKey: string;
}

/**
 * Interval-driven playback over an already-computed trace array.
 *
 * This hook is the ONLY place "time" exists in the application. It never calls
 * a search algorithm and never touches grid data — it purely advances an index
 * that the view uses to read into a precomputed trace. That is what keeps the
 * contract's "replay never re-runs the search" guarantee structurally true:
 * there is nothing here that *could* re-run a search.
 */
export function useTraceAnimation({ length, speedMs, resetKey }: Options): TraceAnimation {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const lastIndex = Math.max(0, length - 1);

  // A new result (grid or algorithm changed) rewinds and pauses.
  useEffect(() => {
    setIndex(0);
    setPlaying(false);
  }, [resetKey]);

  // The playback clock: while playing, advance one step every `speedMs`.
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setIndex((i) => Math.min(i + 1, lastIndex));
    }, speedMs);
    return () => clearInterval(id);
  }, [playing, speedMs, lastIndex]);

  // Auto-stop the moment we reach the final step.
  useEffect(() => {
    if (index >= lastIndex) setPlaying(false);
  }, [index, lastIndex]);

  const play = useCallback(() => {
    // Pressing play after the run finished restarts from the beginning.
    setIndex((i) => (i >= lastIndex ? 0 : i));
    setPlaying(true);
  }, [lastIndex]);

  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => setPlaying((p) => !p), []);

  const stepForward = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(i + 1, lastIndex));
  }, [lastIndex]);

  const stepBack = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);

  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);

  const goTo = useCallback(
    (i: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(i, lastIndex)));
    },
    [lastIndex],
  );

  return {
    index,
    playing,
    atStart: index <= 0,
    atEnd: index >= lastIndex,
    play,
    pause,
    toggle,
    stepForward,
    stepBack,
    reset,
    goTo,
  };
}
