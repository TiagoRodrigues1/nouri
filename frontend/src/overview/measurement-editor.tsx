import * as stylex from "@stylexjs/stylex";
import { useState, type FormEvent } from "react";
import { styles } from "../form-styles";
import { Button } from "../components/ui/button";
import { InlinePanel } from "../inline-panel";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { TimePicker } from "../components/ui/time-picker";
import { measurementLabels } from "../overview-dialogs";
import { currentTime, entryTime, occurredAt, timeZone } from "../lib/time";
import type { Measurement } from "../lib/api";
import { measurementLimits, type MeasurementInput } from "../../../src/measurements/contract";

export function MeasurementEditor({ entry, pending, onSave, onClose }: {
  entry: Measurement;
  pending: boolean;
  onSave: (input: MeasurementInput) => void;
  onClose: () => void;
}) {
  return (
    <InlinePanel title={`Edit ${measurementLabels[entry.kind].name.toLowerCase()}`} onClose={onClose}>
      <EditMeasurementForm key={entry.revision} entry={entry} pending={pending} onSave={onSave} onCancel={onClose} />
    </InlinePanel>
  );
}

function EditMeasurementForm({ entry, pending, onSave, onCancel }: { entry: Measurement; pending: boolean; onSave: (input: MeasurementInput) => void; onCancel: () => void }) {
  const [time, setTime] = useState(() => entryTime(entry));
  const [value, setValue] = useState(() => String(entry.value));
  const { name, unit } = measurementLabels[entry.kind];
  const limits = measurementLimits[entry.kind];

  // An unchanged time keeps the recorded instant and zone. A new time is read on the entry's own day, in this browser's zone.
  // The browser checks the range before this runs.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const when = time === entryTime(entry)
      ? { occurredAt: entry.occurredAt, timeZone: entry.timeZone }
      : { occurredAt: occurredAt(entry.localDate, time), timeZone };

    onSave({ ...when, kind: entry.kind, value: Number(value) });
  }

  return (
    <form {...stylex.props(styles.formStack)} onSubmit={submit}>
      <div>
        <Label {...stylex.props(styles.formLabel)} htmlFor="edit-measurement-time">Time measured</Label>
        <TimePicker id="edit-measurement-time" value={time} onChange={setTime} onNow={() => setTime(currentTime())} />
      </div>
      <div>
        <Label {...stylex.props(styles.formLabel)} htmlFor="edit-measurement-value">{name} in {unit}</Label>
        {/* Any step, so a value logged more precisely elsewhere can be saved unchanged. */}
        <Input
          id="edit-measurement-value"
          type="number"
          inputMode="decimal"
          min={limits.min}
          max={limits.max}
          step="any"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
      </div>
      <div className="flex flex-wrap justify-end gap-1">
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button type="submit" size="sm" disabled={pending}>Save changes</Button>
      </div>
    </form>
  );
}
