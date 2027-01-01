import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./components/ui/button";

export function InlinePanel({ title, onClose, focusSearch = false, children }: {
  title: string;
  onClose: () => void;
  focusSearch?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    const trigger = document.activeElement;
    const originalY = window.scrollY;
    const element = heading.current;
    const editor = element?.parentElement;
    const search = focusSearch && editor?.querySelector<HTMLInputElement>("[cmdk-input]");

    (search || element)?.focus({ preventScroll: true });
    // Reveal the beginning of the form only if it's outside the visible part of the list.
    element?.scrollIntoView({ block: "nearest" });

    return () => {
      // Disabling a pending Save button moves focus to the body. Leave other controls alone
      // when the user has already moved on to another row.
      if (document.activeElement !== document.body && !editor?.contains(document.activeElement)) return;

      if (!(trigger instanceof HTMLElement) || !trigger.isConnected) return;

      trigger.focus({ preventScroll: true });
      window.scrollTo(0, originalY);
    };
  }, [focusSearch]);

  return (
    <section className="inline-panel" aria-labelledby={id}
      onKeyDown={(event) => {
        if (event.key === "Escape" && !event.defaultPrevented && event.target instanceof Node && event.currentTarget.contains(event.target)) {
          event.stopPropagation();
          onClose();
        }
      }}>
      <h3 id={id} ref={heading} tabIndex={-1}>{title}</h3>
      <Button type="button" className="absolute right-1 top-1" variant="ghost" size="icon" aria-label="Close" onClick={onClose}><X /></Button>
      {children}
    </section>
  );
}
