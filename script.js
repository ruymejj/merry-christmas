'use strict';

/* ---------- Lời chúc: sửa, thêm hoặc bớt ở đây. Mỗi hộp quà là một câu. ---------- */
const WISHES = [
  'Merry Christmas Bestie',
  'Wishing you a very warm Christmas season',
  'You will always be the best',
  'Love you',
  "There's no greater gift than spending time with you.",
  'Thank you for being the friend who feels like home.',
  'May your new year be as bright as your laugh.',
  "Of all the people in the world, I'm so glad I found you.",
];

/* x, chân hộp, rộng, cao, màu hộp, màu ruy băng, hoa văn (toạ độ theo gốc cây) */
const GIFTS = [
  { x: -156, y: -4, w: 74, h: 86, c: '#b8233a', r: '#ffd35c', p: 'dots' },
  { x: -68, y: -6, w: 84, h: 66, c: '#f4e6cb', r: '#b8233a', p: '' },
  { x: 64, y: -6, w: 72, h: 92, c: '#2c62ad', r: '#f7f3ea', p: 'lines' },
  { x: 152, y: -4, w: 82, h: 70, c: '#e3a92f', r: '#8d1b2e', p: '' },
  { x: -114, y: 25, w: 80, h: 54, c: '#d97757', r: '#fff4df', p: 'checks' },
  { x: -22, y: 28, w: 72, h: 66, c: '#6b2a57', r: '#ffd35c', p: 'dots' },
  { x: 66, y: 28, w: 88, h: 48, c: '#e88fa0', r: '#fffaf0', p: '' },
  { x: 154, y: 25, w: 64, h: 56, c: '#f7f3ea', r: '#1f7a55', p: 'lines' },
].slice(0, WISHES.length);

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const seeded = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

/* ---------- Hình dùng chung ---------- */
const starPath = (n, R, r, cx = 0, cy = 0) => {
  let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R;
    d += (i ? 'L' : 'M') + (cx + Math.cos(a) * q).toFixed(2) + ' ' + (cy + Math.sin(a) * q).toFixed(2);
  }
  return d + 'Z';
};
const star4Path = R => `M0 ${-R}Q${R * .14} ${-R * .14} ${R} 0Q${R * .14} ${R * .14} 0 ${R}Q${-R * .14} ${R * .14} ${-R} 0Q${-R * .14} ${-R * .14} 0 ${-R}Z`;
const flakePath = R => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, at = (q, b) => (Math.cos(a + b) * q).toFixed(2) + ' ' + (Math.sin(a + b) * q).toFixed(2);
    d += `M0 0L${at(R, 0)}M${at(R * .55, 0)}L${at(R * .88, .38)}M${at(R * .55, 0)}L${at(R * .88, -.38)}`;
  }
  return d;
};
const sparkPath = R => {
  let d = '';
  const len = [1, .82, .95, .78, 1, .86, .94, .8, .98, .84, .92];
  len.forEach((l, i) => { const a = i / len.length * TAU - 1.4; d += `M0 0L${(Math.cos(a) * R * l).toFixed(2)} ${(Math.sin(a) * R * l).toFixed(2)}`; });
  return d;
};

/* ---------- Charm trong balo (khung -24..24) ---------- */
const loop = '<path d="M0-20v-3" stroke="#c99a35" stroke-width="3" fill="none" stroke-linecap="round"/>';
const CHARMS = {
  bauble: ['Quả châu', loop + '<circle cy="3" r="17" fill="#b8233a"/><path d="M-16.500-1Q0 7 16.500-1V8Q0 16-16.500 8Z" fill="#ffd35c"/><rect x="-5" y="-19" width="10" height="7" rx="2" fill="#e3a92f"/><path d="M-10-4q3-6 8-7" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>'],
  star5: ['Sao 5 cánh', `<path d="${starPath(5, 21, 10)}" fill="#ffd35c" stroke="#ffd35c" stroke-width="3" stroke-linejoin="round"/><path d="M0-21L0 0L20-6.500L12.500-3Z" fill="#fff2bf"/><circle cx="-5" cy="1" r="1.800" fill="#1c2338"/><circle cx="5" cy="1" r="1.800" fill="#1c2338"/><path d="M-3 5q3 3 6 0" stroke="#1c2338" stroke-width="1.800" fill="none" stroke-linecap="round"/>`],
  star4: ['Sao 4 cánh', `<path d="${star4Path(22)}" fill="#8fc7ff" stroke="#8fc7ff" stroke-width="3" stroke-linejoin="round"/><path d="${star4Path(11)}" fill="#fff"/>`],
  flake: ['Bông tuyết', `<path d="${flakePath(20)}" stroke="#3f8fd6" stroke-width="3.500" stroke-linecap="round" fill="none"/>`],
  cane: ['Kẹo gậy', '<path d="M6 20V-6a9 9 0 0 0-18 0v3" fill="none" stroke="#fbeeee" stroke-width="9" stroke-linecap="round"/><path d="M6 20V-6a9 9 0 0 0-18 0v3" fill="none" stroke="#c8283c" stroke-width="9" stroke-dasharray="6 6"/>', '<path style="stroke-width:15;fill:none" d="M6 20V-6a9 9 0 0 0-18 0v3"/>'],
  bell: ['Chuông', loop + '<path d="M-17 13Q-12 8-12-3A12 12 0 0 1 12-3Q12 8 17 13Z" fill="#f0b83a"/><path d="M2-15A12 12 0 0 1 12-3Q12 8 17 13H4Q8 0 2-15Z" fill="#c98c1d"/><circle cy="16" r="5" fill="#8d1b2e"/>'],
  ginger: ['Bánh gừng', '<g fill="#b8733a" stroke="#b8733a" stroke-linecap="round"><circle cy="-11" r="10"/><path d="M-14 3H14M-3 5L-8 18M3 5L8 18" stroke-width="10"/></g><path d="M-16 1v4M16 1v4M-11 16l5 3M11 16l-5 3" stroke="#fff4df" stroke-width="2" stroke-linecap="round"/><circle cx="-4" cy="-12" r="1.700" fill="#3a1e0e"/><circle cx="4" cy="-12" r="1.700" fill="#3a1e0e"/><path d="M-4-7q4 3 8 0" stroke="#3a1e0e" stroke-width="1.700" fill="none" stroke-linecap="round"/><circle cy="2" r="2" fill="#c8283c"/><circle cy="9" r="2" fill="#1f7a55"/>', '<circle cy="-11" r="10"/><path style="stroke-width:16" d="M-14 3H14M-3 5L-8 18M3 5L8 18"/>'],
  sock: ['Tất Noel', '<path d="M-9-14H8V4Q10 7 16 9A6 6 0 0 1 14 20H2Q-9 20-9 10Z" fill="#c8283c"/><path d="M8 4Q10 7 16 9A6 6 0 0 1 14 20H8Q4 12 8 4Z" fill="#8d1b2e"/><rect x="-12" y="-21" width="23" height="10" rx="4" fill="#fff4df"/><path d="M-7-7H6M-7-1H6" stroke="#ffd35c" stroke-width="2.500" stroke-dasharray="2 3"/>'],
  mitten: ['Găng tay', '<path d="M-10 9V-9A9 9 0 0 1 8-9V-4Q11-9 15-6T14 4L8 9Z" fill="#2c62ad"/><path d="M8-4V9H1Q5-4 2-17A9 9 0 0 1 8-9Z" fill="#1f4984"/><rect x="-13" y="8" width="24" height="11" rx="4" fill="#f7f3ea"/><path d="M-1-9v10M-6-4H4" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>'],
  bow: ['Nơ', '<path d="M0-3Q-9-17-19-13T-19 9T0 1Q9 13 19 9T19-13T0-3Z" fill="#c8283c"/><path d="M-3 1L-11 20L-4 17L0 21L4 17L11 20L3 1Z" fill="#8d1b2e"/><path d="M-6-3L-15-6M6-3L15-6" stroke="#8d1b2e" stroke-width="2.200" stroke-linecap="round"/><rect x="-5" y="-7" width="10" height="11" rx="4" fill="#e55a6b"/>'],
  holly: ['Ô rô', '<path d="M0 4Q-3-2-8-1Q-8-7-14-7Q-15-13-22-13Q-22-4-18-1Q-19 5-13 6Q-9 10 0 4Z" fill="#1f7a55"/><path d="M0 4Q3-2 8-1Q8-7 14-7Q15-13 22-13Q22-4 18-1Q19 5 13 6Q9 10 0 4Z" fill="#135540"/><circle cx="-5" cy="8" r="5.500" fill="#c8283c"/><circle cx="5" cy="8" r="5.500" fill="#b01f33"/><circle cy="1" r="5.500" fill="#e2485a"/>'],
  heart: ['Trái tim', '<path d="M0 18C-28 0-19-17-9-17Q-2-17 0-9Q2-17 9-17C19-17 28 0 0 18Z" fill="#e88fa0"/><path d="M9-17C19-17 28 0 0 18Q17-1 9-17Z" fill="#c96479"/><path d="M-13-6q0-5 5-6" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>'],
  hat: ['Mũ Noel', '<path d="M-15 8Q-12-18 4-18Q17-17 17 0L10-3Q13 2 14 8Z" fill="#c8283c"/><path d="M4-18Q17-17 17 0L10-3Q13 2 14 8H5Q8-8 4-18Z" fill="#8d1b2e"/><rect x="-19" y="6" width="37" height="11" rx="5.500" fill="#fff4df"/><circle cx="17" cy="1" r="5" fill="#fff4df"/>'],
  deer: ['Tuần lộc', '<path d="M-7-8Q-9-15-15-20M-10-14L-17-13M7-8Q9-15 15-20M10-14L17-13" stroke="#6b4426" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="-14" cy="-3" rx="6" ry="3.500" fill="#94602f"/><ellipse cx="14" cy="-3" rx="6" ry="3.500" fill="#94602f"/><path d="M-11-2Q-11-11 0-11T11-2Q11 5 8 10Q5 17 0 17T-8 10Q-11 5-11-2Z" fill="#b57a43"/><circle cx="-4.500" cy="0" r="2" fill="#2b170a"/><circle cx="4.500" cy="0" r="2" fill="#2b170a"/><circle cy="9" r="5" fill="#d9283f"/><circle cx="-1.500" cy="7.500" r="1.400" fill="#fff"/>'],
  spark: ['Tia sáng Claude', `<path d="${sparkPath(19)}" stroke="#d97757" stroke-width="5" stroke-linecap="round" fill="none"/>`, `<path style="stroke-width:11" d="${sparkPath(19)}"/>`],
};
const charmArt = k => `<g class="o">${CHARMS[k][2] || CHARMS[k][1]}</g>${CHARMS[k][1]}`;

/* ---------- Hộp quà ---------- */
const giftArt = ({ w, h, c, r, p }) => {
  const L = -w / 2, body = h - 14, rib = 12;
  return `<rect class="edge" x="${L}" y="${-body}" width="${w}" height="${body}" rx="3" fill="${c}"/>
    ${p ? `<rect x="${L}" y="${-body}" width="${w}" height="${body}" rx="3" fill="url(#${p})"/>` : ''}
    <rect x="${-rib / 2}" y="${-body}" width="${rib}" height="${body}" fill="${r}"/>
    <path d="M${w / 2 - w * .2} ${-body}H${w / 2}V0H${w / 2 - w * .28}Z" fill="#0a1030" opacity=".2"/>
    <path class="glow" d="M${L + 3} ${-body}L${L + 2} ${-body - 13}L${w / 2 + 3} ${-body - 24}L${w / 2 - 3} ${-body}Z" fill="#ffe9a3"/>
    <g class="lid"><g transform="translate(0 ${-body})">
      <rect x="${L - 5}" y="-15" width="${w + 10}" height="16" rx="3" fill="${c}"/>
      <rect x="${L - 5}" y="-15" width="${w + 10}" height="16" rx="3" fill="#fff" opacity=".16"/>
      <rect x="${-rib / 2}" y="-15" width="${rib}" height="16" fill="${r}"/>
      <path d="M0-15Q-8-33-20-29T-17-16ZM0-15Q8-33 20-29T17-16Z" fill="${r}"/>
      <path d="M0-15Q-6-24-14-24T-13-18ZM0-15Q6-24 14-24T13-18Z" fill="#0a1030" opacity=".25"/>
      <rect x="-5" y="-21" width="10" height="8" rx="3" fill="${r}"/>
    </g></g>`;
};
const opened = new Set();
$('gifts').innerHTML = GIFTS.map((g, i) =>
  `<g class="gift" data-i="${i}" transform="translate(${g.x} ${g.y})" role="button" tabindex="0" aria-label="Hộp quà ${i + 1}, bấm để mở"><g class="hop">${giftArt(g)}</g></g>`).join('');
const giftEls = [...document.querySelectorAll('.gift')];

function openGift(i) {
  opened.add(i);
  giftEls[i].classList.add('open');
  const g = GIFTS[i];
  burst(cx + g.x * s, G + (g.y - g.h) * s, 34);
  $('wish').textContent = WISHES[i];
  $('cardGift').innerHTML = `<svg viewBox="-70 -110 140 120"><g class="gift open"><g>${giftArt({ ...g, w: 84, h: 78 })}</g></g></svg>`;
  $('count').textContent = opened.size === GIFTS.length ? 'Bạn đã mở hết quà rồi!' : `Đã mở ${opened.size} trên ${GIFTS.length} hộp quà`;
  $('next').hidden = opened.size === GIFTS.length;
  if (!$('card').open) setTimeout(() => $('card').open || $('card').showModal(), calm ? 0 : 420);
}
giftEls.forEach((el, i) => {
  el.addEventListener('click', () => { if (!eatClick) openGift(i); });
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openGift(i); } });
});
$('close').onclick = () => $('card').close();
$('next').onclick = () => {
  const i = GIFTS.findIndex((_, k) => !opened.has(k));
  if (i < 0) return;
  $('card').close();
  openGift(i);
};
$('card').addEventListener('click', e => {
  const b = $('card').getBoundingClientRect();
  if (e.target === $('card') && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) $('card').close();
});

/* ---------- Khung cảnh ---------- */
const back = $('back'), front = $('front'), B = back.getContext('2d'), F = front.getContext('2d');
let W = 0, H = 0, dpr = 1, s = 1, cx = 0, G = 0, scene = null;

const TIERS = [[-310, -48, 186], [-430, -205, 138], [-525, -345, 88]]; // đỉnh, đáy, nửa bề rộng
const tierPath = ([top, bot, hw]) => {
  const p = new Path2D(), my = top + (bot - top) * .62, n = 5, step = hw * 2 / n;
  p.moveTo(0, top);
  p.quadraticCurveTo(-hw * .3, my, -hw, bot);
  for (let i = 0; i < n; i++) p.quadraticCurveTo(-hw + step * (i + .5), bot + 24, -hw + step * (i + 1), bot + (i < n - 1 ? 5 : 0));
  p.quadraticCurveTo(hw * .3, my, 0, top);
  return p;
};
const half = y => {
  let best = 0;
  for (const [top, bot, hw] of TIERS) {
    if (y < top || y > bot + 6) continue;
    const q = Math.min(1, (y - top) / (bot - top));
    for (let u = 0; u <= 1; u += .04) if (1.24 * u * (1 - u) + u * u >= q) { best = Math.max(best, hw * (.6 * u * (1 - u) + u * u)); break; }
    if (q === 1) best = Math.max(best, hw);
  }
  return best;
};
const ORNAMENTS = [
  ['5', 14, -432, 10], ['5', -36, -292, 13], ['5', 92, -118, 15], ['5', -122, -98, 14],
  ['4', 34, -366, 13], ['4', -82, -226, 14], ['4', 18, -166, 17], ['4', 142, -72, 12], ['4', -64, -150, 12],
  ['*', -26, -384, 11], ['*', 54, -262, 14], ['*', -14, -228, 12], ['*', -150, -66, 12], ['*', 52, -78, 14], ['*', -30, -92, 14],
];
const rnd = seeded(24);
const LIGHTS = [];
const WIRES = [-452, -398, -338, -276, -216, -152, -94].map((y, i) => {
  const hw = half(y) * .94, tilt = (i % 2 ? 1 : -1) * 9, pts = [];
  for (let x = -hw; x <= hw; x += 4) pts.push([x, y + 20 * (1 - (x / hw) ** 2) + tilt * x / hw]);
  return pts;
});
{
  const free = (x, y, gap) => ORNAMENTS.every(o => Math.hypot(o[1] - x, o[2] - y) > o[3] + 7) && LIGHTS.every(l => Math.hypot(l.x - x, l.y - y) > gap);
  const add = (x, y, r) => LIGHTS.push({ x, y, r, f: .8 + rnd() * 2.2, p: rnd() * TAU });
  for (const w of WIRES) for (let i = 1; i < w.length; i += 4) if (free(...w[i], 9)) add(...w[i], 2.6);
  for (let i = 0; i < 900 && LIGHTS.length < 150; i++) {
    const y = -495 + rnd() * 450, x = (rnd() * 2 - 1) * half(y) * .88;
    if (free(x, y, 15)) add(x, y, 1.7);
  }
}
const STARS = Array.from({ length: 190 }, (_, i) => ({ x: rnd(), y: rnd() ** 1.25 * .84, r: .5 + rnd() * 1.1, f: .5 + rnd() * 2, p: rnd() * TAU, big: i < 16 }));

const sprite = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); g.translate(size / 2, size / 2); paint(g, size / 2); return c; };
const glowSprite = (inner, outer) => sprite(96, (g, R) => {
  const q = g.createRadialGradient(0, 0, 0, 0, 0, R);
  q.addColorStop(0, inner); q.addColorStop(.18, outer); q.addColorStop(1, outer.replace(/[\d.]+\)$/, '0)'));
  g.fillStyle = q; g.fillRect(-R, -R, R * 2, R * 2);
});
const GLOW = glowSprite('rgba(255,240,170,1)', 'rgba(255,200,50,.62)');
const FLAKE = sprite(48, g => { g.strokeStyle = '#f4f8ff'; g.lineWidth = 2.6; g.lineCap = 'round'; g.stroke(new Path2D(flakePath(20))); });
const P4 = new Path2D(star4Path(1)), P5 = new Path2D(starPath(5, 1, .48));

function paintScene() {
  const c = document.createElement('canvas');
  c.width = back.width; c.height = back.height;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  let q = g.createLinearGradient(0, 0, 0, G);
  q.addColorStop(0, '#020308'); q.addColorStop(.62, '#060914'); q.addColorStop(1, '#0e1629');
  g.fillStyle = q; g.fillRect(0, 0, W, H);
  // rừng thông xa
  const r = seeded(7);
  [['#0b1222', 46, 1.05], ['#080d19', 14, .75]].forEach(([col, lift, k]) => {
    g.fillStyle = col;
    g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, G - lift - Math.sin(x / 210 + lift) * 16 - Math.sin(x / 83) * 5);
    g.lineTo(W, H); g.fill();
    for (let x = -10; x < W + 20; x += 16 + r() * 34) {
      const h = (38 + r() * 62) * k, y = G - lift + 6 - Math.sin(x / 210 + lift) * 16;
      g.beginPath();
      for (let j = 0; j < 3; j++) { const t = y - h + j * h * .24, b = t + h * .5, w = h * (.13 + j * .06); g.moveTo(x, t); g.lineTo(x - w, b); g.lineTo(x + w, b); }
      g.fill();
    }
  });
  // quầng sáng ấm của cây
  q = g.createRadialGradient(cx, G - 210 * s, 20, cx, G - 210 * s, 400 * s);
  q.addColorStop(0, 'rgba(255,190,80,.24)'); q.addColorStop(1, 'rgba(255,190,80,0)');
  g.fillStyle = q; g.fillRect(0, 0, W, G + 200);
  // nền tuyết cứng
  q = g.createLinearGradient(0, G - 26, 0, H);
  q.addColorStop(0, '#a9bbe0'); q.addColorStop(1, '#6d82b3');
  g.fillStyle = q;
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W + 12; x += 12) g.lineTo(x, G - 10 - 14 * s * Math.exp(-(((x - cx) / (230 * s)) ** 2)) - Math.sin(x / 170 + 1) * 6);
  g.lineTo(W, H); g.fill();
  q = g.createRadialGradient(cx, G, 10, cx, G, 330 * s);
  q.addColorStop(0, 'rgba(255,205,120,.5)'); q.addColorStop(1, 'rgba(255,205,120,0)');
  g.save(); g.clip(); g.fillStyle = q; g.fillRect(0, G - 60, W, H); g.restore();
  // cây thông
  g.save(); g.translate(cx, G); g.scale(s, s);
  g.fillStyle = '#7a4a2c'; g.fillRect(-20, -56, 40, 58);
  g.fillStyle = '#4c2b18'; g.fillRect(2, -56, 18, 58);
  for (const t of TIERS) {
    const p = tierPath(t), [top, bot, hw] = t;
    g.save();
    q = g.createLinearGradient(-hw, 0, hw * .8, 0);
    q.addColorStop(0, '#2f8f5e'); q.addColorStop(1, '#1a6a4a');
    g.fillStyle = q; g.fill(p); g.clip(p);
    g.fillStyle = 'rgba(5,38,36,.42)';
    g.beginPath(); g.moveTo(0, top); g.quadraticCurveTo(hw * .06, bot - 60, hw * .3, bot + 30); g.lineTo(hw + 10, bot + 30); g.lineTo(hw + 10, top); g.fill();
    g.strokeStyle = 'rgba(190,240,200,.4)'; g.lineWidth = 3; g.stroke(p);
    g.restore();
    // bóng của tầng trên đổ xuống tầng dưới
    const up = TIERS[TIERS.indexOf(t) + 1];
    if (up) { g.save(); g.clip(p); g.translate(5, 15); g.fillStyle = 'rgba(4,30,30,.45)'; g.fill(tierPath(up)); g.restore(); }
  }
  g.strokeStyle = 'rgba(6,34,28,.75)'; g.lineWidth = 1.5;
  for (const w of WIRES) { g.beginPath(); w.forEach(p => g.lineTo(...p)); g.stroke(); }
  for (const [k, x, y, R] of ORNAMENTS) {
    g.save(); g.translate(x, y);
    if (k === '*') { g.strokeStyle = '#dcefff'; g.lineWidth = 2.4; g.lineCap = 'round'; g.stroke(new Path2D(flakePath(R))); }
    else {
      g.lineJoin = 'round'; g.lineWidth = 2;
      g.fillStyle = g.strokeStyle = k === '5' ? '#ffcf4d' : '#fff6da';
      const p = new Path2D(k === '5' ? starPath(5, R, R * .48) : star4Path(R)); g.fill(p); g.stroke(p);
    }
    g.restore();
  }
  // sao trên ngọn
  g.translate(0, -528); g.lineJoin = 'round'; g.lineWidth = 5;
  g.fillStyle = g.strokeStyle = '#ffd35c'; const top5 = new Path2D(starPath(5, 28, 13.5)); g.stroke(top5); g.fill(top5);
  g.fillStyle = '#e8a52a';
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * TAU / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); g.lineTo(Math.cos(a + Math.PI / 5) * 13.5, Math.sin(a + Math.PI / 5) * 13.5); g.fill(); }
  g.restore();
  scene = c;
}

function drawBack(t) {
  B.setTransform(1, 0, 0, 1, 0, 0);
  B.drawImage(scene, 0, 0);
  B.setTransform(dpr, 0, 0, dpr, 0, 0);
  B.fillStyle = '#fff';
  for (const k of STARS) {
    const y = k.y * (G - 40), x = k.x * W;
    if (y > G - 540 * s && Math.abs(x - cx) < half((y - G) / s) * s + 4) continue; // không vẽ đè lên cây
    if (Math.hypot(x - cx, y - (G - 528 * s)) < 36 * s) continue;
    const a = .25 + .75 * Math.sin(t * k.f + k.p) ** 2;
    B.globalAlpha = a;
    if (k.big) { const R = 4 + a * 5; B.save(); B.translate(x, y); B.scale(R, R); B.fill(P4); B.restore(); }
    else { B.beginPath(); B.arc(x, y, k.r, 0, TAU); B.fill(); }
  }
  B.save(); B.translate(cx, G); B.scale(s, s);
  B.globalCompositeOperation = 'lighter';
  B.globalAlpha = .55 + .25 * Math.sin(t * 1.7);
  B.drawImage(GLOW, -75, -603, 150, 150);
  B.globalCompositeOperation = 'source-over';
  for (const l of LIGHTS) {
    const a = .2 + .8 * Math.sin(t * l.f + l.p) ** 2, R = l.r * (2.6 + a * 2.6);
    B.globalAlpha = a;
    B.drawImage(GLOW, l.x - R, l.y - R, R * 2, R * 2);
  }
  B.fillStyle = '#ffdf6b';
  for (const l of LIGHTS) {
    B.globalAlpha = .6 + .4 * Math.sin(t * l.f + l.p) ** 2;
    B.beginPath(); B.arc(l.x, l.y, l.r, 0, TAU); B.fill();
  }
  B.restore(); B.globalAlpha = 1;
}

/* ---------- Tuyết rơi và đọng lại ---------- */
const COL = 4;
let depth = new Float32Array(1), full = new Float32Array(1);
const flakes = [], bits = [];
let balls = [], men = [];
const surf = x => {
  const f = clamp(x / COL, 0, depth.length - 1.001), i = f | 0;
  return H - (depth[i] + (depth[i + 1] - depth[i]) * (f - i));
};
const surfAvg = (x, r) => (surf(x - r * .5) + surf(x) * 2 + surf(x + r * .5)) / 4;
const newFlake = any => ({ x: Math.random() * W, y: any ? Math.random() * G : -10, r: 1 + Math.random() * 2, v: 26 + Math.random() * 46, p: Math.random() * TAU, big: Math.random() < .13, a: 0 });
const pileUp = (x, amount) => {
  const i = Math.round(x / COL);
  for (let k = -2; k <= 2; k++) if (depth[i + k] < full[i + k]) depth[i + k] = Math.min(full[i + k], depth[i + k] + amount * (3 - Math.abs(k)) / 9);
};
function settle() {
  const n = depth.length;
  for (let i = 1; i < n; i++) {
    const d = depth[i] - depth[i - 1], lim = COL * .85;
    if (Math.abs(d) > lim) { const m = (Math.abs(d) - lim) * .25 * Math.sign(d); depth[i] -= m; depth[i - 1] += m; }
    else { depth[i] -= d * .012; depth[i - 1] += d * .012; }
  }
}
function burst(x, y, n, cols = ['#ffd35c', '#fff3c4', '#e88fa0', '#8fc7ff']) {
  if (calm) return;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - .5) * 2.6, v = 90 + Math.random() * 230;
    bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 6, life: 1, c: cols[i % cols.length], k: i % 3 });
  }
}

/* ---------- Vo tuyết và người tuyết ---------- */
const maxR = () => clamp(Math.min(W, H) * .1, 40, 76);
let held = null, eatClick = false;
const manBox = m => { const by = m.y - m.R * .9, hy = by - m.R * .74 - m.h * .7; return { by, hy }; };

function drawBall(x, y, r, rot) {
  const q = F.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r);
  q.addColorStop(0, '#ffffff'); q.addColorStop(.55, '#e8eefc'); q.addColorStop(1, '#a3b5db');
  F.fillStyle = q; F.beginPath(); F.arc(x, y, r, 0, TAU); F.fill();
  F.strokeStyle = 'rgba(120,142,190,.45)'; F.lineWidth = Math.max(1, r * .045); F.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const a = rot + i * 1.3, k = r * (.3 + (i % 3) * .2); F.beginPath(); F.arc(x, y, k, a, a + .5); F.stroke(); }
}
const roundRect = (x, y, w, h, r) => { F.beginPath(); F.moveTo(x + r, y); F.arcTo(x + w, y, x + w, y + h, r); F.arcTo(x + w, y + h, x, y + h, r); F.arcTo(x, y + h, x, y, r); F.arcTo(x, y, x + w, y, r); F.fill(); };
const SPARK = new Path2D(sparkPath(1));

function drawMan(m, t) {
  const age = t - m.born, pop = calm ? 1 : clamp(age / .5, 0, 1), k = pop < 1 ? 1 - Math.cos(pop * 4.4) * (1 - pop) : 1;
  const { by, hy } = manBox(m), { x, R, h } = m, wave = t < m.wave ? Math.sin(t * 13) * .35 : 0;
  F.fillStyle = 'rgba(60,80,140,.28)'; F.beginPath(); F.ellipse(x + R * .2, m.y - R * .02, R * 1.1, R * .2, 0, 0, TAU); F.fill();
  // tay
  F.strokeStyle = '#6b4426'; F.lineCap = 'round'; F.lineWidth = R * .09;
  [[-1, .35], [1, -.55 - wave]].forEach(([d, a]) => {
    F.save(); F.translate(x + d * R * .82, by - R * .2); F.scale(d * k, k); F.rotate(a);
    F.beginPath(); F.moveTo(0, 0); F.lineTo(R * .72, 0); F.moveTo(R * .5, 0); F.lineTo(R * .7, -R * .2); F.moveTo(R * .5, 0); F.lineTo(R * .72, R * .17); F.stroke(); F.restore();
  });
  drawBall(x, by, R, 1);
  // tia sáng Claude trước ngực
  F.save(); F.translate(x, by + R * .16); F.scale(R * .3 * k, R * .3 * k); F.strokeStyle = '#d97757'; F.lineWidth = .24; F.stroke(SPARK); F.restore();
  drawBall(x, hy, h, 2.2);
  // khăn
  F.save(); F.translate(x, hy + h * .8); F.scale(k, k);
  F.fillStyle = '#135540'; F.save(); F.translate(h * .42, h * .08); F.rotate(-.16 + Math.sin(t * 1.6) * .05); roundRect(-h * .17, 0, h * .36, h * .95, h * .07);
  F.fillStyle = '#fff4df'; F.fillRect(-h * .17, h * .62, h * .36, h * .1); F.fillRect(-h * .17, h * .78, h * .36, h * .06); F.restore();
  F.fillStyle = '#1f7a55'; F.beginPath(); F.moveTo(-h * .86, -h * .2); F.quadraticCurveTo(0, h * .2, h * .86, -h * .2); F.quadraticCurveTo(h * 1.02, h * .06, h * .8, h * .2); F.quadraticCurveTo(0, h * .56, -h * .8, h * .2); F.quadraticCurveTo(-h * 1.02, h * .06, -h * .86, -h * .2); F.fill();
  F.strokeStyle = '#fff4df'; F.lineWidth = h * .07; [-.52, -.1, .3].forEach(u => { F.beginPath(); F.moveTo(u * h, h * .02 + (1 - u * u) * h * .02); F.lineTo(u * h * .96, h * .28 + (1 - u * u) * h * .06); F.stroke(); });
  F.restore();
  // mặt: hai mắt đứng kiểu Claude
  const blink = !calm && (t + m.born) % 3.7 < .13 ? .12 : 1;
  F.save(); F.translate(x, hy + h * .1); F.scale(k, k);
  F.fillStyle = 'rgba(232,120,130,.5)'; [-1, 1].forEach(d => { F.beginPath(); F.ellipse(d * h * .56, h * .22, h * .15, h * .1, 0, 0, TAU); F.fill(); });
  F.fillStyle = '#1b1512'; [-1, 1].forEach(d => { const eh = h * .36 * blink; F.fillRect(d * h * .32 - h * .08, -eh / 2, h * .16, eh); });
  F.strokeStyle = '#1b1512'; F.lineWidth = h * .06; F.beginPath(); F.arc(0, h * .17, h * .13, .35, Math.PI - .35); F.stroke();
  F.restore();
  // mũ Noel màu đất nung
  F.save(); F.translate(x, hy - h * .5); F.rotate(-.1); F.scale(k, k);
  F.fillStyle = '#d97757'; F.beginPath(); F.moveTo(-h * .72, 0); F.quadraticCurveTo(-h * .5, -h * 1.05, h * .3, -h * 1.02); F.quadraticCurveTo(h * 1.02, -h * .9, h * 1.05, -h * .2); F.quadraticCurveTo(h * .78, -h * .55, h * .52, -h * .52); F.quadraticCurveTo(h * .68, -h * .3, h * .72, 0); F.fill();
  F.fillStyle = 'rgba(110,40,20,.35)'; F.beginPath(); F.moveTo(h * .3, -h * 1.02); F.quadraticCurveTo(h * 1.02, -h * .9, h * 1.05, -h * .2); F.quadraticCurveTo(h * .78, -h * .55, h * .52, -h * .52); F.quadraticCurveTo(h * .68, -h * .3, h * .72, 0); F.lineTo(h * .2, 0); F.quadraticCurveTo(h * .4, -h * .6, h * .3, -h * 1.02); F.fill();
  F.fillStyle = '#fffaf0'; roundRect(-h * .86, -h * .16, h * 1.72, h * .32, h * .16);
  F.beginPath(); F.arc(h * 1.05, -h * .14, h * .19, 0, TAU); F.fill();
  F.restore();
}

function carve(x, r, amount) {
  const a = Math.floor((x - r * .8) / COL), b = Math.ceil((x + r * .8) / COL);
  for (let i = Math.max(0, a); i <= Math.min(depth.length - 1, b); i++) {
    const u = (i * COL - x) / (r * .8);
    depth[i] = Math.max(full[i] * .45, depth[i] - amount * Math.max(0, 1 - u * u));
  }
}
function moveHeld(px, py) {
  const o = held.o;
  px = clamp(px, 12, W - 12);
  if (held.man) {
    held.moved += Math.hypot(px - held.dx - o.x, 0) + Math.abs(py - held.py);
    held.py = py;
    o.x = px - held.dx; o.y = Math.min(surfAvg(o.x, o.R) + 6, py - held.dy);
    return;
  }
  const dx = px - o.x, ground = surfAvg(px, o.r) - o.r * .78;
  if (py > ground - o.r * .9) {
    const steps = Math.ceil(Math.abs(dx) / 6), from = o.x;
    for (let i = 1; i <= steps; i++) {
      const x = from + dx * i / steps, st = Math.abs(dx) / steps, c = clamp(x / COL | 0, 0, depth.length - 1);
      const snow = clamp((depth[c] / full[c] - .45) / .4, .2, 1);
      o.r += st * .13 * snow * Math.max(0, 1 - o.r / maxR());
      carve(x, o.r, st * .16);
    }
    o.rot += dx / o.r; o.x = px;
    o.y = surfAvg(px, o.r) - o.r * .78;
  } else { o.x = px; o.y = py; o.rot += dx / o.r * .3; }
}
function dropHeld() {
  const { o, man, moved } = held;
  held = null;
  if (man) { o.vy = 0; if (moved < 8) greet(o); return; }
  if (o.r < 14) {
    balls = balls.filter(b => b !== o);
    pileUp(o.x, o.r);
    burst(o.x, o.y, 8, ['#fff', '#dbe5fb']);
    toast('Giữ và lăn tuyết qua lại để quả cầu to lên nhé.');
    return;
  }
  o.vy = 0;
  const under = balls.find(b => b !== o && !b.on && Math.abs(b.x - o.x) < Math.max(b.r, o.r) * .85 && o.y < b.y + b.r);
  if (under) { o.on = under; o.t = 0; o.from = [o.x, o.y]; }
  else toast(balls.length > 1 ? 'Nhấc một quả cầu đặt lên quả còn lại.' : 'Vo thêm một quả nữa rồi đặt lên trên.');
}
function build(top, base, t) {
  const R = clamp(Math.max(top.r, base.r), 24, 80), h = clamp(Math.min(top.r, base.r), R * .68, R * .82);
  balls = balls.filter(b => b !== top && b !== base);
  const m = { x: base.x, y: surfAvg(base.x, R) + 6, R, h, vy: 0, born: t, wave: t + 2.4, line: 0 };
  men.push(m);
  if (men.length > 6) men.shift();
  burst(m.x, m.y - R * 2.4, 26);
  greet(m, 'Chào bạn! Mình là Claude người tuyết.');
  toast('Bạn vừa tạo ra Claude người tuyết!');
}
const LINES = ['Giáng sinh vui vẻ nha!', 'Nhớ mặc ấm đó!', 'Ôm nhẹ thôi, kẻo mình tan mất.', 'Bạn mở hết quà chưa?'];
let talk = null, clock = 0;
function greet(m, text) {
  if (!text) { text = LINES[m.line++ % LINES.length]; m.vy = calm ? 0 : -230; }
  m.wave = clock + 1.8;
  talk = { m, until: clock + 3 };
  $('say').textContent = text;
  $('say').classList.add('on');
}
let toastTimer = 0;
function toast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3800);
}

$('stage').addEventListener('pointerdown', e => {
  eatClick = false;
  if (held || drag || e.button) return;
  const x = e.clientX, y = e.clientY;
  const b = [...balls].reverse().find(b => !b.on && Math.hypot(b.x - x, b.y - y) < b.r + 10);
  const m = !b && [...men].reverse().find(m => { const q = manBox(m); return Math.hypot(m.x - x, q.by - y) < m.R || Math.hypot(m.x - x, q.hy - y) < m.h * 1.2; });
  if (b) held = { o: b, id: e.pointerId };
  else if (m) held = { o: m, man: true, id: e.pointerId, dx: x - m.x, dy: y - m.y, py: y, moved: 0 };
  else if (!e.target.closest('.gift,.charm') && y > surf(x) - 14) {
    if (balls.length > 7) balls.shift();
    const o = { x, y: surf(x) - 7, r: 9, rot: 0, vy: 0 };
    balls.push(o);
    held = { o, id: e.pointerId };
  }
  if (held) { eatClick = true; $('stage').setPointerCapture(e.pointerId); }
});
$('stage').addEventListener('pointermove', e => {
  if (held && e.pointerId === held.id) moveHeld(e.clientX, e.clientY);
  else if (!drag && e.pointerType === 'mouse') $('stage').style.cursor = !e.target.closest('.gift,.charm') && e.clientY > surf(e.clientX) - 14 ? 'grab' : '';
});
for (const ev of ['pointerup', 'pointercancel']) $('stage').addEventListener(ev, e => { if (held && e.pointerId === held.id) dropHeld(); });

function drawFront(t, dt) {
  F.setTransform(dpr, 0, 0, dpr, 0, 0);
  F.clearRect(0, 0, W, H);
  // bông tuyết đang rơi
  if (!calm) {
    F.fillStyle = '#fff';
    for (const f of flakes) {
      f.y += f.v * dt * (f.big ? .8 : 1); f.x += Math.sin(t * .8 + f.p) * 14 * dt; f.a += dt * .6;
      const ground = surf(clamp(f.x, 0, W));
      if (f.y > ground) { pileUp(f.x, f.big ? 9 : 5); Object.assign(f, newFlake(false)); }
      F.globalAlpha = .55 + f.r * .13;
      if (f.big) { const R = 5 + f.r * 1.6; F.save(); F.translate(f.x, f.y); F.rotate(f.a + f.p); F.drawImage(FLAKE, -R, -R, R * 2, R * 2); F.restore(); }
      else { F.beginPath(); F.arc(f.x, f.y, f.r, 0, TAU); F.fill(); }
    }
    F.globalAlpha = 1;
  }
  settle();
  // lớp tuyết đọng
  const q = F.createLinearGradient(0, G, 0, H);
  q.addColorStop(0, '#f6f9ff'); q.addColorStop(.45, '#dde6fa'); q.addColorStop(1, '#aebfe4');
  F.fillStyle = q;
  F.beginPath(); F.moveTo(0, H);
  for (let i = 0; i < depth.length; i++) F.lineTo(i * COL, H - depth[i]);
  F.lineTo(W, H); F.fill();
  F.strokeStyle = 'rgba(255,255,255,.9)'; F.lineWidth = 2; F.beginPath();
  for (let i = 0; i < depth.length; i++) F.lineTo(i * COL, H - depth[i] + 1);
  F.stroke();

  for (const b of [...balls]) {
    if (b.on) {
      b.t = Math.min(1, b.t + dt * 2.8);
      const o = b.on, ty = o.y - o.r * .8 - b.r * .62, u = b.t;
      b.x = b.from[0] + (o.x - b.from[0]) * u;
      b.y = b.from[1] + (ty - b.from[1]) * u - Math.sin(u * Math.PI) * o.r * .8;
      if (u === 1) { build(b, o, t); continue; }
    } else if (!held || held.o !== b) {
      const ground = surfAvg(b.x, b.r) - b.r * .78;
      b.vy += 1500 * dt; b.y += b.vy * dt;
      if (b.y > ground) { b.y = ground; b.vy = b.vy > 260 ? -b.vy * .2 : 0; }
    }
  }
  for (const b of balls) {
    F.fillStyle = 'rgba(60,80,140,.25)'; F.beginPath(); F.ellipse(b.x + b.r * .15, Math.max(b.y + b.r * .8, surf(b.x)), b.r * .95, b.r * .18, 0, 0, TAU); F.fill();
    drawBall(b.x, b.y, b.r, b.rot);
  }
  for (const m of men) {
    if (!held || held.o !== m) {
      const ground = surfAvg(m.x, m.R) + 6;
      m.vy += 1500 * dt; m.y += m.vy * dt;
      if (m.y > ground) { m.y = ground; m.vy = 0; }
    }
    drawMan(m, t);
  }
  if (talk) {
    if (t > talk.until || !men.includes(talk.m)) { talk = null; $('say').classList.remove('on'); }
    else {
      const el = $('say'), w = el.offsetWidth, m = talk.m, y = manBox(m).hy - m.h * 1.7 - el.offsetHeight - 6;
      el.style.transform = `translate(${clamp(m.x - w / 2, 10, W - w - 10)}px,${Math.max(8, y)}px)`;
    }
  }
  for (let i = bits.length; i--;) {
    const p = bits[i];
    p.life -= dt * .95; p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.life <= 0) { bits.splice(i, 1); continue; }
    F.globalAlpha = Math.min(1, p.life * 1.6); F.fillStyle = p.c;
    F.save(); F.translate(p.x, p.y); F.rotate(p.life * 5); F.scale(p.r, p.r);
    if (p.k === 2) { F.beginPath(); F.arc(0, 0, .5, 0, TAU); F.fill(); } else F.fill(p.k ? P4 : P5);
    F.restore();
  }
  F.globalAlpha = 1;
}

/* ---------- Balo và charm ---------- */
$('bag').innerHTML = `<svg viewBox="-46 -50 92 98" aria-hidden="true">
  <g class="o"><path d="M-12-32a12 12 0 0 1 24 0z"/><path d="M-28 34V-10A28 26 0 0 1 28-10V34Q28 40 22 40H-22Q-28 40-28 34Z"/><rect x="-35" y="6" width="12" height="28" rx="6"/><rect x="23" y="6" width="12" height="28" rx="6"/><circle cx="25" cy="0" r="11"/></g>
  <path d="M-10-30V-34a10 10 0 0 1 20 0v4" fill="none" stroke="#8d1b2e" stroke-width="5"/>
  <rect x="-35" y="6" width="14" height="28" rx="6" fill="#8d1b2e"/><rect x="21" y="6" width="14" height="28" rx="6" fill="#8d1b2e"/>
  <path d="M-28 34V-10A28 26 0 0 1 28-10V34Q28 40 22 40H-22Q-28 40-28 34Z" fill="#c8283c"/>
  <path d="M10-34A28 26 0 0 1 28-10V34Q28 40 22 40H12Q20 0 10-34Z" fill="#8d1b2e" opacity=".55"/>
  <path d="M-28-8Q0 8 28-8V-2Q0 16-28-2Z" fill="#fff4df"/>
  <rect x="-18" y="12" width="36" height="22" rx="6" fill="#e2485a"/><path d="M-14 18H14" stroke="#8d1b2e" stroke-width="2.500" stroke-linecap="round"/>
  <rect x="-5" y="-1" width="10" height="13" rx="3" fill="#e3a92f"/>
  <path d="M22-10q5 2 4 8" stroke="#e3a92f" stroke-width="2.500" fill="none"/><path d="${starPath(5, 10, 4.8, 25, 4)}" fill="#ffd35c" stroke="#ffd35c" stroke-width="2" stroke-linejoin="round"/></svg>`;
$('grid').innerHTML = Object.keys(CHARMS).map(k => `<button type="button" data-k="${k}" aria-label="Treo ${CHARMS[k][0]}" title="${CHARMS[k][0]}"><svg viewBox="-28 -28 56 56">${charmArt(k)}</svg></button>`).join('');

let hung = [], drag = null, trayDragged = false;
const KEY = 'merry-christmas-charms';
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(hung)); } catch { /* chế độ riêng tư */ } };
try {
  const old = JSON.parse(localStorage.getItem(KEY));
  if (Array.isArray(old)) hung = old.filter(c => c && Object.hasOwn(CHARMS, c.k) && Number.isFinite(c.x) && Number.isFinite(c.y)).slice(0, 40);
} catch { /* chưa có gì để đọc */ }
const onTree = (x, y) => y > -520 && y < -36 && Math.abs(x) < half(clamp(y, -515, -48)) + 16;
const toTree = (px, py) => [(px - cx) / s, (py - G) / s];
function renderCharms() {
  $('charms').innerHTML = hung.map((c, i) => `<g class="charm" data-i="${i}" transform="translate(${c.x} ${c.y})" role="button" tabindex="0" aria-label="${CHARMS[c.k][0]} trên cây, phím mũi tên để dời, Delete để gỡ"><circle class="hit" r="25" fill="transparent"/><g transform="scale(.8)">${charmArt(c.k)}</g></g>`).join('');
  $('clear').disabled = !hung.length;
  $('clear').style.visibility = hung.length ? '' : 'hidden';
}
function hang(k, x, y) {
  if (hung.length >= 40) { toast('Cây đầy charm rồi, gỡ bớt một cái nhé.'); return; }
  hung.push({ k, x: Math.round(x), y: Math.round(y) });
  save(); renderCharms();
  burst(cx + x * s, G + y * s, 8);
}
function hangAuto(k) {
  let best = [0, -200], far = -1;
  for (let i = 0; i < 90; i++) {
    const y = -455 + Math.random() * 325, x = (Math.random() * 2 - 1) * half(y) * .82;
    const d = Math.min(...ORNAMENTS.map(o => Math.hypot(o[1] - x, o[2] - y) * 1.1), ...hung.map(c => Math.hypot(c.x - x, c.y - y)));
    if (d > far) { far = d; best = [x, y]; }
  }
  hang(k, ...best);
}
const setTray = on => { $('tray').hidden = !on; if (on && talk) talk.until = 0; $('bag').setAttribute('aria-expanded', on); $('bag').setAttribute('aria-label', on ? 'Đóng balo charm' : 'Mở balo charm'); };
$('bag').onclick = () => { setTray($('tray').hidden); if (!$('tray').hidden && getComputedStyle($('shut')).display !== 'none') $('shut').focus({ preventScroll: true }); };
$('shut').onclick = () => { setTray(false); $('bag').focus(); };
$('clear').onclick = () => { hung = []; save(); renderCharms(); toast('Đã cất hết charm vào balo.'); };
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('card').open && !$('tray').hidden) { setTray(false); $('bag').focus(); } });

const ghostAt = (x, y) => { drag.ghost.style.transform = `translate(${x - drag.size / 2}px,${y - drag.size / 2}px)`; };
function startDrag(e, k, index) {
  drag = { k, index, id: e.pointerId, x: e.clientX, y: e.clientY, live: false };
}
$('grid').addEventListener('pointerdown', e => {
  const b = e.target.closest('button');
  trayDragged = false;
  if (b && !drag && !e.button) { startDrag(e, b.dataset.k, -1); if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); }
});
$('grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b && !trayDragged) hangAuto(b.dataset.k); });
$('charms').addEventListener('pointerdown', e => {
  const c = e.target.closest('.charm');
  if (c && !drag && !held && !e.button) { startDrag(e, hung[c.dataset.i].k, +c.dataset.i); }
});
addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.live) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.live = true; trayDragged = true;
    drag.size = 56 * .8 * s * 1.25;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    g.setAttribute('viewBox', '-28 -28 56 56'); g.setAttribute('class', 'ghost');
    g.style.width = g.style.height = drag.size + 'px';
    g.innerHTML = charmArt(drag.k);
    document.body.append(drag.ghost = g);
    $('tray').classList.add('ghosted');
    if (drag.index >= 0) $('charms').children[drag.index].style.opacity = 0;
  }
  ghostAt(e.clientX, e.clientY);
});
const endDrag = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (!d.live) return;
  d.ghost.remove();
  $('tray').classList.remove('ghosted');
  const [x, y] = toTree(e.clientX, e.clientY), ok = e.type === 'pointerup' && onTree(x, y);
  if (d.index >= 0) {
    if (ok) { const c = hung.splice(d.index, 1)[0]; c.x = Math.round(x); c.y = Math.round(y); hung.push(c); }
    else if (e.type === 'pointerup') { hung.splice(d.index, 1); toast('Đã cất charm vào balo.'); }
    save(); renderCharms();
  } else if (ok) hang(d.k, x, y);
  else toast('Thả charm lên cây thông nhé.');
};
addEventListener('pointerup', endDrag);
addEventListener('pointercancel', endDrag);
$('charms').addEventListener('keydown', e => {
  const el = e.target.closest('.charm'); if (!el) return;
  const i = +el.dataset.i, c = hung[i], step = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key];
  if (step && onTree(c.x + step[0], c.y + step[1])) { c.x += step[0]; c.y += step[1]; }
  else if (e.key === 'Delete' || e.key === 'Backspace') hung.splice(i, 1);
  else return;
  e.preventDefault(); save(); renderCharms();
  ($('charms').children[Math.min(i, hung.length - 1)] || $('bag')).focus();
});

/* ---------- Kích thước và vòng lặp ---------- */
function resize() {
  const w0 = W;
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
  for (const c of [back, front]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
  const wide = W >= 1100, header = document.querySelector('header');
  G = H - clamp(H * .2, 84, 190);
  const top = wide ? 26 : header.offsetTop + header.offsetHeight + 14;
  s = Math.max(.35, Math.min((G - top) / 560, W / 420));
  cx = W / 2;
  $('world').setAttribute('transform', `translate(${cx} ${G}) scale(${s})`);
  const n = Math.ceil(W / COL) + 2;
  depth = new Float32Array(n); full = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = i * COL, base = H - (G + 17 * s) + Math.sin(x / 130 + 2) * 5 + Math.sin(x / 47) * 2;
    depth[i] = base; full[i] = base + 9;
  }
  flakes.length = 0;
  for (let i = clamp(W * H / 8500, 55, 170) | 0; i--;) flakes.push(newFlake(true));
  if (w0) for (const o of [...balls, ...men]) { o.x = clamp(o.x * W / w0, 20, W - 20); o.y = Math.min(o.y, H - 60); }
  paintScene();
}
let last = 0, odd = false;
function frame(ms) {
  const t = ms / 1000, dt = Math.min(.04, t - last || .016);
  last = t; clock = t; odd = !odd;
  if (odd) drawBack(calm ? 1 : t);
  drawFront(t, dt);
  requestAnimationFrame(frame);
}
renderCharms();
resize();
addEventListener('resize', resize);
document.fonts?.ready.then(resize);
requestAnimationFrame(frame);
