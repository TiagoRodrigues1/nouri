// Accept both a clock reading and the compact digits used when logging from the keyboard.
export function parseLogTime(text: string): string | null {
  const match = /^(\d{1,2})(?::?(\d{2}))?$/.exec(text.trim());

  if (!match) return null;
  const hour = match[1] ?? "";
  const minute = match[2] ?? "00";

  if (Number(hour) > 23 || Number(minute) > 59) return null;

  return `${hour.padStart(2, "0")}:${minute}`;
}

// Never move a record to another date when nudging across midnight.
export function nudgeLogTime(value: string, delta: number): string {
  const minutes = Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const next = Math.max(0, Math.min(1439, minutes + delta));

  return `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`;
}
