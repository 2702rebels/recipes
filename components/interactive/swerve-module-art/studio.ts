import { solidsFor } from "../illustration/solids";
import { cameraAt, radians } from "../illustration/space";

export const VIEW_BOX = { width: 600, height: 440 };

/** Where the viewer stands, counterclockwise from +x. */
export const CAMERA_AZIMUTH = radians(232);

const CAMERA = cameraAt({ azimuth: CAMERA_AZIMUTH, elevation: radians(25), scale: 1.6, origin: [300, 279.5] });

export const { right: RIGHT, front: FRONT, view: VIEW, facing, pathOf } = CAMERA;

export const {
  lit,
  brushed,
  shaded,
  byTone,
  lines,
  ring,
  barrel,
  bore,
  lathe,
  openings,
  plate,
  toothWalls,
  toothed,
  turning,
  screws,
  spheres,
  cable,
  fall,
  shadow,
  roundShadow,
} = solidsFor(CAMERA);
