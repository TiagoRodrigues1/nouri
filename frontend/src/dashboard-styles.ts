import * as stylex from "@stylexjs/stylex";
import { colors } from "./theme.stylex";

export const styles = stylex.create({
  mainArea: {
    minWidth: "0",
  },
  pageContent: {
    maxWidth: "1120px",
    margin: "0 auto",
    padding: {
      default: "26px 32px 48px",
      "@media (max-width: 900px)": "22px 16px calc(96px + env(safe-area-inset-bottom))",
    },
  },
  rangePicker: { minWidth: "104px", fontSize: "12px", fontWeight: "500" },
  dateActions: {
    display: "flex",
    alignItems: "center",
    gap: "7px",
  },
  emptyTitle: {
    color: colors.foreground,
    fontSize: "13px",
  },
  dayHeader: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "10px 24px",
    marginBottom: "14px",
  },
  dayHeadline: { margin: 0, fontSize: "clamp(24px, 2.4vw, 32px)", fontWeight: 700, letterSpacing: "-.04em", lineHeight: 1.15 },
  iconAccent: { color: colors.primary },
});
