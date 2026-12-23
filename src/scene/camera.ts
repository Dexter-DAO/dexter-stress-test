import * as THREE from "three";
import { SECTORS } from "../engine/edgarData";
import type { SectorId } from "../engine/types";
import { LAYOUT, TABLE, type CameraView } from "./layout";
import type { Point } from "./fabrication";
import type { LossBasement } from "./lossBasement";

export interface Aperture { left: number; right: number; top: number; bottom: number }
export interface Pose {
  target: THREE.Vector3;
  orbit: THREE.Spherical;
  center: THREE.Vector2;
  fov: number;
}
export interface ScenePhoto {
  canvas: HTMLCanvasElement;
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

// Fit by projecting the actual survey into the available aperture. The front
// edge has much more perspective magnification than the rear of the model.
export function compose(view: CameraView, selected: SectorId | null, frameHeight: number,
  aperture: Aperture, towers: ReturnType<LossBasement["profile"]>): Pose {
  const { left, right, top, bottom } = aperture;
  const width = right - left, height = bottom - top;
  const ratio = width / height, narrow = width < 620;
  const section = view === "basement", map = view === "map";
  const fov = map ? 10 : section ? 21 : 27;
  const focal = focalLength(frameHeight, fov);
  const theta = map ? 0 : section ? .43 : selected ? .13 : narrow && ratio < 1.16 ? -.44 : -.12;
  const pitch = selected ? studyPitch[selected] ?? .78 : THREE.MathUtils.clamp(1.24 - ratio * .185, .72, .96);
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
  if (section) for (const { id, limit, current } of towers) {
    if (selected && id !== selected) continue;
    const [x,z] = LAYOUT[id].core;
    corners(x,z,1.53,1.15,-limit);
    ends.push(relative([x,-current,z]));
  }
  const local = points.map(relative);
  const padX = Math.min(width * .045, selected ? 38 : 19);
  const padTop = Math.min(height * .13, section ? 11 : selected || map ? 42 : 34);
  const padBottom = Math.min(height * .18, section ? 55 : selected ? 19 : map ? 42 : 38);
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
  return { target, orbit, center, fov };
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
