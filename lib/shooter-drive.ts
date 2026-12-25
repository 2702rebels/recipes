import { MOTORS, maxCurrentAt, rpmToRadPerSec } from "./motors";
import { shooter, type initialDrive, type initialShot, type WheelRpm } from "./shooter";

const rad = rpmToRadPerSec(1);

/** Longest recovery the model follows, in ms. Anything slower counts as never recovering. */
const RECOVERY_LIMIT_MS = 5000;

/** Motor settings for one powered shaft. */
export type Drive = typeof initialDrive;

/** Wheel and ball settings for one shot. */
export type ShotSettings = typeof initialShot;

const constants = (d: Drive) => MOTORS[d.motor][d.mode];

/** Wheel torque in N·m for a stator current in amps per motor. */
const torqueFrom = (d: Drive, stator: number) => (stator * constants(d).kt * d.count * d.ratio * d.efficiency) / 100;

/** Wheel RPM where back-EMF uses all the loaded voltage and no torque is left. */
export const noLoadCeiling = (d: Drive) => (constants(d).freeSpeedRpm * d.volts) / 12 / d.ratio;

/** Largest wheel torque at a wheel speed, and the stator current per motor that makes it. */
export const wheelTorque = (d: Drive, rpm: number) => {
  const stator = Math.min(d.limit, maxCurrentAt(constants(d), d.volts, rpm * rad * d.ratio));
  return { stator, torque: torqueFrom(d, stator) };
};

/** Corners of the wheel torque curve, as wheel RPM and N·m. Torque holds at the stator limit, then falls to zero. */
export const torqueCurve = (d: Drive): [number, number][] => {
  const { ke, r } = constants(d);
  const corner = Math.max(0, d.volts - d.limit * r) / (ke * rad * d.ratio);
  return [
    [0, wheelTorque(d, 0).torque],
    [corner, wheelTorque(d, corner).torque],
    [noLoadCeiling(d), 0],
  ];
};

/**
 * Wheel RPM after 1 ms of full available torque, stopping at the setpoint or the no-load ceiling. Inertia is in kg·m².
 * A light wheel on a strong drive can approach the ceiling in under 1 ms, so an unlimited step would pass it.
 */
export const stepRpm = (d: Drive, inertia: number, rpm: number, goal: number) =>
  Math.min(goal, noLoadCeiling(d), rpm + wheelTorque(d, rpm).torque / (1000 * inertia * rad));

/**
 * Wheel speed each ms from `rpm` back to the setpoint. The time is infinite when the setpoint is at or above the no-load
 * ceiling, and also when recovery takes more than 5 s.
 */
export const recovery = (d: Drive, inertia: number, rpm: number, goal: number) => {
  const points: [number, number][] = [[0, rpm]];
  if (goal >= noLoadCeiling(d)) return { points, ms: Infinity };
  while (rpm < goal && points.length <= RECOVERY_LIMIT_MS) {
    rpm = stepRpm(d, inertia, rpm, goal);
    points.push([points.length, rpm]);
  }
  return { points, ms: rpm < goal ? Infinity : points.length - 1 };
};

/**
 * Energy in J across every powered wheel and the ball. `share` is the fraction of the total contact push delivered so
 * far, from 0 to 1. Wheel speed, ball speed, and spin all change in proportion to that push.
 */
export const shotEnergy = (s: ShotSettings, dual: boolean, rpm: number, share: number) => {
  const { fire, inertia } = shooter(s, dual);
  const { speed, spinRpm, bottom, top } = fire(rpm);
  const stored = ({ before, after }: WheelRpm, at: number) =>
    (inertia * ((before + (after - before) * at) * rad) ** 2) / 2;
  const wheels = (at: number) => stored(bottom, at) + (top ? stored(top, at) : 0);
  const mass = s.mass / 1000;
  const surface = spinRpm * rad * (s.ball / 2000);
  const start = wheels(0);
  const wheel = wheels(share);
  const motion = (mass * (speed * share) ** 2) / 2;
  const spin = (s.shape * mass * (surface * share) ** 2) / 2;
  return { start, wheel, motion, spin, lost: start - wheel - motion - spin };
};

/** A shooter held at one setpoint. Both wheels match when there are two, so one speed describes them. */
export interface Station {
  drive: Drive;
  /** Rotating inertia per shaft in kg·m². */
  inertia: number;
  /** Wheel setpoint in RPM. */
  goal: number;
  /** Fastest speed the drive can hold, up to the setpoint. */
  hold: number;
  /** The drive can reach the setpoint with torque to spare. */
  reachable: boolean;
  /** Ball exit speed in m/s and wheel RPM after contact, for the wheel RPM at contact. */
  fire: (rpm: number) => { speed: number; after: number };
}

/** Set up the bottom wheel, and a matching top wheel when there are two, to launch at `speed` in m/s. */
export const station = (s: ShotSettings, dual: boolean, drive: Drive, speed: number): Station => {
  const { fire, required, inertia } = shooter({ ...s, topMm: s.bottomMm, bias: 0 }, dual);
  const goal = required(speed);
  const ceiling = noLoadCeiling(drive);
  return {
    drive,
    inertia,
    goal,
    hold: Math.min(goal, ceiling),
    reachable: goal < ceiling,
    fire: (rpm) => {
      const { speed, bottom } = fire(rpm);
      return { speed, after: bottom.after };
    },
  };
};

/** One ball in a {@link FeedRun}. */
export interface FedBall {
  /** Counts up from 1 for the first ball of the run. */
  n: number;
  ms: number;
  /** Wheel RPM just before and after contact. */
  before: number;
  after: number;
  speed: number;
}

/** What the feeder is doing. `one` stops it after the next ball. */
export type Feeder = "off" | "one" | "stream";

/** Shooter state at one instant. Time is in ms of real motion, with the first ball at zero. */
export interface FeedRun {
  feeder: Feeder;
  ms: number;
  rpm: number;
  /** Wheel rotation since the run started. */
  turns: number;
  /** How far the next ball is from the wheel, in ball spacings from 0 to 1. */
  gap: number;
  /** A finished picture that keeps every shot and doesn't play. A live run keeps the last {@link FEED_WINDOW_MS}. */
  snapshot: boolean;
  balls: FedBall[];
  trace: [number, number][];
}

/** How much history a live {@link FeedRun} keeps, in ms. */
export const FEED_WINDOW_MS = 300;

/** Time the feeder takes to bring a waiting ball to the wheel, in ms. */
const FEED_LEAD_MS = 20;

/** A wheel holding speed with a ball waiting. */
export const startRun = ({ hold }: Station, feeder: Feeder): FeedRun => ({
  feeder,
  ms: -FEED_LEAD_MS,
  rpm: hold,
  turns: 0,
  gap: 1,
  snapshot: false,
  balls: [],
  trace: [[-FEED_LEAD_MS, hold]],
});

/** A live run is done. The feeder has stopped, the wheel is back at its best speed, and the last recovery has moved into view. */
export const isSettled = ({ hold, reachable }: Station, { feeder, ms, rpm, balls }: FeedRun) => {
  if (feeder !== "off") return false;
  const quiet = ms - (balls.at(-1)?.ms ?? -Infinity);
  return quiet >= RECOVERY_LIMIT_MS || (quiet >= FEED_WINDOW_MS / 2 && (!reachable || rpm >= hold));
};

/** Advance a run by whole milliseconds. Balls enter every `interval` ms in a stream, whether or not the wheel is ready. */
export const advance = (at: Station, run: FeedRun, interval: number, steps: number): FeedRun => {
  let { feeder, ms, rpm, turns, gap } = run;
  const balls = [...run.balls];
  const trace = [...run.trace];
  for (let i = 0; i < steps; i++) {
    ms++;
    turns += rpm / 60000;
    rpm = stepRpm(at.drive, at.inertia, rpm, at.goal);
    trace.push([ms, rpm]);
    if (feeder === "off") continue;
    gap -= 1 / (feeder === "one" || balls.length === 0 ? FEED_LEAD_MS : interval);
    // Allow for rounding in the repeated subtraction, so a ball never enters 1 ms late.
    if (gap > 1e-9) continue;
    gap = 1;
    const { speed, after } = at.fire(rpm);
    balls.push({ n: (balls.at(-1)?.n ?? 0) + 1, ms, before: rpm, after, speed });
    rpm = after;
    trace.push([ms, rpm]);
    if (feeder === "one") feeder = "off";
  }
  const oldest = run.snapshot ? -Infinity : ms - FEED_WINDOW_MS;
  return {
    snapshot: run.snapshot,
    feeder,
    ms,
    rpm,
    turns,
    gap,
    // Keep the latest ball, however old, so the next one is numbered after it.
    balls: balls.filter((ball, i) => ball.ms >= oldest || i === balls.length - 1),
    trace: trace.filter(([t]) => t >= oldest),
  };
};

/**
 * Snapshot of `count` balls and the recovery that follows. After a batch, the recovery gets no more time than the shots
 * did, so a slow drive can't squeeze them into one corner of the chart.
 */
export const playOut = (at: Station, interval: number, count: number) => {
  const shots = (count - 1) * interval;
  const fed = advance(at, { ...startRun(at, "stream"), snapshot: true }, interval, FEED_LEAD_MS + shots);
  const wait = at.reachable ? recovery(at.drive, at.inertia, fed.rpm, at.goal).ms : 0;
  const tail = Math.max(FEED_WINDOW_MS / 2, Math.min(wait, shots || RECOVERY_LIMIT_MS));
  return advance(at, { ...fed, feeder: "off" }, interval, tail);
};

/** Exit speed in m/s and wheel RPM after contact for the first `count` balls in a stream. */
export const streamShots = (at: Station, interval: number, count: number) => {
  let rpm = at.hold;
  return Array.from({ length: count }, () => {
    const { speed, after } = at.fire(rpm);
    rpm = after;
    for (let ms = 0; ms < interval; ms++) rpm = stepRpm(at.drive, at.inertia, rpm, at.goal);
    return { speed, after };
  });
};
