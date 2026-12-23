// Render light in linear space until the single sRGB conversion at output.
export const screenVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.);
  }
`;

export const bloomMask = /* glsl */ `
  uniform sampler2D image;
  uniform vec2 pixel;
  uniform float threshold;
  varying vec2 vUv;
  vec3 highlight(vec2 p) {
    vec4 light = texture2D(image, p);
    float peak = max(light.r, max(light.g, light.b));
    // Alpha is one on everything except breaches, guarantees and reserve fluid.
    return (1. - light.a) * smoothstep(threshold, 1., peak) * min(light.rgb, vec3(2.));
  }
  void main() {
    vec2 h = pixel * .5;
    vec3 sum = highlight(vUv + h) + highlight(vUv - h)
      + highlight(vUv + vec2(-h.x,h.y)) + highlight(vUv + vec2(h.x,-h.y));
    gl_FragColor = vec4(sum * .25, 1.);
  }
`;

export const printFragment = /* glsl */ `
  uniform sampler2D image, bloom;
  uniform float strength;
  varying vec2 vUv;
  void main() {
    vec3 color = texture2D(image, vUv).rgb;
    vec3 halo = .58 * textureLod(bloom, vUv, .7).rgb
              + .31 * textureLod(bloom, vUv, 1.8).rgb
              + .11 * textureLod(bloom, vUv, 3.).rgb;
    float peak = max(1., max(color.r, max(color.g, color.b)));
    gl_FragColor = vec4(color / peak + strength * halo, 1.);
    #include <colorspace_fragment>
  }
`;

export const pathVertex = /* glsl */ `
  uniform float radius, split, seal, lane, emphasis;
  varying float along, across, facing;
  #ifdef GUARANTEE
    attribute vec3 side;
  #endif
  void main() {
    along = uv.x;
    float width = radius * (1. + .49 * emphasis);
    #ifdef GUARANTEE
      float envelope = sin(along * 3.14159265);
      float twist = 21. * along + .92 * sin(11. * along);
      float angle = twist + lane * 2.0943951;
      vec3 axis = position - normal * .10;
      vec3 strand = side * cos(angle) + vec3(0.,sin(angle),0.);
      vec3 center = axis + split * envelope * (.119 + .054 * cos(along * 13.)) * strand;
      across = dot(normal, side);
      vec3 section = mix(normal * (1. - .35 * split), .34 * normal + 1.28 * side * across, seal);
      vec3 p = center + section * width;
      vec3 eye = -(modelViewMatrix * vec4(p,1.)).xyz;
      facing = abs(dot(normalize(normalMatrix * normal), normalize(eye)));
    #else
      across = 2. * uv.y - 1.;
      vec3 p = position + normal * width * across;
      facing = 1.;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.);
  }
`;

export const pathFragment = /* glsl */ `
  uniform float phase, repeatCount, activity, split, seal, lane, emphasis;
  uniform vec3 tint, tangled, conserved, yieldColor;
  varying float along, across, facing;
  void main() {
    float u = fract(along * repeatCount - phase + .15 * lane);
    float packet = pow(u, 11.) * activity;
    #ifdef GUARANTEE
      vec3 ink = mix(tint, tangled, split);
      float border = smoothstep(.55, .78, abs(across));
      ink = mix(ink, mix(conserved, yieldColor, max(border, packet)), seal);
      float light = (.37 + .69 * facing + packet * 1.55) * (.31 + .69 * activity);
      gl_FragColor = vec4(ink * (light + emphasis * .4) + vec3(.18 * packet), 0.);
    #else
      float d = abs(across);
      vec3 cut = mix(vec3(.0015), vec3(.121,.129,.133), smoothstep(.80,.98,d));
      float width = max(.04, .4 * fwidth(d));
      float inlay = 1. - smoothstep(.51 - width, .51 + width, d);
      vec3 light = tint * (.23 + .27 * activity + .27 * emphasis + .74 * packet);
      gl_FragColor = vec4(mix(cut, light, inlay), 1.);
    #endif
  }
`;
