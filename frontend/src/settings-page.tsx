import "./settings.css";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "./components/ui/button";
import { settings, type Setting } from "./settings";

export function SettingsPage({ section, change, back, children }: {
  section: Setting;
  change: (section: Setting) => void;
  back: () => void;
  children: ReactNode;
}) {
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const heading = page.current?.querySelector("h2");

    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }

    window.scrollTo(0, 0);
  }, [section]);

  return (
    <section ref={page} className="settings-page" aria-label="Settings" onKeyDown={(event) => {
      if (event.key === "Escape" && !event.defaultPrevented && event.target instanceof Node && event.currentTarget.contains(event.target)) back();
    }}>
      <div className="settings-bar">
        <Button variant="ghost" onClick={back}><ArrowLeft /> Back</Button>
        <h1>Settings</h1>
      </div>
      <nav aria-label="Settings sections">
        {settings.map(({ setting, icon: Icon, label }) => (
          <button key={setting} aria-current={section === setting ? "page" : undefined} onClick={() => change(setting)}>
            <Icon size={17} />{label}
          </button>
        ))}
      </nav>
      <div className="settings-content">{children}</div>
    </section>
  );
}
