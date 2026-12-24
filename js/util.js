import * as THREE from '../vendor/three.module.min.js';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
export { THREE, mergeGeometries };

export const TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const rng = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function canvas(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  return c;
}
export function texture(source, { color = true, repeat = 1, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(source);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  Array.isArray(repeat) ? t.repeat.set(...repeat) : t.repeat.set(repeat, repeat);
  t.anisotropy = aniso;
  return t;
}
/* Nhiễu lặp liền mạch, trả về mảng size x size trong khoảng 0..1 */
export function noise(size, cells, octaves, seed) {
  const r = rng(seed), out = new Float32Array(size * size);
  let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++) {
    const n = cells << o, g = Float32Array.from({ length: n * n }, r);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x / size * n, v = y / size * n, i = u | 0, j = v | 0;
      const a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), i1 = (i + 1) % n, j1 = (j + 1) % n;
      out[y * size + x] += amp * lerp(lerp(g[j * n + i], g[j * n + i1], s), lerp(g[j1 * n + i], g[j1 * n + i1], s), t);
    }
    sum += amp; amp *= .55;
  }
  return out.map(v => v / sum);
}
export function normalTexture(h, size, strength, repeat = 1) {
  const c = canvas(size, size, g => {
    const im = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const at = (a, b) => h[((b + size) % size) * size + (a + size) % size];
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      im.data[i] = (dx / l * .5 + .5) * 255; im.data[i + 1] = (dy / l * .5 + .5) * 255; im.data[i + 2] = (1 / l * .5 + .5) * 255; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  return texture(c, { color: false, repeat });
}
/* Dải ruy băng chạy theo các điểm, bề rộng theo hướng side */
export function strip(points, side, width) {
  const n = points.length, pos = [], uv = [], idx = [];
  points.forEach((p, i) => {
    const u = i / (n - 1), w = width(u) / 2, s = typeof side === 'function' ? side(u) : side;
    pos.push(p.x - s.x * w, p.y - s.y * w, p.z - s.z * w, p.x + s.x * w, p.y + s.y * w, p.z + s.z * w);
    uv.push(0, u * 3, 1, u * 3);
    if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/* Ống có bán kính thay đổi theo đường cong */
export function taper(curve, radius, seg = 24, round = 16) {
  const f = curve.computeFrenetFrames(seg), pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPointAt(u);
    for (let j = 0; j <= round; j++) {
      const a = j / round * TAU, r = radius(u, a), c = Math.cos(a) * r, s = Math.sin(a) * r, N = f.normals[i], B = f.binormals[i];
      pos.push(p.x + N.x * c + B.x * s, p.y + N.y * c + B.y * s, p.z + N.z * c + B.z * s);
      uv.push(j / round, u);
      if (i && j) { const w = round + 1, a0 = (i - 1) * w + j - 1, b0 = i * w + j - 1; idx.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const spline = pts => new THREE.CatmullRomCurve3(pts.map(p => V(...p)));
export const moved = (g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) => {
  const S = Array.isArray(s) ? V(...s) : V(s, s, s);
  return g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), S));
};
