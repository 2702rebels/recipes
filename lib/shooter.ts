import { MOTORS, maxCurrentAt, rpmToRadPerSec, type MotorId, type Commutation } from "./motors";

const g = 9.81;
const rad = rpmToRadPerSec(1);

/** Solve for launch speed in the vertical plane through the target. Distances are in metres. */
export function trajectory(distance: number, height: number, target: number, angle: number) {
  const slope = Math.tan((angle * Math.PI) / 180);
  const fall = height + distance * slope - target;
  if (fall <= 0) return null;
  const time = Math.sqrt((2 * fall) / g);
  const vx = distance / time,
    vy = vx * slope;
  const points = Array.from({ length: 81 }, (_, i): [number, number] => {
    const t = (time * i) / 80;
    return [vx * t, height + vy * t - (g * t * t) / 2];
  });
  return { points, time, vx, vy, speed: Math.hypot(vx, vy), arrival: (Math.atan2(vy - g * time, vx) * 180) / Math.PI };
}

/** Wheel and ball diameters in mm, mass in g and inertia per shaft in kg·cm². */
export const initialShot = { diameter: 100, diameter2: 100, ball: 150, mass: 220, inertia: 20, shape: 0.4, bias: 0 };

/** Team 449 fixed hood model and an independent-shaft extension for two powered wheels. */
export function shooter(s: typeof initialShot, dual: boolean) {
  const inertia = s.inertia / 10000;
  const split = dual ? s.bias / 100 : 0;
  const radius = s.diameter / 2000;
  const radius2 = s.diameter2 / 2000;
  const halfLoad = (r: number) => ((s.mass / 1000) * r ** 2) / (2 * inertia);
  // Solve the two contact equations once per unit of mean starting RPM.
  const a = 1 + halfLoad(radius);
  const b = 1 + s.shape * halfLoad(radius);
  const c = 1 + halfLoad(radius2);
  const d = 1 + s.shape * halfLoad(radius2);
  const top = radius * rad * (1 + split);
  const bottom = radius2 * rad * (1 - split);
  const denominator = a * d + b * c;
  const speedPerRpm = dual ? (d * top + b * bottom) / denominator : top / (a + b);
  const spinPerRpm = dual ? (c * top - a * bottom) / denominator : -speedPerRpm;
  const required = (speed: number) => speed / speedPerRpm;
  const fire = (rpm: number) => {
    const speed = speedPerRpm * rpm;
    const spin = spinPerRpm * rpm;
    const after = [(dual ? speed + spin : speed - spin) / (radius * rad)];
    if (dual) after.push((speed - spin) / (radius2 * rad));
    return { speed, spinRpm: spin / ((s.ball / 2000) * rad), after };
  };
  return { fire, required, inertia, targets: (rpm: number) => (dual ? [rpm * (1 + split), rpm * (1 - split)] : [rpm]) };
}

/** Motor settings per powered shaft. Ratio is rotor turns per wheel turn. */
export const initialDrive = {
  motor: "x60" as MotorId,
  mode: "foc" as Commutation,
  count: 1,
  ratio: 1.25,
  volts: 11,
  limit: 60,
  efficiency: 90,
};

/** Integrate full available torque to the setpoint, with a five-second display limit. */
export function recovery(d: typeof initialDrive, inertia: number, targets: number[], after: number[]) {
  const motor = MOTORS[d.motor][d.mode];
  const free = (motor.freeSpeedRpm * d.volts) / 12;
  const ceiling = free / d.ratio;
  const maxRatio = free / Math.max(...targets);
  if (maxRatio <= d.ratio) return { ceiling, maxRatio, curves: null };
  const curves = targets.map((goal, i) => {
    const start = after[i];
    const points: [number, number][] = [
      [0, goal],
      [0, start],
    ];
    let rpm = start;
    let ms = 0;
    while (rpm < goal && ms < 5000) {
      const stator = Math.min(d.limit, maxCurrentAt(motor, d.volts, rpm * rad * d.ratio));
      const torque = (stator * motor.kt * d.count * d.ratio * d.efficiency) / 100;
      rpm = Math.min(goal, rpm + torque / (1000 * inertia * rad));
      ms++;
      if (ms % 10 === 0 || rpm === goal) points.push([ms, rpm]);
    }
    return { points, ms: rpm < goal ? Infinity : ms, drop: goal - start };
  });
  return { ceiling, maxRatio, curves };
}
