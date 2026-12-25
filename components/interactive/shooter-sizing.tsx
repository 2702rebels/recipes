"use client";

import { Check, Play, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";

import { exampleSpeed, initialDrive, initialShot, shooter } from "@/lib/shooter";
import {
  noLoadCeiling,
  recovery,
  shotEnergy,
  torqueCurve,
  wheelTorque,
  type Drive,
  type ShotSettings,
} from "@/lib/shooter-drive";

import { ActionButton, fmt, MotorPicker, Readout, Segmented, Slider, Widget } from "./controls";
import { LinePlot } from "./plot";
import { PUSH, type Layout } from "./shooter-art/motion";
import {
  BallMass,
  ElectricalSettings,
  InertiaSlider,
  MoreSettings,
  PrintedSettings,
  RatioSlider,
  ShooterScene,
  useReducedMotion,
  whole,
} from "./shooter-drive-parts";
import { niceCeil } from "./vision-views";

const WHEEL = "var(--color-plot-4)";
const MOTION = "var(--color-plot-3)";
const SPIN = "var(--color-plot-2)";
const LOST = "var(--color-plot-muted)";
const INK = "var(--color-fd-foreground)";

/** Playback time for one contact, in ms. */
const CONTACT_MS = 2400;

const joules = (v: number) => `${v.toFixed(1)} J`;
const percent = (part: number, all: number) => `${Math.round((100 * part) / all)}%`;

/** The wheel's starting energy, split at one point in the shot, with the part it gave up shown at full width below. */
const EnergySplit = ({ energy, dual }: { energy: ReturnType<typeof shotEnergy>; dual: boolean }) => {
  const { start, wheel, motion, spin, lost } = energy;
  const given = start - wheel;
  const kept = (100 * wheel) / start;
  const parts = [
    { label: "Ball motion", value: motion, color: MOTION },
    { label: "Ball spin", value: spin, color: SPIN },
    { label: "Lost in contact", value: lost, color: LOST },
  ];
  const segments = parts
    .filter(({ value }) => value > 0)
    .map(({ label, value, color }) => (
      <span
        key={label}
        style={{ flexGrow: value / given, backgroundColor: color }}
      />
    ));
  return (
    <div className="grid content-center gap-1 text-xs">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-medium">{dual ? "Both wheels" : "Wheel"} before the shot</span>
        <span className="font-mono text-sm tabular-nums">{joules(start)}</span>
      </div>
      <div
        role="img"
        aria-label={`The ${dual ? "wheels keep" : "wheel keeps"} ${joules(wheel)} of ${joules(start)}. Ball motion takes ${joules(motion)}, spin takes ${joules(spin)}, and ${joules(lost)} is lost in contact.`}>
        <div className="flex h-7 gap-px overflow-hidden rounded-md">
          <span style={{ width: `${kept.toFixed(2)}%`, backgroundColor: WHEEL }} />
          <span className="flex grow">{segments}</span>
        </div>
        <svg
          viewBox="0 0 100 10"
          preserveAspectRatio="none"
          aria-hidden
          className="block h-6 w-full">
          {given > 0 && (
            <path
              d={`M${kept.toFixed(2)} 0H100V10H0Z`}
              fill={LOST}
              fillOpacity={0.16}
            />
          )}
        </svg>
        <div className="flex h-7 gap-0.5 overflow-hidden rounded-md bg-fd-muted">{segments}</div>
      </div>
      <dl className="m-0 mt-1 grid gap-1">
        {[{ label: dual ? "Kept by the wheels" : "Kept by the wheel", value: wheel, color: WHEEL }, ...parts].map(
          ({ label, value, color }, i) => (
            <div
              key={label}
              className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0 rounded-[2px]"
                style={{ backgroundColor: color }}
              />
              <dt className="grow text-fd-muted-foreground">{label}</dt>
              <dd className="m-0 font-mono tabular-nums">{joules(value)}</dd>
              <dd className="m-0 w-9 text-right font-mono text-fd-muted-foreground tabular-nums">
                {i === 0 ? percent(value, start) : given > 0 ? percent(value, given) : "—"}
              </dd>
            </div>
          )
        )}
      </dl>
      <p className="m-0 text-fd-muted-foreground">
        The lower bar enlarges the energy the {dual ? "wheels give" : "wheel gives"} up. Its percentages are shares of
        that energy.
      </p>
    </div>
  );
};

const headline = (drive: Drive, goal: number, each: string) => {
  const ceiling = noLoadCeiling(drive);
  if (goal >= ceiling)
    return `The motor can't reach this shot. It runs out of voltage at ${whole(ceiling)} RPM, and the shot needs ${whole(goal)} RPM${each}. Adding motors doesn't raise that ceiling. Use a ratio below ${((ceiling * drive.ratio) / goal).toFixed(2)}, or change the wheel to need less RPM.`;
  const { stator } = wheelTorque(drive, goal);
  const spare = `The no-load ceiling is ${percent(ceiling - goal, goal)} above the starting speed.`;
  return stator < drive.limit
    ? `${spare} Back-EMF leaves room for only ${fmt(stator, 2)} A of stator current per motor at that speed, below the ${drive.limit} A limit. The last part of each recovery will be slow.`
    : `${spare} Each motor can still use its full ${drive.limit} A of stator current there.`;
};

/** Size a flywheel and its drive for one exit speed, and follow the energy through the shot. */
export const ShooterSizing = () => {
  const [layout, setLayout] = useState<Layout>("hood");
  const [speed, setSpeed] = useState(exampleSpeed);
  const [shot, setShot] = useState<ShotSettings>(initialShot);
  const [drive, setDrive] = useState<Drive>(initialDrive);
  // Share of the contact push delivered so far. The page opens on the finished shot.
  const [share, setShare] = useState(1);
  // Counts playbacks, so firing again partway through restarts the motion. Zero while stopped.
  const [play, setPlay] = useState(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (play === 0) return;
    let last: number | null = null;
    let elapsed = 0;
    const tick = (now: number) => {
      elapsed += Math.min(50, now - (last ?? now));
      last = now;
      setShare(Math.min(1, elapsed / CONTACT_MS));
      if (elapsed >= CONTACT_MS) setPlay(0);
      else frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play]);

  const dual = layout === "dual";
  const model = shooter(shot, dual);
  const goal = model.required(speed);
  const after = model.fire(goal).bottom.after;
  const ceiling = noLoadCeiling(drive);
  const reachable = goal < ceiling;
  const { torque } = wheelTorque(drive, goal);
  const spinUp = recovery(drive, model.inertia, 0, goal).ms;
  const each = dual ? " on each wheel" : "";
  const status = headline(drive, goal, each);

  // The energy model needs no contact time. For the drawing, a steady push acts over a fixed distance, so the ball's speed
  // grows with time and its travel with time squared. Rigid wheels touch the ball only at the nip, so it stays there.
  const push = PUSH[layout];
  const contactMinutes = (2 * push) / 1000 / speed / 60;
  const wheelTurns = contactMinutes * (goal * share + ((after - goal) * share ** 2) / 2);
  const ball = {
    key: 0,
    s: dual ? 0 : -push * (1 - share ** 2),
    turns: dual ? 0 : (-push * share ** 2) / (Math.PI * shot.ball),
    arrow: share > 0.1 ? 110 * share : 0,
  };

  const curve = torqueCurve(drive);
  const xMax = Math.ceil((Math.max(ceiling, goal) * 1.15) / 500) * 500;
  const yMax = niceCeil(curve[0][1] * 1.1);

  return (
    <Widget title="Flywheel sizing">
      <div className="@container grid gap-4">
        <div className="grid gap-4 @md:grid-cols-2 print:hidden">
          <Segmented
            label="Contact surfaces"
            value={layout}
            onChange={setLayout}
            options={[
              { value: "hood", label: "Wheel + hood" },
              { value: "dual", label: "Two wheels" },
            ]}
          />
          <Slider
            label="Ball exit speed"
            value={speed}
            min={3}
            max={16}
            step={0.01}
            format={(v) => `${v.toFixed(2)} m/s`}
            // This tick reads 8.16 m/s, so it stands for the page's exact example speed.
            onChange={(v) => setSpeed(v.toFixed(2) === exampleSpeed.toFixed(2) ? exampleSpeed : v)}
          />
          <Slider
            label={dual ? "Diameter of each wheel" : "Wheel diameter"}
            value={shot.bottomMm}
            min={50}
            max={150}
            step={5}
            format={(v) => `${v} mm`}
            onChange={(mm) => setShot({ ...shot, bottomMm: mm, topMm: mm })}
          />
          <InertiaSlider
            value={shot}
            onChange={setShot}
          />
        </div>

        <PrintedSettings
          shot={shot}
          dual={dual}
          drive={drive}>
          {speed.toFixed(2)} m/s exit speed · {Math.round(share * 100)}% of contact push · {shot.shape.toFixed(2)} ball
          inertia factor ·{" "}
        </PrintedSettings>

        <div className="overflow-hidden rounded-xl border border-fd-border">
          <div className="grid @xl:grid-cols-2">
            <div className="illustration flex items-center">
              <ShooterScene
                shot={shot}
                dual={dual}
                turns={wheelTurns}
                balls={[ball]}
                viewBox={dual ? [-270, -240, 600, 480] : [-280, -165, 600, 480]}
                ariaLabel={
                  dual
                    ? `Two ${shot.bottomMm} mm powered wheels squeeze the ball between them. It leaves to the right.`
                    : `A ${shot.bottomMm} mm wheel rolls the ball along a fixed hood. The ball leaves to the right with backspin.`
                }
              />
            </div>
            <div className="grid border-t border-fd-border p-3 @xl:border-t-0 @xl:border-l @xl:p-4">
              <EnergySplit
                energy={shotEnergy(shot, dual, goal, share)}
                dual={dual}
              />
            </div>
          </div>
          <div className="grid grid-cols-[auto_1fr] items-end gap-4 border-t border-fd-border p-3 print:hidden">
            <ActionButton
              primary
              onClick={() => {
                if (reduced) setShare(share >= 1 ? 0 : Math.min(1, share + 0.25));
                else {
                  setShare(0);
                  setPlay(play + 1);
                }
              }}>
              <span className="flex items-center gap-1.5">
                <Play
                  size={14}
                  aria-hidden
                />
                {reduced ? "Step" : "Fire"}
              </span>
            </ActionButton>
            <Slider
              label="Contact push delivered"
              value={Math.round(share * 100)}
              min={0}
              max={100}
              step={1}
              format={(v) => `${v}%`}
              onChange={(v) => {
                setPlay(0);
                setShare(v / 100);
              }}
            />
          </div>
        </div>

        <div className="grid gap-4 border-t border-fd-border pt-4 @md:grid-cols-2 print:hidden">
          <MotorPicker
            motor={drive.motor}
            commutation={drive.mode}
            onMotorChange={(motor) => setDrive({ ...drive, motor })}
            onCommutationChange={(mode) => setDrive({ ...drive, mode })}
          />
          <Segmented
            label="Motors per shaft"
            value={String(drive.count)}
            onChange={(count) => setDrive({ ...drive, count: Number(count) })}
            options={["1", "2", "3", "4"].map((n) => ({ value: n, label: n }))}
          />
          <RatioSlider
            value={drive}
            onChange={setDrive}
          />
        </div>

        <div
          className="flex items-start gap-2 text-sm text-pretty"
          role="status">
          {reachable ? (
            <Check
              size={16}
              aria-hidden
              className="mt-0.5 shrink-0 text-[var(--color-plot-3)]"
            />
          ) : (
            <TriangleAlert
              size={16}
              aria-hidden
              className="mt-0.5 shrink-0 text-[var(--color-plot-danger-line)]"
            />
          )}
          {status}
        </div>
        <LinePlot
          className="@max-md:[&_[data-axis=y]]:hidden @max-md:[&_text]:text-[18px] [&>svg]:overflow-visible"
          xMax={xMax}
          yMax={yMax}
          xLabel="Wheel speed (RPM)"
          yLabel="Wheel torque (N·m)"
          ariaLabel={`Largest wheel torque at each speed. ${status}`}
          bands={[
            {
              label: "Above the no-load ceiling",
              color: "var(--color-plot-danger)",
              polygon: [
                [ceiling, 0],
                [xMax, 0],
                [xMax, yMax],
                [ceiling, yMax],
              ],
            },
            {
              label: "Speed lost in one shot",
              color: "var(--color-plot-zone-1)",
              polygon: [
                [after, 0],
                [goal, 0],
                [goal, yMax],
                [after, yMax],
              ],
            },
          ]}
          markers={[{ x: goal, color: INK }]}
          series={[
            {
              label: "Available wheel torque (N·m)",
              color: WHEEL,
              points: curve,
              cursor: reachable ? [goal, torque] : undefined,
            },
          ]}
        />
        <div className="grid grid-cols-2 gap-2 @lg:grid-cols-3">
          <Readout
            label={dual ? "Starting speed, each wheel" : "Starting speed"}
            value={whole(goal)}
            unit="RPM"
            emphasis
          />
          <Readout
            label="Lost in one shot"
            value={whole(goal - after)}
            unit="RPM"
          />
          <Readout
            label="No-load ceiling"
            value={whole(ceiling)}
            unit="RPM"
          />
          <Readout
            label="Torque at starting RPM"
            value={reachable ? torque.toFixed(2) : "None"}
            unit={reachable ? "N·m" : undefined}
          />
          <Readout
            label="Spin-up from rest"
            value={!reachable ? "Can't reach" : Number.isFinite(spinUp) ? (spinUp / 1000).toFixed(2) : "Over 5"}
            unit={reachable ? "s" : undefined}
          />
          <Readout
            label="Ratio must stay below"
            value={((ceiling * drive.ratio) / goal).toFixed(2)}
          />
        </div>

        <MoreSettings label="Voltage, stator limit, and ball">
          <ElectricalSettings
            value={drive}
            onChange={setDrive}
          />
          <BallMass
            value={shot}
            onChange={setShot}
          />
          <Slider
            label="Ball inertia factor"
            value={shot.shape}
            min={0.4}
            max={0.67}
            step={0.01}
            format={(v) => `${v.toFixed(2)}${v === 0.4 ? " solid" : v === 0.67 ? " thin shell" : ""}`}
            onChange={(shape) => setShot({ ...shot, shape })}
          />
        </MoreSettings>
        <p className="m-0 text-xs text-pretty text-fd-muted-foreground">
          Wheels and ball are to scale, and playback timing is schematic. Only the dark tread touches the ball. The pale
          disc beside it shows a solid 10 mm thick steel flywheel with the chosen inertia. Changing the wheel, ratio, or
          motor count on a real shooter also changes the inertia, so update that slider too. The model ignores
          compression, friction, supply current limits, and motor torque during contact.
        </p>
      </div>
    </Widget>
  );
};
