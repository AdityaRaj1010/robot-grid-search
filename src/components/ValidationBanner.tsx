import { ValidationError } from '../engine/types';

interface Props {
  error: ValidationError | null;
}

/**
 * Shown only when the current grid fails validation. It surfaces the exact
 * error code and message so the reason execution is blocked is explicit — the
 * contract requires an invalid grid to "prevent execution and show a useful
 * message" rather than silently doing nothing.
 */
export function ValidationBanner({ error }: Props) {
  if (!error) return null;
  return (
    <div className="validation-banner" role="alert">
      <span className="validation-banner__icon" aria-hidden>⛔</span>
      <div className="validation-banner__body">
        <div className="validation-banner__head">
          Grid is invalid — <code>{error.code}</code>
        </div>
        <div className="validation-banner__msg">{error.message}</div>
      </div>
    </div>
  );
}
