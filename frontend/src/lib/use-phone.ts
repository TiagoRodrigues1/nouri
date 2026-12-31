import { useSyncExternalStore } from "react";

// The width below which the styles switch to the phone layout.
const phoneQuery = window.matchMedia("(max-width: 680px)");

function subscribe(onChange: () => void) {
  phoneQuery.addEventListener("change", onChange);

  return () => phoneQuery.removeEventListener("change", onChange);
}

export function usePhone(): boolean {
  return useSyncExternalStore(subscribe, () => phoneQuery.matches);
}
