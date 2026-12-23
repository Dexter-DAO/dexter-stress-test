import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SectorId, YearlyFrame } from "../engine/types";
import {
  beamFragment, beamVertex, haloFragment, nodeFragment, nodeVertex, planeVertex, plinthFragment,
} from "./shaders";

const TAU = 2 * Math.PI;
const { lerp, smoothstep, clamp } = THREE.MathUtils;
const amber = new THREE.Color("#F59E0B");
const crimson = new THREE.Color("#EF4444");
const mint = new THREE.Color("#10B981");

// The arc endpoints, halo datums, label offsets and picking volumes share these coordinates.
export const LAYOUT = {
  frontier_labs:                { at: [0, 3.65, -4.5],    base: .94, radius: 1.2,  color: "#7CDFFF", above: true },
  oracle_and_hyperscalers:      { at: [-5, 1.95, -2.75], base: .89, radius: 1.36, color: "#59ACFF", above: true },
  neoclouds_developers:         { at: [5, 1.95, -2.75],  base: .89, radius: 1.31, color: "#889FFF", above: true },
  chipmakers_oems:              { at: [0, 1.76, .04],    base: 1.1, radius: 1.38, color: "#43DAF1", above: true },
  insurers_private_credit_spvs: { at: [0, 1.02, 4.85],   base: .84, radius: 1.26, color: "#A99BFA", above: false },
  banks_bhc:                    { at: [4.72, .97, 2.62], base: .57, radius: 1.29, color: "#66D5FF", above: false },
  ratepayers_public:            { at: [-4.72, .74, 2.62],base: .69, radius: 1.35, color: "#44D3BC", above: false },
} as const satisfies Record<SectorId, {
  at: readonly [number, number, number]; base: number; radius: number; color: string; above: boolean;
}>;

export function stressColor(out: THREE.Color, calm: THREE.Color, stress: number) {
  return out.copy(calm).lerp(amber, smoothstep(stress, .35, .50))
    .lerp(crimson, smoothstep(stress, .54, .72));
}

export function warningLevel(id: SectorId, frame: YearlyFrame): number {
  switch (id) {
    case "chipmakers_oems": return frame.avgoHStar < frame.hY || frame.nvdaHStar < frame.hY ? 2 : 0;
    case "insurers_private_credit_spvs": return frame.naicC1Mult >= 8 ? 2 : frame.naicC1Mult >= 2.8 ? 1 : 0;
    case "oracle_and_hyperscalers": return frame.orclRevolverFrozen || frame.orclIcr < 3 ? 2 : 0;
    case "neoclouds_developers": return frame.crwvDdtl45ResizeUsdB > 0 ? 1 : 0;
    default: return 0;
  }
}

// Batch each rigid assembly into one draw. The shader selects the finish per face.
const DARK = 0, STEEL = 1, LIGHT = 2, WAFER = 3, GLASS = 4;
class Assembly {
  private parts: THREE.BufferGeometry[] = [];

  add(geometry: THREE.BufferGeometry, finish: number, x = 0, y = 0, z = 0) {
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    part.translate(x, y, z);
    part.deleteAttribute("uv");
    const values = new Float32Array(part.getAttribute("position").count).fill(finish);
    part.setAttribute("finish", new THREE.BufferAttribute(values, 1));
    this.parts.push(part);
  }

  tier(sides: number, r: number, y: number, h: number, finish: number, top = r) {
    this.add(new THREE.CylinderGeometry(top, r, h, sides).rotateY(Math.PI / sides), finish, 0, y);
  }

  hoop(r: number, y: number, tube: number, finish: number, span = TAU, angle = 0) {
    this.add(new THREE.TorusGeometry(r, tube, 7, 80, span)
      .rotateZ(angle).rotateX(-Math.PI / 2), finish, 0, y);
  }

  radial(count: number, r: number, y: number, w: number, h: number, depth: number, finish: number) {
    for (let i = 0; i < count; i++) {
      const a = TAU * i / count;
      this.add(new THREE.BoxGeometry(w, h, depth).rotateY(a), finish, r * Math.sin(a), y, r * Math.cos(a));
    }
  }

  mount(parent: THREE.Object3D, material: THREE.Material) {
    const geometry = mergeGeometries(this.parts);
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }
}

type Motion = (time: number) => void;

function demandCrown(root: THREE.Group, material: THREE.Material): Motion {
  const crown = new Assembly();
  const cut = new THREE.IcosahedronGeometry(.76).scale(1, 1.24, 1).rotateZ(.55);
  crown.add(cut, GLASS);
  // Inlaid silver edges on the cut facets.
  const edges = new THREE.EdgesGeometry(cut).getAttribute("position");
  for (let i = 0; i < edges.count; i += 2) {
    const a = new THREE.Vector3().fromBufferAttribute(edges, i);
    const b = new THREE.Vector3().fromBufferAttribute(edges, i + 1);
    crown.add(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, .011, 5), LIGHT);
  }
  const gem = crown.mount(root, material);
  const orbit = new Assembly();
  orbit.hoop(1.06, 0, .016, STEEL);
  orbit.radial(40, 1.06, 0, .018, .025, .075, STEEL);
  for (let i = 0; i < 3; i++) orbit.hoop(1.065, 0, .025, LIGHT, 1.14, TAU * i / 3);
  const ring = orbit.mount(root, material);
  return time => {
    gem.rotation.y = time * .18;
    ring.rotation.set(.33, -.46 * time, -.29, "ZXY");
  };
}

function fortress(root: THREE.Group, material: THREE.Material): Motion {
  const tower = new Assembly();
  tower.tier(8, 1.08, -.71, .2, DARK, 1.01);
  tower.tier(8, 1.015, -.58, .054, LIGHT);
  tower.tier(8, .97, -.32, .47, STEEL);
  tower.radial(8, .91, -.32, .22, .47, .09, DARK);
  tower.tier(8, 1.02, -.05, .12, DARK);
  tower.tier(8, .91, .035, .046, LIGHT);
  tower.tier(8, .84, .36, .59, STEEL);
  tower.radial(8, .78, .36, .27, .59, .04, DARK);
  tower.radial(8, .81, .38, .044, .48, .026, LIGHT);
  tower.tier(8, .88, .7, .12, DARK, .79);
  tower.tier(8, .67, .775, .035, LIGHT);
  tower.tier(8, .61, .802, .045, STEEL);
  tower.tier(8, .4, .842, .044, GLASS);
  tower.mount(root, material).rotation.y = -.19;
  return () => {};
}

function servers(root: THREE.Group, material: THREE.Material, unlock: () => number): Motion {
  const rack = new Assembly();
  rack.tier(12, .98, -.766, .13, DARK);
  rack.tier(12, .955, -.702, .02, LIGHT);
  for (const [x, z, levels] of [[-.51,.12,6],[.48,.2,8],[.02,-.43,10]]) {
    for (let i = 0; i < levels; i++) {
      const y = -.61 + i * .177;
      rack.add(new THREE.CylinderGeometry(.349,.355,.148,6), i % 3 === 0 ? GLASS : STEEL, x,y,z);
      rack.add(new THREE.CylinderGeometry(.33,.33,.019,6), LIGHT, x,y+.079,z);
    }
    rack.add(new THREE.CylinderGeometry(.19,.36,.16,6), GLASS, x, -.61 + levels * .177, z);
  }
  rack.mount(root, material);
  const lock = new Assembly();
  lock.hoop(1.04, -.39, .016, LIGHT);
  lock.hoop(1.04, .42, .024, LIGHT);
  lock.radial(12, 1.04, .015, .014, .8, .018, LIGHT);
  const cage = lock.mount(root, new THREE.MeshBasicMaterial());
  return time => {
    const open = unlock();
    cage.scale.set(1 + .21 * open, 1 - .87 * open, 1 + .21 * open);
    cage.position.y = -.5 * open;
    cage.rotation.y = time * .135;
    (cage.material as THREE.MeshBasicMaterial).color.copy(amber).lerp(mint, open)
      .multiplyScalar(.93 + open * (.9 + Math.sin(time * 2.6) * .22));
  };
}

function foundry(root: THREE.Group, material: THREE.Material): Motion {
  const core = new Assembly();
  core.tier(56, .68, 0, .18, DARK);
  core.tier(56, .67, .102, .034, WAFER);
  core.hoop(.68, -.06, .018, LIGHT);
  core.hoop(.68, .12, .02, LIGHT);
  core.radial(32, .705, .02, .024, .08, .086, STEEL);
  const wafer = core.mount(root, material);
  const gyros = [.91,1.125].map(r => {
    const track = new Assembly();
    track.hoop(r, 0, .052, STEEL);
    track.hoop(r + .045, 0, .012, LIGHT);
    for (let i = 0; i < 4; i++) track.hoop(r, .048, .019, LIGHT, .79, i * Math.PI / 2);
    track.radial(4, r, 0, .165, .139, .149, DARK);
    return track.mount(root, material);
  });
  return time => {
    wafer.rotation.set(.57, time * .1, .11, "ZXY");
    gyros[0].rotation.set(-.31, time * .4, .94 + .35 * Math.sin(.44 * time), "ZXY");
    gyros[1].rotation.set(.22, -time * .27, -.64 + .34 * Math.sin(.48 * time), "ZXY");
  };
}

function vault(root: THREE.Group, material: THREE.Material, level: () => number): Motion {
  const tower = new Assembly();
  for (let i = 0; i < 4; i++) {
    const r = 1.015 - i * .118, y = -.64 + i * .355;
    tower.tier(6, r, y, .24, STEEL, r - .04);
    tower.tier(6, r - .014, y + .137, .041, LIGHT);
    tower.tier(6, r - .075, y + .193, .09, DARK);
    tower.radial(6, r * .855, y, .23, .23, .066, DARK);
  }
  tower.tier(6, .44, .683, .14, GLASS, .34);
  tower.mount(root, material).rotation.y = .25;
  const rbc = new Assembly();
  rbc.hoop(1.025, 0, .032, LIGHT);
  rbc.radial(36, 1.025, 0, .021, .11, .048, LIGHT);
  const warning = new THREE.MeshBasicMaterial();
  const ring = rbc.mount(root, warning);
  const normal = new THREE.Color("#A99BFA");
  return time => {
    const band = level();
    const mult = band === 2 ? 8.64 : band === 1 ? 3.25 : 1;
    warning.color.copy(band === 2 ? crimson : band === 1 ? amber : normal)
      .multiplyScalar(mult * (.79 + .21 * Math.cos(time * (2 + band * 2))));
    ring.position.y = -.23 + band * .22;
    ring.scale.setScalar(1 + band * .048);
    ring.rotation.y = time * .22;
  };
}

function clearingHub(root: THREE.Group, material: THREE.Material): Motion {
  const bank = new Assembly();
  bank.hoop(.87, 0, .214, STEEL);
  bank.hoop(.87, .203, .024, LIGHT);
  bank.hoop(1.079, 0, .02, LIGHT);
  bank.hoop(.88, -.242, .074, DARK);
  bank.tier(16, .32, 0, .65, STEEL);
  bank.tier(16, .284, .341, .033, LIGHT);
  bank.tier(16, .21, .38, .057, GLASS);
  bank.radial(16, .88, -.015, .079, .431, .347, DARK);
  bank.mount(root, material);
  const wheel = new Assembly();
  wheel.radial(12, .5, .083, .058, .062, .42, LIGHT);
  wheel.radial(12, .5, .01, .094, .13, .42, STEEL);
  wheel.hoop(.51, .137, .014, STEEL);
  const rotor = wheel.mount(root, material);
  return time => { rotor.rotation.y = -.44 * time; };
}

function substation(root: THREE.Group, material: THREE.Material, usage: () => number): Motion {
  const grid = new Assembly();
  grid.tier(24, 1.11, -.553, .196, DARK, 1.05);
  grid.tier(24, .89, -.43, .06, STEEL);
  grid.hoop(.84, -.38, .017, LIGHT);
  grid.radial(12, .735, -.205, .156, .38, .16, DARK);
  grid.radial(12, .735, -.008, .145, .031, .15, LIGHT);
  for (const x of [-.47, .47]) {
    for (const sign of [-1,1]) {
      grid.add(new THREE.BoxGeometry(.066,1.18,.092).rotateZ(.18 * sign), STEEL, x+.12*sign,.139);
      grid.add(new THREE.BoxGeometry(.044,.75,.048).rotateZ(.47 * sign), LIGHT, x,-.058);
    }
    for (const y of [.24,.51,.743]) {
      grid.add(new THREE.BoxGeometry(.716 - .23*y,.052,.1), STEEL, x,y);
      grid.add(new THREE.BoxGeometry(.712 - .23*y,.02,.105), LIGHT, x,y+.034);
    }
  }
  grid.mount(root, material);
  const meter = new THREE.RingGeometry(.96, 1.066, 128).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2);
  const ink = new THREE.MeshBasicMaterial();
  const arc = new THREE.Mesh(meter, ink);
  arc.position.y = -.439;
  root.add(arc);
  return () => {
    meter.setDrawRange(0, 6 * Math.round(128 * usage()));
    ink.color.copy(mint).lerp(amber, smoothstep(usage(), .69, .96)).multiplyScalar(1.75);
  };
}

export class SectorNode {
  readonly group = new THREE.Group();
  readonly center: THREE.Vector3;
  private readonly calm: THREE.Color;
  private readonly motion: Motion;
  private readonly uniforms = {
    uTime: { value: 0 }, uFocus: { value: 0 }, uTint: { value: new THREE.Color() },
    uStress: { value: 0 }, uShock: { value: 1 }, uBuffer: { value: 0 },
  };
  private stress = 0;
  private health = 0;
  private capacity = 0;
  private usage = 0;
  private unlock = 0;
  private open = 0;
  private warning = 0;
  private initialized = false;

  constructor(readonly id: SectorId) {
    const { at, color, base, radius } = LAYOUT[id];
    this.center = new THREE.Vector3(...at);
    this.group.name = id;
    this.group.position.copy(this.center);
    this.calm = new THREE.Color(color);
    const uniforms = { ...this.uniforms, uBase: { value: this.calm } };
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: nodeVertex, fragmentShader: nodeFragment });
    switch (id) {
      case "frontier_labs": this.motion = demandCrown(this.group, material); break;
      case "oracle_and_hyperscalers": this.motion = fortress(this.group, material); break;
      case "neoclouds_developers": this.motion = servers(this.group, material, () => this.open); break;
      case "chipmakers_oems": this.motion = foundry(this.group, material); break;
      case "insurers_private_credit_spvs": this.motion = vault(this.group, material, () => this.warning); break;
      case "banks_bhc": this.motion = clearingHub(this.group, material); break;
      case "ratepayers_public": this.motion = substation(this.group, material, () => this.usage); break;
    }
    const light = (fragmentShader: string, vertexShader = planeVertex) => new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const dial = new THREE.Mesh(new THREE.PlaneGeometry(5.25, 5.25), light(haloFragment));
    dial.rotation.x = -Math.PI / 2;
    dial.scale.setScalar(radius);
    dial.position.y = -base;
    this.group.add(dial);
    const drop = at[1] - base;
    if (drop > .1) {
      const foot = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), light(plinthFragment));
      foot.rotation.x = -Math.PI / 2;
      foot.position.y = .015 - at[1];
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(.67, .46, drop, 48, 1, true), light(beamFragment, beamVertex),
      );
      beam.position.y = -base - drop / 2;
      this.group.add(foot, beam);
    }
  }

  get cashFraction() { return this.health; }

  setFrame(frame: YearlyFrame, peakCash: number, gridCap: number) {
    const level = warningLevel(this.id, frame);
    const stress = Math.max(frame.sectorStress[this.id], level === 2 ? .88 : level === 1 ? .5 : 0);
    if (this.initialized && (stress - this.stress > .115 || level > this.warning ||
      (stress > .65 && this.stress <= .65))) this.uniforms.uShock.value = 0;
    this.warning = level;
    this.stress = stress;
    this.health = peakCash > 0 ? clamp(frame.sectorCashEoy[this.id] / peakCash, 0, 1) : 0;
    this.capacity = clamp(frame.cumGw / Math.max(gridCap, 1), 0, 1);
    // Both intervention arms include reserve yield. Only CF2 conserves guarantees.
    this.unlock = frame.activeRegime === "baseline" ? 0 : 1;
    if (!this.initialized) {
      this.tick(0, 0, 1, false);
      this.initialized = true;
    }
  }

  tick(time: number, dt: number, alpha: number, focused: boolean) {
    const u = this.uniforms;
    u.uTime.value = time;
    u.uStress.value = lerp(u.uStress.value, this.stress, alpha);
    u.uFocus.value = lerp(u.uFocus.value, Number(focused), alpha);
    u.uBuffer.value = lerp(u.uBuffer.value, this.health, alpha);
    u.uShock.value = Math.min(1, u.uShock.value + dt * .77);
    this.open = lerp(this.open, this.unlock, alpha);
    this.usage = lerp(this.usage, this.capacity, alpha);
    stressColor(u.uTint.value, this.calm, u.uStress.value);
    this.motion(time);
  }
}
