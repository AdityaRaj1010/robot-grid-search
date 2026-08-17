import { TraceAnimation } from '../hooks/useTraceAnimation';

interface Props {
  anim: TraceAnimation;
  /** Total number of trace steps (0 when the grid is invalid). */
  traceLength: number;
  speedMs: number;
  onSpeedChange: (ms: number) => void;
  /** Whether a runnable result exists. Controls are disabled when false. */
  enabled: boolean;
}

// Higher slider value == faster == smaller interval. We map a 1..100 slider to
// a delay so "drag right to go faster" reads naturally.
const SPEED_MIN_MS = 30;
const SPEED_MAX_MS = 600;
const msToSlider = (ms: number) => Math.round(((SPEED_MAX_MS - ms) / (SPEED_MAX_MS - SPEED_MIN_MS)) * 100);
const sliderToMs = (v: number) => Math.round(SPEED_MAX_MS - (v / 100) * (SPEED_MAX_MS - SPEED_MIN_MS));

/**
 * Step / run / pause / reset transport plus a step scrubber and a speed slider.
 * The speed slider only changes the playback interval — it never touches the
 * recorded trace, so the result is identical at any speed (the contract's
 * optional "adjust speed without changing the recorded result").
 */
export function PlaybackControls({ anim, traceLength, speedMs, onSpeedChange, enabled }: Props) {
  const lastIndex = Math.max(0, traceLength - 1);

  return (
    <div className={`playback ${enabled ? '' : 'is-disabled'}`}>
      <div className="playback__buttons">
        <button type="button" className="tbtn" onClick={anim.reset} disabled={!enabled || anim.atStart} title="Reset to start">
          ⟲ <span>Reset</span>
        </button>
        <button type="button" className="tbtn" onClick={anim.stepBack} disabled={!enabled || anim.atStart} title="Step back">
          ◀ <span>Back</span>
        </button>
        <button
          type="button"
          className="tbtn tbtn--primary"
          onClick={anim.playing ? anim.pause : anim.play}
          disabled={!enabled}
          title={anim.playing ? 'Pause' : 'Run'}
        >
          {anim.playing ? '⏸' : '▶'} <span>{anim.playing ? 'Pause' : anim.atEnd ? 'Replay' : 'Run'}</span>
        </button>
        <button type="button" className="tbtn" onClick={anim.stepForward} disabled={!enabled || anim.atEnd} title="Step forward">
          <span>Step</span> ▶
        </button>
      </div>

      <div className="playback__scrub">
        <input
          type="range"
          min={0}
          max={lastIndex}
          value={anim.index}
          onChange={(e) => anim.goTo(Number(e.target.value))}
          disabled={!enabled}
          aria-label="Trace step"
        />
        <span className="playback__count">
          {enabled ? `${anim.index} / ${lastIndex}` : '— / —'}
        </span>
      </div>

      <div className="playback__speed">
        <span aria-hidden>🐢</span>
        <input
          type="range"
          min={1}
          max={100}
          value={msToSlider(speedMs)}
          onChange={(e) => onSpeedChange(sliderToMs(Number(e.target.value)))}
          aria-label="Playback speed"
        />
        <span aria-hidden>🐇</span>
      </div>
    </div>
  );
}
