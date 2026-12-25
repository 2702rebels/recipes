import { initialShot, shooter, type WheelRpm } from "@/lib/shooter";

/** Surface above the ball: a fixed hood, or a second powered wheel. */
export type Layout = "hood" | "dual";

/** What the reader can change. Split is the top wheel's share above the mean speed, in percent. */
export interface Design {
  layout: Layout;
  topMm: number;
  bottomMm: number;
  rpm: number;
  split: number;
}

/** Shared contact model for one design. */
export const modelOf = ({ layout, topMm, bottomMm, split }: Omit<Design, "rpm">) =>
  shooter({ ...initialShot, topMm, bottomMm, bias: split }, layout === "dual");

const rimSpeed = (rpm: number, mm: number) => (rpm * Math.PI * mm) / 60000;

/** One powered wheel. Speeds with `Rim` are surface speeds in m/s. */
const wheelOf = (mm: number, { before, after }: WheelRpm) => ({
  mm,
  before,
  after,
  beforeRim: rimSpeed(before, mm),
  afterRim: rimSpeed(after, mm),
});
type Wheel = ReturnType<typeof wheelOf>;

/** Distance in mm over which the wheels push the ball. The hood wraps the ball around the wheel, so it pushes longer. */
export const PUSH: Record<Layout, number> = { hood: 100, dual: 30 };

/** Result of one shot. `spin` is the surface speed that spin adds at the top of the ball, in m/s. */
export const shotOf = (design: Design) => {
  const { speed, spinRpm, bottom, top } = modelOf(design).fire(design.rpm);
  return {
    speed,
    spinRpm,
    spin: rimSpeed(spinRpm, initialShot.ball),
    push: PUSH[design.layout],
    top: top && wheelOf(design.topMm, top),
    bottom: wheelOf(design.bottomMm, bottom),
  };
};
export type Shot = ReturnType<typeof shotOf>;

/**
 * Shot timeline. It counts milliseconds from release times the exit speed, which gives millimeters. The same range then
 * fits every design.
 */
export const timelineOf = ({ push }: Shot) => ({ start: -2 * push - 40, touch: -2 * push, end: 110 });

/**
 * Motion at one point on the timeline. Constant contact forces speed the ball up evenly and slow the wheels evenly, so
 * every surface speed matches exactly at release. Turns are clockwise in radians and are zero at release.
 */
export const motionAt = ({ speed, spin, spinRpm, push, top, bottom }: Shot, time: number) => {
  const grip = Math.max(0, Math.min(1, 1 + time / (2 * push)));
  const along = time < 0 ? push * (grip * grip - 1) : time;
  const roll = ({ mm, beforeRim, afterRim }: Wheel) => {
    const free = time < 0 ? beforeRim * Math.min(0, time + 2 * push) : afterRim * time;
    const pushing = 2 * push * (beforeRim * (grip - 1) + ((afterRim - beforeRim) * (grip * grip - 1)) / 2);
    return { rim: beforeRim + (afterRim - beforeRim) * grip, turn: (free + pushing) / speed / (mm / 2) };
  };
  const above = top && roll(top);
  return {
    /** Distance of the ball along its path from the release point, in mm. */
    along,
    ball: {
      speed: speed * grip,
      spin: spin * grip,
      spinRpm: spinRpm * grip,
      turn: ((spin / speed) * along) / (initialShot.ball / 2),
    },
    // The bottom of the top wheel moves forward, so it turns the other way.
    top: above && { ...above, turn: -above.turn },
    bottom: roll(bottom),
  };
};
export type ShotMotion = ReturnType<typeof motionAt>;
