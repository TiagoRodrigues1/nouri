import { Bot, LayoutDashboard, Pill, Target, Watch } from "lucide-react";

export const settings = [
  { setting: "targets", label: "Targets", icon: Target },
  { setting: "supplements", label: "Supplements", icon: Pill },
  { setting: "cards", label: "Cards", icon: LayoutDashboard },
  { setting: "wearables", label: "Wearables", icon: Watch },
  { setting: "assistants", label: "Assistants", icon: Bot },
] as const;

export type Setting = (typeof settings)[number]["setting"];
