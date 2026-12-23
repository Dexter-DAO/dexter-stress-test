import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { bloomMask, printFragment, screenVertex } from "./shaders";

// Keep the studio's colour AND depth in a single-sampled target. When only
// payment packets change, the same opaque channel fragments can be redrawn
// against that depth without resubmitting all the architectural geometry.
export class PrintPass {
  private readonly image: THREE.WebGLRenderTarget;
  private readonly highlights = new THREE.WebGLRenderTarget(1, 1, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter,
  });
  private readonly pixel = new THREE.Vector2(1, 1);
  private readonly mask: THREE.ShaderMaterial;
  private readonly print: THREE.ShaderMaterial;
  private readonly quad: FullScreenQuad;

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    this.image = new THREE.WebGLRenderTarget(1, 1, {
      type: renderer.extensions.has("EXT_color_buffer_float") ? THREE.HalfFloatType : THREE.UnsignedByteType,
    });
    const screen = { vertexShader: screenVertex, depthTest: false, depthWrite: false };
    const image = { value: this.image.texture };
    this.mask = new THREE.ShaderMaterial({ ...screen, fragmentShader: bloomMask,
      uniforms: { image, pixel: { value: this.pixel }, threshold: { value: .96 } } });
    this.print = new THREE.ShaderMaterial({ ...screen, fragmentShader: printFragment,
      uniforms: { image, bloom: { value: this.highlights.texture }, strength: { value: .14 } } });
    this.quad = new FullScreenQuad(this.mask);
  }

  resize(w: number, h: number, ratio: number) {
    const width = Math.max(1, Math.floor(w * ratio)), height = Math.max(1, Math.floor(h * ratio));
    if (width === this.image.width && height === this.image.height) return;
    this.renderer.setDrawingBufferSize(w, h, ratio);
    this.image.setSize(width, height);
    this.highlights.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
    this.pixel.set(1 / width, 1 / height);
  }

  render(scene: THREE.Scene, camera: THREE.Camera, packetsOnly?: THREE.Group) {
    const r = this.renderer;
    r.setRenderTarget(this.image);
    r.autoClear = !packetsOnly;
    r.render(packetsOnly ?? scene, camera);
    r.autoClear = true;
    r.setRenderTarget(this.highlights);
    this.quad.material = this.mask;
    this.quad.render(r);
    r.setRenderTarget(null);
    this.quad.material = this.print;
    this.quad.render(r);
  }

  dispose() {
    this.image.dispose();
    this.highlights.dispose();
    this.quad.dispose();
    this.mask.dispose();
    this.print.dispose();
  }
}
