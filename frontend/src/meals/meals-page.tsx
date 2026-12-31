import * as stylex from "@stylexjs/stylex";
import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { CookingPot, Plus } from "lucide-react";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Checkbox } from "../components/ui/checkbox";
import { InlinePanel } from "../inline-panel";
import { MealEditor } from "./meal-editor";
import { TimePicker } from "../components/ui/time-picker";
import { format, type ListedMeal } from "../lib/api";
import { unitLabels } from "../lib/food-text";
import { everyDay, savedRows } from "../lib/saved-meals";
import { dailyDays } from "../lib/weekdays";
import { totalNutrients } from "../../../src/food/contract";
import { occurredAt, currentTime, localDate, recentDayLabel, timeZone } from "../lib/time";
import { useLogMeal, useMealDaily, useSavedMeals } from "../lib/use-saved-meals";
import { Bone, Loading } from "../loading";
import { queryFallback } from "../query-status";
import { styles } from "./meals-styles";

// The meals you eat often. Each can log itself on chosen days; any can be logged from + Log, Food, Meals.
export function MealsPage() {
  const query = useSavedMeals();
  const meals = query.data;

  return (
    <>
      <header {...stylex.props(styles.header, styles.pageTop)}>
        <h1 {...stylex.props(styles.headline)}>Meals</h1>
        {meals && meals.length > 0 && (
          <Button asChild>
            <Link to="/meals/new" search={{}}><Plus size={16} /> New meal</Link>
          </Button>
        )}
      </header>
      {!meals || query.isError ? (
        queryFallback(query, <MealsSkeleton />, styles.hint)
      ) : meals.length === 0 ? (
        <div {...stylex.props(styles.empty)}>
          <CookingPot size={28} />
          <p {...stylex.props(styles.emptyTitle)}>No meals yet</p>
          <p {...stylex.props(styles.hint)}>Save a group of foods to log together or schedule for later.</p>
          <Button asChild>
            <Link to="/meals/new" search={{}}><Plus size={16} /> Create a meal</Link>
          </Button>
        </div>
      ) : (
        <MealGrid meals={meals} />
      )}
    </>
  );
}

const cardGap = 14;

// Cards keep their own heights and pack into the shortest column, so a short card moves up under its neighbour.
function MealGrid({ meals }: { meals: ListedMeal[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    const observer = new ResizeObserver((entries) => {
      for (const { target, borderBoxSize } of entries) {
        const height = borderBoxSize[0]?.blockSize ?? target.getBoundingClientRect().height;

        // SAFETY: The observer watches only this list's direct children, which are rendered as HTML li elements.
        (target as HTMLElement).style.gridRowEnd = `span ${Math.ceil(height) + cardGap}`;
      }
    });

    for (const item of list.current?.children ?? []) observer.observe(item);

    return () => observer.disconnect();
  }, [meals, editingId]);

  return (
    <ul ref={list} {...stylex.props(styles.grid, styles.masonry)} aria-label="Meals">
      {meals.map((meal) => {
        const editing = editingId === meal.id;
        const close = () => setEditingId((current) => current === meal.id ? null : current);

        return (
          <Fragment key={meal.id}>
            <li {...stylex.props(styles.masonryItem)}>
              <MealCard meal={meal} editing={editing} onEdit={() => setEditingId(editing ? null : meal.id)} />
            </li>
            {editing && (
              <li {...stylex.props(styles.masonryItem, styles.expanded)}>
                <InlinePanel title={`Edit ${meal.name}`} onClose={close}>
                  <MealEditor key={meal.revision} meal={meal} initialRows={savedRows(meal)} onClose={close} />
                </InlinePanel>
              </li>
            )}
          </Fragment>
        );
      })}
    </ul>
  );
}

function MealCard({ meal, editing, onEdit }: { meal: ListedMeal; editing: boolean; onEdit: () => void }) {
  const log = useLogMeal(() => {});

  function logToday() {
    const items = meal.items.map(({ id, food }) => ({ id, amount: food.quantity.amount }));

    log.mutate({ meal, input: { occurredAt: occurredAt(localDate(new Date()), currentTime()), timeZone, items } });
  }

  const { kcal, proteinG, carbsG, fatG } = totalNutrients(meal.items.map(({ food }) => food.nutrients));

  return (
    <Card {...stylex.props(styles.card)}>
      <div {...stylex.props(styles.cardBody)}>
        <div {...stylex.props(styles.cardTop)}>
          <h2 {...stylex.props(styles.mealName)}>{meal.name}</h2>
          <p {...stylex.props(styles.energy)}>{format(kcal)}<span {...stylex.props(styles.energyUnit)}>kcal</span></p>
        </div>
        <div {...stylex.props(styles.macros)}>
          <span {...stylex.props(styles.macro)}><span {...stylex.props(styles.dot, styles.protein)} />P {format(proteinG, 1)} g</span>
          <span {...stylex.props(styles.macro)}><span {...stylex.props(styles.dot, styles.carbs)} />C {format(carbsG, 1)} g</span>
          <span {...stylex.props(styles.macro)}><span {...stylex.props(styles.dot, styles.fat)} />F {format(fatG, 1)} g</span>
        </div>
        <p {...stylex.props(styles.foods)}>
          {meal.items.map(({ food }) => `${food.name} ${format(food.quantity.amount)} ${unitLabels[food.quantity.unit]}`).join(" · ")}
        </p>
        <DailyToggle key={meal.revision} meal={meal} />
        {meal.lastLogged && <p {...stylex.props(styles.lastLogged)}>Last logged {recentDayLabel(meal.lastLogged)}</p>}
      </div>
      <div {...stylex.props(styles.cardFooter)}>
        <Button size="sm" disabled={log.isPending} onClick={logToday}><Plus /> Log today</Button>
        <Button variant="ghost" size="sm" aria-expanded={editing} onClick={onEdit} aria-label={`Edit ${meal.name}`}>Edit</Button>
      </div>
    </Card>
  );
}

// Ticking it logs the meal on today and every later day at the time shown; the editor narrows it to some weekdays.
// When the meal is already on today's log, ticking asks whether to start today anyway or from tomorrow. A daily
// meal's new time saves when the picker closes, keeping its weekdays. Unticking keeps the days already filled.
function DailyToggle({ meal }: { meal: ListedMeal }) {
  const daily = useMealDaily();
  const [time, setTime] = useState(meal.daily?.time ?? "08:00");
  const [asking, setAsking] = useState(false);
  const id = `daily-${meal.id}`;
  const days = dailyDays(meal.daily?.weekdays ?? everyDay);

  function saveTime(next: string) {
    if (meal.daily && next !== meal.daily.time) daily.set(meal, { ...meal.daily, time: next, timeZone });
  }

  function start(from: "today" | "tomorrow") {
    setAsking(false);
    daily.set(meal, { time, timeZone, weekdays: everyDay, from });
  }

  function toggle(checked: boolean) {
    if (!checked) daily.set(meal, null);
    else if (meal.lastLogged === localDate(new Date())) setAsking(true);
    else start("today");
  }

  return (
    <>
      <div {...stylex.props(styles.daily)}>
        <Checkbox
          id={id}
          checked={meal.daily !== null}
          disabled={daily.isPending}
          aria-label={`Log ${meal.name} ${days.phrase}`}
          onCheckedChange={(checked) => toggle(checked === true)}
        />
        <label htmlFor={id} {...stylex.props(styles.dailyLabel, meal.daily && styles.dailyOn)}>{days.label} at</label>
        <TimePicker
          id={`${id}-time`}
          value={time}
          onChange={setTime}
          onClose={() => saveTime(time)}
          onNow={() => {
            const now = currentTime();
            setTime(now);
            saveTime(now);
          }}
        />
      </div>
      {asking && (
        <InlinePanel title={`${meal.name} is already logged today`} onClose={() => setAsking(false)}>
          <p>Start logging it every day from tomorrow, or add it to today again too.</p>
          <div {...stylex.props(styles.startChoice)}>
            <Button variant="outline" size="sm" onClick={() => start("today")}>Today too</Button>
            <Button size="sm" onClick={() => start("tomorrow")}>From tomorrow</Button>
          </div>
        </InlinePanel>
      )}
    </>
  );
}

// Three meal cards: name and energy, macros, foods, and the daily row.
function MealsSkeleton() {
  return (
    <Loading label="Loading your meals…">
      <div {...stylex.props(styles.grid)}>
        {[0, 1, 2].map((index) => (
          <Card key={index} {...stylex.props(styles.card)}>
            <div {...stylex.props(styles.cardBody)}>
              <div {...stylex.props(styles.cardTop)}>
                <Bone width="45%" height={16} />
                <Bone width={64} height={22} />
              </div>
              <Bone width="60%" height={11} />
              <Bone width="80%" height={11} />
            </div>
            <div {...stylex.props(styles.cardFooter)}>
              <Bone width={150} height={22} />
              <Bone width={40} height={22} />
            </div>
          </Card>
        ))}
      </div>
    </Loading>
  );
}
