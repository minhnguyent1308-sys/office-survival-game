// Hồ sơ người chơi (profile): what the player has collected across runs. Kept apart from the save of one run:
// "Chơi lại" clears the run, never this. Same three-op store as the save (load / save / clear), so a server can replace it later.
// Pure logic first (emptyProfile, sync, finish, newThisRun), then the browser store, then the collection screen.
import {hasFlag, floorOf, FLOOR_FILES, fillName} from './engine.js';
import {iconSvg} from './bieu-tuong.js';   // one picture per collection item; an item with none falls back to a generic one of its group
import {feedbackNode} from './gop-y.js';

export const PROFILE_VERSION = 1;
export const emptyProfile = () => ({
  v: PROFILE_VERSION, created: Date.now(),
  seen: {},            // 'e:<ending>' | 'b:<badge flag>' | 'p:<card id>' -> runId in which it was first collected (the "Mới" tag)
  endings: {},         // ending id -> times reached
  badges: [], played: [], best: {},   // best closeness ever per person
  runs: [],            // last 20 finished runs
  ever: {},            // facts the gifts look at: lowPin (5 days with Pin < 20 in one run), burnout
  // home: the rented room of the last floor-1 run that reached Junior (added when first reached; older profiles have none)
  counters: {runsStarted: 0, runsFinished: 0, secondRuns: 0, shares: 0, lastDay: 0},
});

const keyOf = (kind, id) => kind + ':' + id;
// what a run of an upper floor collects is kept under its floor's name ('junior.ky_cuu'): the two floors share a few ids (burnout,
// fired, than_voi_tung, EO_THANG_MAY) that are not the same thing. Floor 1 keeps bare ids, so older profiles read as before.
export const floorPrefix = floor => (floor && floor !== 'intern' ? floor + '.' : '');
// an upper floor this player has reached: the ending named after it on the floor below (danh-gia.json "junior"), or anything collected there
export const reachedFloor = (p, floor) => (p.endings[floor] || 0) > 0 || Object.keys(p.seen).some(k => k.slice(2).startsWith(floorPrefix(floor)));
function mark(p, kind, id, runId) { const k = keyOf(kind, id); if (!(k in p.seen)) { p.seen[k] = runId; return true; } return false; }

// Union what this run shows into the profile. s.played (cards answered) falls back to s.used for saves made before it existed.
export function sync(p, s, {badges = []} = {}) {
  let changed = false;
  s.runId ||= 'old' + (s.day || 0) + (s.name || '');
  const ns = floorPrefix(floorOf(s));
  for (const f of badges) if (hasFlag(s, f) && !p.badges.includes(ns + f)) { p.badges.push(ns + f); mark(p, 'b', ns + f, s.runId); changed = true; }
  for (const id of s.played || s.used || []) if (!p.played.includes(ns + id)) { p.played.push(ns + id); mark(p, 'p', ns + id, s.runId); changed = true; }
  for (const [n, v] of Object.entries(s.close || {})) if (v > (p.best[n] || 0)) { p.best[n] = v; changed = true; }
  const low = Object.values(s.dayLog || {}).filter(d => d.r).length;
  if (low >= 5 && !p.ever.lowPin) { p.ever.lowPin = true; changed = true; }
  if (!ns && s.day > p.counters.lastDay) { p.counters.lastDay = s.day; changed = true; }   // the furthest day of floor 1's 40
  return changed;
}

// A run reached its end screen: counted once per runId. endingId is the floor's own id (danh-gia*.json); an upper floor's is kept under its name.
export function finish(p, s, endingId) {
  if (p.runs.some(r => r.id === s.runId)) return false;
  sync(p, s, {badges: []});
  const ns = floorPrefix(floorOf(s)); endingId = ns + endingId;
  p.endings[endingId] = (p.endings[endingId] || 0) + 1; mark(p, 'e', endingId, s.runId);
  if (endingId === 'burnout') p.ever.burnout = true;   // the gifts for floor 1's next run (than-thiet.json) look at floor 1's own runs
  if (endingId === 'junior' && s.home) p.home = JSON.parse(JSON.stringify(s.home));   // the room the Junior floor starts from (engine.js startJuniorHome, Lily 22/11)
  p.counters.runsFinished++;
  p.runs.push({id: s.runId, day: s.day, ending: endingId, stats: {...s.stats}, meals: s.counters?.actions?.an_trua_co_ba || 0, gift: s.gift || null});
  if (p.runs.length > 20) p.runs.shift();
  return true;
}
// what this run collected first: {endings: [ids], badges: [flags], played: [ids]}
export function newThisRun(p, s) {
  const out = {endings: [], badges: [], played: []}, pre = {e: 'endings', b: 'badges', p: 'played'};
  for (const [k, run] of Object.entries(p.seen)) if (run === s.runId) out[pre[k[0]]].push(k.slice(2));
  return out;
}

export class BrowserProfileStore {
  constructor(key = 'ssns-profile') { this.key = key; }
  async load() { try { const v = JSON.parse(localStorage.getItem(this.key)); return v && v.v === PROFILE_VERSION ? v : null; } catch { return null; } }
  async save(p) { try { localStorage.setItem(this.key, JSON.stringify(p)); } catch { /* private mode: nothing is kept */ } }
  async clear() { try { localStorage.removeItem(this.key); } catch { /* nothing saved */ } }
}

// Anonymous counter (do-luong.json): events are counted in the profile always; they are sent only when do-luong.json names an
// endpoint (empty = nothing leaves the browser) and the player has not turned counting off (p.noTrack, in the collection).
// Payload: {v, id, run, e, day, k, r, n, f}: a random browser id, a random run id, the event and a few numbers. Never a name.
// f: the run's floor (floorOf: intern | junior) on every event of a run, so the dashboard keeps the two floors apart (Lily 11/12).
// e: open (k = page) | time (n = seconds on the page) | run_start | day | kpi (k = KPI id, r = dat|truot|lam_lo)
//    | minigame (k = game id, r = grade) | buy (k = item id) | run_end (k = ending) | second_run | share
let cfg;
const config = async () => (cfg ??= await fetch('do-luong.json').then(r => r.json()).catch(() => ({})));
const anonId = p => (p.anon ||= Math.random().toString(36).slice(2) + Date.now().toString(36));
async function send(p, e, data = {}) {
  try {
    if (p.noTrack) return;
    if (!(await config()).endpoint) return;
    anonId(p);
    navigator.sendBeacon(cfg.endpoint, JSON.stringify({v: 3, id: p.anon, e, ...data}));
  } catch { /* counting must never break the game */ }
}

// What this run did since the last report: [[e, data]]. Moves p.sent forward, so each fact is reported once per run,
// whichever page (office, rented room, tea shop) saw it first. A run met for the first time after day 1 (a save from
// before the counter existed) only reports its day: what it did earlier is taken as already known.
export function pending(p, s) {
  const out = [], run = s.runId, kpis = s.kpiLog || [], games = Object.entries(s.counters?.minigames || {}), owned = s.home?.owned || {};
  let m = p.sent;
  if (m?.run !== run) {
    const old = s.day > 1;
    m = p.sent = {run, day: 0, kpi: old ? kpis.length : 0, mg: old ? games.map(([id]) => id) : [], buy: old ? {...owned} : {}};
    if (!old) out.push(['run_start', {run, day: s.day}]);
  }
  if (s.day > m.day) { m.day = s.day; out.push(['day', {run, day: s.day}]); }
  for (const k of kpis.slice(m.kpi)) out.push(['kpi', {run, day: s.day, k: k.id, r: k.ignored ? 'lam_lo' : k.ok ? 'dat' : 'truot'}]);
  m.kpi = kpis.length;
  for (const [id, grade] of games) if (!m.mg.includes(id)) { m.mg.push(id); out.push(['minigame', {run, day: s.day, k: id, r: grade}]); }
  for (const [id, n] of Object.entries(owned)) for (; (m.buy[id] || 0) < n; m.buy[id] = (m.buy[id] || 0) + 1) out.push(['buy', {run, day: s.day, k: id}]);
  const f = floorOf(s);
  return out.map(([e, d]) => [e, {...d, f}]);
}

// Seconds the page was actually in view: sent each time it is hidden (tab switched, phone locked, page left).
function timeOnPage(p) {
  let since = document.visibilityState === 'visible' ? Date.now() : 0;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') { since = Date.now(); return; }
    if (!since) return;
    const n = Math.round((Date.now() - since) / 1000); since = 0;
    if (n > 0) send(p, 'time', {k: location.pathname, n: Math.min(n, 4 * 3600)});
  });
}

// One handle per page: loads the profile, fills it from the save in hand, keeps it saved when it changes.
export async function open({badges = [], store = new BrowserProfileStore()} = {}) {
  const p = (await store.load()) || emptyProfile();
  const report = s => { const out = pending(p, s); if (out.length) store.save(p); for (const [e, d] of out) send(p, e, d); };
  send(p, 'open', {k: location.pathname}); timeOnPage(p);
  const fb = (await config()).feedback;
  return {
    p, store,
    sync(s) { if (sync(p, s, {badges})) store.save(p); report(s); },
    finish(s, endingId) { const first = !p.runs.some(r => r.id === s.runId); sync(p, s, {badges}); finish(p, s, endingId); store.save(p); report(s); if (first) send(p, 'run_end', {run: s.runId, day: s.day, k: endingId, f: floorOf(s)}); },
    // run_start | share: counted locally; share is also sent (run_start is sent by report, which knows the run id)
    track(e) {
      if (e === 'run_start') { p.counters.runsStarted++; if (p.counters.runsStarted > 1) { p.counters.secondRuns++; send(p, 'second_run'); } }
      if (e === 'share') { p.counters.shares++; send(p, 'share'); }
      store.save(p);
    },
    // live events met once per player (su-kien.json firstOpen): kept here so a new run does not bring the day back
    eventDone: id => !!p.events?.[id],
    markEvent(id, runId) { if (p.events?.[id]) return; (p.events ||= {})[id] = runId || true; store.save(p); },
    // Lịch Advent (Lily 14/12): boxes opened, by year, and the catch-up boxes opened on one real date. Apart from events:
    // "Ván mới" twice forgets events (the well comes back), never the advent boxes.
    adventOpened: year => p.advent?.[year] || [],
    adventCaught: date => (p.adventCatch?.date === date ? p.adventCatch.n : 0),
    markAdvent(year, n, date, catchUp) {
      ((p.advent ||= {})[year] ||= []).push(n);
      if (catchUp) p.adventCatch = {date, n: (p.adventCatch?.date === date ? p.adventCatch.n : 0) + 1};
      store.save(p);
    },
    // the player deletes the run in hand to start over (Lily 19/11): the events' days come back too. The collection stays.
    forgetEvents() { if (!p.events) return; delete p.events; store.save(p); },
    // the player's switch in the collection: off = nothing is sent from this browser
    setTracking(on) { p.noTrack = !on; store.save(p); },
    // the feedback box (gop-y.js) for this page; null while do-luong.json has no feedback address
    feedback(context) { return feedbackNode({endpoint: fb, id: () => { const had = p.anon; anonId(p); if (!had) store.save(p); return p.anon; }, context}); },
  };
}

/* ---------- Collection screen: the book of so.css with tabs Kết cục / Huy hiệu / Câu chuyện; what is not found yet is a "?" tile with one hint ---------- */
// Every list: [{id, key, name, line?}] built from the game data of one floor, in the order the data has them. id: the data's own id
// (its picture, its hint); key: the id in the profile (floorPrefix). Floor 1: danh-gia.json endings + early; tầng Junior:
// danh-gia-junior.json endings (the 7 an invitation brings) + forced (burnout, fired).
// s (optional): the run whose name and Giới tính fill {ten} / {anh_chi} in titles and hints
export function catalogue(rv, cards, floor = null, s = null) {
  const ns = floorPrefix(floor), it = (id, name, line) => ({id, key: ns + id, name: fillName(name, s), line: fillName(line, s)});
  const item = c => it(c.id, c.title, c.intro);
  const byType = t => cards.filter(c => c.type === t && !c.event).map(item);   // event cards have their own list
  const ofEvent = cards.filter(c => c.event).map(item);
  const others = rv.early ? Object.entries(rv.early).map(([id, e]) => ({...e, id})) : rv.forced || [];
  return [
    {kind: 'e', name: 'Kết cục', items: [...rv.endings, ...others].map(e => it(e.id, e.title, e.verdict))},
    {kind: 'b', name: 'Huy hiệu', short: 'Ở công ty', items: badgeList(rv, null, ns)},
    {kind: 'p', name: 'Chuyện ở trọ và ở công ty', items: byType('event'), short: 'Ở trọ, ở công ty', note: 'Sự kiện bất ngờ buổi tối ở phòng trọ và giữa buổi ở công ty'},
    {kind: 'p', name: 'Ngày đặc biệt', items: byType('special_day')},
    {kind: 'p', name: 'Chuyện riêng của mỗi người', short: 'Chuyện riêng', items: byType('character_event')},
    {kind: 'b', name: 'Phong cách phòng trọ', short: 'Phòng trọ', items: badgeList(rv, 'phong_cach', ns)},   // Lily 18/11: a whole room style bought in Chợ Trọ
    {kind: 'p', name: 'Chuyện trong event', short: 'Event', items: ofEvent, note: 'Chỉ gặp khi event đang diễn ra (su-kien.json)'},   // Lily 19/11: Giếng thần
    {kind: 'b', name: 'Huy hiệu event', short: 'Event', items: badgeList(rv, 'su_kien', ns)},
  ];
}
// badges of one group (danh-gia.json badges[].group; null = the work badges anh Tuấn reads)
const badgeList = (rv, group, ns = '') => Object.entries(rv.badges).filter(([, b]) => (b.group || null) === group).map(([id, b]) => ({id, key: ns + id, name: b.name, line: b.line}));
// [got, total] over every badge list, for the end screen and the share card
export const badgeCount = (p, cat) => counts(p, cat.filter(sec => sec.kind === 'b')).reduce((a, [g, t]) => [a[0] + g, a[1] + t], [0, 0]);
const has = (p, kind, key) => kind === 'e' ? (p.endings[key] || 0) > 0 : kind === 'b' ? p.badges.includes(key) : p.played.includes(key);
export const counts = (p, cat) => cat.map(sec => [sec.items.filter(i => has(p, sec.kind, i.key)).length, sec.items.length]);
// [got, total] of the endings an invitation brings on an upper floor (danh-gia-junior.json endings): "Đã phá giải 3/7"
export const offerEndingsGot = (p, rv, floor) => [rv.endings.filter(e => has(p, 'e', floorPrefix(floor) + e.id)).length, rv.endings.length];

let cssDone = false;
function css() {
  if (cssDone) return; cssDone = true;
  const st = document.createElement('style');
  st.textContent = `.book .page.more-tab{grid-template-rows:auto 1fr}
.book .more{grid-column:1/-1;display:grid;gap:12px;align-content:start}
.book .more .track{display:flex;gap:10px;align-items:flex-start;font-size:var(--fs-14);line-height:1.4;cursor:pointer}
.book .more .track input{margin:2px 0 0;width:18px;height:18px;flex:none}
.book .more .gy{margin-top:0}
.gift{background:#fce6b6;display:grid;place-items:center;padding:24px 16px}
.gift .box{width:min(520px,100%);display:grid;gap:14px;justify-items:start}
.gift h1{font-size:clamp(30px,6vw,44px)}
.gift .lead{font-size:var(--fs-16);line-height:1.5}
.gift .g-card{width:100%;box-sizing:border-box;background:var(--paper);border:2px solid var(--ink);border-radius:16px;box-shadow:0 3px 0 var(--ink);padding:12px 14px;display:grid;gap:8px;justify-items:start}
.gift .g-card b{font:800 var(--fs-20) var(--font-display)}
.gift .g-card span{font-size:var(--fs-14);line-height:1.45}
.gift .g-card select{font:600 14px var(--font-body);padding:3px 6px;border:2px solid var(--ink);border-radius:8px;background:var(--paper)}
.gift .g-card .op-big{min-height:44px;font-size:var(--fs-16);padding:2px 20px}`;
  document.head.appendChild(st);
}
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// The book (so.css, same as Chợ Trọ): three tabs, a progress line, sticker tiles, and one detail line for the tile you tap.
// Found first, then the empty slots; a hint shows only when you tap an empty slot. runId (this run) puts "Mới" on what this run opened first.
const TABS = [{kind: 'e', name: 'Kết cục', secs: [0]}, {kind: 'b', name: 'Huy hiệu', secs: [1, 5, 7]}, {kind: 'p', name: 'Câu chuyện', secs: [2, 3, 4, 6]}];
// The last tab, "Góp ý" (only with h, the handle from open()): the counting switch and the feedback box (gop-y.js). context(): see gop-y.js.
function moreNode(p, h, context) {
  const more = mk('div', 'more'), row = mk('label', 'track'), box = mk('input'); box.type = 'checkbox'; box.checked = !p.noTrack;
  box.onchange = () => h.setTracking(box.checked);
  row.append(box, mk('span', null, 'Cho game đếm lượt chơi ẩn danh (không tên, không IP) để làm game hay hơn.'));
  const fb = h.feedback(context); if (fb) fb.open = true;
  more.append(row, ...(fb ? [fb] : []));
  return more;
}
// wrap: the page's empty, hidden <div class="cat-wrap">. The book closes with × or Escape; the page reads wrap.hidden to pause the game meanwhile.
// floor: the run's floor; the book shows that floor's collection (an upper floor names itself in the title).
export function openCollection(wrap, p, rv, cards, runId = null, h = null, context, floor = null, s = null) {
  css();
  const tabList = h ? [...TABS, {name: 'Góp ý', more: true}] : TABS;
  let more = null;   // built once, so a half-written note survives switching tabs
  const cat = catalogue(rv, cards, floor, s), isNew = (k, key) => runId && p.seen[keyOf(k, key)] === runId;
  const hints = {...Object.fromEntries(rv.endings.filter(e => e.hint).map(e => [e.id, e.hint])), ...rv.collection?.hints};   // tầng Junior: each ending carries its hint
  const st = {tab: 0, sec: -1, sel: null};   // sec -1 = every list of the tab
  const book = mk('div', 'book'), tabs = mk('nav', 'tabs'), page = mk('div', 'page card'), x = mk('button', 'x', '×');
  const prog = mk('div', 'prog'), chips = mk('div', 'cats text'), grid = mk('div', 'grid'), detail = mk('div', 'detail');
  book.setAttribute('role', 'dialog'); book.setAttribute('aria-modal', 'true'); book.setAttribute('aria-label', 'Bộ sưu tập');
  tabs.setAttribute('role', 'tablist'); x.setAttribute('aria-label', 'Đóng'); chips.setAttribute('role', 'group');
  const head = mk('header'); head.append(mk('h2', null, 'Bộ sưu tập'), mk('p', null, (floorPrefix(floor) ? `Tầng ${FLOOR_FILES[floor].rank}. ` : '') + 'Mở thêm qua mỗi ván chơi. Ván mới không làm mất.'));   // an upper floor names itself under the title
  page.append(x, head, prog, chips, grid, detail); book.append(tabs, page); wrap.replaceChildren(book);
  const all = counts(p, cat).reduce((a, [g, t]) => [a[0] + g, a[1] + t], [0, 0]);
  const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };   // on the document: a re-render can drop the focus to <body>
  const close = () => { wrap.hidden = true; wrap.replaceChildren(); document.removeEventListener('keydown', onKey, true); };
  x.onclick = close; document.addEventListener('keydown', onKey, true);

  function render() {
    const tab = tabList[st.tab];
    tabs.replaceChildren(...tabList.map((t, i) => { const b = mk('button', 'tab', t.name); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === st.tab); b.onclick = () => { Object.assign(st, {tab: i, sec: -1, sel: null}); render(); }; return b; }));
    prog.hidden = detail.hidden = !!tab.more; page.classList.toggle('more-tab', !!tab.more);
    if (tab.more) { page.classList.add('no-cats'); chips.hidden = true; grid.replaceChildren(more ??= moreNode(p, h, context)); return; }
    const secs = tab.secs.map(i => cat[i]).filter(sec => sec.items.length);   // a list with nothing in it (no event yet) stays out
    // progress: this tab, and the whole collection
    const [g, t] = counts(p, secs).reduce((a, [g, t]) => [a[0] + g, a[1] + t], [0, 0]), lbl = mk('div', 'lbl'), bar = mk('div', 'bar'), fill = mk('i');
    const half = (k, v) => { const s = mk('span', null, k + ': '); s.appendChild(mk('b', null, v)); return s; };
    lbl.append(half(tab.name, `${g}/${t}`), half('Cả bộ', `${all[0]}/${all[1]}`)); fill.style.width = (t ? 100 * g / t : 0) + '%'; bar.appendChild(fill); prog.replaceChildren(lbl, bar);
    // chips only where a tab holds several lists
    page.classList.toggle('no-cats', secs.length < 2); chips.hidden = secs.length < 2;
    chips.replaceChildren(...(secs.length < 2 ? [] : [{name: 'Tất cả'}, ...secs].map((s, i) => {
      const b = mk('button', null, (s.short || s.name) + ' '); b.setAttribute('aria-pressed', st.sec === i - 1);
      if (s.items) { const [sg, stt] = counts(p, [s])[0]; b.appendChild(mk('small', null, `${sg}/${stt}`)); }
      b.onclick = () => { Object.assign(st, {sec: i - 1, sel: null}); render(); }; return b; })));
    // tiles: found first (in data order), then the empty slots
    const items = (st.sec < 0 ? secs : [secs[st.sec]]).flatMap(s => s.items.map(i => ({...i, kind: s.kind, on: has(p, s.kind, i.key)})));
    items.sort((a, b) => b.on - a.on);
    grid.replaceChildren(...items.map(it => {
      const b = mk('button', 'tile ' + (it.on ? 'got' : 'off') + (st.sel === it.id ? ' sel' : ''));
      b.setAttribute('aria-label', it.on ? it.name : 'Chưa mở');
      if (it.on && isNew(it.kind, it.key)) b.appendChild(mk('span', 'pin new', 'Mới'));
      const pic = mk('span', 'pic', it.on ? null : '?'); if (it.on) pic.innerHTML = iconSvg(it.id, it.kind);
      b.append(pic, mk('span', 'nm', it.on ? it.name : '???'));
      b.onclick = () => { st.sel = it.id; render(); grid.querySelector('.sel')?.focus(); };
      return b;
    }));
    // detail: the line of what you found, or the hint for an empty slot
    const it = items.find(i => i.id === st.sel), box = mk('div');
    if (!it) detail.replaceChildren(mk('p', 'hint-line', 'Bấm một ô để xem chi tiết.'));
    else if (it.on) { box.append(mk('b', null, it.name), mk('span', null, it.line || '')); detail.replaceChildren(box); }
    else { box.append(mk('b', null, 'Chưa mở'), mk('span', 'lock', hints[it.id] ? 'Gợi ý: ' + hints[it.id] : 'Chơi thêm vài ván, biết đâu lại gặp.')); detail.replaceChildren(box); }
  }
  render(); wrap.hidden = false; x.focus();
}
// one line for the end screen: "Ván này bạn mở thêm 1 kết cục, 3 huy hiệu. Tổng: 2/9 kết cục, 9/18 huy hiệu."
export function summaryLine(p, rv, cards, s) {
  const n = newThisRun(p, s), cat = catalogue(rv, cards, floorOf(s)), e = counts(p, cat)[0], b = badgeCount(p, cat);
  const listed = new Set(cat.filter(x => x.kind === 'p').flatMap(x => x.items.map(i => i.key))); n.played = n.played.filter(id => listed.has(id));   // only events, special days, character events count
  const bits = [n.endings.length && `${n.endings.length} kết cục`, n.badges.length && `${n.badges.length} huy hiệu`, n.played.length && `${n.played.length} chuyện`].filter(Boolean);
  return (bits.length ? `Ván này bạn mở thêm ${bits.join(', ')}. ` : 'Ván này không mở thêm gì mới. ') + `Tổng: ${e[0]}/${e[1]} kết cục, ${b[0]}/${b[1]} huy hiệu.`;
}

/* ---------- Gifts for the next run (than-thiet.json gifts): which ones this profile has earned, and the screen to pick one ---------- */
// needs: {best: n} someone you were once this close to | {ending: id} reached that ending | {ever: [facts]} any of these happened (burnout, lowPin)
export function unlockedGifts(p, gifts) {
  const out = [];
  for (const g of gifts) {
    const n = g.needs || {}; let npcs = null, ok = true;
    if (n.best != null) { npcs = Object.keys(p.best).filter(k => p.best[k] >= n.best); ok = npcs.length > 0; }
    else if (n.ending) ok = (p.endings[n.ending] || 0) > 0;
    else if (n.ever) ok = n.ever.some(k => p.ever[k]);
    if (ok) out.push({...g, npcs});
  }
  return out;
}
// full-screen choice before the prologue; resolves {id, npc} or null (no gift)
export function giftScreen(texts, gifts, npcName) {
  css();
  return new Promise(done => {
    const root = mk('div', 'op-screen gift'), box = mk('div', 'box');
    box.append(mk('div', 'op-tag', texts.eyebrow), mk('h1', null, texts.title), mk('p', 'lead', texts.lead));
    const none = () => { root.remove(); done(null); };
    for (const g of gifts) {
      const card = mk('div', 'g-card'); card.append(mk('b', null, g.name), mk('span', null, g.line));
      let sel = null;
      if (g.npcs) { sel = mk('select'); for (const n of g.npcs) sel.appendChild(Object.assign(mk('option', null, npcName[n] || n), {value: n})); const row = mk('label', null, texts.pickNpc + ' '); row.appendChild(sel); card.appendChild(row); }
      const take = mk('button', 'op-big', 'Mang theo'); take.onclick = () => { root.remove(); done({id: g.id, npc: sel ? sel.value : null}); };
      card.appendChild(take); box.appendChild(card);
    }
    const skip = mk('button', 'op-soft', texts.none); skip.onclick = none; box.appendChild(skip);
    root.appendChild(box); document.body.appendChild(root); root.querySelector('button')?.focus();
  });
}
