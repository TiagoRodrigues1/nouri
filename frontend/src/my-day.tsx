import * as stylex from "@stylexjs/stylex";
import { Fragment, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Plus, BookmarkPlus, ListX, Ellipsis, RotateCcw, Trash2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "./components/ui/button";
import { colors } from "./theme.stylex";
import { styles } from "./my-day-styles";
import { styles as dashboardStyles } from "./dashboard-styles";
import { useDashboardCards } from "./dashboard-cards";
import { currentTime, entryTime, occurredAt, timeZone } from "./lib/time";
import { FoodEditor } from "./food-editor";
import { usePhone } from "./lib/use-phone";
import { useTargetsQuery } from "./lib/use-targets";
import { dayQueryOptions, workoutSummaryQueryOptions } from "./lib/day-query";
import { useLogAgain } from "./lib/use-log-again";
import { useUndoMealLog } from "./lib/use-saved-meals";
import { queryError } from "./query-status";
import { useSupplements } from "./lib/use-supplements";
import { useArrivals, type Arrivals } from "./lib/use-arrivals";
import { useDashboardPage } from "./dashboard-page-context";
import { SupplementsCard } from "./my-day/supplements-card";
import { format, type CardId, type FoodEntry } from "./lib/api";
import { recordPaths } from "../../src/journal/paths";
import { defaultCards } from "../../src/dashboard/contract";
import type { MealLogRef } from "../../src/meals/contract";
import { CardSkeleton, TimelineSkeleton } from "./my-day/skeletons";
import { ActivityCard, EnergyDial, FastingCard, Gauge, LargestCard, MealsCard, WaterCard, WindowCard } from "./my-day/cards";

type Row =
  | { kind: "entry"; entry: FoodEntry; at: Date }
  // Heads the foods one logging of a saved meal added.
  | { kind: "meal"; log: MealLogRef };

// The Today page: the day's timeline beside its cards.
export function MyDay() {
  const { date, isToday, onSaveMeal, foodDelete, journal, onManageSupplements } = useDashboardPage();
  const supplements = useSupplements(date);
  const logAgain = useLogAgain(date);
  const removeMeal = useUndoMealLog();
  const busy = foodDelete.isPending || logAgain.pending || removeMeal.isPending;
  const onDelete = (entry: FoodEntry) => foodDelete.mutate(entry);
  const now = useNow();
  const dayQuery = useQuery(dayQueryOptions(date));
  const day = dayQuery.data;
  const loading = dayQuery.isPending;
  const entries = day?.food.entries ?? [];
  const mealLogs = day?.mealLogs ?? [];
  const intakes = [...(day?.supplements.items.flatMap((item) => item.intakes) ?? []), ...(day?.supplements.unlisted ?? [])];
  const arrived = useArrivals([...entries, ...mealLogs, ...intakes].map((record) => record.id), date, day !== undefined);

  // While the day loads, the timeline and cards show their skeletons instead of a message.
  const status = loading ? null : queryError(dayQuery)
    ?? (entries.length === 0 ? <strong {...stylex.props(dashboardStyles.emptyTitle)}>No food logged yet</strong> : null);

  const totals = day?.food.totals;
  const times = entries.map((entry) => new Date(entry.occurredAt)).sort((a, b) => a.getTime() - b.getTime());
  const eaten = isToday ? times.filter((time) => time <= now) : times;
  const last = eaten.at(-1);
  const layout = useDashboardCards();
  const layoutCards = layout.data?.cards ?? (layout.isError ? defaultCards : undefined);
  // The Activity card mounts only once the targets and layout arrive, so its read starts here, alongside them.
  // While the layout is unknown it assumes the card is shown.
  useQuery({ ...workoutSummaryQueryOptions(date), enabled: layoutCards?.includes("activity") ?? true });
  const targetsQuery = useTargetsQuery(date);
  const targets = targetsQuery.data?.targets;
  // Cards wait for the targets too, so no gauge draws against a value about to change.
  const targetsFailed = !targets && targetsQuery.isError;
  const shown = targetsFailed ? [] : layoutCards ?? defaultCards;
  const phone = usePhone();
  // Keep the selected order, with quick hydration in reach before a long phone journal.
  const afterTotals = shown.indexOf("totals") + 1;
  const split = phone && shown[afterTotals] === "water" ? afterTotals + 1 : afterTotals;

  // A card drawn from the day shows its skeleton until the day is here. Activity reads its own summary.
  const fromDay = (id: CardId, card: ReactNode) => (loading ? <CardSkeleton id={id} /> : card);

  const cards: Record<CardId, ReactNode> | undefined = targets && {
    totals: fromDay("totals",
      <section aria-label="Daily totals" className="nutrition">
        <EnergyDial value={totals?.kcal} entryCount={entries.length} goal={targets.kcal} />
        <div className="macros">
          <Gauge label="Protein" value={totals?.proteinG} target={targets.proteinG} color={colors.protein} />
          <Gauge label="Carbs" value={totals?.carbsG} target={targets.carbsG} color={colors.carbs} />
          <Gauge label="Fat" value={totals?.fatG} target={targets.fatG} color={colors.fat} />
        </div>
      </section>,
    ),
    water: fromDay("water",
      <WaterCard
        goalMl={targets.waterMl}
        entries={day?.water.entries ?? []}
        totalMl={day?.water.totalMl}
        pending={journal.create.isPending || journal.remove.isPending}
        onAdd={(volumeMl) => {
          const input = { occurredAt: occurredAt(date, currentTime()), timeZone, volumeMl };

          journal.create.mutate({ path: recordPaths.water, input, label: "Water", signature: `${recordPaths.water} ${JSON.stringify(input)}` });
        }}
        onDelete={(entry) => journal.remove.mutate({ path: recordPaths.water, label: "Water", ...entry })}
      />,
    ),
    supplements: fromDay("supplements",
      <SupplementsCard
        day={day?.supplements}
        pending={supplements.pending}
        arrived={arrived}
        onTake={supplements.take}
        onRemove={supplements.remove}
        onManage={onManageSupplements}
      />,
    ),
    activity: <ActivityCard date={date} targets={targets} />,
    fasting: fromDay("fasting", isToday && last ? <FastingCard since={now.getTime() - last.getTime()} last={last} goalHours={targets.fastingHours} /> : <WindowCard first={times[0]} last={times.at(-1)} />),
    largest: fromDay("largest", <LargestCard entries={entries} totalKcal={totals?.kcal} />),
    meals: fromDay("meals", <MealsCard times={times} entries={entries} />),
  };

  function renderCard(id: CardId) {
    return <Fragment key={id}>{layoutCards && cards ? cards[id] : <CardSkeleton id={id} />}</Fragment>;
  }

  return (
    <div className="day-spread">
      {!targetsFailed && (!targets || !layoutCards) && <span className="sr-only" role="status">Loading your cards…</span>}
      <div className="journal-column">
        {shown.slice(0, split).map(renderCard)}
        <Timeline key={date}
          entries={entries}
          mealLogs={mealLogs}
          arrived={arrived}
          logAgainWhen={isToday ? "now" : "today"}
          loading={loading}
          status={status}
          busy={busy}
          onLogAgain={logAgain.logAgain}
          onDelete={onDelete}
          onRemoveMeal={(log) => removeMeal.mutate(log)}
          onSaveMeal={onSaveMeal}
        />
      </div>
      <div className="day-details">
        {targetsFailed ? (
          <p {...stylex.props(styles.noCards)}>{queryError(targetsQuery, "Targets could not load: ")}</p>
        ) : shown.length === 0 ? (
          <p {...stylex.props(styles.noCards)}>All cards are hidden. Use the customize button at the top to bring some back.</p>
        ) : (
          shown.slice(split).map(renderCard)
        )}
      </div>
    </div>
  );
}

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30_000);

    return () => clearInterval(id);
  }, []);

  return now;
}

// Latest first. A meal log's foods share their time, and sit together under its row, which comes before the
// first of them shown; one moved to another time stays in the log without a row of its own.
function timelineRows(entries: FoodEntry[], mealLogs: MealLogRef[]): Row[] {
  const items = entries
    .map((entry) => ({ entry, at: new Date(entry.occurredAt) }))
    .sort((a, b) => b.at.getTime() - a.at.getTime() || (a.entry.mealLogId ?? "").localeCompare(b.entry.mealLogId ?? ""));

  const logs = new Map(mealLogs.map((log) => [log.id, log]));
  const headed = new Set<string>();

  const rows: Row[] = [];

  for (const item of items) {
    const log = item.entry.mealLogId ? logs.get(item.entry.mealLogId) : undefined;

    if (log && !headed.has(log.id)) {
      rows.push({ kind: "meal", log });
      headed.add(log.id);
    }

    rows.push({ kind: "entry", ...item });
  }

  return rows;
}

type TimelineProps = {
  entries: FoodEntry[];
  mealLogs: MealLogRef[];
  // Logging again always lands today, so a past day says so rather than implying it adds to this one.
  logAgainWhen: "now" | "today";
  // The day is still loading, so the timeline shows placeholder rows.
  loading: boolean;
  status: ReactNode;
  busy: boolean;
  onLogAgain: (entry: FoodEntry) => void;
  onDelete: (entry: FoodEntry) => void;
  onRemoveMeal: (log: MealLogRef) => void;
  onSaveMeal: () => void;
  // Foods and meals logged since the day opened, which fade in where they land.
  arrived: Arrivals;
};

function Timeline({ entries, mealLogs, arrived, logAgainWhen, loading, status, busy, onLogAgain, onDelete, onRemoveMeal, onSaveMeal }: TimelineProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const rows = timelineRows(entries, mealLogs);
  const { onLogFood, foodPanel } = useDashboardPage();

  return (
    <section {...stylex.props(styles.timelinePanel)} aria-label="Day timeline">
      <header {...stylex.props(styles.timelineHeader)}>
        <h2 {...stylex.props(styles.timelineTitle)}>Food journal</h2>
        <span {...stylex.props(styles.timelineSummary)}>
          {entries.length > 0 && (
            <Button variant="ghost" size="icon" {...stylex.props(styles.entryAction)} aria-label="Save foods as a meal" title="Save as meal" disabled={busy} onClick={onSaveMeal}>
              <BookmarkPlus size={14} />
            </Button>
          )}
          <Button size="sm" aria-expanded={Boolean(foodPanel)} onClick={onLogFood}><Plus /> Add food</Button>
        </span>
      </header>
      {foodPanel}
      <div {...stylex.props(styles.timelineBody)}>
        <div {...stylex.props(styles.timelineScroll)}>
          {loading && <TimelineSkeleton />}
          {status && <div {...stylex.props(styles.timelineMessage)}>{status}</div>}
          {!loading && !status && <ol {...stylex.props(styles.timeline)} aria-label="Logged foods">
            {rows.map((row) => {
              if (row.kind === "meal")
                return (
                  <li key={`meal-${row.log.id}`} {...arrived.rowProps(row.log.id)} {...stylex.props(styles.mealRow)}>
                    <span {...stylex.props(styles.mealLogName)}>{row.log.name}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      {...stylex.props(styles.entryAction)}
                      aria-label={`Remove ${row.log.name} and its foods`}
                      title="Remove meal"
                      disabled={busy}
                      onClick={() => onRemoveMeal(row.log)}
                    >
                      <ListX size={14} />
                    </Button>
                  </li>
                );

              const { entry } = row;
              const editing = editingId === entry.id;
              const close = () => setEditingId((current) => current === entry.id ? null : current);

              return (
                <li key={entry.id} {...arrived.rowProps(entry.id)}>
                  <div {...stylex.props(styles.entryRow)}>
                    <button className="food-item" disabled={busy} aria-label={`Edit ${entry.food.name}`} aria-expanded={editing} onClick={() => setEditingId(editing ? null : entry.id)}>
                      <span {...stylex.props(styles.entryText)}>
                        <span {...stylex.props(styles.entryName)}>{entry.food.name}</span>
                        <span {...stylex.props(styles.entryKcal)}>
                          <time dateTime={entry.occurredAt}>{entryTime(entry)}</time> · {format(entry.food.quantity.amount, 2)} {entry.food.quantity.unit}
                        </span>
                      </span>
                      <span className="food-energy">{format(entry.food.nutrients.kcal)} kcal</span>
                    </button>
                    <DropdownMenu.Root modal={false}>
                      <DropdownMenu.Trigger asChild>
                        <Button variant="ghost" size="icon" disabled={busy} aria-label={`Actions for ${entry.food.name}`}><Ellipsis /></Button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content className="food-actions" align="end" sideOffset={4}>
                          <DropdownMenu.Item onSelect={() => onLogAgain(entry)}><RotateCcw /> Log again {logAgainWhen}</DropdownMenu.Item>
                          <DropdownMenu.Item onSelect={() => onDelete(entry)}><Trash2 /> Delete</DropdownMenu.Item>
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>
                  {editing && <FoodEditor entry={entry} onClose={close} />}
                </li>
              );
            })}
          </ol>}
        </div>
      </div>
    </section>
  );
}
