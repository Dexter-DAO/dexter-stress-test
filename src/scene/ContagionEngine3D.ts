import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { SECTOR_LABELS, SECTORS } from "../engine/edgarData";
import type { ArcFlowTelemetry, SectorId } from "../engine/types";
import { money, phoneView } from "../components/model";
import type { ContagionCanvas3DProps } from "./ContagionCanvas3D";
import { ArcFlows } from "./arcFlows";
import { BrandAtlas } from "./brandAtlas";
import { compose, focalLength, labelAnchor, labelBelow, northRail, phoneSurvey, setLens, surveyPin, type Aperture, type Pose, type ScenePhoto } from "./camera";
import { Finishes } from "./fabrication";
import { cumulativeLoss, LAYOUT, TABLE } from "./layout";
import { billionsPerUnit, LossBasement } from "./lossBasement";
import { District } from "./nodeGeometries";
import { PrintPass } from "./printPass";
import { contactShadows, draftingTable, lightStudio, softboxes } from "./studio";

const { clamp, lerp } = THREE.MathUtils;
const pct = (value: number) => `${Math.round(value * 100)}%`;
const slab = new THREE.Box3(new THREE.Vector3(-TABLE.width / 2, -TABLE.thickness, -TABLE.depth / 2),
  new THREE.Vector3(TABLE.width / 2, 0, TABLE.depth / 2));

interface Tag {
  id: SectorId;
  district: District;
  element: HTMLButtonElement;
  leader: SVGLineElement;
  x: number;
  y: number;
  width: number;
  height: number;
  visible: boolean;
}

interface Hit {
  sector: SectorId | null;
  arc: ArcFlowTelemetry | null;
  name?: string;
  year?: number;
  loss?: number;
}

export class ContagionEngine3D {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(27, 1, .45, 3000);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly print: PrintPass;
  private readonly atlas: BrandAtlas;
  private readonly shadow: THREE.DirectionalLightShadow;
  private readonly highlight: (id: SectorId | null) => void;
  private probe: THREE.WebGLRenderTarget;
  private readonly controls: OrbitControls;
  private readonly flows = new ArcFlows();
  private readonly basement = new LossBasement();
  private readonly tags: Tag[];
  private readonly figure: HTMLElement;
  private readonly tooltip: HTMLDivElement;
  private readonly resizeObserver = new ResizeObserver(() => this.measure());
  private readonly listeners = new AbortController();
  private readonly reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly portrait = window.matchMedia(phoneView);
  private readonly survey: ReturnType<typeof phoneSurvey>;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly scratch = new THREE.Vector3();
  private readonly orbit = new THREE.Spherical();
  private readonly center = new THREE.Vector2();
  private readonly bounds: Aperture = { left: 0, right: 1, top: 0, bottom: 1 };
  private pose!: Pose;
  private width = 0;
  private height = 0;
  private left = 0;
  private ratio = 1;
  private towerScale = 1;
  private unit = 25;
  private profile: ReturnType<LossBasement["profile"]> = [];
  private manual = false;
  private suspended = false;
  private dirty = true;
  private raf = 0;
  private last = 0;
  private nextFrame = 0;
  private split = 0;
  private seal = 0;
  private transition = 0;
  private flying = 0;
  private hit: Hit | null = null;
  private down: { x: number; y: number; id: number } | null = null;
  private tooltipKey = "";
  private tipWidth = 0;
  private tipHeight = 0;

  constructor(
    private readonly host: HTMLDivElement, private readonly canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext, private props: ContagionCanvas3DProps,
  ) {
    this.figure = host.parentElement!.querySelector<HTMLElement>(".loss-figure")!;
    this.tooltip = host.querySelector<HTMLDivElement>("[data-flow-tooltip]")!;
    this.renderer = new THREE.WebGLRenderer({ canvas, context, preserveDrawingBuffer: true });
    this.print = new PrintPass(this.renderer);
    this.probe = softboxes(this.renderer);
    this.scene.environment = this.probe.texture;
    this.shadow = lightStudio(this.renderer, this.scene);
    const m = new Finishes();
    this.highlight = draftingTable(this.scene, m);
    this.atlas = new BrandAtlas(this.renderer.capabilities.getMaxAnisotropy(), this.invalidate);
    this.tags = SECTORS.map(id => {
      const district = new District(id, m, this.atlas);
      const element = host.querySelector<HTMLButtonElement>(`[data-sector="${id}"]`)!;
      const leader = host.querySelector<SVGLineElement>(`[data-leader="${id}"]`)!;
      this.scene.add(district.group);
      return { id, district, element, leader, x: 0, y: 0, width: 0, height: 0, visible: false };
    });
    const buildings = this.tags.flatMap(tag => tag.district.actors);
    this.survey = phoneSurvey(buildings.map(actor => actor.hit));
    contactShadows(this.scene, buildings);
    this.atlas.mount(this.scene);
    this.scene.add(this.flows.group, this.basement.group);
    this.camera.position.set(0, 14, 25);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = .105;
    this.controls.rotateSpeed = .44;
    this.controls.panSpeed = .62;
    this.controls.zoomSpeed = .78;
    this.controls.minPolarAngle = .04;
    this.controls.maxPolarAngle = Math.PI * .72;
    this.controls.maxTargetRadius = 12;
    this.controls.minDistance = 2.65;
    this.controls.addEventListener("start", this.beginOrbit);
    this.controls.addEventListener("change", this.invalidate);
    const { signal } = this.listeners;
    canvas.addEventListener("pointerdown", this.pointerDown, { signal });
    canvas.addEventListener("pointermove", this.pointerMove, { signal });
    canvas.addEventListener("pointerleave", this.pointerLeave, { signal });
    canvas.addEventListener("pointerup", this.pointerUp, { signal });
    canvas.addEventListener("pointercancel", this.cancelPointer, { signal });
    canvas.addEventListener("wheel", () => this.props.onOrbit?.(), { signal, passive: true });
    canvas.addEventListener("webglcontextlost", this.contextLost, { signal });
    canvas.addEventListener("webglcontextrestored", this.contextRestored, { signal });
    window.addEventListener("resize", this.measure, { signal });
    window.visualViewport?.addEventListener("resize", this.measure, { signal });
    document.addEventListener("visibilitychange", this.visibility, { signal });
    this.resizeObserver.observe(host);
    this.resizeObserver.observe(this.figure);
    for (const tag of this.tags) this.resizeObserver.observe(tag.element);
    this.applyFrame();
    this.measure();
    this.updateCamera(1);
    this.tick(0, 1);
    this.flying = this.transition = 0;
    this.visibility();
  }

  update(next: ContagionCanvas3DProps) {
    const prev = this.props;
    this.props = next;
    if (prev.frame !== next.frame || prev.comparison !== next.comparison) this.applyFrame();
    if (prev.selectedSector !== next.selectedSector || prev.view !== next.view) this.recenter();
    if (prev.hoveredSector !== next.hoveredSector || prev.selectedSector !== next.selectedSector) {
      this.transition = Math.max(this.transition, .42);
      this.tooltipKey = "";
    }
    this.invalidate();
  }

  recenter() {
    this.manual = false;
    this.hit = null;
    this.measure();
  }

  private applyFrame() {
    const { frame, result, comparison } = this.props;
    this.unit = billionsPerUnit(comparison);
    for (const tag of this.tags) tag.district.setFrame(frame);
    this.flows.sync(frame.arcFlows);
    this.basement.sync(result.yearlyTrace, frame.year, this.unit);
    this.profile = this.basement.profile(comparison, this.unit);
    this.transition = 1.05;
    this.tooltipKey = "";
    if (this.hit?.year || this.hit?.arc) this.hit = null;
    if (this.pose && this.props.view === "basement") this.fit();
  }

  // Keep the drawing buffer and pointer coordinates full-size. Wide views
  // can frame the left corner separately; small views start below the type.
  private measure = () => {
    const rect = this.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
    const ratio = Math.min(Math.max(1.55, window.devicePixelRatio), this.portrait.matches ? 3 : 2.25,
      Math.sqrt(2_050_000 / (w*h)));
    const resized = this.width !== w || this.height !== h;
    if (resized && this.height && !this.manual && w >= this.width && h >= this.height) {
      // Start the flight from the same screen position and magnification
      // when the guide releases space to the left or below the drawing.
      this.center.x += this.left - rect.left;
      const focal = focalLength(this.height, this.camera.fov);
      this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / (2 * focal)));
    }
    this.left = rect.left;
    if (resized || ratio !== this.ratio) {
      this.width = w;
      this.height = h;
      this.ratio = ratio;
      this.print.resize(w, h, ratio);
    }
    this.host.dataset.compact = String(w < 725 || h < 390);
    this.host.dataset.tiny = String(w < 475 || h < 340);
    this.bounds.bottom = h;
    this.bounds.right = w;
    for (const tag of this.tags) {
      tag.width = tag.element.offsetWidth;
      tag.height = tag.element.offsetHeight;
    }
    const figure = this.figure.getBoundingClientRect();
    const right = Math.ceil(figure.right - rect.left) + 16;
    // In the desktop walkthrough the figure and guide sit beside the canvas.
    const bottom = right <= 0 ? 0 : Math.max(0, Math.ceil(figure.bottom - rect.top) + 8);
    const share = bottom > 0 && !this.props.selectedSector && w >= 970 && h > 390;
    this.bounds.corner = share ? { right, bottom } : undefined;
    this.bounds.top = share ? 0 : Math.min(bottom, h - 1);
    this.canvas.style.setProperty("--clear-x", `${share ? right : w}px`);
    this.canvas.style.setProperty("--clear-y", `${bottom}px`);
    this.tooltipKey = "";
    this.fit();
    if (this.manual && resized) {
      this.center.set(w / 2, (this.bounds.top + this.bounds.bottom) / 2);
      setLens(this.camera, this.center, w, h);
    }
    this.invalidate();
  };

  private fit() {
    const { view, selectedSector } = this.props;
    this.pose = compose(view, selectedSector, this.height, this.bounds, this.profile, this.portrait.matches ? this.survey : undefined);
    this.controls.maxDistance = Math.max(72, this.pose.orbit.radius * 2.4);
    if (!this.manual) this.flying = 1.1;
  }

  private updateCamera(alpha: number) {
    if (!this.manual) {
      const { orbit: destination, target, center, fov, towerScale } = this.pose;
      const spherical = this.orbit.setFromVector3(this.scratch.subVectors(this.camera.position, this.controls.target));
      const angle = destination.theta - spherical.theta;
      spherical.theta += Math.atan2(Math.sin(angle), Math.cos(angle)) * alpha;
      spherical.phi = lerp(spherical.phi, destination.phi, alpha);
      // Interpolate the visual scale rather than the raw radius during the
      // near-orthographic map transition, so the board stays in frame.
      const scale = spherical.radius / focalLength(1, this.camera.fov);
      this.camera.fov = lerp(this.camera.fov, fov, alpha);
      spherical.radius = lerp(scale, destination.radius / focalLength(1, fov), alpha) * focalLength(1, this.camera.fov);
      this.controls.target.lerp(target, alpha);
      this.camera.position.setFromSpherical(spherical).add(this.controls.target);
      this.center.lerp(center, alpha);
      this.towerScale = lerp(this.towerScale, towerScale, alpha);
      this.camera.lookAt(this.controls.target);
      setLens(this.camera, this.center, this.width, this.height);
    } else this.controls.update();
    this.camera.updateMatrixWorld();
  }

  private tick(dt: number, alpha: number) {
    const { hoveredSector, selectedSector, frame } = this.props;
    const focus = hoveredSector ?? selectedSector;
    const regime = frame.activeRegime;
    this.split = lerp(this.split, Number(regime === "cf1_micro_only"), alpha);
    this.seal = lerp(this.seal, Number(regime === "cf2_full_dexter"), alpha);
    for (const tag of this.tags) {
      if (tag.district.tick(alpha)) this.renderer.shadowMap.needsUpdate = true;
    }
    this.basement.tick(alpha, this.towerScale);
    this.highlight(focus);
    this.flows.tick(dt, alpha, this.split, this.seal, focus, this.hit?.arc?.id ?? null);
  }

  private anchor(id: SectorId) {
    return labelAnchor(this.scratch, id, this.props.view, this.basement.depth.get(id) ?? TABLE.thickness);
  }

  private projectPerimeter() {
    const { view, selectedSector } = this.props;
    const portrait = this.portrait.matches;
    const { top, bottom } = this.bounds;
    let roof = Infinity, foot = -Infinity, west = Infinity, east = -Infinity;
    const include = (x: number, y: number, z: number) => {
      const p = this.scratch.set(x,y,z).project(this.camera);
      const sy = (1 - p.y) * this.height / 2;
      const sx = (1 + p.x) * this.width / 2;
      roof = Math.min(roof, sy);
      foot = Math.max(foot, sy);
      west = Math.min(west, sx);
      east = Math.max(east, sx);
    };
    for (const point of this.survey.outline) include(...point);
    const north: Tag[] = [], south: Tag[] = [];
    for (const tag of this.tags) {
      const { id } = tag, [x,z] = LAYOUT[id].core;
      const depth = this.basement.depth.get(id) ?? TABLE.thickness;
      for (const dx of [-.77,.77]) for (const dz of [-.59,.59]) include(x + dx, -depth, z + dz);
      const p = surveyPin(this.scratch, id, view, depth, portrait).project(this.camera);
      tag.x = (1 + p.x) * this.width / 2;
      tag.y = (1 - p.y) * this.height / 2;
      (northRail(id, view, portrait) ? north : south).push(tag);
    }

    const place = (row: Tag[], above: boolean) => {
      if (!row.length) return;
      row.sort((a,b) => a.x - b.x);
      const h = Math.max(...row.map(tag => tag.height));
      const ceiling = this.bounds.corner?.bottom ?? top;
      const space = (above ? roof - ceiling : bottom - foot) - h;
      const gap = Math.min(view === "basement" ? 96 : 56, Math.max(6, space * .62));
      const y = Math.round(above ? roof - gap - h : foot + gap);
      // Line up the readings with the model rather than the screen edges on
      // wide displays. The plan's fourth southern pin follows the side street.
      const extent = (east - west) * (view === "map" && !above ? 1.2 : view === "basement" ? .86 : 1);
      const minimum = row.length * (Math.max(...row.map(tag => tag.width)) + 12);
      const span = portrait ? this.width : Math.min(this.width, Math.max(extent, minimum));
      const left = (this.width - span) / 2;
      row.forEach((tag, i) => {
        const { leader, element } = tag;
        const x = left + (i + .5) * span / row.length;
        // Once a pinch consumes a rail, relinquish it rather than covering
        // the model. The focused building is already named in the sheet.
        tag.visible = !selectedSector && space >= 6 && tag.x >= 0 && tag.x <= this.width;
        leader.style.visibility = element.style.visibility = tag.visible ? "visible" : "hidden";
        if (!tag.visible) return;
        leader.setAttribute("x1", String(tag.x));
        leader.setAttribute("y1", String(tag.y));
        leader.setAttribute("x2", String(x));
        leader.setAttribute("y2", String(above ? y + h : y));
        tag.x = Math.round(x - tag.width / 2);
        tag.y = y;
        element.style.transform = `translate3d(${tag.x}px,${y}px,0)`;
      });
    };
    place(north, true);
    place(south, false);
  }

  private projectTags() {
    this.canvas.toggleAttribute("data-fade", this.manual || this.flying > 0 || !!this.props.selectedSector);
    if (this.portrait.matches || !this.manual) return this.projectPerimeter();
    const { left, right, top, bottom } = this.bounds;
    const { view } = this.props;
    for (const tag of this.tags) {
      const v = this.anchor(tag.id).project(this.camera);
      const sx = (v.x + 1) * this.width / 2, sy = (1 - v.y) * this.height / 2;
      const below = labelBelow(tag.id, view), gap = view === "map" ? 1 : 7;
      tag.visible = Math.abs(v.z) <= 1 && sx >= left && sx <= right && sy > top - 32 && sy < bottom + 32;
      tag.x = clamp(sx - tag.width / 2, left + 1, right - tag.width - 1);
      const dy = view === "map" && tag.id === "chipmakers_oems" ? 3 - tag.height / 2 : below ? gap : -gap - tag.height;
      tag.y = clamp(sy + dy, top, bottom - tag.height);
      tag.leader.style.visibility = "hidden";
    }
    const placed: Tag[] = [];
    const order = this.tags.filter(t => t.visible).sort((a,b) => a.y - b.y);
    for (const tag of order) {
      for (const other of placed) {
        if (tag.x < other.x + other.width + 3 && tag.x + tag.width + 3 > other.x &&
          tag.y < other.y + other.height + 3 && tag.y + tag.height + 3 > other.y) {
          const next = other.y + other.height + 3;
          tag.y = next + tag.height <= bottom ? next : other.y - tag.height - 3;
        }
      }
      const corner = this.bounds.corner;
      if (tag.y < top || tag.y + tag.height > bottom + 1 ||
        (corner && tag.x < corner.right && tag.y < corner.bottom)) tag.visible = false;
      else placed.push(tag);
    }
    for (const { element, visible, x, y } of this.tags) {
      element.style.visibility = visible ? "visible" : "hidden";
      if (visible) element.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0)`;
    }
  }

  private showTooltip() {
    const { frame, hoveredSector, view, result } = this.props;
    const hit = this.hit, arc = hit?.arc;
    const id = hoveredSector ?? hit?.sector;
    if ((!id && !arc) || (this.portrait.matches && !hit)) {
      if (this.tooltip.style.visibility !== "hidden") this.tooltip.style.visibility = "hidden";
      this.tooltipKey = "";
      return;
    }
    const key = `${id ?? arc?.id}.${hit?.name}.${hit?.year}`;
    if (key !== this.tooltipKey) {
      this.tooltipKey = key;
      const [title, metric, detail, badge] = this.tooltip.children;
      badge.textContent = "";
      if (id) {
        title.textContent = hit?.name ?? SECTOR_LABELS[id].name;
        const through = cumulativeLoss(result.yearlyTrace, frame.year, id);
        if (view === "basement" || hit?.year) {
          metric.textContent = `${hit?.year ?? frame.year} loss · ${money(hit?.loss ?? frame.sectorAnnualLoss[id])}`;
          detail.textContent = `${money(through)} in total losses through ${frame.year}`;
        } else {
          metric.textContent = `${pct(frame.sectorStress[id])} stress · ${money(frame.sectorAnnualLoss[id])} loss in ${frame.year}`;
          detail.textContent = id === "ratepayers_public" ? `${frame.activeGw.toFixed(1)} GW in use · ${result.gridCapGw} GW grid limit` :
            id === "neoclouds_developers" ? `Delta Forge: ${pct(frame.escrowRetentionRatio)} still in escrow` :
            id === "insurers_private_credit_spvs" ? `${money(frame.insDrainUsdB)} hit to insurer capital` :
            id === "oracle_and_hyperscalers" ? `Oracle's $10B credit line is ${frame.orclRevolverFrozen ? "frozen" : "open"}` :
            `${money(frame.sectorCashEoy[id])} in year-end cash`;
        }
      } else if (arc) {
        title.textContent = arc.label;
        metric.textContent = `${money(arc.amountUsdB)} · ${pct(arc.stress)} stress`;
        detail.textContent = arc.filingAnchor;
        const status = !arc.amountUsdB ? "Dormant" : arc.isGuaranteeArc && frame.activeRegime === "cf2_full_dexter" ? "Conserved" :
          arc.isGuaranteeArc && frame.activeRegime === "cf1_micro_only" ? "Stacked" : arc.stress > .65 ? "Stressed" : "Active";
        badge.textContent = status;
        badge.setAttribute("data-status", status);
      }
      this.tipWidth = this.tooltip.offsetWidth;
      this.tipHeight = this.tooltip.offsetHeight;
    }
    const tag = !hit && this.tags.find(t => t.id === id);
    const x = tag ? tag.x : (1 + this.pointer.x) * this.width / 2;
    const y = tag ? tag.y : (1 - this.pointer.y) * this.height / 2;
    const { top, bottom, right, corner } = this.bounds;
    const tx = clamp(x + 17 + this.tipWidth < right ? x + 17 : x - 17 - this.tipWidth, 4, right - this.tipWidth - 4);
    const ceiling = corner && tx < corner.right ? corner.bottom : top;
    const ty = clamp(y - this.tipHeight - 14 > ceiling ? y - this.tipHeight - 14 : y + 30, ceiling, bottom - this.tipHeight);
    this.tooltip.style.visibility = "visible";
    this.tooltip.style.transform = `translate3d(${Math.round(tx)}px,${Math.round(ty)}px,0)`;
  }

  private pick(event: PointerEvent): Hit {
    const rect = this.canvas.getBoundingClientRect();
    const { top, corner } = this.bounds;
    if (event.clientY - rect.y < top || (corner && event.clientX - rect.x < corner.right && event.clientY - rect.y < corner.bottom)) {
      return { sector: null, arc: null };
    }
    this.pointer.set(2 * (event.clientX - rect.x) / rect.width - 1, 1 - 2 * (event.clientY - rect.y) / rect.height);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const { ray } = this.raycaster;
    let distance = Infinity;
    const closer = (box: THREE.Box3) => {
      const point = ray.intersectBox(box, this.scratch);
      if (!point || point.distanceTo(ray.origin) >= distance) return false;
      distance = point.distanceTo(ray.origin);
      return true;
    };
    let picked: Hit = { sector: null, arc: null };
    if (closer(slab)) {
      const { x, z } = this.scratch;
      picked.sector = SECTORS.find(id => {
        const s = LAYOUT[id];
        return Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2;
      }) ?? null;
    }
    for (const { district, id } of this.tags) for (const actor of district.actors) {
      if (closer(actor.hit)) picked = { sector: id, arc: null, name: actor.group.name };
    }
    for (const tower of this.basement.floors) for (const floor of tower) {
      if (floor.visible && closer(floor.box)) picked = { sector: floor.id, arc: null, loss: floor.loss, year: floor.year };
    }
    const pixels = event.pointerType === "touch" ? 11 : 5;
    const arc = this.flows.pick(ray, pixels * this.controls.getDistance() / focalLength(this.height, this.camera.fov), distance);
    return arc ? { sector: null, arc } : picked;
  }

  private beginOrbit = () => { this.manual = true; this.flying = 0; };
  private pointerDown = (e: PointerEvent) => {
    this.down = e.isPrimary && e.button === 0 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    if (!this.down) this.props.onOrbit?.();
  };
  private pointerMove = (e: PointerEvent) => {
    if (e.buttons) {
      // A press alone may still be a building pick. Keep the camera in place
      // until the gesture has crossed the same drag threshold as pointerUp.
      if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 5) {
        this.down = null;
        this.props.onOrbit?.();
      }
      this.pointerLeave();
      return;
    }
    if (e.pointerType === "touch") return;
    const hit = this.pick(e);
    if (hit.sector !== (this.hit?.sector ?? null)) this.props.onHoverSector(hit.sector);
    if (hit.arc?.id !== this.hit?.arc?.id) this.transition = Math.max(this.transition, .42);
    this.hit = hit;
    this.canvas.style.cursor = hit.sector || hit.arc ? "pointer" : "grab";
  };
  private pointerLeave = () => {
    if (this.hit?.sector) this.props.onHoverSector(null);
    if (this.hit?.arc) this.transition = Math.max(this.transition, .42);
    this.hit = null;
    this.canvas.style.cursor = "grab";
  };
  private pointerUp = (e: PointerEvent) => {
    const down = this.down;
    this.down = null;
    if (!down || down.id !== e.pointerId || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const { sector, arc } = this.pick(e);
    this.pointerLeave();
    this.props.onSelectSector(sector ?? arc?.to ?? null);
  };
  private cancelPointer = () => { this.down = null; this.pointerLeave(); };
  private invalidate = () => { this.dirty = true; };
  private contextLost = (event: Event) => {
    event.preventDefault();
    this.suspended = true;
    this.visibility();
  };
  private contextRestored = () => {
    this.probe.dispose();
    this.probe = softboxes(this.renderer);
    this.scene.environment = this.probe.texture;
    this.renderer.shadowMap.needsUpdate = true;
    this.suspended = false;
    this.visibility();
  };
  private visibility = () => {
    cancelAnimationFrame(this.raf);
    this.invalidate();
    this.last = 0;
    this.nextFrame = 0;
    if (!document.hidden && !this.suspended) this.raf = requestAnimationFrame(this.render);
  };

  private render = (now: number) => {
    this.raf = requestAnimationFrame(this.render);
    // Preserve fractional frame time. Resetting the deadline to each RAF
    // timestamp would, for instance, cap a 100 Hz panel at 50 fps.
    const interval = 1000 / 60;
    if (now + .25 < this.nextFrame) return;
    this.nextFrame = (now - this.nextFrame > interval ? now : this.nextFrame) + interval;
    const elapsed = this.last ? (now - this.last) * .001 : 1 / 60;
    this.last = now;
    const reduced = this.reduced.matches, dt = Math.min(.18, elapsed);
    const moving = this.flying > 0 || this.transition > 0;
    this.flying = reduced ? 0 : Math.max(0, this.flying - dt);
    this.transition = reduced ? 0 : Math.max(0, this.transition - dt);
    if (this.manual || moving) this.updateCamera(this.flying ? 1 - Math.exp(-dt * 6.8) : 1);
    const full = this.dirty || moving;
    if (full || !reduced) {
      this.tick(reduced ? 0 : dt, this.transition ? 1 - Math.exp(-dt * (this.props.isPlaying ? 6 : 8)) : 1);
      if (full) this.projectTags();
      this.print.render(this.scene, this.camera, full ? undefined : this.flows.group);
      this.dirty = false;
    }
    this.showTooltip();
  };

  // Render the same live scene through a card-sized aperture, synchronously.
  // This preserves free orbits and avoids cropping a phone screenshot or
  // compositing dashboard chrome into the photo.
  capture(width: number, height: number): ScenePhoto | null {
    if (this.suspended) return null;
    const { view, selectedSector } = this.props;
    const camera = this.camera.clone();
    const center = new THREE.Vector2();
    if (this.manual) {
      const { top, bottom } = this.bounds;
      const scale = Math.min(width / this.width, height / (bottom - top));
      camera.zoom = scale * this.height / height;
      center.set(width / 2 + scale * (this.center.x - this.width / 2),
        height / 2 + scale * (this.center.y - (bottom + top) / 2));
    } else {
      const pose = compose(view, selectedSector, height, { left: 6, top: 6, right: width - 6, bottom: height - 6 }, this.profile);
      camera.position.setFromSpherical(pose.orbit).add(pose.target);
      camera.lookAt(pose.target);
      camera.fov = pose.fov;
      center.copy(pose.center);
    }
    setLens(camera, center, width, height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    const labels: ScenePhoto["labels"] = [];
    this.tick(0, 1);
    try {
      if (!this.manual) this.basement.tick(1, 1);
      this.print.resize(width, height, 2);
      this.print.render(this.scene, camera);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(this.canvas, 0, 0, width, height);
      // Free orbits and sector close-ups do not reserve perimeter space.
      if (this.manual || selectedSector) return { canvas, labels, focus: selectedSector };
      for (const { element, id } of this.tags) {
        const depth = this.basement.depth.get(id) ?? TABLE.thickness;
        const p = surveyPin(this.scratch, id, view, depth, false).project(camera);
        if (Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1) continue;
        labels.push({ id, x: (1 + p.x) * width / 2, y: (1 - p.y) * height / 2,
          reading: element.querySelector("span")!.textContent!, color: element.style.getPropertyValue("--reading") });
      }
      return { canvas, labels, focus: null };
    } finally {
      this.basement.tick(1, this.towerScale);
      this.print.resize(this.width, this.height, this.ratio);
      this.print.render(this.scene, this.camera);
      this.invalidate();
    }
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.listeners.abort();
    this.resizeObserver.disconnect();
    this.controls.removeEventListener("start", this.beginOrbit);
    this.controls.removeEventListener("change", this.invalidate);
    this.controls.dispose();
    const materials = new Set<THREE.Material>(), geometry = new Set<THREE.BufferGeometry>();
    this.scene.traverse(object => {
      if (object instanceof THREE.InstancedMesh) object.dispose();
      if (object instanceof THREE.Mesh || object instanceof THREE.LineSegments) {
        geometry.add(object.geometry);
        for (const material of [object.material].flat()) materials.add(material);
      }
    });
    geometry.forEach(g => g.dispose());
    materials.forEach(m => {
      if (m instanceof THREE.MeshBasicMaterial) m.map?.dispose();
      m.dispose();
    });
    this.scene.clear();
    this.shadow.dispose();
    this.probe.dispose();
    this.atlas.dispose();
    this.print.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.canvas.remove();
  }
}
