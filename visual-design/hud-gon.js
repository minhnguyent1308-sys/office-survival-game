// HUD gọn trên điện thoại (hướng A, Lily 12/12): một hàng ngày giờ + 4 chỉ số, một dòng mục tiêu, nút ☰ cho các nút góc phải.
// Chạm hàng ngày giờ hoặc dòng mục tiêu: mở thẻ đầy đủ (chính .hud.tl như bản máy tính); chạm ☰: mở cột nút (.hud.tr).
// Không đụng luật chơi hay mã vẽ HUD của từng trang: hàng gọn chỉ chép lại những gì thẻ đầy đủ đang hiện (MutationObserver).
// Hướng dẫn chơi khoanh (coach-ring) một thứ đang thu gọn thì tự mở ra. Bản máy tính: hàng gọn bị ẩn bằng CSS (dien-thoai.css).
const SHORT_DAY = {'Thứ Hai':'T2', 'Thứ Ba':'T3', 'Thứ Tư':'T4', 'Thứ Năm':'T5', 'Thứ Sáu':'T6', 'Thứ Bảy':'T7', 'Chủ nhật':'CN'};
const SHORT_STAT = {'Quan hệ':'Q.hệ'};

export function gonHUD(){
  const tl = document.querySelector('.hud.tl'), tr = document.querySelector('.hud.tr'); if (!tl) return;
  const mini = document.createElement('div'); mini.className = 'hud mini';
  mini.innerHTML = `<div class="card mini-bar"><button class="mini-day" aria-expanded="false" aria-label="Xem đủ thông tin ngày"><b></b><span></span></button>`
    + `<div class="mini-st" aria-hidden="true"></div><button class="card mini-menu" aria-expanded="false" aria-label="Menu">☰</button></div>`
    + `<button class="card mini-goal" aria-expanded="false" hidden><span></span><b>▾</b></button>`;
  tl.before(mini);
  const $ = s => mini.querySelector(s), dayBtn = $('.mini-day'), goalBtn = $('.mini-goal'), menuBtn = $('.mini-menu'), body = document.body;
  const txt = id => { const e = document.getElementById(id); return e && !e.hidden ? e.textContent.trim() : ''; };

  function render(){
    // "Ngày 9 · Thứ Ba, 13:30" → "Ngày 9 · 13:30" / "Tầng 2 · T3"; "Cuối tuần sau ngày 12" → "Cuối tuần" / "sau ngày 12" (cả dòng dài đẩy chỉ số xuống dưới ☰, Lily 14/12; tên Phòng trọ vẫn ở thẻ đầy đủ)
    const line = txt('day-line'), place = txt('room-name').split(' · ')[0], weekend = line.match(/^(Cuối tuần) (sau ngày \d+)$/);
    const parts = line.split(' · '), last = parts.pop() || '', [wd, time] = last.split(', ');
    dayBtn.querySelector('b').textContent = weekend ? weekend[1] : time ? [...parts, time].join(' · ') : parts.concat(last).join(' · ');
    dayBtn.querySelector('span').textContent = weekend ? weekend[2] : [place, time ? SHORT_DAY[wd] || wd : ''].filter(Boolean).join(' · ');
    // 4 chỉ số: mỗi chỉ số trong #stats là 3 ô liền nhau (tên, thanh, số)
    const cells = [...document.querySelectorAll('#stats > span')], st = $('.mini-st'); st.replaceChildren();
    for (let i = 0; i + 2 < cells.length; i += 3) {
      const [name, bar, val] = cells.slice(i, i + 3), s = document.createElement('span');
      const focus = document.getElementById('stats').dataset.focus;                          // hướng dẫn chơi nói về một chỉ số: các chỉ số khác mờ đi
      s.className = [val.classList.contains('warn') && 'warn', focus && !name.classList.contains('on') && 'dim'].filter(Boolean).join(' ');
      s.innerHTML = `<small></small>${val.textContent}<i style="--c:${bar.style.getPropertyValue('--c')}"><i style="width:${bar.querySelector('i')?.style.width || 0}"></i></i>`;
      s.querySelector('small').textContent = SHORT_STAT[name.textContent] || name.textContent; st.appendChild(s);
    }
    const kpi = document.getElementById('kpi-line'), goal = txt('goal') || (kpi && !kpi.hidden ? kpi.dataset.short || kpi.textContent.trim() : '');   // KPI tuần: only where to read it (Lily 13/12)
    goalBtn.hidden = !goal; goalBtn.querySelector('span').textContent = goal;
    // ☰: chỉ hiện khi góc phải có nút; nhấp nháy khi một nút trong đó nhấp nháy (Sổ tay cuối ván, KPI mới). Không còn huy hiệu số Sổ tay (Lily 13/12)
    const tools = tr ? [...tr.children].filter(b => !b.hidden) : [];
    menuBtn.hidden = !tools.length;
    menuBtn.classList.toggle('flash', tools.some(b => b.classList.contains('flash')));
    // hướng dẫn chơi khoanh một thứ đang thu gọn: mở ra cho người chơi thấy; thanh chỉ số chỉ còn ở hàng gọn nên khoanh hàng gọn
    const statsRing = !!document.querySelector('#stats.coach-ring');
    st.classList.toggle('coach-ring', statsRing);
    if (!statsRing && tl.querySelector('.coach-ring')) setOpen(true);
    if (tr?.querySelector('.coach-ring')) setMenu(true);
  }
  function setOpen(on){ body.classList.toggle('hud-mo', on); dayBtn.setAttribute('aria-expanded', on); goalBtn.setAttribute('aria-expanded', on); if (on) setMenu(false); }
  function setMenu(on){ body.classList.toggle('hud-menu-mo', on); menuBtn.setAttribute('aria-expanded', on); if (on) body.classList.remove('hud-mo'); }
  dayBtn.onclick = goalBtn.onclick = () => setOpen(!body.classList.contains('hud-mo'));
  tl.addEventListener('click', () => setOpen(false));                       // chạm vào thẻ đầy đủ: thu gọn lại
  menuBtn.onclick = () => setMenu(!body.classList.contains('hud-menu-mo'));
  tr?.addEventListener('click', e => { if (e.target.closest('button')) setMenu(false); });   // chọn một nút: đóng menu
  document.getElementById('stage')?.addEventListener('pointerdown', () => { setOpen(false); setMenu(false); });   // chạm cảnh: đóng cả hai

  // vị trí hàng gọn, để thẻ mở rộng nối liền bên dưới và menu canh theo nút ☰ (dien-thoai.css)
  const bar = $('.mini-bar'), root = document.documentElement.style;
  const measure = () => { const r = bar.getBoundingClientRect(); if (!r.width) return;
    root.setProperty('--mini-l', r.left + 'px'); root.setProperty('--mini-w', r.width + 'px');
    root.setProperty('--mini-b', r.bottom + 'px'); root.setProperty('--mini-r', innerWidth - r.right + 'px'); };
  new ResizeObserver(measure).observe(bar); addEventListener('resize', measure);

  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
  const opts = {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style']};
  new MutationObserver(later).observe(tl, opts); if (tr) new MutationObserver(later).observe(tr, opts);
  render();
}
