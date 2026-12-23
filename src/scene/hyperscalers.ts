import * as THREE from "three";
import { luminous, office, Parts, TAU, type BuildingActor, type Point } from "./fabrication";
import { STATE } from "./layout";
import type { District } from "./nodeGeometries";

function redwoodShores(site: District) {
  const a = site.actor("Oracle · Redwood Shores", -1.49, -1.81, 2.59, 1.68, 2.76);
  const { m, parts: p } = a;
  const band = luminous(STATE.crimson);
  const shutters = new Parts();
  for (const side of [-1, 1]) {
    const x = .655 * side, z = .17 * side;
    const r = side < 0 ? .588 : .538, floors = side < 0 ? 15 : 12;
    const height = .62 + floors * .136;
    p.cylinder(m.steel, x, .05, z, r + .065, .092, 48);
    p.cylinder(m.mirror, x, height / 2, z, r, height, 64);
    for (let i = 0; i <= floors; i++) {
      p.cylinder(i === floors ? m.bone : m.alloy, x, .62 + .136 * i, z, r + .014, .018, 64);
    }
    for (let i = 0; i < 32; i++) {
      const yaw = TAU * i / 32;
      p.box(m.slate, x + Math.sin(yaw) * r, height / 2, z + Math.cos(yaw) * r, .011, height, .011, yaw);
    }
    p.cylinder(m.bone, x, height + .025, z, r + .034, .052, 64);
    p.cylinder(m.slate, x, height + .065, z, r - .075, .037, 48);
    p.cylinder(m.alloy, x, height + .094, z, r * .53, .06, 40);
    p.cylinder(m.steel, x, .623, z, r + .065, .13, 48);
    p.ring(band, x, .665, z, r + .055, .029);
    for (let i = 0; i < 7; i++) {
      shutters.cylinder(m.steel, x, -.038 - i * .068, z, r + .048, .069, 48);
      shutters.ring(m.slate, x, -.067 - i * .068, z, r + .045, .013);
    }
    shutters.ring(band, x, -.476, z, r + .046, .018);
  }
  const vault = new THREE.Group();
  vault.name = "$10B revolver · steel vault shutters";
  vault.position.y = .567;
  shutters.mount(vault);
  a.group.add(vault);
  a.drive(f => Number(f.orclRevolverFrozen), frozen => {
    vault.scale.y = .04 + .96 * frozen;
    band.color.copy(m.alloy.color).lerp(band.emissive, frozen);
    band.emissiveIntensity = 2.2 * frozen;
  }, 3.4);
  p.box(m.alloy, .655, .58, .79, .88, .21, .05);
  site.decal("3.0x ICR", -.835, .58, -1.81 + .818, .84, .185);
  site.plate("ORACLE", -1.49, -.708, 2.15);
}

function conservatory(a: BuildingActor, cx: number, cz: number, r: number) {
  const { parts: p, m } = a;
  const rings = 7, divisions = 16, base = .084;
  // A clipped, spherical triangular lattice. Alternate latitude rings are
  // staggered by half a bay to follow the curvature without long pole seams.
  function node(row: number, col: number, radius: number): Point {
    const pitch = -.39 + (Math.PI / 2 + .39) * row / rings;
    const angle = TAU * (col + (row % 2) * .5) / divisions;
    return [cx + Math.cos(angle) * Math.cos(pitch) * radius, base + r * .38 + radius * Math.sin(pitch),
      cz + Math.sin(angle) * Math.cos(pitch) * radius];
  }
  p.add(m.mirror, new THREE.SphereGeometry(r, 36, 20, 0, TAU, 0, Math.PI / 2 + .39), cx, base + r * .38, cz);
  p.cylinder(m.bone, cx, base / 2, cz, r * .96, base, 32);
  for (let row = 0; row < rings; row++) for (let j = 0; j < divisions; j++) {
    const v = node(row, j, r + .013);
    p.beam(m.alloy, v, node(row, j+1, r + .013), .016);
    p.beam(m.white, v, node(row+1, j, r + .013), .018);
    if (row < rings - 1) p.beam(m.white, v, node(row+1, j + (row % 2 ? 1 : -1), r + .013), .018);
  }
}

function amazon(site: District) {
  const a = site.actor("Amazon · Seattle Spheres", 1.47, -1.49, 2.63, 1.15, .96);
  conservatory(a, -.85, -.07, .433);
  conservatory(a, .83, -.08, .463);
  conservatory(a, -.03, .07, .61);
  const day = site.actor("Amazon · Day 1", 1.94, -2.58, 1.36, .69, 2.26);
  office(day, 0, .05, 0, 1.36, 2, .69, 13, site.m.steel, 9);
  day.parts.box(site.m.slate, .19, 2.139, 0, .84, .14, .61);
  for (const x of [-.58, .56]) day.parts.box(site.m.alloy, x, 1.09, .36, .032, 2.18, .04);
  site.plate("AMAZON", 1.47, -.54, 2.13);
}

function bayView(site: District) {
  const a = site.actor("Google · Bay View", -1.47, 1.18, 2.7, 2.27, 1.15);
  const { m, parts: p } = a;
  office(a, 0, .04, 0, 2.37, .36, 1.91, 2, m.bone, 12);
  // Catenary corners and an alternating folded seam between rows of solar tiles.
  const nx = 18, nz = 12;
  function tile(i: number, j: number): Point {
    const u = i / nx * 2 - 1, v = j / nz * 2 - 1;
    const peak = Math.sin(Math.PI * Math.abs(u)) * Math.cos(v * Math.PI / 2);
    const lifted = (u ** 4 + v ** 4) * .14;
    return [u * 1.34, .48 + .52 * peak + lifted + (j % 2) * .015, v * 1.12];
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const a = tile(i,j), b = tile(i+1,j), c = tile(i+1,j+1), d = tile(i,j+1);
    p.roof((i + j) % 2 ? m.slate : m.glass, a, b, c);
    p.roof(m.slate, a, d, c);
    p.beam(m.alloy, a, c, .012);
    p.beam(i % 9 === 0 ? m.white : m.alloy, a, d, i % 9 === 0 ? .032 : .01);
    if (i === nx - 1) p.beam(m.white, b, c, .032);
    if (!j) p.beam(m.white, a, b, .032);
    if (j === nz - 1) p.beam(m.white, c, d, .032);
  }
  for (const side of [-1, 1]) for (let i = 0; i <= nx; i += 3) {
    const tip = tile(i, side < 0 ? 0 : nz);
    p.beam(m.white, [tip[0] * .92, .025, side * .96], tip, .037);
  }
  site.plate("GOOGLE", -1.47, 2.7);
}

function menloPark(site: District) {
  const a = site.actor("Meta · MPK 20", 1.47, 1.18, 2.55, 2.22, .65);
  const { m, parts: p } = a;
  // Low folded ribbon with two roof gardens and clerestories.
  for (let wing = 0; wing < 3; wing++) {
    const z = (wing - 1) * .75, sign = wing === 1 ? -1 : 1;
    const x = sign * .10, h = .39 + wing * .04;
    office(a, x, .04, z, 2.3, h, .53, 2, m.white, 10);
    p.box(m.sedum, x, h + .077, z, 2.26, .044, .5);
    p.box(m.alloy, x, h + .10, z, 1.95, .022, .04, sign * .16);
    for (const side of [-1, 1]) p.box(m.white, x + .66 * side, h + .12, z, .31, .047, .15, -.15);
    if (wing < 2) p.box(m.bone, .97 * sign, h / 2, z + .38, .32, h, .25);
  }
  site.plate("META", 1.47, 2.7);
}

export function buildHyperscalers(site: District) {
  redwoodShores(site);
  amazon(site);
  bayView(site);
  menloPark(site);
}
