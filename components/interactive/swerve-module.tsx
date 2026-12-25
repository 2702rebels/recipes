"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

import { Tread } from "@/components/diagrams/hardware";
import { driveTurnsAt, moduleMotion, type DriveState } from "@/lib/swerve-module";

import { ActionButton, Readout, Widget } from "./controls";
import { SwerveModuleArt } from "./swerve-module-art";
import { DRIVE_COLOR, STEER_COLOR } from "./swerve-module-art/finish";
import { CAMERA_AZIMUTH, TAU } from "./swerve-module-art/space";
import styles from "./swerve-module.module.css";

const LEVERS = {
  drive: {
    label: "Drive",
    name: "Drive motor speed",
    color: DRIVE_COLOR,
    // At 30 frames/s, 40 rpm advances the 15-tooth pinion by one third of a tooth per frame.
    limit: 40,
    unit: " rpm",
    top: "Forward",
    bottom: "Reverse",
    center: "Stop",
  },
  azimuth: {
    label: "Azimuth",
    name: "Azimuth angle",
    color: STEER_COLOR,
    limit: 180,
    unit: "°",
    top: "+180°",
    bottom: "−180°",
    center: "Center",
  },
};

const display = (value: number, decimals = 0) => {
  const digits = Math.abs(value).toFixed(decimals);
  return value < 0 && Number(digits) !== 0 ? `−${digits}` : digits;
};

const LEVER_STEP = 5;

interface LeverProps {
  kind: keyof typeof LEVERS;
  value: number;
  onChange: (value: number) => void;
}

const Lever = ({ kind, value, onChange }: LeverProps) => {
  const { label, name, color, limit, unit, top, bottom, center } = LEVERS[kind];
  const reading = `${value > 0 ? "+" : ""}${display(value)}${unit}`;
  const input = useRef<HTMLInputElement>(null);
  const grip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; offset: number; last: number } | null>(null);

  const move = ({ clientY, currentTarget, pointerId }: PointerEvent<HTMLDivElement>) => {
    const active = drag.current;
    if (!grip.current || active?.id !== pointerId) return;
    const rail = currentTarget.getBoundingClientRect();
    const span = (rail.height - grip.current.offsetHeight) / 2;
    const fraction = (rail.top + rail.height / 2 + active.offset - clientY) / span;
    const step = Math.round((fraction * limit) / LEVER_STEP);
    const next = Math.max(-limit, Math.min(limit, step * LEVER_STEP));
    if (next === active.last) return;
    active.last = next;
    onChange(next);
  };

  // A grip press keeps the grab point under the pointer. A track press moves directly to the pointer.
  const grab = (event: PointerEvent<HTMLDivElement>) => {
    if (!grip.current || event.button !== 0 || drag.current) return;
    event.preventDefault();
    input.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const handle = grip.current.getBoundingClientRect();
    const offset = event.clientY - (handle.top + handle.height / 2);
    drag.current = { id: event.pointerId, offset: Math.abs(offset) <= handle.height / 2 ? offset : 0, last: value };
    move(event);
  };

  const release = ({ pointerId }: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.id === pointerId) drag.current = null;
  };

  const setDirectly = (next: number) => {
    drag.current = null;
    onChange(next);
  };

  return (
    <div className="z-10 flex flex-col items-center gap-1 text-xs text-fd-muted-foreground print:hidden">
      <div className="text-sm font-semibold text-fd-foreground">{label}</div>
      <span className="font-mono text-fd-foreground tabular-nums">{reading}</span>
      <span className="mt-1">{top}</span>
      <div
        className={styles.lever}
        onPointerDown={grab}
        onPointerMove={move}
        onPointerUp={release}
        onPointerCancel={release}
        onLostPointerCapture={release}>
        <div
          className={styles.scale}
          aria-hidden>
          <div
            ref={grip}
            className={styles.grip}
            style={{
              top: `${50 - (value / limit) * 50}%`,
              borderColor: color,
            }}
          />
        </div>
        <input
          ref={input}
          type="range"
          aria-label={name}
          aria-orientation="vertical"
          aria-valuetext={reading}
          min={-limit}
          max={limit}
          step={LEVER_STEP}
          value={value}
          onChange={(event) => setDirectly(event.currentTarget.valueAsNumber)}
          onKeyDown={(event) => {
            if (event.key === " ") {
              event.preventDefault();
              setDirectly(0);
            }
          }}
        />
      </div>
      <span>{bottom}</span>
      <ActionButton onClick={() => setDirectly(0)}>{center}</ActionButton>
    </div>
  );
};

// At zero azimuth the axle runs along +x and the top of the tread moves toward −y.
const FORWARD_DEG = (CAMERA_AZIMUTH * 360) / TAU - 90;

const TopView = ({ angle }: { angle: number }) => (
  <div className="col-start-2 row-start-2 flex flex-col items-center gap-1 text-xs text-fd-muted-foreground @lg:col-start-1 @lg:px-2">
    <svg
      viewBox="-40 -40 80 80"
      className="w-full max-w-25 @lg:max-w-20"
      role="img"
      aria-label={`Wheel from above at ${angle} degrees`}>
      <circle
        r="38"
        fill="var(--color-fd-card)"
        stroke="var(--color-fd-border)"
      />
      {Array.from({ length: 36 }, (_, i) => (
        <path
          key={i}
          transform={`rotate(${FORWARD_DEG + 10 * i})`}
          d={i % 9 === 0 ? "M0 -36v6" : "M0 -36v2"}
          stroke="currentColor"
          opacity={i % 9 === 0 ? 1 : 0.5}
        />
      ))}
      <g transform={`rotate(${FORWARD_DEG - angle})`}>
        <path
          d="M-16 0H16"
          stroke="var(--color-metal)"
          strokeWidth={4}
        />
        <g transform="scale(1 1.35)">
          <Tread />
        </g>
        <path
          d="M-6 -26L0 -34L6 -26Z"
          fill={STEER_COLOR}
        />
      </g>
      <circle
        r="3"
        fill={DRIVE_COLOR}
        stroke="var(--color-plot-glint)"
        strokeWidth={1.3}
      />
    </svg>
    Top view
  </div>
);

/** Drive the rotor at a signed speed while independently positioning the fork. */
export const SwerveModuleExplorer = () => {
  const [drive, setDrive] = useState<DriveState>({ turns: 0, rpm: 0, sinceMs: null });
  const [nowMs, setNowMs] = useState(0);
  const [azimuthDeg, setAzimuthDeg] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const running = drive.rpm !== 0 && drive.sinceMs !== null;

  const setSpeed = (rpm: number) => {
    const now = performance.now();
    setDrive((prev) => ({
      turns: driveTurnsAt(prev, now),
      sinceMs: prev.sinceMs === null ? null : now,
      rpm,
    }));
  };

  useEffect(() => {
    if (!stage.current) return;
    let inView = false;
    const sync = () => {
      const now = performance.now();
      const sinceMs = inView && !document.hidden ? now : null;
      setDrive((prev) => ({ ...prev, turns: driveTurnsAt(prev, now), sinceMs }));
    };
    // In a short window the whole viewport can fit inside the widget.
    const observer = new IntersectionObserver(
      (entries) => {
        const { intersectionRect, boundingClientRect, rootBounds } = entries[entries.length - 1];
        const height = Math.min(boundingClientRect.height, rootBounds?.height ?? window.innerHeight);
        const visible = height > 0 && intersectionRect.height >= height / 3;
        if (inView === visible) return;
        inView = visible;
        sync();
      },
      { threshold: [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 1 / 3] }
    );
    observer.observe(stage.current);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    let last = 0;
    const tick = (now: number) => {
      // Allow for timestamp rounding so two frames at 60 Hz always clear the 30 Hz gate.
      if (now - last >= 1000 / 30 - 1) {
        last = now;
        setNowMs(now);
      }
      frame = requestAnimationFrame(tick);
    };
    let frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running]);

  const driveTurns = driveTurnsAt(drive, nowMs);
  const { travelMm, ...pose } = moduleMotion({ driveTurns, azimuthDeg });

  return (
    <Widget title="Inside a swerve module">
      <div className="@container grid gap-3">
        <div
          ref={stage}
          className="illustration grid grid-cols-[1fr_32%_1fr] items-center gap-y-3 overflow-hidden rounded-lg border border-fd-border py-3 @lg:grid-cols-[16%_1fr_16%]">
          <div className="col-span-3 col-start-1 row-start-1 @lg:mx-[5%]">
            <SwerveModuleArt {...pose} />
          </div>
          <div className="col-start-1 row-start-2 @lg:row-start-1">
            <Lever
              kind="drive"
              value={drive.rpm}
              onChange={setSpeed}
            />
          </div>
          <TopView angle={azimuthDeg} />
          <div className="col-start-3 row-start-2 @lg:row-start-1">
            <Lever
              kind="azimuth"
              value={azimuthDeg}
              onChange={setAzimuthDeg}
            />
          </div>
          <div className="col-span-3 grid gap-2 px-3 *:bg-fd-card @max-md:*:flex-row @max-md:*:items-center @max-md:*:justify-between @max-md:*:py-1 @md:grid-cols-3 @lg:col-span-2 @lg:col-start-2 @lg:row-start-2 @lg:pl-1">
            <Readout
              label="Drive rotor"
              value={display(driveTurns, 3)}
              unit="rot"
            />
            <Readout
              label="Wheel roll"
              value={display(pose.wheelTurns * 360, 1)}
              unit="°"
            />
            <Readout
              label="Wheel travel"
              value={display(travelMm, 2)}
              unit="mm"
            />
          </div>
        </div>
        <p className="m-0 text-xs text-fd-muted-foreground print:hidden">
          Drag either lever or use the arrow keys. Both stay where you set them. Press Space to return the selected
          lever to zero.
        </p>
      </div>
    </Widget>
  );
};
