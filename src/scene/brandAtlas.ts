import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Parts, Finishes } from "./fabrication";

const companies = {
  NVIDIA: "NVDA", BROADCOM: "AVGO", ORACLE: "ORCL", AMAZON: "AMZN",
  GOOGLE: "GOOGL", META: "META", COREWEAVE: "CRWV", "APPLIED DIGITAL": "APLD",
  xAI: "PRIVATE", ANTHROPIC: "PRIVATE", OPENAI: "PRIVATE", "APOLLO / ATHENE": "APO",
  JPMORGAN: "JPM", "POWER GRID": "GW",
} as const;
export type Brand = keyof typeof companies;
const etchings = ["3.0x ICR", "$989M / 69.5%", "1.20x DSCR", "345 PARK", "BLUE OWL", "BERMUDA", "MS", "GS", "TERAWULF"] as const;
type Legend = Brand | typeof etchings[number];
const legends: Legend[] = [...Object.keys(companies) as Brand[], ...etchings];
type Context = CanvasRenderingContext2D;

// Single-colour silhouettes in a 100 × 100 engraving square. No network
// images: the plate and the WebGL canvas remain origin-clean for PNG export.
function drawMark(ctx: Context, company: Brand) {
  const fill = (d: string) => ctx.fill(new Path2D(d), "evenodd");
  const stroke = (d: string, width: number) => {
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(d));
  };
  ctx.lineJoin = "round";
  switch (company) {
    case "NVIDIA":
      fill("M44 10H99V90H44V79Q69 82 91 63L78 57Q64 71 44 69V61Q59 63 73 49Q60 35 44 35V27Q66 26 82 44L94 36Q72 14 44 18Z");
      fill("M44 18V27Q23 30 11 48Q20 65 44 69V79Q14 74 0 48Q15 23 44 18ZM44 35V61Q30 59 22 48Q28 38 44 35Z");
      fill("M34 48L44 42L59 52L49 55L44 50L39 54Z");
      break;
    case "BROADCOM":
      fill("M2 51A48 48 0 0 1 98 51Q82 28 68 47Q52 77 39 44Q24 14 2 51ZM2 61Q23 30 32 49Q52 90 75 52Q84 40 98 61A49 49 0 0 1 2 61Z");
      break;
    case "ORACLE": stroke("M31 26H69A24 24 0 0 1 69 74H31A24 24 0 0 1 31 26Z", 13); break;
    case "AMAZON":
      fill("M29 31C31 8 80 9 76 42V58L81 66L69 73L61 65C23 95 8 39 61 38C62 23 47 22 43 34ZM61 47C31 48 44 75 59 57Z");
      stroke("M4 73Q45 100 89 75", 6);
      fill("M74 72Q87 65 99 70L92 87L89 75Z");
      break;
    case "GOOGLE":
      stroke("M79 24A38 38 0 1 0 88 52H51", 17);
      break;
    case "META":
      stroke("M50 46C38 26 30 19 23 23C6 31 -1 77 16 78C40 80 55 20 72 22C92 23 103 77 84 78C70 81 60 62 50 46Z", 11);
      break;
    case "COREWEAVE":
      fill("M50 2L94 27L79 36L50 19L21 36V68L36 77V44L50 36V96L7 72V27ZM57 40L94 48V73L57 95V78L80 65V59L57 55Z");
      break;
    case "APPLIED DIGITAL":
      fill("M50 6L99 91H80L50 38L20 91H1ZM50 52L73 91H28Z");
      break;
    case "xAI": fill("M2 81L40 33H63L25 81ZM32 94L99 5H78L8 94ZM57 65L70 49L95 81H72Z"); break;
    case "ANTHROPIC": fill("M1 87L30 13H48L77 87H59L53 71H25L19 87ZM31 56H48L39 32ZM54 13H71L100 87H83Z"); break;
    case "OPENAI":
      ctx.translate(50, 50);
      for (let i = 0; i < 6; i++) {
        stroke("M-14 8V-22A23 23 0 0 1 29 -33Q32 -27 31 -21L5 -6", 6.4);
        ctx.rotate(Math.PI / 3);
      }
      break;
    case "APOLLO / ATHENE":
      for (let r = 18; r <= 43; r += 9) stroke(`M${50-r} 59A${r} ${r} 0 0 1 ${50+r} 59`, 5);
      stroke("M2 65H98M13 75H87M27 85H73", 5);
      break;
    case "JPMORGAN":
      ctx.translate(50, 50);
      for (let i = 0; i < 4; i++) {
        fill("M-42 -20L-18 -44H20V-19H-42Z");
        ctx.rotate(Math.PI / 2);
      }
      break;
    case "POWER GRID": stroke("M20 94L50 6L80 94M12 38H88M4 55H96M29 86L66 55M71 86L34 55M15 38L50 19L85 38", 6);
  }
}

const size = 2048, cellW = 1024, cellH = 168;
const slot = (i: number) => ({ x: i % 2 * cellW, y: Math.floor(i / 2) * cellH });

function paint(ctx: Context) {
  legends.forEach((name, i) => {
    const { x, y } = slot(i);
    ctx.save();
    ctx.translate(x, y);
    const metal = ctx.createLinearGradient(0, 0, cellW, cellH);
    metal.addColorStop(0, "#C3C6C8");
    metal.addColorStop(.38, "#EEECE5");
    metal.addColorStop(.8, "#D4D6D7");
    metal.addColorStop(1, "#B4BAC2");
    ctx.fillStyle = metal;
    ctx.fillRect(0, 0, cellW, cellH);
    for (let j = 0; j < cellH; j += 2) {
      ctx.fillStyle = `rgba(32,34,36,${.036 + Math.sin(j * 5) * .027})`;
      ctx.fillRect(0, j, cellW, 1);
    }
    ctx.strokeStyle = ctx.fillStyle = "#0E1113";
    ctx.textBaseline = "middle";
    if (name in companies) {
      const key = name as Brand;
      ctx.save();
      ctx.translate(33, 24);
      ctx.scale(1.2, 1.2);
      drawMark(ctx, key);
      ctx.restore();
      ctx.font = "500 97px Inter, sans-serif";
      const ticker = companies[key];
      const divider = ticker === "PRIVATE" ? 737 : 797;
      ctx.fillText(name, 180, 90, divider - 201);
      ctx.fillRect(divider, 40, 4, 88);
      ctx.textAlign = "center";
      ctx.font = '500 65px "IBM Plex Mono", monospace';
      ctx.fillText(ticker, (divider + 1008) / 2, 88, 969 - divider);
    } else {
      ctx.font = '600 133px "IBM Plex Mono", monospace';
      ctx.textAlign = "center";
      ctx.fillText(name, cellW / 2, 91, cellW - 84);
    }
    ctx.restore();
  });
}

export class BrandAtlas {
  readonly texture: THREE.CanvasTexture;
  private faces: THREE.PlaneGeometry[] = [];
  private disposed = false;

  constructor(anisotropy: number, redraw: () => void) {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = size;
    const ctx = sheet.getContext("2d")!;
    paint(ctx);
    this.texture = new THREE.CanvasTexture(sheet);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.generateMipmaps = true;
    this.texture.minFilter = THREE.LinearMipmapLinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.anisotropy = anisotropy;
    Promise.allSettled([
      document.fonts.load("500 97px Inter"), document.fonts.load('500 65px "IBM Plex Mono"'),
      document.fonts.load('600 133px "IBM Plex Mono"'),
    ]).then(() => {
      if (this.disposed) return;
      paint(ctx);
      this.texture.needsUpdate = true;
      redraw();
    });
  }

  decal(name: Legend, x: number, y: number, z: number, width: number, height: number, pitch = 0) {
    const cell = slot(legends.indexOf(name));
    const face = new THREE.PlaneGeometry(width, height);
    const uv = face.getAttribute("uv");
    for (let j = 0; j < uv.count; j++) {
      uv.setXY(j, (cell.x + 6 + uv.getX(j) * (cellW - 12)) / size,
        1 - (cell.y + 7 + (1 - uv.getY(j)) * (cellH - 14)) / size);
    }
    face.rotateX(pitch).translate(x, y, z);
    this.faces.push(face);
  }

  plate(p: Parts, m: Finishes, name: Brand, x: number, z: number, width: number) {
    const height = width / 5.18, pitch = -.94;
    const y = .042 + Math.cos(pitch) * height / 2;
    p.box(m.steel, x, .027, z, width + .03, .05, height * .88);
    p.box(m.steel, x, y / 2, z - height * .33, width - .07, y * .95, height * .095);
    p.add(m.alloy, new THREE.BoxGeometry(width + .03, height + .025, .035).rotateX(pitch), x, y, z);
    this.decal(name, x, y - Math.sin(pitch) * .020, z + Math.cos(pitch) * .020, width, height, pitch);
  }

  mount(scene: THREE.Scene) {
    const material = new THREE.MeshStandardMaterial({ map: this.texture, roughness: .52, metalness: .21 });
    const lettering = new THREE.Mesh(mergeGeometries(this.faces), material);
    lettering.name = "Photo-etched company plates and covenant scales";
    scene.add(lettering);
    this.faces = [];
  }

  dispose() {
    this.disposed = true;
    this.texture.dispose();
  }
}
