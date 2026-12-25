import { THREE, TAU, V, clamp, lerp, rng, smooth } from './util.js';
import { WISHES } from './wishes.js';
import { BASE, TOP, buildTree, motion, radiusAt, sway } from './tree.js';
import { CHARMS, GIFTS, makeBall, makeCharm, makeEnvelope, makeGift, makeSack, makeSnowyEnvelope, makeSnowman, topper } from './props.js';
import { HIGH, HOVER, LOW, MOST, STEP, makeTrails } from './trail.js';
import { makeVillage } from './village.js';
import { setupLetter } from './letter.js';
import { NIGHT, makeDust, makeEnv, makeForest, makeGround, makeMeteor, makeSky, makeSnowfall } from './world.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const view = $('view');

/* ---------- Dựng cảnh ---------- */
if (!document.createElement('canvas').getContext('webgl2')) { $('nogl').hidden = false; throw new Error('Trình duyệt không hỗ trợ WebGL 2'); }
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, .1, 200), time = { value: 0 };
const env = makeEnv(renderer);
scene.environment = env; scene.environmentIntensity = .5;
scene.fog = new THREE.FogExp2(NIGHT, .052);

const T = buildTree(), spinner = new THREE.Group();
spinner.add(T.tree);
const village = makeVillage(time), trails = makeTrails(time); spinner.add(trails.group);
const sky = makeSky(time), forest = makeForest(renderer, [T.leaves, T.trunk], env, village.pines), ground = makeGround(village.glow), fall = makeSnowfall(time, calm ? 0 : small ? 700 : 1100), dust = makeDust(), meteor = makeMeteor(camera);
scene.add(sky.group, forest, village.group, ground.mesh, spinner, fall.mesh, dust.mesh, meteor.mesh);

const star = topper(); star.position.y = TOP + .3; spinner.add(star);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
halo.position.copy(star.position); halo.scale.setScalar(2.1); spinner.add(halo);
function haloTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(255,190,90,.6)'); q.addColorStop(.25, 'rgba(255,160,60,.2)'); q.addColorStop(1, 'rgba(255,150,50,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const moon = new THREE.DirectionalLight(0x9cc6ff, 1.25); moon.position.set(-5, 7.5, 6.5); moon.target.position.set(0, 1.4, .6);
moon.castShadow = true; moon.shadow.mapSize.setScalar(small ? 1024 : 2048); moon.shadow.bias = -.0006; moon.shadow.normalBias = .025; moon.shadow.radius = 5;
Object.assign(moon.shadow.camera, { left: -4.4, right: 4.4, top: 4.2, bottom: -3.4, near: 1, far: 20 });
const fire = new THREE.PointLight(0xffb05c, 11, 10, 1.9); fire.position.set(.9, 1.7, 3.3);
const ember = new THREE.PointLight(0xffa84a, 7, 5, 1.6); ember.position.set(0, .55, .95);
const back = new THREE.PointLight(0xff9a3c, 4, 5, 1.6); back.position.set(0, .7, -1.2);
const boxGlow = new THREE.PointLight(0xffb45a, 0, 3, 1.8);
scene.add(moon, moon.target, new THREE.HemisphereLight(0x6f8fd6, 0x3a4668, .3), fire, ember, back, boxGlow);

/* đồ trang trí có sẵn: sao 5 cánh, sao 4 cánh, bông tuyết */
const proto = {}, charm = k => (proto[k] ??= makeCharm(k)).clone();
const onSurface = (a, y, out = .11) => { const r = radiusAt(y - .1) * .97 + out; return V(Math.sin(a) * r, y, Math.cos(a) * r); };
const fixed = [], hangers = new Set();
/* mỗi món treo là một con lắc: base là điểm móc, x/z là góc lệch, vx/vz là vận tốc góc */
function pendulum(o, a, y, out, lean) {
  o.rotation.order = 'YXZ';
  const h = { o, a, lean, base: onSurface(a, y, out), x: 0, z: 0, vx: 0, vz: 0, size: 1, shown: 1, unit: 1, seed: Math.random() * TAU };
  o.position.copy(h.base); o.rotation.set(0, a, lean); hangers.add(h); return h;
}
const nudge = (h, k) => { h.vz += (Math.random() < .5 ? -1 : 1) * k; h.vx += Math.random() * k * .5; };
const shift = V();
function swing(dt, push) {
  const w = motion.wind.value;
  for (const h of hangers) {
    const { o, base: b } = h, k = 26 / Math.sqrt(h.size), gust = Math.sin(clock * 1.25 + b.x * 1.6 + h.seed) + .5 * Math.sin(clock * 2.3 + h.seed * 3);
    h.vz += (-k * h.z + w * gust * 2.3 + push * Math.hypot(b.x, b.z) * 5 - h.vz * 1.5) * dt; h.z = clamp(h.z + h.vz * dt, -.85, .85);
    h.vx += (-k * h.x + w * Math.cos(clock * 1.1 + h.seed) * .8 - h.vx * 1.9) * dt; h.x = clamp(h.x + h.vx * dt, -.5, .1);
    h.shown += (h.size - h.shown) * (1 - Math.exp(-dt * 10));
    o.position.copy(b).add(sway(b, shift)); o.scale.setScalar(h.unit * h.shown);
    o.rotation.set(h.x, h.a + w * .13 * Math.sin(clock * .8 + h.seed * 2), h.lean + h.z);
  }
}
{
  const q = rng(15), kinds = ['star5', 'flake', 'star4'];
  for (let i = 0; i < 33; i++) {
    const h = 1 - Math.sqrt(1 - (i + .6) / 33.5), y = lerp(BASE + .42, TOP - .42, h), a = i * 2.39996 + (q() - .5) * .3, o = charm(kinds[i % 3]);
    const p = pendulum(o, a, y, .11, (q() - .5) * .16); p.unit = .82 + q() * .2;
    spinner.add(o); fixed.push(p.base);
  }
}

/* ---------- Hộp quà ---------- */
const gifts = GIFTS.slice(0, WISHES.length).map((g, i) => { const o = makeGift(g); o.position.y = ground.y(g[0], g[1]) - .025; o.userData.i = i; scene.add(o); return o; });
/* bóng tiếp xúc trên tuyết */
{
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), q = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  q.addColorStop(0, 'rgba(8,10,26,.95)'); q.addColorStop(.5, 'rgba(8,10,26,.62)'); q.addColorStop(1, 'rgba(8,10,26,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128);
  const mat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const blot = (px, pz, w, d, a, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat.clone()); m.material.opacity = k; m.position.set(px, ground.y(px, pz) + .006, pz); m.rotation.y = a; m.renderOrder = 1; scene.add(m); };
  blot(0, 0, 3.3, 3.3, 0, .6);
  GIFTS.slice(0, WISHES.length).forEach(([px, pz, w, , d, a]) => blot(px, pz, w * 1.55, d * 1.55, a, .85));
}
const opened = new Set();
let cardTimer = 0;
function openGift(i) {
  const o = gifts[i], u = o.userData, first = !u.goal;
  opened.add(i); u.goal = 1; u.light.visible = true;
  boxGlow.position.set(o.position.x, o.position.y + u.h + .25, o.position.z + .1); boxGlow.userData.on = 1;
  if (!calm) dust.puff(o.position.x, o.position.y + u.h, o.position.z, first ? 60 : 24, true, u.r * .5);
  $('wish').textContent = WISHES[i];
  $('count').textContent = opened.size === gifts.length ? 'Bạn đã mở hết quà rồi' : `Đã mở ${opened.size} trên ${gifts.length} hộp quà`;
  $('next').hidden = opened.size === gifts.length;
  clearTimeout(cardTimer);
  cardTimer = setTimeout(() => $('card').open || $('card').showModal(), calm ? 0 : first ? 950 : 350);
}
$('close').onclick = () => $('card').close();
$('next').onclick = () => { const i = gifts.findIndex((_, k) => !opened.has(k)); $('card').close(); if (i >= 0) openGift(i); };
$('card').addEventListener('close', () => { boxGlow.userData.on = 0; });
$('card').addEventListener('click', e => { const b = $('card').getBoundingClientRect(); if (e.target === $('card') && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) $('card').close(); });
gifts.forEach((g, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = `Mở hộp quà ${i + 1}`;
  b.onclick = () => openGift(i); b.onfocus = () => { g.userData.lift = .09; }; b.onblur = () => { g.userData.lift = 0; };
  $('keys').append(b);
});

/* ---------- Máy quay ---------- */
let W = 1, H = 1, ratio = Math.min(devicePixelRatio || 1, 2), tilt = .075, zoom = 1, spin = -.35, speed = 0;
let dist = 14, aimY = 1.6, nearZ = 4;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const tall = Math.max(6.75, 3.95 / camera.aspect), head = W < 1000 ? lerp(.09, .14, smooth(.9, .5, camera.aspect)) : .035;
  dist = tall / 2 / Math.tan(camera.fov * Math.PI / 360); aimY = TOP + .6 + tall * head - tall / 2;
  scene.fog.density = .6 / dist;
  const k = H * ratio / Math.tan(camera.fov * Math.PI / 360) / 2;
  T.scale.value = fall.scale.value = dust.scale.value = village.scale.value = trails.scale.value = k; sky.px.value = ratio * clamp(H / 900, .8, 1.3);
  aim();
}
function aim() {
  const d = dist / zoom, y = lerp(aimY, 2.25, smooth(1, 1.8, zoom));
  nearZ = Math.cos(tilt) * d - (y + Math.sin(tilt) * d) / Math.tan(tilt + camera.fov * Math.PI / 360 * .84);
  camera.position.set(0, y + Math.sin(tilt) * d, Math.cos(tilt) * d); camera.lookAt(0, y, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
}

/* ---------- Dò tia ---------- */
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), flatPlane = new THREE.Plane(V(0, 1, 0), 0);
const shoot = (x, y) => { ndc.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(ndc, camera); };
const hit = list => ray.intersectObjects(list, false)[0];
const onGround = (x, y, lift = 0) => { shoot(x, y); flatPlane.constant = -lift; const p = ray.ray.intersectPlane(flatPlane, V()); return p && p.z > -3.5 && p.z < 9 ? p : null; };
const onTree = (x, y, size = 1) => { shoot(x, y); const p = hit([T.shell]); if (!p) return null; const l = spinner.worldToLocal(p.point); return { a: Math.atan2(l.x, l.z), y: clamp(l.y + .14 * size, BASE + .22, TOP - .1) }; };

/* ---------- Charm ---------- */
const KEY = 'merry-christmas-3d', LIMIT = 150;
let hung = [];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(hung.map(({ k, a, y, h }) => ({ k, a: +a.toFixed(3), y: +y.toFixed(3), s: +h.size.toFixed(2) })))); } catch { /* chế độ riêng tư */ } };
const proxyGeo = new THREE.SphereGeometry(.13, 8, 6).translate(0, -.12, 0), proxyMat = new THREE.MeshBasicMaterial();
const MIN = .5, MAX = 2.4;
function attach(k, a, y, size = 1) {
  const o = charm(k), h = pendulum(o, a, y, .13, 0), c = { k, a, y, o, h }, p = new THREE.Mesh(proxyGeo, proxyMat);
  h.unit = 1.22; h.size = size; h.shown = size * .55;
  p.visible = false; p.userData.c = c; o.add(p); c.p = p; place(c, a, y); spinner.add(o); return c;
}
/* charm càng lớn càng treo nhô ra ngoài để không lút vào tán lá */
function place(c, a, y) {
  const h = c.h, x = h.base.x, z = h.base.z; c.a = h.a = a; c.y = y; h.lean = Math.sin(a * 37 + y * 11) * .05;
  h.base.copy(onSurface(a, y, .13 + (h.size - 1) * .07));
  h.vz = clamp(h.vz - ((h.base.x - x) * Math.cos(a) - (h.base.z - z) * Math.sin(a)) * 9, -4, 4); // kéo đi thì charm trễ lại phía sau
}
function resizeCharm(c, size) { c.h.size = clamp(size, MIN, MAX); place(c, c.a, c.y); syncTools(); }
const detach = c => { spinner.remove(c.o); hangers.delete(c.h); if (picked === c) select(null); };

/* thanh chỉnh cỡ đi theo charm đang chọn */
let picked = null;
const tools = $('tools'), spot = V();
function select(c) { picked = c; tools.hidden = !c; if (c) { syncTools(); followTools(); } }
function syncTools() { if (!picked) return; $('smaller').disabled = picked.h.size <= MIN + .01; $('bigger').disabled = picked.h.size >= MAX - .01; }
function followTools() {
  if (!picked) return;
  const s = picked.h.unit * picked.h.shown; picked.o.localToWorld(spot.set(0, -.12, 0));
  if (Math.cos(picked.a + spin) < -.15) { select(null); return; } // đã xoay ra mặt sau
  const px = H / 2 / Math.tan(camera.fov * Math.PI / 360) / camera.position.distanceTo(spot); spot.project(camera);
  const w = tools.offsetWidth, x = (spot.x + 1) / 2 * W, y = (1 - spot.y) / 2 * H, low = y + .17 * s * px + 6, top = low + 52 > H - 12 ? y - .17 * s * px - 56 : low;
  tools.style.transform = `translate(${clamp(x - w / 2, 8, W - w - 8)}px,${Math.max(8, top)}px)`;
}
const step = k => { if (picked) { resizeCharm(picked, picked.h.size * k); nudge(picked.h, .5); save(); } };
$('smaller').onclick = () => step(1 / 1.2); $('bigger').onclick = () => step(1.2);
$('unhook').onclick = () => { if (picked) { remove(picked); save(); refresh(); } };
const remove = c => { detach(c); hung = hung.filter(o => o !== c); };
const refresh = () => { $('clear').style.visibility = hung.length || lines.length ? '' : 'hidden'; };
function hang(k, a, y) {
  if (hung.length >= LIMIT) { toast('Cây đã kín charm, gỡ bớt vài cái nhé.'); return; }
  const c = attach(k, a, y); hung.push(c); nudge(c.h, 2.2); select(c); save(); refresh();
}
function hangAuto(k) {
  const all = [...fixed, ...hung.map(c => c.h.base)]; let best, far = -1;
  for (let i = 0; i < 160; i++) {
    const a = -spin + (Math.random() * 2 - 1) * .95, y = BASE + .55 + Math.random() ** 1.5 * (TOP - BASE - .85), p = onSurface(a, y, .13);
    const d = Math.min(9, ...all.map(o => o.distanceTo(p))); if (d > far) { far = d; best = [a, y]; }
  }
  hang(k, ...best);
  if (far < .27) { speed = 2.1; idleAt = clock + 6; toast('Mặt này kín rồi, mình xoay sang mặt khác nhé.'); }
}
try { const old = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(old)) hung = old.filter(c => c && Object.hasOwn(CHARMS, c.k) && Number.isFinite(c.a) && c.y > BASE && c.y < TOP).slice(0, LIMIT).map(c => attach(c.k, c.a, c.y, clamp(Number(c.s) || 1, MIN, MAX))); } catch { /* chưa có */ }

/* ---------- Vệt sáng ---------- */
const LINES = 'merry-christmas-3d-lines', MANY = 24, TINTS = [['#ffc24a', 'Vàng'], ['#dfeaff', 'Trắng bạc'], ['#ff4d58', 'Đỏ'], ['#ff7fcb', 'Hồng'], ['#a77bff', 'Tím'], ['#3f8cff', 'Xanh dương'], ['#4dffa0', 'Xanh lá']];
let lines = [], chosen = null, drawing = false, tint = TINTS[0][0], stroke = null, coil = null, tipAt = 0;
const saveLines = () => { try { localStorage.setItem(LINES, JSON.stringify(lines.map(t => t.data()))); } catch { /* chế độ riêng tư hoặc hết chỗ */ } };
try { const old = JSON.parse(localStorage.getItem(LINES)); if (Array.isArray(old)) lines = old.slice(0, MANY).map(trails.restore).filter(Boolean); } catch { /* chưa có */ }
const dropLine = t => { t.free(); lines = lines.filter(o => o !== t); if (chosen === t) choose(null); saveLines(); syncBrush(); refresh(); };
function syncBrush() {
  $('brush').hidden = !drawing && !chosen;
  $('brushTitle').textContent = chosen ? 'Đổi màu vệt sáng' : 'Vẽ vệt sáng'; $('undo').textContent = chosen ? 'Gỡ vệt này' : 'Xóa nét cuối';
  $('undo').style.visibility = chosen || lines.length ? '' : 'hidden'; $('wrap').hidden = !!chosen;
  const c = chosen ? chosen.color : tint; let known = false;
  for (const b of $('colours').querySelectorAll('button')) { const on = b.dataset.c === c; known ||= on; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  $('colours').querySelector('label').classList.toggle('on', !known);
}
function choose(t) { if (chosen) chosen.boost = 1; chosen = t; if (t) { t.boost = 1.5; select(null); } syncBrush(); }
function setDraw(on) { drawing = on; if (on) { setTray(false); select(null); } choose(null); if (on) toast('Vuốt trên cây để vẽ. Giữ tay ở mép cây, cây sẽ tự xoay để bạn vẽ vòng ra sau.'); }
function setTint(c, done = true) { if (chosen) { chosen.color = c; if (done) saveLines(); } else tint = c; syncBrush(); }
for (const [c, name] of TINTS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.c = c; b.style.setProperty('--c', c); b.title = name; b.setAttribute('aria-label', 'Màu ' + name.toLowerCase()); b.onclick = () => setTint(c); $('colours').append(b); }
{
  const l = document.createElement('label'), i = document.createElement('input'); i.type = 'color'; i.value = '#ff9a3c'; l.title = 'Màu khác'; i.setAttribute('aria-label', 'Chọn màu khác');
  i.oninput = () => setTint(i.value, false); i.onchange = () => setTint(i.value); l.append(i); $('colours').append(l);
}
const full = () => { if (lines.length < MANY) return false; toast('Cây đã nhiều vệt sáng, xóa bớt vài nét nhé.'); return true; };
/* điểm trên mặt cây gần ngón tay nhất; ra ngoài mép thì bám theo mép */
const axisAt = V();
function grab(x, y) {
  const px = v => { axisAt.set(0, v, 0).project(camera); return [(axisAt.x + 1) / 2 * W, (1 - axisAt.y) / 2 * H]; }, [cx, hi] = px(HIGH), [, lo] = px(LOW + .12);
  y = clamp(y, hi, lo); let far = x, near = cx, p = onShell(x, y);
  if (!p) for (let i = 0; i < 9; i++) { const mid = (far + near) / 2, q = onShell(mid, y); if (q) { near = mid; p = q; } else far = mid; }
  if (!p) return null;
  const half = Math.max(36, radiusAt(p.y) * (lo - hi) / (HIGH - LOW));
  return { ...p, off: (x - cx) / half };
}
const onShell = (x, y) => { shoot(x, y); const p = hit([T.shell]); if (!p) return null; const l = spinner.worldToLocal(p.point); return { a: Math.atan2(l.x, l.z), y: clamp(l.y, LOW, HIGH) }; };
function beginStroke(x, y) { const p = grab(x, y); if (!p || full()) return null; choose(null); const t = trails.trail(tint); t.add(p.a, p.y); return stroke = { t, a: p.a, y: p.y, x, sy: y }; }
/* mỗi khung hình: đầu bút đuổi theo ngón tay thật êm, ở gần mép thì cây tự xoay */
function draw(dt) {
  if (coil) {
    const { t } = coil; coil.f = Math.min(1, coil.f + (calm ? 1 : dt / 4.2)); const n = Math.round(coil.f * coil.n);
    for (let i = t.pts.length; i <= n; i++) { const f = i / coil.n; t.add(coil.a + coil.turn * f, lerp(LOW + .16, HIGH - .12, f ** .9) + Math.sin(f * 23) * .025); }
    if (!calm) spin -= coil.turn * dt / 4.2 * .8;
    tip(t); if (coil.f >= 1) { coil = null; saveLines(); }
  }
  if (!stroke) return;
  const s = stroke, p = grab(s.x, s.sy); if (!p) return;
  const e = Math.abs(p.off); if (e > .6) spin -= Math.sign(p.off) * smooth(.6, 1.05, e) * 1.9 * dt;
  const k = 1 - Math.exp(-dt * 13), a0 = s.a, y0 = s.y; s.a += (((p.a - s.a) % TAU + TAU * 1.5) % TAU - Math.PI) * k; s.y += (p.y - s.y) * k;
  const last = s.t.pts.at(-1), r = radiusAt(s.y) + HOVER, d = Math.hypot((s.a - last[0]) * r, s.y - last[1]), n = Math.floor(d / STEP);
  for (let i = 1; i <= n && s.t.pts.length < MOST; i++) s.t.add(lerp(last[0], s.a, i / n), lerp(last[1], s.y, i / n));
  if (n) tip(s.t);
}
function tip(t) { if (calm || clock < tipAt) return; tipAt = clock + .035; const w = spinner.localToWorld(t.at.at(-1).clone()), c = new THREE.Color(t.color); dust.puff(w.x, w.y, w.z, 4, [.35 + c.r * .65, .35 + c.g * .65, .35 + c.b * .65], .035, .24); }
function endStroke(keep = true) {
  if (!stroke) return; const { t } = stroke; stroke = null;
  if (!keep || t.length < .12) { t.free(); return; }
  lines.push(t); saveLines(); syncBrush(); refresh();
}
/* vệt sáng nằm dưới ngón tay, chỉ tính mặt đang nhìn thấy */
function lineAt(x, y) {
  let best = null, near = 24;
  for (const t of lines) t.at.forEach((p, i) => { if (Math.cos(t.pts[i][0] + spin) < .05) return; spinner.localToWorld(spot.copy(p)).project(camera); const d = Math.hypot((spot.x + 1) / 2 * W - x, (1 - spot.y) / 2 * H - y); if (d < near) { near = d; best = t; } });
  return best;
}
$('streak').onclick = () => setDraw(true);
$('brushDone').onclick = () => { setDraw(false); $('bag').focus({ preventScroll: true }); };
$('undo').onclick = () => { if (coil) return; if (chosen || lines.length) dropLine(chosen || lines.at(-1)); };
$('wrap').onclick = () => { if (coil || stroke || full()) return; const t = trails.trail(tint), turn = TAU * 5; coil = { t, a: -spin - .6, turn, f: 0, n: 900 }; lines.push(t); speed = 0; syncBrush(); refresh(); };
{
  const c = $('streakArt'), g = c.getContext('2d'), q = rng(8), at = t => [16 + t * 304, 56 + Math.sin(t * 7.4 + .4) * 27 * (1 - t * .35)];
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  for (const [w, s] of [[13, 'rgba(255,170,60,.07)'], [7, 'rgba(255,176,70,.16)'], [2.6, '#ffc24a'], [1.2, '#fff4d8']]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); for (let t = 0; t <= 1; t += .01) g.lineTo(...at(t)); g.stroke(); }
  for (const [s, k] of [[1, .5], [-1, .34]]) { g.lineWidth = 1.2; g.strokeStyle = `rgba(255,206,110,${k})`; g.beginPath(); for (let t = 0; t <= 1; t += .01) { const [x, y] = at(t); g.lineTo(x, y + s * Math.sin(t * 15) * 9 * Math.sin(t * 3.14)); } g.stroke(); }
  for (let i = 0; i < 60; i++) { const [x, b] = at(q()), y = b + q() ** 2 * 22, r = .8 + q() * 1.5; g.fillStyle = `rgba(255,232,180,${.4 + q() * .6})`; g.beginPath(); g.arc(x + (q() - .5) * 16, y + (q() - .5) * 16, r, 0, TAU); g.fill(); }
  for (const t of [.17, .46, .83]) { const [x, y] = at(t); g.fillStyle = '#fff6de'; for (const [a, b] of [[15, 1.3], [1.3, 15]]) { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); } }
}

/* ảnh thu nhỏ chụp từ chính mẫu 3D */
const thumbs = {};
{
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, .01, 20), l = new THREE.DirectionalLight(0xffe2bd, 2.6), l2 = new THREE.DirectionalLight(0xbcd0ff, 1.3);
  l.position.set(2, 3, 4); l2.position.set(-3, 1, 2); s.add(l, l2); s.environment = env; s.environmentIntensity = 1.1;
  const shot = (o, px, pad) => {
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(V()), z = b.getSize(V()); s.add(o);
    const d = Math.max(z.x, z.y) * pad / 2 / Math.tan(Math.PI / 18); cam.position.set(c.x + d * .12, c.y + d * .1, c.z + d); cam.lookAt(c); cam.updateMatrixWorld();
    renderer.setPixelRatio(1); renderer.setSize(px, px, false); renderer.setClearColor(0, 0); renderer.render(s, cam);
    const out = document.createElement('canvas'); out.width = out.height = px; out.getContext('2d').drawImage(view, 0, 0); s.remove(o); return out;
  };
  const shadows = renderer.shadowMap.enabled; renderer.shadowMap.enabled = false;
  for (const k in CHARMS) {
    thumbs[k] = shot(charm(k), 176, 1.16);
    const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.title = CHARMS[k][0]; b.setAttribute('aria-label', 'Treo ' + CHARMS[k][0]); b.append(thumbs[k]); $('grid').append(b);
  }
  $('bag').append(shot(makeSack(), 288, 1.1));
  setupLetter({ button: shot(makeSnowyEnvelope(), 320, 1.06), envelope: shot(makeEnvelope(), 280, 1.1), calm, toast });
  renderer.shadowMap.enabled = shadows;
}

const setTray = on => { if (on && (drawing || chosen)) setDraw(false); $('tray').hidden = !on; $('bag').setAttribute('aria-expanded', on); $('bag').setAttribute('aria-label', on ? 'Đóng túi charm' : 'Mở túi charm'); };
$('bag').onclick = () => { setTray($('tray').hidden); if (!$('tray').hidden && getComputedStyle($('bag')).visibility === 'hidden') $('shut').focus({ preventScroll: true }); };
$('shut').onclick = () => { setTray(false); $('bag').focus(); };
$('clear').onclick = () => { if (coil) return; hung.forEach(detach); hung = []; save(); lines.forEach(t => t.free()); lines = []; saveLines(); refresh(); };
refresh();

let drag = null;
$('grid').addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  if (!b || drag || e.button) return;
  drag = { k: b.dataset.k, id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
  if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
});
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !e.detail) hangAuto(b.dataset.k); }); // bàn phím
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.c) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    drag.c = attach(drag.k, 0, 2);
    const c = drag.ghost = document.createElement('canvas'); c.width = c.height = 176; c.className = 'ghost'; c.getContext('2d').drawImage(thumbs[drag.k], 0, 0); document.body.append(c);
    $('tray').classList.add('away');
  }
  const p = drag.at = onTree(e.clientX, e.clientY);
  drag.c.o.visible = !!p; drag.ghost.style.opacity = p ? 0 : 1; drag.ghost.style.transform = `translate(${e.clientX - 38}px,${e.clientY - 38}px)`;
  if (p) place(drag.c, p.a, p.y);
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag; drag = null;
  if (!d.c) { if (e.type === 'pointerup') hangAuto(d.k); return; }
  d.ghost.remove(); $('tray').classList.remove('away'); detach(d.c);
  if (e.type === 'pointerup' && d.at) hang(d.k, d.at.a, d.at.y); else toast('Thả charm lên cây nhé.');
};
addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);

/* ---------- Vo tuyết, người tuyết ---------- */
let balls = [], men = [];
const maxR = () => W / H < .8 ? .37 : .5;
/* không cho quả cầu xuyên qua hộp quà và gốc cây */
function clear(p, r) {
  for (let k = 0; k < 2; k++) for (const [x, z, R] of [[0, 0, .3], ...gifts.map(g => [g.position.x, g.position.z, g.userData.r * .86])]) {
    const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || .01, m = R + r * .8; if (d < m) { p.x = x + dx / d * m; p.z = z + dz / d * m; }
  }
  p.z = Math.min(p.z, nearZ - r * .4);
  const edge = Math.tan(camera.fov * Math.PI / 360) * camera.aspect * (camera.position.z - p.z);
  p.x = clamp(p.x, -edge + r * .5, edge - r * .5); return p;
}
function newBall(p) {
  if (balls.length > 7) { scene.remove(balls[0].m); balls.shift(); }
  const b = { m: makeBall(), x: p.x, z: p.z, r: .05, over: null }; b.y = ground.y(p.x, p.z) + .03; b.m.position.set(b.x, b.y, b.z); scene.add(b.m); balls.push(b); return b;
}
/* ngón tay đang ở trên quả cầu o (tính theo màn hình, vì nhìn xiên thì khoảng cách trên đất rất khó canh) */
function touching(o, b, x, y) {
  const c = o.m.position.clone().project(camera), px = H / 2 / Math.tan(camera.fov * Math.PI / 360) / camera.position.distanceTo(o.m.position);
  const dx = Math.abs(x - (c.x + 1) / 2 * W), dy = y - (1 - c.y) / 2 * H;
  return dx < (o.r + b.r * .5) * px + 6 && dy < o.r * px + 6 && dy > -(o.r + b.r * 2) * px - 6;
}
function roll(b, p, x, y) {
  if (!p) return;
  clear(p, b.r);
  b.over = b.r > .11 ? balls.find(o => o !== b && o.r > .11 && (touching(o, b, x, y) || Math.hypot(o.x - p.x, o.z - p.z) < (o.r + b.r) * .8)) || null : null;
  if (b.over) { b.x = p.x; b.z = p.z; return; }
  const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < 1e-4) return;
  const n = Math.ceil(d / .05);
  for (let i = 1; i <= n; i++) {
    b.r += d / n * (W / H < .8 ? .13 : .085) * Math.max(0, 1 - b.r / maxR());
    ground.press(b.x + dx * i / n, b.z + dz * i / n, b.r * .74, Math.min(.1, b.r * .3));
  }
  b.m.rotateOnWorldAxis(V(dz, 0, -dx).normalize(), d / b.r); b.x = p.x; b.z = p.z;
}
/* thả ngay chỗ phong bì hay túi quà thì lăn sang trái, để không bị che mất */
function clearIcons(o, y, r, tall) {
  const c = V(o.x, y, o.z), px = H / 2 / Math.tan(camera.fov * Math.PI / 360) / camera.position.distanceTo(c); c.project(camera);
  const x = (c.x + 1) / 2 * W, sy = (1 - c.y) / 2 * H, a = $('mail').getBoundingClientRect(), b = $('bag').getBoundingClientRect(), left = Math.min(a.left, b.left);
  if (x + r * px > left && sy + r * px > Math.min(a.top, b.top) && sy - tall * px < H) o.x -= (x + r * px + 8 - left) / px;
}
function release(b) {
  if (b.over) {
    const o = b.over, R = clamp(Math.max(b.r, o.r), .2, .5), h = clamp(Math.min(b.r, o.r), R * .62, R * .74);
    scene.remove(b.m, o.m); balls = balls.filter(x => x !== b && x !== o);
    const g = makeSnowman(R, h), m = { g, x: o.x, z: o.z, born: clock }; g.position.set(o.x, ground.y(o.x, o.z), o.z); scene.add(g); men.push(m);
    if (men.length > 6) scene.remove(men.shift().g);
    $('toast').classList.remove('on');
    dust.puff(o.x, g.position.y + R * 2, o.z, 50, false, R * .7, 1.2); return;
  }
  if (b.r < .12) { scene.remove(b.m); balls = balls.filter(x => x !== b); dust.puff(b.x, b.y, b.z, 12, false, .05, .7); toast('Giữ và lăn tuyết qua lại để quả cầu to dần.'); return; }
  clearIcons(b, b.y, b.r, b.r);
  toast(balls.length > 1 ? 'Kéo một quả cầu đè lên quả kia để dựng người tuyết.' : 'Vo thêm một quả nữa để làm người tuyết.');
}

/* ---------- Chạm, kéo, chụm ---------- */
let act = null, idleAt = 3, clock = 0; const fingers = new Map(); let pinch = 0;
function pick(x, y) {
  shoot(x, y);
  const h = hit([...gifts.map(g => g.userData.box), ...hung.map(c => c.p), ...balls.map(b => b.m), ...men.map(m => m.g.userData.hit), T.shell]);
  if (h) {
    const o = h.object;
    const g = gifts.find(g => g.userData.box === o); if (g) return { type: 'gift', g };
    if (o.userData.c) return { type: 'charm', c: o.userData.c };
    const b = balls.find(b => b.m === o); if (b) return { type: 'ball', b };
    const m = men.find(m => m.g.userData.hit === o); if (m) return { type: 'man', m };
    return { type: 'spin', leaf: spinner.worldToLocal(h.point.clone()), at: h.point };
  }
  const p = onGround(x, y);
  return p && p.z > -1.2 && p.z < 8 && (p.z > 1.9 || Math.abs(p.x) > 1.5) ? { type: 'snow', p } : { type: 'spin' };
}
const turn = (dx, dy) => { spin += dx * .0085; speed = clamp(lerp(speed, dx * .3, .5), -3, 3); tilt = clamp(tilt + dy * .0022, .035, .62); aim(); };
view.addEventListener('pointerdown', e => {
  if (e.button || coil) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]); view.setPointerCapture(e.pointerId);
  if (fingers.size === 2) { if (act?.b) release(act.b); endStroke(stroke?.t.length > .5);
    const [a, b] = [...fingers.values()], c = act?.c || pick((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).c; // chụm trên charm thì đổi cỡ charm
    if (act?.c) act.c.o.visible = true;
    act = { type: 'pinch', c }; if (c) select(c); pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
  if (fingers.size > 2) return;
  act = { ...pick(e.clientX, e.clientY), id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, far: 0 }; speed = 0;
  if (drawing && act.type !== 'gift') act = { ...act, type: act.leaf || act.c ? 'draw' : 'spin', b: null, m: null, c: null };
  if (act.b) { const p = onGround(e.clientX, e.clientY, act.b.r); act.off = p ? [act.b.x - p.x, act.b.z - p.z] : [0, 0]; }
  if (act.m) { const p = onGround(e.clientX, e.clientY, .3); act.off = p ? [act.m.x - p.x, act.m.z - p.z] : [0, 0]; }
});
view.addEventListener('pointermove', e => {
  if (!act && e.pointerType === 'mouse') { const k = pick(e.clientX, e.clientY).type; view.style.cursor = k === 'gift' ? 'pointer' : 'grab'; return; }
  if (!fingers.has(e.pointerId)) return;
  fingers.set(e.pointerId, [e.clientX, e.clientY]);
  if (act?.type === 'pinch') { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), k = d / (pinch || d); pinch = d; if (act.c) resizeCharm(act.c, act.c.h.size * k); else { zoom = clamp(zoom * k, 1, 2.6); aim(); } return; }
  if (!act || e.pointerId !== act.id) return;
  const dx = e.clientX - act.px, dy = e.clientY - act.py; act.px = e.clientX; act.py = e.clientY;
  act.far = Math.max(act.far, Math.hypot(e.clientX - act.x, e.clientY - act.y));
  if (act.far < 6) return;
  view.style.cursor = 'grabbing';
  if (act.type === 'gift') act.type = 'spin';
  if (act.type === 'snow') { act.b = newBall(act.p); act.off = [0, 0]; act.type = 'ball'; }
  if (act.type === 'draw') { if (!stroke && !act.done) { act.done = !beginStroke(act.x, act.y); } if (stroke) { stroke.x = e.clientX; stroke.sy = e.clientY; } }
  if (act.type === 'spin') turn(dx, dy);
  else if (act.type === 'ball') { const p = onGround(e.clientX, e.clientY, act.b.r); if (p) roll(act.b, p.add(V(act.off[0], 0, act.off[1])), e.clientX, e.clientY); }
  else if (act.type === 'man') { const p = onGround(e.clientX, e.clientY, .3); if (p) { p.x += act.off[0]; p.z += act.off[1]; clear(p, act.m.g.userData.R); act.m.x = p.x; act.m.z = p.z; } }
  else if (act.type === 'charm') { const p = act.at = onTree(e.clientX, e.clientY, act.c.h.size); act.c.o.visible = !!p; if (p) place(act.c, p.a, p.y); }
});
const lift = e => {
  fingers.delete(e.pointerId);
  if (act?.type === 'pinch') { if (!fingers.size) { if (act.c) save(); act = null; idleAt = clock + 7; } return; }
  if (!act || e.pointerId !== act.id) return;
  const a = act; act = null; idleAt = clock + 7; view.style.cursor = '';
  if (a.type === 'gift' && a.far < 6 && e.type === 'pointerup') openGift(a.g.userData.i);
  if (a.type === 'draw') endStroke();
  const line = a.far < 6 && e.type === 'pointerup' && (a.leaf || a.type === 'draw') ? lineAt(e.clientX, e.clientY) : null;
  if (line) { choose(line); return; }
  if (chosen && a.far < 6) choose(null);
  if (a.type === 'draw') return;
  if (a.far < 6 && e.type === 'pointerup') { select(a.type === 'charm' ? a.c : null); if (a.type === 'charm') nudge(a.c.h, 1.8); else if (a.leaf) shake(a.leaf, a.at); }
  if (a.type === 'ball' && a.far >= 6) release(a.b);
  if (a.type === 'man' && a.far >= 6) { const R = a.m.g.userData.R; clearIcons(a.m, a.m.g.position.y + R, R, R * 2); }
  if (a.type === 'charm' && a.far >= 6) { if (!a.at && e.type === 'pointerup') remove(a.c); a.c.o.visible = true; save(); refresh(); }
};
view.addEventListener('pointerup', lift); view.addEventListener('pointercancel', lift);
/* chạm vào cây: cành rung, charm gần đó đung đưa, tuyết trên cành rơi xuống */
let shookAt = -9;
function shake(p, world) {
  if (calm) return;
  motion.hit.value.copy(p); shookAt = clock;
  for (const h of hangers) { const d = h.base.distanceTo(p); if (d < 1) nudge(h, 4 * (1 - d)); }
  dust.puff(world.x, world.y, world.z + .08, 44, false, .26, .4);
}
let wheelSave = 0;
view.addEventListener('wheel', e => { e.preventDefault(); const c = pick(e.clientX, e.clientY).c;
  if (c) { select(c); resizeCharm(c, c.h.size * Math.exp(-e.deltaY * .0016)); clearTimeout(wheelSave); wheelSave = setTimeout(save, 400); return; }
  zoom = clamp(zoom * Math.exp(-e.deltaY * .0012), 1, 2.6); aim(); }, { passive: false });
addEventListener('keydown', e => {
  if ($('card').open || $('letter').open) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { speed = e.key === 'ArrowLeft' ? -1.6 : 1.6; idleAt = clock + 7; }
  if (picked) {
    if (e.key === '+' || e.key === '=') step(1.2);
    else if (e.key === '-') step(1 / 1.2);
    else if (e.key === 'Delete' || e.key === 'Backspace') $('unhook').click();
    else if (e.key === 'Escape') { select(null); return; }
  }
  if (e.key === 'Escape' && (drawing || chosen)) { endStroke(); setDraw(false); return; }
  if (e.key === 'Escape' && !$('tray').hidden) { setTray(false); $('bag').focus(); }
});

let toastTimer = 0;
function toast(text) { $('toast').textContent = text; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3600); }

/* ---------- Vòng lặp ---------- */
const lean = new THREE.Quaternion(), turnQ = new THREE.Quaternion(), leanAngle = new THREE.Euler(), UP = V(0, 1, 0);
let lastSpin = spin, lastRate = 0, push = 0;
let last = 0, fillAt = 0, twinkleAt = 2, meteorAt = 4, frames = 0, spent = 0;
function frame(ms) {
  const raw = ms / 1000 - last, dt = Math.min(.05, raw || .016); last = ms / 1000; clock += dt;
  time.value = T.time.value = calm ? 1 : clock;
  draw(dt);
  if (act?.type !== 'spin') { spin += speed * dt; speed *= Math.exp(-dt * 1.9); }
  if (!act && !drag && !calm && !picked && !drawing && !chosen && $('tray').hidden && !$('card').open && !$('letter').open && clock > idleAt) spin += dt * .11 * smooth(0, 2, clock - idleAt);
  // gió từng cơn; cả cây nghiêng rất nhẹ theo gió
  const rate = (spin - lastSpin) / dt; push += ((lastRate - rate) / dt * .16 - push) * Math.min(1, dt * 14); push = clamp(push, -3, 3); lastSpin = spin; lastRate = rate;
  if (!calm) {
    const gust = .55 + .3 * Math.sin(clock * .31) + .25 * Math.sin(clock * .17 + 2) * Math.sin(clock * .53), since = clock - shookAt;
    motion.time.value = clock; motion.wind.value = gust; motion.kick.value = since < 3 ? -.05 * Math.exp(-since * 2.3) * Math.cos(since * 13) : 0;
    lean.setFromEuler(leanAngle.set((Math.sin(clock * .62) * .5 + .3) * .005 * gust, 0, -(Math.sin(clock * .83 + 1) * .6 + .4) * .008 * gust));
    swing(dt, push);
  } else for (const h of hangers) { h.shown = h.size; h.o.position.copy(h.base); h.o.scale.setScalar(h.unit * h.size); h.o.rotation.set(0, h.a, h.lean); }
  spinner.quaternion.copy(lean).multiply(turnQ.setFromAxisAngle(UP, spin));
  followTools();
  halo.material.opacity = calm ? .8 : .72 + .2 * Math.sin(clock * 1.4);

  for (const g of gifts) {
    const u = g.userData; u.open += (u.goal - u.open) * (1 - Math.exp(-dt * 3.6)); u.hinge.rotation.x = -1.28 * u.open;
    const y = ground.y(g.position.x, g.position.z) - .025 + u.lift; g.position.y += (y - g.position.y) * .2;
  }
  boxGlow.intensity += ((boxGlow.userData.on ? 5 : 0) - boxGlow.intensity) * (1 - Math.exp(-dt * 3));
  if (!calm && clock > twinkleAt) { twinkleAt = clock + 1.1 + Math.random() * 1.6; const left = gifts.filter(g => !g.userData.goal), g = left[Math.random() * left.length | 0]; if (g) dust.puff(g.position.x, g.position.y + g.userData.h + .06, g.position.z, 5, true, .1, .45); }

  // sao băng: cách nhau 7 tới 18 giây, thỉnh thoảng có hai vệt liền nhau
  if (!calm && clock > meteorAt) { meteorAt = clock + (Math.random() < .18 ? 1.5 : 7 + Math.random() * 11); meteor.fire(); }
  meteor.step(dt);

  for (const b of balls) {
    const o = b.over, x = o ? o.x : b.x, z = o ? o.z : b.z, y = o ? o.y + o.r * .84 + b.r * .68 : ground.y(b.x, b.z) + b.r * .84, k = 1 - Math.exp(-dt * (o ? 11 : 20));
    b.y = o ? b.y : y; b.m.position.x += (x - b.m.position.x) * k; b.m.position.y += (y - b.m.position.y) * k; b.m.position.z += (z - b.m.position.z) * k; b.m.scale.setScalar(b.r);
  }
  for (const m of men) {
    const p = m.g.position, e = calm ? 1 : smooth(0, .7, clock - m.born); p.x += (m.x - p.x) * (1 - Math.exp(-dt * 20)); p.z += (m.z - p.z) * (1 - Math.exp(-dt * 20)); p.y += (ground.y(m.x, m.z) - .02 - p.y) * .3;
    m.g.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) - clamp(p.x * .8, -.42, .42); m.g.userData.extra.position.y = (1 - e) * .22; m.g.userData.extra.scale.setScalar(.9 + .1 * e);
  }
  if (clock > fillAt) { fillAt = clock + .12; if (act?.type !== 'ball') ground.refill(.9955); }
  ground.sync(); dust.step(dt, clock);
  renderer.render(scene, camera);

  // máy yếu thì tự giảm độ phân giải
  if (document.visibilityState === 'visible' && clock > 1.5 && raw < .5) { frames++; spent += raw; if (spent > 1.6) { if (frames / spent < 38) { if (ratio > 1) { ratio = Math.max(1, ratio - .35); resize(); } else if (moon.castShadow) moon.castShadow = false; } frames = spent = 0; } }
  requestAnimationFrame(frame);
}
// bàn phím điện thoại làm đổi chiều cao: chờ đóng thư rồi mới chỉnh lại khung hình
resize(); addEventListener('resize', () => $('letter').open || resize()); $('letter').addEventListener('close', () => setTimeout(resize, 350));
Object.assign(window, { noel: { gifts, get balls() { return balls; }, get men() { return men; }, get hung() { return hung; }, get spin() { return spin; }, get ratio() { return ratio; }, camera, spinner, openGift, meteor, motion, hangers, get picked() { return picked; }, get zoom() { return zoom; }, get lines() { return lines; }, get drawing() { return drawing; }, get chosen() { return chosen; }, set view(v) { spin = v[0]; tilt = v[1]; zoom = v[2]; idleAt = 1e9; aim(); } } });
requestAnimationFrame(ms => { last = ms / 1000; frame(ms); document.documentElement.classList.add('ready'); });
