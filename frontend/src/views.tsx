import { settings, type Setting } from "./settings";
import { DashboardCardSettings } from "./dashboard-cards";
import { SettingsPage } from "./settings-page";
import * as stylex from "@stylexjs/stylex";
import { styles } from "./dashboard-styles";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useRouter, useNavigate, useSearch } from "@tanstack/react-router";
import {
  Settings2, Plus,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,

  HeartPulse,
  Download,
  LogOut,
  UserRound,
  Dumbbell,
  Moon,
  SlidersHorizontal,
  Sun,

  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "./components/ui/button";
import { DatePicker } from "./components/ui/date-picker";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./components/ui/select";
import { defaultReviewDays, reviewRanges, reviewRangeSchema } from "../../src/review/contract";
import { useClerk, useUser } from "@clerk/react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./components/ui/dropdown-menu";
import { deleteFood, downloadAccountExport } from "./lib/api";
import { calendarDate, localDate, rangeLabel, shiftDate } from "./lib/time";
import { useIdempotentDelete } from "./lib/use-idempotent";
import { queryRefresh } from "./lib/query-refresh";
import { useConnection } from "./lib/use-connection";
import { setTheme, useTheme } from "./lib/theme";
import { CommandPalette, type PaletteRecord } from "./command-palette";
import { TargetsDialog } from "./targets-dialog";
import { SupplementsDialog } from "./supplements-dialog";
import { WearablesDialog } from "./wearables-dialog";
import { AssistantsDialog } from "./assistants-dialog";
import { dashboardPageContext, useDashboardPage } from "./dashboard-page-context";
import { SleepDialog, WorkoutDialog } from "./overview-dialogs";
import { useJournal } from "./overview/use-journal";
import { Popover, PopoverTrigger, PopoverContent } from "./components/ui/popover";
import type { FoodEntry, RecordCommand } from "./lib/api";
import { recordPaths } from "../../src/journal/paths";
import { useResumeFinish, useWorkoutSession } from "./lib/use-workout-session";
import { ResumeBar } from "./workouts/resume-bar";

const dateKey = "nouri.selectedDate";

const now = () => localDate(new Date());

type View = "account" | "today" | "meals" | "workouts" | "overview" | "progress" | "review";

function MealsIcon({ active }: { active: boolean }) {
  return (
    <svg
      data-nav-icon
      data-pot-active={active}
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...stylex.props(active && styles.iconAccent)}
    >
      <path d="M2 12h20" />
      <path d="M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8" />
      <g data-pot-lid="open">
        <path d="m4 8 16-4" />
        <path d="m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8" />
      </g>
      <g data-pot-lid="closed">
        <path d="M4 10h16" />
        <path d="M10 10V8a2 2 0 0 1 4 0v2" />
      </g>
    </svg>
  );
}

function AccountMenu() {
  const { user } = useUser();
  const { signOut } = useClerk();

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button size="icon" variant="ghost" className="rounded-full" aria-label="Open user menu">
          {user ? <img src={user.imageUrl} alt="" className="size-7 rounded-full" /> : <UserRound />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="truncate">{user?.primaryEmailAddress?.emailAddress ?? user?.fullName}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/account"><UserRound /> Manage account</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => void downloadAccountExport().catch((failure: Error) => toast.error(failure.message))}>
          <Download /> Download my data
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function useView(): View {
  const path = useLocation({ select: (location) => location.pathname });

  return path === "/account" ? "account" : path.startsWith("/meals") ? "meals" : path.startsWith("/workouts") ? "workouts" : path === "/overview" ? "overview" : path === "/progress" ? "progress" : path === "/review" ? "review" : "today";
}

export function Dashboard() {
  const view = useView();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const today = now();


  const theme = useTheme();

  const [storedDate, setStoredDate] = useState(
    () => sessionStorage.getItem(dateKey) || today,
  );

  // Review owns its window end in the URL; Today, Overview, and Progress share the remembered day.
  const reviewing = view === "review";
  const date = reviewing ? search.to ?? today : search.date ?? storedDate;
  const isToday = date === today;

  useEffect(() => {
    if (!search.date) return;

    sessionStorage.setItem(dateKey, search.date);
    setStoredDate(search.date);
  }, [search.date]);

  const [panel, setPanel] = useState<{ origin: "header" | "journal"; record?: PaletteRecord } | null>(null);
  const path = useLocation({ select: (location) => location.pathname });
  const training = view === "workouts" || view === "progress";
  const health = view === "overview" || reviewing;

  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => { setPanel(null); }, [path, date, search.settings]);

  function toggleLog(origin: "header" | "journal") {
    setPanel((current) => current?.origin === origin ? null : { origin });
  }

  const journal = useJournal();
  const workout = useWorkoutSession();

  useResumeFinish();

  const section = search.settings;
  const router = useRouter();
  const settingsButton = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<{ path: string; y: number; focus: Element | null } | null>(null);
  const googleHealth = useConnection("google-health", section === "wearables");

  // Keep the journal mounted so opening settings preserves editor drafts and the selected date.
  function openSettings(settings: Setting) {
    if (!section) returnTo.current = { path, y: window.scrollY, focus: document.activeElement };
    setSettingsOpen(false);
    void navigate({
      to: ".", search: (previous) => ({ ...previous, settings }), replace: Boolean(section),
      state: (previous) => ({ ...previous, fromJournal: !section || previous.fromJournal }),
    });
  }

  function closeSettings() {
    if (router.state.location.state.fromJournal) router.history.back();
    else void navigate({ to: ".", search: (previous) => ({ ...previous, settings: undefined }), replace: true });
  }

  useLayoutEffect(() => {
    if (section || !returnTo.current) return;
    const { path: origin, y, focus } = returnTo.current;
    returnTo.current = null;

    if (path !== origin) return;

    window.scrollTo(0, y);
    const target = focus instanceof HTMLElement && focus.isConnected && focus !== document.body ? focus : settingsButton.current;
    target?.focus({ preventScroll: true });
  }, [section, path]);

  const foodDelete = useIdempotentDelete<FoodEntry>((entry, key) => deleteFood(entry, key), {
    refresh: queryRefresh.food, success: () => "Food removed from your log.",
  });

  // Ctrl+K, or Cmd+K on a Mac, opens the palette from anywhere, and again closes it.
  useEffect(() => {
    function keyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      event.preventDefault();
      setPanel((current) => current ? null : { origin: "header" });
    }

    window.addEventListener("keydown", keyDown);

    return () => window.removeEventListener("keydown", keyDown);
  }, []);

  function closePanel() {
    setPanel((current) => current === panel ? null : current);
  }

  function saveRecord(command: RecordCommand, label: string) {
    journal.create.mutate({ ...command, label, signature: `${command.path} ${JSON.stringify(command.input)}`, onSaved: closePanel });
  }

  const logger = panel && (
    <div className="log-panel">
      {panel.record === "workout" ? (
        <WorkoutDialog onClose={closePanel} date={date} pending={journal.create.isPending} onSave={(input) => saveRecord({ path: recordPaths.workout, input }, "Workout")} />
      ) : panel.record === "sleep" ? (
        <SleepDialog onClose={closePanel} date={date} pending={journal.create.isPending} onSave={(input) => saveRecord({ path: recordPaths.sleep, input }, "Sleep")} />
      ) : (
        <CommandPalette startFood={panel.origin === "journal"} close={closePanel} date={date} isToday={isToday} onOpenRecord={(record) => setPanel({ ...panel, record })} onOpenSetting={openSettings} />
      )}
    </div>
  );

  return (
    <dashboardPageContext.Provider value={{ date, isToday, foodPanel: panel?.origin === "journal" ? logger : null, onLogFood: () => toggleLog("journal"), onSaveMeal: () => void navigate({ to: "/meals/new", search: { date } }), foodDelete, journal, onManageSupplements: () => openSettings("supplements"), onCustomizeCards: () => openSettings("cards") }}>
    <header className="masthead">
      <div className="masthead-inner">
        <span className="wordmark"><UtensilsCrossed size={21} strokeWidth={2.5} />Nouri</span>
        <nav aria-label="Main navigation">
            <Link
              to="/"
              data-current={!section && view === "today"}
            >
              <LayoutDashboard data-nav-icon size={17} {...stylex.props(!section && view === "today" && styles.iconAccent)} />
              Today
            </Link>
            <Link
              to="/meals"
              data-current={!section && view === "meals"}
            >
              <MealsIcon active={!section && view === "meals"} />
              Meals
            </Link>
            <Link
              to="/workouts"
              data-current={!section && training}
            >
              <Dumbbell data-nav-icon size={17} {...stylex.props(!section && training && styles.iconAccent)} />
              Workouts
            </Link>
            <Link to="/overview" data-current={!section && health}>
              <HeartPulse size={18} />
              Health
            </Link>
        </nav>
        <Button className="log-launcher" aria-label="Log" aria-keyshortcuts="Control+K Meta+K" aria-expanded={panel?.origin === "header"} onClick={() => toggleLog("header")}>
          <Plus /> Log <kbd>{navigator.platform.includes("Mac") ? "⌘ K" : "Ctrl K"}</kbd>
        </Button>
        {section ? (
          <Button variant="ghost" size="icon" aria-label={theme === "dark" ? "Light theme" : "Dark theme"} onClick={(event) => setTheme(theme === "dark" ? "light" : "dark", event.currentTarget)}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        ) : (
          <Popover open={settingsOpen} onOpenChange={setSettingsOpen}>
            <PopoverTrigger asChild>
              <Button ref={settingsButton} variant="ghost" size="icon" aria-label="Settings" title="Settings"><Settings2 /></Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-52 gap-1 p-2">
              {settings.map(({ setting, label, icon: Icon }) => (
                <Button key={setting} variant="ghost" className="justify-start" onClick={() => openSettings(setting)}>
                  <Icon /> {label}
                </Button>
              ))}
              <Button variant="ghost" className="justify-start border-t" onClick={(event) => setTheme(theme === "dark" ? "light" : "dark", event.currentTarget)}>
                {theme === "dark" ? <Sun /> : <Moon />} {theme === "dark" ? "Light theme" : "Dark theme"}
              </Button>
            </PopoverContent>
          </Popover>
        )}
        <AccountMenu />
      </div>
    </header>
      <main {...stylex.props(styles.mainArea)}>
        <div {...stylex.props(styles.pageContent)}>
          {panel?.origin === "header" && logger}
          {section && (
            <SettingsPage section={section} change={openSettings} back={closeSettings}>
              {section === "targets" && <TargetsDialog onSaved={closeSettings} />}
              {section === "supplements" && <SupplementsDialog onSaved={closeSettings} />}
              {section === "cards" && <DashboardCardSettings onSaved={closeSettings} />}
              {section === "wearables" && <WearablesDialog connection={googleHealth} />}
              {section === "assistants" && <AssistantsDialog />}
            </SettingsPage>
          )}
          <div hidden={Boolean(section)}>
            {workout.session && view !== "workouts" && <ResumeBar session={workout.session} shell />}
            {(health || path === "/workouts" || view === "progress") && (
              <nav className="subnav" aria-label={health ? "Health views" : "Workout views"}>
                {health ? <>
                  <Link to="/overview">Overview</Link>
                  <Link to="/review">Review</Link>
                </> : <>
                  <Link to="/workouts">Routines</Link>
                  <Link to="/progress">Progress</Link>
                </>}
              </nav>
            )}
            <Outlet />
          </div>
        </div>
      </main>
    </dashboardPageContext.Provider>
  );
}

const rangeNames: Record<(typeof reviewRanges)[number], string> = { 7: "7 days", 14: "2 weeks", 30: "1 month", 90: "3 months" };

// The day pages' heading: the day or week shown and the controls that move it. Meals are not tied to a day, so
// their routes sit outside this layout.
export function DayLayout() {
  const { date, isToday, onCustomizeCards } = useDashboardPage();
  const view = useView();
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const reviewing = view === "review";
  const step = reviewing ? search.days ?? defaultReviewDays : 1;
  const unit = reviewing ? "range" : "day";
  const monday = shiftDate(date, -((calendarDate(date).getDay() + 6) % 7));

  // Stays on the page and keeps its other search params; the review names the last day of its range `to`.
  function pickDate(next: string) {
    void navigate({ to: ".", search: (previous) => ({ ...previous, [reviewing ? "to" : "date"]: next }) });
    toast.dismiss();
  }

  function pickRange(next: string) {
    const days = reviewRangeSchema.safeParse(next);

    if (days.success) void navigate({ to: ".", search: (previous) => ({ ...previous, days: days.data }) });
  }

  return (
    <>
      <header {...stylex.props(styles.dayHeader)}>
        <h1 {...stylex.props(styles.dayHeadline)}>
          {reviewing ? "Review" : view === "progress" ? "Exercise progress" : view === "overview" ? "Overview" : isToday ? "Today" : "Journal"}
          {reviewing && !isToday && <span className="date-context">{rangeLabel(date, step, false)}</span>}
        </h1>
        <div {...stylex.props(styles.dateActions)}>
          {view === "today" && (
            <Button variant="outline" size="icon-sm" aria-label="Customize cards" title="Customize cards" onClick={onCustomizeCards}>
              <SlidersHorizontal size={16} />
            </Button>
          )}
          {reviewing && (
            <Select value={String(step)} onValueChange={pickRange}>
              <SelectTrigger size="sm" aria-label="Review range" {...stylex.props(styles.rangePicker)}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {reviewRanges.map((days) => <SelectItem key={days} value={String(days)}>{rangeNames[days]}</SelectItem>)}
              </SelectContent>
            </Select>
          )}
          <Button variant="outline" size="icon-sm" aria-label={`Previous ${unit}`} onClick={() => pickDate(shiftDate(date, -step))}>
            <ChevronLeft size={17} />
          </Button>
          <DatePicker
            label={reviewing ? "Choose the last day of the range" : "Choose log date"}
            value={date}
            days={step}
            onChange={pickDate}
          />
          <Button variant="outline" size="icon-sm" aria-label={`Next ${unit}`} onClick={() => pickDate(shiftDate(date, step))}>
            <ChevronRight size={17} />
          </Button>
        </div>
      </header>
      {view === "today" && (
        <div className="week" role="group" aria-label="Week">
          {Array.from({ length: 7 }, (_, index) => {
            const day = shiftDate(monday, index);
            const value = calendarDate(day);

            return (
              <button key={day} aria-label={value.toLocaleDateString("en", { dateStyle: "full" })}
                aria-pressed={day === date} aria-current={day === now() ? "date" : undefined} onClick={() => pickDate(day)}>
                {value.toLocaleDateString("en", { weekday: "short" })}<b>{value.getDate()}</b>
              </button>
            );
          })}
        </div>
      )}
      <Outlet />
    </>
  );
}
