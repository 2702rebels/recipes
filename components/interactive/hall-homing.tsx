"use client";

import { useState } from "react";

import {
  degreesPerRotorTurn,
  hallSolve,
  hallTriggered,
  hallWindowFits,
  rotorAngleAt,
  type HallHoming as Homing,
} from "@/lib/homing";

import { fmt, Readout, Slider, Widget } from "./controls";
import { px } from "./vision-views";

const TRUTH = "var(--color-plot-4)";
const GOOD = "var(--color-plot-3)";
const BAD = "var(--color-plot-2)";
const MUTED = "var(--color-plot-muted)";
const ROTOR = "var(--color-plot-1)";
const WINDOW = "var(--color-plot-zone-2)";

/** Defaults that reproduce the worked example on the Limit Switches and Hall Effect Sensors page. */
const DEFAULT_GEAR = 50;
const DEFAULT_WINDOW = 3;
const DEFAULT_ANGLE = 1.2;
/** The rotor's angle with the turret at home. Any value works. It depends on how the gears happened to mesh. */
const HOME_PHASE = 0.37;
/** Half the width of the view, in turret degrees. */
const SPAN = 15;
/** Distance used to turn an angle error into a miss to the side. */
const RANGE_M = 5;

const W = 640;
const H = 250;
const PAD = { top: 26, right: 16, bottom: 40, left: 52 };

/**
 * The rotor's absolute angle against turret angle near home: a sawtooth that repeats every rotor turn. The sensor's
 * window picks which tooth of the sawtooth the turret is on, and the rotor reading says where on it.
 */
const SawtoothView = ({ h, angle }: { h: Homing; angle: number }) => {
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const sx = (deg: number) => px(PAD.left + ((deg + SPAN) / (2 * SPAN)) * innerW);
  const sy = (rot: number) => px(PAD.top + innerH - rot * innerH);
  const per = degreesPerRotorTurn(h);
  const rotor = rotorAngleAt(h, angle);
  const solution = hallSolve(h, rotor, SPAN);
  const triggered = hallTriggered(h, angle);
  const fits = hallWindowFits(h);

  // Turret angles where the rotor angle wraps from 1 back to 0.
  const first = Math.ceil((-SPAN / 360) * h.gear + h.homePhase - 1);
  const segments: string[] = [];
  const wraps: number[] = [];
  for (let j = first; ; j++) {
    const start = ((j - h.homePhase) / h.gear) * 360;
    if (start > SPAN) break;
    const end = start + per;
    const x0 = Math.max(start, -SPAN);
    const x1 = Math.min(end, SPAN);
    if (x1 <= x0) continue;
    segments.push(`M${sx(x0)},${sy(rotorAngleAt(h, x0 + 1e-9))}L${sx(x1)},${sy(x1 >= end ? 1 : rotorAngleAt(h, x1))}`);
    if (end < SPAN) wraps.push(end);
  }

  const ticks: number[] = [];
  for (let v = -SPAN; v <= SPAN; v += 5) ticks.push(v);

  return (
    <figure className="m-0">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Rotor angle against turret angle near home, with the sensor's window and the turret angles that match the rotor reading"
        className="h-auto w-full">
        <rect
          x={sx(-h.window / 2)}
          y={PAD.top}
          width={sx(h.window / 2) - sx(-h.window / 2)}
          height={innerH}
          fill={WINDOW}
        />
        <text
          x={sx(0)}
          y={PAD.top - 8}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-[11px]">
          Sensor sees the magnet
        </text>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={sy(t)}
              y2={sy(t)}
              className="stroke-fd-border"
            />
            <text
              x={PAD.left - 8}
              y={sy(t)}
              textAnchor="end"
              dominantBaseline="middle"
              className="fill-fd-muted-foreground text-[11px]">
              {t}
            </text>
          </g>
        ))}
        {ticks.map((t) => (
          <text
            key={t}
            x={sx(t)}
            y={H - PAD.bottom + 16}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            {t === 0 ? "Home" : t}
          </text>
        ))}
        <text
          x={PAD.left + innerW / 2}
          y={H - 6}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          Turret angle from home (°)
        </text>
        <text
          transform={`translate(14 ${PAD.top + innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          Rotor angle (rotations)
        </text>
        {wraps.map((x) => (
          <line
            key={x}
            x1={sx(x)}
            x2={sx(x)}
            y1={sy(0)}
            y2={sy(1)}
            stroke={MUTED}
            strokeDasharray="2 4"
          />
        ))}
        <path
          d={segments.join("")}
          fill="none"
          stroke={ROTOR}
          strokeWidth={2}
        />
        <line
          x1={PAD.left}
          x2={W - PAD.right}
          y1={sy(rotor)}
          y2={sy(rotor)}
          stroke={MUTED}
          strokeDasharray="6 4"
        />
        <line
          x1={sx(angle)}
          x2={sx(angle)}
          y1={PAD.top}
          y2={PAD.top + innerH}
          stroke={TRUTH}
          strokeWidth={1.5}
          strokeDasharray="3 3"
        />
        <text
          x={sx(angle) + (angle > SPAN * 0.5 ? -4 : 4)}
          y={PAD.top + 12}
          textAnchor={angle > SPAN * 0.5 ? "end" : "start"}
          fill={TRUTH}
          className="text-[11px]">
          Turret
        </text>
        {solution.candidates.map((c) => {
          const inside = hallTriggered(h, c);
          const color = !triggered || !inside ? MUTED : solution.ambiguous || !fits ? BAD : GOOD;
          return (
            <circle
              key={c}
              cx={sx(c)}
              cy={sy(rotor)}
              r={inside ? 5.5 : 4}
              fill={inside && triggered ? color : "var(--color-fd-card)"}
              stroke={color}
              strokeWidth={2}
            />
          );
        })}
      </svg>
    </figure>
  );
};

/**
 * Homing a turret with a hall effect sensor and the rotor angle. The sensor sees a magnet on the turret gear and narrows
 * the turret angle to a window of a few degrees. The motor's absolute rotor angle, which repeats every rotor turn, picks
 * the exact angle inside it. Works as long as the window is narrower than one rotor turn of turret travel.
 */
export const HallHoming = () => {
  const [angle, setAngle] = useState(DEFAULT_ANGLE);
  const [windowWidth, setWindowWidth] = useState(DEFAULT_WINDOW);
  const [gear, setGear] = useState(DEFAULT_GEAR);

  const h: Homing = { gear, window: windowWidth, homePhase: HOME_PHASE };
  const per = degreesPerRotorTurn(h);
  const rotor = rotorAngleAt(h, angle);
  const triggered = hallTriggered(h, angle);
  const solution = hallSolve(h, rotor, SPAN);
  const rotorError = solution.angle - angle;
  const sideways = (deg: number) => Math.tan((Math.abs(deg) * Math.PI) / 180) * RANGE_M * 100;

  let status: string;
  if (!triggered) {
    status =
      "The sensor doesn't see the magnet, so the turret isn't homed. Flash the LEDs and keep it from aiming until someone turns it over the sensor.";
  } else if (solution.ambiguous) {
    const choice =
      Math.abs(rotorError) < 1e-6
        ? "happens to be right here, but the code can't know that"
        : `is ${fmt(Math.abs(rotorError), 3)}° off`;
    status = `The window is wider than one rotor turn (${fmt(per, 3)}°), so ${solution.inWindow.length} turret angles in the window give this rotor reading. Taking the one nearest home, ${fmt(solution.angle, 3)}°, ${choice}.`;
  } else if (!hallWindowFits(h)) {
    status = `Unsafe: the window isn't narrower than one rotor turn (${fmt(per, 3)}°). At this turret angle only one angle in the window gives the rotor reading, ${fmt(solution.angle, 3)}° from home. Nearer the window's edges two do, and the answer can be a whole rotor turn off. Narrow the window or lower the gear ratio.`;
  } else {
    status = `Only one turret angle in the window gives this rotor reading: ${fmt(solution.angle, 3)}° from home. Calling it home instead would be ${fmt(Math.abs(angle), 2)}° off, about ${fmt(sideways(angle), 2)} cm to the side at ${RANGE_M} m.`;
  }

  return (
    <Widget title="Hall effect sensor plus rotor angle">
      <div className="grid gap-4 sm:grid-cols-3">
        <Slider
          label="Turret angle when the sensor is read"
          value={angle}
          min={-10}
          max={10}
          step={0.1}
          format={(v) => `${v.toFixed(1)}°`}
          onChange={setAngle}
        />
        <Slider
          label="Sensor window width"
          value={windowWidth}
          min={1}
          max={20}
          step={0.5}
          format={(v) => `${fmt(v)}°`}
          onChange={setWindowWidth}
        />
        <Slider
          label="Gear ratio (rotor turns per turret turn)"
          value={gear}
          min={10}
          max={200}
          step={1}
          format={(v) => `${v}:1`}
          onChange={setGear}
        />
      </div>

      <SawtoothView
        h={h}
        angle={angle}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Readout
          label="One rotor turn"
          value={fmt(per, 3)}
          unit="° of turret"
        />
        <Readout
          label="Rotor angle"
          value={fmt(rotor, 3)}
          unit="rot"
        />
        <Readout
          label="Error: call it home"
          value={triggered ? fmt(Math.abs(angle), 2) : "—"}
          unit="°"
        />
        <Readout
          label="Error: use the rotor angle"
          value={triggered ? fmt(Math.abs(rotorError) < 1e-9 ? 0 : Math.abs(rotorError), 3) : "—"}
          unit="°"
        />
      </div>
      <p
        className="text-sm"
        aria-live="polite">
        {status}
      </p>
      <p className="text-xs text-fd-muted-foreground">
        The sawtooth is the rotor&apos;s absolute angle, which the motor reads exactly but which repeats every{" "}
        {fmt(per, 3)}° of turret travel. The dashed line is the rotor reading, and each dot is a turret angle that gives
        it. The shaded band is where the sensor sees the magnet. Home is calibrated once by recording the rotor angle
        with the turret exactly at home. The model ignores backlash between the rotor and the turret, which adds to the
        window, and treats the window as the same from both directions.
      </p>
    </Widget>
  );
};
