// Thẻ nhân viên + dock đồ nghề (Lily 15/12, thay HUD gọn 12/12; 19/12: thẻ thành thanh ngang lắp từ asset hud/*.png): một HUD cho mọi trang chơi (tầng Intern, tầng Junior, phòng trọ, quán trà sữa),
// máy tính và điện thoại cùng một kiểu, khác bố cục (the-nhan-vien.css).
// - Thẻ nhân viên: ảnh thẻ chụp từ nhân vật Voxel (world.js snapPortrait), tên, tem Intern/Junior, tờ lịch, 4 chỉ số có hình. Giấy nhớ: mục tiêu.
//   Chạm thẻ hoặc giấy nhớ: mở thẻ đầy đủ (chính .hud.tl cũ) ngay bên dưới, có dòng sự kiện, ghi chú trong ngày, KPI, ví.
// - Dock: một ô có hình cho mỗi nút của .hud.tr và .hud.br cũ (Sổ tay, KPI, Thân thiết, Bộ sưu tập, Sắp xếp, Chợ Trọ, Tan làm…).
// Không đụng luật chơi hay mã vẽ HUD của từng trang: thẻ và dock chỉ chép lại những gì HUD cũ đang hiện (MutationObserver),
// và một ô dock bấm là bấm nút cũ, nên mọi onclick, hidden, nhấp nháy, vòng khoanh của hướng dẫn chơi vẫn chạy như trước.
import {iconSvg} from './bieu-tuong.js';
import {snapPortrait} from './world.js';

const SHORT_DAY = {'Thứ Hai':'T2', 'Thứ Ba':'T3', 'Thứ Tư':'T4', 'Thứ Năm':'T5', 'Thứ Sáu':'T6', 'Thứ Bảy':'T7', 'Chủ nhật':'CN'};
const STAT_ICON = {'XP':'xp', 'Pin':'pin', 'Uy tín':'uy-tin', 'Quan hệ':'quan-he'};   // ô và hình: hud/o-<tên>.png, hud/icon-<tên>.png
// nút cũ → [hình, nhãn trên dock]; nút lạ: hình chung + chữ của nút
const TOOLS = {'open-handbook':['hud_so_tay', 'Sổ tay'], 'open-kpi':['hud_kpi', 'KPI'], 'open-friends':['hud_than_thiet', 'Thân thiết'],
  'open-collection':['hud_suu_tap', 'Sưu tập'], 'open-minigames':['hud_mini_game', 'Mini-game'], 'arrange':['hud_sap_xep', 'Sắp xếp'],
  'open-shop':['hud_cho_tro', 'Chợ Trọ'], 'leave-work':['hud_tan_lam', 'Tan làm']};
const TOUCH = matchMedia('(pointer: coarse)').matches;

export function theNhanVien({renderer, makeChar} = {}){
  const tl = document.querySelector('.hud.tl'), tr = document.querySelector('.hud.tr'), br = document.querySelector('.hud.br'), body = document.body;
  if (!tl) return {photo(){}};
  const the = document.createElement('div'); the.className = 'hud the';
  // Lily 19/12: thanh ngang lắp từ bộ asset của Lily (hud/*.png, cắt từ một tấm): khung kem, ảnh thẻ + ruy băng + tem, tờ lịch, 4 ô chỉ số, hộp giờ, dải mục tiêu.
  // Chữ và số vẽ bằng font trên các mảnh trống (Baloo 2 ExtraBold cho số và tiêu đề, Nunito Sans Bold cho nhãn).
  the.innerHTML = `<button class="the-card" type="button" aria-expanded="false" aria-label="Thẻ nhân viên: xem đủ thông tin ngày">`
    + `<span class="the-anh"><img alt=""><i class="the-khung"></i><i class="the-tem-nen"></i><i class="the-tem"></i><b class="the-bang"></b><b class="the-ten" hidden></b></span>`
    + `<span class="the-lich"><i></i><b></b><small></small></span><i class="the-vach"></i>`
    + `<span class="the-st"></span><i class="the-vach"></i>`
    + `<span class="the-gio"><b></b><span></span></span><i class="the-tia"></i></button>`
    + `<button class="the-note" type="button" aria-expanded="false" hidden><span><b></b><em hidden></em></span></button>`;
  tl.before(the);
  const dock = document.createElement('nav'); dock.className = 'hud dock'; dock.setAttribute('aria-label', 'Menu'); document.body.appendChild(dock);
  const $ = s => the.querySelector(s), card = $('.the-card'), note = $('.the-note'), img = $('.the-anh img');
  const txt = id => { const e = document.getElementById(id); return e && !e.hidden ? e.textContent.trim() : ''; };

  function render(){
    // "Ngày 9 / 40 · Thứ Ba, 13:30" → lịch 9 / 40, T3, 13:30; "Cuối tuần sau ngày 12" → lịch 12, Cuối tuần
    const line = txt('day-line'), weekend = /^Cuối tuần sau ngày (\d+)/.exec(line);
    const [, day = '', of = ''] = /Ngày (\d+)(?: \/ (\d+))?/.exec(line) || [], [wd = '', time = ''] = (line.split(' · ').pop() || '').split(', ');
    $('.the-lich i').textContent = weekend ? 'Nghỉ' : SHORT_DAY[wd] || wd;
    $('.the-lich b').textContent = weekend ? weekend[1] : day;
    $('.the-lich small').textContent = !weekend && of ? '/ ' + of : '';
    const place = txt('room-name').split(' · ').pop();
    $('.the-gio b').textContent = weekend ? 'Nghỉ' : time; $('.the-gio span').textContent = place;
    const [rank = '', name = ''] = txt('who-line').split(' · ');
    $('.the-ten').textContent = name; const tem = $('.the-tem'); tem.textContent = rank; tem.dataset.rank = rank.toLowerCase(); card.dataset.rank = rank.toLowerCase();
    // 4 chỉ số: mỗi chỉ số trong #stats là 3 ô liền nhau (tên, thanh, số); viên chỉ số tô màu theo phần trăm của thanh
    const statsEl = document.getElementById('stats'), cells = [...statsEl.querySelectorAll(':scope > span')], st = $('.the-st'), focus = statsEl.dataset.focus;
    // ô chỉ số giữ nguyên giữa các lần vẽ, chỉ đổi --p, để màu dâng dần tới mức mới (the-nhan-vien.css: transition của --p)
    for (let i = 0, n = 0; i + 2 < cells.length; i += 3, n++){
      const [nm, bar, val] = cells.slice(i, i + 3), name = nm.textContent.trim();
      let s = st.children[n];
      if (!s || s.dataset.stat !== name){
        s = document.createElement('span'); s.dataset.stat = name; s.style.setProperty('--p', '0%');
        const k = STAT_ICON[name] || 'xp'; s.dataset.o = k; s.title = name;
        s.innerHTML = `<img class="ico" src="hud/icon-${k}.png" alt=""><b></b><small></small>`; s.querySelector('small').textContent = name;
        st.children[n] ? st.children[n].replaceWith(s) : st.appendChild(s);
      }
      s.className = 'the-s' + (val.classList.contains('warn') ? ' warn' : '') + (focus && !nm.classList.contains('on') ? ' dim' : '');
      s.style.setProperty('--c', bar.style.getPropertyValue('--c'));
      const p = bar.querySelector('i')?.style.width || '0%'; requestAnimationFrame(() => s.style.setProperty('--p', p));   // a new tile starts empty and fills up
      s.querySelector('b').textContent = val.textContent;
    }
    st.classList.toggle('coach-ring', statsEl.classList.contains('coach-ring'));
    // ruy băng: sự kiện đang diễn ra (Mùa lễ cuối năm…); ngày thường: tên của bạn
    $('.the-bang').textContent = txt('event-line').split(' · ')[0] || name;
    // giấy nhớ: mục tiêu, hoặc chỗ đọc KPI tuần; các dòng khác chỉ đếm, đọc ở thẻ đầy đủ
    const kpi = document.getElementById('kpi-line'), goal = txt('goal') || (kpi && !kpi.hidden ? kpi.dataset.short || kpi.textContent.trim() : '');
    note.hidden = !goal; note.querySelector('b').textContent = goal;
    const extra = ['day-note', 'floor-lines', 'wallet-line', ...(txt('goal') ? ['kpi-line'] : [])].filter(txt).length, more = note.querySelector('em');
    more.hidden = !extra; more.textContent = `+${extra} ghi chú`;
    note.classList.toggle('coach-ring', !!document.getElementById('goal')?.classList.contains('coach-ring'));
    if (tl.querySelector('.coach-ring:not(#stats):not(#goal)')) setOpen(true);   // hướng dẫn chơi khoanh một dòng của thẻ đầy đủ: mở ra
    renderDock(); measure();
  }

  // dock: một ô cho mỗi nút cũ, theo thứ tự góc phải rồi góc dưới; ô bấm = bấm nút cũ
  const mirrors = new Map();
  function renderDock(){
    const tools = [...(tr?.children || []), ...(br?.children || [])].filter(b => b.tagName === 'BUTTON');
    for (const src of tools){
      let m = mirrors.get(src);
      if (!m){
        const [ico, label] = TOOLS[src.id] || [null, src.textContent.trim()];
        m = document.createElement('button'); m.type = 'button'; m.className = 'dock-o' + (src.id === 'leave-work' ? ' go' : '');
        m.innerHTML = (ico ? iconSvg(ico) : iconSvg('', 'p')) + '<span></span><i hidden></i>'; m.querySelector('span').textContent = label;
        m.onclick = () => src.click(); mirrors.set(src, m); dock.appendChild(m);
      }
      m.hidden = src.hidden; m.disabled = src.disabled;
      m.setAttribute('aria-label', src.getAttribute('aria-label') || src.textContent.trim() || m.querySelector('span').textContent);
      m.classList.toggle('coach-ring', src.classList.contains('coach-ring'));
      // chấm vàng: nút cũ đang nhấp nháy (KPI mới, Sổ tay cuối ván) hoặc có tiền mới (Chợ Trọ); Chợ Trọ ghi luôn số tiền trong ví
      const dot = m.querySelector('i'), wallet = src.querySelector('em')?.textContent.trim();
      dot.hidden = !(src.classList.contains('flash') || src.classList.contains('new') || wallet);
      dot.textContent = wallet || '!'; dot.classList.toggle('tien', !!wallet); dot.classList.toggle('moi', src.classList.contains('flash') || src.classList.contains('new'));
    }
    dock.hidden = ![...mirrors.values()].some(m => !m.hidden);
  }

  function setOpen(on){ body.classList.toggle('the-mo', on); card.setAttribute('aria-expanded', on); note.setAttribute('aria-expanded', on); measure(); }
  card.onclick = note.onclick = () => setOpen(!body.classList.contains('the-mo'));
  tl.addEventListener('click', () => setOpen(false));                       // chạm vào thẻ đầy đủ: thu gọn lại
  document.getElementById('stage')?.addEventListener('pointerdown', () => { setOpen(false); body.classList.add('da-di'); });   // chạm cảnh: đóng thẻ, gợi ý điều khiển đã xong việc
  addEventListener('keydown', e => { if (/^(Arrow|[wasd]$)/i.test(e.key)) body.classList.add('da-di'); });
  // gợi ý điều khiển: đúng thiết bị (Lily 15/12: điện thoại không có WASD), chỉ hiện lúc mới vào trang
  const hint = document.getElementById('hint'); if (hint) hint.textContent = TOUCH ? 'Chạm sàn để đi · chạm người hoặc đồ vật để tương tác' : 'Bấm sàn hoặc WASD để đi · E để tương tác';

  // vị trí thẻ và dock cho phần còn lại của trang (the-nhan-vien.css): thẻ đầy đủ nối bên dưới, hộp thoại và gợi ý đứng trên dock
  const root = document.documentElement.style;
  function measure(){
    const a = the.getBoundingClientRect(), d = dock.hidden ? null : dock.getBoundingClientRect(), side = d && d.height > d.width;
    if (a.width){ root.setProperty('--the-l', a.left + 'px'); root.setProperty('--the-w', a.width + 'px'); root.setProperty('--the-b', a.bottom + 'px'); }
    root.setProperty('--dock-h', d && !side ? innerHeight - d.top + 'px' : '0px');
    root.setProperty('--dock-w', d && side ? innerWidth - d.left + 'px' : '0px');
  }
  new ResizeObserver(measure).observe(the); new ResizeObserver(measure).observe(dock); addEventListener('resize', measure);

  // nhãn trong cảnh (#tags) chạy xuống dưới thanh HUD (Lily 19/12): nhãn thường ẩn đi; nhãn đang mời bấm (.near) dời xuống ngay dưới thanh
  const tagsLayer = document.getElementById('tags');
  if (tagsLayer) setInterval(() => {
    if (the.hidden || !the.getClientRects().length) return;
    const boxes = [card, note, $('.the-gio')].filter(e => e && !e.hidden && e.getClientRects().length).map(e => e.getBoundingClientRect());
    const bottom = Math.max(...boxes.map(r => r.bottom));
    for (const t of tagsLayer.children){
      const r = t.getBoundingClientRect(), under = r.width > 0 && boxes.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
      t.classList.toggle('duoi-hud', under && !t.classList.contains('near'));
      if (t.classList.contains('near') && (under || t.style.getPropertyValue('--day'))){
        const d = parseFloat(t.style.getPropertyValue('--day')) || 0, need = bottom + 10 - (r.top - d);
        t.style.setProperty('--day', Math.max(0, need) + 'px');
      } else if (t.style.getPropertyValue('--day')) t.style.removeProperty('--day');
    }
  }, 120);

  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; render(); }); } };
  const opts = {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style', 'disabled', 'data-focus', 'aria-label']};
  for (const el of [tl, tr, br]) if (el) new MutationObserver(later).observe(el, opts);
  render();

  // ảnh thẻ: chụp lại chỉ khi ngoại hình hoặc nét mặt đổi (đổi tóc, đồ ngủ ở phòng trọ, Pin thấp thì mặt mệt)
  let shot = '';
  return {photo(look, mood = 'thuong'){
    const key = JSON.stringify(look) + mood; if (key === shot || !renderer || !makeChar) return; shot = key;
    try { img.src = snapPortrait(renderer, makeChar({...look, mood})); } catch (e) { console.warn('ảnh thẻ:', e); }
  }};
}
