import { Arrowhead, Comparison, Figure, Key } from "./figure";
import { ArmLink, GameBall, Hub, Plate, Slide } from "./hardware";

const EDGE = "var(--color-plot-graphite)";
const MUTED = "var(--color-plot-muted)";
const METAL = "var(--color-metal)";
const MOTION = "var(--color-plot-4)";
const GRAVITY = "var(--color-plot-2)";

/** A straight arrow from `(x1, y1)` to `(x2, y2)`. */
const Arrow = ({
  x1,
  y1,
  x2,
  y2,
  color,
  marker,
  both,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  marker: string;
  both?: boolean;
}) => (
  <line
    x1={x1}
    y1={y1}
    x2={x2}
    y2={y2}
    stroke={color}
    strokeWidth={2.5}
    strokeLinecap="round"
    markerEnd={`url(#${marker})`}
    markerStart={both ? `url(#${marker})` : undefined}
  />
);

/** A curved arrow around `(cx, cy)` from angle `a0` to `a1` (degrees, clockwise from +x on screen). */
const ArcArrow = ({
  cx,
  cy,
  r,
  a0,
  a1,
  marker,
  both,
}: {
  cx: number;
  cy: number;
  r: number;
  a0: number;
  a1: number;
  /** Arrowhead marker id. Leave out for a plain arc. */
  marker?: string;
  both?: boolean;
}) => {
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
  const [x0, y0] = p(a0);
  const [x1, y1] = p(a1);
  const large = Math.abs(a1 - a0) > 180 ? 1 : 0;
  return (
    <path
      d={`M${x0.toFixed(1)},${y0.toFixed(1)} A${r},${r} 0 ${large} 1 ${x1.toFixed(1)},${y1.toFixed(1)}`}
      fill="none"
      stroke={marker ? MOTION : MUTED}
      strokeWidth={marker ? 2.5 : 1.5}
      markerEnd={marker && `url(#${marker})`}
      markerStart={marker && both ? `url(#${marker})` : undefined}
    />
  );
};

/** The five mechanism types used for tuning, each with what is controlled and how gravity acts on it. */
export const MechanismTypes = () => {
  const panels = [
    {
      title: "Flywheel",
      sub: "Speed",
      sub2: "No gravity load",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="mt-spin"
              color={MOTION}
            />
          </defs>
          <g transform="translate(78 83)">
            <circle
              r={39}
              fill={EDGE}
              stroke={METAL}
              strokeWidth={1.5}
            />
            <circle
              r={35}
              fill="none"
              stroke={METAL}
              strokeWidth={4}
              strokeDasharray="1.5 4"
            />
            <circle
              r={30}
              fill={METAL}
            />
            {Array.from({ length: 6 }, (_, i) => (
              <path
                key={i}
                d="M-5 -15 -9 -24 Q0 -29 9 -24L5 -15Z"
                transform={`rotate(${60 * i})`}
                fill={EDGE}
              />
            ))}
            <Hub
              color={MOTION}
              r={13}
            />
          </g>
          <ArcArrow
            cx={78}
            cy={83}
            r={50}
            a0={178}
            a1={320}
            marker="mt-spin"
          />
          <GameBall
            x={130}
            y={68}
            r={13}
          />
        </g>
      ),
    },
    {
      title: "Turret",
      sub: "Angle",
      sub2: "No gravity load",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="mt-aim"
              color={MOTION}
            />
          </defs>
          <g transform="translate(78 84)">
            <circle
              r={42}
              fill={EDGE}
              stroke={METAL}
              strokeWidth={2}
            />
            <circle
              r={39}
              fill="none"
              stroke={METAL}
              strokeWidth={5}
              strokeDasharray="2 4"
            />
            <circle
              r={33}
              fill={METAL}
            />
            <circle
              r={26}
              fill={EDGE}
            />
            {Array.from({ length: 8 }, (_, i) => (
              <circle
                key={i}
                cy={-30}
                r={2}
                fill={EDGE}
                transform={`rotate(${i * 45})`}
              />
            ))}
            <g transform="rotate(-30)">
              <Plate
                x={-18}
                y={-17}
                width={54}
                height={34}
                radius={6}
              />
              {[-13, 5].map((y) => (
                <Plate
                  key={y}
                  x={23}
                  y={y}
                  width={31}
                  height={8}
                  color={MOTION}
                />
              ))}
              <Hub r={11} />
            </g>
          </g>
          <ArcArrow
            cx={78}
            cy={84}
            r={65}
            a0={-75}
            a1={9}
            marker="mt-aim"
            both
          />
        </g>
      ),
    },
    {
      title: "Arm",
      sub: "Angle",
      sub2: "Gravity torque follows cos θ",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="mt-motion"
              color={MOTION}
            />
            <Arrowhead
              id="mt-weight"
              color={GRAVITY}
            />
          </defs>
          <Plate
            x={18}
            y={120}
            width={47}
            height={8}
          />
          <path
            d="M26 119 32 96H50L56 119Z"
            fill={METAL}
            stroke={EDGE}
          />
          <line
            x1={42}
            y1={96}
            x2={143}
            y2={96}
            stroke={MUTED}
            strokeDasharray="4 4"
          />
          <ArcArrow
            cx={42}
            cy={96}
            r={34}
            a0={-32}
            a1={0}
          />
          <text
            x={81}
            y={91}
            className="fill-fd-foreground text-sm italic">
            θ
          </text>
          <g transform="translate(42 96) rotate(-32)">
            <ArmLink
              length={92}
              color={MOTION}
            />
          </g>
          <circle
            cx={96}
            cy={62}
            r={4}
            fill={GRAVITY}
            stroke="var(--color-fd-card)"
          />
          <Arrow
            x1={96}
            y1={62}
            x2={96}
            y2={119}
            color={GRAVITY}
            marker="mt-weight"
          />
          <ArcArrow
            cx={42}
            cy={96}
            r={108}
            a0={-47}
            a1={-10}
            marker="mt-motion"
            both
          />
        </g>
      ),
    },
    {
      title: "Elevator",
      sub: "Height",
      sub2: "Constant gravity load",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="mt-lift"
              color={MOTION}
            />
            <Arrowhead
              id="mt-gravity"
              color={GRAVITY}
            />
          </defs>
          {[43, 109].map((x) => (
            <g key={x}>
              <Plate
                x={x}
                y={17}
                width={11}
                height={115}
              />
              <path
                d={`M${x + 5.5} 24V126`}
                stroke={EDGE}
                strokeWidth={3}
                strokeDasharray="3 6"
              />
            </g>
          ))}
          <Plate
            x={38}
            y={12}
            width={87}
            height={11}
          />
          <Plate
            x={34}
            y={127}
            width={95}
            height={10}
          />
          <path
            d="M62 19V125M99 19V125"
            stroke={MUTED}
            strokeWidth={2}
          />
          <Hub
            x={62}
            y={19}
            r={7}
          />
          <Hub
            x={99}
            y={19}
            r={7}
          />
          <Plate
            x={39}
            y={50}
            width={85}
            height={32}
            radius={4}
            color={MOTION}
          />
          {[48, 115].map((x) => (
            <g key={x}>
              <Hub
                x={x}
                y={58}
                r={6}
              />
              <Hub
                x={x}
                y={74}
                r={6}
              />
            </g>
          ))}
          <Plate
            x={65}
            y={56}
            width={33}
            height={20}
          />
          <Arrow
            x1={145}
            y1={30}
            x2={145}
            y2={117}
            color={MOTION}
            marker="mt-lift"
            both
          />
          <Arrow
            x1={81}
            y1={83}
            x2={81}
            y2={119}
            color={GRAVITY}
            marker="mt-gravity"
          />
        </g>
      ),
    },
    {
      title: "Linear deployment",
      sub: "Position",
      sub2: "Between hard stops",
      body: (
        <g>
          <defs>
            <Arrowhead
              id="mt-slide"
              color={MOTION}
            />
          </defs>
          <g transform="translate(15 93)">
            <Slide
              width={146}
              carriage={46}
            />
            {[0, 135].map((x) => (
              <g key={x}>
                <Plate
                  x={x}
                  y={-34}
                  width={11}
                  height={48}
                  color={EDGE}
                />
                <Hub
                  x={x + 5.5}
                  y={6}
                  r={4}
                />
              </g>
            ))}
          </g>
          <Arrow
            x1={35}
            y1={47}
            x2={141}
            y2={47}
            color={MOTION}
            marker="mt-slide"
            both
          />
        </g>
      ),
    },
  ];
  return (
    <Figure caption="Choose the tuning procedure by what the motor controls. Gravity creates the most torque when an arm is horizontal. It pulls down on an elevator equally at every height.">
      <Comparison
        panels={panels}
        viewBox="0 0 176 148"
      />
      <Key
        items={[
          [MOTION, "Motion"],
          [GRAVITY, "Gravity load"],
        ]}
      />
    </Figure>
  );
};
