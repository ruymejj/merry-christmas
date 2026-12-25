import { THREE, TAU, V, canvas, lerp, mergeGeometries, rng, texture } from './util.js';
import { h0 } from './world.js';

/* Ngôi làng xa trên sườn đồi: mọi căn nhà gộp vào một khối, chung một ảnh mặt tiền, đèn là các điểm sáng */
const CELL = 256, COLS = 8, WALLS = ['plaster', 'planks', 'logs', 'stone', 'ochre', 'slate'];
const STYLE = {
  plaster: ['#b9a88c', '#3f2817'], planks: ['#5e2a20', '#d6c8b0'], logs: ['#59391f', '#2c1a0e'],
  stone: ['#77746f', '#3b332c'], ochre: ['#a87a42', '#4a2c18'], slate: ['#44525c', '#cfc8ba'],
};

/* Một cặp ảnh: màu tường và phần tự phát sáng (cửa sổ, đèn hiên) */
function facades() {
  const wide = CELL * COLS, high = CELL * 2, mk = () => { const c = canvas(wide, high, () => {}); return [c, c.getContext('2d')]; };
  const [colour, g] = mk(), [light, e] = mk(), q = rng(23);
  e.fillStyle = '#000'; e.fillRect(0, 0, wide, high);
  const cell = (c, r, draw) => { for (const x of [g, e]) { x.save(); x.beginPath(); x.rect(c * CELL, r * CELL, CELL, CELL); x.clip(); x.translate(c * CELL, r * CELL); } draw(); g.restore(); e.restore(); };
  const halo = (x, y, r, a) => { const k = e.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, `rgba(255,140,48,${a})`); k.addColorStop(1, 'rgba(255,120,30,0)'); e.fillStyle = k; e.fillRect(x - r, y - r, r * 2, r * 2); };
  const pane = (x, y, w, h, trim, { arch = 0, bars = 2, dim = 1 } = {}) => {
    const path = (c, m) => { c.beginPath(); if (arch) { c.moveTo(x - w / 2 - m, y + h + m); c.lineTo(x - w / 2 - m, y + w / 2); c.arc(x, y + w / 2, w / 2 + m, Math.PI, 0); c.lineTo(x + w / 2 + m, y + h + m); } else c.rect(x - w / 2 - m, y - m, w + m * 2, h + m * 2); };
    halo(x, y + h * .6, Math.max(w, h) * 1.25, .34 * dim);
    path(g, 4); g.fillStyle = trim; g.fill(); path(e, 4); e.fillStyle = '#160a03'; e.fill();
    path(g, 0); g.fillStyle = '#20130a'; g.fill();
    e.save(); path(e, 0); e.clip(); e.globalAlpha = dim;
    const k = e.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, '#c4681c'); k.addColorStop(.55, '#ffab45'); k.addColorStop(1, '#ffc871'); e.fillStyle = k; e.fillRect(x - w / 2, y, w, h);
    const s = e.createRadialGradient(x + (q() - .5) * w * .5, y + h * .55, 0, x, y + h * .55, h * .55); s.addColorStop(0, 'rgba(255,238,190,.95)'); s.addColorStop(1, 'rgba(255,190,90,0)'); e.fillStyle = s; e.fillRect(x - w / 2, y, w, h);
    if (!arch) { e.fillStyle = 'rgba(120,42,12,.6)'; for (const d of [-1, 1]) { e.beginPath(); e.moveTo(x + d * w / 2, y); e.lineTo(x + d * w * .1, y); e.quadraticCurveTo(x + d * w * .3, y + h * .45, x + d * w * .36, y + h); e.lineTo(x + d * w / 2, y + h); e.fill(); } }
    e.globalAlpha = 1; e.fillStyle = '#1c0d04'; const t = Math.max(2, w * .07);
    e.fillRect(x - t / 2, y, t, h); for (let i = 1; i <= bars; i++) e.fillRect(x - w / 2, y + h * i / (bars + 1) - 1.5, w, 3);
    e.restore();
    if (!arch) { g.fillStyle = '#e6edf8'; g.beginPath(); g.ellipse(x, y + h + 6, w * .66, 5, 0, 0, TAU); g.fill(); e.fillStyle = 'rgba(255,150,60,.22)'; e.fillRect(x - w * .6, y + h + 3, w * 1.2, 5); }
  };
  const wall = (kind, side) => {
    const [base, beam] = STYLE[kind]; g.fillStyle = base; g.fillRect(0, 0, CELL, CELL);
    for (let i = 0; i < 900; i++) { g.fillStyle = q() > .5 ? 'rgba(255,240,220,.05)' : 'rgba(0,0,0,.08)'; g.fillRect(q() * CELL, q() * CELL, 3 + q() * 14, 2 + q() * 4); }
    if (kind === 'planks' || kind === 'slate') for (let y = 0; y < CELL; y += side ? 20 : 11) { g.fillStyle = 'rgba(0,0,0,.34)'; g.fillRect(0, y, CELL, 2.5); }
    if (kind === 'logs') for (let y = 0; y < CELL; y += side ? 34 : 18) { const k = g.createLinearGradient(0, y, 0, y + (side ? 34 : 18)); k.addColorStop(0, 'rgba(255,220,170,.16)'); k.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = k; g.fillRect(0, y, CELL, side ? 34 : 18); }
    if (kind === 'stone') for (let y = 0; y < CELL; y += 16) for (let x = -(y % 32) / 2; x < CELL; x += 24 + q() * 10) { g.fillStyle = `rgba(${q() > .5 ? '20,16,12' : '220,205,180'},${.08 + q() * .16})`; g.fillRect(x, y, 22, 14); }
    if (kind === 'plaster' || kind === 'ochre') {
      g.strokeStyle = beam; g.lineWidth = 8; g.beginPath();
      for (const x of side ? [4, 64, 128, 192, 252] : [4, 88, 168, 252]) { g.moveTo(x, 0); g.lineTo(x, CELL); }
      g.moveTo(0, side ? 5 : 126); g.lineTo(CELL, side ? 5 : 126);
      if (!side) { g.moveTo(88, 126); g.lineTo(44, 60); g.moveTo(168, 126); g.lineTo(212, 60); }
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, CELL - 14, CELL, 14);
    return beam;
  };
  WALLS.forEach((kind, i) => {
    cell(i, 0, () => {
      const trim = wall(kind, false), door = [128, 78, 178, 128, 82, 128][i];
      halo(door, 170, 70, .5);
      g.fillStyle = trim; g.fillRect(door - 21, 170, 42, 86); g.fillStyle = ['#5a1c18', '#2c3a2c', '#7a4a22', '#233646', '#54201a', '#6a2018'][i]; g.fillRect(door - 16, 175, 32, 81);
      e.fillStyle = '#ffbe5e'; e.fillRect(door - 9, 182, 18, 15); e.fillStyle = '#1c0d04'; e.fillRect(door - 1.5, 182, 3, 15);
      g.strokeStyle = '#2f5a34'; g.lineWidth = 5; g.beginPath(); g.arc(door, 212, 8, 0, TAU); g.stroke();
      for (const x of door === 128 ? [54, 202] : door < 128 ? [152, 212] : [44, 104]) pane(x, 168, 36, 44, trim);
      if (i % 2) { pane(98, 78, 28, 36, trim); pane(158, 78, 28, 36, trim); } else pane(128, 70, 38, 44, trim, { bars: 1 });
    });
    cell(i, 1, () => { const trim = wall(kind, true); [38, 98, 158, 218].forEach((x, k) => pane(x, 76, 32, 104, trim, { dim: (i + k) % 5 === 3 ? .12 : 1 })); });
  });
  const stone = () => { const t = wall('stone', false); g.fillStyle = 'rgba(214,205,190,.32)'; g.fillRect(0, 0, CELL, CELL); return t; };
  cell(6, 0, () => { stone(); pane(128, 34, 62, 66, '#d9d0bf', { arch: 1, bars: 1 }); pane(128, 150, 74, 106, '#d9d0bf', { arch: 1, bars: 3 }); });
  cell(6, 1, () => { stone(); for (const x of [34, 97, 160, 223]) pane(x, 48, 30, 146, '#d9d0bf', { arch: 1, bars: 3 }); });
  cell(7, 0, () => { g.fillStyle = '#fff'; g.fillRect(0, 0, CELL, CELL); });
  cell(7, 1, () => {
    g.fillStyle = '#6d3a2a'; g.fillRect(0, 0, 128, CELL); for (let y = 0; y < CELL; y += 14) for (let x = -(y % 28) / 2; x < 128; x += 28) { g.fillStyle = `rgba(0,0,0,${.1 + q() * .3})`; g.fillRect(x, y, 26, 12); }
    g.fillStyle = '#2a1a10'; g.fillRect(128, 0, 128, CELL);
  });
  return [texture(colour), texture(light)];
}

export function makeVillage(time) {
  const q = rng(2024), parts = [], glints = [], smoke = [], spill = [], m = new THREE.Matrix4(), one = V(1, 1, 1), up = V(0, 1, 0);
  const SNOW = [7, 0, .5, .5], WOOD = [7, 1, .75, .5];
  /* đưa một khối về cùng kiểu dữ liệu: toạ độ, pháp tuyến, ô ảnh, màu nhuộm */
  const add = (geo, at, tint, cell) => {
    const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, col = new Float32Array(n * 3), uv = g.attributes.uv || new THREE.BufferAttribute(new Float32Array(n * 2), 2);
    for (let i = 0; i < n; i++) {
      col.set(tint, i * 3);
      const [c, r, fu, fv] = cell, u = fu ?? THREE.MathUtils.clamp(uv.getX(i), .008, .992), v = fv ?? THREE.MathUtils.clamp(uv.getY(i), .008, .992); uv.setXY(i, (c + u) / COLS, 1 - (r + 1 - v) / 2);
    }
    g.setAttribute('uv', uv); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    g.clearGroups(); parts.push(g.applyMatrix4(at));
  };
  /* mặt phẳng nhiều cạnh có sẵn toạ độ ảnh; pts theo chiều ngược kim đồng hồ khi nhìn từ ngoài */
  const face = (pts, uvs, at, tint, cell) => {
    const g = new THREE.BufferGeometry(), idx = []; for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flat(), 2)); g.setIndex(idx); g.computeVertexNormals(); add(g, at, tint, cell);
  };
  const box = (w, h, d, x, y, z, at, tint, cell) => add(new THREE.BoxGeometry(w, h, d).translate(x, y, z), at, tint, cell);
  const place = (x, z, yaw, w, l) => {
    let y = 9; for (const a of [-1, 1]) for (const b of [-1, 1]) y = Math.min(y, h0(x + a * w / 2, z + b * l / 2));
    return new THREE.Matrix4().compose(V(x, y + .03, z), new THREE.Quaternion().setFromAxisAngle(up, yaw), one);
  };
  const glint = (p, at, size, power, speed, ray = 0) => { const v = V(...p).applyMatrix4(at); glints.push({ v, size, power, speed, ray }); return v; };
  /* mái dốc: lớp gỗ mỏng ở dưới, lớp tuyết dày bo tròn ở trên */
  const roof = (w, l, h, g, at, tint) => {
    const slope = g / (w / 2), slab = (ov, t0, t1, bevel) => {
      const x = w / 2 + ov, y = h - ov * slope, s = new THREE.Shape(); s.moveTo(-x, y + t0); s.lineTo(0, h + g + t0); s.lineTo(x, y + t0); s.lineTo(x, y + t1 * .8);
      s.lineTo(w * .1, h + g + t1 - w * .1 * slope); s.quadraticCurveTo(0, h + g + t1 + .012, -w * .1, h + g + t1 - w * .1 * slope); s.lineTo(-x, y + t1 * .8); s.closePath();
      const d = l + ov * 1.7; return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 4 }).translate(0, 0, -d / 2);
    };
    add(slab(.1, 0, .035, 0), at, [.5, .5, .55], WOOD); add(slab(.115, .045, .115, .022), at, tint, SNOW);
  };
  const walls = (w, l, h, g, at, tint, col) => {
    const H = h + g, a = w / 2, b = l / 2, side = [[0, -.2], [1, -.2], [1, 1], [0, 1]];
    for (const d of [1, -1]) {
      face([[-a * d, -.2, b * d], [a * d, -.2, b * d], [a * d, h, b * d], [0, H, b * d], [-a * d, h, b * d]], [[0, -.2], [1, -.2], [1, h / H], [.5, 1], [0, h / H]], at, tint, [col, 0]);
      face([[a * d, -.2, b * d], [a * d, -.2, -b * d], [a * d, h, -b * d], [a * d, h, b * d]], side, at, tint, [col, 1]);
    }
  };
  const snowTint = () => { const k = .135 + q() * .045; return [k * .82, k * .95, k * 1.25]; };

  function house(x, z, yaw, k = 1) {
    const w = (1.02 + q() * .3) * k, l = (1.25 + q() * .55) * k, h = (.62 + q() * .2) * k, g = w * (.5 + q() * .14), at = place(x, z, yaw, w, l), s = .3 + q() * .12;
    walls(w, l, h, g, at, [s, s, s * 1.08], q() * WALLS.length | 0); roof(w, l, h, g, at, snowTint());
    const cx = w * .24 * (q() > .5 ? 1 : -1), cz = (q() - .5) * l * .6, top = h + g + .16 * k;
    box(.15 * k, .5 * k, .15 * k, cx, top - .22 * k, cz, at, [.5, .5, .5], [7, 1, .25]); box(.19 * k, .05, .19 * k, cx, top + .05 * k, cz, at, snowTint(), SNOW);
    if (q() < .5) smoke.push(V(cx, top + .1, cz).applyMatrix4(at));
    glint([0, h * .45, l / 2 + .05], at, .9 * k, .3, .5); glint([0, h + g * .32, l / 2 + .05], at, .5 * k, .24, .7);
    for (const d of [1, -1]) glint([d * (w / 2 + .05), h * .5, 0], at, .8 * k, .2, .5);
    spill.push([V(0, 0, l / 2 + .34).applyMatrix4(at), 1.05 * k, .9], [V(w / 2 + .3, 0, 0).applyMatrix4(at), .75 * k, .6], [V(-w / 2 - .3, 0, 0).applyMatrix4(at), .75 * k, .6]);
    // dây đèn nháy dọc mép mái
    if (q() < .72) {
      const o = .125, y = h - o * g / (w / 2), f = l / 2 + .13;
      for (let i = 0; i <= 14; i++) { const t = i / 14 * 2 - 1; glint([t * (w / 2 + o), lerp(h + g + .02, y, Math.abs(t)), f], at, .085, 1, 1.2 + q() * 3, q() < .1 ? 1 : 0); }
      for (const d of [1, -1]) for (let i = 1; i < 12; i++) glint([d * (w / 2 + o + .02), y - .01, f - i / 12 * (l + .24)], at, .08, .9, 1.2 + q() * 3);
    }
  }
  function church(x, z, yaw) {
    const w = 1.25, l = 2.1, h = .95, g = .8, at = place(x, z, yaw, w, l).scale(V(.78, .78, .78)), t = [.36, .36, .42], T = .62, f = l / 2 + T / 2 - .12, H = 2.15;
    walls(w, l, h, g, at, t, 6); roof(w, l, h, g, at, snowTint());
    const tower = at.clone().multiply(m.makeTranslation(0, 0, f)), a = T / 2, u = [[0, -.1], [1, -.1], [1, 1], [0, 1]];
    for (let i = 0; i < 4; i++) face([[-a, -.2, a], [a, -.2, a], [a, H, a], [-a, H, a]], u, tower.clone().multiply(m.makeRotationY(i * Math.PI / 2)), t, [6, 0]);
    box(T + .12, .07, T + .12, 0, H + .03, 0, tower, snowTint(), SNOW);
    add(new THREE.ConeGeometry(T * .72, 1.25, 4, 1).rotateY(Math.PI / 4).translate(0, H + .68, 0), tower, snowTint(), SNOW);
    box(.025, .3, .025, 0, H + 1.42, 0, tower, [2.4, 1.7, .8], SNOW); box(.15, .025, .025, 0, H + 1.47, 0, tower, [2.4, 1.7, .8], SNOW);
    glint([0, H + 1.45, .05], tower, .34, .7, .8, 1); glint([0, H - .5, a + .05], tower, 1.1, .4, .4); glint([0, .4, a + .05], tower, 1.3, .4, .4);
    for (const d of [1, -1]) glint([d * (w / 2 + .05), h * .5, -.1], at, 1.3, .32, .4);
    spill.push([V(0, 0, a + .5).applyMatrix4(tower), 1.5, 1], [V(w / 2 + .4, 0, 0).applyMatrix4(at), 1.1, .7], [V(-w / 2 - .4, 0, 0).applyMatrix4(at), 1.1, .7]);
  }
  function lamp(x, z) {
    const at = place(x, z, 0, .1, .1).scale(V(.72, .72, .72)); box(.026, .62, .026, 0, .3, 0, at, [.3, .3, .3], WOOD); box(.1, .03, .1, 0, .68, 0, at, snowTint(), SNOW);
    glint([0, .62, .04], at, .12, 1, .6, 1); glint([0, .62, .05], at, .72, .42, .6); spill.push([V(x, 0, z), .72, .8]);
  }
  function litTree(x, z, k) {
    const at = place(x, z, 0, .2, .2), H = 1.39 * k; glint([0, H, .1], at, .3, .9, .9, 1);
    for (let i = 0; i < 46; i++) { const t = 1 - Math.sqrt(1 - i / 48), a = i * 2.4, r = .36 * k * (1 - t) + .02; glint([Math.sin(a) * r, .14 * k + t * H * .84, .06 + Math.abs(Math.cos(a)) * .1], at, .085, 1, 1 + q() * 3); }
    glint([0, H * .45, .2], at, 1.5, .24, .5); spill.push([V(x, 0, z + .4), 1.3, .9]);
  }

  // nhà thờ và vài căn đặt tay để màn hình điện thoại hẹp vẫn thấy, còn lại rải ngẫu nhiên, không chồng nhau
  const taken = [[4.5, -32.6, 1.25], [-4.6, -28.3, .7]], free = (x, z, r) => taken.every(([a, b, s]) => Math.hypot(a - x, (b - z) * .8) > r + s);
  church(4.5, -33, -.24);
  const tree = [-4.6, -28.3, .8]; litTree(...tree);
  const settle = (x, z, yaw) => { taken.push([x, z, .62]); house(x, z, yaw, .7 + q() * .1); };
  for (const [x, z, yaw] of [[-3.1, -29, .5], [-5.7, -29.6, -.4], [-4.1, -30.9, .2], [3.1, -29.3, -.5], [5.4, -29.2, .4], [2.6, -31.6, .35], [-2.6, -32.6, -.4]]) settle(x, z, yaw);
  for (let i = 0; i < 900 && taken.length < 56; i++) { const x = (q() * 2 - 1) * 15.6, z = -28 - q() * 8.6 - Math.abs(x) * .06; if (free(x, z, .62)) settle(x, z, (q() - .5) * 1.7); }
  for (let i = 0, n = 0; i < 900 && n < 26; i++) { const x = (q() * 2 - 1) * 14.5, z = -27.2 - q() * 7.5; if (free(x, z, .16)) { taken.push([x, z, .5]); lamp(x, z); n++; } }
  const pines = [tree]; for (let i = 0; i < 900 && pines.length < 20; i++) { const x = (q() * 2 - 1) * 15.5, z = -27 - q() * 9; if (free(x, z, .12)) { taken.push([x, z, .2]); pines.push([x, z, .35 + q() * .4]); } }

  const group = new THREE.Group(), [map, emissiveMap] = facades();
  const homes = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshStandardMaterial({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 1.7, vertexColors: true, roughness: .92, envMapIntensity: .6, fog: false }));
  group.add(homes);

  /* quầng sáng ấm phía sau làng */
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(44, 13), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 u; void main(){ float r = length(u); float f = smoothstep(1., 0., r); gl_FragColor = vec4(vec3(.17, .088, .03) * f * f, 1.); }' }));
  haze.position.set(0, 2.2, -36.6);
  const mist = haze.clone(); mist.scale.set(.9, .42, 1); mist.position.set(0, 1.3, -26.4); group.add(haze, mist);

  /* đèn: quầng mờ, bóng nhỏ nhấp nháy, vài điểm có tia */
  const n = glints.length, P = new Float32Array(n * 3), S = new Float32Array(n * 4), L = new Float32Array(n), scale = { value: 800 };
  glints.forEach((o, i) => { P.set([o.v.x, o.v.y, o.v.z], i * 3); S.set([q() * TAU, o.speed, o.size, o.power], i * 4); L[i] = o.ray; });
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('seed', new THREE.BufferAttribute(S, 4)); G.setAttribute('ray', new THREE.BufferAttribute(L, 1));
  const lights = new THREE.Points(G, new THREE.ShaderMaterial({ uniforms: { time, scale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 seed; attribute float ray; uniform float time, scale; varying float a, b, soft; void main(){ float s = sin(time * seed.y + seed.x); soft = step(.3, seed.z) * (1. - ray); a = seed.w * mix(.25 + .75 * s * s, .86 + .14 * s, soft); b = ray; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; float w = scale * seed.z / -p.z; gl_PointSize = max(w * (1. + ray * 4.5), 2.6); }',
    fragmentShader: 'varying float a, b, soft; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); if (r > 1.) discard; float f = 1. - r; vec3 c = vec3(1., .67, .27) * f * f * f * mix(.9, 1., soft) + vec3(1., .84, .5) * exp(-r * r * mix(9., 40., b)) * (1. - soft); c += b * vec3(1., .78, .42) * (exp(-abs(p.x) * 30.) * exp(-abs(p.y) * 4.) + exp(-abs(p.y) * 30.) * exp(-abs(p.x) * 4.)) * f * .8; gl_FragColor = vec4(c * a, 1.); }' }));
  lights.frustumCulled = false; group.add(lights);

  /* khói bếp */
  const PER = 9, N = smoke.length * PER, sp = new Float32Array(N * 3), ss = new Float32Array(N * 2);
  smoke.forEach((v, i) => { for (let j = 0; j < PER; j++) { sp.set([v.x, v.y, v.z], (i * PER + j) * 3); ss.set([j / PER, i * 1.7], (i * PER + j) * 2); } });
  const Q = new THREE.BufferGeometry(); Q.setAttribute('position', new THREE.BufferAttribute(sp, 3)); Q.setAttribute('seed', new THREE.BufferAttribute(ss, 2));
  const puffs = new THREE.Points(Q, new THREE.ShaderMaterial({ uniforms: { time, scale }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec2 seed; uniform float time, scale; varying float a; void main(){ float t = fract(seed.x + time * .05); vec3 p = position + vec3(sin(t * 5. + seed.y + time * .2) * .1 * t + t * t * .7, t * 1.5, 0.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = scale * (.12 + .62 * t) / -v.z; a = smoothstep(0., .12, t) * (1. - t) * (1. - t) * .3; }',
    fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; float f = max(0., 1. - r); gl_FragColor = vec4(.4, .4, .47, f * f * a); }' }));
  puffs.frustumCulled = false; group.add(puffs);

  /* ánh đèn hắt xuống tuyết, vẽ thành một tấm ảnh phủ lên mặt đất */
  const glow = texture(canvas(1024, 640, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter';
    const spot = (v, r, a, c) => { const x = (v.x + 20) / 40 * w, y = (v.z + 42) / 26 * h, R = r * 1.7 / 40 * w, k = g.createRadialGradient(x, y, 0, x, y, R); k.addColorStop(0, `rgba(${c},${a})`); k.addColorStop(.35, `rgba(${c},${a * .42})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(x - R, y - R, R * 2, R * 2); };
    for (const [v, r, a] of spill) { spot(v, r, a * .5, '255,180,94'); spot(v, r * 2.4, a * .13, '230,152,80'); }
  }), { color: false });
  glow.wrapS = glow.wrapT = THREE.ClampToEdgeWrapping;
  return { group, scale, glow, pines };
}
