import * as THREE from "three";
import { occupiedFloors, office, Parts, type BuildingActor, type Point } from "./fabrication";
import { fracture } from "./layout";
import type { District } from "./nodeGeometries";

function fault(a: BuildingActor, symbol: "AVGO" | "NVDA", paths: Point[][]) {
  const seams = new Parts();
  paths.forEach((path, index) => seams.line(a.m.fault, path, index ? .035 : .059));
  const fault = new THREE.Mesh(seams.geometry(a.m.fault), a.m.fault);
  fault.name = `${symbol} · guarantee fracture`;
  a.group.add(fault);
  a.drive(f => Number(fracture(f) === symbol), value => { fault.visible = value > .5; }, 3);
}

type Plan = [number, number];

// Barycentric subdivision keeps the space frame, glazed roof lights and
// structural breaks on the exact same triangular grid.
function triangle(a: BuildingActor, vertices: [Plan, Plan, Plan], eave: number) {
  const { parts: p, m } = a;
  const [A, B, C] = vertices, n = 6;
  const cx = (A[0] + B[0] + C[0]) / 3, cz = (A[1] + B[1] + C[1]) / 3;
  function footprint(surface: THREE.Material, y: number, h: number, inset: number) {
    const outline = new THREE.Shape(vertices.map(([x, z]) =>
      new THREE.Vector2(cx + (x - cx) * inset, -cz - (z - cz) * inset)));
    p.add(surface, new THREE.ExtrudeGeometry(outline, { depth: h, bevelEnabled: false })
      .rotateX(-Math.PI / 2), 0, y);
  }
  footprint(m.bone, .01, .065, 1);
  footprint(m.glass, .075, eave - .09, .948);
  footprint(m.alloy, eave * .51, .027, .973);
  footprint(m.white, eave - .058, .062, 1);
  const at = (i: number, j: number, lift = 0): Point => {
    const u = i / n, v = j / n, w = 1 - u - v;
    const ridge = 27 * u * v * w;
    return [w * A[0] + u * B[0] + v * C[0], eave + lift + ridge * (.20 + .11 * ((i + j) % 2)),
      w * A[1] + u * B[1] + v * C[1]];
  };
  for (let i = 0; i < n; i++) for (let j = 0; i + j < n; j++) {
    const v0 = at(i,j), v1 = at(i+1,j), v2 = at(i,j+1);
    const skylight = (i + j * 3) % 5 === 2 && i + j < n - 1;
    p.roof(skylight ? m.glass : m.bone, v0, v1, v2);
    if (i + j < n - 1) p.roof((i + j) % 3 ? m.white : m.alloy, v1, at(i+1,j+1), v2);
    p.line(m.white, [v0, v1, v2, v0], .026);
  }
  for (let edge = 0; edge < 3; edge++) {
    const start = vertices[edge], end = vertices[(edge + 1) % 3];
    function point(t: number, y: number): Point {
      return [THREE.MathUtils.lerp(start[0], end[0], t), y, THREE.MathUtils.lerp(start[1], end[1], t)];
    }
    p.beam(m.white, point(0, eave), point(1, eave), .063);
    for (let i = 0; i < 12; i++) {
      p.beam(m.alloy, point(i / 12, .065), point(i / 12, eave), .018);
      if (i % 3 === 0) {
        p.line(m.white, [point(i / 12, eave), point((i + 1.5) / 12, .065), point((i + 3) / 12, eave)], .038);
      }
    }
  }
  return at;
}

export function buildChips(site: District) {
  const { m } = site;
  const nv = site.actor("NVIDIA · Endeavor + Voyager", -1.02, -.26, 3.54, 2.62, 1.02);
  const west = triangle(nv, [[-1.77,-1.20],[.35,-1.26],[-.75,1.24]], .59);
  const east = triangle(nv, [[.78,-1.12],[1.79,1.23],[-.35,1.23]], .73);
  nv.parts.box(m.glass, .01, .33, -.05, .6, .25, .38);
  nv.parts.box(m.alloy, .01, .47, -.05, .65, .032, .42);
  fault(nv, "NVDA", [
    [east(2,0,.034),east(2,1,.034),east(1,2,.034),east(2,2,.034),east(2,3,.034),
      east(3,3,.034),[.82,.5,1.25],[.63,.33,1.25],[.73,.07,1.25]],
    [east(2,3,.034),east(1,4,.034),east(0,4,.034)],
    [west(1,0,.035),west(1,1,.035),west(2,1,.035),west(1,2,.035),west(1,3,.035),west(0,4,.035)],
  ]);
  site.plate("NVIDIA", -1.12, 1.51, 2.4);

  const avgo = site.actor("Broadcom · San Jose", 1.86, -.23, 1.87, 2.42, 1.43);
  office(avgo, 0, .05, 0, 1.87, .45, 2.42, 3, m.bone, 9);
  office(avgo, .055, .54, -.20, 1.73, .43, 2.02, 3, m.slate, 9);
  office(avgo, .13, 1, -.40, 1.57, .33, 1.62, 2, m.alloy, 9);
  const b = avgo.parts;
  b.box(m.bone, .13, 1.35, -.40, 1.64, .05, 1.69);
  b.box(m.slate, .34, 1.39, -.87, .77, .09, .38);
  for (let i = 0; i < 8; i++) b.box(m.alloy, .04 + i * .085, 1.443, -.87, .03, .02, .37);
  for (const x of [-.79, .79]) b.box(m.white, x, .5, .85, .085, .94, .093);
  fault(avgo, "AVGO", [
    [[.51,1.402,-1.25],[.04,1.402,-.72],[.25,1.402,-.42],[-.21,1.402,.11],[-.08,1.402,.46],
      [-.20,1.21,.46],[-.09,1,.46],[-.31,1,.85],[-.16,.79,.85],[-.34,.53,.85],[-.24,.53,1.25],[-.39,.29,1.25],[-.25,.05,1.25]],
    [[-.21,1.402,.11],[-.48,1.402,-.03],[-.70,1.402,.16]],
    [[-.16,.79,.85],[.15,.72,.85],[.38,.86,.85]],
    [[.25,1.402,-.42],[.64,1.402,-.29],[.94,1.402,-.45],[.94,1.15,-.25]],
  ]);
  site.plate("BROADCOM", 1.77, 1.51, 2.1);
}

export function buildLabs(site: District) {
  const { m } = site;
  for (const side of [-1, 1]) {
    const mission = side < 0, x = side * 1.38;
    const lab = site.actor(mission ? "Anthropic · Mission" : "OpenAI · Pioneer", x, -.36, 2.31, 1.58, mission ? 1.92 : 1.38);
    const p = lab.parts, floors = mission ? 11 : 7, h = floors * .15;
    office(lab, 0, .06, 0, 2.3, h, 1.54, floors, m.bone, 10);
    for (let i = 0; i <= 5; i++) {
      p.box(m.white, (i - 2.5) * .46, .06 + h / 2, .815, .065, h, .12);
    }
    occupiedFloors(lab, floors, (windows, i) => {
      for (let j = 0; j < 10; j++) {
        windows.box(m.light, (j - 4.5) * .23, .135 + i * .15, .777, .179, .068, .013);
      }
    }, frame => frame.anthCashEoyUsdB / frame.anthCashStartUsdB);
    if (mission) {
      p.box(m.bone, -.25, h + .15, -.2, 1.55, .15, .85);
      p.box(m.slate, -.25, h + .23, -.2, 1.44, .035, .75);
      for (let i = 0; i < 9; i++) p.box(m.alloy, -.89 + i * .16, h + .265, -.20, .035, .035, .73);
    } else {
      // Preserved sawtooth industrial roof over the low Pioneer warehouse.
      for (let i = 0; i < 5; i++) {
        const u = -.92 + .46 * i;
        p.add(m.bone, new THREE.BoxGeometry(.48,.037,1.56).rotateZ(.34), u, h + .17);
        p.box(m.slate, u + .216, h + .17, 0, .024, .175, 1.54);
      }
    }
    site.plate(mission ? "ANTHROPIC" : "OPENAI", x, .97, 2.23);
  }
}
