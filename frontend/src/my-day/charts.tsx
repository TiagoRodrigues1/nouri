import * as stylex from "@stylexjs/stylex";
import { Fragment } from "react";
import { styles } from "../my-day-styles";

type RingProps = {
  size: number;
  stroke: number;
  share: number;
  color: string;
  sweep?: number;
};

export function Ring({ size, stroke, share, color, sweep = 1 }: RingProps) {
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const arc = length * sweep;
  const filled = arc * Math.min(Math.max(share, 0), 1);
  const rotate = sweep === 1 ? -90 : 90 + (360 * (1 - sweep)) / 2;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <g transform={`rotate(${rotate} ${size / 2} ${size / 2})`} fill="none" strokeWidth={stroke} strokeLinecap="round">
        <circle cx={size / 2} cy={size / 2} r={radius} strokeDasharray={`${arc} ${length}`} {...stylex.props(styles.ringTrack)} />
        {filled > 0 && (
          <circle cx={size / 2} cy={size / 2} r={radius} strokeDasharray={`${filled} ${length}`} {...stylex.props(styles.ringStroke(color))} />
        )}
      </g>
    </svg>
  );
}

export type ActivityRing = { label: string; value: number; goal: number; unit: string; color: string };

export function ActivityRings({ rings, size, stroke }: { rings: ActivityRing[]; size: number; stroke: number }) {
  const spacing = 2;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <g transform={`rotate(-90 ${size / 2} ${size / 2})`} fill="none" strokeWidth={stroke} strokeLinecap="round">
        {rings.map((ring, index) => {
          const radius = (size - stroke) / 2 - index * (stroke + spacing);
          const length = 2 * Math.PI * radius;
          const filled = length * Math.min(Math.max(ring.value / ring.goal, 0), 1);

          return (
            <Fragment key={ring.label}>
              <circle cx={size / 2} cy={size / 2} r={radius} {...stylex.props(styles.activityTrack(ring.color))} />
              {filled > 0 && (
                <circle cx={size / 2} cy={size / 2} r={radius} strokeDasharray={`${filled} ${length}`} {...stylex.props(styles.ringStroke(ring.color))} />
              )}
            </Fragment>
          );
        })}
      </g>
    </svg>
  );
}
