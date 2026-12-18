import * as stylex from "@stylexjs/stylex";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RingsBodySkeleton } from "./skeletons";
import { Activity, Clock3, Droplet, Timer, Trash2, Trophy, Utensils } from "lucide-react";
import { Button } from "../components/ui/button";
import { colors } from "../theme.stylex";
import { styles } from "../my-day-styles";
import { energyProgress } from "../lib/energy-progress";
import { clock, entryHour } from "../lib/time";
import { workoutSummaryQueryOptions } from "../lib/day-query";
import { format, type FoodEntry, type Targets, type WaterEntry } from "../lib/api";
import { ActivityRings, Ring, type ActivityRing } from "./charts";
import { WaterQuickAdd } from "./water-quick-add";

export function EnergyDial({ value, entryCount, goal }: { value: number | null | undefined; entryCount: number; goal: number }) {
  const progress = energyProgress(value, entryCount, goal);

  return (
    <div className="dial">
      <svg viewBox="0 0 220 184" aria-hidden>
        {Array.from({ length: 63 }, (_, index) => (
          <path key={index} d="M110 10v17" transform={`rotate(${-133 + index * 266 / 62} 110 110)`}
            stroke={progress && index / 63 < progress.share ? "var(--dial-fill)" : "var(--dial-track)"} strokeWidth="5" strokeLinecap="round" />
        ))}
      </svg>
      {progress ? (
        <>
          <strong>{format(Math.abs(progress.remaining))}</strong>
          <span>kcal {progress.remaining < 0 ? "over" : "left"}</span>
          <small>{format(progress.consumed)} of {format(goal)} kcal</small>
        </>
      ) : (
        <>
          <strong>—</strong>
          <span>kcal unknown</span>
          <small>Goal {format(goal)} kcal</small>
        </>
      )}
    </div>
  );
}

export function Gauge({ label, value, target, color }: {
  label: string; value: number | null | undefined; target: number; color: string;
}) {
  return (
    <div className="macro">
      <div><b>{label}</b><span>{format(value, 1)} / {format(target)} g</span></div>
      <div className="macro-track"><i style={{ background: color, width: Math.min(100, (value ?? 0) / target * 100) + "%" }} /></div>
    </div>
  );
}

function duration(ms: number): string {
  const minutes = Math.max(0, Math.floor(ms / 60_000));

  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

export function FastingCard({ since, last, goalHours }: { since: number; last: Date; goalHours: number }) {
  return (
    <section {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.cardHead)}>
        <h2 {...stylex.props(styles.cardTitle, styles.fasting)}>
          <Timer size={17} /> Fasting
        </h2>
        <span {...stylex.props(styles.cardAside)}>{goalHours}h goal</span>
      </div>
      <div {...stylex.props(styles.cardBody, styles.centered)}>
        <div {...stylex.props(styles.ringWrap)}>
          <Ring size={112} stroke={10} share={since / (goalHours * 3_600_000)} color={colors.fasting} />
          <span {...stylex.props(styles.ringCenter)}>{duration(since)}</span>
        </div>
        <p {...stylex.props(styles.caption)}>Since your last food at {clock.format(last)}</p>
      </div>
    </section>
  );
}

export function WindowCard({ first, last }: { first: Date | undefined; last: Date | undefined }) {
  const span = first && last ? last.getTime() - first.getTime() : 0;

  return (
    <section {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.cardHead)}>
        <h2 {...stylex.props(styles.cardTitle, styles.fasting)}>
          <Clock3 size={17} /> Eating window
        </h2>
      </div>
      <div {...stylex.props(styles.cardBody, styles.centered)}>
        <div {...stylex.props(styles.ringWrap)}>
          <Ring size={112} stroke={10} share={span / 86_400_000} color={colors.fasting} />
          <span {...stylex.props(styles.ringCenter)}>{first ? duration(span) : "—"}</span>
        </div>
        <p {...stylex.props(styles.caption)}>
          {first && last ? `${clock.format(first)} – ${clock.format(last)}` : "No foods logged"}
        </p>
      </div>
    </section>
  );
}

// The Move ring counts the estimates that were recorded; a workout without one adds nothing.
export function ActivityCard({ date, targets }: { date: string; targets: Targets }) {
  const query = useQuery(workoutSummaryQueryOptions(date));
  const sports = query.data;

  const rings: ActivityRing[] = [
    { label: "Move", value: sports?.burnedKcal ?? 0, goal: targets.burnedKcal, unit: "kcal", color: colors.move },
    { label: "Exercise", value: sports?.totalMinutes ?? 0, goal: targets.exerciseMinutes, unit: "min", color: colors.exercise },
    { label: "Workouts", value: sports?.entryCount ?? 0, goal: targets.workouts, unit: "", color: colors.workouts },
  ];

  return (
    <section {...stylex.props(styles.card)} aria-label="Activity">
      <div {...stylex.props(styles.cardHead)}>
        <h2 {...stylex.props(styles.cardTitle, styles.activity)}><Activity size={17} /> Activity</h2>
      </div>
      {query.isPending ? <RingsBodySkeleton /> : <div {...stylex.props(styles.cardBody, styles.ringBody)}>
        <ActivityRings rings={rings} size={112} stroke={12} />
        <div {...stylex.props(styles.activityRows)}>
          {rings.map((ring) => (
            <div key={ring.label} {...stylex.props(styles.activityRow)}>
              <span {...stylex.props(styles.swatch(ring.color))} />
              <span {...stylex.props(styles.activityLabel)}>{ring.label}</span>
              <span {...stylex.props(styles.activityValue)}>
                {format(ring.value)}/{format(ring.goal)}
                {ring.unit && <span {...stylex.props(styles.ringGoalUnit)}> {ring.unit}</span>}
              </span>
            </div>
          ))}
        </div>
      </div>}
    </section>
  );
}

export function MealsCard({ times, entries }: { times: Date[]; entries: FoodEntry[] }) {
  const hours = Array.from({ length: 18 }, (_, index) => index + 6);
  const byHour = new Map<number, number>();

  for (const entry of entries) {
    const hour = Math.min(Math.max(entryHour(entry), 6), 23);

    byHour.set(hour, (byHour.get(hour) ?? 0) + (entry.food.nutrients.kcal ?? 0));
  }

  const peak = Math.max(1, ...byHour.values());
  const first = times[0];
  const last = times.at(-1);

  return (
    <section {...stylex.props(styles.card, styles.wide)}>
      <div {...stylex.props(styles.cardHead)}>
        <h2 {...stylex.props(styles.cardTitle, styles.meals)}>
          <Utensils size={17} /> Foods by hour
        </h2>
        <span {...stylex.props(styles.cardAside)}>{first && last ? `${clock.format(first)} – ${clock.format(last)}` : ""}</span>
      </div>
      <div>
        <span {...stylex.props(styles.bigValue)}>{entries.length}</span>
        <span {...stylex.props(styles.bigUnit)}>{entries.length === 1 ? "food" : "foods"} logged</span>
      </div>
      <div {...stylex.props(styles.bars)} aria-hidden>
        {hours.map((hour) => {
          const kcal = byHour.get(hour) ?? 0;

          return <span key={hour} {...stylex.props(styles.bar(`${(kcal / peak) * 100}%`), byHour.has(hour) ? styles.barFilled : styles.barEmpty)} />;
        })}
      </div>
      <div {...stylex.props(styles.barAxis)} aria-hidden>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
    </section>
  );
}

export function LargestCard({ entries, totalKcal }: { entries: FoodEntry[]; totalKcal: number | null | undefined }) {
  const largest = entries.reduce<FoodEntry | undefined>(
    (best, entry) => ((entry.food.nutrients.kcal ?? 0) > (best?.food.nutrients.kcal ?? -1) ? entry : best),
    undefined,
  );

  const kcal = largest?.food.nutrients.kcal;

  return (
    <section {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.cardHead)}>
        <h2 {...stylex.props(styles.cardTitle, styles.largest)}>
          <Trophy size={17} /> Largest food
        </h2>
      </div>
      <div {...stylex.props(styles.cardBody)}>
        <div>
          <span {...stylex.props(styles.bigValue)}>{format(kcal)}</span>
          <span {...stylex.props(styles.bigUnit)}>kcal</span>
        </div>
        <p {...stylex.props(styles.mealName)}>{largest?.food.name ?? "Nothing logged yet"}</p>
        <p {...stylex.props(styles.caption)}>
          {kcal != null && totalKcal ? `${Math.round((kcal / totalKcal) * 100)}% of the day's energy` : " "}
        </p>
      </div>
    </section>
  );
}

type WaterCardProps = {
  goalMl: number;
  entries: WaterEntry[];
  totalMl: number | null | undefined;
  pending: boolean;
  onAdd: (volumeMl: number) => void;
  onDelete: (entry: WaterEntry) => void;
};

export function WaterCard({ goalMl, entries, totalMl, pending, onAdd, onDelete }: WaterCardProps) {
  const [aimed, setAimed] = useState<number | null>(null);
  // While a write is in flight the total is about to change, so nothing is previewed against it.
  const preview = pending ? null : aimed;
  const total = totalMl ?? 0;

  return (
    <section className="water-strip" aria-label="Water">
      <div className="water-line">
        <h2><Droplet size={17} />Water</h2>
        <div className="water-meter">
          <strong>{format(total)} ml</strong> / {format(goalMl)} ml
          <div className="water-track">
            <span style={{ width: Math.min(100, (total + (preview ?? 0)) / goalMl * 100) + "%" }} />
            <span style={{ width: Math.min(100, total / goalMl * 100) + "%" }} />
          </div>
        </div>
        <WaterQuickAdd preview={preview} pending={pending} onAim={setAimed} onAdd={onAdd} />
      </div>
      {entries.length > 0 && (
        <details>
          <summary>{entries.length} {entries.length === 1 ? "drink" : "drinks"}</summary>
          <ul {...stylex.props(styles.waterList)} aria-label="Logged water">
            {entries.toReversed().map((entry) => (
              <li key={entry.id} {...stylex.props(styles.waterRow)}>
                <time dateTime={entry.occurredAt} {...stylex.props(styles.entryTime)}>{clock.format(new Date(entry.occurredAt))}</time>
                <span {...stylex.props(styles.waterAmount)}>{format(entry.volumeMl)} ml</span>
                <Button
                  variant="ghost"
                  size="icon"
                  {...stylex.props(styles.entryAction)}
                  aria-label={`Delete ${entry.volumeMl} ml of water at ${clock.format(new Date(entry.occurredAt))}`}
                  disabled={pending}
                  onClick={() => onDelete(entry)}
                >
                  <Trash2 size={14} />
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
