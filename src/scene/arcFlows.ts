import * as THREE from "three";
import type { ArcFlowTelemetry, SectorId } from "../engine/types";
import { LAYOUT, stressColor } from "./nodeGeometries";
import { arcFragment, arcVertex } from "./shaders";

const cyan = new THREE.Color("#38BDF8");
const green = new THREE.Color("#10B981");
const gold = new THREE.Color("#EAB308");
const violet = new THREE.Color("#A855F7");
const rose = new THREE.Color("#F43F5E");
const { lerp } = THREE.MathUtils;

// Control-point offsets keep the two directions of the Oracle / Broadcom contract
// apart and route the guarantee bundle outside the wafer and the vault.
const bends: Record<string, [number, number, number]> = {
  labs_to_hs: [-.42, 1.64, -.33],
  labs_to_neo: [.42, 1.64, -.33],
  hs_to_chip: [.08, 1.76, -.1],
  chip_to_orcl: [-.16, .25, 1.12],
  neo_to_chip: [-.12, 1.52, .16],
  hs_to_ins: [-.73, 1.22, .92],
  neo_to_ins: [.73, 1.22, .92],
  chip_to_ins: [1.47, 1.14, .1],
  neo_to_bank: [1.48, 1.58, .54],
  hs_to_rate: [-1.48, 1.58, .54],
};

function route(flow: ArcFlowTelemetry) {
  const a = new THREE.Vector3(...LAYOUT[flow.from].at);
  const b = new THREE.Vector3(...LAYOUT[flow.to].at);
  const control = a.clone().lerp(b, .5).add(new THREE.Vector3(...(bends[flow.id] ?? [0, 1.8, 0])));
  return new THREE.QuadraticBezierCurve3(a, control, b);
}

class Contract {
  readonly group = new THREE.Group();
  readonly samples: THREE.Vector3[];
  readonly tube: THREE.TubeGeometry;
  readonly primary: THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>;
  readonly twin?: THREE.Mesh<THREE.TubeGeometry, THREE.ShaderMaterial>;
  private stress: number;
  private readonly uniforms = {
    uTime: { value: 0 }, uStorm: { value: 0 }, uRail: { value: 0 }, uFocus: { value: 0 },
    uTint: { value: new THREE.Color() }, uGreen: { value: green }, uGold: { value: gold },
    uPhase: { value: 0 }, uRadius: { value: 0 }, uPackets: { value: 0 }, uActivity: { value: 0 },
  };

  constructor(public flow: ArcFlowTelemetry) {
    this.group.name = flow.id;
    const curve = route(flow);
    this.samples = curve.getSpacedPoints(36);
    this.tube = new THREE.TubeGeometry(curve, 104, .1, 10, false);
    this.stress = flow.stress;
    this.uniforms.uPackets.value = curve.getLength() / 2.26;
    this.uniforms.uPhase.value = curve.getLength() % 1;
    this.primary = this.filament(1);
    if (flow.isGuaranteeArc) this.twin = this.filament(-1);
    this.tick(0, 0, 1, 0, 0, 0);
  }

  private filament(lane: number) {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...this.uniforms, uLane: { value: lane }, uStormTint: { value: lane > 0 ? rose : violet },
      },
      vertexShader: arcVertex, fragmentShader: arcFragment, transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const strand = new THREE.Mesh(this.tube, material);
    this.group.add(strand);
    return strand;
  }

  tick(time: number, dt: number, alpha: number, storm: number, rail: number, focus: number) {
    const u = this.uniforms;
    const { amountUsdB, stress, isGuaranteeArc } = this.flow;
    this.stress = lerp(this.stress, stress, alpha);
    u.uTime.value = time;
    u.uStorm.value = isGuaranteeArc ? storm : 0;
    u.uRail.value = isGuaranteeArc ? rail : 0;
    u.uFocus.value = lerp(u.uFocus.value, focus, alpha);
    if (this.twin) this.twin.visible = storm > .005;
    // Keep a dormant facility traceable, without depicting a payment at zero draw.
    u.uActivity.value = lerp(u.uActivity.value, Number(amountUsdB > 0), alpha);
    const radius = .017 + .0076 * Math.log1p(Math.max(0, amountUsdB));
    u.uRadius.value = lerp(u.uRadius.value, radius, alpha);
    stressColor(u.uTint.value, cyan, this.stress);
    const speed = (.62 + .52 * this.stress) * (1 + storm * .24 + u.uStorm.value * .84 - rail * .17);
    // Integrate velocity: a new stress value must not teleport packets mid-flight.
    u.uPhase.value = (u.uPhase.value + dt * speed) % 1;
  }

  dispose() {
    this.group.removeFromParent();
    this.tube.dispose();
    this.primary.material.dispose();
    this.twin?.material.dispose();
  }
}

export class ArcFlows {
  readonly group = new THREE.Group();
  private readonly contracts = new Map<string, Contract>();
  private readonly localRay = new THREE.Ray();
  private readonly candidates: THREE.Mesh[] = [];
  private readonly hits: THREE.Intersection[] = [];

  sync(flows: ArcFlowTelemetry[]) {
    const ids = new Set(flows.map(flow => flow.id));
    for (const [id, contract] of this.contracts) {
      if (!ids.has(id)) {
        contract.dispose();
        this.contracts.delete(id);
      }
    }
    for (const flow of flows) {
      const old = this.contracts.get(flow.id);
      if (old && old.flow.from === flow.from && old.flow.to === flow.to &&
        old.flow.isGuaranteeArc === flow.isGuaranteeArc) {
        old.flow = flow;
      } else {
        old?.dispose();
        const contract = new Contract(flow);
        this.contracts.set(flow.id, contract);
        this.group.add(contract.group);
      }
    }
  }

  tick(time: number, dt: number, alpha: number, storm: number, rail: number,
    focus: SectorId | null, highlighted: string | null) {
    for (const contract of this.contracts.values()) {
      const { id, from, to } = contract.flow;
      const emphasis = id === highlighted ? 1.25 : from === focus || to === focus ? 1 : 0;
      contract.tick(time, dt, alpha, storm, rail, emphasis);
    }
  }

  pick(raycaster: THREE.Raycaster, tolerance: number): ArcFlowTelemetry | null {
    const ray = this.localRay.copy(raycaster.ray);
    ray.origin.x /= this.group.scale.x;
    ray.direction.x /= this.group.scale.x;
    ray.direction.normalize();
    this.candidates.length = this.hits.length = 0;
    let best = tolerance * tolerance;
    let nearest: ArcFlowTelemetry | null = null;
    // Cull distant tubes before testing triangles. Retain a small screen-space
    // margin for touch, thin facilities and the shader-displaced twin strands.
    for (const { flow, samples, primary } of this.contracts.values()) {
      let distance = Infinity;
      for (let i = 1; i < samples.length; i++) {
        distance = Math.min(distance, ray.distanceSqToSegment(samples[i-1], samples[i]));
      }
      if (distance <= tolerance * tolerance) this.candidates.push(primary);
      if (distance < best) {
        best = distance;
        nearest = flow;
      }
    }
    const [hit] = raycaster.intersectObjects(this.candidates, false, this.hits);
    // Primary and twin share a single CPU-side TubeGeometry.
    return hit?.object.parent ? this.contracts.get(hit.object.parent.name)!.flow : nearest;
  }

  dispose() {
    this.candidates.length = this.hits.length = 0;
    for (const contract of this.contracts.values()) contract.dispose();
    this.contracts.clear();
  }
}
