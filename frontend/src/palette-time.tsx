import { useRef, type KeyboardEvent } from "react";
import { Clock3 } from "lucide-react";
import { nudgeLogTime, parseLogTime } from "./lib/log-time";
import { currentTime } from "./lib/time";

type Props = {
  value: string;
  phone: boolean;
  onChange: (time: string) => void;
};

export function PaletteTime({ value, phone, onChange }: Props) {
  const initial = useRef(value);
  const parsed = parseLogTime(value);

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    // cmdk would otherwise move the highlight or choose the current result.
    if (phone && event.key !== "Enter" && event.key !== "Escape") return;

    const field = event.currentTarget;

    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const step = event.shiftKey ? 1 : 15;

      onChange(nudgeLogTime(parsed ?? currentTime(), event.key === "ArrowUp" ? step : -step));
      field.select();
    }

    if (event.key !== "Enter" && event.key !== "Escape") return;
    event.preventDefault();

    if (event.key === "Enter" && !parsed) {
      field.reportValidity();

      return;
    }

    const destination = field.closest('[data-log-palette]')?.querySelector<HTMLInputElement>('[cmdk-input], #palette-amount, #palette-measurement');

    field.blur();

    if (event.key === "Escape") onChange(initial.current);
    destination?.focus();
  }

  return (
    <span className="log-time" onKeyDown={(event) => { if (!event.metaKey && !event.ctrlKey || event.key === "Enter") event.stopPropagation(); }}>
      <label title={phone ? "Change time" : "Type 815 or 08:15 · ↑ ↓ 15 min · Shift ↑ ↓ 1 min"}>
        <Clock3 size={15} aria-hidden />
        <input
          ref={(field) => { field?.setCustomValidity(parsed ? "" : "Enter a time like 08:15."); }}
          id="palette-time"
          aria-label="Log time"
          aria-keyshortcuts="Alt+T"
          type={phone ? "time" : "text"}
          autoComplete="off"
          value={phone ? parsed ?? "" : value}
          placeholder="HH:MM"
          required
          aria-invalid={!parsed}
          onFocus={(event) => {
            initial.current = value;

            if (!phone) event.currentTarget.select();
          }}
          onBlur={() => { if (parsed) onChange(parsed); }}
          onKeyDown={keyDown}
          onChange={(event) => onChange(event.target.value)}
        />
      </label>
      <button type="button" onClick={() => onChange(currentTime())}>Now</button>
      {!parsed && <span role="alert">Use 08:15</span>}
    </span>
  );
}
