// Bộ thẻ "Cách chơi" tầng Intern (Lily duyệt 14/12): vài thẻ ngắn, bỏ qua được, tự hiện một lần, xem lại bằng nút "Cách chơi".
// Muốn sửa luồng tutorial: chỉ sửa kich-ban/mo-dau.json mục "howto". Thứ tự thẻ = thứ tự trong "cards"; thêm, bớt, đổi chỗ thẻ không cần đụng file này.
// Mỗi thẻ là {id, title, blocks}; mỗi block có "type" trong BLOCKS dưới đây. Chữ trong block hỗ trợ:
//   {khoa}    một con số lấy từ luật game (xem facts()), ví dụ {juniorXp}, {firedUt}, {mgDays}; nên đổi cân bằng thì tutorial tự đổi theo
//   **chữ**   chữ đậm;  [[W]]  một phím bấm
//   "on": "touch" | "mouse" trên một dòng: chỉ hiện trên điện thoại (màn cảm ứng) hoặc chỉ trên máy tính
// Loại block mới = thêm một hàm vào BLOCKS. DOM only: dựng trong hộp thoại sẵn có của trang (.modal-wrap/.modal), cùng kiểu với Sổ tay.
import * as G from './engine.js';

const STYLE = `
.howto .top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.howto .skip{background:none;border:0;font:600 var(--fs-14) var(--font-body);color:var(--muted);text-decoration:underline;cursor:pointer;padding:4px;margin:-4px}
.howto .ways{display:grid;gap:8px}
.howto .way{display:grid;grid-template-columns:110px 1fr;gap:10px;align-items:center;padding:8px 10px;border:2px solid var(--rule);border-radius:12px;background:#fbf6ec;font-size:var(--fs-14);line-height:1.4}
.howto .way b.lbl{font:800 var(--fs-15) var(--font-display)}
.howto kbd{display:inline-block;min-width:20px;text-align:center;font:600 12px var(--font-body);border:2px solid var(--ink);border-bottom-width:3px;border-radius:6px;padding:0 5px;background:var(--paper);margin:1px}
.howto .mission > span small{display:block;white-space:normal}
.howto .fx{display:flex;flex-wrap:wrap;gap:4px;justify-content:flex-end}
.howto .fx em{font:600 12px var(--font-body);font-style:normal;border-radius:999px;padding:1px 8px;border:1.5px solid var(--ink);white-space:nowrap;background:#e7f5e9}
.howto .fx em.down{background:#fde5e1}
.howto .goal{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px}
.howto .goal div{border:2px solid var(--ink);border-radius:12px;padding:8px 6px;text-align:center;background:#fbf6ec}
.howto .goal b{display:block;font:800 var(--fs-24)/1 var(--font-display)}
.howto .goal small{font-size:12px;color:var(--muted);font-weight:600}
.howto .note{margin:0}
.howto .foot{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:4px}
.howto .foot > span{display:flex;gap:8px}
.howto .dots{display:flex;gap:6px}
.howto .dots i{width:9px;height:9px;border-radius:50%;border:2px solid var(--ink);background:var(--paper)}
.howto .dots i.on{background:var(--accent)}
@media (max-width:560px){.howto .way{grid-template-columns:84px 1fr}.howto .dots{gap:4px}}
`;
let styled = false;
const style = () => { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = STYLE; document.head.appendChild(s); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const lower = n => n.charAt(0).toLowerCase() + n.slice(1);   // "Cô Ba" -> "cô Ba" inside a sentence
const touch = () => matchMedia('(pointer: coarse)').matches;
const shown = row => !row.on || row.on === (touch() ? 'touch' : 'mouse');

/* ---------- numbers from the game's own rules, never typed into the text ---------- */
const list = a => (a.length > 2 && a.every((v, i) => !i || v === a[i - 1] + 1) ? `${a[0]} đến ${a.at(-1)}` : a.join(', '));
// review: danh-gia.json, handbook: handbook.json, minigames: minigames.json (the page has them loaded already)
export function facts({review, handbook, minigames}){
  const junior = review?.endings?.find(e => e.id === 'junior')?.when || {};
  return {
    ...G.STAT_NAME,                                     // {xp} {pin} {ut} {qh}: the bars' names
    juniorXp: junior.stats?.xp ?? G.JUNIOR_XP, juniorUt: junior.stats?.ut, juniorQh: junior.stats?.qh,
    missions: handbook?.missions?.length ?? 0, days: G.TOTAL_DAYS,
    firedUt: G.FIRED_UT, wakePin: G.WAKE_PIN,
    mgDays: list(minigames?.days || []), kpiWeeks: list(G.rhythm().kpi?.weeks || []),
    perkAt: list((G.perkData()?.tiers || []).slice(0, 2)).replace(', ', ' và '),
  };
}
const fill = (text, f) => String(text ?? '').replace(/\{(\w+)\}/g, (m, k) => (f[k] ?? m));
// "**đậm**" and "[[W]]" into nodes (text only: nothing from the data goes in as HTML)
function rich(text, f, tag = 'span', cls = null){
  const out = el(tag, cls);
  for (const part of fill(text, f).split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/)) {
    if (part.startsWith('**') && part.endsWith('**')) out.appendChild(el('b', null, part.slice(2, -2)));
    else if (part.startsWith('[[')) out.appendChild(el('kbd', null, part.slice(2, -2)));
    else if (part) out.appendChild(document.createTextNode(part));
  }
  return out;
}

/* ---------- block types: one function each, (block, facts, howto data) -> node ---------- */
const effects = (e, extra = []) => [...G.STATS.filter(k => e?.[k]).map(k => [`${G.STAT_NAME[k]} ${e[k] > 0 ? '+' : '−'}${Math.abs(e[k])}`, e[k] < 0]), ...extra];
const BLOCKS = {
  text: (b, f) => rich(b.text, f, 'p'),
  note: (b, f) => rich(b.text, f, 'p', 'note'),
  // rows: [{label, text, on?}]
  ways: (b, f) => { const box = el('div', 'ways');
    for (const r of (b.rows || []).filter(shown)) { const row = el('div', 'way'); row.append(rich(r.label, f, 'b', 'lbl'), rich(r.text, f)); box.appendChild(row); }
    return box; },
  // the afternoon actions, straight from engine.js ACTIONS: where, what it needs, what it gives and costs
  actions: (b, f, H) => { const box = el('div');
    Object.values(G.ACTIONS).forEach((a, i) => {
      const where = [H.places?.[a.place], a.needQh && fill(H.need?.qh, {...f, n: a.needQh}), a.needSitting && H.need?.sitting, a.extraChance && H.need?.extra].filter(Boolean).join(' · ');
      const close = G.NPC_NAME[a.closeness] && a.closenessGain ? [[`${fill(H.need?.close, {...f, npc: lower(G.NPC_NAME[a.closeness])})} +${a.closenessGain}`, false]] : [];
      const row = el('div', 'mission'), name = el('span', null, a.label), fx = el('div', 'fx');
      if (where) name.appendChild(el('small', null, where));
      for (const [t, down] of effects(a.effects, close)) fx.appendChild(el('em', down ? 'down' : null, t));
      row.append(el('i', 'tick', String(i + 1)), name, fx); box.appendChild(row);
    });
    return box; },
  // tiles: [{value, label}], e.g. {"value": "{juniorXp}", "label": "{xp}"}
  goal: (b, f) => { const box = el('div', 'goal');
    for (const t of b.tiles || []) { const d = el('div'); d.append(el('b', null, fill(t.value, f)), el('small', null, fill(t.label, f))); box.appendChild(d); }
    return box; },
};
// the data's problems, for the console (the page warns once, like cards.json)
export function validateHowto(H){
  const bad = [];
  if (!H?.cards?.length) return ['mo-dau.json: "howto" chưa có thẻ nào'];
  for (const c of H.cards) for (const b of c.blocks || []) if (!BLOCKS[b.type]) bad.push(`mo-dau.json howto, thẻ "${c.id}": không có loại block "${b.type}"`);
  return bad;
}

// Show the cards in the page's modal. Resolves when closed (skipped or finished). wrap/box: #modal-wrap and #modal; name fills {ten}.
export function openHowto({H, f, wrap, box, name = ''}){
  style();
  const cards = H.cards, f2 = {...f, ten: name};
  return new Promise(done => {
    let i = 0;
    const end = () => { wrap.hidden = true; box.classList.remove('howto'); wrap.removeEventListener('keydown', keys); done(); };
    const keys = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); }
      else if (e.key === 'ArrowRight' && i < cards.length - 1) { i++; draw(); } else if (e.key === 'ArrowLeft' && i > 0) { i--; draw(); } };
    function draw(){
      const c = cards[i], last = i === cards.length - 1;
      const top = el('div', 'top'), skip = el('button', 'skip', H.skip);
      skip.onclick = end; top.append(el('div', 'eyebrow', fill(H.eyebrow, {n: i + 1, total: cards.length})), skip);
      const h = el('h2', null, fill(c.title, f2)); h.id = 'modal-title';
      const foot = el('div', 'foot'), dots = el('div', 'dots'), btns = el('span');
      cards.forEach((_, k) => dots.appendChild(el('i', k === i ? 'on' : null)));
      if (i) { const b = el('button', 'btn ghost', H.back); b.onclick = () => { i--; draw(); }; btns.appendChild(b); }
      const next = el('button', 'btn', last ? H.done : H.next); next.onclick = () => { if (last) end(); else { i++; draw(); } }; btns.appendChild(next);
      foot.append(dots, btns);
      box.replaceChildren(top, h, ...(c.blocks || []).filter(b => BLOCKS[b.type]).map(b => BLOCKS[b.type](b, f2, H)), foot);
      box.scrollTop = 0; next.focus();
    }
    box.classList.add('howto'); wrap.addEventListener('keydown', keys); wrap.hidden = false; draw();
  });
}
