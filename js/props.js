import { THREE, TAU, V, canvas, lerp, mergeGeometries, moved, noise, normalTexture, rng, smooth, spline, strip, taper, texture } from './util.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';

const DS = THREE.DoubleSide;
const std = o => new THREE.MeshStandardMaterial(o);
const phys = o => new THREE.MeshPhysicalMaterial(o);

/* ---------- Chất liệu ---------- */
const fine = noise(256, 32, 3, 11);
const grain = normalTexture(fine, 256, 2.2, 3);
const knitCanvas = (a, b, stripes) => canvas(256, 256, (g, w) => {
  g.fillStyle = a; g.fillRect(0, 0, w, w);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const X = x * 16, Y = y * 16, base = stripes && y % 8 < 2 ? b : a;
    for (const d of [0, 1]) {
      g.save(); g.translate(X + (d ? 12 : 4), Y + 8); g.rotate(d ? .5 : -.5);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(0, 1.6, 4.6, 9.6, 0, 0, TAU); g.fill();
      g.fillStyle = base; g.beginPath(); g.ellipse(0, 0, 4, 9, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(-1, -1, 1.6, 6.5, 0, 0, TAU); g.fill(); g.restore();
    }
  }
});
const fluff = normalTexture(noise(128, 16, 3, 4), 128, 5, 2);
const cookie = canvas(256, 256, (g, w) => {
  const n = noise(256, 6, 5, 8), q = rng(2), im = g.createImageData(w, w);
  for (let i = 0; i < w * w; i++) { const v = .72 + n[i] * .5 + (q() - .5) * .1; im.data.set([158 * v, 92 * v, 46 * v, 255], i * 4); }
  g.putImageData(im, 0, 0);
});
export const M = {
  gold: std({ color: 0xf2bd58, metalness: 1, roughness: .27, envMapIntensity: 2.2, emissive: 0x6b3a08, emissiveIntensity: .35 }),
  satinGold: std({ color: 0xc9953e, metalness: 1, roughness: .46, normalMap: grain, normalScale: new THREE.Vector2(.15, .15) }),
  silver: std({ color: 0xf2f5fa, metalness: 1, roughness: .22, envMapIntensity: 2.4 }),
  red: phys({ color: 0x8e0b16, metalness: .55, roughness: .16, clearcoat: 1, clearcoatRoughness: .04 }),
  green: phys({ color: 0x0d4a30, metalness: .5, roughness: .3, clearcoat: .7, clearcoatRoughness: .15 }),
  glass: phys({ color: 0xeaf4ff, metalness: 0, roughness: .03, transparent: true, opacity: .34, clearcoat: 1, clearcoatRoughness: .02, envMapIntensity: 2.6, side: DS }),
  ice: phys({ color: 0xe8f4ff, emissive: 0x7fb4e8, emissiveIntensity: .22, metalness: .25, roughness: .12, clearcoat: 1, transparent: true, opacity: .9, envMapIntensity: 2 }),
  velvet: phys({ color: 0x7c0a14, roughness: .85, sheen: 1, sheenColor: new THREE.Color(0xff5a5a), sheenRoughness: .4, normalMap: grain, normalScale: new THREE.Vector2(.25, .25), side: DS }),
  fleece: std({ color: 0xf3efe8, roughness: 1, normalMap: fluff, normalScale: new THREE.Vector2(1.6, 1.6) }),
  cookie: std({ map: texture(cookie, { repeat: 5 }), bumpMap: texture(cookie, { color: false, repeat: 5 }), bumpScale: 2, roughness: .88 }),
  icing: std({ color: 0xfbf7ef, roughness: .5 }),
  leaf: std({ color: 0x14401f, roughness: .32, side: DS }),
  berry: phys({ color: 0xa30d14, roughness: .2, clearcoat: 1 }),
  coal: std({ color: 0x141416, roughness: .62, flatShading: true }),
  wood: std({ color: 0x4a3322, roughness: .95, bumpMap: texture(cookie, { color: false, repeat: 3 }), bumpScale: 3, side: DS }),
  carrot: std({ color: 0xc9581a, roughness: .7, side: DS }),
  string: std({ color: 0xb99a5a, roughness: .7 }),
};
{
  const k = knitCanvas('#8f1720', '#efe6d6', true), s = knitCanvas('#1f4a34', '#e9dfcb', true);
  M.knit = std({ map: texture(k, { repeat: 6 }), bumpMap: texture(k, { color: false, repeat: 6 }), bumpScale: 2.4, roughness: .95 });
  M.scarf = std({ map: texture(s, { repeat: [1, 6] }), bumpMap: texture(s, { color: false, repeat: [1, 6] }), bumpScale: 2.4, roughness: .95, side: DS });
  const candy = canvas(128, 128, (g, w) => {
    g.fillStyle = '#f6efe9'; g.fillRect(0, 0, w, w); g.fillStyle = '#b3111e';
    for (let i = -2; i < 3; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64 + 64); g.lineTo(w, i * 64 + 96); g.lineTo(0, i * 64 + 32); g.fill(); g.beginPath(); g.moveTo(0, i * 64 + 42); g.lineTo(w, i * 64 + 106); g.lineTo(w, i * 64 + 111); g.lineTo(0, i * 64 + 47); g.fill(); }
  });
  M.candy = phys({ map: texture(candy, { repeat: [1, 5] }), roughness: .2, clearcoat: 1, clearcoatRoughness: .08, side: DS });
}
export const snowNormal = normalTexture(noise(256, 8, 5, 21), 256, 5, [5, 3]);
M.snow = std({ color: 0xeff4fc, roughness: .92, normalMap: snowNormal, normalScale: new THREE.Vector2(.75, .75) });
export const ribbonMat = color => phys({ color, roughness: .34, metalness: .12, sheen: .6, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .5), sheenRoughness: .3, side: DS });

const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; return o; };
const group = (...a) => { const g = new THREE.Group(); g.add(...a); return g; };
const extrude = (shape, depth, bevel, seg = 4) => new THREE.ExtrudeGeometry(shape, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: 20 }).translate(0, 0, -(depth / 2 - bevel));
const outline = (half, mirror = true) => {
  const pts = half.map(p => new THREE.Vector2(...p));
  if (mirror) for (let i = half.length - 2; i > 0; i--) pts.push(new THREE.Vector2(-half[i][0], half[i][1]));
  const s = new THREE.Shape(); s.moveTo(pts[0].x, pts[0].y); s.splineThru([...pts.slice(1), pts[0]]); return s;
};
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(...p))).getPoints(36), seg);

/* Sao nhiều cánh có gờ nổi như kim loại dập */
const facetStar = (n, R, r, depth) => {
  const pos = [], P = i => { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q, 0]; };
  for (let i = 0; i < n * 2; i++) { const a = P(i), b = P(i + 1); pos.push(0, 0, depth, ...a, ...b, 0, 0, -depth, ...b, ...a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
};
const flakeGeo = R => {
  const parts = [], bar = (x, y, a, l, w) => parts.push(moved(new THREE.CylinderGeometry(w * .55, w, l, 6), x - Math.sin(a) * l / 2, y + Math.cos(a) * l / 2, 0, 0, 0, a));
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6, at = k => [-Math.sin(a) * R * k, Math.cos(a) * R * k];
    bar(0, 0, a, R, R * .062);
    for (const [k, l] of [[.36, .24], [.58, .3], [.78, .18]]) for (const d of [-1, 1]) bar(...at(k), a + d * 1.02, R * l, R * .044);
    parts.push(moved(new THREE.SphereGeometry(R * .05, 8, 6), ...at(1), 0));
  }
  parts.push(moved(new THREE.CylinderGeometry(R * .15, R * .15, R * .1, 6), 0, 0, 0, Math.PI / 2));
  return mergeGeometries(parts);
};
const loopPts = (L, high, tilt) => Array.from({ length: 25 }, (_, i) => {
  const a = i / 24 * TAU, x = (1 - Math.cos(a)) / 2 * L, y = Math.sin(a) * high * (.55 + .45 * x / L);
  return V(x * Math.cos(tilt) - y * Math.sin(tilt), x * Math.sin(tilt) + y * Math.cos(tilt), 0);
});
/* Nơ cánh hoa cho hộp quà */
const rosette = (s, w) => {
  const parts = [];
  [[8, 1, .08, .27], [7, .84, .52, .24], [5, .62, .98, .2], [1, .42, 1.57, .17]].forEach(([n, L, tilt, h], k) => {
    for (let i = 0; i < n; i++) parts.push(moved(strip(loopPts(L * s, h * s, tilt), V(0, 0, 1), u => w * (.3 + .7 * Math.sin(u * Math.PI) ** .5)), 0, .012, 0, 0, i / n * TAU + k * .4, 0));
  });
  return mergeGeometries(parts);
};
/* Nơ hai cánh cổ điển, mặt nơ hướng về +z */
const classic = (s, w) => {
  const parts = [], W = u => w * (.34 + .66 * Math.sin(u * Math.PI) ** .6);
  for (const d of [1, -1]) {
    const flip = p => V(p.x * d, 0, p.y);
    for (const [L, h, a] of [[1, .3, .2], [.7, .26, -.12]]) parts.push(moved(strip(loopPts(L * s, h * s, 0).map(flip), V(0, 1, 0), W), 0, 0, 0, 0, 0, a * d));
    const tail = Array.from({ length: 14 }, (_, i) => { const u = i / 13; return V(d * s * (.04 + u * .46), -s * (u * 1.05), s * (.05 + .1 * Math.sin(u * 6 + d))); });
    parts.push(strip(tail, V(.9, .42 * d, 0).normalize(), u => w * (.4 + .5 * u ** .5)));
  }
  parts.push(moved(new THREE.SphereGeometry(w * .36, 16, 12), 0, 0, s * .05, 0, 0, 0, [.9, 1.05, .7]));
  return mergeGeometries(parts);
};

/* ---------- Charm: mỗi món cao khoảng 0,2 đơn vị, treo từ gốc toạ độ xuống ---------- */
const cap = y => mesh(mergeGeometries([moved(new THREE.CylinderGeometry(.02, .024, .024, 20), 0, y, 0), moved(new THREE.TorusGeometry(.012, .0028, 8, 18), 0, y + .02, 0)]), M.gold);
const ball = m => group(mesh(new THREE.SphereGeometry(.09, 40, 28).translate(0, -.12, 0), m), cap(-.024));
const hook = (o, y = 0) => { o.position.y = y; return group(o, mesh(new THREE.TorusGeometry(.013, .0026, 6, 16), M.gold)); };
const heartShape = () => outline([[0, .045], [.03, .078], [.068, .076], [.088, .04], [.072, -.012], [.036, -.056], [0, -.092]]);
export const CHARMS = {
  red: ['Quả châu đỏ', () => ball(M.red)],
  gold: ['Quả châu vàng', () => ball(M.satinGold)],
  green: ['Quả châu xanh', () => { const g = ball(M.green); g.add(mesh(new THREE.TorusGeometry(.0905, .0035, 8, 48).rotateX(Math.PI / 2).translate(0, -.105, 0), M.gold), mesh(new THREE.TorusGeometry(.0865, .0035, 8, 48).rotateX(Math.PI / 2).translate(0, -.14, 0), M.gold)); return g; }],
  drop: ['Giọt thủy tinh', () => group(mesh(lathe([[0, -.27], [.006, -.24], [.022, -.19], [.05, -.13], [.056, -.09], [.036, -.05], [.016, -.03]]), M.glass), mesh(new THREE.SphereGeometry(.014, 14, 10).translate(0, -.1, 0), M.gold), cap(-.02))],
  star5: ['Sao 5 cánh', () => hook(mesh(facetStar(5, .11, .046, .026), M.gold), -.12)],
  star4: ['Sao 4 cánh', () => { const o = mesh(facetStar(4, .125, .03, .024), M.silver); return hook(o, -.135); }],
  flake: ['Bông tuyết', () => hook(mesh(flakeGeo(.108), M.ice), -.12)],
  cane: ['Kẹo gậy', () => { const c = spline([[.03, -.23, 0], [.03, -.15, 0], [.03, -.06, 0], [.022, -.022, 0], [-.006, -.004, 0], [-.036, -.02, 0], [-.046, -.06, 0]]); return group(mesh(taper(c, u => .0135 * Math.min(1, Math.sqrt(Math.min(u, 1 - u) * 26 + .02)), 60, 16), M.candy)); }],
  bell: ['Chuông', () => group(mesh(lathe([[.001, -.02], [.028, -.026], [.046, -.055], [.054, -.1], [.066, -.14], [.088, -.166], [.086, -.173], [.06, -.15]]), M.gold), mesh(new THREE.SphereGeometry(.02, 16, 12).translate(0, -.176, 0), M.satinGold), mesh(moved(classic(.075, .034), 0, -.024, .03), M.velvet))],
  ginger: ['Bánh gừng', () => {
    const s = outline([[0, .112], [.03, .103], [.044, .075], [.034, .046], [.03, .036], [.056, .034], [.088, .036], [.1, .018], [.086, 0], [.052, -.004], [.042, -.03], [.05, -.066], [.062, -.098], [.046, -.114], [.022, -.108], [.01, -.076], [0, -.062]]);
    const dots = (l, r) => l.map(p => moved(new THREE.SphereGeometry(r, 12, 8), p[0], p[1], .0135, 0, 0, 0, [1, 1, .6]));
    const line = pts => new THREE.TubeGeometry(spline(pts), 20, .0028, 6);
    const o = group(mesh(extrude(s, .026, .009), M.cookie),
      mesh(mergeGeometries([line([[.076, .034, .0125], [.082, .024, .0135], [.076, .014, .0135], [.08, .003, .0125]]), line([[-.076, .034, .0125], [-.082, .024, .0135], [-.076, .014, .0135], [-.08, .003, .0125]]), line([[.02, -.09, .0135], [.034, -.084, .014], [.042, -.092, .014], [.056, -.086, .0125]]), line([[-.02, -.09, .0135], [-.034, -.084, .014], [-.042, -.092, .014], [-.056, -.086, .0125]]), line([[-.016, .066, .0135], [0, .059, .014], [.016, .066, .0135]]), ...dots([[-.014, .083], [.014, .083]], .0045)]), M.icing),
      mesh(mergeGeometries(dots([[0, .024], [0, -.002], [0, -.028]], .0062)), M.berry));
    return hook(o, -.125);
  }],
  sock: ['Tất len', () => {
    const s = outline([[-.04, .06], [.036, .06], [.038, 0], [.044, -.04], [.08, -.062], [.092, -.088], [.074, -.108], [.02, -.106], [-.026, -.094], [-.044, -.06], [-.042, 0]], false);
    return hook(group(mesh(extrude(s, .044, .016), M.knit), mesh(moved(new RoundedBoxGeometry(.1, .044, .062, 4, .018), -.002, .064, 0), M.fleece)), -.095);
  }],
  bow: ['Nơ nhung', () => { const o = mesh(classic(.115, .056), M.velvet); o.position.y = -.05; return group(o); }],
  cone: ['Quả thông', () => {
    const parts = [], c = new THREE.Color();
    for (let i = 0; i < 92; i++) {
      const t = i / 91, a = i * 2.39996, R = .05 * Math.sin(Math.min(1, t * 1.12 + .16) * Math.PI * .94) ** .7 + .006, g = new THREE.SphereGeometry(1, 7, 5);
      const n = g.attributes.position.count, col = new Float32Array(n * 3), q = g.attributes.position;
      for (let k = 0; k < n; k++) { c.setHSL(.07, .42, lerp(.05, .23, smooth(-.2, 1, q.getZ(k)))); col.set([c.r, c.g, c.b], k * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.applyMatrix4(new THREE.Matrix4().compose(V(Math.sin(a) * R * .62, -.03 - t * .155, Math.cos(a) * R * .62), new THREE.Quaternion().setFromEuler(new THREE.Euler(lerp(-.75, .5, t), a, 0, 'YXZ')), V(.0145, .0042, .026)));
      parts.push(g);
    }
    return group(mesh(mergeGeometries(parts), M.pine ??= std({ vertexColors: true, roughness: .75 })), cap(-.018));
  }],
  holly: ['Nhựa ruồi', () => {
    const pts = [], n = 5; pts.push([0, 0]);
    for (let i = 0; i < n; i++) { const t = (i + 1) / (n + 1); pts.push([.036 * Math.sin(t * Math.PI) + .014, t * .125], [.036 * Math.sin((t + .07) * Math.PI) - .002, (t + .07) * .125]); }
    pts.push([0, .14]);
    const s = new THREE.Shape(); s.moveTo(0, 0); pts.slice(1).forEach(p => s.lineTo(...p)); for (let i = pts.length - 2; i > 0; i--) s.lineTo(-pts[i][0], pts[i][1]);
    const leaf = a => { const g = extrude(s, .005, .0015, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + Math.abs(p.getX(i)) * .45 - (p.getY(i) * 2.2) ** 2 * .28 + .012); g.computeVertexNormals(); return moved(g, 0, -.05, 0, 0, 0, a); };
    return group(mesh(mergeGeometries([leaf(1.95), leaf(-1.95), leaf(3.14)]), M.leaf), mesh(mergeGeometries([[-.017, -.052], [.017, -.05], [0, -.078]].map(p => moved(new THREE.SphereGeometry(.0185, 18, 14), ...p, .03))), M.berry));
  }],
  heart: ['Trái tim', () => hook(mesh(extrude(heartShape(), .052, .024, 8), M.red), -.092)],
};
export const makeCharm = k => { const g = CHARMS[k][1](); g.userData.k = k; return g; };
export const topper = () => { const m = std({ color: 0xf0b445, metalness: 1, roughness: .26, emissive: 0xff9a2a, emissiveIntensity: .22 }); return mesh(facetStar(5, .27, .112, .07), m); };

/* ---------- Hộp quà ---------- */
const crinkle = (() => { const a = noise(256, 3, 4, 31), b = noise(256, 5, 2, 32); return normalTexture(a.map((v, i) => Math.abs(v - .5) * 1.5 + Math.abs(b[i] - .5)), 256, 3.2, 1); })();
const five = (g, x, y, R, a = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? R * .42 : R, b = a - Math.PI / 2 + i * Math.PI / 5; g.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } g.fill(); };
const scatter = (n, gap, draw) => { const q = rng(n), p = []; for (let i = 0; i < 4000 && p.length < n; i++) { const x = 24 + q() * 464, y = 24 + q() * 464; if (p.every(o => Math.hypot(o[0] - x, o[1] - y) > gap)) { p.push([x, y]); draw(x, y, q); } } };
/* f(g, foil): foil = true thì chỉ vẽ phần ép kim */
const PAPERS = {
  damask: ['#6f0d17', (g, foil) => { if (foil) return; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.save(); g.translate(x * 128 + (y % 2) * 64, y * 128); g.strokeStyle = '#93202b'; g.lineWidth = 4; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 8); g.lineTo(0, 46); g.moveTo(0, 26); g.lineTo(11, 38); g.moveTo(0, 26); g.lineTo(-11, 38); g.stroke(); } g.restore(); } }],
  ivory: ['#e8dfcd', (g, foil) => { g.fillStyle = foil ? '#0050ff' : '#c9973f'; scatter(44, 58, (x, y, q) => five(g, x, y, 9 + q() * 9, q())); }],
  navy: ['#14233f', (g, foil) => { g.fillStyle = foil ? '#0048ff' : '#cda14c'; for (let x = 0; x < 512; x += 64) { g.fillRect(x, 0, 7, 512); g.fillRect(x + 14, 0, 2, 512); } }],
  champagne: ['#b08a4c', (g, foil) => { if (foil) { g.fillStyle = '#0078d0'; g.fillRect(0, 0, 512, 512); } }],
  kraft: ['#96704a', (g, foil) => { if (foil) return; const q = rng(6); for (let i = 0; i < 2600; i++) { g.fillStyle = q() > .5 ? 'rgba(60,36,16,.16)' : 'rgba(240,210,165,.14)'; g.fillRect(q() * 512, q() * 512, 3 + q() * 16, 1.4); }
    g.strokeStyle = '#f1e9dc'; g.lineWidth = 3; g.lineCap = 'round'; scatter(17, 104, (x, y) => { g.beginPath(); g.moveTo(x, y + 28); g.lineTo(x, y - 28); for (let k = 0; k < 4; k++) { const w = 7 + k * 6, Y = y - 18 + k * 12; g.moveTo(x - w, Y + 8); g.lineTo(x, Y - 3); g.lineTo(x + w, Y + 8); } g.stroke(); }); }],
  plaid: ['#173d2b', (g, foil) => { const bars = (w, off, c) => { g.fillStyle = c; for (let i = 0; i < 4; i++) { g.fillRect(i * 128 + off, 0, w, 512); g.fillRect(0, i * 128 + off, 512, w); } };
    if (foil) return bars(4, 98, '#0050ff'); bars(44, 8, 'rgba(120,14,24,.62)'); bars(8, 26, 'rgba(8,16,12,.6)'); bars(4, 98, '#c9a050'); }],
  blush: ['#b98a84', (g, foil) => { g.fillStyle = foil ? '#0060ff' : '#e6c9a0'; scatter(90, 38, (x, y) => { g.beginPath(); g.arc(x, y, 5, 0, TAU); g.fill(); }); }],
  stripe: ['#eae3d6', (g, foil) => { if (foil) return; g.fillStyle = '#7c1420'; for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 30, 512); }],
};
const paperMat = name => {
  const [base, draw] = PAPERS[name];
  const color = texture(canvas(512, 512, g => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); draw(g, false); }), { aniso: 8 });
  const foil = texture(canvas(512, 512, g => { g.fillStyle = '#008c00'; g.fillRect(0, 0, 512, 512); draw(g, true); }), { color: false });
  return std({ map: color, roughnessMap: foil, metalnessMap: foil, roughness: 1, metalness: 1, normalMap: crinkle, normalScale: new THREE.Vector2(.4, .4) });
};
const inner = texture(canvas(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 80); q.addColorStop(0, '#fff3cf'); q.addColorStop(.45, '#ffbf5e'); q.addColorStop(1, '#4a2208'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }));

/* x, z, rộng, cao, sâu, xoay, giấy, màu ruy băng, kiểu nơ */
export const GIFTS = [
  [-1.32, .98, .62, .56, .6, .32, 'damask', 0xc9a052, 1],
  [-.52, 1.16, .66, .4, .56, -.12, 'ivory', 0x8a1019, 1],
  [.3, 1.12, .52, .64, .52, .22, 'navy', 0xe6ddca, 1],
  [1.2, 1.0, .68, .48, .6, -.3, 'champagne', 0x6d0c16, 1],
  [-1.02, 1.74, .56, .32, .48, -.22, 'kraft', 0x9b1722, 0],
  [-.24, 1.9, .46, .42, .46, .3, 'plaid', 0xc9a052, 1],
  [.52, 1.86, .6, .26, .46, -.1, 'blush', 0xf0e8da, 0],
  [1.22, 1.68, .44, .38, .44, .42, 'stripe', 0x1d5238, 1],
];
export function makeGift([x, z, w, h, d, turn, paper, tint, rosy]) {
  const g = new THREE.Group(), mat = paperMat(paper), rib = ribbonMat(tint), lidH = .085, bh = h - lidH, rw = .06 + w * .05;
  const body = mesh(new RoundedBoxGeometry(w, bh, d, 3, .01).translate(0, bh / 2, 0), mat);
  const straps = mesh(mergeGeometries([new THREE.BoxGeometry(rw, bh - .004, d + .01).translate(0, bh / 2, 0), new THREE.BoxGeometry(w + .01, bh - .004, rw).translate(0, bh / 2, 0)]), rib);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(w - .03, d - .03).rotateX(-Math.PI / 2).translate(0, bh + .003, 0), new THREE.MeshBasicMaterial({ map: inner, toneMapped: false }));
  light.visible = false;
  const hinge = new THREE.Group(); hinge.position.set(0, bh, -d / 2 - .01);
  const lid = new THREE.Group(); lid.position.set(0, lidH / 2 - .004, d / 2 + .01);
  lid.add(mesh(new RoundedBoxGeometry(w + .03, lidH, d + .03, 3, .01), mat));
  lid.add(mesh(mergeGeometries([new THREE.BoxGeometry(rw, lidH + .008, d + .038), new THREE.BoxGeometry(w + .038, lidH + .008, rw)]), rib));
  const s = Math.min(w, d) * .36, bow = mesh(rosy ? rosette(s, rw * .82) : moved(classic(s * 1.15, rw * 1.1), 0, .045, .02, -1.05, .35, 0), rib);
  bow.position.y = lidH / 2 + .004; lid.add(bow); hinge.add(lid);
  g.add(body, straps, light, hinge);
  g.traverse(o => { if (o.isMesh && o !== light) o.receiveShadow = true; });
  g.position.set(x, 0, z); g.rotation.y = turn;
  const box = new THREE.Mesh(new THREE.BoxGeometry(w + .05, h + .14, d + .05).translate(0, (h + .14) / 2, 0)); box.visible = false; g.add(box);
  g.userData = { hinge, light, box, h, r: Math.hypot(w, d) / 2, open: 0, goal: 0, lift: 0 };
  return g;
}

/* ---------- Người tuyết ---------- */
export const ballGeo = (() => {
  const g = new THREE.SphereGeometry(1, 72, 48), p = g.attributes.position, v = V();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + .022 * Math.sin(v.x * 4.1 + v.y * 2.7) * Math.sin(v.z * 3.7 - v.y * 3) + .012 * Math.sin(v.x * 9 + 1) * Math.sin(v.y * 8) * Math.sin(v.z * 10 + 2);
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  // nối liền mép kinh tuyến
  const n = g.attributes.normal; for (let j = 0; j <= 48; j++) { const a = j * 73, b = a + 72; n.setXYZ(b, n.getX(a), n.getY(a), n.getZ(a)); }
  return g;
})();
export const makeBall = () => { const m = mesh(ballGeo, M.snow); m.receiveShadow = true; return m; };

export function makeSnowman(R, h) {
  const g = new THREE.Group(), q = rng(R * 1e4 | 0), by = R * .86, hy = by + R * .8 + h * .66;
  const body = makeBall(), head = makeBall(); body.scale.setScalar(R); body.position.y = by; head.scale.setScalar(h); head.position.y = hy; head.rotation.y = 2;
  const extra = new THREE.Group();
  const lump = (r, x, y, z) => moved(new THREE.IcosahedronGeometry(r, 0), x, y, z, q() * 6, q() * 6, q() * 6, [1, .9 + q() * .2, .75]);
  // than: mắt, miệng, cúc áo
  const coal = [lump(h * .115, -h * .3, hy + h * .2, h * .91), lump(h * .115, h * .3, hy + h * .2, h * .91)];
  for (let i = 0; i < 6; i++) { const a = lerp(-.95, .95, i / 5), x = Math.sin(a) * h * .42, y = hy - h * .2 - Math.cos(a) * h * .2; coal.push(lump(h * .055, x, y, Math.sqrt(Math.max(0, h * h - x * x - (y - hy) ** 2)) + h * .01)); }
  for (const a of [.38, .08, -.22]) coal.push(lump(R * .062, 0, by + Math.sin(a) * R, Math.cos(a) * R * 1.0));
  extra.add(mesh(mergeGeometries(coal), M.coal));
  // cà rốt
  extra.add(mesh(taper(spline([[0, hy, h * .88], [h * .02, hy - h * .01, h * 1.2], [h * .05, hy - h * .05, h * 1.62]]), u => h * .125 * (1 - u) ** .8 * (1 + .05 * Math.sin(u * 40)) + .001, 30, 14), M.carrot));
  // tay cành cây
  const arms = [];
  for (const d of [-1, 1]) {
    const Y = by + R * .22, P = (x, y, z) => [d * x * R, Y + y * R, z * R];
    arms.push(taper(spline([P(.8, 0, .1), P(1.15, .2, .16), P(1.45, .3, .2), P(1.8, .62, .26)]), u => R * .04 * (1 - u * .65), 14, 8));
    arms.push(taper(spline([P(1.45, .3, .2), P(1.68, .32, .3), P(1.86, .4, .32)]), u => R * .024 * (1 - u * .7), 8, 6), taper(spline([P(1.6, .43, .22), P(1.62, .62, .2), P(1.7, .8, .16)]), u => R * .02 * (1 - u * .7), 8, 6));
  }
  extra.add(mesh(mergeGeometries(arms), M.wood));
  // khăn len
  const ny = by + R * .86, nr = Math.max(h * .72, R * .56), ring = [];
  for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU + .5; ring.push([Math.sin(a) * nr, ny + Math.sin(a * 2) * h * .03, Math.cos(a) * nr]); }
  const flat = (w, t) => (u, a) => Math.hypot(Math.cos(a) * w, Math.sin(a) * t);
  extra.add(mesh(taper(spline(ring), () => h * .17, 70, 16), M.scarf));
  const sx = Math.sin(.5) * nr;
  const tail = (dx, len, z) => taper(spline([[sx, ny + h * .02, nr * .9], [sx + dx * .3, ny - len * .25, R * .84 + z], [sx + dx * .7, ny - len * .6, R * 1.0 + z], [sx + dx, ny - len, R * 1.05 + z]]), (u, a) => h * (.05 + .13 * Math.abs(Math.sin(a)) ** 1.5), 26, 16);
  extra.add(mesh(mergeGeometries([tail(h * .12, h * 1.05, .02), tail(h * .5, h * .85, .0)]), M.scarf));
  // mũ nhung viền lông
  const ty = hy + h * .58, tilt = new THREE.Group(); tilt.position.set(0, ty, -h * .06); tilt.rotation.set(-.12, 0, -.1);
  tilt.add(mesh(taper(spline([[0, -h * .06, 0], [0, h * .3, 0], [h * .12, h * .72, -h * .04], [h * .5, h * .98, 0], [h * .9, h * .74, h * .12], [h * 1.02, h * .34, h * .22]]), (u, a) => h * (.8 * (1 - u) ** .92 + .05) * (1 + .035 * Math.sin(a * 5 + u * 16) * u * 2), 44, 32), M.velvet));
  const trim = new THREE.TorusGeometry(h * .78, h * .15, 18, 48).rotateX(Math.PI / 2), tuv = trim.attributes.uv;
  for (let i = 0; i < tuv.count; i++) tuv.setX(i, tuv.getX(i) * 6);
  tilt.add(mesh(trim, M.fleece));
  tilt.add(mesh(new THREE.SphereGeometry(h * .19, 24, 18).translate(h * 1.03, h * .26, h * .24), M.fleece));
  extra.add(tilt);
  g.add(body, head, extra);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(h * 1.1, R * 1.05, hy + h * 1.3, 12).translate(0, (hy + h * 1.3) / 2, 0)); hit.visible = false; g.add(hit);
  g.userData = { R, extra, hit, born: 0 };
  return g;
}

/* ---------- Túi nhung đựng charm ---------- */
export function makeSack() {
  const prof = [[0, 0], [.24, .004], [.36, .05], [.41, .2], [.38, .4], [.25, .58], [.12, .66], [.15, .73], [.25, .84], [.22, .845], [.12, .72]];
  const g = lathe(prof, 120), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + (.09 * smooth(.3, .62, y) + .06 * smooth(.66, .8, y)) * Math.sin(a * 13 + Math.sin(a * 3)) + .03 * Math.sin(a * 4 + y * 6) * (1 - smooth(.3, .6, y));
    p.setXYZ(i, x * k, y + (y > .72 ? .03 * Math.sin(a * 5) : 0), z * k);
  }
  g.computeVertexNormals();
  const cord = new THREE.Group();
  cord.add(mesh(mergeGeometries([new THREE.TorusGeometry(.142, .016, 10, 48).rotateX(Math.PI / 2).translate(0, .655, 0), new THREE.TorusGeometry(.14, .016, 10, 48).rotateX(Math.PI / 2 + .12).translate(0, .685, 0)]), M.satinGold));
  const bow = mesh(classic(.17, .05), M.satinGold); bow.position.set(0, .665, .15); cord.add(bow);
  const star = mesh(facetStar(5, .1, .043, .024), M.gold); star.position.set(.02, .3, .425); star.rotation.x = -.05; cord.add(star);
  return group(mesh(g, M.velvet), cord);
}

/* ---------- Hộp thư phủ tuyết và phong thư ---------- */
export function makeMailbox() {
  const R = .3, tall = .3, D = 1.02, g = new THREE.Group();
  const arch = (r, low) => { const s = new THREE.Shape(); s.moveTo(-r, low); s.lineTo(r, low); s.lineTo(r, 0); s.absarc(0, 0, r, 0, Math.PI, false); s.lineTo(-r, low); return s; };
  const paint = phys({ color: 0x86101b, metalness: .25, roughness: .36, clearcoat: .6, clearcoatRoughness: .25 });
  g.add(mesh(extrude(arch(R, -tall), D, .012), paint), mesh(extrude(arch(R + .022, -tall - .022), .07, .014).translate(0, 0, D / 2), paint));
  g.add(mesh(extrude(arch(R - .05, -tall + .05), .02, .008).translate(0, 0, D / 2 + .036), paint));
  // tay nắm, khe thư, cờ báo
  g.add(mesh(mergeGeometries([new THREE.TorusGeometry(.045, .012, 10, 24, Math.PI).translate(0, .1, D / 2 + .05), new THREE.SphereGeometry(.02, 14, 10).translate(-.045, .1, D / 2 + .05), new THREE.SphereGeometry(.02, 14, 10).translate(.045, .1, D / 2 + .05)]), M.gold));
  g.add(mesh(mergeGeometries([new THREE.BoxGeometry(.34, .012, .02).translate(0, -.05, D / 2 + .05), new THREE.BoxGeometry(.34, .012, .02).translate(0, -.1, D / 2 + .05)]), M.gold), mesh(new THREE.BoxGeometry(.32, .042, .012).translate(0, -.075, D / 2 + .046), M.coal));
  g.add(mesh(mergeGeometries([new THREE.BoxGeometry(.018, .42, .045).translate(R + .025, .13, .1), new THREE.BoxGeometry(.018, .13, .2).translate(R + .025, .29, .02), new THREE.CylinderGeometry(.035, .035, .03, 18).rotateZ(Math.PI / 2).translate(R + .02, -.06, .1)]), M.gold));
  // tuyết đọng trên nóc
  const s = new THREE.Shape(), n = 26, P = (i, k) => { const u = i / n, a = lerp(.3, Math.PI - .42, u), r = R + k * (.014 + .1 * Math.sin(u * Math.PI) ** .7 * (1 + .12 * Math.sin(u * 17))); return [Math.cos(a) * r, Math.sin(a) * r]; };
  s.moveTo(...P(0, 0)); for (let i = 1; i <= n; i++) s.lineTo(...P(i, 1)); for (let i = n; i >= 0; i--) s.lineTo(...P(i, 0));
  g.add(mesh(extrude(s, D + .12, .03, 6).translate(0, 0, .015), M.fleece));
  g.add(mesh(new THREE.BoxGeometry(.13, .62, .13).translate(0, -tall - .32, -.05), M.wood));
  const drift = mesh(ballGeo.clone().scale(.34, .1, .3).translate(0, -tall - .62, -.03), M.snow); g.add(drift);
  g.rotation.set(.1, -.62, 0); return group(g);
}
export function makeEnvelope() {
  const paper = std({ color: 0xefe4cf, roughness: .85, normalMap: grain, normalScale: new THREE.Vector2(.2, .2) }), flap = new THREE.Shape();
  flap.moveTo(-.49, .33); flap.lineTo(.49, .33); flap.lineTo(.03, -.04); flap.lineTo(-.03, -.04);
  return group(mesh(new RoundedBoxGeometry(1, .68, .03, 2, .01), paper), mesh(extrude(flap, .016, .005).translate(0, 0, .024), std({ color: 0xcdb68f, roughness: .85 })),
    mesh(new THREE.CylinderGeometry(.085, .09, .03, 32).rotateX(Math.PI / 2).translate(0, -.02, .045), M.berry), mesh(facetStar(5, .05, .021, .012).translate(0, -.02, .06), M.gold));
}
