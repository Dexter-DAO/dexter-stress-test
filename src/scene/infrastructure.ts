import * as THREE from "three";
import { luminous, Parts, TAU, type BuildingActor, type Point } from "./fabrication";
import { STATE } from "./layout";
import type { District } from "./nodeGeometries";

function hall(a: BuildingActor, w: number, d: number, h: number) {
  const { parts: p, m } = a;
  p.box(m.slate, 0, .046, 0, w + .06, .087, d + .06);
  p.box(m.bone, 0, h / 2, 0, w, h, d);
  p.box(m.glass, 0, h - .1, 0, w + .01, .095, d + .01);
  p.box(m.white, 0, h, 0, w + .038, .06, d + .038);
  for (let i = 0; i < w - .25; i += .24) {
    p.box(m.alloy, i - w / 2 + .1, h / 2, 0, .032, h, d + .04);
  }
  for (const x of [-1, 1]) {
    p.box(m.steel, x * w / 2, h * .39, 0, .045, .38 * h, .67 * d);
    for (let j = 0; j < 5; j++) p.box(m.alloy, x * (w / 2 + .03), h * (.21 + .08 * j), 0, .02, .012, .67 * d);
  }
}

function stacks(a: BuildingActor, x: number, z: number, n: number, height: number) {
  const { parts: p, m } = a;
  for (let i = 0; i < n; i++) {
    const u = x + i * .345;
    p.box(m.slate, u, .5, z, .285, .63, .34);
    p.cylinder(m.alloy, u, height / 2, z, .119, height, 16, .091);
    p.cylinder(m.glass, u, height, z, .078, .016, 16);
    for (let j = 0; j < 3; j++) p.ring(m.steel, u, height - j * .17, z, .095, .013, 16);
  }
}

function computeBays(site: District) {
  const a = site.actor("CoreWeave · DDTL 4.5", 0, -.29, 5.15, 1.19, .82);
  const { m, parts: p } = a;
  p.box(m.slate, 0, .334, -.47, 5.21, .66, .36);
  p.box(m.white, 0, .69, -.47, 5.26, .07, .38);
  const bays = new Parts();
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .572;
    p.box(m.steel, x, .042, .18, .53, .07, .97);
    for (const side of [-1, 1]) p.box(m.alloy, x + side * .16, .09, .18, .025, .036, .98);
    bays.box(m.bone, x, .334, .45, .49, .5, .88);
    bays.box(m.steel, x, .342, .894, .41, .37, .037);
    bays.box(m.alloy, x, .6, .45, .498, .035, .93);
    bays.box(m.slate, x, .663, .28, .31, .11, .32);
    for (let v = 0; v < 5; v++) bays.box(m.alloy, x, .215 + v * .061, .92, .34, .017, .018);
  }
  const rack = new THREE.Group();
  rack.name = "Retractable compute bays";
  rack.position.z = -.307;
  bays.mount(rack);
  a.group.add(rack);
  const trip = new THREE.Mesh(new THREE.BoxGeometry(5.18, .045, .055), new THREE.MeshBasicMaterial({ color: STATE.amber }));
  trip.position.set(0, .11, .64);
  a.group.add(trip);
  a.drive(f => f.crwvDdtl45ResizeUsdB, resize => {
    // At the model's DSCR floor, half the $4.347B facility has been resized.
    rack.scale.z = 1 - .89 * THREE.MathUtils.clamp(resize / (4.347 / 2), 0, 1);
    trip.visible = resize > .002;
  });
  site.plate("COREWEAVE", -.97, .59, 2.35);
  p.box(m.slate, .98, .159, .77, 1.24, .27, .11);
  site.decal("1.20x DSCR", .98, .159, .54, 1.18, .223);
}

function deltaForge(site: District) {
  const a = site.actor("Applied Digital · Delta Forge 1", -.70, 1.67, 3.96, 1.24, 1.02);
  const { parts: p, m } = a;
  hall(a, 3.96, 1.16, .62);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .413, z = .285 * side;
      p.box(m.slate, x, .754, z, .34, .212, .376);
      p.box(m.alloy, x, .866, z, .36, .031, .39);
      p.cylinder(m.glass, x, .89, z, .134, .026, 16);
      p.cylinder(m.alloy, x, .909, z, .026, .019, 8);
      for (let k = 0; k < 3; k++) p.box(m.slate, x, .907, z, .229, .01, .022, Math.PI * k / 3);
    }
    const y = .27 + side * .086;
    p.cylinder(m.alloy, 1.79 + side * .117, .36, .675, .046, .66, 12);
    p.add(m.alloy, new THREE.CylinderGeometry(.036,.036,4.27,12).rotateZ(Math.PI / 2), .21, y, .681);
    for (let i = 0; i < 9; i++) p.box(m.steel, (i - 4) * .413, y, .62, .046, .08, .16);
  }
  site.plate("APPLIED DIGITAL", -.83, 2.75, 2.91);

  const tank = site.actor("DF1 · $989M escrow / 69.5% of proceeds", 2.10, 1.695, 1.2, 1.22, 1.89);
  const shell = tank.parts;
  shell.cylinder(m.steel, 0, .085, 0, .632, .168, 48);
  shell.cylinder(m.alloy, 0, .17, 0, .596, .063, 48);
  const bottom = .203, capacity = 1.49;
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(.54, .54, 1.59, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: "#D8E4E6", transparent: true, opacity: .17,
      roughness: .095, metalness: .3, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.y = 1;
  glass.renderOrder = 3;
  tank.group.add(glass);
  for (let i = 0; i < 4; i++) {
    const t = TAU * (i + .5) / 4;
    shell.box(m.alloy, .55 * Math.sin(t), .99, .55 * Math.cos(t), .035, 1.62, .035);
  }
  for (let i = 1; i <= 10; i++) {
    shell.box(m.steel, 0, bottom + capacity * i / 10, .553, i % 5 ? .135 : .24, .015, .018);
  }
  shell.ring(m.alloy, 0, 1.78, 0, .541, .042);
  shell.ring(m.steel, 0, 1.816, 0, .536, .016);
  const paint = luminous(STATE.amber);
  const amber = new THREE.Color(STATE.amber), gold = new THREE.Color(STATE.gold);
  const fluid = new THREE.Mesh(new THREE.CylinderGeometry(.508, .508, 1, 48).translate(0, .5, 0), paint);
  fluid.position.y = bottom;
  const meniscus = new THREE.Mesh(new THREE.TorusGeometry(.501, .021, 6, 48).rotateX(Math.PI / 2), paint);
  tank.group.add(fluid, meniscus);
  tank.drive(f => f.escrowRetentionRatio, ratio => {
    fluid.scale.y = ratio * capacity;
    meniscus.position.y = bottom + ratio * capacity;
    paint.color.copy(amber).lerp(gold, 1 - ratio);
    paint.emissive.copy(paint.color);
    paint.emissiveIntensity = 2.35 - ratio;
  });
  shell.box(m.steel, 0, .164, .62, 1.36, .294, .084);
  site.decal("$989M / 69.5%", 2.10, .164, 2.361, 1.29, .226);
}

export function buildCompute(site: District) {
  const memphis = site.actor("xAI · Colossus, Memphis", -1.10, -2.31, 3.22, 1.08, 1.48);
  hall(memphis, 3.22, 1.08, .69);
  stacks(memphis, -.34, -.27, 6, 1.44);
  for (let i = 0; i < 6; i++) {
    memphis.parts.box(site.m.alloy, -.33 + .345 * i, .86, .24, .279, .29, .4);
    memphis.parts.box(site.m.glass, -.33 + .345 * i, .86, .444, .212, .19, .015);
  }
  site.plate("xAI", -1.14, -1.55, 1.84);
  const wulf = site.actor("TeraWulf · Lake Mariner", 1.78, -2.25, 1.84, 1.13, .64);
  hall(wulf, 1.84, 1.13, .46);
  for (const x of [-.53, 0, .53]) wulf.parts.box(site.m.alloy, x, .55, 0, .38, .13, .9);
  site.decal("TERAWULF", 1.78, .245, -1.65, 1.09, .185);
  computeBays(site);
  deltaForge(site);
}

function pylon(a: BuildingActor) {
  const { m, parts: p } = a;
  const stations = [[.04,.279],[.52,.18],[.98,.103],[1.37,.085],[1.76,.065],[2.12,.03]];
  for (const side of [-1, 1]) for (const back of [-1, 1]) {
    p.box(m.bone, side * .28, .057, back * .28, .146, .11, .146);
    for (let i = 1; i < stations.length; i++) {
      const [y, w] = stations[i - 1], [v, k] = stations[i];
      const foot: Point = [side * w, y, back * w], upper: Point = [side * k, v, back * k];
      p.beam(m.alloy, foot, upper, .031);
      p.beam(m.bone, foot, [-side*k,v,back*k], .018);
      p.beam(m.bone, foot, [side*k,v,-back*k], .018);
      p.beam(m.slate, foot, [-side*w,y,back*w], .021);
    }
  }
  for (let tier = 0; tier < 3; tier++) {
    const y = 1.27 + tier * .34, span = .735 - .119 * tier;
    p.box(m.alloy, 0, y, 0, .064, .042, span * 2);
    for (const side of [-1, 1]) {
      p.beam(m.bone, [0,y+.175,0],[0,y,side*span], .026);
      p.cylinder(m.steel, 0, y - .07, side * span, .027, .14, 8);
      for (let i = 0; i < 3; i++) p.cylinder(m.bone, 0, y - .034 - .04 * i, side * span, .041, .015, 8);
    }
  }
}

function transformers(site: District) {
  const a = site.actor("Transmission substation", -.325, .615, 1.95, 1.33, .77);
  const { parts: p, m } = a;
  p.box(m.slate, 0, .053, 0, 1.93, .097, 1.29);
  for (const z of [-.29, .29]) for (const x of [-.6, 0, .6]) {
    p.box(m.alloy, x, .29, z, .41, .39, .38);
    for (let i = -3; i <= 3; i++) p.box(m.steel, x + .052 * i, .27, z, .025, .332, .48);
    for (const side of [-1, 1]) p.cylinder(m.glass, x + side * .123, .575, z, .039, .21, 8);
  }
  for (const side of [-1, 1]) {
    p.box(m.bone, side * .882, .417, 0, .052, .775, .052);
    p.box(m.alloy, 0, .705, side * .267, 1.79, .026, .025);
  }
}

export function buildGrid(site: District) {
  const { m } = site;
  const towers = [-2.23, -.015, 2.20];
  for (const x of towers) pylon(site.actor("Transmission pylon", x, -1.09, .62, .7, 2.12));
  const span = site.actor("Grid · overhead conductors", 0, -1.09, 4.42, .01, .01);
  const wires = new Parts();
  const copper = new THREE.MeshBasicMaterial();
  for (let tier = 0; tier < 3; tier++) for (const sign of [-1, 1]) {
    const z = (.735 - .119 * tier) * sign, y = 1.13 + tier * .34;
    for (let i = 1; i < towers.length; i++) {
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(towers[i-1], y, z),
        new THREE.Vector3((towers[i-1] + towers[i]) / 2, y - .34, z), new THREE.Vector3(towers[i], y, z));
      wires.add(copper, new THREE.TubeGeometry(curve, 16, .011, 5, false));
    }
  }
  wires.mount(span.group, false);
  const neutral = new THREE.Color("#90969A"), amber = new THREE.Color(STATE.amber);
  span.drive(f => f.sectorStress.ratepayers_public,
    stress => copper.color.copy(neutral).lerp(amber, THREE.MathUtils.smoothstep(stress, .24, .76)));
  const gas = site.actor("Gas turbine plant", -2.068, .62, 1.24, 1.32, 1.4);
  hall(gas, 1.24, 1.32, .46);
  stacks(gas, -.342, -.32, 3, 1.36);
  transformers(site);
  const homes = site.actor("Residential distribution block", 1.826, .62, 1.85, 1.33, .47);
  const p = homes.parts;
  p.box(m.slate, 0, .025, 0, 1.88, .046, 1.38);
  for (let i = -1; i <= 1; i++) for (const side of [-1, 1]) {
    const x = i * .57, z = side * .33;
    p.box(m.bone, x, .175, z, .426, .27, .46);
    p.box(m.glass, x, .21, z + .237, .30, .07, .019);
    for (const slope of [-1,1]) {
      p.add(m.alloy, new THREE.BoxGeometry(.471, .038, .282).rotateX(slope * .47), x, .366, z + slope * .119);
    }
  }
  site.plate("POWER GRID", 0, 1.811, 2.42);
}
