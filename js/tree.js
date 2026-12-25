import { THREE, TAU, V, canvas, clamp, lerp, rng, smooth, texture } from './util.js';

export const BASE = .5, TOP = 4.3;
/* Bán kính tán lá ở độ cao y */
export const radiusAt = y => { const h = clamp((y - BASE) / (TOP - BASE), 0, 1); return .05 + 1.42 * (1 - h) ** .94 * smooth(-.16, .1, h); };

/* Độ lệch của cành tại một điểm: gió thổi nhẹ và cú rung khi chạm. Bản GLSL và bản JS phải giống nhau. */
export const motion = { time: { value: 0 }, wind: { value: 0 }, hit: { value: V(0, 2, 1) }, kick: { value: 0 } };
export const SWAY = `uniform float mTime, mWind, mKick; uniform vec3 mHit;
vec3 sway(vec3 p){ float r = length(p.xz), k = r * sqrt(r); vec3 d = p - mHit;
  float near = mKick * exp(-dot(d, d) * 2.6) * min(1., r * 1.6);
  return vec3(sin(mTime * 1.1 + p.y * 1.9 + p.z * 1.3) * .010 * k * mWind, (sin(mTime * 1.5 + p.x * 2.3 + p.z * 1.9 + p.y * 1.7) * .016 + sin(mTime * 3.1 + p.x * 5. - p.z * 4.) * .005) * k * mWind + near, cos(mTime * 1.2 + p.y * 1.7 + p.x * 1.4) * .010 * k * mWind); }`;
export function sway(p, out) {
  const t = motion.time.value, w = motion.wind.value, h = motion.hit.value, r = Math.hypot(p.x, p.z), k = r * Math.sqrt(r) * w, d = (p.x - h.x) ** 2 + (p.y - h.y) ** 2 + (p.z - h.z) ** 2;
  return out.set(Math.sin(t * 1.1 + p.y * 1.9 + p.z * 1.3) * .01 * k,
    (Math.sin(t * 1.5 + p.x * 2.3 + p.z * 1.9 + p.y * 1.7) * .016 + Math.sin(t * 3.1 + p.x * 5 - p.z * 4) * .005) * k + motion.kick.value * Math.exp(-d * 2.6) * Math.min(1, r * 1.6),
    Math.cos(t * 1.2 + p.y * 1.7 + p.x * 1.4) * .01 * k);
}
export const swayUniforms = { mTime: motion.time, mWind: motion.wind, mHit: motion.hit, mKick: motion.kick };

/* Vẽ 4 nhánh lá kim khác nhau: một ảnh màu, một ảnh độ trong */
function needleMaps() {
  const S = 1024, col = S / 4;
  const paint = alpha => canvas(S, S, g => {
    const r = rng(5);
    g.fillStyle = alpha ? '#000' : '#0e2016'; g.fillRect(0, 0, S, S);
    g.lineCap = 'round';
    for (let c = 0; c < 4; c++) {
      g.save(); g.beginPath(); g.rect(c * col + 1, 0, col - 2, S); g.clip();
      const cx = c * col + col / 2, bend = (r() - .5) * 26;
      const stem = t => [cx + Math.sin(t * 2.6) * bend, S - 6 - t * (S - 130)];
      for (let layer = 0; layer < 3; layer++) {
        const count = [70, 74, 58][layer];
        for (let i = 0; i < count; i++) {
          const t = (i + r() * .5) / count, [x, y] = stem(t);
          for (const d of [-1, 1]) {
            const a = lerp(1.12, .42, t ** 2) + (r() - .5) * .42, len = (92 + r() * 30) * smooth(-.12, .1, t) * lerp(1, .84, t) * (layer === 2 ? .8 : 1);
            const ex = x + d * Math.sin(a) * len, ey = y - Math.cos(a) * len, mx = (x + ex) / 2 + d * 3, my = (y + ey) / 2 + 5;
            const hue = 132 + r() * 30, sat = 24 + r() * 16, light = [7, 11, 16][layer] + r() * 7;
            g.lineWidth = 5 + r() * 1.6;
            g.strokeStyle = alpha ? '#fff' : `hsl(${hue} ${sat}% ${light}%)`;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my, ex, ey); g.stroke();
            if (!alpha && layer) { g.lineWidth = 1.6; g.strokeStyle = `hsl(${hue - 10} ${sat}% ${light + 13}%)`; g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.stroke(); }
          }
        }
        if (layer === 1) {
          g.strokeStyle = alpha ? '#fff' : '#4a3220'; g.lineWidth = 7; g.beginPath();
          for (let t = 0; t <= 1; t += .05) g.lineTo(...stem(t)); g.stroke();
        }
      }
      g.restore();
    }
  });
  return { map: texture(paint(false), { aniso: 8 }), alphaMap: texture(paint(true), { color: false, aniso: 8 }) };
}

export function buildTree() {
  const r = rng(77), tree = new THREE.Group();
  const pos = [], nor = [], uv = [], col = [], idx = [], tips = [];
  const up = V(0, 1, 0), side = V(), nrm = V(), p = V(), c = new THREE.Color();

  const twig = (o, d, len, wid, tone, bendUp) => {
    const v = r() * 4 | 0, roll = r() * TAU, a = V().crossVectors(d, Math.abs(d.y) > .9 ? V(1, 0, 0) : up).normalize(), b = V().crossVectors(a, d).normalize();
    for (let k = 0; k < 2; k++) {
      const q = roll + k * Math.PI / 2, base = pos.length / 3;
      side.copy(a).multiplyScalar(Math.cos(q)).addScaledVector(b, Math.sin(q));
      nrm.crossVectors(side, d);
      for (let j = 0; j < 3; j++) {
        const t = j / 2;
        for (const e of [-1, 1]) {
          p.copy(o).addScaledVector(d, len * t).addScaledVector(side, e * wid / 2);
          p.y += bendUp * t * t * len;
          pos.push(p.x, p.y, p.z);
          const rad = Math.hypot(p.x, p.z), n = V(p.x / (rad + .001) * .8, .5, p.z / (rad + .001) * .8).addScaledVector(nrm, .45).normalize();
          nor.push(n.x, n.y, n.z);
          uv.push((v + (e + 1) / 2) / 4, t);
          const open = clamp(rad / radiusAt(p.y), 0, 1.1), ao = lerp(.05, 1, smooth(.3, 1.02, open)) * lerp(.8, 1.15, t);
          c.setRGB(ao * tone[0], ao * tone[1], ao * tone[2]);
          col.push(c.r, c.g, c.b);
        }
        if (j) { const n = base + j * 2; idx.push(n - 2, n - 1, n, n - 1, n + 1, n); }
      }
    }
  };

  const N = 620;
  for (let i = 0; i < N; i++) {
    const h0 = 1 - (1 - (i + .5) / N) ** .56, tier = Math.round(h0 * 17) / 17;
    const h = clamp(lerp(tier, h0, .45) + (r() - .5) * .022, 0, .985);
    const y0 = lerp(BASE + .12, TOP - .1, h), th = i * 2.39996 + r() * .5, L = (radiusAt(y0) * .99 + .03) * (.8 + r() * .26);
    const pitch = lerp(-.1, .95, h ** 1.8) + (r() - .5) * .16, sag = .2 * (1 - h);
    const out = V(Math.sin(th), 0, Math.cos(th)), across = V(out.z, 0, -out.x);
    const at = s => out.clone().multiplyScalar(L * s * Math.cos(pitch * .7)).setY(y0 + L * s * Math.sin(pitch) - sag * L * s * s + .13 * L * s ** 4);
    const warm = r(), tone = [lerp(.85, 1.22, warm), lerp(.92, 1.1, warm), lerp(1.12, .84, warm)].map(v => v * (.8 + r() * .4));
    for (const s of L > .5 ? [.3, .52, .74] : [.1, .55]) { const a = at(s), d = at(s + .28).sub(a); const len = d.length() * 1.12; twig(a, d.normalize(), Math.max(len, .16), .2, tone, .05); }
    const count = Math.round(L / .1);
    for (let k = 0; k < count; k++) {
      const s = lerp(.34, .98, (k + r() * .6) / count), a = at(s), fwd = at(s + .04).sub(a).normalize(), dir = k % 2 ? 1 : -1;
      const ang = .62 + r() * .4, d = fwd.multiplyScalar(Math.cos(ang)).addScaledVector(across, dir * Math.sin(ang)).addScaledVector(up, (r() - .38) * .42).normalize();
      const len = lerp(.36, .19, s) * (.8 + r() * .45) * clamp(L * 1.6, .55, 1);
      twig(a, d, len, .165, tone, .12);
      if (s > .55) tips.push(a.addScaledVector(d, len * .8));
    }
    tips.push(at(1));
  }
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = i / 15; twig(V(0, TOP - .5 + k * .34, 0), V(Math.sin(a) * lerp(.9, .16, k), 1, Math.cos(a) * lerp(.9, .16, k)).normalize(), .3, .15, [1, 1.05, .95], 0); }

  // đèn: gắn ở đầu nhánh, giữ khoảng cách đều
  const lights = [];
  for (let i = 0; i < 9000 && lights.length < 520; i++) {
    const t = tips[r() * tips.length | 0], rad = Math.hypot(t.x, t.z);
    if (rad < radiusAt(t.y) * .72 || t.y < .5) continue;
    if (lights.every(l => l.distanceToSquared(t) > .0235)) lights.push(t.clone());
  }
  // ánh sáng ấm của đèn hắt lên lá, tính sẵn cho từng đỉnh
  const glow = new Float32Array(pos.length / 3);
  for (let i = 0; i < glow.length; i++) {
    let g = 0; const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2];
    for (const l of lights) { const dy = l.y - y; if (dy > .3 || dy < -.3) continue; const d = (l.x - x) ** 2 + dy * dy + (l.z - z) ** 2; if (d < .09) g += (1 - d / .09) ** 2 / (1 + d * 260); }
    glow[i] = g;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 1));
  geo.setIndex(idx);
  const lit = { value: 1 };
  const mat = new THREE.MeshStandardMaterial({ ...needleMaps(), vertexColors: true, alphaTest: .3, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .62, envMapIntensity: .55 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLit: lit }, swayUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;\n' + SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; transformed += sway(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uLit;')
      // lá hai mặt: giữ pháp tuyến hướng ra ngoài để tán cây có khối
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += (diffuseColor.rgb + .012) * vec3(1., .66, .26) * vGlow * 4.6 * uLit;');
  };
  const leaves = new THREE.Mesh(geo, mat);
  leaves.castShadow = leaves.receiveShadow = true;
  tree.add(leaves);

  // thân cây và lõi tối bên trong tán
  const bark = texture(canvas(256, 512, (g, w, h) => {
    const q = rng(3); g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1500; i++) { g.fillStyle = `hsl(${20 + q() * 12} ${18 + q() * 16}% ${9 + q() * 24}%)`; g.fillRect(q() * w, q() * h, 2 + q() * 7, 10 + q() * 50); }
  }), { repeat: [2, 2] });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.03, .12, 3.9, 18, 8), new THREE.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: 3, roughness: .95 }));
  trunk.position.y = 1.85; trunk.castShadow = trunk.receiveShadow = true;
  const core = new THREE.Mesh(new THREE.ConeGeometry(.62, 3.2, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x030604, side: THREE.DoubleSide }));
  core.position.y = 2.25;
  tree.add(trunk, core);

  // bề mặt vô hình để dò vị trí treo charm
  const prof = []; for (let i = 0; i <= 40; i++) { const y = lerp(BASE - .02, TOP + .05, i / 40); prof.push(new THREE.Vector2(radiusAt(y) * .97 + .02, y)); }
  const shell = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
  shell.visible = false; tree.add(shell);

  const lamps = buildLights(lights);
  tree.add(lamps.group);
  return { tree, leaves, trunk, shell, lit, time: lamps.time, scale: lamps.scale };
}

function buildLights(list) {
  const group = new THREE.Group(), n = list.length, q = rng(9);
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .86, .5), toneMapped: false });
  bulbMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, swayUniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SWAY).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += sway(instanceMatrix[3].xyz);');
  };
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.0105, 8, 6), bulbMat, n);
  const m = new THREE.Matrix4(), pos = new Float32Array(n * 3), seed = new Float32Array(n * 2);
  list.forEach((p, i) => {
    const k = 1 + .02 / Math.hypot(p.x, p.z);
    m.makeTranslation(p.x * k, p.y + .012, p.z * k); bulbs.setMatrixAt(i, m);
    pos.set([p.x * (k + .015), p.y + .012, p.z * (k + .015)], i * 3); seed.set([q() * TAU, .7 + q() * 2.4], i * 2);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 2));
  const time = { value: 0 }, scale = { value: 800 };
  const glow = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { time, scale, ...swayUniforms }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: SWAY + 'attribute vec2 seed; uniform float time, scale; varying float a; void main(){ float s = sin(time * seed.y + seed.x); a = .32 + .68 * s * s; vec4 p = modelViewMatrix * vec4(position + sway(position), 1.); gl_Position = projectionMatrix * p; gl_PointSize = scale * (.18 + .15 * a) / -p.z; }',
    fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; float f = 1. - r; vec3 c = vec3(1., .66, .2) * (f * f * f * .42) + vec3(1., .82, .42) * exp(-r * r * 46.) * 1.1; gl_FragColor = vec4(c * a, 1.); }',
  }));
  group.add(bulbs, glow);
  return { group, time, scale };
}
