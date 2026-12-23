// All passes emit linear light. OutputPass performs the only display conversion.
const radial = /* glsl */ `
  const float TAU = 6.28318530718;
  float lineAt(float d, float w) {
    float aa = max(fwidth(d), .0001);
    return 1. - smoothstep(w - .45 * aa, w + .7 * aa, abs(d));
  }
  float ruling(float x, float width) {
    float aa = max(fwidth(x), .0001);
    return (1. - smoothstep(.0, width * aa, abs(fract(x + .5) - .5)))
         * (1. - smoothstep(.28, .55, aa));
  }
`;

export const skyVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1., 1.);
  }
`;

export const skyFragment = /* glsl */ `
  varying vec2 vUv;
  uniform vec2 uCenter;
  uniform float uStorm, uRail;
  void main() {
    vec2 p = (vUv - uCenter) * vec2(1.55, 1.);
    float haze = exp(-3.6 * p.x * p.x - 11. * pow(abs(p.y - .14), 2.));
    float shaft = exp(-48. * p.x * p.x) * exp(-10. * pow(abs(p.y - .32), 2.));
    vec3 tint = vec3(.009,.049,.101) + uStorm * vec3(.065,-.013,.021)
                                      + uRail * vec3(.001,.013,-.034);
    gl_FragColor = vec4(vec3(.00152,.00212,.00335) + tint * (.19 * haze + .08 * shaft), 1.);
  }
`;

export const planeVertex = /* glsl */ `
  varying vec2 vCoord;
  void main() {
    vCoord = position.xy;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
  }
`;

export const floorFragment = /* glsl */ `
  ${radial}
  varying vec2 vCoord;
  uniform float uTime, uStorm, uRail, uFlip;
  uniform vec3 uCrest, uWake;
  void main() {
    vec2 p = vCoord;
    float r = length(p);
    float theta = atan(p.y, p.x) / TAU;
    float fade = 1. - smoothstep(5., 19., r);
    float major = ruling(r * .5, 1.12);
    float minor = ruling(r * 2., .75);
    float spokes = ruling(theta * 36., .9) * smoothstep(.5, 2., r);
    float marks = ruling(theta * 180., 1.08) * lineAt(r - 6.06, .065)
                + ruling(theta * 72., 1.25) * lineAt(r - 8.1, .105);
    float height = .25 * r + .42 * sin(p.x * .73 + .9 * cos(.83 * p.y))
                 + .22 * sin(dot(p, vec2(.64, 1.13))) + .11 * cos(p.y * 1.46);
    float relief = ruling(height * 6., .84) * smoothstep(3., 9., r);
    float scan = mod(r - uTime * 1.36 + 20., 20.);
    float sweep = exp(-3. * (20. - scan)) + .7 * lineAt(scan - .04, .022);
    vec3 ink = vec3(.038, .19, .32) + uRail * vec3(.012,.04,-.095)
                                    + uStorm * vec3(.09,-.045,.015);
    float power = .165 * major + .061 * minor + .09 * spokes + .39 * marks
                + .081 * relief + sweep * (.063 + .17 * major + .09 * spokes);
    vec3 light = ink * fade * power;
    if (uFlip < 1.) {
      float radius = 14. * uFlip * (1.36 - .36 * uFlip);
      float d = r - radius;
      float strength = smoothstep(0., .045, uFlip) * (1. - smoothstep(.36, 1., uFlip));
      float crest = 1.65 * lineAt(d, .034) + .28 * exp(-9. * abs(d));
      float wake = .78 * lineAt(d + .21, .016)
                 + exp(-2.7 * abs(d + .24)) * (.15 + .53 * major + .34 * spokes);
      light += strength * (uCrest * crest + uWake * wake);
    }
    gl_FragColor = vec4(light, 1.);
  }
`;

export const dustVertex = /* glsl */ `
  uniform float uTime, uStorm, uRail, uDpr;
  varying float vAlpha, vSeed;
  void main() {
    float t = uTime;
    float seed = fract(position.y * 9.731 + position.z * 6.127);
    vec3 p = position;
    p.xz += vec2(sin(seed * 46. + t * .17), cos(seed * 35. + t * .23)) * .46;
    p.y += .34 * sin(seed * 38. + t * .29);
    float angle = t * (1.6 + seed) + position.y;
    p += uStorm * vec3(sin(angle * 1.2 + p.z), .8 * cos(angle * 1.93 + p.x),
                       sin(angle + p.y)) * (1. + seed);
    // Keep a particle on the same streamline as its speed changes.
    float lane = floor(position.z * 1.45) / 1.45;
    float x = mod(position.x + t * (1.85 + .35 * sin(lane)) + 16., 32.) - 16.;
    vec3 stream = vec3(x, .5 + floor(position.y) * .61 + .3 * sin(.52 * x + lane),
                       lane + .6 * sin(.32 * x + lane) + .08 * seed);
    p = mix(p, stream, uRail);
    vec4 view = modelViewMatrix * vec4(p, 1.);
    gl_Position = projectionMatrix * view;
    gl_PointSize = uDpr * (1. + 1.9 * seed) * clamp(19. / max(1., -view.z), .6, 1.45);
    vSeed = seed;
    vAlpha = (.14 + .21 * seed + uStorm * .17 + uRail * .11)
           * (.72 + .28 * sin(t + seed * 50.)) * smoothstep(3., 11., -view.z);
  }
`;

export const dustFragment = /* glsl */ `
  uniform float uStorm, uRail;
  varying float vAlpha, vSeed;
  void main() {
    vec3 tint = mix(vec3(.20,.55,1.), vec3(.89,.14,.63), uStorm);
    tint = mix(tint, mix(vec3(.024,.89,.48), vec3(1.,.65,.095), step(.68,vSeed)), uRail);
    float d = length(gl_PointCoord - .5);
    gl_FragColor = vec4(tint, (1. - smoothstep(.04,.5,d)) * vAlpha);
  }
`;

const crystal = /* glsl */ `
  uniform float uStress, uTime, uFocus;
  varying vec3 vLocal, vNormal, vEye;
  varying float vFinish;
  float hash(vec3 p) {
    p = fract(p * .1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  float noise3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f*f*(3.-2.*f);
    return mix(
      mix(mix(hash(i), hash(i+vec3(1,0,0)), f.x),
          mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
          mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }
`;

export const nodeVertex = /* glsl */ `
  ${crystal}
  attribute float finish;
  void main() {
    vFinish = finish;
    vLocal = position;
    float rupture = smoothstep(.62, .92, uStress);
    float jitter = noise3(position * 7. + uTime * .85) - .5;
    vec3 p = position + normalize(position + vec3(.0001)) * jitter
           * (.005 * uStress + rupture * (.12 + .055 * sin(6. * uTime)));
    vec4 view = modelViewMatrix * vec4(p, 1.);
    vEye = -view.xyz;
    vNormal = normalMatrix * normal;
    gl_Position = projectionMatrix * view;
  }
`;

export const nodeFragment = /* glsl */ `
  ${crystal}
  ${radial}
  uniform vec3 uTint, uBase;
  void main() {
    vec3 n = normalize(vNormal);
    vec3 eye = normalize(vEye);
    vec3 r = reflect(-eye, n);
    float rim = pow(max(0., 1. - abs(dot(eye, n))), 2.5);
    float key = max(dot(n, normalize(vec3(-.42,.86,.38))), 0.);
    float strip = pow(1. - abs(r.x * .8 + r.y * .48 - .05), 12.);
    float sky = .42 + .38 * r.y + .2 * sin(r.x * 6. + r.y * 8.);
    vec3 silver = vec3(.74,.87,1.);
    vec3 metal = mix(vec3(.012,.025,.054), uBase, .112);
    vec3 color = metal * (.24 + key * 1.08 + .8 * sky) + silver * (.21 * strip + .073 * key);
    color += uTint * (rim * .49 + uFocus * .09);
    if (vFinish < .5) {
      color = color * .18 + uTint * (.08 * rim + .018 * key);
    } else if (vFinish < 1.5) {
      float grain = ruling(vLocal.y * 13., .8);
      color *= .88 + .17 * grain;
    } else if (vFinish < 2.5) {
      color = uTint * (1.09 + .24 * sin(uTime * 1.35 + vLocal.y * 3.) + uFocus * .47)
            + .066 * silver;
    } else if (vFinish < 3.5) {
      vec2 die = vLocal.xz * 8.;
      float lattice = max(ruling(die.x, .9), ruling(die.y, .9));
      color = color * .46 + uTint * (.13 + .55 * lattice + .13 * sin(die.x + die.y));
    } else {
      color += uTint * (.08 + .43 * key + .39 * rim + .08 * sin(vLocal.y * 8. + uTime));
    }
    float pulse = .72 + .28 * sin(uTime * 6.8);
    float hot = smoothstep(.64, .79, uStress);
    if (uStress > .65) {
      vec3 p = vLocal * 4.;
      float fault = noise3(p) + .28 * noise3(3.6 * p + .25 * uTime);
      float veins = 1. - smoothstep(.008, .036 + .18 * fwidth(fault), abs(fault - .64));
      float core = exp(-4. * dot(vLocal, vLocal));
      color += (hot + .18) * pulse * (vec3(2.65,.011,.035) * (core + .11 * rim)
                                   + vec3(3.6,.157,.086) * veins);
    }
    gl_FragColor = vec4(max(color, vec3(0.)), 1.);
  }
`;

// A single annular dial combines the cash scale, bearings, selection and transient waves.
export const haloFragment = /* glsl */ `
  ${radial}
  varying vec2 vCoord;
  uniform vec3 uTint;
  uniform float uTime, uBuffer, uFocus, uShock;
  void main() {
    float r = length(vCoord);
    float theta = fract(.25 - atan(vCoord.y, vCoord.x) / TAU);
    float track = lineAt(r - 1., .014);
    float fill = 1. - step(uBuffer, theta);
    float ticks = ruling(theta * 72., 1.03) * lineAt(r - 1.07, .028);
    float cardinal = ruling(theta * 12., 1.6) * lineAt(r - 1.095, .052);
    float bracket = smoothstep(.51,.56,cos(TAU * theta * 4. - uTime * .45));
    float focus = uFocus * (bracket * lineAt(r - 1.17, .014) + .34 * lineAt(r - 1.22,.005));
    float front = r - (1. + 1.53 * (1. - pow(1. - uShock, 2.)));
    float wave = (lineAt(front,.012) + .47 * exp(-14. * abs(front)))
               * pow(1. - uShock, 2.) * 2.8;
    float glow = .12 * exp(-8. * abs(r - 1.)) + .15 * exp(-2.5 * r*r);
    vec3 color = uTint * (glow + .39 * ticks + .84 * cardinal + wave + .18 * lineAt(r - .88,.007));
    color += (uTint + vec3(.12)) * (track * (.13 + fill * 1.13) + focus * 1.95);
    gl_FragColor = vec4(color, 1.);
  }
`;

export const plinthFragment = /* glsl */ `
  ${radial}
  varying vec2 vCoord;
  uniform vec3 uTint;
  uniform float uFocus;
  void main() {
    float r = length(vCoord);
    float power = .15 * exp(-r*r*1.3) + .19 * lineAt(r - .78, .009)
                + .08 * lineAt(r - .88, .007) + .45 * lineAt(r - .18,.016);
    gl_FragColor = vec4(uTint * power * (1. + uFocus), 1.);
  }
`;

export const beamVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;

export const beamFragment = /* glsl */ `
  varying vec2 vUv;
  uniform vec3 uTint;
  uniform float uFocus;
  void main() {
    float strands = pow(.5 + .5 * cos(vUv.x * 150.796), 26.);
    gl_FragColor = vec4(uTint, (.022 + .1 * strands) * (.38 + vUv.y*vUv.y) * (1. + uFocus));
  }
`;

export const arcVertex = /* glsl */ `
  uniform float uRadius, uStorm, uRail, uLane, uTime, uFocus;
  varying float vU, vFacing;
  void main() {
    vU = uv.x;
    // The source tube has radius .10. Offset its skin around the unchanged centreline.
    float width = uRadius * (1. + .36 * uFocus - .29 * uRail - .22 * uStorm);
    vec3 p = position + normal * (width - .10);
    float angle = 23. * vU - 4.8 * uTime + .61 * sin(38. * vU + uTime * 3.);
    p += uStorm * uLane * sin(3.14159 * vU) * vec3(.088*cos(angle),.097*sin(angle),.068*cos(angle));
    vec4 view = modelViewMatrix * vec4(p,1.);
    vFacing = abs(dot(normalize(normalMatrix * normal), normalize(-view.xyz)));
    gl_Position = projectionMatrix * view;
  }
`;

export const arcFragment = /* glsl */ `
  uniform vec3 uTint, uStormTint, uGreen, uGold;
  uniform float uPhase, uTime, uStorm, uRail, uLane, uFocus, uActivity, uPackets;
  varying float vU, vFacing;
  void main() {
    float phase = vU * uPackets - uPhase + uLane * .18;
    float trail = pow(fract(phase), 7.);
    float head = exp(-1000. * pow(abs(fract(phase + .5) - .5), 2.));
    float pulse = (trail + head) * uActivity;
    float thread = pow(max(0., vFacing), 4.);
    float flicker = sin(vU * 66. + uTime * 8.) * sin(vU * 38. - uTime * 7.);
    vec3 tint = mix(uTint, uStormTint, uStorm);
    tint = mix(tint, mix(uGreen, uGold, min(1., .12 + .98 * trail)), uRail);
    float radiance = (.23 + thread * .76 + pulse * 1.68 + .21 * uStorm * flicker)
                   * (1. + uFocus * .55 + uRail * .28);
    float alpha = (.56 + .44 * vFacing) * (.28 + .72 * uActivity);
    if (uLane < 0.) alpha *= uStorm;
    gl_FragColor = vec4(tint * radiance + vec3(.34 * pulse * thread), alpha);
  }
`;
