"use client";

import { Power } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";

import { crtReadings, crtSolve, crtUniqueRange, DEFAULT_CRT, gcd, lcm, wrapHalf, type CrtGearing } from "@/lib/homing";

import { ActionButton, fmt, Readout, Slider, Widget } from "./controls";
import { AMBER, BLUE } from "./illustration/materials";
import { TAU } from "./illustration/space";
import { TurretArt } from "./turret-art";
import { RING } from "./turret-art/layout";
import { px } from "./vision-views";

const GOOD = "var(--color-plot-3)";
const WARNING = "var(--color-plot-danger-line)";
const TRUTH = "var(--color-fd-foreground)";
const MUTED = "var(--color-plot-muted)";
const CARD = "var(--color-fd-card)";

/** Defaults that reproduce the worked example on the Two Encoders page. */
const DEFAULT_ANGLE = 225;
const DEFAULT_TRAVEL = 270;
/** Largest miss (teeth) the solver accepts. */
const ACCEPT = 0.25;

const CW = 640;
const CH = 252;
const PAD = { top: 30, right: 24, bottom: 54, left: 66 };
/** Top of the miss axis, in teeth. Taller stems are clipped. */
const Y_MAX = 2;

/** Every candidate from encoder A, as a stem whose height is how far encoder B misses it. */
const CandidateChart = ({
  solution,
  travel,
  truth,
  toothDeg,
}: {
  solution: ReturnType<typeof crtSolve>;
  travel: number;
  truth: number;
  toothDeg: number;
}) => {
  const innerW = CW - PAD.left - PAD.right;
  const innerH = CH - PAD.top - PAD.bottom;
  const sx = (deg: number) => px(PAD.left + ((deg + travel) / (2 * travel)) * innerW);
  const sy = (teeth: number) => px(PAD.top + innerH - (Math.min(teeth, Y_MAX) / Y_MAX) * innerH);
  const xStep = travel <= 180 ? 45 : travel <= 360 ? 90 : 180;
  const xTicks: number[] = [];
  for (let v = Math.ceil(-travel / xStep) * xStep; v <= travel + 1e-9; v += xStep) xTicks.push(v);
  const accepted = solution.status === "ok";
  return (
    <figure className="m-0 @max-md:[&_text]:text-[20px]">
      <svg
        viewBox={`0 0 ${CW} ${CH}`}
        role="img"
        aria-label="Each turret angle that fits encoder A, with how many teeth encoder B misses it by"
        className="h-auto w-full">
        {[0, 0.5, 1, 1.5, 2].map((t) => (
          <g key={t}>
            <line
              x1={PAD.left}
              x2={CW - PAD.right}
              y1={sy(t)}
              y2={sy(t)}
              className={t === 0 ? "stroke-fd-muted-foreground/60" : "stroke-fd-border"}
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
        <line
          x1={PAD.left}
          x2={CW - PAD.right}
          y1={sy(ACCEPT)}
          y2={sy(ACCEPT)}
          stroke={GOOD}
          strokeDasharray="4 4"
        />
        {xTicks.map((t) => (
          <text
            key={t}
            x={sx(t)}
            y={CH - PAD.bottom + 21}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            {String(t).replace("-", "−")}
          </text>
        ))}
        <text
          x={PAD.left + innerW / 2}
          y={CH - 8}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          Candidate turret angle (°)
        </text>
        <text
          transform={`translate(18 ${PAD.top + innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          B error (teeth)
        </text>
        <line
          x1={sx(truth)}
          x2={sx(truth)}
          y1={PAD.top - 8}
          y2={PAD.top + innerH}
          stroke={TRUTH}
          strokeDasharray="3 4"
        />
        {solution.candidates.map((c, i) => {
          const x = sx(c.turret * 360);
          const miss = Math.abs(c.mismatch);
          const isBest = solution.status === "ambiguous" ? solution.matches.includes(c) : i === solution.best;
          const correct = Math.abs(c.turret * 360 - truth) < 1e-6;
          const color = isBest ? (accepted && correct ? GOOD : WARNING) : MUTED;
          return (
            <g key={i}>
              <line
                x1={x}
                x2={x}
                y1={sy(0)}
                y2={sy(miss)}
                stroke={color}
                strokeWidth={isBest ? 2.5 : 1.5}
              />
              {miss > Y_MAX ? (
                <path
                  d={`M${x - 4},${sy(Y_MAX) + 5}L${x},${sy(Y_MAX) - 1}L${x + 4},${sy(Y_MAX) + 5}`}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.5}
                />
              ) : (
                <circle
                  cx={x}
                  cy={sy(miss)}
                  r={isBest ? 5 : 3.5}
                  fill={isBest && accepted ? color : CARD}
                  stroke={color}
                  strokeWidth={isBest ? 2 : 1.5}
                />
              )}
            </g>
          );
        })}
        <text
          x={CW - PAD.right - 4}
          y={sy(ACCEPT) - 5}
          textAnchor="end"
          fill={GOOD}
          stroke={CARD}
          strokeWidth={4}
          paintOrder="stroke"
          className="text-[11px]">
          {`Accept at most ¼ tooth (${fmt(ACCEPT * toothDeg, 2)}°)`}
        </text>
        <text
          x={sx(truth) + (truth > travel * 0.6 ? -4 : 4)}
          y={PAD.top - 10}
          textAnchor={truth > travel * 0.6 ? "end" : "start"}
          fill={TRUTH}
          stroke={CARD}
          strokeWidth={4}
          paintOrder="stroke"
          className="text-[11px]">
          True angle
        </text>
      </svg>
    </figure>
  );
};

const clamp = (deg: number, limit: number) => Math.min(limit, Math.max(-limit, deg));
const degrees = (angle: number) => `${Number(angle.toFixed(2))}°`.replace("-", "−");
const turns = (value: number) => `${((Math.round(value * 1000) % 1000) / 1000).toFixed(3)} rot`;

const resultText = (solution: ReturnType<typeof crtSolve>, angle: number) => {
  const { candidates, matches, best, status, turret } = solution;
  const miss = (n: number) => {
    const t = Math.abs(n);
    return t < 1e-8 ? "0 teeth" : Math.abs(t - 1) < 1e-8 ? "1 tooth" : `${fmt(t, 4)} teeth`;
  };
  if (status === "ambiguous") {
    const which =
      matches.length === 2
        ? matches.map((c) => degrees(c.turret * 360)).join(" and ") + " both fit"
        : `${matches.length} angles fit both encoders`;
    return `Ambiguous. ${which}. The readings repeat within the allowed travel.`;
  }
  if (best < 0) return "No angle in the allowed travel fits A. Keep the turret still.";
  if (status === "refused")
    return `No match. The nearest angle misses B by ${miss(candidates[best].mismatch)}. Keep the turret still.`;
  const error = Math.abs(turret * 360 - angle);
  if (error > 1e-6)
    return `Wrong match. The solver accepts ${degrees(turret * 360)}, an error of ${degrees(error)}. The shifted B reading fits a different angle.`;
  if (candidates.length === 1)
    return `Only ${degrees(turret * 360)} fits A within the travel. B agrees within tolerance.`;
  const runnerUp = Math.min(...candidates.filter((_, i) => i !== best).map((c) => Math.abs(c.mismatch)));
  const residual = Math.abs(candidates[best].mismatch);
  const agreement = residual < 1e-8 ? "B matches exactly." : `B is off by ${miss(residual)}.`;
  return `${candidates.length} angles fit A. Only ${degrees(turret * 360)} fits both. ${agreement} The next closest angle misses by ${miss(runnerUp)}.`;
};

type Step = { from: number; to: number; durationMs: number };

const pointerTurns = (event: PointerEvent<SVGCircleElement>) => {
  const matrix = event.currentTarget.getScreenCTM();
  if (!matrix) return null;
  const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
  // Near the center even a tiny move can reverse the heading.
  return Math.hypot(x, y) < RING * 0.2 ? null : Math.atan2(y, x) / TAU;
};

/** Rotate a turret by hand and recover its position from two single-turn encoders after a power cycle. */
export const CrtTurret = () => {
  const [angle, setAngle] = useState(DEFAULT_ANGLE);
  const [travel, setTravel] = useState(DEFAULT_TRAVEL);
  const [gearing, setGearing] = useState(DEFAULT_CRT);
  const [disagreement, setDisagreement] = useState(0);
  const [powered, setPowered] = useState(true);
  const [step, setStep] = useState<Step | null>(null);
  const drag = useRef<{ id: number; pointer: number | null; angle: number } | null>(null);
  const { a, b, turret } = gearing;
  const toothDeg = 360 / turret;
  const repeatDeg = a * toothDeg;
  const readings = crtReadings(gearing, angle / 360, disagreement / 360);
  const solution = crtSolve(gearing, readings.a, readings.b, -travel / 360, travel / 360, ACCEPT);
  const shared = gcd(a, b);
  const solved = powered && !step && solution.status === "ok";

  useEffect(() => {
    if (!step) return;
    let last: number | undefined;
    let elapsed = 0;
    const tick = (now: number) => {
      // Advance by less than half a tooth even if a slow frame or hidden tab interrupts the move.
      elapsed += Math.min(40, now - (last ?? now));
      last = now;
      const fraction = Math.min(1, elapsed / step.durationMs);
      if (fraction === 1) {
        setAngle(step.to);
        setStep(null);
        return;
      }
      setAngle(step.from + (step.to - step.from) * fraction);
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [step]);

  const hold = () => {
    drag.current = null;
    setStep(null);
  };
  const changeGear = (key: keyof CrtGearing, teeth: number) => {
    hold();
    setGearing((prev) => ({ ...prev, [key]: teeth }));
  };
  const turnA = (sign: 1 | -1) => {
    const target = angle + sign * repeatDeg;
    const to = clamp(target, travel);
    return (
      <ActionButton
        disabled={step !== null || Math.abs(target - to) > 1e-8}
        onClick={() => {
          hold();
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setAngle(to);
          else setStep({ from: angle, to, durationMs: a * 100 });
        }}>
        {sign === 1 ? "+1 turn of A" : "−1 turn of A"}
      </ActionButton>
    );
  };
  const grab = (event: PointerEvent<SVGCircleElement>) => {
    if (event.button !== 0 || drag.current) return;
    const pointer = pointerTurns(event);
    if (pointer === null) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setStep(null);
    drag.current = { id: event.pointerId, pointer, angle };
  };
  const turn = (event: PointerEvent<SVGCircleElement>) => {
    const active = drag.current;
    if (active?.id !== event.pointerId) return;
    const next = pointerTurns(event);
    if (next !== null && active.pointer !== null) {
      active.angle = clamp(active.angle + 360 * wrapHalf(next - active.pointer), travel);
      setAngle(active.angle);
    }
    active.pointer = next;
  };
  const release = (event: PointerEvent<SVGCircleElement>) => {
    if (drag.current?.id === event.pointerId) drag.current = null;
  };

  const gearControl = (key: keyof CrtGearing, name: string, color: string | undefined, display: string) => {
    const isRing = key === "turret";
    return (
      <div className="grid min-w-0 gap-1 px-1.5 @md:px-4 print:[&_input]:hidden">
        <Slider
          label={
            <span className="flex items-center gap-1 text-xs">
              {color && (
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
              )}
              {isRing ? (
                name
              ) : (
                <>
                  <span className="@max-md:sr-only">Pinion </span>
                  {name}
                </>
              )}
            </span>
          }
          value={gearing[key]}
          min={isRing ? 120 : 10}
          max={isRing ? 260 : 40}
          step={1}
          format={(v) => `${v}T`}
          onChange={(v) => changeGear(key, v)}
        />
        <div className="text-center font-mono text-xs tabular-nums @md:text-base">{display}</div>
      </div>
    );
  };

  return (
    <Widget title="Two encoders on a turret gear">
      <div className="@container grid gap-3">
        <div className="overflow-hidden rounded-xl border border-fd-border">
          <div className="illustration select-none [&_svg]:block">
            <TurretArt
              gearing={gearing}
              angleDeg={angle}
              ringEvents={{
                onPointerDown: grab,
                onPointerMove: turn,
                onPointerUp: release,
                onPointerCancel: release,
                onLostPointerCapture: release,
              }}
            />
          </div>
          <div className="grid grid-cols-3 divide-x divide-fd-border border-t border-fd-border py-2">
            {gearControl("a", "A", AMBER, powered ? turns(readings.a) : "Off")}
            {gearControl("turret", "Ring", undefined, degrees(angle))}
            {gearControl("b", "B", BLUE, powered ? turns(readings.b) : "Off")}
          </div>
        </div>
        <div className="grid grid-cols-2 items-center gap-2 @md:grid-cols-[auto_1fr_auto] print:hidden">
          {turnA(-1)}
          <div className="col-span-2 row-start-1 @md:col-span-1 @md:col-start-2">
            <Slider
              label="Turret angle"
              value={Number(angle.toFixed(1))}
              min={-travel}
              max={travel}
              step={0.1}
              format={() => degrees(angle)}
              onChange={(v) => {
                hold();
                setAngle(v);
              }}
            />
          </div>
          {turnA(1)}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <span className="max-w-100 text-xs text-fd-muted-foreground">
            Drag the ring or use the slider. Step by {degrees(repeatDeg)} to turn pinion A once.
          </span>
          <ActionButton
            primary={!powered}
            onClick={() => {
              hold();
              setPowered(!powered);
            }}>
            <span className="inline-flex items-center gap-1.5">
              <Power
                size={14}
                aria-hidden
              />
              {powered ? "Power off" : "Power on"}
            </span>
          </ActionButton>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Readout
            label={`Unique range (${lcm(a, b)} teeth)`}
            value={fmt(crtUniqueRange(gearing) * 360, 5)}
            unit="°"
          />
          <Readout
            label="Solved angle"
            value={solved ? degrees(solution.turret * 360) : "—"}
            emphasis={solved && Math.abs(solution.turret * 360 - angle) < 1e-6}
          />
        </div>
        <p
          className="m-0 text-sm text-pretty"
          aria-live="polite">
          {!powered
            ? "Power is off. Move the ring by hand, then switch power on to recover its angle from the two readings."
            : step
              ? "Watch the two pinions. A will return to its starting mark."
              : resultText(solution, angle)}
        </p>
        {powered && (
          <CandidateChart
            solution={solution}
            travel={travel}
            truth={angle}
            toothDeg={toothDeg}
          />
        )}
        <div className="grid gap-3 border-t border-fd-border pt-3 print:[&_input]:hidden">
          <div className="grid gap-3 @md:grid-cols-2">
            <Slider
              label="Travel each way from center"
              value={travel}
              min={90}
              max={540}
              step={5}
              format={(v) => `±${v}°`}
              onChange={(v) => {
                hold();
                setTravel(v);
                setAngle(clamp(angle, v));
              }}
            />
            <Slider
              label="Encoder disagreement"
              value={disagreement}
              min={-2}
              max={2}
              step={0.05}
              format={(v) => `${v.toFixed(2)}°`.replace("-", "−")}
              onChange={setDisagreement}
            />
          </div>
          <p className="m-0 text-xs text-fd-muted-foreground">
            T means teeth. The pinions turn opposite the ring. Both encoders count up as the turret turns
            counterclockwise.{" "}
            {disagreement === 0
              ? "Both read zero at home."
              : `The error shifts B's reading by ${fmt(disagreement / toothDeg, 3).replace("-", "−")} ring teeth without moving the gears.`}
            {shared > 1 &&
              ` The pinions share a factor of ${shared}, so both readings repeat after ${lcm(a, b)} teeth.`}
          </p>
        </div>
      </div>
    </Widget>
  );
};
