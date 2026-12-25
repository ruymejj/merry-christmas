import { THREE, TAU, V, canvas, clamp, noise, normalTexture, rng, smooth, texture } from './util.js';

export const NIGHT = new THREE.Color(.0062, .0088, .0165);

/* Mặt đất gợn nhẹ */
export const h0 = (x, z) => .05 * Math.sin(x * .7 + 1) * Math.cos(z * .6) + .018 * Math.sin(x * 1.9 + z * 1.3) + .1 * Math.exp(-(x * x + z * z) / .5)
  + clamp((-z - 5) / 26, 0, 1) ** 1.4 * (.5 + .4 * Math.sin(x * .16 + 2)) + smooth(-22, -39, z) * 1.5 - .055;

/* Môi trường phản chiếu cho kim loại, thuỷ tinh */
export function makeEnv(renderer) {
  const s = new THREE.Scene(), add = (geo, c, k, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y; void main(){ y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying float y; void main(){ vec3 c = mix(vec3(.05,.07,.13), vec3(.012,.018,.04), smoothstep(0., .8, y)); c = mix(c, vec3(.26,.3,.4), smoothstep(-.02, -.35, y)); gl_FragColor = vec4(c, 1.); }' })));
  add(new THREE.PlaneGeometry(9, 12), 0xffc98a, 5.5, 11, 6, 13);
  add(new THREE.PlaneGeometry(4, 14), 0xbdd2ff, 5, -14, 6, 8);
  add(new THREE.PlaneGeometry(16, 3), 0xdfe9ff, 2.2, 0, 16, 2);
  add(new THREE.PlaneGeometry(5, 9), 0xffb466, 2.6, 13, 3, -11);
  const q = rng(4), dot = new THREE.SphereGeometry(.34, 8, 6);
  for (let i = 0; i < 70; i++) { const a = q() * TAU, y = -2 + q() * 12; add(dot, 0xffb347, 26, Math.sin(a) * 17, y, Math.cos(a) * 17); }
  const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, .012).texture; g.dispose(); return t;
}

export function makeSky(time) {
  const g = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { horizon: { value: NIGHT } },
    vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 horizon;
      void main(){ vec3 c = mix(horizon, vec3(.0006,.0008,.0016), smoothstep(.0, .34, d.y)); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`,
  }));
  const n = 2600, q = rng(12), pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const a = q() * TAU, y = q() ** 1.25 * .98 + .015, r = Math.sqrt(1 - Math.min(1, y * y)), big = q() ** 14;
    pos.set([Math.sin(a) * r * 88, y * 88, Math.cos(a) * r * 88], i * 3);
    seed.set([q() * TAU, .6 + q() * 2.6, .9 + q() * 1.1 + big * 7, q()], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const px = { value: 1 };
  const stars = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: { time, px }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 seed; uniform float time, px; varying float a, b; varying vec3 c; void main(){ float s = sin(time * seed.y + seed.x); a = .3 + .7 * s * s; b = step(3.2, seed.z); c = mix(vec3(.72,.82,1.), vec3(1.,.86,.68), smoothstep(.55, 1., seed.w)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = px * (b > .5 ? seed.z * 3.4 : seed.z * 1.5); }',
    fragmentShader: 'varying float a, b; varying vec3 c; void main(){ vec2 p = gl_PointCoord * 2. - 1.; float r = length(p); if (r > 1.) discard; float dot_ = exp(-r * r * (b > .5 ? 60. : 5.)); float ray = b * (exp(-abs(p.x) * 34.) * exp(-abs(p.y) * 3.6) + exp(-abs(p.y) * 34.) * exp(-abs(p.x) * 3.6)) * .6 * (1. - r); gl_FragColor = vec4(c * (dot_ + ray) * a, 1.); }',
  }));
  g.add(dome, stars);
  dome.frustumCulled = stars.frustumCulled = false;
  return { group: g, px };
}

/* Rừng thông xa: chụp chính cây 3D thành ảnh rồi trồng lại phía sau */
export function makeForest(renderer, source, env, small = []) {
  const rt = new THREE.WebGLRenderTarget(384, 768, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: 4 });
  const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1.62, 1.62, 4.5, .0, .1, 20);
  cam.position.set(0, 0, 8); s.environment = env; s.environmentIntensity = .5;
  const moon = new THREE.DirectionalLight(0xa8c4ff, 1.6); moon.position.set(-5, 6, 4); s.add(moon, ...source.map(o => o.clone()));
  renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(s, cam); renderer.setRenderTarget(null);
  const n = 250, BACK = 70, q = rng(41), im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1.39).translate(0, .68, 0), new THREE.MeshBasicMaterial({ map: rt.texture, alphaTest: .35, side: THREE.DoubleSide, fog: false }), n + small.length);
  const m = new THREE.Matrix4(), c = new THREE.Color(), e = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    // hàng cây sau làng, rồi tới cây hai bên; chừa khoảng giữa cho ngôi làng
    const back = i < BACK, z = back ? -37.6 - q() * 3.8 : -13 - ((i - BACK) / (n - BACK)) ** .7 * 24, k = (back ? 1.5 : 1.1) + q() ** 1.6 * 1.5, open = 8.6 + (-z - 13) * .31;
    let x = (q() * 2 - 1) * (10 + -z * .6); if (!back && Math.abs(x) < open) x = Math.sign(x || 1) * (open + q() * 9);
    m.compose(V(x, h0(x, z) - .12, z), e, V(k * (q() > .5 ? 1 : -1), k * (.9 + q() * .35), 1)); im.setMatrixAt(i, m);
    im.setColorAt(i, c.setRGB(.36, .5, .8).multiplyScalar((.09 + q() * .1) * (1 + (i / n) * .5)));
  }
  // vài cây nhỏ xen giữa các căn nhà
  small.forEach(([x, z, k], i) => { m.compose(V(x, h0(x, z) - .05, z), e, V(k, k, 1)); im.setMatrixAt(n + i, m); im.setColorAt(n + i, c.setRGB(.42, .5, .62).multiplyScalar(.3)); });
  return im;
}

/* ---------- Mặt tuyết có thể lún ---------- */
const TW = 384, TH = 256, X0 = -7.5, Z0 = -2.5, SX = 15, SZ = 10;
export function makeGround(village) {
  const trail = new Float32Array(TW * TH), half = new Uint16Array(TW * TH);
  const tex = new THREE.DataTexture(half, TW, TH, THREE.RedFormat, THREE.HalfFloatType);
  tex.minFilter = tex.magFilter = THREE.LinearFilter; tex.needsUpdate = true;
  const NX = 200, NZ = 170, pos = [], uv = [], idx = [];
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
    const u = i / NX * 2 - 1, v = j / NZ * 2 - 1, x = 7 * u + 40 * u ** 3, z = 2 + (v < 0 ? 6 * v + 38 * v ** 3 : 8 * v);
    pos.push(x, h0(x, z), z); uv.push(x * .55, z * .55);
    if (i && j) { const w = NX + 1, a = (j - 1) * w + i - 1, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0xe3ecfb, roughness: .88, normalMap: normalTexture(noise(256, 6, 5, 61), 256, 4.2), normalScale: new THREE.Vector2(.8, .8), envMapIntensity: .5 });
  const time = { value: 0 };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTrail: { value: tex }, uVillage: { value: village } });
    const box = `vec2((position.x - (${X0.toFixed(1)})) / ${SX.toFixed(1)}, (position.z - (${Z0.toFixed(1)})) / ${SZ.toFixed(1)})`;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTrail; varying vec2 vT; varying vec3 vP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvT = ${box}; vP = position; transformed.y += texture2D(uTrail, vT).r;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uTrail, uVillage; varying vec2 vT; varying vec3 vP; float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec2 px = vec2(1.5 / ${TW}., 1.5 / ${TH}.);
        float dx = texture2D(uTrail, vT + vec2(px.x, 0.)).r - texture2D(uTrail, vT - vec2(px.x, 0.)).r, dz = texture2D(uTrail, vT + vec2(0., px.y)).r - texture2D(uTrail, vT - vec2(0., px.y)).r;
        normal = normalize(normal + (viewMatrix * vec4(-dx * 8.5, 0., -dz * 8.5, 0.)).xyz);
        diffuseColor.rgb *= 1. + clamp(texture2D(uTrail, vT).r, -.12, 0.) * 2.4;`)
      .replace('#include <emissivemap_fragment>', `vec2 cell = floor(vP.xz * 70.); float h = hs(cell); vec2 f = fract(vP.xz * 70.) - .5;
        float far = 1. - smoothstep(8., 15., length(vViewPosition));
        totalEmissiveRadiance += vec3(.8,.9,1.) * step(.992, h) * far * pow(max(0., sin(h * 9000. + dot(normalize(vViewPosition), vec3(37., 53., 41.)))), 10.) * (1. - smoothstep(.1, .45, length(f))) * .8;`)
      // ánh đèn của ngôi làng xa, cộng sau lớp sương
      .replace('#include <fog_fragment>', `#include <fog_fragment>
        if (vP.z < -16.) { vec3 lamp = texture2D(uVillage, vec2((vP.x + 20.) / 40., -(vP.z + 16.) / 26.)).rgb; gl_FragColor.rgb += lamp * (.72 + .5 * (normal.x + normal.y - .6)) + vec3(.018, .026, .048) * (1. - smoothstep(-24., -16., vP.z)); }`);
  };
  const mesh = new THREE.Mesh(g, mat); mesh.receiveShadow = true;
  let dirty = false, any = false;
  const at = (x, z) => { const i = Math.round((x - X0) / SX * TW - .5), j = Math.round((z - Z0) / SZ * TH - .5); return i < 0 || j < 0 || i >= TW || j >= TH ? 0 : trail[j * TW + i]; };
  return {
    mesh, time,
    y: (x, z) => h0(x, z) + at(x, z),
    press(x, z, r, depth) {
      const ci = (x - X0) / SX * TW, cj = (z - Z0) / SZ * TH, ri = r * 1.7 / SX * TW, rj = r * 1.7 / SZ * TH;
      for (let j = Math.max(1, cj - rj | 0); j <= Math.min(TH - 2, cj + rj); j++) for (let i = Math.max(1, ci - ri | 0); i <= Math.min(TW - 2, ci + ri); i++) {
        const d = Math.hypot((i + .5 - ci) / TW * SX, (j + .5 - cj) / TH * SZ) / r, k = j * TW + i;
        if (d < 1) trail[k] = Math.min(trail[k], -depth * (1 - d * d) ** .7 * (1 + .16 * Math.sin(i * 1.7) * Math.sin(j * 2.1)));
        else if (d < 1.7 && trail[k] > -.004) trail[k] = Math.max(trail[k], depth * .24 * Math.sin((d - 1) / .7 * Math.PI) * (.7 + .3 * Math.sin(i * 2.3 + j)));
      }
      dirty = any = true;
    },
    /* tuyết rơi lấp dần vết lăn */
    refill(k) { if (!any) return; let m = 0; for (let i = 0; i < trail.length; i++) if (trail[i]) { trail[i] *= k; if (Math.abs(trail[i]) < 4e-4) trail[i] = 0; else m = 1; } any = !!m; dirty = true; },
    sync() { if (!dirty) return; for (let i = 0; i < half.length; i++) half[i] = trail[i] ? THREE.DataUtils.toHalfFloat(trail[i]) : 0; tex.needsUpdate = true; dirty = false; },
  };
}

/* ---------- Tuyết rơi ---------- */
export function makeSnowfall(time, count) {
  const q = rng(88), p = new Float32Array(count * 3), s = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) { p.set([(q() * 2 - 1) * 8, q() * 8, -7 + q() * 17], i * 3); s.set([q() * TAU, .22 + q() * .34, .5 + q() ** 3 * 1.1], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 3));
  const scale = { value: 800 };
  const o = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { time, scale }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec3 seed; uniform float time, scale; varying float a; void main(){ vec3 p = position; p.y = mod(p.y - time * seed.y, 8.) - .1; p.x += sin(time * .5 + seed.x) * .28 + sin(time * 1.3 + seed.x * 3.) * .06; p.z += cos(time * .4 + seed.x) * .2; vec4 m = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * m; float s = scale * .034 * seed.z / -m.z; gl_PointSize = clamp(s, 1.4, 26.); a = .78 * min(1., s / 1.4) * smoothstep(26., 9., s) + .1; a *= smoothstep(-.1, .25, p.y); }',
    fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; float f = 1. - smoothstep(.25, 1., r); gl_FragColor = vec4(.9, .94, 1., f * a); }',
  }));
  o.frustumCulled = false;
  return { mesh: o, scale };
}

/* ---------- Bụi vàng và bụi tuyết ---------- */
export function makeDust() {
  const N = 260, pos = new Float32Array(N * 3).fill(-99), col = new Float32Array(N * 4), g = new THREE.BufferGeometry(), scale = { value: 800 };
  const A = new THREE.BufferAttribute(pos, 3), C = new THREE.BufferAttribute(col, 4); g.setAttribute('position', A); g.setAttribute('tint', C);
  const mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { scale }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute vec4 tint; uniform float scale; varying vec4 c; void main(){ c = tint; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = scale * .055 / -m.z; }',
    fragmentShader: 'varying vec4 c; void main(){ float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard; gl_FragColor = vec4(c.rgb * c.a * (exp(-r * r * 9.) + .25 * (1. - r)), 1.); }' }));
  mesh.frustumCulled = false;
  const bits = Array.from({ length: N }, () => ({ life: 0 })); let next = 0;
  return {
    mesh, scale,
    puff(x, y, z, n, gold, spread = .12, power = 1) {
      for (let i = 0; i < n; i++) {
        const b = bits[next = (next + 1) % N], a = Math.random() * TAU, v = Math.random() * .5 * power;
        Object.assign(b, { x: x + (Math.random() - .5) * spread * 2, y, z: z + (Math.random() - .5) * spread * 2, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: (.35 + Math.random() * 1.3) * power, life: 1, rate: .45 + Math.random() * .6, gold, tw: Math.random() * 9 });
      }
    },
    step(dt, t) {
      bits.forEach((b, i) => {
        if (b.life <= 0) { pos[i * 3 + 1] = -99; return; }
        b.life -= dt * b.rate; b.vy -= dt * (b.gold ? .55 : 2.6); b.vx *= .985; b.vz *= .985; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        pos.set([b.x, b.y, b.z], i * 3);
        const k = Math.max(0, b.life) * (b.gold ? .5 + .5 * Math.sin(t * 14 + b.tw) : .55); col.set(Array.isArray(b.gold) ? [...b.gold, k] : b.gold ? [1, .72, .3, k] : [.85, .92, 1, k], i * 4);
      });
      A.needsUpdate = C.needsUpdate = true;
    },
  };
}

/* ---------- Sao băng ---------- */
export function makeMeteor(camera) {
  const pos = new Float32Array(12), g = new THREE.BufferGeometry(), A = new THREE.BufferAttribute(pos, 3), glow = { value: 0 };
  g.setAttribute('position', A); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { glow }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // u.x: 0 ở đuôi, 1 ở đầu; vệt sáng thon dần về phía đuôi
    fragmentShader: 'varying vec2 u; uniform float glow; void main(){ float y = abs(u.y - .5) * 2., w = mix(.05, .3, u.x * u.x); float tail = exp(-y * y / (w * w)) * pow(u.x, 2.6) * smoothstep(1., .985, u.x); vec2 h = vec2((u.x - .975) * 26., y); float head = exp(-dot(h, h) * 7.); gl_FragColor = vec4((mix(vec3(.5,.68,1.), vec3(1.,.97,.9), u.x) * tail * .85 + vec3(1.,.98,.94) * head) * glow, 1.); }' }));
  mesh.frustumCulled = false; mesh.visible = false;
  const a = V(), b = V(), side = V(), head = V(), tail = V(), look = V(), at = (x, y) => V(x, y, .5).unproject(camera).sub(camera.position).normalize().multiplyScalar(80).add(camera.position);
  let t = 1, life = 1;
  return {
    mesh,
    fire() {
      const d = Math.random() < .5 ? -1 : 1, x = -d * (.05 + Math.random() * .9), y = .72 + Math.random() * .26, drop = .2 + Math.random() * .22, run = clamp(.75 / camera.aspect, .42, 1);
      a.copy(at(x, y)); b.copy(at(x + d * run, y - drop)); life = .8 + Math.random() * .5; t = 0; mesh.visible = true;
    },
    step(dt) {
      if (!mesh.visible) return;
      t += dt / life; if (t >= 1) { mesh.visible = false; return; }
      head.lerpVectors(a, b, t); tail.lerpVectors(a, b, Math.max(0, t - .55)); camera.getWorldDirection(look);
      side.copy(b).sub(a).cross(look).normalize().multiplyScalar(.26);
      [[tail, -1], [tail, 1], [head, -1], [head, 1]].forEach(([p, k], i) => pos.set([p.x + side.x * k, p.y + side.y * k, p.z + side.z * k], i * 3));
      A.needsUpdate = true; glow.value = Math.min(1, t * 7) * (1 - t) ** .6 * 1.15;
    },
  };
}
