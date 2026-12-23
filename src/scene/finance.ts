import * as THREE from "three";
import { luminous, occupiedFloors, office, Parts, type BuildingActor } from "./fabrication";
import { STATE } from "./layout";
import type { District } from "./nodeGeometries";

// The Solow Building's north and south elevations turn outwards into the
// plaza. Continuous white end walls trace the section of the black curtain wall.
function solow(a: BuildingActor) {
  const { parts: p, m } = a;
  const floors = 24, step = .117, half = .99;
  const edge = (y: number) => .398 + .848 * Math.max(0, 1 - y / 1.8) ** 2.78;
  const profile = new THREE.Shape();
  for (let i = 0; i <= 50; i++) {
    const y = 2.923 * i / 50;
    if (i === 0) profile.moveTo(-edge(y), y);
    else profile.lineTo(-edge(y), y);
  }
  for (let i = 50; i >= 0; i--) {
    const y = 2.923 * i / 50;
    profile.lineTo(edge(y), y);
  }
  profile.closePath();
  for (const side of [-1, 1]) {
    p.add(m.white, new THREE.ExtrudeGeometry(profile, { depth: .086, bevelEnabled: false })
      .rotateY(Math.PI / 2), side * half - .043);
    for (let i = 0; i < 3; i++) {
      const y = 1.06 + i * .59, x = side * (half + .044);
      p.beam(m.steel, [x,y,-.29], [x,y+.56,.29], .021);
      p.beam(m.steel, [x,y,.29], [x,y+.56,-.29], .021);
    }
  }
  for (let i = 0; i < floors; i++) {
    const y = .06 + i * step;
    p.box(m.glass, 0, y + step / 2, 0, 2 * half - .06, step, 2 * edge(y));
    p.box(m.slate, 0, y, 0, 2 * half, .017, 2 * edge(y) + .026);
    for (const side of [-1, 1]) for (let j = -4; j <= 4; j++) {
      p.box(m.steel, j * .207, y + step / 2, side * edge(y), .017, step, .025);
    }
  }
  p.box(m.white, 0, 2.88, 0, 2 * half, .088, .8);
  p.box(m.steel, 0, 2.928, 0, 1.78, .028, .61);
  occupiedFloors(a, floors, (windows, i) => {
    const y = .06 + i * step;
    for (let j = -4; j < 4; j++) {
      windows.box(m.light, (j + .5) * .207, y + .058, edge(y) + .006, .156, .03, .008);
    }
  }, f => 1 - f.insDrainUsdB / 72);

  for (const [cliff, y] of [[3.25, 2.81], [8.64, 2.215]]) {
    const group = new THREE.Group();
    group.name = `${cliff}x C-1 · capital shutters`;
    const blades = new Parts();
    const rail = cliff === 8.64 ? luminous(STATE.crimson) : new THREE.MeshBasicMaterial({ color: STATE.amber });
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        blades.box(m.steel, 0, -.04 - i * .082, side * .434, 1.91, .084, .055);
        blades.box(m.slate, 0, -.075 - i * .082, side * .465, 1.89, .013, .017);
      }
      blades.box(rail, 0, -.562, side * .48, 1.909, .033, .033);
    }
    blades.mount(group);
    group.position.y = y;
    a.group.add(group);
    a.drive(f => Number(f.naicC1Mult >= cliff), value => {
      group.visible = value > .005;
      group.scale.y = Math.max(.001, value);
    }, 3);
  }
}

export function buildInsurers(site: District) {
  const { m } = site;
  solow(site.actor("Apollo / Athene · 9 West 57th Street", 0, -.10, 2.09, 2.48, 2.94));
  site.plate("APOLLO / ATHENE", 0, 1.462, 2.74);

  const blackstone = site.actor("Blackstone · 345 Park", -2.09, -.225, 1.31, 1.61, 1.3);
  office(blackstone, 0, .085, 0, 1.31, 1.15, 1.61, 8, m.bone, 7);
  blackstone.parts.box(m.alloy, -.08, 1.285, -.14, .95, .095, .72);
  site.decal("345 PARK", -2.09, .183, .618, 1.03, .156);
  const owl = site.actor("Blue Owl", 2.086, -.59, 1.26, 1.40, 1.06);
  office(owl, 0, .066, 0, 1.26, .92, 1.4, 6, m.alloy, 8);
  owl.parts.box(m.bone, 0, 1.01, 0, 1.32, .085, 1.47);
  site.decal("BLUE OWL", 2.086, .79, .145, 1.03, .159);
  const conduit = site.actor("Bermuda · reinsurance conduit", 2.092, .853, 1.13, .68, .48);
  conduit.parts.box(m.bone, 0, .203, 0, 1.13, .391, .68);
  conduit.parts.box(m.alloy, 0, .43, 0, 1.17, .085, .73);
  for (let j = -1; j <= 1; j++) conduit.parts.box(m.steel, j * .29, .48, 0, .19, .039, .412);
  site.decal("BERMUDA", 2.092, .226, 1.196, .967, .169);
}

function parkAvenue(a: BuildingActor) {
  const { m, parts: p } = a;
  // Open transfer level: the fan columns deliver the office load to the
  // narrow footprint above the tracks. The diagrid follows each setback.
  p.box(m.alloy, 0, .049, 0, 2.1, .094, 1.65);
  p.box(m.glass, 0, .272, 0, 1, .494, .72);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    for (const dest of [.10,.51,.942]) {
      p.beam(m.bronze, [side*.486,.073,end*.561], [side*dest,.518,end*.72], .089);
    }
  }
  const levels = [
    [.524, 1.635, 1.888, 1.416, 10],
    [1.635, 2.56, 1.624, 1.257, 9],
    [2.56, 3.311, 1.282, 1.063, 7],
    [3.311, 3.785, .971, .86, 5],
  ];
  const windows: [number, number, number][] = [];
  for (const [base, top, width, depth, n] of levels) {
    const h = top - base;
    p.box(m.glass, 0, base + h / 2, 0, width, h, depth);
    for (let i = 0; i <= n; i++) {
      p.box(i === n || !i ? m.bronze : m.slate, 0, base + h * i / n, 0, width+.02, i === n ? .047 : .012, depth+.02);
      if (i < n && i % 2 === 0) windows.push([base + h * (i + .5) / n, width, depth]);
    }
    for (const side of [-1, 1]) {
      const x = side * (width / 2 + .02), z = side * (depth / 2 + .02);
      for (let i = 0; i <= 12; i++) p.box(m.bronze, (i / 12 - .5) * width, base + h/2, z, .016, h, .027);
      for (let i = 0; i <= 8; i++) p.box(m.bronze, x, base + h/2, (i / 8 - .5) * depth, .023, h, .013);
      for (const sign of [-1, 1]) {
        p.beam(m.bronze, [sign * width/2,base,z], [-sign * width/2,top,z], .063);
        p.beam(m.bronze, [x,base,sign * depth/2], [x,top,-sign * depth/2], .063);
        p.box(m.bronze, x, base + h / 2, sign * depth / 2, .056, h, .056);
      }
    }
  }
  p.box(m.bronze, 0, 3.813, 0, .88, .071, .75);
  p.box(m.steel, 0, 3.85, 0, .78, .042, .645);
  occupiedFloors(a, windows.length, (strips, i) => {
    const [y,w,d] = windows[i];
    for (let j = 0; j < 4; j++) {
      strips.box(m.light, w * ((j * 3 + i % 3 + .5) / 12 - .5), y, d / 2 + .005, w * .057, .023, .009);
    }
  }, f => 1 - f.sectorStress.banks_bhc);
}

export function buildBanks(site: District) {
  parkAvenue(site.actor("JPMorgan Chase · 270 Park Avenue", -.14, -.08, 2.1, 1.65, 3.87));
  for (const side of [-1, 1]) {
    const ms = side < 0, x = side * 2.036, z = ms ? .104 : -.42;
    const tower = site.actor(ms ? "Morgan Stanley" : "Goldman Sachs", x, z, 1.23, 1.63, ms ? 1.26 : 1.68);
    office(tower, 0, .067, 0, 1.23, ms ? 1.12 : 1.54, 1.63, ms ? 7 : 10, ms ? site.m.bone : site.m.alloy);
    tower.parts.box(site.m.bone, 0, ms ? 1.225 : 1.644, 0, .962, .073, 1.23);
    site.decal(ms ? "MS" : "GS", x, .23, z + .845, .395, .174);
  }
  site.plate("JPMORGAN", -.14, 1.659, 2.56);
}
