// Mã Web3Forms: mã công khai, chỉ dùng để chuyển thư về mail của chủ trang (không chứa địa chỉ mail).
const KEY = 'b440e1a6-4f06-4707-bd09-a2b6926688bf';
const WAIT = 30000; // khoảng nghỉ giữa hai lá thư

const $ = id => document.getElementById(id);

export function setupLetter({ calm, toast }) {
  const box = $('letter'), form = $('letterForm'), send = $('send'), note = $('letterNote');
  let last = 0, busy = false;
  $('mail').onclick = () => { note.textContent = ''; box.showModal(); };
  $('letterClose').onclick = () => box.close();
  const bad = (id, text) => { note.textContent = text; $(id).focus(); };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (busy) return;
    const name = $('from').value.trim(), message = $('message').value.trim(), email = $('reply').value.trim();
    if (!name) return bad('from', 'Bạn điền tên để Gonnie biết ai gửi nhé.');
    if (!message) return bad('message', 'Lá thư đang trống, bạn viết vài dòng nhé.');
    if (email && !$('reply').checkValidity()) return bad('reply', 'Địa chỉ mail chưa đúng, bạn xem lại nhé.');
    const left = Math.ceil((last + WAIT - Date.now()) / 1000);
    if (last && left > 0) { note.textContent = `Bạn vừa gửi một lá rồi, đợi ${left} giây nữa nhé.`; return; }
    busy = true; send.disabled = true; send.textContent = 'Đang gửi'; note.textContent = '';
    const data = new FormData();
    for (const [k, v] of Object.entries({ access_key: KEY, subject: `Thư Giáng sinh từ ${name}`, from_name: 'Hộp thư Merry Christmas', name, message })) data.append(k, v);
    if (email) data.append('email', email);
    if ($('botcheck').checked) data.append('botcheck', 'true');
    try {
      const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
      const r = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', signal: stop.signal, headers: { Accept: 'application/json' }, body: data,
      });
      clearTimeout(timer);
      const out = await r.json().catch(() => ({}));
      if (!r.ok || !out.success) throw Object.assign(new Error(out.message || r.status), { status: r.status });
      last = Date.now(); $('message').value = '';
      const at = box.getBoundingClientRect(); box.close(); fly(at);
      toast('Thư đã gửi tới Gonnie. Cảm ơn bạn!');
    } catch (err) {
      note.textContent = err.status === 429 ? 'Hộp thư đang quá tải, bạn thử lại sau ít phút nhé. Thư của bạn vẫn còn đây.' : 'Chưa gửi được. Bạn kiểm tra mạng rồi bấm gửi lại nhé, thư vẫn còn đây.';
    } finally { busy = false; send.disabled = false; send.textContent = 'Gửi thư'; }
  });

  /* thư vừa viết bay về chỗ biểu tượng phong thư */
  function fly(from) {
    if (calm) return;
    const to = $('mail').getBoundingClientRect(), x0 = from.left + from.width / 2 - 70, y0 = from.top + from.height / 2 - 70, x1 = to.left + to.width / 2 - 70, y1 = to.top + to.height / 2 - 70;
    const envelope = $('mail').querySelector('svg').cloneNode(true); envelope.setAttribute('class', 'envelope'); document.body.append(envelope);
    envelope.animate([
      { transform: `translate(${x0}px,${y0 + 30}px) scale(1.1)`, opacity: 0 },
      { transform: `translate(${x0}px,${y0}px) scale(1.25)`, opacity: 1, offset: .25 },
      { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) + Math.abs(y0 - y1) * .3}px) scale(.85) rotate(-9deg)`, opacity: 1, offset: .65 },
      { transform: `translate(${x1}px,${y1}px) scale(.55) rotate(4deg)`, opacity: 1, offset: .96 },
      { transform: `translate(${x1}px,${y1}px) scale(.5)`, opacity: 0 },
    ], { duration: 1700, easing: 'cubic-bezier(.45,.05,.3,1)' }).onfinish = () => envelope.remove();
  }
}
