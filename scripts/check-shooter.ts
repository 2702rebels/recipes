import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { exampleSpeed, flight, initialAim, initialDrive, initialShot, shooter, trajectory } from "../lib/shooter";
import { noLoadCeiling, recovery, shotEnergy, station, streamShots } from "../lib/shooter-drive";

const chapter = readFileSync("content/docs/mechanisms/shooter-design.mdx", "utf8").replaceAll("**", "");
const check = (section: number, ...values: string[]) => {
  const text = chapter.split(`## 7.${section} `)[1].split("\n## ")[0];
  for (const value of values) assert(text.includes(value), `Check §7.${section}. The model gives ${value}.`);
};
const rpm = (n: number) => `${Math.round(n).toLocaleString("en-US")} RPM`;
const speed = (v: number) => `${v.toFixed(2)} m/s`;

const { distance, height, target, angle } = initialAim;
const path = trajectory(distance, height, target, angle)!;
const hood = station(initialShot, false, initialDrive, exampleSpeed);
const slow = hood.fire(3000);
const miss = flight(initialAim, slow.speed)!;
check(
  1,
  speed(path.speed),
  `${path.time.toFixed(3)} s`,
  `${(-path.arrival).toFixed(1)}° below`,
  speed(slow.speed),
  `${miss.arrival!.height.toFixed(2)} m`
);
assert(trajectory(distance, height, target, 25)!.arrival > 0);
assert.equal(trajectory(distance, height, target, 15), null);
assert(chapter.includes(`${speed(path.vx)} forward and ${speed(path.vy)} up`));

const unequal = shooter({ ...initialShot, topMm: 100, bottomMm: 150 }, true).fire(1800);
check(
  2,
  `${(2 * exampleSpeed).toFixed(1)} m/s`,
  `${exampleSpeed.toFixed(1)} m/s`,
  speed(unequal.speed),
  `${rpm(-unequal.spinRpm)} of backspin`
);
assert(shooter({ ...initialShot, topMm: 150, bottomMm: 100 }, true).fire(1800).spinRpm > 0);

const heavier = station({ ...initialShot, inertia: 2 * initialShot.inertia }, false, initialDrive, exampleSpeed);
const twin = station(initialShot, true, initialDrive, exampleSpeed);
const energy = shotEnergy(initialShot, false, hood.goal, 1);
const q = ((initialShot.mass / 1000) * (initialShot.bottomMm / 2000) ** 2) / hood.inertia;
assert(chapter.includes(`q=${q.toFixed(3)}`));
check(
  3,
  rpm(hood.goal),
  rpm(hood.fire(hood.goal).after),
  rpm(twin.goal),
  rpm(heavier.goal),
  rpm(noLoadCeiling(initialDrive)),
  rpm(noLoadCeiling({ ...initialDrive, ratio: 1.6 })),
  `${Math.round(energy.start)} joules`,
  ...[energy.wheel, energy.motion, energy.spin, energy.lost].map((j) => `${j.toFixed(1)} J`)
);

const extraMotor = station(initialShot, false, { ...initialDrive, count: 2 }, exampleSpeed);
const recoveryMs = (at: typeof hood) => recovery(at.drive, at.inertia, at.fire(at.goal).after, at.goal).ms;
assert.equal(recoveryMs(heavier), recoveryMs(hood));
const stream = streamShots(hood, 40, 10);
const drop = (at: typeof hood) => Math.round(at.goal - at.fire(at.goal).after);
check(
  4,
  `${drop(hood)} to ${drop(heavier)} RPM`,
  `${1000 / 40} balls per second`,
  `${1000 / 50} balls per second`,
  `${recoveryMs(hood)} ms`,
  `${recoveryMs(extraMotor)} ms`,
  `${50 - recoveryMs(hood)} ms to spare`,
  `ball 2 at ${speed(stream[1].speed)}`,
  `ball 10 at ${speed(stream[9].speed)}`
);
assert(streamShots(hood, 50, 10).every((ball) => speed(ball.speed) === speed(exampleSpeed)));

const limited = station(
  { ...initialShot, inertia: 5 },
  false,
  { ...initialDrive, count: 4, ratio: 3, efficiency: 100, limit: 150 },
  exampleSpeed
);
assert(!limited.reachable);
assert(streamShots(limited, 40, 10).every((ball) => ball.speed <= limited.fire(limited.hold).speed));
console.log("Shooter Design examples match the model.");
