"use client";

import { useState } from "react";

import { Hub } from "@/components/diagrams/hardware";
import { crtReadings, crtSolve, crtUniqueRange, DEFAULT_CRT, gcd, lcm, type CrtGearing } from "@/lib/homing";

import { fmt, Readout, Slider, Widget } from "./controls";
import { px } from "./vision-views";

const TRUTH = "var(--color-plot-4)";
const GOOD = "var(--color-plot-3)";
const BAD = "var(--color-plot-2)";
const MUTED = "var(--color-plot-muted)";
const METAL = "var(--color-metal)";
const INK = "var(--color-fd-foreground)";
const CARD = "var(--color-fd-card)";

/** Defaults that reproduce the worked example on the Two Encoders page. */
const DEFAULT_ANGLE = 225;
const DEFAULT_TRAVEL = 270;
/** Largest miss (teeth) the solver accepts. */
const ACCEPT = 0.25;

/** Point at `angle` (degrees, counterclockwise from up on screen) and `r` pixels from `(cx, cy)`. */
const polar = (cx: number, cy: number, r: number, angle: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [px(cx - r * Math.sin(a)), px(cy - r * Math.cos(a))];
};

/** Gear with one tooth per encoder pitch and a pointer measured counterclockwise from up. */
const Gear = ({
  cx,
  cy,
  r,
  teeth,
  angle,
  pointer,
}: {
  cx: number;
  cy: number;
  r: number;
  teeth: number;
  angle: number;
  pointer: string;
}) => {
  const pitch = 360 / teeth;
  const rim =
    Array.from({ length: teeth }, (_, i) => {
      const point = (delta: number, radius: number) => polar(cx, cy, radius, angle + (i + delta) * pitch).join(",");
      return `L${point(-0.35, r)} L${point(-0.2, r + 3)} L${point(0.2, r + 3)} L${point(0.35, r)}`;
    })
      .join("")
      .replace(/^L/, "M") + "Z";
  const [tx, ty] = polar(cx, cy, r - 4, angle);
  const ring = r > 50;
  return (
    <g>
      <path
        d={rim}
        stroke={MUTED}
        strokeWidth={0.8}
        fill={METAL}
        strokeLinejoin="round"
      />
      <circle
        cx={cx}
        cy={cy}
        r={r * 0.85}
        fill={CARD}
        stroke={MUTED}
      />
      <g transform={`translate(${cx} ${cy}) rotate(${-angle})`}>
        {Array.from({ length: ring ? 8 : 4 }, (_, i) => (
          <g
            key={i}
            transform={`rotate(${(i + 0.5) * (ring ? 45 : 90)})`}>
            <path
              d={`M0 ${-r * 0.21}V${-r * 0.83}`}
              stroke={METAL}
              strokeWidth={ring ? 8 : 4}
              opacity={0.7}
            />
            {ring && (
              <circle
                cy={-r * 0.92}
                r={2.3}
                fill="var(--color-plot-graphite)"
              />
            )}
          </g>
        ))}
        <circle
          r={r * 0.78}
          stroke={METAL}
          fill="none"
          strokeWidth={ring ? 3 : 1}
        />
        <circle
          r={r * 0.28}
          fill={METAL}
        />
      </g>
      <line
        x1={cx}
        y1={cy}
        x2={tx}
        y2={ty}
        stroke={pointer}
        strokeWidth={2.5}
        strokeLinecap="round"
      />
      <Hub
        x={cx}
        y={cy}
        r={ring ? 15 : 6}
      />
      <circle
        cx={tx}
        cy={ty}
        r={ring ? 4 : 2.3}
        fill={pointer}
        stroke={CARD}
      />
    </g>
  );
};

const GW = 280;
const GH = 320;

/** Top view of the turret gear and the two encoder pinions meshing with it. */
const GearView = ({ g, angle, readings }: { g: CrtGearing; angle: number; readings: { a: number; b: number } }) => {
  const cx = GW / 2;
  const cy = 179;
  const R = 88;
  // The pinions are drawn larger than scale so their pointers are visible.
  const radius = (teeth: number) => 10 + 0.75 * teeth;
  const pinions = [
    { label: "A", teeth: g.a, at: 42, reading: readings.a },
    { label: "B", teeth: g.b, at: -42, reading: readings.b },
  ];
  return (
    <svg
      viewBox={`0 0 ${GW} ${GH}`}
      role="img"
      aria-label={`Turret gear with ${g.turret} teeth at ${Math.round(angle)} degrees, with encoder pinions of ${g.a} and ${g.b} teeth`}
      className="mx-auto h-auto w-full max-w-xs">
      <Gear
        cx={cx}
        cy={cy}
        r={R}
        teeth={g.turret}
        angle={angle}
        pointer={TRUTH}
      />
      <text
        x={cx}
        y={cy + R + 24}
        textAnchor="middle"
        className="fill-fd-foreground text-xs font-semibold">
        {`Turret, ${g.turret}T`}
      </text>
      <text
        x={cx}
        y={cy + R + 40}
        textAnchor="middle"
        className="fill-fd-muted-foreground font-mono text-[11px]">
        {`${fmt(angle, 4)}°`}
      </text>
      {pinions.map((p) => {
        const r = radius(p.teeth);
        const [px0, py0] = polar(cx, cy, R + r + 3, p.at);
        // A pinion on the ring turns the opposite way. The encoder is inverted in its config to count with the turret.
        return (
          <g key={p.label}>
            <Gear
              cx={px0}
              cy={py0}
              r={r}
              teeth={p.teeth}
              angle={-p.reading * 360}
              pointer={INK}
            />
            <text
              x={px0}
              y={py0 - r - 20}
              textAnchor="middle"
              className="fill-fd-foreground text-xs font-semibold">
              {`${p.label}, ${p.teeth}T`}
            </text>
            <text
              x={px0}
              y={py0 - r - 7}
              textAnchor="middle"
              className="fill-fd-muted-foreground font-mono text-[11px]">
              {fmt(p.reading, 3)}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

const CW = 640;
const CH = 230;
const PAD = { top: 22, right: 16, bottom: 40, left: 52 };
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
    <figure className="m-0">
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
            y={CH - PAD.bottom + 16}
            textAnchor="middle"
            className="fill-fd-muted-foreground text-[11px]">
            {t}
          </text>
        ))}
        <text
          x={PAD.left + innerW / 2}
          y={CH - 6}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          Candidate turret angle (°)
        </text>
        <text
          transform={`translate(14 ${PAD.top + innerH / 2}) rotate(-90)`}
          textAnchor="middle"
          className="fill-fd-muted-foreground text-xs">
          Encoder B misses by (teeth)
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
          const isBest = i === solution.best;
          const correct = Math.abs(c.turret * 360 - truth) < 1e-6;
          const color = isBest ? (correct ? GOOD : BAD) : MUTED;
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

/**
 * Two absolute encoders on pinions with different tooth counts, meshed with one turret gear. Encoder A fits one
 * turret angle per turn of its pinion. The solver predicts encoder B for each and keeps the one that matches, if the
 * match is within a quarter tooth. Shows how the solve holds up as the encoders disagree, and where the range runs out.
 */
export const CrtTurret = () => {
  const [angleRaw, setAngle] = useState(DEFAULT_ANGLE);
  const [travel, setTravel] = useState(DEFAULT_TRAVEL);
  const [turretTeeth, setTurretTeeth] = useState(DEFAULT_CRT.turret);
  const [a, setA] = useState(DEFAULT_CRT.a);
  const [b, setB] = useState(DEFAULT_CRT.b);
  const [disagreement, setDisagreement] = useState(0);

  const g: CrtGearing = { turret: turretTeeth, a, b };
  const angle = Math.min(travel, Math.max(-travel, angleRaw));
  const toothDeg = 360 / turretTeeth;
  const readings = crtReadings(g, angle / 360, disagreement / 360);
  const solution = crtSolve(g, readings.a, readings.b, -travel / 360, travel / 360, ACCEPT);
  const unique = crtUniqueRange(g) * 360;
  const shared = gcd(a, b);
  const best = solution.best >= 0 ? solution.candidates[solution.best] : null;
  const solvedDeg = solution.turret * 360;
  const off = Number.isFinite(solvedDeg) ? solvedDeg - angle : Number.NaN;
  const fits = solution.candidates.filter((c) => Math.abs(c.mismatch) <= ACCEPT).map((c) => c.turret * 360);
  const bestMiss = Math.abs(best?.mismatch ?? Number.NaN);
  const runnerUp = Math.min(
    ...solution.candidates.filter((_, i) => i !== solution.best).map((c) => Math.abs(c.mismatch))
  );
  /** A miss in teeth, in words. */
  const teeth = (t: number) =>
    t < 0.005 ? "0 teeth" : t < 0.995 ? `${fmt(t, 2)} of a tooth` : t < 1.005 ? "1 tooth" : `${fmt(t, 2)} teeth`;

  let status: string;
  if (solution.status === "ambiguous") {
    const which =
      fits.length === 2
        ? `${fits.map((d) => `${fmt(d, 4)}°`).join(" and ")} both fit`
        : `${fits.length} candidates fit`;
    status = `Ambiguous: ${which}. The travel is longer than the unique range, so the code can't tell them apart.`;
  } else if (solution.status === "refused") {
    status = `Refused: the closest candidate misses encoder B by ${teeth(bestMiss)}, more than a quarter. The code should report an error and keep the turret still.`;
  } else if (Math.abs(off) > 1e-6) {
    status = `Wrong: ${fmt(solvedDeg, 4)}° is accepted, but it is ${fmt(Math.abs(off), 4)}° off. The encoders disagree by more than three quarters of a tooth, so a wrong candidate fits better than the right one.`;
  } else {
    status = `Solved: ${fmt(solvedDeg, 4)}°. Encoder B misses it by ${teeth(bestMiss)}${Number.isFinite(runnerUp) ? `, and the next best candidate by ${teeth(runnerUp)}` : ""}.`;
  }

  return (
    <Widget title="Two encoders on a turret gear">
      <div className="grid gap-5 sm:grid-cols-[minmax(0,17rem)_1fr]">
        <GearView
          g={g}
          angle={angle}
          readings={readings}
        />
        <div className="flex flex-col gap-4">
          <Slider
            label="Turret angle"
            value={angle}
            min={-travel}
            max={travel}
            step={0.5}
            format={(v) => `${fmt(v, 4)}°`}
            onChange={setAngle}
          />
          <Slider
            label="Travel each way from center"
            value={travel}
            min={90}
            max={540}
            step={5}
            format={(v) => `±${v}°`}
            onChange={setTravel}
          />
          <Slider
            label="Encoder disagreement"
            value={disagreement}
            min={-2}
            max={2}
            step={0.05}
            format={(v) => `${v.toFixed(2)}°, ${fmt(v / toothDeg, 2)} tooth`}
            onChange={setDisagreement}
          />
          <div className="grid grid-cols-3 gap-3">
            <Slider
              label="Turret"
              value={turretTeeth}
              min={120}
              max={260}
              step={1}
              format={(v) => `${v}T`}
              onChange={setTurretTeeth}
            />
            <Slider
              label="Pinion A"
              value={a}
              min={10}
              max={40}
              step={1}
              format={(v) => `${v}T`}
              onChange={setA}
            />
            <Slider
              label="Pinion B"
              value={b}
              min={10}
              max={40}
              step={1}
              format={(v) => `${v}T`}
              onChange={setB}
            />
          </div>
        </div>
      </div>

      <CandidateChart
        solution={solution}
        travel={travel}
        truth={angle}
        toothDeg={toothDeg}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Readout
          label={`Encoder A (${a}T)`}
          value={fmt(readings.a, 3)}
          unit="rot"
        />
        <Readout
          label={`Encoder B (${b}T)`}
          value={fmt(readings.b, 3)}
          unit="rot"
        />
        <Readout
          label={`Unique range (${lcm(a, b)} teeth)`}
          value={fmt(unique, 4)}
          unit="°"
        />
        <Readout
          label="Solved angle"
          value={Number.isFinite(solvedDeg) ? fmt(solvedDeg, 4) : "—"}
          unit="°"
          emphasis
        />
      </div>
      <p
        className="text-sm"
        aria-live="polite">
        {status}
        {shared > 1 && ` The pinions share a factor of ${shared}, which cuts the range to ${lcm(a, b)} teeth.`}
      </p>
      <p className="text-xs text-fd-muted-foreground">
        Top view, with the pinions drawn larger than scale. The pinions turn opposite to the turret, so each encoder is
        inverted in its config to count up as the turret turns positive (counterclockwise). Both read 0 with the turret
        at 0°. The chart has one stem for each turret angle in the travel that fits encoder A, {a} teeth (
        {fmt(a * toothDeg, 3)}°) apart. Its height is how far encoder B misses the reading that angle predicts, in teeth
        of the turret gear. If travel is shorter than the unique range, the other candidates miss by at least one tooth
        minus the disagreement. At or beyond that range, two angles can give identical readings. A filled dot marks a
        unique accepted match. The model adds the disagreement to encoder B to represent backlash, offset error, or
        motion between readings.
      </p>
    </Widget>
  );
};
