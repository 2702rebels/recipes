import { ChevronRight } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";

import { GameBall, Hub } from "@/components/diagrams/hardware";
import { MOTORS } from "@/lib/motors";
import type { Drive, ShotSettings } from "@/lib/shooter-drive";

import { Slider } from "./controls";
import { AMBER, BLUE } from "./illustration/materials";
import { px } from "./vision-views";

const METAL = "var(--color-metal)";
const GRAPHITE = "var(--color-plot-graphite)";
const LIGHT = "var(--color-plot-glint)";
const MUTED = "var(--color-plot-muted)";
const MOTION = "var(--color-plot-3)";

const TAU = 2 * Math.PI;

/** Whole number with thousands separators. */
export const whole = (v: number) => Math.round(v).toLocaleString("en-US");

const REDUCED = "(prefers-reduced-motion: reduce)";
const onMotionChange = (notify: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", notify);
  return () => query.removeEventListener("change", notify);
};

/** Whether the reader asked for less motion. False until the page has loaded. */
export const useReducedMotion = () =>
  useSyncExternalStore(
    onMotionChange,
    () => window.matchMedia(REDUCED).matches,
    () => false
  );

/** Radius in mm of a 10 mm thick solid steel disc with this inertia in kg·cm². */
const discRadius = (inertia: number) => 1000 * ((2 * inertia) / 10000 / (Math.PI * 7850 * 0.01)) ** 0.25;

/** Arc of radius `r` around the origin between two angles in degrees, measured clockwise from straight up. */
const arc = (r: number, from: number, to: number) => {
  const at = (deg: number) => `${px(r * Math.sin((deg * TAU) / 360))} ${px(-r * Math.cos((deg * TAU) / 360))}`;
  return `M${at(from)}A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${at(to)}`;
};

/** Length in mm of the quarter turn a ball makes around the wheel under the hood. */
export const hoodPath = ({ bottomMm, ball }: ShotSettings) => (((bottomMm + ball) / 2) * TAU) / 4;

/** Ball center in mm and its climb in radians at `s` past the release point. The hood path rises, then levels off. */
const ballAt = ({ bottomMm, ball }: ShotSettings, dual: boolean, s: number) => {
  const reach = (bottomMm + ball) / 2;
  if (dual || s >= 0) return { x: s, y: 0, climb: 0 };
  const climb = -s / reach;
  if (climb >= TAU / 4) return { x: -reach, y: reach * (1 - TAU / 4) - s, climb: TAU / 4 };
  return { x: -reach * Math.sin(climb), y: reach * (1 - Math.cos(climb)), climb };
};

/** Flywheel disc beside the wheel. It stays pale and dashed, because only the dark tread touches the ball. */
const Disc = ({ r }: { r: number }) => (
  <g>
    <circle
      r={r}
      fill={METAL}
      fillOpacity={0.3}
      stroke={MUTED}
      strokeWidth={1.5}
      strokeDasharray="7 4"
    />
    {[30, 150, 270].map((deg) => (
      <circle
        key={deg}
        transform={`rotate(${deg})`}
        cy={-r + 7}
        r={2.5}
        fill={MUTED}
      />
    ))}
  </g>
);

const Tire = ({ r }: { r: number }) => (
  <g>
    <circle
      r={r}
      fill={GRAPHITE}
      stroke={METAL}
      strokeWidth={1.5}
    />
    <circle
      r={r - 3.5}
      fill="none"
      stroke={METAL}
      strokeOpacity={0.7}
      strokeWidth={4}
      strokeDasharray="1.6 4.4"
    />
    <circle
      r={r - 9}
      fill={METAL}
    />
  </g>
);

/** Powered wheel in front of its flywheel disc. A disc smaller than the wheel shows as an outline on its face. */
const Flywheel = ({ r, inertia, turns, flip }: { r: number; inertia: number; turns: number; flip?: boolean }) => {
  const disc = discRadius(inertia);
  const inner = r - 9;
  const window = `${arc(inner - 5, -26, 26)}L${px(11 * Math.sin(0.5))} -13L${px(-11 * Math.sin(0.5))} -13Z`;
  return (
    <g>
      <g transform={`rotate(${px((flip ? -1 : 1) * (turns % 1) * 360)})`}>
        {disc > r && <Disc r={disc} />}
        <Tire r={r} />
        {inner > 24 &&
          [90, 210, 330].map((deg) => (
            <path
              key={deg}
              transform={`rotate(${deg})`}
              d={window}
              fill={GRAPHITE}
              fillOpacity={0.8}
              strokeLinejoin="round"
            />
          ))}
        <path
          d={`M0 ${-r + 9}V${-r}`}
          stroke={flip ? AMBER : BLUE}
          strokeWidth={6}
        />
        {disc <= r && <Disc r={disc} />}
      </g>
      <Hub r={11} />
    </g>
  );
};

/** Clear hood on its side plate, around a wheel at the origin. */
const Hood = ({ r, ball }: { r: number; ball: number }) => {
  const inside = r + ball;
  const outside = inside + 26;
  return (
    <g>
      <path
        d={`${arc(outside, -98, 4)}L20 0A20 20 0 0 1 -20 14Z`}
        fill={METAL}
        fillOpacity={0.26}
        stroke={MUTED}
        strokeOpacity={0.6}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <path
        d={arc(inside + 7, -96, 2)}
        fill="none"
        stroke={GRAPHITE}
        strokeOpacity={0.55}
        strokeWidth={14}
        strokeLinecap="round"
      />
      <path
        d={arc(inside + 7, -96, 2)}
        fill="none"
        stroke={AMBER}
        strokeWidth={11}
        strokeLinecap="round"
      />
      <path
        d={arc(inside + 9, -95, 0)}
        fill="none"
        stroke={LIGHT}
        strokeOpacity={0.55}
        strokeWidth={2}
      />
      {[-88, -46, -5].map((deg) => (
        <g
          key={deg}
          transform={`rotate(${deg}) translate(0 ${-inside - 19})`}>
          <circle
            r={5}
            fill={METAL}
            stroke={GRAPHITE}
          />
          <circle
            r={2}
            fill={GRAPHITE}
          />
        </g>
      ))}
    </g>
  );
};

/** A ball on its path through a {@link ShooterScene}. */
export interface SceneBall {
  key: number;
  /** Distance past the release point in mm. Negative while the ball is still in the shooter. */
  s: number;
  /** Clockwise rotation of the ball. */
  turns?: number;
  /** Length in mm of an arrow that shows the ball's speed. */
  arrow?: number;
}

interface ShooterSceneProps {
  shot: ShotSettings;
  dual: boolean;
  /** Rotation of each powered wheel. */
  turns: number;
  balls: SceneBall[];
  /** Left, top, width, and height in mm. The release point is at the origin. */
  viewBox: [number, number, number, number];
  ariaLabel: string;
}

/** Side view of a hooded shooter or two matching wheels, to scale in mm. The ball leaves to the right. */
export const ShooterScene = ({ shot, dual, turns, balls, viewBox, ariaLabel }: ShooterSceneProps) => {
  const reach = (shot.bottomMm + shot.ball) / 2;
  const r = shot.bottomMm / 2;
  return (
    <svg
      viewBox={viewBox.join(" ")}
      role="img"
      aria-label={ariaLabel}
      className="block h-auto w-full">
      <path
        d={`M0 0H${viewBox[0] + viewBox[2]}`}
        stroke={MUTED}
        strokeOpacity={0.5}
        strokeWidth={1.5}
        strokeDasharray="6 8"
      />
      {!dual && (
        <g transform={`translate(0 ${reach})`}>
          <Hood
            r={r}
            ball={shot.ball}
          />
        </g>
      )}
      {(dual ? [-1, 1] : [1]).map((side) => (
        <g
          key={side}
          transform={`translate(0 ${side * reach})`}>
          <Flywheel
            r={r}
            inertia={shot.inertia}
            turns={turns}
            flip={side < 0}
          />
        </g>
      ))}
      {balls.map(({ key, s, turns: spun, arrow = 0 }) => {
        const { x, y, climb } = ballAt(shot, dual, s);
        const size = shot.ball / 2;
        return (
          <g
            key={key}
            transform={`translate(${px(x)} ${px(y)})`}>
            <GameBall
              x={0}
              y={0}
              r={size}
            />
            {spun !== undefined && (
              <path
                transform={`rotate(${px(spun * 360)})`}
                d={`M${-size * 0.8} ${-size * 0.45}Q0 ${size * 0.1} ${size * 0.8} ${-size * 0.45}`}
                fill="none"
                stroke={GRAPHITE}
                strokeOpacity={0.6}
                strokeWidth={3}
                strokeLinecap="round"
              />
            )}
            {arrow > 0 && (
              <path
                transform={`rotate(${px((-climb * 360) / TAU)}) translate(${size + 10} 0)`}
                d={`M0 0H${px(arrow)}m-16 -11l16 11l-16 11`}
                fill="none"
                stroke={MOTION}
                strokeWidth={7}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

interface PrintedSettingsProps {
  shot: ShotSettings;
  dual: boolean;
  drive: Drive;
  /** The widget's own settings, ending with a separator. */
  children: ReactNode;
}

/** Stands in for the controls on paper, where they are hidden. */
export const PrintedSettings = ({ shot, dual, drive, children }: PrintedSettingsProps) => (
  <p className="m-0 hidden text-sm print:block">
    {children}
    {dual ? "Two" : "Hood and one"} {shot.bottomMm} mm {dual ? "wheels" : "wheel"} · {shot.inertia} kg·cm² per shaft ·{" "}
    {shot.mass} g ball · {drive.count} × {MOTORS[drive.motor].name} per shaft (
    {drive.mode === "foc" ? "FOC" : "trapezoidal"}) · {drive.ratio.toFixed(2)} rotor turns per wheel turn ·{" "}
    {drive.volts} V loaded · {drive.limit} A stator limit per motor · {drive.efficiency}% drive efficiency
  </p>
);

/** Settings most readers can leave alone, closed until selected. */
export const MoreSettings = ({ label, children }: { label: string; children: ReactNode }) => (
  <details className="group border-t border-fd-border pt-3 print:hidden">
    <summary className="flex w-fit cursor-pointer list-none items-center gap-1 rounded-md text-sm font-medium text-fd-muted-foreground hover:text-fd-foreground [&::-webkit-details-marker]:hidden">
      <ChevronRight
        size={14}
        aria-hidden
        className="transition-transform group-open:rotate-90 motion-reduce:transition-none"
      />
      {label}
    </summary>
    <div className="mt-3 grid gap-4 @md:grid-cols-2">{children}</div>
  </details>
);

interface SettingsProps<T> {
  value: T;
  onChange: (value: T) => void;
}

/** Voltage, stator current limit, and losses for one shaft. */
export const ElectricalSettings = ({ value, onChange }: SettingsProps<Drive>) => (
  <>
    <Slider
      label="Loaded voltage"
      value={value.volts}
      min={7}
      max={13}
      step={0.5}
      format={(v) => `${v} V`}
      onChange={(volts) => onChange({ ...value, volts })}
    />
    <Slider
      label="Stator current limit per motor"
      value={value.limit}
      min={10}
      max={150}
      step={5}
      format={(v) => `${v} A`}
      onChange={(limit) => onChange({ ...value, limit })}
    />
    <Slider
      label="Drive efficiency"
      value={value.efficiency}
      min={60}
      max={100}
      step={5}
      format={(v) => `${v}%`}
      onChange={(efficiency) => onChange({ ...value, efficiency })}
    />
  </>
);

/** Mass of the ball. */
export const BallMass = ({ value, onChange }: SettingsProps<ShotSettings>) => (
  <Slider
    label="Ball mass"
    value={value.mass}
    min={50}
    max={600}
    step={10}
    format={(v) => `${v} g`}
    onChange={(mass) => onChange({ ...value, mass })}
  />
);

/** Rotor turns per wheel turn. */
export const RatioSlider = ({ value, onChange }: SettingsProps<Drive>) => (
  <Slider
    label="Rotor turns per wheel turn"
    value={value.ratio}
    min={0.5}
    max={3}
    step={0.05}
    format={(v) => v.toFixed(2)}
    onChange={(ratio) => onChange({ ...value, ratio })}
  />
);

/** Total inertia on each powered shaft. */
export const InertiaSlider = ({ value, onChange }: SettingsProps<ShotSettings>) => (
  <Slider
    label="Inertia per shaft"
    value={value.inertia}
    min={5}
    max={60}
    step={5}
    format={(v) => `${v} kg·cm²`}
    onChange={(inertia) => onChange({ ...value, inertia })}
  />
);
