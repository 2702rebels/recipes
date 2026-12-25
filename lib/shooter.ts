import { rpmToRadPerSec, type Commutation, type MotorId } from "./motors";

const g = 9.81;
const rad = rpmToRadPerSec(1);

/** Point in the vertical plane through the target: meters forward of the release and meters above the floor. */
export type FlightPoint = [number, number];

const positionAt = (vx: number, vy: number, height: number, t: number): FlightPoint => [
  vx * t,
  height + vy * t - (g * t * t) / 2,
];

const pathUntil = (vx: number, vy: number, height: number, time: number) =>
  Array.from({ length: 81 }, (_, i) => positionAt(vx, vy, height, (time * i) / 80));

const degrees = (radians: number) => (radians * 180) / Math.PI;

/**
 * Solve for the launch speed that carries the ball's center through the target. Distances are in meters and the angle is
 * in degrees above horizontal. Returns null when even a straight line at this angle can't pass above the target.
 */
export function trajectory(distance: number, height: number, target: number, angle: number) {
  if (distance <= 0 || Math.abs(angle) >= 90) return null;
  const slope = Math.tan((angle * Math.PI) / 180);
  const fall = height + distance * slope - target;
  // Aiming straight at the target would need infinite speed, so rounding error must not pass as a solution.
  if (fall < 1e-6) return null;
  const time = Math.sqrt((2 * fall) / g);
  const vx = distance / time;
  const vy = vx * slope;
  return {
    points: pathUntil(vx, vy, height, time),
    time,
    vx,
    vy,
    speed: Math.hypot(vx, vy),
    arrival: degrees(Math.atan2(vy - g * time, vx)),
  };
}

/** Where a shot starts and what it aims for. Lengths are in meters and the angle is in degrees above horizontal. */
export interface Aim {
  /** Horizontal distance from the release point to the target. */
  distance: number;
  /** Height of the ball's center at release. */
  height: number;
  /** Height of the target point. */
  target: number;
  angle: number;
}

/** Worked example used across the shooter pages. */
export const initialAim: Aim = { distance: 5, height: 1, target: 2.5, angle: 50 };

/** Launch speed in m/s that {@link initialAim} requires. */
export const exampleSpeed = trajectory(
  initialAim.distance,
  initialAim.height,
  initialAim.target,
  initialAim.angle
)!.speed;

/**
 * Wheel and ball diameters in mm, ball mass in g, and inertia per shaft in kg·cm². A fixed hood replaces the top wheel.
 * Bias raises the top wheel's RPM above the mean and lowers the bottom wheel's by the same percentage.
 */
export const initialShot = { bottomMm: 100, topMm: 100, ball: 150, mass: 220, inertia: 20, shape: 0.4, bias: 0 };

/** Motor settings per powered shaft. Ratio is rotor turns per wheel turn, and limit is stator amps per motor. */
export const initialDrive = {
  motor: "x60" as MotorId,
  mode: "foc" as Commutation,
  count: 1,
  ratio: 1.25,
  volts: 11,
  limit: 60,
  efficiency: 90,
};

/** RPM of one powered wheel on each side of a shot. */
export interface WheelRpm {
  before: number;
  after: number;
}

/** Team 449's fixed hood model, extended to two powered wheels on independent shafts. */
export function shooter(s: typeof initialShot, dual: boolean) {
  const inertia = s.inertia / 10000;
  const split = dual ? s.bias / 100 : 0;
  /** `push` and `twist` are the starting rim speeds needed per unit of ball speed and of surface speed from spin. */
  const wheel = (mm: number, share: number) => {
    const rim = (mm / 2000) * rad;
    const load = ((s.mass / 1000) * (mm / 2000) ** 2) / (2 * inertia);
    return { rim, share, push: 1 + load, twist: 1 + s.shape * load };
  };
  const bottom = wheel(s.bottomMm, 1 - split);
  const top = dual ? wheel(s.topMm, 1 + split) : null;
  // Solve the contact equations once per unit of mean starting RPM.
  const solve = () => {
    const below = bottom.rim * bottom.share;
    if (!top) {
      const speed = below / (bottom.push + bottom.twist);
      return { speed, spin: -speed };
    }
    const above = top.rim * top.share;
    const denominator = top.push * bottom.twist + top.twist * bottom.push;
    return {
      speed: (bottom.twist * above + top.twist * below) / denominator,
      spin: (bottom.push * above - top.push * below) / denominator,
    };
  };
  const perRpm = solve();
  /** Mean wheel RPM before contact for a launch speed in m/s. */
  const required = (speed: number) => speed / perRpm.speed;
  /**
   * Launch speed in m/s, ball spin (positive is topspin), and each powered wheel for a mean RPM before contact. `top` is
   * null under a hood.
   */
  const fire = (rpm: number) => {
    const speed = perRpm.speed * rpm;
    const spin = perRpm.spin * rpm;
    return {
      speed,
      spinRpm: spin / ((s.ball / 2000) * rad),
      bottom: { before: rpm * bottom.share, after: (speed - spin) / bottom.rim } satisfies WheelRpm,
      top: top && ({ before: rpm * top.share, after: (speed + spin) / top.rim } satisfies WheelRpm),
    };
  };
  return { fire, required, inertia };
}

/** What happens to a launched ball. A ball that is `short` reaches the floor before the target. */
export type Outcome = "hit" | "high" | "low" | "short";

/**
 * Fly a ball launched at `speed` in m/s until it covers the target point or touches the floor. Gravity is the only force.
 * Returns null when the ball has no speed.
 */
export function flight({ distance, height, target, angle }: Aim, speed: number, radius = initialShot.ball / 2000) {
  if (!(speed > 0)) return null;
  const direction = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(direction);
  const vy = speed * Math.sin(direction);
  const at = (t: number) => positionAt(vx, vy, height, t);

  const floorTime = (vy + Math.sqrt(vy ** 2 + 2 * g * Math.max(0, height - radius))) / g;
  const passTime = distance / vx;
  const passHeight = at(passTime)[1];
  /** The moment the ball reaches the target's distance, unless the floor stops it first. Miss is positive above the target. */
  const arrival =
    passTime <= floorTime
      ? {
          time: passTime,
          height: passHeight,
          miss: passHeight - target,
          angle: degrees(Math.atan2(vy - g * passTime, vx)),
        }
      : null;

  const outcome: Outcome = !arrival
    ? "short"
    : Math.abs(arrival.miss) <= radius
      ? "hit"
      : arrival.miss > 0
        ? "high"
        : "low";
  const time = outcome === "hit" ? passTime : floorTime;
  return { vx, vy, at, arrival, outcome, time, landing: vx * floorTime, points: pathUntil(vx, vy, height, time) };
}
