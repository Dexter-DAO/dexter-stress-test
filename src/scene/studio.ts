import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SECTORS } from "../engine/edgarData";
import type { SectorId } from "../engine/types";
import { finish, Parts, type BuildingActor, type Finishes } from "./fabrication";
import { LAYOUT, TABLE } from "./layout";

export const BACKDROP = "#090B0E";

// The boxes exist only in the reflection probe, not in the camera's background.
export function softboxes(renderer: THREE.WebGLRenderer) {
  const set = new THREE.Scene();
  set.background = new THREE.Color("#697078");
  const panel = (x: number, y: number, z: number, w: number, h: number, gain: number) => {
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .98, .95).multiplyScalar(gain) }));
    lamp.position.set(x, y, z);
    lamp.lookAt(0, 0, 0);
    set.add(lamp);
  };
  panel(-4, 5, 1, 6, 4, 3.3);
  panel( 3, 4,-4, 7, 2, 4.6);
  panel( 5, 0, 2, 1, 8, 3.1);
  panel(-5, 0,-3, 1, 6, 2.4);
  panel( 0,-3, 5, 8, 1.5, 1.8);
  const generator = new THREE.PMREMGenerator(renderer);
  const probe = generator.fromScene(set, .035);
  generator.dispose();
  set.children.forEach(object => {
    if (object instanceof THREE.Mesh) {
      object.geometry.dispose();
      object.material.dispose();
    }
  });
  return probe;
}

export function lightStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.setClearColor(BACKDROP, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const mapSize = Math.min(renderer.capabilities.maxTextureSize, window.innerWidth > 1600 ? 4096 : 2048);
  const key = new THREE.DirectionalLight("#FFBD87", 2.72); // 3200 K, 35° above the table
  key.position.set(-12, Math.tan(THREE.MathUtils.degToRad(35)) * 15, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(mapSize, mapSize);
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 10, bottom: -9, near: 1, far: 36 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.bias = -.00016;
  key.shadow.normalBias = .012;
  const fill = new THREE.HemisphereLight("#C0DAFF", "#77869B", 1.17);
  const bounce = new THREE.DirectionalLight("#BED7FF", 1.48);
  bounce.position.set(4, 5, -7);
  scene.add(key, fill, bounce);
  scene.environmentIntensity = .79;
  return key.shadow;
}

function incise(parent: THREE.Object3D, coords: number[], color: string, opacity: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(coords, 3));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const lines = new THREE.LineSegments(geometry, material);
  parent.add(lines);
  return lines;
}

function border(id: SectorId, inset: number) {
  const { x, z, w, d } = LAYOUT[id];
  const l = x - w / 2 + inset, r = x + w / 2 - inset;
  const t = z - d / 2 + inset, b = z + d / 2 - inset, y = .005;
  return [l,y,t, r,y,t, r,y,t, r,y,b, r,y,b, l,y,b, l,y,b, l,y,t];
}

export function draftingTable(scene: THREE.Scene, m: Finishes) {
  const slab = new THREE.Group();
  slab.name = "Graphite · 0.00 datum";
  scene.add(slab);
  const w = TABLE.width / 2, d = TABLE.depth / 2, c = .055;
  const profile = new THREE.Shape();
  profile.moveTo(c - w, c - d);
  profile.lineTo(w - c, c - d);
  profile.lineTo(w - c, d - c);
  profile.lineTo(c - w, d - c);
  profile.closePath();
  const blank = new THREE.ExtrudeGeometry(profile, {
    depth: TABLE.thickness - 2 * c, bevelEnabled: true, bevelSegments: 1, bevelSize: c, bevelThickness: c,
  });
  blank.rotateX(-Math.PI / 2).translate(0, c - TABLE.thickness, 0);
  const surface = new THREE.Mesh(blank, [finish("#111315", .87, .08), finish("#34383B", .48, .5)]);
  surface.receiveShadow = true;
  surface.castShadow = true;
  slab.add(surface);

  const grid: number[] = [], ruler: number[] = [];
  for (let i = -18; i <= 18; i++) grid.push(i / 2,.002,-5.52, i / 2,.002,5.52);
  for (let i = -11; i <= 11; i++) grid.push(-9.18,.002,i / 2, 9.18,.002,i / 2);
  for (const side of [-1, 1]) {
    for (let i = -90; i <= 90; i++) {
      const length = i % 10 === 0 ? .148 : i % 5 === 0 ? .093 : .048;
      ruler.push(i / 10,.004,side * 5.68, i / 10,.004,side * (5.68 - length));
      if (Math.abs(i) <= 54) ruler.push(side * 9.38,.004,i / 10, side * (9.38 - length),.004,i / 10);
    }
  }
  incise(slab, grid, "#737A7F", .06);
  incise(slab, ruler, "#A7ADB0", .32);
  incise(slab, SECTORS.flatMap(id => border(id, 0)), "#000000", .84);
  incise(slab, SECTORS.flatMap(id => border(id, .016)), "#888E92", .21);

  const hardware = new Parts();
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    hardware.cylinder(m.alloy, x * 9.28, .002, z * 5.59, .067, .008);
    hardware.cylinder(m.steel, x * 9.28, .007, z * 5.59, .034, .006, 6);
  }
  for (const side of [-1, 1]) {
    hardware.box(m.slate, 0, -.145, side * d, 2 * w - .18, .014, .008);
    hardware.box(m.slate, side * w, -.145, 0, .008, .014, 2 * d - .18);
  }
  hardware.mount(slab, false);
  // Only the picked plot receives an extra stroke.
  const highlight = incise(slab, SECTORS.flatMap(id => border(id, .045)), "#D8D4CB", .68);
  highlight.geometry.setDrawRange(0, 0);
  return (id: SectorId | null) => {
    highlight.geometry.setDrawRange(id ? SECTORS.indexOf(id) * 8 : 0, id ? 8 : 0);
  };
}

// An ambient occlusion footprint remains visible even on the fill side of a
// low, raking key. Use one blurred stamp, one UV batch, no extra shadow pass.
export function contactShadows(scene: THREE.Scene, actors: BuildingActor[]) {
  const stamp = document.createElement("canvas");
  stamp.width = stamp.height = 128;
  const ctx = stamp.getContext("2d")!;
  ctx.shadowColor = "#000";
  ctx.shadowBlur = 15;
  ctx.fillRect(20, 20, 88, 88);
  const map = new THREE.CanvasTexture(stamp);
  const patches = actors.map(({ hit }) => {
    const { x, z } = hit.getCenter(new THREE.Vector3());
    const size = hit.getSize(new THREE.Vector3());
    return new THREE.PlaneGeometry(size.x * 1.38, size.z * 1.38).rotateX(-Math.PI / 2).translate(x, .007, z);
  });
  const shadows = new THREE.Mesh(mergeGeometries(patches),
    new THREE.MeshBasicMaterial({ map, transparent: true, opacity: .87, depthWrite: false }));
  shadows.name = "Contact shadows";
  shadows.renderOrder = 1;
  scene.add(shadows);
}
