import * as THREE from "three";
import type { ArcFlowTelemetry, SectorId } from "../engine/types";
import { LAYOUT, STATE } from "./layout";
import { pathFragment, pathVertex } from "./shaders";
import type { Point } from "./fabrication";

const { lerp, smoothstep } = THREE.MathUtils;
const alloy = new THREE.Color("#A9B2BA");
const amber = new THREE.Color(STATE.amber);
const crimson = new THREE.Color(STATE.crimson);
const conserved = new THREE.Color(STATE.mint);
const gold = new THREE.Color(STATE.gold);
const violet = new THREE.Color("#A678CC");
const datum = .015;

// The termination points are on the actual buildings, not district centroids.
const guarantees: Record<string, [Point, Point, Point, Point]> = {
  chip_to_orcl: [[1.53,1.14,-1.72], [-.32,3.76,-2.64], [-4.86,3.97,-3.68], [-6.63,1.79,-3.99]],
  chip_to_ins:  [[2.63,.96,.15], [3.68,2.49,.59], [3.42,2.76,2.61], [1.96,.84,3.13]],
  hs_to_ins:    [[-4.16,.37,-.32], [-4.14,3.69,.53], [-2.67,3.38,2.02], [-1.95,1.17,3.02]],
  neo_to_ins:   [[7.93,1.34,-.53], [6.02,3.76,.21], [3.74,3.74,1.82], [1.01,1.43,3.72]],
  neo_to_bank:  [[8.48,.48,-2.53], [9.30,3.03,-1.63], [9.14,2.94,1.38], [7.97,1.19,2.37]],
};

const channels: Record<string, [number, number][]> = {
  labs_to_hs: [[-2.1,-3.83], [-2.61,-3.48], [-2.81,-2.56], [-3.12,-2.47], [-6.29,-2.44], [-6.89,-3.65]],
  labs_to_neo: [[2.1,-3.83],[2.61,-3.48],[2.81,-2.56],[3.12,-2.47],[3.55,-2.47],[3.84,-2.69]],
  hs_to_chip: [[-5.42,-.79],[-5.41,.05],[-4.98,.41],[-3.58,.41],[-3.11,.15],[-2.73,-.74],[-2.24,-1.13]],
  neo_to_chip: [[4.65,-.09],[4.62,.36],[4.16,.66],[3.44,.66],[3.1,.36],[2.56,.36]],
  hs_to_rate: [[-8.27,-.35],[-8.92,.04],[-8.99,.56],[-8.99,1.93],[-8.86,2.40],[-8.23,3.32]],
};

function route(f: ArcFlowTelemetry): THREE.Curve<THREE.Vector3> {
  const a = LAYOUT[f.from], b = LAYOUT[f.to];
  if (f.isGuaranteeArc) {
    const [p,q,r,s] = guarantees[f.id] ?? [[a.x,0,a.z],[a.x,4,a.z],[b.x,4,b.z],[b.x,0,b.z]];
    return new THREE.CubicBezierCurve3(...[p,q,r,s].map(v => new THREE.Vector3(...v)));
  }
  const trace = channels[f.id] ?? [[a.x,a.z],[b.x,b.z]];
  return new THREE.CatmullRomCurve3(trace.map(([x,z]) => new THREE.Vector3(x, datum, z)));
}

function skin(curve: THREE.Curve<THREE.Vector3>, arch: boolean) {
  const n = 80;
  if (arch) {
    const geometry = new THREE.TubeGeometry(curve, n, .1, 8, false);
    const sides: number[] = [];
    for (const v of geometry.tangents) {
      const side = new THREE.Vector3(v.z, 0, -v.x).normalize();
      for (let j = 0; j <= 8; j++) sides.push(side.x, 0, side.z);
    }
    geometry.setAttribute("side", new THREE.Float32BufferAttribute(sides, 3));
    return geometry;
  }
  // Two coplanar vertices at each sample. The vertex shader varies the
  // channel width with dollars without moving either lip off the datum.
  const position: number[] = [], normal: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), tangent = curve.getTangentAt(i / n);
    for (const j of [0,1]) {
      position.push(p.x, datum, p.z);
      normal.push(tangent.z, 0, -tangent.x);
      uv.push(i / n, j);
    }
    const k = 2 * i;
    if (i < n) indices.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  return geometry;
}

class Contract {
  readonly group = new THREE.Group();
  readonly samples: THREE.Vector3[];
  private readonly state = {
    radius: { value: 0 }, phase: { value: 0 }, repeatCount: { value: 0 }, activity: { value: 0 },
    split: { value: 0 }, seal: { value: 0 }, emphasis: { value: 0 },
    conserved: { value: conserved }, yieldColor: { value: gold }, tint: { value: alloy.clone() },
  };
  private stress = 0;

  constructor(public flow: ArcFlowTelemetry) {
    this.group.name = flow.id;
    const curve = route(flow);
    const geometry = skin(curve, flow.isGuaranteeArc);
    this.samples = curve.getSpacedPoints(40);
    this.state.repeatCount.value = Math.max(1, curve.getLength() / 2.48);
    this.state.phase.value = curve.getLength() % 1;
    for (const lane of flow.isGuaranteeArc ? [0,-1,1] : [0]) {
      const material = new THREE.ShaderMaterial({
        defines: flow.isGuaranteeArc ? { GUARANTEE: 1 } : {},
        uniforms: { ...this.state, lane: { value: lane }, tangled: { value: lane < 0 ? violet : crimson } },
        side: flow.isGuaranteeArc ? THREE.FrontSide : THREE.DoubleSide,
        vertexShader: pathVertex, fragmentShader: pathFragment,
      });
      this.group.add(new THREE.Mesh(geometry, material));
    }
  }

  tick(dt: number, alpha: number, split: number, seal: number, emphasis: number) {
    const { amountUsdB, stress, isGuaranteeArc } = this.flow;
    const u = this.state;
    this.stress = lerp(this.stress, stress, alpha);
    u.emphasis.value = lerp(u.emphasis.value, emphasis, alpha);
    u.activity.value = lerp(u.activity.value, Number(amountUsdB > 0), alpha);
    const amount = Math.log1p(Math.max(amountUsdB, 0));
    u.radius.value = lerp(u.radius.value, isGuaranteeArc ? .013 + .0043 * amount : .039 + .008 * amount, alpha);
    u.tint.value.copy(alloy).lerp(amber, smoothstep(this.stress, .31, .61))
      .lerp(crimson, smoothstep(this.stress, .67, .93));
    u.phase.value = (u.phase.value + dt * (.52 + .42 * this.stress)) % 1;
    if (isGuaranteeArc) {
      u.split.value = split * u.activity.value;
      u.seal.value = seal * u.activity.value;
      this.group.children[1].visible = this.group.children[2].visible = u.split.value > .014;
    }
  }
}

export class ArcFlows {
  readonly group = new THREE.Group();
  private readonly contracts = new Map<string, Contract>();
  private readonly point = new THREE.Vector3();

  sync(flows: ArcFlowTelemetry[]) {
    for (const f of flows) {
      const current = this.contracts.get(f.id);
      if (current) current.flow = f;
      else {
        const contract = new Contract(f);
        this.contracts.set(f.id, contract);
        this.group.add(contract.group);
      }
    }
  }

  tick(dt: number, alpha: number, split: number, seal: number, focus: SectorId | null, highlighted: string | null) {
    for (const c of this.contracts.values()) {
      const { from, to, id } = c.flow;
      c.tick(dt, alpha, split, seal, id === highlighted ? 1 : from === focus || to === focus ? .66 : 0);
    }
  }

  pick(ray: THREE.Ray, margin: number, limit: number) {
    let best = Infinity, picked: ArcFlowTelemetry | null = null;
    for (const { samples, flow, group } of this.contracts.values()) {
      const tolerance = margin + (flow.isGuaranteeArc && group.children[1].visible ? .13 : 0);
      for (let j = 1; j < samples.length; j++) {
        const d = ray.distanceSqToSegment(samples[j-1], samples[j], this.point);
        if (d < best && d <= tolerance ** 2 && this.point.distanceTo(ray.origin) <= limit + .035) {
          picked = flow;
          best = d;
        }
      }
    }
    return picked;
  }
}
