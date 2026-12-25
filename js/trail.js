import { THREE, TAU, V, clamp } from './util.js';
import { BASE, TOP, radiusAt } from './tree.js';

/* Vệt sáng phép thuật bay lơ lửng quanh cây: ba sợi sáng mảnh xoắn vào nhau, bụi tiên rơi lả tả dọc đường.
   Mỗi vệt là dãy điểm [góc, độ cao]. */
export const STEP = .03, HOVER = .21, MOST = 1600, LOW = BASE + .1, HIGH = TOP - .04;
const GAP = .012;
const surface = (a, y) => { const r = radiusAt(y) + HOVER; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
const raw = hex => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

/* đường bay: cả vệt nhấp nhô chậm như dải lụa, l là quãng đường tính từ đầu vệt */
const FLOAT = `uniform float time, scale, total;
vec3 outward(vec3 p){ return normalize(vec3(p.x, 0., p.z) + 1e-5); }
vec3 drift(vec3 p, float l){ float t = time; vec3 n = outward(p);
  return p + n * (.075 * sin(l * 1.5 - t * .75) + .03 * sin(l * 3.9 + t * 1.15)) + vec3(0., .075 * sin(l * 1.15 + t * .62) + .03 * sin(l * 3.1 - t * .95), 0.); }
float comet(float l){ float f = fract(l * .2 - time * .17); return pow(f, 14.) * (1. - smoothstep(.965, 1., f)) * 1.5; }
`;
export function makeTrails(time) {
  const scale = { value: 800 }, group = new THREE.Group();
  const line = tint => new THREE.ShaderMaterial({ uniforms: { time, scale, ...tint }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // lõi che bớt màu phía sau để giữ đúng màu đã chọn, quầng sáng thì cộng thêm
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: FLOAT + `attribute vec3 dir; attribute vec2 edge; varying float s, l, wide, id;
      vec3 strand(vec3 p, float l){ float k = id, a = l * (3.4 + k * .7) - time * (.7 + k * .25) + k * 2.1, R = (k < .5 ? .012 : .04 + .026 * sin(l * .8 + k * 2. + time * .3)) * smoothstep(0., .5, l) * smoothstep(0., .5, total - l);
        vec3 n = outward(p); return drift(p, l) + (n * cos(a) + cross(dir, n) * sin(a)) * R; }
      void main(){ s = edge.x; l = edge.y; id = float(gl_InstanceID);
        vec3 here = strand(position, l), next = strand(position + dir * .02, l + .02);
        vec4 p = modelViewMatrix * vec4(here, 1.); vec3 d = (modelViewMatrix * vec4(next - here, 0.)).xyz;
        float w = max(id < .5 ? .062 : .034, 5.5 * -p.z / scale); wide = w * scale / -p.z;
        p.xyz += normalize(cross(d, p.xyz) + vec3(1e-7)) * s * w; gl_Position = projectionMatrix * p; }`,
    fragmentShader: FLOAT + `uniform vec3 tint; uniform float boost; varying float s, l, wide, id; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
      void main(){ float e = abs(s), main_ = 1. - step(.5, id), x = e * wide, fat = max(.7, wide * mix(.1, .075, main_)), core = exp(-x * x / (2. * fat * fat)), halo = pow(1. - e, 2.6);
        float run = comet(l - id * .65), flow = .7 + .3 * sin(l * 5. - time * 1.6 + id * 2.) * sin(l * 1.9 + time * .7);
        float k = floor(l * 40.), f = fract(l * 40.) * 2. - 1., grain = (1. - f * f) * pow(abs(sin(time * (1. + h(k + id) * 2.4) + h(k + 7.) * 6.28)), 12.);
        float ends = smoothstep(0., .5, l) * smoothstep(0., .5, total - l), power = mix(.5, 1., main_) * ends * boost; vec3 deep = pow(tint, vec3(1.7));
        vec3 c = deep * halo * (.3 + run * 1.1) + mix(deep, tint, .6) * core * .95 + vec3(1.) * core * core * (.16 + grain * .7 + run * .8);
        gl_FragColor = vec4(c * flow * power, core * .6 * power); }` });
  const spark = tint => new THREE.ShaderMaterial({ uniforms: { time, scale, ...tint }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    // mỗi hạt bụi sinh ra trên vệt, trôi ra xa, rơi nhẹ rồi tan; sáng bừng lên khi đầu sao chạy qua
    vertexShader: FLOAT + `attribute vec4 seed; varying float a, b, warm; float h(float n){ return fract(sin(n * 78.23) * 43758.5); }
      void main(){ float q = seed.x, l = seed.w, t = fract(time * (.07 + .1 * h(q)) + h(q + 1.)), run = comet(l); b = step(.08, seed.z); warm = step(.72, h(q + 6.));
        vec3 go = vec3(h(q + 2.), h(q + 3.), h(q + 4.)) * 2. - 1., p = drift(position, l) + go * (.02 + (b > .5 ? .09 : .36 * h(q + 5.) + .06) * t);
        p.y -= .2 * t * t * (1. - b * .7); p += vec3(sin(time * .9 + q), 0., cos(time * .8 + q)) * .035 * t;
        float s = abs(sin(time * seed.y + q)); a = pow(s, mix(3., 7., b)) * smoothstep(0., .1, t) * pow(1. - t, 1.3) * (1.25 + run * 2.2) * smoothstep(0., .3, total - l + .15);
        vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = max(2.2, scale * seed.z * (.6 + .4 * s + run * .5) / -v.z); }`,
    fragmentShader: `uniform vec3 tint; uniform float boost; varying float a, b, warm; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); if (r > 1.) discard;
      vec3 c = mix(tint, vec3(1., .9, .66), warm * .7); float d = exp(-r * r * mix(6., 60., b)), ray = b * (exp(-abs(p.x) * 26.) * exp(-abs(p.y) * 3.4) + exp(-abs(p.y) * 26.) * exp(-abs(p.x) * 3.4)) * (1. - r);
      gl_FragColor = vec4((mix(c, vec3(1.), .4) * d + mix(c, vec3(1.), .15) * ray) * a * boost, 1.); }` });

  function trail(hex) {
    const tint = { tint: { value: raw(hex) }, total: { value: 0 }, boost: { value: 1 } }, pts = [], at = [], len = [];
    const ribbon = new THREE.Mesh(Object.assign(new THREE.InstancedBufferGeometry(), { instanceCount: 3 }), line(tint)), dots = new THREE.Points(new THREE.BufferGeometry(), spark(tint));
    ribbon.frustumCulled = dots.frustumCulled = false; ribbon.renderOrder = 2; dots.renderOrder = 3;
    let room = 0, pos, dir, edge, dp, ds, made = 0;
    const attr = (g, k, n, size) => { const old = g.attributes[k], a = new THREE.BufferAttribute(new Float32Array(n * size), size); if (old) a.array.set(old.array); g.setAttribute(k, a); return a; };
    const grow = () => {
      room = Math.max(256, room * 2); const g = ribbon.geometry, d = dots.geometry; g.dispose(); d.dispose();
      pos = attr(g, 'position', room * 2, 3); dir = attr(g, 'dir', room * 2, 3); edge = attr(g, 'edge', room * 2, 2); dp = attr(d, 'position', room * 5, 3); ds = attr(d, 'seed', room * 5, 4);
      const idx = new Uint16Array((room - 1) * 6); for (let i = 0; i < room - 1; i++) { const k = i * 2; idx.set([k, k + 1, k + 2, k + 1, k + 3, k + 2], i * 6); } g.setIndex(new THREE.BufferAttribute(idx, 1));
    };
    const t = {
      pts, at, ribbon, dots,
      get color() { return hex; }, set color(v) { hex = v; tint.tint.value.copy(raw(v)); },
      set boost(v) { tint.boost.value = v; },
      get length() { return len.at(-1) || 0; },
      add(a, y) {
        const i = pts.length, p = surface(a, y); if (i >= room) grow();
        pts.push([a, y]); at.push(p); len.push(i ? len[i - 1] + p.distanceTo(at[i - 1]) : 0);
        for (let k = Math.max(0, i - 1); k <= i; k++) {
          const q = at[k], d = V().subVectors(at[Math.min(i, k + 1)], at[Math.max(0, k - 1)]).normalize();
          for (const e of [0, 1]) { pos.setXYZ(k * 2 + e, q.x, q.y, q.z); dir.setXYZ(k * 2 + e, d.x, d.y, d.z); edge.setXY(k * 2 + e, e * 2 - 1, len[k]); }
        }
        // bụi tiên rải đều dọc theo vệt, thỉnh thoảng có một hạt toé tia
        while (made < room * 5 && made * GAP < len[i]) {
          const l = made * GAP, o = i ? at[i - 1].clone().lerp(p, clamp((l - len[i - 1]) / (len[i] - len[i - 1] || 1), 0, 1)) : p, big = Math.random() < .035;
          dp.setXYZ(made, o.x, o.y, o.z); ds.setXYZW(made++, Math.random() * TAU, .5 + Math.random() * 1.5, big ? .17 + Math.random() * .15 : .022 + Math.random() ** 2 * .055, l);
        }
        tint.total.value = len[i]; for (const x of [pos, dir, edge, dp, ds]) x.needsUpdate = true;
        ribbon.geometry.setDrawRange(0, i * 6); dots.geometry.setDrawRange(0, made);
      },
      free() { group.remove(ribbon, dots); for (const o of [ribbon, dots]) { o.geometry.dispose(); o.material.dispose(); } },
      data: () => ({ c: hex, p: pts.filter((_, i) => !(i % 2) || i === pts.length - 1).flatMap(([a, y]) => [+a.toFixed(3), +y.toFixed(3)]) }),
    };
    group.add(ribbon, dots); return t;
  }
  return {
    group, scale, trail,
    restore(o) {
      if (!o || !/^#[0-9a-f]{6}$/i.test(o.c) || !Array.isArray(o.p) || o.p.length < 6 || !o.p.every(Number.isFinite)) return null;
      const t = trail(o.c); for (let i = 0; i + 1 < o.p.length && i < MOST * 2; i += 2) t.add(o.p[i], clamp(o.p[i + 1], LOW, HIGH)); return t;
    },
  };
}
