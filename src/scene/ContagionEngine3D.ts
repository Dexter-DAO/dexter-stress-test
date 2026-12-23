import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { ArcFlowTelemetry, RegimeId, SectorId } from "../engine/types";
import type { ContagionCanvas3DProps } from "./ContagionCanvas3D";
import { ArcFlows } from "./arcFlows";
import { LAYOUT, SectorNode } from "./nodeGeometries";
import { dustFragment, dustVertex, floorFragment, planeVertex, skyFragment, skyVertex } from "./shaders";

const { clamp, lerp } = THREE.MathUtils;
const home = new THREE.Vector3(0, 1.72, -.12);
const wavePalette: Record<RegimeId, [string, string]> = {
  baseline: ["#70D9FF", "#8CA8CC"],
  cf1_micro_only: ["#FF355E", "#AE5BFF"],
  cf2_full_dexter: ["#12D59B", "#FFC446"],
};
const dollars = (n: number) => `$${n.toFixed(1)}B`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

function arcStatus(arc: ArcFlowTelemetry, regime: RegimeId) {
  if (arc.isGuaranteeArc && regime === "cf2_full_dexter") return "Conserved";
  if (arc.isGuaranteeArc && regime === "cf1_micro_only") return "Dilution Stress";
  return arc.stress >= .65 ? "Stressed" : "Active";
}

function atmosphere(scene: THREE.Scene) {
  const uniforms = {
    uTime: { value: 0 }, uDpr: { value: 1 }, uStorm: { value: 0 }, uRail: { value: 0 },
    uCenter: { value: new THREE.Vector2(.5, .5) },
    uFlip: { value: 1 }, uCrest: { value: new THREE.Color() }, uWake: { value: new THREE.Color() },
  };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: skyVertex, fragmentShader: skyFragment, uniforms, depthWrite: false, depthTest: false,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  const additive = { uniforms, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShaderMaterial({
    ...additive, vertexShader: planeVertex, fragmentShader: floorFragment,
  }));
  floor.rotation.x = -Math.PI / 2;
  const positions = new Float32Array(2200 * 3);
  // Stable seeds keep the historical field identical across comparisons and remounts.
  let seed = 1427;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < positions.length; i += 3) {
    positions[i] = (random() - .5) * 32;
    positions[i + 1] = random() * 9;
    positions[i + 2] = (random() - .5) * 26;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(geometry, new THREE.ShaderMaterial({
    ...additive, vertexShader: dustVertex, fragmentShader: dustFragment,
  }));
  scene.add(sky, floor, dust);
  return uniforms;
}

interface Tag {
  id: SectorId;
  node: SectorNode;
  element: HTMLButtonElement;
  x: number;
  y: number;
  depth: number;
  width: number;
  height: number;
  labelX: number;
  labelY: number;
  visible: boolean;
  priority: number;
}

export class ContagionEngine3D {
  private readonly scene = new THREE.Scene();
  private readonly atmosphere = atmosphere(this.scene);
  private readonly camera = new THREE.PerspectiveCamera(29, 1, .1, 230);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), .65, .55, .42);
  private readonly controls: OrbitControls;
  private readonly flows = new ArcFlows();
  private readonly tags: Tag[];
  private readonly tooltip: HTMLDivElement;
  private readonly shell: HTMLElement | null;
  private readonly resizeObserver = new ResizeObserver(() => this.measure());
  private readonly layoutObserver = new MutationObserver(() => this.observeLayout());
  private readonly listeners = new AbortController();
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly sphere = new THREE.Sphere();
  private readonly scratch = new THREE.Vector3();
  private readonly orbit = new THREE.Spherical();
  private readonly anchor = new THREE.Vector2();
  private readonly goal = new THREE.Vector2();
  private readonly bounds = { left: 0, right: 0, top: 0, bottom: 0 };
  private width = 0;
  private height = 0;
  private focal = 1;
  private pitch = .45;
  private distance = 24;
  private manual = false;
  private suspended = false;
  private raf = 0;
  private last = 0;
  private time = 0;
  private motion = 0;
  private flipStart = -Infinity;
  private picked: SectorId | null = null;
  private arcHover: string | null = null;
  private clickedUntil = 0;
  private down: { x: number; y: number; id: number } | null = null;
  private tooltipKey = "";
  private tipWidth = 0;
  private tipHeight = 0;

  constructor(
    private readonly host: HTMLDivElement,
    private readonly canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    private props: ContagionCanvas3DProps,
  ) {
    this.shell = host.closest<HTMLElement>(".observatory");
    this.tooltip = host.querySelector<HTMLDivElement>("[data-flow-tooltip]")!;
    this.tags = SECTORS.map(id => {
      const node = new SectorNode(id);
      const element = host.querySelector<HTMLButtonElement>(`[data-sector="${id}"]`)!;
      this.scene.add(node.group);
      return { id, node, element, x: 0, y: 0, depth: 0, width: 0, height: 0,
        labelX: 0, labelY: 0, visible: false, priority: 0 };
    });
    this.scene.add(this.flows.group);
    this.renderer = new THREE.WebGLRenderer({ canvas, context, preserveDrawingBuffer: true });
    this.renderer.setClearColor("#05070B");
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(1, 1, false);
    this.composer = new EffectComposer(this.renderer);
    // The offscreen pass needs its own multisampling, independent of the canvas.
    const samples = window.devicePixelRatio < 1.5 ? Math.min(4, this.renderer.capabilities.maxSamples) : 0;
    this.composer.renderTarget1.samples = this.composer.renderTarget2.samples = samples;
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Keep bloom local to the conduits; wide mips otherwise tint the entire
    // stage when several capital cliffs fire in the same year.
    const falloff = [.78, .58, .32, .12, .028];
    this.bloom.bloomTintColors.forEach((tint, i) => tint.setScalar(falloff[i]));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.camera.position.set(0, 11, 21);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(home);
    this.controls.cursor.copy(home);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = .09;
    this.controls.rotateSpeed = .47;
    this.controls.panSpeed = .64;
    this.controls.zoomSpeed = .76;
    this.controls.minPolarAngle = .27;
    this.controls.maxPolarAngle = 1.42;
    this.controls.maxTargetRadius = 9;
    this.controls.addEventListener("start", this.beginOrbit);
    const { signal } = this.listeners;
    canvas.addEventListener("pointerdown", this.pointerDown, { signal });
    canvas.addEventListener("pointermove", this.pointerMove, { signal });
    canvas.addEventListener("pointerleave", this.pointerLeave, { signal });
    canvas.addEventListener("pointerup", this.pointerUp, { signal });
    canvas.addEventListener("pointercancel", this.cancelPointer, { signal });
    canvas.addEventListener("webglcontextlost", this.contextLost, { signal });
    canvas.addEventListener("webglcontextrestored", this.contextRestored, { signal });
    window.addEventListener("resize", this.measure, { signal });
    window.addEventListener("keydown", this.escape, { signal });
    document.addEventListener("visibilitychange", this.visibility, { signal });
    if (this.shell) this.layoutObserver.observe(this.shell, {
      attributes: true, attributeFilter: ["data-collapsed", "data-drawer"], childList: true,
    });
    this.observeLayout();
    this.applyFrame();
    this.atmosphere.uStorm.value = Number(props.frame.activeRegime === "cf1_micro_only");
    this.atmosphere.uRail.value = Number(props.frame.activeRegime === "cf2_full_dexter");
    this.updateCamera(1);
    this.visibility();
  }

  update(next: ContagionCanvas3DProps) {
    const prev = this.props;
    this.props = next;
    // The pulse acknowledges a switch. Contract state still follows the model
    // year, including the locked baseline in 2026.
    if (prev.activeRegime !== next.activeRegime) {
      const [crest, wake] = wavePalette[next.activeRegime];
      this.atmosphere.uCrest.value.set(crest);
      this.atmosphere.uWake.value.set(wake);
      this.flipStart = performance.now();
    }
    if (prev.frame !== next.frame || prev.comparison !== next.comparison) this.applyFrame();
    if (prev.selectedSector !== next.selectedSector) {
      this.arcHover = null;
      this.manual = false;
      this.measure();
    }
  }

  private applyFrame() {
    const { comparison, frame } = this.props;
    const trace = [...comparison.baseline.yearlyTrace, ...comparison.cf1.yearlyTrace, ...comparison.cf2.yearlyTrace];
    // Use a common scale per sector so changing regime cannot rescale the dial.
    for (const { node, id } of this.tags) {
      const peak = Math.max(0, ...trace.map(row => row.sectorCashEoy[id]));
      node.setFrame(frame, peak, comparison.baseline.gridCapGw);
    }
    this.flows.sync(frame.arcFlows);
    this.tooltipKey = "";
    this.measureTags();
  }

  private observeLayout() {
    this.resizeObserver.disconnect();
    this.resizeObserver.observe(this.host);
    this.tags.forEach(tag => this.resizeObserver.observe(tag.element));
    this.shell?.querySelectorAll(".command-bar,.telemetry,.timeline,.control-dock,.xray")
      .forEach(panel => this.resizeObserver.observe(panel));
    this.measure();
  }

  private measureTags() {
    for (const tag of this.tags) {
      tag.width = tag.element.offsetWidth;
      tag.height = tag.element.offsetHeight;
    }
  }

  // Work in the canvas's own CSS pixels, including when the parent already crops
  // the viewport. Measure overlays only on layout changes, never in the render loop.
  private measure = () => {
    const box = this.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width)), h = Math.max(1, Math.round(box.height));
    const dpr = Math.min(window.devicePixelRatio, 2);
    if (dpr !== this.renderer.getPixelRatio()) {
      this.renderer.setPixelRatio(dpr);
      this.composer.setPixelRatio(dpr);
    }
    this.atmosphere.uDpr.value = dpr;
    if (w !== this.width || h !== this.height) {
      this.width = w;
      this.height = h;
      this.renderer.setSize(w, h, false);
      this.composer.setSize(w, h);
    }
    const panel = (selector: string) => this.shell?.querySelector<HTMLElement>(selector)?.getBoundingClientRect();
    const rail = panel(".control-dock"), header = panel(".command-bar"), ribbon = panel(".telemetry");
    const timeline = panel(".timeline"), drawer = panel(".xray");
    const full = !this.shell && w >= window.innerWidth - 2 && h >= window.innerHeight - 2;
    const left = rail && w > 1000 ? Math.max(0, rail.right - box.left) : full && w > 1000 ? 310 : 0;
    const top = Math.max(0, (header?.bottom ?? 0) - box.top, (ribbon?.bottom ?? 0) - box.top, full ? 110 : 0);
    const base = timeline ? Math.min(h, timeline.top - box.top) : full ? h - 80 : h;
    const bottomSheet = drawer && w <= 515 && h > 540;
    const right = drawer && !bottomSheet ? w - drawer.width - Math.max(0, box.right - drawer.right)
      : !this.shell && this.props.selectedSector && w > 800 ? w - Math.min(410, w * .35) : w;
    const bottom = bottomSheet ? Math.min(base, drawer.top - box.top) : base;
    const safeW = Math.max(130, right - left), safeH = Math.max(130, bottom - top);
    Object.assign(this.bounds, { left, top, right: left + safeW, bottom: top + safeH });
    this.goal.set(left + safeW / 2, top + safeH / 2);
    this.focal = h / (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)));
    this.host.dataset.compact = String(safeW < 650 || safeH < 400);
    this.measureTags();
    this.tooltipKey = "";

    // Spread outer stations in a panoramic aperture without stretching the architecture.
    const aspect = (w - left) / Math.max(1, base - top);
    const spread = clamp(aspect * .72, .80, 1.54);
    this.flows.group.scale.x = spread;
    this.pitch = clamp(.615 - .11 * aspect, .345, .555);
    const sin = Math.sin(this.pitch), cos = Math.cos(this.pitch);
    let distance = 6;
    for (const tag of this.tags) {
      const { at, radius } = LAYOUT[tag.id];
      const p = tag.node.center;
      p.x = at[0] * spread;
      tag.node.group.position.x = p.x;
      const depth = (p.y - home.y) * sin + (p.z - home.z) * cos;
      const rise = (p.y - home.y) * cos - (p.z - home.z) * sin;
      const padX = Math.max(55, (w - left) / 2 - 13);
      const padY = Math.max(40, (base - top) / 2 - tag.height - 15);
      distance = Math.max(distance, depth + this.focal * (Math.abs(p.x) + radius * 1.16) / padX,
        depth + this.focal * (Math.abs(rise) + radius * 1.09) / padY);
    }
    this.distance = distance;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = Math.max(50, distance * 1.85);
  };

  private updateCamera(alpha: number) {
    const selected = this.props.selectedSector;
    this.anchor.lerp(this.goal, alpha);
    const { left, right, top, bottom } = this.bounds;
    if (!this.manual) {
      const target = this.tags.find(tag => tag.id === selected)?.node.center ?? home;
      const distance = selected ? Math.max(6.5, 5.1 * this.focal / Math.min(right-left, bottom-top)) : this.distance;
      const angle = (selected ? .18 : 0) + .011 * Math.sin(this.motion * .24);
      const orbit = this.orbit.setFromVector3(this.scratch.subVectors(this.camera.position, this.controls.target));
      const delta = angle - orbit.theta;
      orbit.theta += Math.atan2(Math.sin(delta), Math.cos(delta)) * alpha;
      orbit.phi = lerp(orbit.phi, Math.PI / 2 - (selected ? .43 : this.pitch), alpha);
      orbit.radius = lerp(orbit.radius, distance * (1 + .0026 * Math.sin(this.motion * .49)), alpha);
      this.controls.target.lerp(target, alpha);
      this.camera.position.setFromSpherical(orbit).add(this.controls.target);
    }
    this.camera.setViewOffset(this.width, this.height, this.width / 2 - this.anchor.x,
      this.height / 2 - this.anchor.y, this.width, this.height);
    this.atmosphere.uCenter.value.set(this.anchor.x / this.width, 1 - this.anchor.y / this.height);
    this.controls.update();
    this.camera.updateMatrixWorld();
  }

  private projectTags() {
    const { left, right, top, bottom } = this.bounds;
    const { selectedSector, hoveredSector } = this.props;
    for (const tag of this.tags) {
      const v = this.scratch.copy(tag.node.center).applyMatrix4(this.camera.matrixWorldInverse);
      tag.depth = -v.z;
      v.applyMatrix4(this.camera.projectionMatrix);
      tag.x = (v.x + 1) * this.width / 2;
      tag.y = (1 - v.y) * this.height / 2;
      const { radius, above } = LAYOUT[tag.id];
      const offset = tag.id === "chipmakers_oems" ? .84 : tag.id === "neoclouds_developers" ? 1.09 :
        above ? .99 : 1.07;
      const dy = this.focal / Math.max(1, tag.depth) * radius * offset;
      tag.labelX = clamp(tag.x - tag.width / 2, left + 3, right - tag.width - 3);
      tag.labelY = above ? tag.y - dy - 5 - tag.height : tag.y + dy + 4;
      if (tag.id === selectedSector && !this.manual) {
        tag.labelY = clamp(tag.labelY, top + 2, bottom - tag.height - 2);
      }
      tag.visible = v.z < 1 && v.z > -1 && tag.x > left && tag.x < right &&
        tag.labelY >= top - 2 && tag.labelY + tag.height <= bottom + 2;
      tag.priority = tag.id === hoveredSector ? 2 : tag.id === selectedSector ? 1 : -tag.depth;
    }
    for (const tag of this.tags) {
      // In a free orbit, keep the nearest of two coincident readings.
      const occluded = this.manual && this.tags.some(other =>
        other.visible && other.priority > tag.priority &&
        tag.labelX < other.labelX + other.width + 3 && other.labelX < tag.labelX + tag.width + 3 &&
        tag.labelY < other.labelY + other.height + 2 && other.labelY < tag.labelY + tag.height + 2);
      const dim = selectedSector && selectedSector !== tag.id && hoveredSector !== tag.id;
      tag.element.style.visibility = tag.visible && !occluded ? "visible" : "hidden";
      if (!tag.visible || occluded) continue;
      tag.element.style.opacity = dim ? ".46" : "1";
      tag.element.style.transform = `translate3d(${Math.round(tag.labelX)}px,${Math.round(tag.labelY)}px,0)`;
    }
  }

  private showTooltip() {
    const { frame, hoveredSector, selectedSector, comparison } = this.props;
    const sector = hoveredSector ?? (!this.arcHover && this.time < this.clickedUntil ? selectedSector : null);
    const tag = this.tags.find(t => t.id === sector);
    const arc = tag ? undefined : frame.arcFlows.find(f => f.id === this.arcHover);
    const key = tag?.id ?? arc?.id ?? "";
    if (!key) {
      this.tooltip.style.visibility = "hidden";
      this.tooltipKey = "";
      return;
    }
    if (key !== this.tooltipKey) {
      this.tooltipKey = key;
      const [title, metric, detail, badge] = this.tooltip.children;
      if (tag) {
        const id = tag.id;
        badge.textContent = "";
        badge.removeAttribute("data-status");
        title.textContent = SECTOR_LABELS[id].name;
        metric.textContent = `${frame.year} stress ${pct(frame.sectorStress[id])} · Loss ${dollars(frame.sectorAnnualLoss[id])}`;
        detail.textContent = id === "ratepayers_public"
          ? `${frame.cumGw.toFixed(1)} of ${comparison.baseline.gridCapGw} GW built`
          : `Cash ${dollars(frame.sectorCashEoy[id])} · Ring ${pct(tag.node.cashFraction)} of peak`;
      } else if (arc) {
        const status = arcStatus(arc, frame.activeRegime);
        badge.textContent = status;
        badge.setAttribute("data-status", status);
        title.textContent = arc.label;
        metric.textContent = `${dollars(arc.amountUsdB)} · ${pct(arc.stress)} stress`;
        detail.textContent = arc.filingAnchor;
      }
      this.tipWidth = this.tooltip.offsetWidth;
      this.tipHeight = this.tooltip.offsetHeight;
    }
    let x = tag?.x ?? (1 + this.pointer.x) * this.width / 2;
    let y = tag?.y ?? (1 - this.pointer.y) * this.height / 2;
    const gap = tag ? 18 + LAYOUT[tag.id].radius * this.focal / Math.max(1, tag.depth) : 16;
    const { left, right, top, bottom } = this.bounds;
    if (x + gap + this.tipWidth < right) x += gap;
    else if (x - gap - this.tipWidth > left) x -= gap + this.tipWidth;
    else {
      x -= this.tipWidth / 2;
      y += y > this.anchor.y ? -gap - this.tipHeight / 2 : gap + this.tipHeight / 2;
    }
    x = clamp(x, left + 6, right - this.tipWidth - 6);
    y = clamp(y - this.tipHeight / 2, top + 6, bottom - this.tipHeight - 6);
    this.tooltip.style.visibility = "visible";
    this.tooltip.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
  }

  private pick(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(2 * (event.clientX - rect.left) / rect.width - 1, 1 - 2 * (event.clientY - rect.top) / rect.height);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const { ray } = this.raycaster;
    let sector: SectorId | null = null, closest = Infinity;
    for (const { id, node } of this.tags) {
      this.sphere.set(node.center, LAYOUT[id].radius * .87);
      const hit = ray.intersectSphere(this.sphere, this.scratch);
      if (hit && ray.origin.distanceToSquared(hit) < closest) {
        sector = id;
        closest = ray.origin.distanceToSquared(hit);
      }
    }
    if (sector) return { sector, arc: null };
    const tolerance = Math.max(.13, (event.pointerType === "touch" ? 13 : 6) * this.controls.getDistance() / this.focal);
    return { sector: null, arc: this.flows.pick(this.raycaster, tolerance) };
  }

  private beginOrbit = () => { this.manual = true; };
  private pointerDown = (e: PointerEvent) => {
    this.down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
  };
  private pointerMove = (e: PointerEvent) => {
    if (e.buttons) {
      if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 5) this.down = null;
      this.pointerLeave();
      return;
    }
    if (e.pointerType === "touch") return;
    const { sector, arc } = this.pick(e);
    if (this.picked !== sector) this.props.onHoverSector(sector);
    this.picked = sector;
    this.arcHover = arc?.id ?? null;
    this.canvas.style.cursor = sector || arc ? "pointer" : "grab";
  };
  private pointerLeave = () => {
    if (this.picked) this.props.onHoverSector(null);
    this.picked = this.arcHover = null;
    this.canvas.style.cursor = "grab";
  };
  private pointerUp = (e: PointerEvent) => {
    const down = this.down;
    this.down = null;
    if (!down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const { sector, arc } = this.pick(e);
    this.pointerLeave();
    this.select(sector ?? arc?.to ?? null);
  };
  private cancelPointer = () => { this.down = null; this.pointerLeave(); };
  private escape = (e: KeyboardEvent) => {
    if (e.key === "Escape") { this.arcHover = null; this.clickedUntil = 0; }
  };

  select(sector: SectorId | null) {
    this.arcHover = null;
    this.manual = false;
    this.clickedUntil = sector ? this.time + 2.3 : 0;
    this.props.onSelectSector(sector);
  }

  private contextLost = (event: Event) => {
    event.preventDefault();
    this.suspended = true;
    this.visibility();
  };
  private contextRestored = () => {
    this.suspended = false;
    this.visibility();
  };
  private visibility = () => {
    cancelAnimationFrame(this.raf);
    this.last = 0;
    if (!document.hidden && !this.suspended) this.raf = requestAnimationFrame(this.render);
  };

  private render = (now: number) => {
    const dt = this.last ? Math.min(.09, (now - this.last) / 1000) : 0;
    this.last = now;
    this.time += dt;
    const step = this.reduced.matches ? 0 : dt;
    this.motion += step;
    const { frame, selectedSector, hoveredSector, isPlaying } = this.props;
    const alpha = this.reduced.matches ? 1 : 1 - Math.exp(-dt * (isPlaying ? 5.3 : 7));
    const env = this.atmosphere;
    env.uTime.value = this.motion;
    env.uFlip.value = this.reduced.matches ? 1 : clamp((now - this.flipStart) / 1100, 0, 1);
    env.uStorm.value = lerp(env.uStorm.value, Number(frame.activeRegime === "cf1_micro_only"), alpha);
    env.uRail.value = lerp(env.uRail.value, Number(frame.activeRegime === "cf2_full_dexter"), alpha);
    this.updateCamera(this.reduced.matches ? 1 : 1 - Math.exp(-dt * 5.25));
    for (const { id, node } of this.tags) {
      node.tick(this.motion, this.reduced.matches ? 2 : dt, alpha, id === selectedSector || id === hoveredSector);
    }
    this.flows.tick(this.motion, step, alpha, env.uStorm.value, env.uRail.value,
      hoveredSector ?? selectedSector, this.arcHover);
    this.projectTags();
    this.showTooltip();
    this.composer.render(dt);
    this.raf = requestAnimationFrame(this.render);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.listeners.abort();
    this.resizeObserver.disconnect();
    this.layoutObserver.disconnect();
    this.controls.removeEventListener("start", this.beginOrbit);
    this.controls.dispose();
    this.flows.dispose();
    const materials = new Set<THREE.Material>();
    this.scene.traverse(object => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        materials.add(object.material);
      }
    });
    materials.forEach(m => m.dispose());
    this.scene.clear();
    this.composer.passes.forEach(pass => pass.dispose());
    // three r172 does not release its high-pass material in UnrealBloomPass.dispose().
    this.bloom.materialHighPassFilter.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
