import * as THREE from "three";
import { SECTORS, YEARS } from "../engine/edgarData";
import type { SectorId, ThreeRegimeComparison, YearlyFrame } from "../engine/types";
import { finish, Parts } from "./fabrication";
import { LAYOUT, STATE, TABLE, warningLevel } from "./layout";

// Price one model unit once for the entire comparison. Never refit the data
// on a year or regime change: conservation must physically shorten the towers.
export function billionsPerUnit(c: ThreeRegimeComparison) {
  const peak = Math.max(...[c.baseline, c.cf1, c.cf2].flatMap(result => Object.values(result.sectorLossesUsdB)));
  return Math.max(10, Math.ceil(peak / 6.4 / 5) * 5);
}

const courses = SECTORS.length * YEARS.length;
const separator = .047;
const neutral = new THREE.Color("#65727D");
const strain = new THREE.Color(STATE.amber);
const breach = new THREE.Color(STATE.crimson).multiplyScalar(1.72);
const ledger = new THREE.Color(STATE.mint).multiplyScalar(.75);

class Storey {
  readonly box = new THREE.Box3();
  readonly color = neutral.clone();
  readonly targetColor = neutral.clone();
  loss = 0;
  target = 0;
  height = 0;
  flange = 0;
  visible = false;
  constructor(readonly id: SectorId, readonly year: number) {}
}

function instances(geometry: THREE.BufferGeometry, material: THREE.Material) {
  const mesh = new THREE.InstancedMesh(geometry, material, courses);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return mesh;
}

export class LossBasement {
  readonly group = new THREE.Group();
  readonly depth = new Map<SectorId, number>();
  readonly floors = SECTORS.map(id => YEARS.map(year => new Storey(id, year)));
  private readonly panels = instances(new THREE.BoxGeometry(.963, 1, .961), finish("#191F27", .23, .48));
  private readonly ribs: THREE.InstancedMesh;
  private readonly decks = instances(new THREE.BoxGeometry(1.035, 1, 1.035), finish("#464D55", .32, .65));
  private readonly lines: THREE.InstancedMesh;
  private readonly transform = new THREE.Matrix4();
  private scale = 1;
  private dirty = true;

  constructor() {
    this.group.name = "Loss Basement · 2026–2032";
    const metal = finish("#59616A", .31, .71);
    const glazing = new Parts();
    for (const side of [-1, 1]) {
      for (let i = -5; i <= 5; i++) {
        glazing.box(metal, .094 * i, 0, .481 * side, Math.abs(i) === 5 ? .026 : .009, 1, .018);
        glazing.box(metal, .481 * side, 0, .094 * i, .018, 1, Math.abs(i) === 5 ? .026 : .009);
      }
    }
    this.ribs = instances(glazing.geometry(metal), metal);
    const line = new THREE.MeshBasicMaterial();
    line.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>",
        "#include <opaque_fragment>\nif (outgoingLight.r > 1.0) gl_FragColor.a = 0.0;");
    };
    this.lines = instances(new THREE.BoxGeometry(1.043, 1, 1.043), line);
    this.group.add(this.panels, this.ribs, this.decks, this.lines);
  }

  sync(trace: readonly YearlyFrame[], year: number, unit: number) {
    for (const tower of this.floors) tower.forEach((floor, i) => {
      const f = trace[i], id = floor.id;
      floor.visible = floor.year <= year;
      floor.loss = floor.visible ? f.sectorAnnualLoss[id] : 0;
      floor.target = floor.loss / unit;
      const warning = warningLevel(id, f);
      floor.targetColor.copy(warning === 2 ? breach :
        warning === 1 || f.sectorStress[id] > .56 ? strain :
        f.activeRegime === "cf2_full_dexter" && floor.loss > 0 ? ledger : neutral);
    });
    this.dirty = true;
  }

  profile(comparison: ThreeRegimeComparison, unit: number) {
    const results = [comparison.baseline, comparison.cf1, comparison.cf2];
    return this.floors.map(tower => {
      const id = tower[0].id;
      const peak = Math.max(...results.map(result => result.sectorLossesUsdB[id]));
      const current = tower.reduce((y, floor) => y + floor.target + (floor.visible ? separator : 0), TABLE.thickness);
      return { id, current, limit: TABLE.thickness + tower.length * separator + peak / unit };
    });
  }

  tick(alpha: number, scale: number) {
    if (!this.dirty && this.scale === scale) return false;
    this.scale = scale;
    this.dirty = false;
    let count = 0;
    for (const tower of this.floors) {
      const id = tower[0].id;
      const [x,z] = LAYOUT[id].core;
      let y = -TABLE.thickness;
      for (let i = 0; i < tower.length; i++) {
        const floor = tower[i];
        // A fixed machined separator denotes the year, including $0 years.
        // Only the obsidian glazing between separators encodes dollars.
        const rim = floor.visible ? separator : 0;
        floor.height = THREE.MathUtils.lerp(floor.height, floor.target, alpha);
        floor.flange = THREE.MathUtils.lerp(floor.flange, rim, alpha);
        floor.color.lerp(floor.targetColor, alpha);
        const colorChange = Math.abs(floor.color.r - floor.targetColor.r) +
          Math.abs(floor.color.g - floor.targetColor.g) + Math.abs(floor.color.b - floor.targetColor.b);
        if (Math.abs(floor.height - floor.target) + Math.abs(floor.flange - rim) + colorChange < .0001) {
          floor.height = floor.target;
          floor.flange = rim;
          floor.color.copy(floor.targetColor);
        } else this.dirty = true;
        if (!floor.flange) {
          floor.box.makeEmpty();
          continue;
        }
        const w = 1.48 - i * .078, d = 1.11 - i * .057;
        // Scale the drawing and its pick boxes together, never the loss data.
        const h = floor.height * scale, flange = floor.flange * scale;
        const low = y - h - flange;
        floor.box.min.set(x - w / 2, low, z - d / 2);
        floor.box.max.set(x + w / 2, y, z + d / 2);
        this.transform.makeScale(w, Math.max(.0001, h), d).setPosition(x, y - h / 2, z);
        this.panels.setMatrixAt(count, this.transform);
        this.ribs.setMatrixAt(count, this.transform);
        this.transform.makeScale(w, flange, d).setPosition(x, low + flange / 2, z);
        this.decks.setMatrixAt(count, this.transform);
        this.transform.makeScale(w, flange * .55, d).setPosition(x, low + flange * .39, z);
        this.lines.setMatrixAt(count, this.transform);
        this.lines.setColorAt(count, floor.color);
        y = low;
        count++;
      }
      this.depth.set(id, -y);
    }
    for (const mesh of [this.panels, this.ribs, this.decks, this.lines]) {
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (this.lines.instanceColor) this.lines.instanceColor.needsUpdate = true;
    return true;
  }
}
