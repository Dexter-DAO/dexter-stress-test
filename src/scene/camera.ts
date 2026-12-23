import * as THREE from "three";
import { SECTORS } from "../engine/edgarData";
import type { SectorId } from "../engine/types";
import { LAYOUT, TABLE, type CameraView } from "./layout";
import type { Point } from "./fabrication";
import type { LossBasement } from "./lossBasement";

export interface Aperture {
  left: number;
  right: number;
  top: number;
  bottom: number;
  // A wide cross-section can use the sky to the right of the figure.
  corner?: { right: number; bottom: number };
}
export interface Pose {
  target: THREE.Vector3;
  orbit: THREE.Spherical;
  center: THREE.Vector2;
  fov: number;
  towerScale: number;
}
export interface ScenePhoto {
  canvas: HTMLCanvasElement;
  focus: SectorId | null;
  labels: { id: SectorId; x: number; y: number; reading: string; color: string }[];
}

export const focalLength = (height: number, fov: number) => height / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));

// Look over the foreground banks and pylons when examining a rear campus.
const studyPitch: Partial<Record<SectorId, number>> = {
  chipmakers_oems: 1.065,
  frontier_labs: .97,
  oracle_and_hyperscalers: .97,
  neoclouds_developers: 1.09,
};

// These corners are shared by the phone camera fit and the label clearance
// test. Projecting the individual buildings avoids the large empty corners of
// a single bounding box the height of the tallest tower.
export function phoneSurvey(buildings: THREE.Box3[]) {
  const landmarks: Point[] = [];
  for (const { min, max } of buildings) {
    for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) {
      for (const z of [min.z, max.z]) landmarks.push([x,y,z]);
    }
  }
  landmarks.push([-3.35,3.34,-3.17], [6.18,3.02,.71], [8.08,1.88,-.73]);
  const outline = landmarks.slice();
  for (const x of [-TABLE.width/2, TABLE.width/2]) for (const z of [-TABLE.depth/2, TABLE.depth/2]) {
    outline.push([x,0,z], [x,-TABLE.thickness,z]);
  }
  return { landmarks, outline };
}

// Rotating the table for portrait exposes different roof ridges and streets.
const portraitPins: Record<SectorId, Point> = {
  frontier_labs: [0, 1.7, -5.08],
  chipmakers_oems: [1.28, 1.39, -1.36],
  neoclouds_developers: [8.08, .61, -4.48],
  banks_bhc: [6.04, 3.88, 3.14],
  oracle_and_hyperscalers: [-8.95, .1, -1.58],
  ratepayers_public: [-6.63, .08, 5.03],
  insurers_private_credit_spvs: [-.16, .14, 5.18],
};

const landscapePins: Record<SectorId, Point> = {
  oracle_and_hyperscalers: [-8.33, 2.78, -4.35],
  frontier_labs: [-1.55, 1.94, -4.83],
  chipmakers_oems: [2.77, 1.39, -1.81],
  neoclouds_developers: [7.34, .68, -5.08],
  ratepayers_public: [-6.18, 0, 5.7],
  insurers_private_credit_spvs: [0, 0, 5.7],
  banks_bhc: [6.18, 0, 5.7],
};

export function surveyPin(out: THREE.Vector3, id: SectorId, view: CameraView, depth: number, portrait: boolean) {
  if (view === "basement") return labelAnchor(out, id, view, depth);
  if (view === "diorama") return out.set(...(portrait ? portraitPins : landscapePins)[id]);
  if (id === "chipmakers_oems") return out.set(2.97, .045, 1.53);
  const { x, z } = LAYOUT[id];
  return out.set(x, .04, z > 1 ? 5.58 : -5.58);
}

export function northRail(id: SectorId, view: CameraView, portrait: boolean) {
  if (view === "basement") return false;
  if (view === "map") return LAYOUT[id].z < -1;
  if (!portrait) return LAYOUT[id].z < 1;
  return id === "frontier_labs" || id === "chipmakers_oems" || id === "neoclouds_developers" || id === "banks_bhc";
}

// Fit by projecting the actual survey into the available aperture. The front
// edge has much more perspective magnification than the rear of the model.
export function compose(view: CameraView, selected: SectorId | null, frameHeight: number,
  aperture: Aperture, towers: ReturnType<LossBasement["profile"]>, survey?: ReturnType<typeof phoneSurvey>): Pose {
  const { left, right, top, bottom, corner } = aperture;
  const width = right - left, height = bottom - top;
  const ratio = width / height, narrow = width < 620;
  const section = view === "basement", map = view === "map";
  const phone = selected ? undefined : survey;
  const fov = map ? (phone ? 6 : 10) : section ? 21 : 27;
  const focal = focalLength(frameHeight, fov);
  const phoneYaw = -THREE.MathUtils.clamp(frameHeight / width * .61, 1.035, 1.15);
  const theta = map ? 0 : section ? .43 : selected ? .13 : phone ? phoneYaw : narrow && ratio < 1.16 ? -.44 : -.12;
  // Turn the long side up the phone and adjust the pitch as Safari changes
  // height. Only the compact section can bleed the empty graphite rim.
  const pitch = selected ? studyPitch[selected] ?? .78 :
    phone ? Math.asin(THREE.MathUtils.clamp((height - 130) / (1.08 * width), .46, .84)) :
      THREE.MathUtils.clamp(1.18 - ratio * .23, .68, .96);
  const phi = map ? .04 : section ? Math.PI / 2 + .019 :
    Math.PI / 2 - pitch;
  const target = new THREE.Vector3(0, section ? -.11 : .55, 0);
  const points: Point[] = [];
  function corners(x: number, z: number, w: number, d: number, y: number) {
    for (const u of [-1,1]) for (const v of [-1,1]) points.push([x + w * u / 2, y, z + d * v / 2]);
  }
  if (selected) {
    const { x,z,w,d,roof } = LAYOUT[selected];
    target.set(x, section ? -.1 : roof * .29, z);
    corners(x,z,w,d,0);
    corners(x,z,w * .86,d * .70,roof);
  } else if (phone) {
    points.push(...(section ? phone.landmarks : phone.outline));
  } else {
    corners(0, 0, TABLE.width, TABLE.depth, -TABLE.thickness);
    corners(0, 0, TABLE.width, TABLE.depth, 0);
    for (const id of SECTORS) {
      const { x,z,roof } = LAYOUT[id];
      const rear = id === "frontier_labs" ? -.64 : id === "oracle_and_hyperscalers" ? -2.1 :
        id === "neoclouds_developers" ? -2.15 : -.25;
      corners(x,z+rear,2.86,.85,roof);
    }
    if (!map) points.push([-3.35,3.34,-3.17],[6.18,3.02,.71]);
  }
  const orbit = new THREE.Spherical(1, phi, theta);
  const normal = new THREE.Vector3().setFromSpherical(orbit);
  const across = new THREE.Vector3(Math.cos(theta), 0, -Math.sin(theta));
  const up = normal.clone().cross(across);
  const relative = (point: Point) => {
    const v = new THREE.Vector3(...point).sub(target);
    return new THREE.Vector3(v.dot(across), v.dot(up), v.dot(normal));
  };
  const ends: THREE.Vector3[] = [];
  // In portrait the table is width-limited. Extend the vertical plotting
  // scale below the slab, fixed for all years and regimes at this viewport.
  const towerScale = phone && section ? THREE.MathUtils.clamp(frameHeight / width * 2 - .4, 1, 3.4) : 1;
  const depth = (y: number) => TABLE.thickness + (y - TABLE.thickness) * towerScale;
  if (section || (phone && !map)) for (const { id, limit, current } of towers) {
    if (selected && id !== selected) continue;
    const [x,z] = LAYOUT[id].core;
    corners(x,z,1.53,1.15,-depth(limit));
    if (section) ends.push(relative([x,-depth(current),z]));
  }
  const local = points.map(relative);
  const padX = phone ? 6 : Math.min(width * .045, selected ? 38 : 19);
  // Reserve a clear line of type on each exposed edge of the drawing.
  const rail = Math.min(height * .27, phone ? 60 : THREE.MathUtils.clamp(height * .1, map ? 55 : 46, map ? 68 : 62));
  let padTop = selected ? Math.min(height * .13, 42) : section ? 14 :
    corner ? corner.bottom + (map ? 48 : 38) : rail;
  const padBottom = selected ? Math.min(height * .18, 24) : section ? rail + 10 : rail;
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  function fits(r: number) {
    x0 = y0 = Infinity;
    x1 = y1 = -Infinity;
    for (const v of local) {
      if (r <= v.z + .1) return false;
      const scale = focal / (r - v.z);
      x0 = Math.min(x0, v.x * scale);
      x1 = Math.max(x1, v.x * scale);
      y0 = Math.min(y0, -v.y * scale);
      y1 = Math.max(y1, -v.y * scale);
    }
    if (section && corner) {
      // Keep the taller bank on the right free to rise above the readout.
      // Allow for the full left half even when the breach text is absent,
      // so switching regimes doesn't change the scale of the towers.
      const mid = (left + right) / 2;
      let roof = Infinity;
      for (const v of local) {
        const scale = focal / (r - v.z);
        if (mid - (x0 + x1) / 2 + v.x * scale <= Math.max(mid, corner.right)) {
          roof = Math.min(roof, -v.y * scale);
        }
      }
      padTop = Math.max(14, corner.bottom - (roof - y0));
    }
    return x1 - x0 <= width - padX * 2 && y1 - y0 <= height - padTop - padBottom;
  }
  let lo = 2, hi = 16;
  while (hi < 2048 && !fits(hi)) hi *= 2;
  for (let i = 0; i < 19; i++) {
    const r = (lo + hi) / 2;
    if (fits(r)) hi = r;
    else lo = r;
  }
  fits(hi);
  orbit.radius = hi;
  // The common envelope fixes magnification. A vertical shift alone centers
  // the active skyline without zooming into the losses as they retract.
  if (ends.length) y1 = Math.max(...ends.map(v => -v.y * focal / (hi - v.z)));
  const center = new THREE.Vector2((left + right - x0 - x1) / 2,
    (top + bottom + padTop - padBottom - y0 - y1) / 2);
  return { target, orbit, center, fov, towerScale };
}

export function setLens(camera: THREE.PerspectiveCamera, center: THREE.Vector2, width: number, height: number) {
  camera.setViewOffset(width, height, width / 2 - center.x, height / 2 - center.y, width, height);
  camera.updateMatrixWorld();
}

export function labelAnchor(out: THREE.Vector3, id: SectorId, view: CameraView, depth: number) {
  const { x, z, d, roof, core } = LAYOUT[id];
  if (view === "basement") return out.set(core[0], -depth, core[1]);
  if (z > 1) return out.set(x, -.22, TABLE.depth / 2);
  if (view === "map") return out.set(x, .1, id === "chipmakers_oems" ? z - d / 2 : -TABLE.depth / 2);
  if (id === "chipmakers_oems") return out.set(x, roof - .24, z - 1.35);
  return out.set(x, roof, id === "frontier_labs" ? -4.44 : -4.47);
}

export function labelBelow(id: SectorId, view: CameraView) {
  return view === "basement" || LAYOUT[id].z > 1;
}
