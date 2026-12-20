"use client";

import { useEffect, useRef, useState } from "react";

import { ArmLink, Plate, Hub } from "@/components/diagrams/hardware";
import { MOTORS } from "@/lib/motors";

import { ActionButton, fmt, Readout, Slider, Widget } from "./controls";

/** CTRE's worked example: a 35:1 arm with kG = 21 A and kS = 3.5 A. */
const EXAMPLE = { kG: 21, kS: 3.5 };
const GEAR = 35;
const KT = MOTORS.x60.foc.kt;
const LENGTH = 0.5;
const G_ACCEL = 9.81;
const LIMIT = (80 * Math.PI) / 180;
const DT = 0.001;
const STEP_AMPS = 0.25;

type Outcome = "held" | "holds" | "falls" | "rises";

const OUTCOME_TEXT: Record<Outcome, string> = {
  held: "The simulated arm is supported at horizontal.",
  holds: "Released. The arm stays put.",
  falls: "Released. The arm falls.",
  rises: "Released. The arm rises.",
};

/**
 * A simulated arm with hidden kG and kS. The reader finds kG − kS (smallest current that holds) and kG + kS (largest
 * current that does not lift) with PID off, then checks the midpoint and half-width against the true values.
 */
export const BracketingSimulator = () => {
  const [truth, setTruth] = useState(EXAMPLE);
  const [kG, setKG] = useState(10);
  const [outcome, setOutcome] = useState<Outcome>("held");
  const [angle, setAngle] = useState(0);
  const [low, setLow] = useState<number | null>(null);
  const [high, setHigh] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const state = useRef({ theta: 0, omega: 0 });

  const mass = (truth.kG * GEAR * KT) / (G_ACCEL * LENGTH);
  const inertia = mass * LENGTH ** 2;

  // Animate the released arm. Motor torque follows kG·cos(θ) (Arm_Cosine), so it scales with gravity at every angle.
  useEffect(() => {
    if (outcome === "held") return;
    let frame = 0;
    let last = performance.now();
    const staticFriction = truth.kS * GEAR * KT;
    const step = (now: number) => {
      const s = state.current;
      let remaining = Math.min((now - last) / 1000, 0.05);
      last = now;
      while (remaining > 0) {
        const drive = GEAR * KT * (kG - truth.kG) * Math.cos(s.theta);
        let torque: number;
        if (Math.abs(s.omega) < 1e-4 && Math.abs(drive) <= staticFriction) {
          s.omega = 0;
          torque = 0;
        } else {
          const dir = Math.abs(s.omega) > 1e-4 ? Math.sign(s.omega) : Math.sign(drive);
          torque = drive - 0.8 * staticFriction * dir;
        }
        s.omega += (torque / inertia) * DT;
        s.theta += s.omega * DT;
        if (Math.abs(s.theta) >= LIMIT) {
          s.theta = Math.sign(s.theta) * LIMIT;
          s.omega = 0;
        }
        remaining -= DT;
      }
      setAngle(s.theta);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [outcome, kG, truth, inertia]);

  const release = () => {
    state.current = { theta: 0, omega: 0 };
    const diff = kG - truth.kG;
    setOutcome(diff < -truth.kS ? "falls" : diff > truth.kS ? "rises" : "holds");
  };

  const hold = () => {
    state.current = { theta: 0, omega: 0 };
    setAngle(0);
    setOutcome("held");
  };

  const changeKG = (v: number) => {
    setKG(v);
    hold();
  };

  const newArm = () => {
    const nextKG = Math.round((8 + Math.random() * 22) / STEP_AMPS) * STEP_AMPS;
    const nextKS = Math.round((1 + Math.random() * 4) / STEP_AMPS) * STEP_AMPS;
    setTruth({ kG: nextKG, kS: nextKS });
    setLow(null);
    setHigh(null);
    setRevealed(false);
    hold();
  };

  const estimate = low !== null && high !== null && high >= low ? { kG: (high + low) / 2, kS: (high - low) / 2 } : null;

  // Arm drawing: pivot on the left, positive angle is up.
  const px = 62;
  const py = 145;
  const len = 121;
  const degrees = (angle * 180) / Math.PI;
  const tick = (r: number, deg: number) => [
    (px + r * Math.cos((deg * Math.PI) / 180)).toFixed(2),
    (py - r * Math.sin((deg * Math.PI) / 180)).toFixed(2),
  ];

  return (
    <Widget title="Bracketing simulator">
      <div className="grid items-center gap-4 sm:grid-cols-[1fr_1.2fr]">
        <svg
          viewBox="0 -14 264 318"
          role="img"
          aria-label={`Arm at ${Math.round((angle * 180) / Math.PI)} degrees from horizontal`}
          className="h-auto w-full">
          <path
            d="M83 27A120 120 0 0 1 83 263"
            fill="none"
            stroke="var(--color-plot-muted)"
            strokeOpacity=".5"
            strokeDasharray="3 5"
          />
          {Array.from({ length: 17 }, (_, i) => {
            const deg = (i - 8) * 10;
            const [x1, y1] = tick(143, deg);
            const [x2, y2] = tick(deg % 30 === 0 ? 155 : 149, deg);
            return (
              <line
                key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--color-plot-muted)"
                strokeWidth={1.5}
              />
            );
          })}
          <path
            d={`M${px} ${py}H249`}
            stroke="var(--color-plot-muted)"
            strokeDasharray="4 4"
          />
          <text
            x={205}
            y={py + 17}
            className="fill-fd-muted-foreground text-[10px]">
            0° level
          </text>
          <path
            d="M18 222 49 140 69 143 57 222Z"
            fill="var(--color-metal)"
            stroke="var(--color-plot-graphite)"
          />
          <Plate
            x={7}
            y={218}
            width={58}
            height={12}
          />
          <path
            d="M35 205 51 171 48 205Z"
            fill="var(--color-plot-graphite)"
          />
          <g transform={`translate(${px} ${py}) rotate(${-degrees})`}>
            <ArmLink
              length={len}
              color="var(--color-plot-4)"
            />
            <Plate
              x={len - 13}
              y={-19}
              width={26}
              height={38}
              radius={5}
              color="var(--color-plot-2)"
            />
            <Hub
              x={len}
              r={7}
            />
            <path
              d="M138 -4 145 0 138 4Z"
              fill="var(--color-plot-2)"
            />
          </g>
          <text
            x={31}
            y={py - 42}
            textAnchor="middle"
            className="fill-fd-foreground font-mono text-sm font-semibold">
            {degrees.toFixed(1)}°
          </text>
          {outcome === "held" && (
            <g>
              <Plate
                x={len + px - 19}
                y={py + 20}
                width={38}
                height={8}
              />
              <path
                d={`M${px + len} ${py + 28}v44`}
                stroke="var(--color-metal)"
                strokeWidth={9}
              />
              <Plate
                x={px + len - 19}
                y={218}
                width={38}
                height={12}
              />
              <text
                x={px + len + 18}
                y={243}
                textAnchor="middle"
                className="fill-fd-muted-foreground text-xs">
                Support
              </text>
            </g>
          )}
        </svg>

        <div className="flex flex-col gap-4">
          <Slider
            label="kG in stator amps (all other gains zero)"
            value={kG}
            min={0}
            max={40}
            step={STEP_AMPS}
            format={(v) => `${v.toFixed(2)} A`}
            onChange={changeKG}
          />
          <div className="flex flex-wrap gap-2">
            <ActionButton
              primary
              onClick={outcome === "held" ? release : hold}>
              {outcome === "held" ? "Release support" : "Reset to horizontal"}
            </ActionButton>
          </div>
          <p className="text-sm font-medium">{OUTCOME_TEXT[outcome]}</p>
          <div className="flex flex-wrap gap-2">
            <ActionButton
              disabled={outcome !== "holds"}
              onClick={() => setLow(kG)}>
              Record as lower bound
            </ActionButton>
            <ActionButton
              disabled={outcome !== "holds"}
              onClick={() => setHigh(kG)}>
              Record as upper bound
            </ActionButton>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Readout
          label="kG_low (smallest that holds)"
          value={low === null ? "—" : fmt(low, 4)}
          unit="A"
        />
        <Readout
          label="kG_high (largest that doesn't rise)"
          value={high === null ? "—" : fmt(high, 4)}
          unit="A"
        />
        <Readout
          label="Your kG = midpoint"
          value={estimate ? fmt(estimate.kG, 5) : "—"}
          unit="A"
          emphasis
        />
        <Readout
          label="Your kS = half the gap"
          value={estimate ? fmt(estimate.kS, 4) : "—"}
          unit="A"
          emphasis
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ActionButton onClick={() => setRevealed((r) => !r)}>
          {revealed ? "Hide true values" : "Reveal true values"}
        </ActionButton>
        <ActionButton onClick={newArm}>New random arm</ActionButton>
        {revealed && (
          <span className="text-sm text-fd-muted-foreground">
            True kG = <strong className="text-fd-foreground">{fmt(truth.kG, 4)} A</strong>, kS ={" "}
            <strong className="text-fd-foreground">{fmt(truth.kS)} A</strong>. The bounds are{" "}
            {fmt(truth.kG - truth.kS, 4)} A and {fmt(truth.kG + truth.kS, 4)} A.
          </span>
        )}
      </div>

      <p className="text-xs text-fd-muted-foreground">
        A {GEAR}:1 arm on a Kraken X60 (FOC), started at horizontal each time. Motor output follows kG·cos(θ), as with
        GravityType = Arm_Cosine. Friction is modeled as a static threshold (kS) with slightly lower sliding friction.
        The first arm uses CTRE&apos;s worked example.
      </p>
    </Widget>
  );
};
