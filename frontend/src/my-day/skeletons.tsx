import * as stylex from "@stylexjs/stylex";
import type { ReactNode } from "react";
import type { CardId } from "../../../src/dashboard/contract";
import { Bone, Loading } from "../loading";
import { styles as cardStyles } from "../my-day-styles";

const styles = stylex.create({
  dial: { position: "absolute", inset: 0, display: "grid", placeItems: "center" },
  body: { display: "flex", alignItems: "center", gap: 18, minHeight: 80 },
  column: { flex: 1, display: "grid", gap: 10, minWidth: 0 },
  centered: { flex: 1, display: "grid", alignContent: "center", gap: 10 },
  row: { display: "flex", alignItems: "center", gap: 8 },
  bars: { display: "grid", gridAutoFlow: "column", gridAutoColumns: "1fr", alignItems: "end", gap: 4, height: 72, marginTop: 18 },
});

// Heights of the meals-by-hour bars, so the placeholder reads as a chart rather than a block.
const barHeights = [20, 45, 70, 30, 15, 55, 85, 40, 25, 60, 35, 18, 50, 75, 28, 42, 22, 12];

function Card({ children }: { children: ReactNode }) {
  return (
    <section aria-hidden {...stylex.props(cardStyles.card)}>
      <div {...stylex.props(cardStyles.cardHead)}>
        <Bone width={120} height={20} />
      </div>
      {children}
    </section>
  );
}

function Rows({ count, swatch = false }: { count: number; swatch?: boolean }) {
  return (
    <div {...stylex.props(styles.column)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} {...stylex.props(styles.row)}>
          {swatch && <Bone width={8} height={8} round />}
          <Bone width={`${70 - index * 12}%`} height={12} />
        </div>
      ))}
    </div>
  );
}

const placeholders: Record<CardId, () => ReactNode> = {
  totals: () => (
    <section className="nutrition" aria-hidden>
      <div className="dial">
        <div {...stylex.props(styles.dial)}><Bone width="82%" height="98%" round /></div>
      </div>
      <div className="macros">
        {["32%", "25%", "20%"].map((width) => (
          <div className="macro" key={width}>
            <div><Bone width={width} height={16} /><Bone width="34%" height={12} /></div>
            <div className="macro-track" />
          </div>
        ))}
      </div>
    </section>
  ),
  water: () => (
    <section className="water-strip" aria-hidden>
      <div className="water-line">
        <Bone width={68} height={20} />
        <div className="water-meter">
          <Bone width="60%" height={14} />
          <div className="water-track" />
        </div>
        <div {...stylex.props(styles.row)}>
          <Bone width={43} height={38} />
          <Bone width={43} height={38} />
          <Bone width={43} height={38} />
        </div>
      </div>
    </section>
  ),
  supplements: () => (
    <section aria-hidden aria-label="Supplements" {...stylex.props(cardStyles.card)}>
      <div {...stylex.props(cardStyles.cardHead)}>
        <Bone width={124} height={18} />
        <Bone width={56} height={32} />
      </div>
    </section>
  ),
  activity: () => (
    <section aria-hidden aria-label="Activity" {...stylex.props(cardStyles.card)}>
      <div {...stylex.props(cardStyles.cardHead)}><Bone width={85} height={20} /></div>
      <RingsBodySkeleton />
    </section>
  ),
  fasting: () => (
    <Card>
      <div {...stylex.props(styles.centered)}>
        <Bone width={130} height={34} />
        <Bone width="70%" height={12} />
        <Bone width="100%" height={8} />
      </div>
    </Card>
  ),
  largest: () => (
    <Card>
      <div {...stylex.props(styles.centered)}>
        <Bone width={110} height={34} />
        <Bone width="60%" height={14} />
        <Bone width="45%" height={12} />
      </div>
    </Card>
  ),
  meals: () => (
    <Card>
      <div {...stylex.props(styles.bars)}>
        {barHeights.map((height, index) => <Bone key={index} width="100%" height={`${height}%`} />)}
      </div>
    </Card>
  ),
};

export function CardSkeleton({ id }: { id: CardId }) {
  return placeholders[id]();
}

// The card's body only, for a card whose frame is drawn but whose own read is still on its way.
export function RingsBodySkeleton() {
  return (
    <div {...stylex.props(styles.body)} aria-hidden>
      <Bone width={80} height={80} round />
      <Rows count={3} swatch />
    </div>
  );
}

const entryWidths = ["72%", "54%", "64%", "46%", "68%"];

export function TimelineSkeleton() {
  return (
    <Loading label="Loading your food log…">
      {entryWidths.map((width) => (
        <div key={width} {...stylex.props(cardStyles.entryRow)}>
          <div {...stylex.props(cardStyles.entryText)}>
            <Bone width={width} height={15} />
            <Bone width="40%" height={12} />
          </div>
          <Bone width={54} height={12} />
          <Bone width={32} height={32} />
        </div>
      ))}
    </Loading>
  );
}
