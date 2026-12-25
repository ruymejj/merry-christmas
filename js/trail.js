import { THREE, TAU, V, clamp } from './util.js';
import { BASE, SWAY, TOP, radiusAt, swayUniforms } from './tree.js';

/* Vệt sáng mảnh chạy trên mặt tán cây. Mỗi vệt là dãy điểm [góc, độ cao]. */
export const STEP = .03, MOST = 1600, LOW = BASE + .1, HIGH = TOP - .04;
const surface = (a, y) => { const r = radiusAt(y) + .075; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
const raw = hex => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace);

export function makeTrails(time) {
  const scale = { value: 800 }, group = new THREE.Group();
  const line = tint => new THREE.ShaderMaterial({ uniforms: { time, scale, ...tint, ...swayUniforms }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    // lõi che màu lá để giữ đúng màu đã chọn, quầng sáng thì cộng thêm
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: SWAY + `attribute vec3 dir; attribute vec2 edge; uniform float scale; varying float s, l;
      void main(){ s = edge.x; l = edge.y; vec4 p = modelViewMatrix * vec4(position + sway(position), 1.); vec3 d = (modelViewMatrix * vec4(dir, 0.)).xyz;
        p.xyz += normalize(cross(d, p.xyz) + vec3(1e-6)) * s * max(.045, 5. * -p.z / scale); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 tint; uniform float time, total, boost; varying float s, l; float h(float n){ return fract(sin(n * 91.7) * 43758.5); }
      void main(){ float e = abs(s), core = exp(-e * e * 62.), halo = pow(1. - e, 3.) * .3;
        float flow = .72 + .28 * sin(l * 7. - time * 1.9) * sin(l * 2.6 + time * .8), k = floor(l * 40.), f = fract(l * 40.) * 2. - 1., grain = (1. - f * f) * pow(abs(sin(time * (1. + h(k) * 2.4) + h(k + 7.) * 6.28)), 12.);
        float run = pow(fract(l * .22 - time * .16), 16.), ends = smoothstep(0., .16, l) * smoothstep(0., .16, total - l);
        vec3 deep = pow(tint, vec3(1.7));
        vec3 c = deep * halo * (1.5 + run * 2.) + mix(deep, tint, .55) * core + vec3(1.) * exp(-e * e * 150.) * (.1 + grain * .75 + run * .6);
        gl_FragColor = vec4(c * flow * ends * boost, core * .9 * ends); }` });
  const spark = tint => new THREE.ShaderMaterial({ uniforms: { time, scale, ...tint, ...swayUniforms }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: SWAY + `attribute vec4 seed; uniform float time, scale; varying float a, b; void main(){ float s = abs(sin(time * seed.y + seed.x)); b = step(.08, seed.z); a = pow(s, mix(4., 9., b)); vec4 p = modelViewMatrix * vec4(position + sway(position), 1.); gl_Position = projectionMatrix * p; gl_PointSize = max(2.4, scale * seed.z * (.55 + .45 * a) / -p.z); }`,
    fragmentShader: `uniform vec3 tint; uniform float boost; varying float a, b; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); if (r > 1.) discard;
      float d = exp(-r * r * mix(7., 60., b)), ray = b * (exp(-abs(p.x) * 26.) * exp(-abs(p.y) * 3.4) + exp(-abs(p.y) * 26.) * exp(-abs(p.x) * 3.4)) * (1. - r);
      gl_FragColor = vec4((mix(tint, vec3(1.), .4) * d + mix(tint, vec3(1.), .15) * ray * .85) * a * boost, 1.); }` });

  function trail(hex) {
    const tint = { tint: { value: raw(hex) }, total: { value: 0 }, boost: { value: 1 } }, pts = [], at = [], len = [];
    const ribbon = new THREE.Mesh(new THREE.BufferGeometry(), line(tint)), dots = new THREE.Points(new THREE.BufferGeometry(), spark(tint));
    ribbon.frustumCulled = dots.frustumCulled = false; ribbon.renderOrder = 2; dots.renderOrder = 3;
    let room = 0, pos, dir, edge, dp, ds, made = 0;
    const attr = (g, k, n, size) => { const old = g.attributes[k], a = new THREE.BufferAttribute(new Float32Array(n * size), size); if (old) a.array.set(old.array); g.setAttribute(k, a); return a; };
    const grow = () => {
      room = Math.max(256, room * 2); const g = ribbon.geometry, d = dots.geometry; g.dispose(); d.dispose();
      pos = attr(g, 'position', room * 2, 3); dir = attr(g, 'dir', room * 2, 3); edge = attr(g, 'edge', room * 2, 2); dp = attr(d, 'position', room * 2, 3); ds = attr(d, 'seed', room * 2, 4);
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
        // hạt lấp lánh rải dọc theo vệt, cứ mười mấy hạt thì có một hạt toé tia
        while (made < room * 2 && made * .042 < len[i]) {
          const j = V(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(Math.random() * .085), big = Math.random() < .075;
          dp.setXYZ(made, p.x * 1.012 + j.x, p.y + j.y, p.z * 1.012 + j.z); ds.setXYZW(made++, Math.random() * TAU, .5 + Math.random() * 1.5, big ? .16 + Math.random() * .12 : .018 + Math.random() * .026, 0);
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
