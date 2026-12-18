"use client";

import { useState } from "react";
import { initialDrive, initialShot, trajectory, shooter, recovery } from "@/lib/shooter";
import { Widget, Slider, Segmented, Readout, MotorPicker, fmt, ActionButton } from "./controls";
import { LinePlot } from "./plot";

const grid = "grid gap-4 sm:grid-cols-2";
const primary = "var(--color-plot-1)";

/** Side view at release. Positive ball spin is clockwise when the top contact moves faster at exit. */
const WheelView = ({
  goals,
  shot,
  diameters,
}: {
  diameters: number[];
  goals: number[];
  shot: ReturnType<ReturnType<typeof shooter>["fire"]>;
}) => {
  const dual = goals.length === 2;
  const metal = "var(--color-metal)";
  const muted = "var(--color-plot-muted)";
  const motion = "var(--color-plot-4)";
  const ball = "var(--color-plot-2)";
  const background = "var(--color-fd-background)";
  const hood = "M-106 -35 A113 113 0 0 0 0 39 H10";
  const wheel = (i: number) => {
    const scale = diameters[i] / Math.max(...diameters);
    const offset = 39 + 35 * scale;
    return (
      <g transform={`scale(1 ${i ? -1 : 1}) translate(0 ${-offset}) scale(${scale})`}>
        <circle
          r="35"
          fill={primary}
        />
        <circle
          r="32"
          fill="none"
          stroke={background}
          strokeOpacity=".45"
          strokeWidth="5"
          strokeDasharray="1.5 4.78"
        />
        <circle
          r="27"
          fill={metal}
          stroke={muted}
        />
        {Array.from({ length: 6 }, (_, j) => (
          <g
            key={j}
            transform={`rotate(${60 * j})`}>
            <rect
              x="-7"
              y="-24"
              width="14"
              height="10"
              rx="4"
              fill={background}
              stroke={muted}
            />
            <circle
              cy="-10"
              r="1.6"
              fill={primary}
            />
          </g>
        ))}
        <circle
          r="7"
          fill={background}
          stroke={muted}
        />
        <path
          d="M-5 0 -2.5 -4.33 H2.5 L5 0 2.5 4.33 H-2.5 Z"
          fill={primary}
        />
        {goals[i] > 0 && (
          <path
            d="M32 -24 A40 40 0 0 0 -32 -24 M-32 -34 V-24 H-22"
            stroke={motion}
            strokeWidth="3.5"
            fill="none"
            strokeLinejoin="round"
          />
        )}
      </g>
    );
  };
  const label = (i: number, y: number) => (
    <g transform={`translate(215 ${y})`}>
      <text fontWeight="600">
        Wheel {i + 1} · {diameters[i]} mm
      </text>
      <text y="22">
        {Math.round(goals[i])} → {Math.round(shot.after[i])} RPM
      </text>
    </g>
  );
  return (
    <figure className="m-0 rounded-lg border border-fd-border bg-fd-background p-2">
      <svg
        viewBox="0 0 380 250"
        className="mx-auto w-full max-w-xl"
        role="img"
        aria-label={`Side view of a ${dual ? "two-wheel" : "fixed-hood"} shooter. ${Math.round(Math.abs(shot.spinRpm)) ? (shot.spinRpm > 0 ? "Clockwise spin" : "Counterclockwise spin") : "No visible spin"}.`}>
        <g transform="translate(126 125) rotate(-30)">
          <g transform={dual ? undefined : "scale(1 -1)"}>
            <g
              stroke={muted}
              strokeWidth="1.5"
              fill={metal}
              fillOpacity=".28">
              {dual ? (
                <path d="M-83 -42 V-85 Q-83 -94 -74 -94 H0 Q20 -94 20 -74 V74 Q20 94 0 94 H-74 Q-83 94 -83 85 V42 H-62 V60 H-20 V-60 H-62 V-42 Z" />
              ) : (
                <path
                  fillRule="evenodd"
                  d="M-99 -35 Q-102 -41 -95 -47 L-20 -90 Q16 -104 18 -74 L10 42 Q-55 50 -99 -35 Z M-71 -34 Q-75 -38 -69 -42 L-45 -55 Q-38 -59 -35 -50 L-27 -9 Q-25 0 -34 -3 Z"
                />
              )}
            </g>
            {dual ? (
              <g
                stroke={muted}
                strokeWidth="6">
                <path d="M-104 -42 H-44 M-104 42 H-44" />
              </g>
            ) : (
              <g fill="none">
                <path
                  d={hood}
                  stroke={muted}
                  strokeWidth="12"
                  transform="translate(0 6)"
                />
                <path
                  d={hood}
                  stroke={metal}
                  strokeWidth="7"
                  transform="translate(0 6)"
                />
                <path
                  d={hood}
                  stroke={primary}
                  strokeWidth="3"
                />
                <path
                  d="M-80 -17 A88 88 0 0 0 -26 10"
                  stroke={muted}
                  strokeDasharray="4 4"
                />
              </g>
            )}
            {(dual
              ? [
                  [-73, -82],
                  [-73, -51],
                  [-73, 82],
                  [-73, 51],
                ]
              : [
                  [-90, -40],
                  [-47, -65],
                  [-54, 6],
                  [-12, 44],
                ]
            ).map(([x, y]) => (
              <g
                key={x + ":" + y}
                transform={`translate(${x} ${y})`}>
                <circle
                  r="4"
                  fill={metal}
                  stroke={muted}
                />
                <circle
                  r="2"
                  fill={primary}
                />
              </g>
            ))}
            {wheel(0)}
            {dual && wheel(1)}
          </g>
          <circle
            r="39"
            fill={ball}
            fillOpacity=".32"
          />
          <circle
            r="38"
            fill={background}
            fillOpacity=".55"
            stroke={ball}
            strokeWidth="2"
          />
          <path
            d="M-32 -20 Q0 2 32 -20 M-32 20 Q0 -2 32 20"
            stroke={ball}
            strokeOpacity=".6"
            fill="none"
            strokeDasharray="3 2"
          />
          {Math.round(Math.abs(shot.spinRpm)) > 0 && (
            <path
              transform={shot.spinRpm < 0 ? "scale(-1 1)" : undefined}
              d="M21 0 A21 21 0 1 1 0 -21 M-7 -28 L0 -21 L-7 -14"
              fill="none"
              stroke={primary}
              strokeWidth="3.5"
              strokeLinejoin="round"
            />
          )}
          {shot.speed > 0 && (
            <path
              d="M45 0 H93 M83 -8 L93 0 L83 8"
              stroke={motion}
              strokeWidth="4"
              fill="none"
              strokeLinejoin="round"
            />
          )}
        </g>
        <g
          fill="currentColor"
          fontSize="16">
          {label(0, dual ? 39 : 199)}
          <path
            d="M215 83 H371 M215 165 H371"
            stroke={muted}
            opacity=".35"
          />
          <text
            x="215"
            y="119"
            fontSize="21"
            fontWeight="600"
            fill={motion}>
            {fmt(shot.speed)} m/s
          </text>
          <text
            x="215"
            y="142">
            Spin · {Math.round(Math.abs(shot.spinRpm))} RPM
          </text>
          {dual ? (
            label(1, 199)
          ) : (
            <g>
              <path
                d="M111 82 L148 45 H203"
                fill="none"
                stroke={muted}
              />
              <text
                x="215"
                y="39"
                fontWeight="600">
                Fixed hood
              </text>
              <text
                x="215"
                y="61">
                0 m/s
              </text>
            </g>
          )}
        </g>
      </svg>
      <figcaption className="text-center text-xs text-fd-muted-foreground">
        Wheel RPM before → after contact. The mounting angle and ball size are schematic.
      </figcaption>
    </figure>
  );
};

/** Carry one shot through the flight, contact and motor models. */
export const ShooterDesign = () => {
  const [flight, setFlight] = useState({ distance: 5, height: 1, target: 2.5, angle: 50 });
  const [s, setShot] = useState(initialShot);
  const [d, setDrive] = useState(initialDrive);
  const [layout, setLayout] = useState<"hood" | "dual">("hood");
  const [manual, setManual] = useState<number | null>(null);
  const dual = layout === "dual";
  const { distance, height, target, angle } = flight;
  const path = trajectory(distance, height, target, angle);
  const model = shooter(s, dual);
  const needed = path ? model.required(path.speed) : null;
  const rpm = manual ?? needed;
  const shot = rpm === null ? null : model.fire(rpm);
  const goals = model.targets(rpm ?? 0);
  const result = shot ? recovery(d, model.inertia, goals, shot.after) : null;
  const curves = result?.curves;
  const duration = curves ? Math.max(...curves.map((c) => c.ms)) : 0;
  const end = Math.min(5000, Math.ceil(duration * 1.25));
  const wheel = (key: keyof typeof s, label: string, min: number, max: number, step: number) => (
    <Slider
      label={label}
      value={s[key]}
      min={min}
      max={max}
      step={step}
      onChange={(v) => setShot({ ...s, [key]: v })}
    />
  );
  const drive = (
    key: Exclude<keyof typeof d, "motor" | "mode">,
    label: string,
    min: number,
    max: number,
    step: number
  ) => (
    <Slider
      label={label}
      value={d[key]}
      min={min}
      max={max}
      step={step}
      onChange={(v) => setDrive({ ...d, [key]: v })}
    />
  );
  return (
    <Widget title="Shooter design lab">
      <strong>1 · Find the launch speed</strong>
      <div className={grid}>
        <Slider
          label="Horizontal distance (m)"
          min={1}
          max={15}
          step={0.1}
          value={distance}
          onChange={(v) => setFlight({ ...flight, distance: v })}
        />
        <Slider
          label="Launch angle (°)"
          min={5}
          max={85}
          step={1}
          value={angle}
          onChange={(v) => setFlight({ ...flight, angle: v })}
        />
        <Slider
          label="Release height (m)"
          min={0.2}
          max={2}
          step={0.05}
          value={height}
          onChange={(v) => setFlight({ ...flight, height: v })}
        />
        <Slider
          label="Target height (m)"
          min={0}
          max={5}
          step={0.05}
          value={target}
          onChange={(v) => setFlight({ ...flight, target: v })}
        />
      </div>
      {path ? (
        <>
          <LinePlot
            series={[{ label: "Ball centre", points: path.points, color: primary }]}
            markers={[{ y: target, label: "Target height" }, { x: distance }]}
            xMax={distance * 1.1}
            yMax={Math.max(...path.points.map((p) => p[1])) * 1.2}
            xLabel="Distance (m)"
            yLabel="Height (m)"
            ariaLabel="Ball path from release to the target"
          />
          <div className={grid}>
            <Readout
              label="Required launch speed"
              value={fmt(path.speed)}
              unit="m/s"
              emphasis
            />
            <Readout
              label="Flight time"
              value={fmt(path.time)}
              unit="s"
            />
            <Readout
              label="Forward / upward at release (m/s)"
              value={fmt(path.vx) + " / " + fmt(path.vy)}
            />
            <Readout
              label={path.arrival > 0 ? "Arrival angle (rising)" : "Arrival angle"}
              value={fmt(path.arrival)}
              unit="°"
            />
          </div>
        </>
      ) : (
        <p>Raise the angle or release height. Even a straight line at this angle cannot clear the target.</p>
      )}
      <strong>2 · Convert wheel RPM to ball speed</strong>
      <Segmented
        label="Contact surfaces"
        value={layout}
        onChange={setLayout}
        options={[
          { value: "hood", label: "Wheel + hood" },
          { value: "dual", label: "Two wheels" },
        ]}
      />
      <div className={grid}>
        {wheel("diameter", dual ? "Wheel 1 diameter (mm)" : "Wheel diameter (mm)", 50, 200, 5)}
        {dual && wheel("diameter2", "Wheel 2 diameter (mm)", 50, 200, 5)}
        {wheel("inertia", "Inertia per shaft (kg·cm²)", 2, 100, 1)}
        {wheel("mass", "Ball mass (g)", 50, 600, 5)}
        {wheel("ball", "Ball diameter (mm)", 50, 300, 5)}
        {wheel("shape", "Ball inertia factor", 0.4, 0.67, 0.01)}
        {dual && wheel("bias", "RPM split (±%)", -50, 50, 1)}
      </div>
      <Slider
        label={dual ? "Mean wheel speed (RPM)" : "Wheel speed (RPM)"}
        min={0}
        max={Math.max(8000, Math.ceil((rpm ?? 0) / 100) * 100)}
        step={1}
        value={Math.round(rpm ?? 0)}
        onChange={setManual}
      />
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <ActionButton
          disabled={needed === null || manual === null}
          onClick={() => setManual(null)}>
          Use trajectory speed
        </ActionButton>
        {needed === null
          ? "No solution"
          : (manual === null ? "Following trajectory" : "Manual RPM") +
            " · Goal " +
            Math.round(needed) +
            " RPM" +
            (dual ? " average" : "")}
      </div>
      {shot && result && (
        <>
          <div className={grid}>
            <Readout
              label="Ball exit speed"
              value={fmt(shot.speed)}
              unit="m/s"
              emphasis
            />
            <Readout
              label="Ball spin magnitude"
              value={fmt(Math.abs(shot.spinRpm), 4)}
              unit="RPM"
            />
          </div>
          <WheelView
            diameters={dual ? [s.diameter, s.diameter2] : [s.diameter]}
            goals={goals}
            shot={shot}
          />
          <strong>3 · Size the drive</strong>
          <div className={grid}>
            <MotorPicker
              motor={d.motor}
              commutation={d.mode}
              onMotorChange={(motor) => setDrive({ ...d, motor })}
              onCommutationChange={(mode) => setDrive({ ...d, mode })}
            />
            {drive("count", "Motors per shaft", 1, 4, 1)}
            {drive("ratio", "Rotor turns per wheel turn", 0.25, 4, 0.05)}
            {drive("volts", "Loaded voltage (V)", 7, 13, 0.1)}
            {drive("limit", "Stator limit per motor (A)", 10, 150, 5)}
            {drive("efficiency", "Drive efficiency (%)", 60, 100, 1)}
          </div>
          <div className={grid}>
            <Readout
              label="Wheel setpoints (RPM)"
              value={goals.map(Math.round).join(" / ")}
            />
            <Readout
              label="No-load wheel ceiling"
              value={fmt(result.ceiling, 4)}
              unit="RPM"
            />
            <Readout
              label="Fastest rotor required"
              value={fmt(Math.max(...goals) * d.ratio, 4)}
              unit="RPM"
            />
            <Readout
              label="Ratio at no load"
              value={fmt(result.maxRatio, 4)}
            />
          </div>
          <strong>4 · Check recovery after one ball</strong>
          {!rpm ? (
            <p>Choose a positive wheel speed to simulate a shot.</p>
          ) : !curves ? (
            <p>
              The fastest wheel cannot reach its setpoint with torque to spare. Reduce the ratio below{" "}
              {fmt(result.maxRatio, 4)} or lower the requested speed.
            </p>
          ) : (
            <>
              <LinePlot
                series={curves.map((c, i) => ({
                  label: "Wheel " + (i + 1),
                  color: i ? "var(--color-plot-2)" : primary,
                  dashed: i === 1,
                  points: [...c.points, [end, c.points.at(-1)![1]]],
                }))}
                xMax={end}
                yMin={Math.min(...shot.after) * 0.98}
                yMax={Math.max(...goals) * 1.03}
                xLabel="Time after shot (ms)"
                yLabel="Wheel speed (RPM)"
                ariaLabel="Instantaneous wheel speed loss and return to setpoint"
              />
              <div className={grid}>
                <Readout
                  label="After contact (RPM)"
                  value={shot.after.map(Math.round).join(" / ")}
                />
                <Readout
                  label="Speed drop (RPM)"
                  value={curves.map((c) => Math.round(c.drop)).join(" / ")}
                />
                <Readout
                  label="All wheels ready"
                  value={Number.isFinite(duration) ? String(duration) : "> 5000"}
                  unit="ms"
                  emphasis
                />
              </div>
            </>
          )}
        </>
      )}
    </Widget>
  );
};
