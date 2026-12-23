import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { YearlyFrame } from "../engine/types";
import { STATE } from "./layout";

export type Point = [number, number, number];
export const TAU = 2 * Math.PI;

export function finish(color: string, roughness: number, metalness: number) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

// Opaque HDR pixels use their otherwise unused alpha as a bloom exclusion mask.
// White roofs, polished metal and reflected softboxes must never bloom.
export function luminous(color: string) {
  const material = new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: 1.7, metalness: .12, roughness: .28,
  });
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
      "#include <opaque_fragment>\ngl_FragColor.a = 0.0;");
  };
  return material;
}

export class Finishes {
  readonly bone = finish("#D8D4CB", .78, .025);
  readonly alloy = finish("#B4BAC2", .38, .58);
  readonly glass = finish("#1E2630", .18, .39);
  readonly slate = finish("#52606B", .45, .36);
  readonly white = finish("#EBE8E1", .61, .08);
  readonly steel = finish("#31363D", .41, .66);
  readonly mirror = finish("#305357", .145, .54);
  readonly bronze = finish("#A87D52", .31, .64);
  readonly sedum = finish("#606D60", .91, 0);
  readonly light = new THREE.MeshBasicMaterial({ color: "#F6D7A5" });
  readonly fault = luminous(STATE.crimson);
}

// Batch all stationary parts of a district by physical finish. These are solid
// surfaces only. UV-mapped lettering and animated components get separate draws.
export class Parts {
  constructor(
    private readonly batches = new Map<THREE.Material, THREE.BufferGeometry[]>(),
    private readonly ox = 0, private readonly oz = 0,
  ) {}

  at(x: number, z: number) { return new Parts(this.batches, this.ox + x, this.oz + z); }

  add(m: THREE.Material, shape: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.deleteAttribute("uv");
    geometry.translate(x + this.ox, y, z + this.oz);
    if (!this.batches.has(m)) this.batches.set(m, []);
    this.batches.get(m)!.push(geometry);
  }

  box(m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    const geometry = new THREE.BoxGeometry(w, h, d);
    if (yaw) geometry.rotateY(yaw);
    this.add(m, geometry, x, y, z);
  }

  cylinder(m: THREE.Material, x: number, y: number, z: number, r: number, h: number, sides = 24, top = r) {
    this.add(m, new THREE.CylinderGeometry(top, r, h, sides), x, y, z);
  }

  ring(m: THREE.Material, x: number, y: number, z: number, r: number, tube: number, sides = 40) {
    this.add(m, new THREE.TorusGeometry(r, tube, 5, sides).rotateX(Math.PI / 2), x, y, z);
  }

  beam(m: THREE.Material, a: Point, b: Point, width: number, depth = width) {
    const vector = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = vector.length();
    if (length < 1e-6) return;
    const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vector.normalize());
    this.add(m, new THREE.BoxGeometry(width, length, depth).applyQuaternion(rotation),
      (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  }

  line(m: THREE.Material, points: Point[], width: number) {
    for (let i = 1; i < points.length; i++) this.beam(m, points[i - 1], points[i], width);
  }

  roof(m: THREE.Material, a: Point, b: Point, c: Point) {
    const shape = new THREE.BufferGeometry();
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    shape.setAttribute("position", new THREE.Float32BufferAttribute(up ? [...a, ...b, ...c] : [...a, ...c, ...b], 3));
    shape.computeVertexNormals();
    this.add(m, shape);
  }

  geometry(m: THREE.Material) {
    const parts = this.batches.get(m)!;
    const geometry = mergeGeometries(parts);
    this.batches.delete(m);
    return geometry;
  }

  mount(parent: THREE.Object3D, cast = true) {
    for (const material of this.batches.keys()) {
      const mesh = new THREE.Mesh(this.geometry(material), material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
}

interface Actuator {
  read: (frame: YearlyFrame) => number;
  move: (value: number) => void;
  speed: number;
  position: number;
  target: number;
}

export class BuildingActor {
  readonly group = new THREE.Group();
  readonly parts: Parts;
  readonly hit = new THREE.Box3();
  private readonly actuators: Actuator[] = [];

  constructor(
    name: string, parent: THREE.Group, rigid: Parts, readonly m: Finishes,
    x: number, z: number, width: number, depth: number, height: number,
  ) {
    this.parts = rigid.at(x, z);
    this.group.name = name;
    this.group.position.set(x, 0, z);
    parent.add(this.group);
    const cx = parent.position.x + x, cz = parent.position.z + z;
    this.hit.min.set(cx - width / 2, 0, cz - depth / 2);
    this.hit.max.set(cx + width / 2, height, cz + depth / 2);
  }

  drive(read: Actuator["read"], move: Actuator["move"], speed = 1) {
    this.actuators.push({ read, move, speed, position: NaN, target: 0 });
  }

  setFrame(frame: YearlyFrame) {
    for (const control of this.actuators) control.target = control.read(frame);
  }

  tick(alpha: number) {
    let moved = false;
    for (const c of this.actuators) {
      if (c.position === c.target) continue;
      const t = c.speed === 1 ? alpha : 1 - (1 - alpha) ** c.speed;
      const next = THREE.MathUtils.lerp(c.position, c.target, t);
      c.position = Math.abs(next - c.target) > .0001 ? next : c.target;
      c.move(c.position);
      moved = true;
    }
    return moved;
  }
}

// Glazed curtain wall with horizontal slab edges and external vertical fins.
export function office(a: BuildingActor, x: number, y: number, z: number, w: number, h: number,
  d: number, floors: number, edge: THREE.Material = a.m.bone, finCount = 8) {
  const { parts: p, m } = a;
  p.box(m.glass, x, y + h / 2, z, w, h, d);
  for (let i = 0; i <= floors; i++) {
    const top = i === floors;
    p.box(edge, x, y + h * i / floors, z, w + .052, top ? .046 : .023, d + .052);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i <= finCount; i++) {
      p.box(m.alloy, x + w * (i / finCount - .5), y + h / 2, z + side * d / 2, .017, h, .031);
    }
    const n = Math.max(2, Math.round(finCount * d / w));
    for (let i = 1; i < n; i++) {
      p.box(m.alloy, x + side * w / 2, y + h / 2, z + d * (i / n - .5), .031, h, .017);
    }
  }
}

// Parts are inserted one floor at a time. Retaining that order lets one draw
// range switch entire window banks off without allocating per-window materials.
export function occupiedFloors(a: BuildingActor, count: number, draw: (p: Parts, i: number) => void,
  fraction: (frame: YearlyFrame) => number) {
  const strips = new Parts();
  for (let i = 0; i < count; i++) draw(strips, i);
  const geometry = strips.geometry(a.m.light);
  const perFloor = geometry.getAttribute("position").count / count;
  a.group.add(new THREE.Mesh(geometry, a.m.light));
  a.drive(fraction, value => geometry.setDrawRange(0, perFloor * Math.round(count * THREE.MathUtils.clamp(value, 0, 1))));
}
