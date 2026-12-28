// Game engine for "Sống sót nơi công sở": floor 1 (tầng Intern, 40-day probation) and floor 2 (tầng Junior, no day 40).
// Pure logic: no DOM, no 3D. The pages (tang-intern.html, ...) render it; tests run it in Node.
// Content lives in data files (cards.json, handbook.json; tầng Junior: cards-junior.json, nhip-choi-junior.json,
// danh-gia-junior.json, handbook-junior.json). Adding a card never touches this file.
// One engine for both floors (Plan story tầng Junior: "xây thêm tầng trên cùng một cái móng"): a floor's rules come from its data
// files (useRhythm, useReview); a run's floor is s.floor (floorOf). Every Junior rule is optional, so floor 1 plays exactly as before.

export const SAVE_VERSION = 1;
export const TOTAL_DAYS = 40;
export const STATS = ['xp', 'pin', 'ut', 'qh'];
export const STAT_NAME = {xp: 'XP', pin: 'Pin', ut: 'Uy tín', qh: 'Quan hệ'};
const START = {xp: 0, pin: 80, ut: 30, qh: 30};
const CAP = {xp: 150, pin: 100, ut: 100, qh: 100};
export const JUNIOR_XP = 100;
export const CLOSE_START = 20, CLOSE_UNLOCK = 40;
export const NPC_IDS = ['tuan', 'hang', 'linh', 'minh', 'tung', 'mai', 'coba'];
export const NPC_NAME = {tuan: 'Anh Tuấn', hang: 'Chị Hằng', linh: 'Chị Linh', minh: 'Anh Minh', tung: 'Anh Tùng', mai: 'Chị Mai', coba: 'Cô Ba', client: 'Khách hàng',
  sep_tong: 'Sếp tổng', chu_tro: 'Chủ trọ', shipper: 'Anh shipper', hang_xom: 'Hàng xóm',
  vy: 'Chị Vy', na: 'Na', khoa: 'Khoa', thao: 'Chị Thảo', hien: 'Chị Hiền'};   // tầng Junior (nhip-choi-junior.json npcs)
// people who only appear in staged events (no closeness, no card of their own); their looks live in world.js NPC_LOOKS
export const EXTRA_PEOPLE = ['sep_tong', 'chu_tro', 'shipper', 'hang_xom', 'ong_gia_noel'];
export const SENIORS = ['hang', 'linh', 'minh', 'tung'];
export const VISITORS = [...SENIORS, 'mai', 'tuan'];   // who can come to the rented room (type 'visit' cards)
export const ROOM_IDS = ['lobby', 'intern', 'boss', 'canteen', 'meeting'];
// places outside tầng 1 with their own page; a card with sceneAt plays its choices there and opens the place for good (Lily 14/11)
export const PLACES = {trasua: 'tra-sua.html'};
const WEEKDAY = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const WEEKEND_CARD_CHANCE = 1 / 3;
export const WAKE_PIN = 5; // sleeping restores a little Pin every morning (Lily 14/11)
// evenings at the rented room: study cards + boss/client messages (Lily 14/11: more XP events at home); nhip-choi.json events.night overrides (Lily 15/11: 2/3)
let NIGHT_CARD_CHANCE = 1 / 2;

/* ---------- Calendar: day 1 is a Monday, day 40 a Friday ---------- */
export const weekday = day => (day - 1) % 7;               // 0 = Monday
export const weekdayName = day => WEEKDAY[weekday(day)];
export const isWeekend = day => weekday(day) >= 5;
// tầng Junior: phases from nhip-choi-junior.json (phase 4 has no end: the run goes on until an ending)
export const phaseOf = day => (RH.phases ? RH.phases.find(p => p.to == null || day <= p.to).phase : day <= 12 ? 1 : day <= 26 ? 2 : 3);
const nextWorkday = day => { while (isWeekend(day)) day++; return day; };

/* ---------- Mini-game library: content and scoring live in minigames.json ---------- */
// Each page loads minigames.json and calls useMinigames(data) once, before startMorning/nextDay.
// A day listed in data.days is a milestone: that morning draws one game whose own `days` include it (by weight,
// games not yet played this run first) instead of a card. The page plays it and reports a grade.
let MG = {days: [], games: [], grades: [['xuat_sac', 'Xuất sắc'], ['dat', 'Đạt'], ['truot', 'Trượt']]};
export function useMinigames(data) { if (data) MG = {...MG, ...data}; }
export const minigameGrades = () => MG.grades;
// tầng Junior: every n days from firstDay (nhip-choi-junior.json minigames) instead of a fixed list
export const isMinigameDay = day => MG.days.includes(day) || (!!RH.minigames?.every && day >= RH.minigames.firstDay && (day - RH.minigames.firstDay) % RH.minigames.every === 0);
export const minigameList = () => MG.games;
export const minigameById = id => MG.games.find(g => g.id === id) || null;
export const todaysMinigame = s => (s.today.minigame ? minigameById(s.today.minigame) : null);
export function drawMinigame(s, rng = Math.random) {
  if (!isMinigameDay(s.day)) return null;
  // floor 1: a game whose own `days` list today; tầng Junior: any game marked "floor": "junior" (its days come from nhip-choi-junior.json)
  const onFloor = g => (floorOf(s) === 'intern' ? !g.floor && (g.days || []).includes(s.day) : g.floor === floorOf(s));
  const fits = MG.games.filter(g => onFloor(g) && (g.weight ?? 1) > 0 && requiresOk(s, g.requires));
  const fresh = fits.filter(g => !(g.id in s.counters.minigames));
  return weighted(fresh.length ? fresh : fits, rng);
}
// score -> grade: the first grade whose threshold the score reaches; the last grade (Trượt) catches the rest
export function gradeOf(game, score) {
  for (const [g] of MG.grades) if (game.thresholds?.[g] != null && score >= game.thresholds[g]) return g;
  return MG.grades.at(-1)[0];
}

/* ---------- Play rhythm (Lily 15/11): staged events, special days, weekly KPI. Content and odds live in nhip-choi.json ---------- */
// Each page loads nhip-choi.json and calls useRhythm(data) once, like useMinigames. Without it: no midday events, no special days, no KPI.
// nhip-choi-junior.json also brings the floor's start stats, people, phases and afternoon actions (start, npcs, closeStart, phases, actions).
let RH = {events: {midday: 0}, specialDays: {weeks: [], chance: 0}, kpi: {weeks: [], pool: []}};
export function useRhythm(data) { if (!data) return; RH = {...RH, ...data}; if (data.events?.night != null) NIGHT_CARD_CHANCE = data.events.night; }
export const rhythm = () => RH;
// weeks with a KPI / a maybe-special day: a list (floor 1) or every week from fromWeek on (tầng Junior)
const kpiWeek = n => (RH.kpi.weeks || []).includes(n) || (RH.kpi.fromWeek != null && n >= RH.kpi.fromWeek);
const specialWeek = n => (RH.specialDays.weeks || []).includes(n) || (RH.specialDays.fromWeek != null && n >= RH.specialDays.fromWeek);

/* ---------- Endings that come as an invitation (danh-gia-junior.json, tầng Junior). Floor 1 never calls useReview ---------- */
// The page loads danh-gia-junior.json + handbook-junior.json and calls useReview(rv, handbook) once. Without it: no invitations, no Na, no dismissal chain.
let RV = null, HB = null;
export function useReview(rv, handbook = null) { RV = rv || null; HB = handbook; }
export const reviewData = () => RV;

/* ---------- Live events on real dates (su-kien.json, Lily 19/11): on from 00:00 of `from` to the end of `to`, the player's clock ---------- */
// Each page loads su-kien.json and calls useEvents(data, today?, {floor, items}) once. Without it (the simulator): no event, the game is as before.
// today: 'YYYY-MM-DD' to try another date (the page passes ?ngay=...); left out = the device's date when asked.
// floor: the run's floor ('intern' | 'junior'); an event runs on the floors in its `floors` (left out = tầng Intern only, like Giếng thần).
// items: noi-that.json's items, only to name a furniture gift (giftTables) on a page that does not run the room (the office).
// rooms: every room of the floor (cards*.json rooms.ids; left out = ROOM_IDS, tầng Intern). Lily 28/12: a run sees no event until all of
// them are open (tầng Intern from MO_MEETING day 10, tầng Junior from MO_1V1 day 10), so the map is learnt first; see floorAllOpen.
// `yearly` (Lily 14/12, Mùa lễ cuối năm): from/to are 'MM-DD' and the event comes back every year ("12-20" to "01-05" spans the new year).
// A card or mini-game with `event` only shows while that event is on; a card with `deck` only on a special day whose rules.deck names it.
let EV = {events: []}, TODAY = null, EV_FLOOR = 'intern', EV_ITEMS = [], EV_ROOMS = ROOM_IDS;
export function useEvents(data, today = null, {floor = null, items = null, rooms = null} = {}) {
  if (data) EV = {...EV, ...data}; TODAY = /^\d{4}-\d{2}-\d{2}$/.test(today || '') ? today : null;
  EV_FLOOR = floor || 'intern'; if (items) EV_ITEMS = items; EV_ROOMS = rooms || ROOM_IDS;
}
const isoToday = () => { if (TODAY) return TODAY; const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
export const eventById = id => EV.events.find(e => e.id === id) || null;
const onFloor = e => (e.floors || ['intern']).includes(EV_FLOOR);
const inDates = (e, t) => { if (!e.yearly) return t >= e.from && t <= e.to;
  const md = t.slice(5); return e.from <= e.to ? md >= e.from && md <= e.to : md >= e.from || md <= e.to; };
// eventOn: the event's dates and floors only (the calendar). What a run sees also needs floorAllOpen: use liveEvents(s) / eventOk.
export const eventOn = id => { const e = eventById(id); return !!e && onFloor(e) && inDates(e, isoToday()); };
// every room of the floor is open for good (s.rooms; a day's rules.openRooms does not count). A save with no rooms list had every room open.
export const floorAllOpen = s => !s.rooms || EV_ROOMS.every(r => s.rooms.includes(r));
export const liveEvents = s => (floorAllOpen(s) ? EV.events.filter(e => eventOn(e.id)) : []);
// Tiệc tất niên (Lily 15/12): firstOpenFrom ('MM-DD' for a yearly event, else 'YYYY-MM-DD') is the first day its firstOpen day is offered
export const firstOpenReady = e => !e.firstOpenFrom || inDates({...e, from: e.firstOpenFrom}, isoToday());
// what the profile remembers as "met" (ho-so.js events): a yearly event once a year (mua_le:2026, its season's first year), any other once ever
export function eventKey(id) {
  const e = eventById(id), t = isoToday(); if (!e?.yearly) return id;
  const y = +t.slice(0, 4); return `${id}:${e.from > e.to && t.slice(5) <= e.to ? y - 1 : y}`;
}
const eventOk = (s, c) => !c.event || (eventOn(c.event) && floorAllOpen(s));
// shards (event.shards): one may turn up each ordinary working morning; enough of them = the event's mini-game, once per run.
// The well day (rules.shard) gives wellDay [min, max] of them, and comes back the next morning until all are found (wellReturns, Lily 19/11).
const eventState = (s, id) => ((s.events ||= {})[id] ||= {shards: 0});
function rollShards(s, cards, rng) {
  const well = rulesToday(s, cards).shard;                          // the well day: it sits outside the calendar, any morning
  if (!well && !ordinaryDay(s, cards, s.day)) return;
  for (const e of liveEvents(s)) {
    const sh = e.shards, st = eventState(s, e.id); if (!sh || st.shards >= sh.count) continue;
    if (!well && rng() >= sh.chance) continue;
    const [lo, hi] = sh.wellDay || [1, 1], n = well ? lo + Math.floor(rng() * (hi - lo + 1)) : 1;
    for (let k = 0; k < n && st.shards < sh.count; k++) {
      st.shards += 1; s.today.shard = e.id;
      say(s, `${sh.name} ${st.shards}/${sh.count}: ${sh.lines[Math.floor(rng() * sh.lines.length)]}`);
    }
    if (st.shards >= sh.count) say(s, sh.full);
  }
}
// today is a well day and its event still misses shards: Tan làm brings the player back to 2005 the next morning (Lily 19/11, option C).
// The held real day keeps waiting; it comes once every shard is found, or once the event is over.
export function wellReturns(s, cards) {
  const c = s.today?.extra && cardById(cards, s.today.specialId), e = c?.rules?.shard && eventById(c.event);
  return !!(e?.shards && eventOn(e.id) && (s.events?.[e.id]?.shards || 0) < e.shards.count);
}
// HUD line, same on every map: "Event Giếng thần · đến hết 1/12 · Mảnh báo cáo 2/5"
export function eventLines(s) {
  return liveEvents(s).map(e => { const sh = e.shards, st = s.events?.[e.id];
    const tail = !sh ? '' : st?.game ? ` · ${sh.name}: đã ghép` : ` · ${sh.name} ${Math.min(st?.shards || 0, sh.count)}/${sh.count}`;
    return e.hud + tail; });
}
// the mini-game waiting this morning: shards complete, not played yet (it stays playable if the event ended the same week)
export function eventGameToPlay(s) {
  if (s.part !== 'morning' || s.today.extra) return null;            // shards completed on the well day: the game waits for the next morning
  for (const e of EV.events) { const sh = e.shards, st = s.events?.[e.id];
    if (sh && st && st.shards >= sh.count && !st.game) { const game = minigameById(sh.game); if (game) return {event: e, game}; } }
  return null;
}
export function playEventGame(s, eventId, result, extras = []) {
  const e = eventById(eventId), st = eventState(s, eventId), game = minigameById(e.shards.game);
  const got = gameEffects(s, game, result, extras); st.game = result;
  if ((e.shards.badgeAt || []).includes(result)) addFlag(s, e.shards.badge);
  if (game.lines?.[result]) s.today.notes.push(game.lines[result]);
  return got;
}
/* ---------- Gifts (su-kien.json giftTables, Lily 14/12: Mùa lễ cuối năm) ----------
   One roll from an event's table: Ông già Noel now; Lịch Advent and the year-end lucky draw use the same tables later.
   table = {intro, items: [entry]}; entry kinds: money {amount: n | [lo, hi], a multiple of 10} into the room's wallet;
   stat {stat, amount, line}; item {from: [noi-that ids], else: entry}: one not owned yet, sent home (all owned: else);
   joke {line, stat?, amount?}. w = weight (default 1). The page shows `line`; `got` joins the choice's stat chips. */
export const GIFT_KINDS = ['money', 'stat', 'item', 'joke'];
const itemName = id => (itemById(id) || EV_ITEMS.find(i => i.id === id))?.name || id;
// before mẹ's gift (a new run, the room not visited yet) the wallet is null: the money waits in home.early, ensureHome adds it
function addMoney(s, n) { const h = (s.home ||= {wallet: null}); if (h.wallet == null) h.early = (h.early || 0) + n; else h.wallet += n; }
function giveGift(s, g, rng) {
  if (g.kind === 'money') { const [lo, hi = lo] = [g.amount].flat(), n = lo + 10 * Math.floor(rng() * ((hi - lo) / 10 + 1)); addMoney(s, n); return {line: `${n} nghìn, bỏ ngay vào ví.`, got: {}}; }
  if (g.kind === 'item') {
    const owned = ((s.home ||= {wallet: null}).owned ||= {}), left = g.from.filter(id => !owned[id]);
    if (!left.length) return g.else ? giveGift(s, g.else, rng) : null;
    const id = left[Math.floor(rng() * left.length)]; owned[id] = 1;
    return {line: `${itemName(id)}. Đã gửi về phòng trọ.`, got: {}, item: id};
  }
  return {line: g.line, got: g.stat ? applyEffects(s, {[g.stat]: g.amount}) : {}};   // stat, joke
}
export function rollGift(s, eventId, tableId, rng = Math.random) {
  const t = eventById(eventId)?.giftTables?.[tableId]; if (!t) return null;
  const g = weighted(t.items.map(x => ({...x, weight: x.w ?? 1})), rng), r = g && giveGift(s, g, rng);
  return r ? {...r, line: `${t.intro}: ${r.line}`} : null;
}
/* ---------- Lịch Advent (su-kien.json advent, Lily 14/12): a board of `days` boxes, one a real day from the event's first day ----------
   Kept in the player's profile (ho-so.js advent), not in the run: a new run never opens a box again. The page passes what the profile has:
   opened = box numbers opened this year, caught = catch-up boxes opened today (real date). A past box not opened yet can still be opened,
   at most catchUp a real day (today's box does not count); after the last box's day nothing more opens. The gift goes to the run in hand. */
export const adventEvent = s => liveEvents(s).find(e => e.advent) || null;
const dayIndex = e => { const t = isoToday(), from = e.yearly ? `${t.slice(0, 4)}-${e.from}` : e.from;
  return Math.round((Date.parse(t) - Date.parse(from)) / 864e5) + 1; };       // both dates are UTC midnights: whole days
export const adventToday = isoToday;
// every box: open | today | catch (a past one, openable now) | wait (a past one, the day's catch-ups are used) | missed (the board is over) | locked (to come)
export function adventBoard(s, opened = [], caught = 0) {
  const e = adventEvent(s); if (!e) return null;
  const a = e.advent, today = dayIndex(e), over = today > a.days, left = Math.max(0, a.catchUp - caught);
  const boxes = Array.from({length: a.days}, (_, i) => { const n = i + 1;
    const state = opened.includes(n) ? 'open' : n === today ? 'today' : n > today ? 'locked' : over ? 'missed' : left > 0 ? 'catch' : 'wait';
    return {n, state, last: n === a.days}; });
  return {event: e, today: Math.min(today, a.days), over, catchLeft: over ? 0 : left, boxes, ready: boxes.filter(b => b.state === 'today' || b.state === 'catch').length};
}
// open box n: {n, catchUp, line, got} or null when it cannot be opened now
export function openAdvent(s, n, opened = [], caught = 0, rng = Math.random) {
  const b = adventBoard(s, opened, caught), box = b?.boxes[n - 1];
  if (!box || !['today', 'catch'].includes(box.state)) return null;
  const a = b.event.advent, g = box.last ? giveGift(s, a.last, rng) : null;
  const r = g ? {...g, line: `${a.lastIntro}: ${g.line}`} : rollGift(s, b.event.id, a.gifts, rng);
  return r && {...r, n, catchUp: box.state === 'catch'};
}
export function validateEvents(data, cardData, mgData) {
  const problems = [], flags = cardData?.flagsBadges || [], ids = new Set(), FLOORS = Object.keys(FLOOR_FILES);
  for (const e of data.events || []) {
    if (!e.id || ids.has(e.id)) problems.push(`event "${e.id}" thiếu id hoặc trùng`); ids.add(e.id);
    const day = e.yearly ? /^\d{2}-\d{2}$/ : /^\d{4}-\d{2}-\d{2}$/;
    if (!day.test(e.from || '') || !day.test(e.to || '') || (!e.yearly && e.from > e.to)) problems.push(`${e.id}: from/to phải là ${e.yearly ? 'MM-DD (yearly)' : 'YYYY-MM-DD và from ≤ to'}`);
    if (e.floors && (!e.floors.length || !e.floors.every(f => FLOORS.includes(f)))) problems.push(`${e.id}: floors chỉ gồm ${FLOORS.join(', ')}`);
    if (e.midday && !(e.midday.chance >= 0 && e.midday.chance <= 1)) problems.push(`${e.id}: midday.chance phải từ 0 đến 1`);
    for (const [t, tb] of Object.entries(e.giftTables || {})) {
      if (!tb.intro || !(tb.items || []).length) problems.push(`${e.id}: giftTables.${t} cần intro và items`);
      for (const g of (tb.items || []).flatMap(g => [g, ...(g.else ? [g.else] : [])])) {
        if (!GIFT_KINDS.includes(g.kind)) { problems.push(`${e.id}: quà loại "${g.kind}" lạ ở ${t}`); continue; }
        if (g.kind === 'money' && ![g.amount].flat().every(n => n > 0 && n % 10 === 0)) problems.push(`${e.id}: quà tiền ở ${t} cần amount là bội số của 10`);
        if ((g.kind === 'stat' || g.kind === 'joke') && !g.line) problems.push(`${e.id}: quà ${g.kind} ở ${t} cần line`);
        if ((g.kind === 'stat' || g.stat) && !STATS.includes(g.stat)) problems.push(`${e.id}: quà ở ${t} có stat "${g.stat}" lạ`);
        if (g.kind === 'item' && (!(g.from || []).length || (EV_ITEMS.length && !g.from.every(id => EV_ITEMS.some(i => i.id === id))))) problems.push(`${e.id}: quà đồ ở ${t} cần from là id món trong noi-that.json`);
      }
    }
    const a = e.advent;
    if (a && (!(a.days > 0) || !(a.catchUp >= 0) || !e.giftTables?.[a.gifts] || !a.last || !GIFT_KINDS.includes(a.last.kind) || !a.lastIntro)) problems.push(`${e.id}: advent cần days, catchUp, gifts (tên bảng trong giftTables), last (một món quà) và lastIntro`);
    if (e.firstOpenFrom && (!e.firstOpen || !day.test(e.firstOpenFrom) || !inDates(e, (e.yearly ? '2000-' : '') + e.firstOpenFrom))) problems.push(`${e.id}: firstOpenFrom cần firstOpen và là một ngày trong event`);
    const st = e.stars;
    const groups = Object.keys(st?.groups || {}), acts = Object.keys(actionList());
    if (st && (!st.badge || !st.intro || !(st.lowPin >= 0) || groups.length < 2 || ![...groups, 'tie', 'pin'].every(k => st.titles?.[k]?.title && st.titles[k].line))) problems.push(`${e.id}: stars cần badge, intro, lowPin, groups (ít nhất 2) và titles cho mỗi nhóm, tie, pin (title, line)`);
    if (st && onFloor(e) && !acts.every(a => groups.some(g => st.groups[g].includes(a)))) problems.push(`${e.id}: stars.groups chưa có việc ${acts.filter(a => !groups.some(g => st.groups[g].includes(a))).join(', ')} của tầng này`);
    if (st && cardData && !flags.includes(st.badge)) problems.push(`${e.id}: huy hiệu "${st.badge}" chưa có trong flagsBadges`);
    if (!onFloor(e)) continue;                                       // what follows needs this floor's cards (Giếng thần: tầng Intern only)
    if (e.firstOpen && cardData && !cardData.cards.some(c => c.id === e.firstOpen && isSpecialDay(c) && c.event === e.id)) problems.push(`${e.id}: firstOpen "${e.firstOpen}" phải là lá special_day có event "${e.id}"`);
    const sh = e.shards; if (!sh) continue;
    if (!(sh.count > 0) || !(sh.chance >= 0 && sh.chance <= 1) || !(sh.lines || []).length) problems.push(`${e.id}: shards cần count > 0, chance 0–1, lines`);
    if (mgData && !(mgData.games || []).some(g => g.id === sh.game)) problems.push(`${e.id}: mini-game "${sh.game}" không có trong minigames.json`);
    if (cardData && !flags.includes(sh.badge)) problems.push(`${e.id}: huy hiệu "${sh.badge}" chưa có trong flagsBadges của cards.json`);
  }
  for (const c of cardData?.cards || []) {
    if (c.event && !ids.has(c.event)) problems.push(`${c.id}: event "${c.event}" không có trong su-kien.json`);
    if (c.rules?.star && !eventById(c.event)?.stars) problems.push(`${c.id}: rules.star cần stars trong event "${c.event}"`);
    for (const ch of c.choices || []) if (ch.gift && !eventById(c.event)?.giftTables?.[ch.gift]) problems.push(`${c.id}: gift "${ch.gift}" không có trong giftTables của event "${c.event}"`);
  }
  return problems;
}
// su-kien-la.json (Lily 14/12): event cards both floors read. They name only people met on both floors and no room, so one card plays anywhere.
// A stage (tầng Intern's staged scene) is kept; on a map without that spot the card opens in the centred modal, as tầng Junior's midday events do.
export const SHARED_PEOPLE = ['tung', 'linh', 'mai', 'coba'];
export function validateSharedCards(data) {
  const problems = [];
  for (const c of data.cards || []) {
    if (!c.event) problems.push(`${c.id}: lá trong su-kien-la.json phải có event`);
    if (c.room) problems.push(`${c.id}: lá chung không ghi room (mỗi tầng có phòng riêng)`);
    for (const n of [c.npc, ...(c.stage?.people || [])].filter(Boolean)) if (!SHARED_PEOPLE.includes(n)) problems.push(`${c.id}: "${n}" không có ở cả hai tầng (chỉ ${SHARED_PEOPLE.join(', ')})`);
    for (const ch of c.choices || []) for (const n of [ch.qhTarget, ...Object.keys(ch.close || {})].filter(Boolean)) if (!SHARED_PEOPLE.includes(n)) problems.push(`${c.id}: "${n}" không có ở cả hai tầng`);
    for (const [f, o] of Object.entries(c.stage?.floors || {})) if (!FLOOR_FILES[f] || !o.spot) problems.push(`${c.id}: stage.floors.${f} cần tầng có thật (${Object.keys(FLOOR_FILES).join(', ')}) và spot`);   // that floor's own spot and people
    if (c.stage?.visitor && !EXTRA_PEOPLE.includes(c.stage.visitor.who)) problems.push(`${c.id}: stage.visitor.who "${c.stage.visitor.who}" phải là người trong EXTRA_PEOPLE`);
  }
  return problems;
}
// the floor's cards plus the shared event cards (su-kien-la.json): what every page that draws or lists cards uses
export const withSharedCards = (data, shared) => (shared ? {...data, cards: [...data.cards, ...(shared.cards || [])]} : data);

/* ---------- Closeness perks (than-thiet.json): two per person, on at closeness 40 and 60; data-driven ---------- */
// effect.kind decides what the engine does with it (see the note in than-thiet.json). A perk is on while closeness >= at.
let PK = {perks: [], headsUp: {}, eventHints: {}, tiers: [40, 60, 80], title80: ''};
export function usePerks(data) { if (data) PK = {...PK, ...data}; }
export const perkData = () => PK;
// gift carried from an earlier run (than-thiet.json gifts): one per run, picked on the opening; never XP, never a ticked mission
export const giftById = id => PK.gifts?.list.find(g => g.id === id) || null;
export function applyGift(s, id, npc = null) {
  const g = giftById(id); if (!g) return false;
  const e = g.effect; s.gift = {id, npc: g.pick === 'npc' ? npc : null};
  if (e.kind === 'stat_start') s.stats[e.stat] = Math.max(s.stats[e.stat], e.value);
  if (e.kind === 'close_start' && NPC_IDS.includes(npc)) s.close[npc] = Math.max(s.close[npc], e.value);
  return true;
}
const giftWake = s => { const g = s.gift && giftById(s.gift.id); return g?.effect.kind === 'wake_days' && s.day <= g.effect.days ? g.effect.pin : WAKE_PIN; };
export const perksOf = (s, kind) => PK.perks.filter(p => p.effect.kind === kind && (s.close[p.npc] ?? 0) >= p.at);
export const perkOn = (s, id) => { const p = PK.perks.find(x => x.id === id); return !!p && (s.close[p.npc] ?? 0) >= p.at; };
export const perksFor = npc => PK.perks.filter(p => p.npc === npc);
export const perkUsed = (s, id) => (s.perksUsed || []).includes(id);
const perkSpend = (s, p) => { (s.perksUsed ||= []).push(p.id); say(s, p.effect.line); };      // a once-per-run perk is used up
// news for the page to show as toasts (a perk used, a perk unlocked)
const say = (s, text) => { if (text) (s.news ||= []).push(text); };
export const takeNews = s => { const n = s.news || []; s.news = []; return n; };
// perks that just turned on (closeness crossed 40 or 60): announced once each
export function newPerks(s) {
  const seen = (s.perksSeen ||= []), out = PK.perks.filter(p => (s.close[p.npc] ?? 0) >= p.at && !seen.includes(p.id));
  for (const p of out) seen.push(p.id);
  return out;
}
// a mini-game close to the next grade (within effect.within points) goes one grade up, once per run
export function gradeFor(s, game, score) {
  const grade = gradeOf(game, score), order = MG.grades.map(g => g[0]), i = order.indexOf(grade);
  const p = perksOf(s, 'minigame_upgrade').find(x => !perkUsed(s, x.id));
  if (p && i > 0) { const up = order[i - 1], need = game.thresholds?.[up]; if (need != null && score >= need - p.effect.within) { perkSpend(s, p); return {grade: up, upgraded: true}; } }
  return {grade, upgraded: false};
}
// more time on a timed mini-game (anh Tuấn's heads-up): returns a copy of the game with longer clocks
export function perkGame(s, game) {
  const m = perksOf(s, 'heads_up').find(p => p.effect.what === 'minigame')?.effect.timeMult; if (!m) return game;
  const g = {...game}; for (const k of ['seconds', 'secondsPerQuestion']) if (g[k]) g[k] = Math.round(g[k] * m); return g;
}
// everything a page should say after a change: perks just unlocked, once-per-run perks used, and the heads-up messages (one list, same on every map)
export function perkNews(s, cards) {
  return [...newPerks(s).map(p => `Thân với ${NPC_NAME[p.npc]}: ${p.name}`), ...takeNews(s), ...headsUp(s, cards), ...kpiNews(s)];   // every page's news line: KPI tasks met too (Lily 13/12)
}
// messages that arrive before a day: tomorrow's mini-game (evening), tomorrow's special day (evening), today's midday event (morning). Once each per day.
export function headsUp(s, cards) {
  const out = [], tips = (s.today.tips ||= []), tell = (id, text) => { if (!tips.includes(id)) { tips.push(id); out.push(text); } };
  for (const p of perksOf(s, 'heads_up')) {
    const w = p.effect.what, line = PK.headsUp[w] || '';
    const next = s.today.extra ? s.day : s.day + 1;                  // after the day outside the calendar comes the held day itself
    if (w === 'minigame' && s.part === 'evening' && isMinigameDay(next)) tell(w, line);
    if (w === 'special_day' && s.part === 'evening' && s.week?.specialDay === next) tell(w, line.replace('{title}', cardById(cards, s.week.specialId)?.title || ''));
    if (w === 'midday_event' && s.part !== 'evening' && s.today.eventId && !s.today.eventDone) {
      const c = cardById(cards, s.today.eventId); tell(w, line.replace('{title}', c?.title || '').replace('{hint}', PK.eventHints[s.today.eventId] || ''));
    }
  }
  return out;
}
export const weekOf = day => Math.floor((day - 1) / 7) + 1;   // week 1 = days 1-5, week 6 = days 36-40
// stage: an event happens somewhere: "!" over the player, a scene change to stage.spot on stage.map, then the story (pages own the spots)
export const STAGE_MAPS = ['office', 'home'];
export const isStaged = c => !!c?.stage;
export const isMidday = c => c.when === 'midday';            // office, between the morning card and the afternoon turn
export const isSpecialDay = c => c.type === 'special_day';

/* ---------- Afternoon: one free action at one place ---------- */
// place = where the player does it in the 3D world (the page maps places to hotspots)
export const ACTIONS = {
  lam_task:      {place: 'desk',    label: 'Làm task',            effects: {xp: 2, ut: 1, pin: -10}, // xp 3 -> 2 (14/11): evenings at home now pay XP too
                  lines: ['Bạn xử lý xong 12 email và một file tên "final_v7".', 'Task xong. Không ai biết, trừ bạn.', 'Bạn làm việc chăm chỉ đến mức quên đi lấy nước.']},
  hoi_senior:    {place: 'desk',    label: 'Hỏi senior học việc', effects: {xp: 2, qh: 3, pin: -5}, needQh: 20, closeness: 'senior',
                  lines: ['{senior} chỉ bạn một mẹo. Kèm ba việc nhờ.', '{senior} giảng 20 phút. Bạn hiểu được 7 phút.', '{senior}: "Hỏi thế là đúng rồi. Lần sau hỏi sớm hơn."']},
  an_trua_co_ba: {place: 'canteen', label: 'Ăn trưa với cô Ba',   effects: {pin: 15}, closeness: 'coba', closenessGain: 3,
                  lines: ['Cô Ba múc thêm cho bạn một muôi cơm.', 'Hôm nay có cá kho. Pin của bạn cũng được kho lại.', 'Cô Ba: "Ăn từ từ thôi con."']},
  tam_chuyen:    {place: 'canteen', label: 'Ngồi tám chuyện',     effects: {qh: 5, pin: 5}, needSitting: true,
                  lines: ['Bạn biết thêm ba bí mật và một công thức trà sữa.', 'Cả bàn cười to đến mức cô Ba quay lại nhìn.', 'Bạn chưa nói câu nào, nhưng đã được nhận vào hội.']},
  bao_cao_sep:   {place: 'boss',    label: 'Báo cáo anh Tuấn',    effects: {ut: 5, pin: -5}, extraChance: 0.3, extra: {pin: -5},
                  lines: ['Sếp gật đầu ba lần. Đó là mức cao nhất.', 'Sếp: "Tốt. Em làm thêm phần này luôn nhé."', 'Sếp nghe hết, rồi hỏi bạn tên gì.']},
  giup_chi_mai:  {place: 'lobby',   label: 'Giúp chị Mai',        effects: {}, closeness: 'mai', closenessGain: 3,
                  lines: ['Chị Mai: "Nghe nói đợt này sếp chấm nặng phần thái độ."', 'Chị Mai: "Chị nghe phòng nhân sự bảo chỉ có một suất Junior."', 'Chị Mai: "Ai ăn trưa một mình cả tháng là sếp để ý đấy."']},
};
const PLACE_ROOM = {desk: 'intern', canteen: 'canteen', boss: 'boss', lobby: 'lobby'};
export const PLACE_ACTIONS = Object.entries(ACTIONS).reduce((m, [id, a]) => ((m[a.place] ||= []).push(id), m), {});
// the floor's afternoon actions: nhip-choi-junior.json actions on tầng Junior (useRhythm), ACTIONS on floor 1. An action without its own
// lines borrows floor 1's (same id), else its result is its label.
export const actionList = () => RH.actions || ACTIONS;
export const actionById = id => actionList()[id] || null;
export const placeActions = () => Object.entries(actionList()).reduce((m, [id, a]) => ((m[a.place] ||= []).push(id), m), {});
// an action open to the player by a given day: fromDay (Na from day 5), needs (Na not gone), opensWith (a card played: SD_AI)
const actionOpenBy = (s, id, day) => { const a = actionById(id); return !!a && (!a.fromDay || day >= a.fromDay) && requiresOk(s, a.needs) && (!a.opensWith || (s.played || []).includes(a.opensWith)); };
// the action a button stands for today: a special day may swap it (SD_AI: Làm task becomes Học dùng AI)
export const actionFor = (s, id) => ruleFor(s, id).replaceWith || id;
function countAction(s, id) {
  s.counters.actions[id] = (s.counters.actions[id] || 0) + 1;
  const also = actionById(id)?.countsAs; if (also && also !== id) countAction(s, also);   // 1:1 also counts as "báo tiến độ"
}

const DAY_ONE = {
  id: 'D1', title: 'Ngày đầu nhận việc', type: 'milestone', npc: 'mai', room: 'lobby', heavy: false,
  intro: 'Chị Mai nhìn phiếu: "{ten} đúng không? Chị là Mai, lễ tân. Sếp bảo chị kèm em hôm nay." Rồi đưa bạn cuốn "Sổ tay nhân viên mới": "10 nhiệm vụ, làm xong trước buổi đánh giá ngày 40 là được. Thiếu một ô thôi là sếp không ký đâu."',
  choices: [{label: 'Nhận sổ tay', effects: {}, addFlags: ['co_so_tay'], comment: 'Trang đầu sổ tay ghi tay: "Chúc em {ten} may mắn." Nét chữ run run.'}],
};

export const EARLY_ENDINGS = {
  burnout: {title: 'Burnout', line: 'Bạn đã xin nghỉ để về quê nuôi gà.'},
  fired:   {title: 'Bị cho nghỉ sớm', line: 'Em mạnh dạn, nhưng mạnh dạn ở chỗ khác nhé.'},
};

/* ---------- State: one plain JSON object (what a save store keeps) ---------- */
// startRooms: cards.json rooms.start (the map opens room by room through 'unlock' cards); left out = every room open.
// name + look come from the opening (mo-dau.js): looks only, never stats (Lily 15/11).
// floor: which floor the run plays (Lily 10/12: one source for it, see floorOf); left out = tầng Intern, so older saves read as floor 1.
// tầng Junior (floor 'junior'): start stats, people and closeness come from nhip-choi-junior.json (call useRhythm first); the handbook
// is yours from the start (no day-one card); qhPeak and na keep the dismissal chain and Na's skill (danh-gia-junior.json).
export function newGame({name = '', gender = null, look = null, rng = Math.random, startRooms = ROOM_IDS, floor = null} = {}) {
  const up = !!floor && floor !== 'intern', start = (up && RH.start) || START;
  return {
    v: SAVE_VERSION,
    ...(up ? {floor} : {}),
    runId: 'r' + Math.floor(rng() * 36 ** 8).toString(36) + Date.now().toString(36),
    day: 1, part: 'morning', name, gender, look: look || {...DEFAULT_LOOK},
    rooms: [...startRooms],
    stats: {...start},
    close: Object.fromEntries(((up && RH.npcs) || NPC_IDS).map(n => [n, up && RH.closeStart != null ? RH.closeStart : CLOSE_START])),
    flags: up ? ['co_so_tay'] : [], used: [], followups: [], followupsMade: [], history: [],
    ...(up ? {qhPeak: start.qh, offers: {}, timed: []} : {}),
    counters: {actions: {}, talked: [], rooms: [], gossipWith: [], minigames: {}},
    missionsDone: [], kpiLog: [],
    home: {wallet: null},   // phòng trọ (noi-that.json): wallet null = mẹ's gift not given yet; ensureHome fills the rest
    today: freshToday(),
    ending: null,
  };
}
export const DEFAULT_LOOK = {hair: 'short', color: 'den', extra: 'none'};
// saves from before the opening only had female (the old Nam/Nữ switch)
export const lookOf = s => s?.look || {...DEFAULT_LOOK, hair: s?.female ? 'long' : 'short'};
// {ten} / {TEN} in any text = the player's name (cards, intros, notes); saves without a name read "Intern"
export const playerName = s => s?.name || 'Intern';
// {anh_chi} / {Anh_chi} = how juniors address the player, from the Phiếu's Giới tính (nam -> anh, nu -> chị); saves without it read "anh/chị"
export const addressOf = s => (s?.gender === 'nam' ? 'anh' : s?.gender === 'nu' ? 'chị' : 'anh/chị');
export const fillName = (text, s) => (typeof text === 'string' && text.includes('{') ? text.replace(/\{ten\}/g, playerName(s)).replace(/\{TEN\}/g, playerName(s).toUpperCase())
  .replace(/\{anh_chi\}/g, addressOf(s)).replace(/\{Anh_chi\}/g, addressOf(s).replace(/^./, c => c.toUpperCase())) : text);
function freshToday() { return {cardId: null, cardDone: false, action: null, minigame: null, delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; }

export const hasFlag = (s, f) => s.flags.includes(f);
// A room with no 'rooms' list (saves from before the map opened gradually) counts as open; room null = anywhere.
// s.today.openRooms: rooms a special day opens for that day only (rules.openRooms: Tiệc tất niên's canteen, for a save from before 28/12 caught on the party before day 5).
export const roomOpen = (s, room) => !room || !s.rooms || s.rooms.includes(room) || !!s.today?.openRooms?.includes(room);
const addFlag = (s, f) => { if (!hasFlag(s, f)) s.flags.push(f); };
const addUnique = (arr, v) => { if (!arr.includes(v)) arr.push(v); };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Applies stat changes with the approved limits; qh also feeds one person's closeness.
// Returns what actually changed (after caps), so the UI shows honest numbers. xpLoss: the one exception to "XP is never lost" (Làm lơ KPI).
export function applyEffects(s, effects = {}, closenessOf = null, {xpLoss = false} = {}) {
  const got = {};
  for (const k of STATS) {
    let d = effects[k] || 0;
    if (k === 'xp' && d < 0 && !xpLoss) d = 0;          // XP is never lost (except Làm lơ KPI)
    if (d < 0 && !xpLoss) { const f = perksOf(s, 'forgive_loss').find(p => p.effect.stat === k && d <= -p.effect.min && !perkUsed(s, p.id)); if (f) { perkSpend(s, f); d = 0; } }  // chị Hằng nói đỡ
    const before = s.stats[k], after = clamp(before + d, 0, CAP[k]);
    s.stats[k] = after; if (after !== before) got[k] = after - before; s.today.delta[k] += after - before;
  }
  if (closenessOf && closenessOf in s.close && effects.qh) changeCloseness(s, closenessOf, effects.qh, got);
  if (effects.na && naOf(s)) { const n = naOf(s), before = n.skill; n.skill = clamp(n.skill + effects.na, 0, RV.na.max); if (n.skill !== before) got.na = n.skill - before; }
  if (s.qhPeak != null) s.qhPeak = Math.max(s.qhPeak, s.stats.qh);   // tầng Junior: the highest Quan hệ so far (dismissal chain)
  return got;
}
function changeCloseness(s, npc, d, got) {
  if (!(npc in s.close)) return;
  const before = s.close[npc], after = clamp(before + d, 0, 100);
  s.close[npc] = after; if (after !== before) (got.close ||= {})[npc] = after - before;
}

/* ---------- Card rules ---------- */
export function requiresOk(s, req) {
  if (!req) return true;
  if (req.flags && !req.flags.every(f => hasFlag(s, f))) return false;
  if (req.anyFlags && !req.anyFlags.some(f => hasFlag(s, f))) return false;
  if (req.notFlags && req.notFlags.some(f => hasFlag(s, f))) return false;
  if (req.stats && !Object.entries(req.stats).every(([k, v]) => s.stats[k] >= v)) return false;
  if (req.closeness && !Object.entries(req.closeness).every(([k, v]) => (s.close[k] ?? 0) >= v)) return false;
  if (req.closeCount && Object.values(s.close).filter(v => v >= req.closeCount.min).length < req.closeCount.count) return false;   // "at least N people at closeness >= min"
  if (req.actions && !Object.entries(req.actions).every(([k, v]) => (s.counters.actions[k] || 0) >= v)) return false;            // "did this afternoon action at least n times"
  if (req.minDay && s.day < req.minDay) return false;                                                                                // tầng Junior
  if (req.rooms && !req.rooms.every(r => roomOpen(s, r))) return false;                                                         // a place you know the way to (tầng Junior: trasua)
  if (req.weekActionsMax && !Object.entries(req.weekActionsMax).every(([k, v]) => weekCount(s, k) <= v)) return false;              // "at most n times this week"
  return true;
}
// how many times an afternoon action was done this week (counters minus the Monday snapshot)
const weekCount = (s, id) => (s.counters.actions[id] || 0) - (s.week?.base.actions[id] || 0);
const weekOkCount = (s, id) => (s.counters.actionsOk?.[id] || 0) - (s.week?.base.actionsOk?.[id] || 0);
// a card's choices the player can see (choice.requires, tầng Junior); index = its place in c.choices, what chooseOption takes
export const choicesFor = (s, c) => (c.choices || []).map((ch, index) => ({...ch, index})).filter(ch => requiresOk(s, ch.requires));
// the card's opening line: introIf (first whose flags you have), else one of introVariants (the same all day), else intro
export function cardIntro(s, c) {
  const hit = (c.introIf || []).find(x => (x.flags || []).every(f => hasFlag(s, f)));
  if (hit) return hit.intro;
  const v = c.introVariants; if (!v?.length) return c.intro;
  let h = s.day; for (const ch of c.id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return v[h % v.length];
}
const DRAWABLE = new Set(['normal', 'invitation', 'character_event']);
// when: "night" = a phone message that arrives in the evening at the rented room, never in the morning draw
export const isNightCard = c => c.when === 'night';
export const isVisit = c => c.type === 'visit';   // a colleague comes to the rented room to work with you (always a night card)

// Morning draw, in the approved order: due follow-ups, unlocked character events, filter, pacing, weight.
export function drawCard(s, cards, rng = Math.random) {
  const byId = id => cards.find(c => c.id === id);
  const deckDay = !!rulesToday(s, cards).deck;              // a day with its own deck (Giếng thần, Tiệc tất niên): follow-ups wait for the next real morning
  const due = deckDay ? [] : s.followups.filter(f => f.due <= s.day).sort((a, b) => a.due - b.due);
  for (const f of due) {
    const c = byId(f.card);
    if (c && !roomOpen(s, c.room)) continue;                // waits in the queue until its room opens
    if (c && isNightCard(c)) continue;                      // a night follow-up (tầng Junior) waits for the evening (drawNight)
    s.followups.splice(s.followups.indexOf(f), 1);
    if (c && requiresOk(s, c.requires)) return c;
  }
  const phase = phaseOf(s.day);
  const deck = rulesToday(s, cards).deck;                    // special day with its own deck (Giếng thần): only those cards; deck cards never come otherwise
  let pool = cards.filter(c => DRAWABLE.has(c.type) && !c.when && c.day == null && !c.trigger && (c.weekday == null || c.weekday === weekday(s.day)) && (c.phases || []).includes(phase) && requiresOk(s, c.requires) && eventOk(s, c)
    && roomOpen(s, c.room) && (!s.used.includes(c.id) || c.repeatable) && (c.weight ?? 0) > 0 && (!c.deck || c.deck === deck));
  if (deck && pool.some(c => c.deck === deck)) return weighted(pool.filter(c => c.deck === deck), rng);
  const only = rulesToday(s, cards).npc;                     // special day (e.g. sếp tổng ghé): the morning belongs to this person
  if (only && pool.some(c => c.npc === only)) return weighted(pool.filter(c => c.npc === only), rng);
  const event = pool.find(c => c.type === 'character_event');
  if (event) return event;
  const last = s.history.at(-1), prev = s.history.at(-2);
  const twoHeavy = last?.heavy && prev?.heavy;
  let paced = pool.filter(c => !(last && c.npc && c.npc === last.npc) && !(twoHeavy && c.heavy));
  if (!paced.length) paced = pool;                          // a small deck beats an empty morning
  return weighted(paced, rng);
}
function weighted(list, rng) {
  const w = c => c.weight ?? 1, total = list.reduce((a, c) => a + w(c), 0); if (!total) return null;
  let r = rng() * total;
  for (const c of list) { r -= w(c); if (r < 0) return c; }
  return list.at(-1);
}

/* ---------- Day flow ---------- */
// part: morning (card) -> afternoon (one free action) -> evening (17:55 summary, then the rented room) -> next working day
// milestone mornings: day 1 handbook, days 12/26/40 mini-game; the weekend is a short screen.
// Who sits in the canteen this afternoon: each senior 50%, never nobody (so gossip is always possible).
export function rollCanteen(rng = Math.random) {
  const here = SENIORS.filter(() => rng() < 0.5);
  return here.length ? here : [SENIORS[Math.floor(rng() * SENIORS.length)]];
}
export function startMorning(s, cards, rng = Math.random) {
  drawDay(s, cards, rng);
  const c = s.pendingSpecial && s.day > 2 && cardById(cards, s.pendingSpecial);   // an event's day waiting for the next morning (queueEventDay); never before day 3 (Lily 19/11: a new player first plays day 1 and day 2)
  if (c) { s.pendingSpecial = null; if (eventOk(s, c) && !(s.played || []).includes(c.id)) startExtraDay(s, cards, c, rng); }
}
function drawDay(s, cards, rng) {
  s.today = freshToday(); s.part = 'morning'; s.today.canteen = rollCanteen(rng);
  // 08:29 room opening: runs before the morning card and does not replace it (tầng Junior: unlocks is a list, maybe empty, e.g. Na arrives)
  const unlock = cards.find(c => c.type === 'unlock' && c.day === s.day && (Array.isArray(c.unlocks) ? !(s.played || []).includes(c.id) : !roomOpen(s, c.unlocks)));
  if (unlock) s.today.unlockId = unlock.id;
  if (s.week?.n !== weekOf(s.day)) startWeek(s, cards, rng);
  if (s.week.specialDay === s.day && !eventOk(s, cardById(cards, s.week.specialId) || {})) s.week.specialDay = null;   // its event ended before the day came
  if (s.week.specialDay === s.day) { s.today.specialId = s.week.specialId; s.today.specialRules = cardById(cards, s.week.specialId)?.rules?.actions || {}; } // 08:29, after a room opening, before the card
  if (s.day === 1 && floorOf(s) === 'intern') { s.today.cardId = DAY_ONE.id; return; }
  rollShards(s, cards, rng);                                 // live event (su-kien.json): maybe a shard this morning
  const fixed = floorOf(s) !== 'intern' && fixedMorning(s, cards);   // tầng Junior: biên bản, Na's trial, Na leaving, a card with its own day
  if (fixed) { setMorningCard(s, fixed); drawMidday(s, cards, rng); return; }
  const mg = drawMinigame(s, rng);
  if (mg) { s.today.minigame = mg.id; return; }             // milestone morning: a mini-game instead of a card
  const offer = offerToMeet(s);                              // tầng Junior: the inviter waits instead of the morning card (one per morning)
  if (offer) { s.today.offerId = offer.id; drawMidday(s, cards, rng); return; }
  drawMidday(s, cards, rng);
  if (rulesToday(s, cards).skipMorningCard) return;         // e.g. mưa ngập: you arrive late, the special day's card ends the morning
  const c = drawCard(s, cards, rng);
  if (!c) {   // tầng Junior: the morning stays open so the 08:29 news (room, special day, KPI) still shows; the page then calls endMorning
    s.today.notes.push('Sáng nay yên bình đến lạ.'); if (floorOf(s) === 'intern') { s.today.cardDone = true; toAfternoon(s); } return; }
  s.today.cardId = c.id; addUnique(s.used, c.id);
  s.history.push({day: s.day, card: c.id, npc: c.npc, heavy: !!c.heavy});
}
// a quiet working day: not day 1, not a milestone (mini-game) day, not a room opening, not the last day (tầng Junior has none)
const ordinaryDay = (s, cards, day) => day > 1 && day < lastDayOf(s) && !isWeekend(day) && !isMinigameDay(day) && !cards.some(c => c.type === 'unlock' && c.day === day);
// Office event between the morning card and the afternoon (when "midday"): rolled at 08:29, played once the morning is done.
function drawMidday(s, cards, rng) {
  const chance = Math.max(RH.events.midday || 0, ...liveEvents(s).map(e => e.midday?.chance || 0));   // a live event may bring more of them (Mùa lễ: 35%)
  if (!ordinaryDay(s, cards, s.day) || rng() >= chance) return;
  const phase = phaseOf(s.day);
  const pool = cards.filter(c => isMidday(c) && (c.phases || []).includes(phase) && !s.used.includes(c.id) && roomOpen(s, c.room) && requiresOk(s, c.requires) && eventOk(s, c));
  const c = weighted(pool, rng);
  if (c) { s.today.eventId = c.id; addUnique(s.used, c.id); }
}
// the event waiting right now: only after the morning card (or mini-game) is done and before the afternoon turn is used
export const todaysEvent = (s, cards) => (s.today.eventId && !s.today.eventDone && s.today.cardDone && s.part === 'afternoon' && !s.today.action ? cardById(cards, s.today.eventId) : null);

/* ---------- Week: a special day (maybe) and a KPI from anh Tuấn (nhip-choi.json) ---------- */
// saves from before 15/11 have no week: start it where the run stands, so the KPI shows today instead of next Monday
export function catchUpWeek(s, cards, rng = Math.random) {
  s.kpiLog ||= []; if (s.week?.n === weekOf(s.day) || isWeekend(s.day)) return;
  startWeek(s, cards, rng); if (weekday(s.day) > 2) s.week.kpi = null;   // from Thursday a week's KPI cannot be met: it starts next Monday
}
function startWeek(s, cards, rng) {
  const n = weekOf(s.day);
  s.week = {n, base: {actions: {...s.counters.actions}, ...(s.counters.actionsOk ? {actionsOk: {...s.counters.actionsOk}} : {}), stats: {...s.stats}, tea: {...s.counters.tea}, bought: s.counters.bought || 0},
    low: {...s.stats}, talked: [], kpi: null, tasks: null, kpiSeen: false, specialDay: null, specialId: null};
  if (kpiWeek(n)) {
    // tầng Junior: chị Thảo's KPI waits for a card (onlyAfter BB1: kpiNext) and comes alone
    const friday = (n - 1) * 7 + 5, next = s.kpiNext?.week === n && kpiById(s.kpiNext.id);
    const tasks = next ? [next] : drawKpiTasks(s, friday, rng);
    if (tasks.length) { s.week.kpi = tasks[0].id; s.week.tasks = tasks.map(t => t.id); }
    const t = tasks.find(x => x.goal.type === 'action_count'), head = t && perksOf(s, 'kpi_head')[0];   // anh Tùng sits next to you: one done already
    if (head) s.week.base.actions[t.goal.action] = (s.week.base.actions[t.goal.action] || 0) - head.effect.count;
  }
  if (specialWeek(n)) {
    const phase = phaseOf(s.day), days = [0, 1, 2, 3, 4].map(w => (n - 1) * 7 + 1 + w).filter(d => d >= s.day && ordinaryDay(s, cards, d));
    const fits = c => isSpecialDay(c) && !s.used.includes(c.id) && requiresOk(s, c.requires) && roomOpen(s, c.room) && !c.event   // an event's day comes only through queueEventDay (once per player)
      && days.some(d => c.weekday == null || weekday(d) === c.weekday);
    const pool = cards.filter(c => fits(c) && !c.weeks && (c.phases || [1, 2, 3]).includes(phase));
    // a special day with its own weeks (tầng Junior SD_AI: week 5 or 6, once per run) comes in one of them, evenly, before any other
    const sure = cards.filter(c => fits(c) && c.weeks?.includes(n)).find(c => rng() < 1 / c.weeks.filter(w => w >= n).length);
    const c = sure || (rng() < RH.specialDays.chance ? weighted(pool, rng) : null);
    if (c) { const fit = days.filter(d => c.weekday == null || weekday(d) === c.weekday); s.week.specialDay = fit[Math.floor(rng() * fit.length)]; s.week.specialId = c.id; addUnique(s.used, c.id); }
  }
}
// A draft run that starts on the morning of one special day (?thu=<event id>, Lily 19/11: to see an event at once). Never saved by the page.
// day 11 = Thursday of week 2: not a room opening, not a mini-game day. The week's KPI counts as already read so the day opens on the special day.
// a midday event card (?la=, Lily 16/12): the morning is over, the event starts at once; floor/rooms: the page's own run, every room open
export function tryDay(cards, specialId, {name = '', look = null, day = 11, rng = Math.random, floor = null, rooms = null} = {}) {
  const s = newGame({name, look, rng, floor, ...(rooms && {startRooms: rooms})}); s.day = day; addFlag(s, 'co_so_tay');
  startWeek(s, cards, rng); s.week.kpiSeen = true; startMorning(s, cards, rng);
  const c = cardById(cards, specialId); if (isSpecialDay(c || {}) && c.event) startExtraDay(s, cards, c, rng);
  else if (c && isMidday(c)) { Object.assign(s.today, {cardDone: true, eventId: c.id, eventDone: false, action: null}); s.part = 'afternoon'; }
  else Object.assign(s.today, {specialId, specialRules: c?.rules?.actions || {}});
  return s;
}
// The event's day sits OUTSIDE the calendar (Lily 19/11): the real day is held (s.heldDay) with all it brought (room opening,
// the week's special day, KPI note, mini-game, morning card, midday event) and comes back untouched the morning after.
// So nothing is lost or moved: day numbers, weeks, KPI Friday, day 40 stay as they were. Stats and actions on it count as usual.
function startExtraDay(s, cards, c, rng, again = 0) {
  s.heldDay = s.today; s.today = freshToday(); s.part = 'morning';
  Object.assign(s.today, {extra: true, canteen: rollCanteen(rng), specialId: c.id, specialRules: c.rules?.actions || {}}); addUnique(s.used, c.id);
  if (again) s.today.again = again;                                   // the 2nd, 3rd... well day in a row (the page tells it differently)
  openTodaysRooms(s, cards);
  rollShards(s, cards, rng);
  if (!c.rules?.skipMorningCard) { const d = drawCard(s, cards, rng); if (d) { s.today.cardId = d.id; addUnique(s.used, d.id); s.history.push({day: s.day, card: d.id, npc: d.npc, heavy: !!d.heavy}); } }
}
// after the day outside the calendar: the held day starts, as it was, with this morning's wake-up;
// or, shards still missing (wellReturns), the well pulls the player back to 2005 for one more day before it
function endExtraDay(s, cards, rng) {
  const back = wellReturns(s, cards) && cardById(cards, s.today.specialId), again = (s.today.again || 1) + 1;
  s.today = {...s.heldDay, wakeShown: false}; s.heldDay = null; s.part = 'morning';
  if (back) startExtraDay(s, cards, back, rng, again);
}
export const isExtraDay = s => !!s.today?.extra;
// tầng Junior has no day 40: the run goes on until the player takes an ending (or burnout, or dismissal)
const lastDayOf = s => (floorOf(s) === 'intern' ? TOTAL_DAYS : Infinity);
export const isLastDay = s => s.day >= lastDayOf(s) && !s.today?.extra;   // day 40 itself (the verdict), not a well day before it
export const dayName = s => (s.today?.extra ? 'Ngày ngoài lịch' : `Ngày ${s.day}`);
export const dayLine = s => (s.today?.extra ? `Ngày ngoài lịch (trước ngày ${s.day})` : floorOf(s) === 'intern' ? `Ngày ${s.day} / ${TOTAL_DAYS}` : `Ngày ${s.day}`);   // the HUD's day
// Event day on first open (su-kien.json firstOpen, Lily 19/11): the player meets the event's special day right away, once per player
// (the page keeps "once" in the profile). It always wins and takes nothing's place: it is a day outside the calendar (startExtraDay).
// Returns 'now' (this morning is that day), 'later' (the next morning in the office) or 'done' (played in this run).
// now: any morning in the office from day 2 on, whatever it holds; later: afternoon, evening, weekend, day 1, a run that ended.
// Waiting since day 1 (a new run), it lets day 2 pass first: a new player plays day 1 and day 2 as usual, the well comes before day 3 (Lily 19/11).
export function queueEventDay(s, cards, id, rng = Math.random) {
  const c = cardById(cards, id); if (!c || !eventOk(s, c)) return null;
  if ((s.played || []).includes(id)) return 'done';
  if (s.today.specialId === id || s.pendingSpecial === id) return s.today.specialId === id ? 'now' : 'later';
  if (s.part !== 'morning' || s.ending || s.day <= 1) { s.pendingSpecial = id; return 'later'; }
  startExtraDay(s, cards, c, rng);
  return 'now';
}
export const todaysSpecial = (s, cards) => (s.today.specialId && !s.today.specialDone ? cardById(cards, s.today.specialId) : null);
// the special day's rules apply all day once it is announced (and also before, so a reload cannot dodge them)
export const rulesToday = (s, cards) => (s.today.specialId ? cardById(cards, s.today.specialId)?.rules || {} : {});
// rules.openRooms (Lily 28/12: players were stuck in the closed canteen after a party act): the rooms open today only, the real list stays.
// Called when the day starts and when the page loads, so a save from the middle of the party day gets them too.
// Since events wait for every room of the floor (floorAllOpen, Lily 28/12), a new party always finds its room open; the rule stays for those saves.
export function openTodaysRooms(s, cards) { const r = rulesToday(s, cards).openRooms; if (r) s.today.openRooms = r; else delete s.today.openRooms; }
/* ---------- Weekly KPI as a list of tasks (Lily 13/12: "mỗi KPI từ 2 tới 5 nhiệm vụ, random, khuyến khích đi tương tác") ----------
   nhip-choi*.json kpi: count [min, max] tasks a week, budget = afternoons the tasks may need together (one afternoon action a day),
   pool = the tasks. A task without "side" can lead (the boss's usual KPI: its reward and lines are the week's); a "side" task only joins.
   Drawn every Monday, kept in the save (s.week.tasks), so a reload never redraws. Every task must be doable on this floor this week
   (taskOpen); two tasks never share a group, and at most two share a goal type. A feature not used yet in this run is drawn twice as
   often, last week's tasks half as often. Met = every task done by 17:55 Friday; the reward stays the lead's (balance as before). */
export const kpiById = id => RH.kpi.pool.find(k => k.id === id) || null;
const KPI_GRADES = ['xuat_sac', 'dat'];
const teaTotal = s => Object.values(s.counters.tea || {}).reduce((a, n) => a + n, 0);
const teaWeek = (s, kind) => { const now = s.counters.tea || {}, was = s.week.base.tea || {}; return (kind ? [kind] : Object.keys(now)).reduce((a, k) => a + (now[k] || 0) - (was[k] || 0), 0); };
const daysFrom = (from, to) => Array.from({length: Math.max(0, to - from + 1)}, (_, i) => from + i);
export const taskCost = t => t.cost ?? (['action_count', 'action_ok_count'].includes(t.goal.type) ? t.goal.count : 0);
const taskGroup = t => t.group || t.goal.action || t.goal.stat || t.goal.npc || t.goal.type;
// can the player really do this task by Friday? (Lily 13/12: never a task that cannot be done, like the old "Về thăm tầng 1")
export function taskOpen(s, t, friday) {
  if (t.onlyAfter || !requiresOk(s, t.requires)) return false;
  const g = t.goal;
  switch (g.type) {
    case 'action_count': case 'action_ok_count': return actionOpenBy(s, g.action, friday);   // Na from day 5, Học dùng AI after SD_AI
    case 'tea_count': return !!s.rooms?.includes('trasua');                                   // you know the way to the tea shop
    case 'buy_count': return (s.home?.wallet ?? 0) >= (g.wallet || 0);                         // Chợ Trọ open (requires) and enough money for a small thing
    case 'minigame_ok': return daysFrom(s.day, friday).some(isMinigameDay);                        // a mini-game day this week
    default: return true;
  }
}
// a feature this run has not touched yet (drawn twice as often)
function untried(s, t) {
  const g = t.goal;
  switch (g.type) {
    case 'action_count': case 'action_ok_count': case 'action_max': return !s.counters.actions[g.action];
    case 'tea_count': return !teaTotal(s);
    case 'buy_count': return !s.counters.bought;
    case 'talk_npc': return !s.counters.talked.includes(g.npc);
    default: return false;
  }
}
function drawKpiTasks(s, friday, rng) {
  const K = RH.kpi, [lo, hi] = K.count || [1, 1], want = lo + Math.floor(rng() * (hi - lo + 1)), budget = K.budget ?? Infinity;
  const pool = K.pool.filter(t => taskOpen(s, t, friday)), used = (s.kpiLog || []).map(k => k.id);
  const leads = pool.filter(t => !t.side), fresh = leads.filter(t => !used.includes(t.id));
  const lead = weighted(fresh.length ? fresh : leads, rng); if (!lead) return [];
  const last = new Set(s.kpiLog?.at(-1)?.tasks || []), out = [lead];
  let spent = taskCost(lead);
  while (out.length < want) {
    const fits = pool.filter(t => !out.some(o => o.id === t.id || taskGroup(o) === taskGroup(t)) && out.filter(o => o.goal.type === t.goal.type).length < 2
      && (!taskCost(t) || spent + taskCost(t) <= budget));                   // a task that needs no afternoon always fits
    const t = weighted(fits.map(x => ({x, weight: (x.weight ?? 1) * (untried(s, x) ? 2 : 1) * (last.has(x.id) ? .5 : 1)})), rng)?.x;
    if (!t) break;
    out.push(t); spent += taskCost(t);
  }
  return out;
}
// the week's KPI: {id (the lead's), title, reward, lineOk, lineFail, tasks}. A save from before 13/12 has only s.week.kpi: one task.
export function kpiOf(s) {
  const tasks = (s.week?.kpi ? s.week.tasks || [s.week.kpi] : []).map(kpiById).filter(Boolean); if (!tasks.length) return null;
  const lead = tasks[0], title = tasks.length > 1 && RH.kpi.title ? RH.kpi.title.replace('{n}', tasks.length).replace('{tuan}', s.week.n) : lead.title;
  return {id: lead.id, title, reward: lead.reward, lineOk: lead.lineOk, lineFail: lead.lineFail, by: lead.by || null, tasks};
}
export const kpiToAnnounce = s => (s.week?.kpi && !s.week.kpiSeen && s.part === 'morning' && !s.today.extra ? kpiOf(s) : null);
export function kpiSeen(s) { if (s.week) s.week.kpiSeen = true; }
// "Làm lơ" (Lily 15/11): no KPI this week (nothing scored Friday), and one random stat drops by a random 2-5 right away.
// The stat is drawn from all four, XP included: Làm lơ is the one place XP can be lost (Lily 15/11).
// Logged in kpiLog (ok: false, ignored: true) so the same note does not come back next week. Returns what actually changed.
export const KPI_IGNORE_COST = [2, 5], KPI_IGNORE_STATS = STATS;
export function kpiIgnore(s, rng = Math.random) {
  const k = kpiOf(s); if (!k || s.week.kpiSeen) return null;
  const stat = KPI_IGNORE_STATS[Math.floor(rng() * KPI_IGNORE_STATS.length)], [lo, hi] = KPI_IGNORE_COST, amount = lo + Math.floor(rng() * (hi - lo + 1));
  s.week.kpiSeen = true; s.week.kpi = null; s.week.tasks = null; s.week.kpiIgnored = {id: k.id, stat, amount};
  (s.kpiLog ||= []).push({week: s.week.n, id: k.id, ok: false, ignored: true, tasks: k.tasks.map(t => t.id)});
  return {kpi: k, stat, amount, got: applyEffects(s, {[stat]: -amount}, null, {xpLoss: true})};
}
// one task's progress this week: [a, b, done]
function taskProgress(s, t) {
  const g = t.goal, b = s.week.base, upTo = (n, of) => [Math.max(0, Math.min(of, n)), of, n >= of];
  switch (g.type) {
    case 'action_count': return upTo(weekCount(s, g.action), g.count);
    case 'action_ok_count': return upTo(weekOkCount(s, g.action), g.count);                       // tầng Junior: "giao việc 2 lần không hỏng"
    case 'action_max': { const n = weekCount(s, g.action); return [n, g.max, n <= g.max]; }         // "tám chuyện không quá 1 lần" (met until it is broken)
    case 'stat_min': { const low = Math.min(s.week.low[g.stat], s.stats[g.stat]); return [low, g.min, low >= g.min]; }   // lowest at 17:55 this week (and now)
    case 'stat_gain': return upTo(s.stats[g.stat] - b.stats[g.stat], g.gain);
    case 'talk_count': return upTo((s.week.talked || []).length, g.count);                            // different people talked to this week
    case 'talk_npc': return upTo((s.week.talked || []).includes(g.npc) ? 1 : 0, 1);
    case 'tea_count': return upTo(teaWeek(s, g.kind), g.count);                                       // cups bought this week (one kind, or any)
    case 'buy_count': return upTo((s.counters.bought || 0) - (b.bought || 0), g.count);
    case 'minigame_ok': return upTo(daysFrom((s.week.n - 1) * 7 + 1, (s.week.n - 1) * 7 + 5).filter(d => KPI_GRADES.includes(s.counters.minigameDays?.[d])).length, 1);
    default: return [0, 1, false];
  }
}
const taskProg = (t, a, b) => (t.goal.type === 'stat_min' ? `${STAT_NAME[t.goal.stat]} thấp nhất tuần: ${a}` : t.goal.type === 'action_max' ? `đã ${a}, tối đa ${b}` : `${a}/${b}`);
// HUD: {kpi, tasks: [{task, a, b, done, line}], a: tasks done, b: tasks, done: all done}
export function kpiStatus(s) {
  const k = kpiOf(s); if (!k) return null;
  const tasks = k.tasks.map(t => { const [a, b, done] = taskProgress(s, t); return {task: t, a, b, done, line: `${done ? '✓' : '○'} ${t.title}${done ? '' : ' · ' + taskProg(t, a, b)}`}; });
  const a = tasks.filter(t => t.done).length;
  return {kpi: k, tasks, a, b: tasks.length, done: a === tasks.length};
}
// the short HUD line, same on every map: "KPI tuần: Báo cáo anh Tuấn 2 lần · 1/2" (one task) or "KPI tuần 3 · 2/4 việc"
export function kpiLine(s) {
  const st = kpiStatus(s); if (!st) return '';
  if (st.b === 1) { const t = st.tasks[0]; return `KPI tuần: ${t.task.title} · ${t.done ? 'Đạt ✓' : taskProg(t.task, t.a, t.b)}`; }
  return `KPI tuần ${s.week.n} · ${st.done ? 'Đạt ✓' : `${st.a}/${st.b} việc`}`;
}
// the full HUD block: the short line, then one line a task (a single task: the short line only)
export function kpiLines(s) { const st = kpiStatus(s); return !st ? [] : st.b === 1 ? [kpiLine(s)] : [kpiLine(s), ...st.tasks.map(t => t.line)]; }
// Lily 13/12 ("KPI thành bảng trong văn phòng và một tab trong Sổ tay, không hiện lên HUD"): the list is read on the board or in the Sổ tay.
// Opened: the player has read this week's list there (until then the board says "KPI mới!" and the KPI button blinks).
export function kpiOpened(s) { if (s.week && !s.week.kpiOpened) { s.week.kpiOpened = true; return true; } return false; }
export const kpiFresh = s => !!kpiStatus(s) && !s.week.scored && !s.week.kpiOpened;
// a task met since the last check: one toast each, once a week (tasks that hold until broken, "giữ Pin", "tám không quá 1", are met from Monday: not news)
const KPI_HOLDS = ['stat_min', 'action_max'];
function kpiNews(s) {
  const st = kpiStatus(s); if (!st || s.week.scored) return [];
  const told = (s.week.told ||= []), out = [];
  for (const t of st.tasks) if (t.done && !KPI_HOLDS.includes(t.task.goal.type) && !told.includes(t.task.id)) { told.push(t.task.id); out.push(`KPI: xong "${t.task.title}" · ${st.a}/${st.b}`); }
  if (st.done && st.b > 1 && !told.includes('*')) { told.push('*'); out.push(`KPI tuần ${s.week.n}: đạt cả ${st.b} việc ✓`); }
  return out;
}
// Friday night, before the weekend: the KPI is scored. Reward if met; nothing lost if not (Lily 15/11: keep it relaxed). An ignored KPI is not scored.
function scoreWeek(s) {
  const st = kpiStatus(s); if (!st || s.week.scored) return null;
  s.week.scored = true;
  let ok = st.done, rescued = false;
  if (!ok) { const p = perksOf(s, 'kpi_rescue').find(x => !perkUsed(s, x.id)); if (p) { perkSpend(s, p); ok = rescued = true; } }   // anh Tùng finishes it for you, once
  const got = ok ? applyEffects(s, st.kpi.reward) : {};
  (s.kpiLog ||= []).push({week: s.week.n, id: st.kpi.id, ok, tasks: st.kpi.tasks.map(t => t.id), miss: st.tasks.filter(t => !t.done).map(t => t.task.id)});
  const badge = RH.kpi.badge;
  if (badge && s.kpiLog.filter(k => k.ok).length >= badge.min) addFlag(s, badge.flag);
  return {kpi: st.kpi, ok, got, rescued, tasks: st.tasks, line: ok ? st.kpi.lineOk : st.kpi.lineFail};
}
export const cardById = (cards, id) => (id === DAY_ONE.id ? DAY_ONE : cards.find(c => c.id === id) || null);
export const todaysCard = (s, cards) => (s.today.cardId ? withBranch(s, cardById(cards, s.today.cardId)) : null);
// tầng Junior NA_THU_VIEC: the morning picks a branch (pass / fail); the card shows that branch's line and choices
const withBranch = (s, c) => { const b = s.today.branch && c?.branches?.[s.today.branch]; return b ? {...c, choices: b.choices, branchLine: b.line} : c; };
export const todaysUnlock = (s, cards) => (s.today.unlockId && !s.today.unlockDone ? cardById(cards, s.today.unlockId) : null);

// A card that resolves itself when the player already has the right flags (e.g. U2).
export const autoResolves = (s, c) => !!(c.autoResolve && c.autoResolve.ifFlags.every(f => hasFlag(s, f)));

export function chooseOption(s, c, index, rng = Math.random) {
  let got, comment, label, gift = null;
  if (autoResolves(s, c)) {
    got = applyEffects(s, c.autoResolve.effects, c.npc); comment = c.autoResolve.comment; label = null;
  } else {
    const ch = c.choices[index];
    const target = 'qhTarget' in ch ? ch.qhTarget : c.npc;
    got = applyEffects(s, ch.effects, target);
    for (const [n, d] of Object.entries(ch.close || {})) changeCloseness(s, n, d, got);   // tầng Junior: closeness only, no Quan hệ
    (ch.addFlags || []).forEach(f => addFlag(s, f));
    (ch.removeFlags || []).forEach(f => { const i = s.flags.indexOf(f); if (i >= 0) s.flags.splice(i, 1); });
    if (ch.countsAs) countAction(s, ch.countsAs);                                      // "tính như một lần 1:1"
    if (ch.timedRule?.actions) (s.timed ||= []).push({from: c.id, until: s.day + ch.timedRule.days, name: ch.timedRule.name, text: ch.timedRule.text, actions: ch.timedRule.actions});
    if (ch.followup) {
      const key = c.id + '>' + ch.followup.card;
      if (!s.followupsMade.includes(key)) { s.followupsMade.push(key); s.followups.push({card: ch.followup.card, due: s.day + ch.followup.afterDays}); }
    }
    if (ch.gift) { gift = rollGift(s, c.event, ch.gift, rng);                      // su-kien.json giftTables (Ông già Noel)
      for (const [k, v] of Object.entries(gift?.got || {})) got[k] = (got[k] || 0) + v; }
    comment = ch.comment || null; label = ch.label;
  }
  addUnique(s.played ||= [...(s.used || [])], c.id);                       // every card ever answered: the collection (ho-so.js) lists events, special days and character events from it
  if (floorOf(s) !== 'intern') afterJuniorCard(s, c);
  if (c.sceneAt) addUnique(s.rooms ||= [...ROOM_IDS], c.sceneAt); // (a save with no rooms list had every room open)           // the event took you there: from now on you know the way
  if (c.type === 'unlock') { s.today.unlockDone = true; for (const r of [c.unlocks].flat()) { addUnique(s.rooms, r); recordRoom(s, r); } } // the morning card still follows
  else if (c.id === s.today.afternoonCardId) { s.today.afternoonCardDone = true; s.part = 'evening'; }   // tầng Junior: a hidden KPI's consequence takes the afternoon
  else if (c.id === s.today.forcedCardId) { s.today.forcedCardDone = true; if (c.ending) { s.ending = c.ending; s.part = 'over'; } }   // 17:55, phòng họp riêng
  else if (isSpecialDay(c)) { s.today.specialDone = true; if (c.rules?.skipMorningCard) { s.today.cardDone = true; toAfternoon(s); } }
  else if (isMidday(c)) s.today.eventDone = true;          // the afternoon turn follows
  else if (isNightCard(c)) s.today.nightDone = true;     // evening at home: the day part stays 'evening'
  else { s.today.cardDone = true; if (c.type !== 'weekend') toAfternoon(s); }
  if (comment) s.today.notes.push(comment);
  if (gift) s.today.notes.push(gift.line);
  return {got, comment, label, after: c.afterLine || null, gift: gift?.line || null, giftItem: gift?.item || null};   // giftItem: a noi-that.json id the scene puts in your hands
}

// result: a grade id. extras: side effects the game itself earned, e.g. [{effects: {qh: 2}, npc: 'linh'}] for a favour done.
// cost + reward of a grade, plus the extras: shared by milestone mini-games and event mini-games
function gameEffects(s, game, result, extras) {
  const got = {}, add = g => { for (const [k, v] of Object.entries(g)) if (k === 'close') for (const [n, d] of Object.entries(v)) (got.close ||= {})[n] = (got.close[n] || 0) + d; else got[k] = (got[k] || 0) + v; };
  const base = {}; for (const e of [game.cost, game.rewards?.[result]]) for (const [k, v] of Object.entries(e || {})) base[k] = (base[k] || 0) + v;
  add(applyEffects(s, base));
  for (const x of extras) add(applyEffects(s, x.effects, x.npc || null));
  return got;
}
export function playMinigame(s, result, extras = []) {
  const id = s.today.minigame, game = minigameById(id) || {}, got = gameEffects(s, game, result, extras);
  s.counters.minigames[id] = result; (s.counters.minigameDays ||= {})[s.day] = result; s.today.cardDone = true;
  if (game.lines?.[result]) s.today.notes.push(game.lines[result]);
  if (isLastDay(s)) s.part = 'evening'; else toAfternoon(s);
  return got;
}

// today's special-day rule for one afternoon action: {off: "why"} | {mult: {qh: 2, close: 2}} | {add: {ut: 2}}
const ruleFor = (s, id) => (s.today.specialRules || {})[id] || {};
// a place whose every afternoon action today's special day switches off (SD_MAT_DIEN: the desk). The page locks its hotspot that afternoon.
export const placeOffToday = (s, place) => { const ids = placeActions()[place] || [];
  return s.part === 'afternoon' && !s.today.action && ids.length > 0 && ids.every(id => ruleFor(s, id).off); };
export function actionAvailable(s, id, ctx = {}) {
  if (ruleFor(s, id).replaceWith) return actionAvailable(s, ruleFor(s, id).replaceWith, ctx);
  const a = actionById(id); if (!a) return {ok: false, why: 'Không có việc này'};
  if (s.part !== 'afternoon' || s.today.action) return {ok: false, why: 'Hết lượt chiều'};
  if (s.today.eventId && !s.today.eventDone) return {ok: false, why: 'Đang có chuyện, xử lý xong đã'};
  if (s.today.afternoonCardId && !s.today.afternoonCardDone) return {ok: false, why: 'Đang có chuyện, xử lý xong đã'};
  if (ruleFor(s, id).off) return {ok: false, why: ruleFor(s, id).off};
  if (a.needQh && s.stats.qh < a.needQh) return {ok: false, why: `Cần Quan hệ từ ${a.needQh}`};
  if (!roomOpen(s, a.room || PLACE_ROOM[a.place])) return {ok: false, why: 'Phòng này chưa mở'};
  if (a.needSitting && !(ctx.sitting || []).length) return {ok: false, why: 'Chưa có ai ngồi căng tin'};
  if (a.fromDay && s.day < a.fromDay) return {ok: false, why: `Mở từ ngày ${a.fromDay}`};
  if (a.needs && !requiresOk(s, a.needs)) return {ok: false, why: a.needsWhy || 'Hôm nay chưa làm được'};
  if (a.opensWith && !(s.played || []).includes(a.opensWith)) return {ok: false, why: 'Chưa mở'};
  if (a.daysPerWeek && weekCount(s, id) >= a.daysPerWeek) return {ok: false, why: `Tuần này đủ ${a.daysPerWeek} buổi rồi`};
  return {ok: true};
}
// ctx: {sitting: [npc ids at the canteen], partner: the one you gossip with, senior: npc id who answers questions}
export function doAction(s, id, ctx = {}, rng = Math.random) {
  id = actionFor(s, id);
  const a = actionById(id), r = ruleFor(s, id);
  let effects = {...a.effects}, extraNote = null;
  for (const [k, m] of Object.entries(r.mult || {})) if (k in effects) effects[k] *= m;
  for (const [k, v] of Object.entries(r.add || {})) effects[k] = (effects[k] || 0) + v;
  for (const t of activeTimed(s)) { const x = t.actions[id]; if (!x) continue;   // tầng Junior: mì gói (A2), trông hộ dự án (HI1)
    for (const [k, v] of Object.entries(x.add || {})) effects[k] = (effects[k] || 0) + v;
    for (const [k, m] of Object.entries(x.mult || {})) if (k in effects) effects[k] = Math.round(effects[k] * m); }
  const watched = s.sack?.step === 2 && RV?.forced?.find(f => f.watch)?.watch.record.actions?.[id];   // biên bản: these count double for 5 days
  if (watched) for (const [k, m] of Object.entries(watched.mult || {})) if (k in effects) effects[k] *= m;
  for (const p of perksOf(s, 'action_add')) if (p.effect.action === id) for (const [k, v] of Object.entries(p.effect.effects)) effects[k] = (effects[k] || 0) + v;   // closeness perks
  const closeMult = r.mult?.close || 1;
  if (a.extraChance && !perksOf(s, 'no_extra').some(p => p.effect.action === id) && rng() < a.extraChance) { for (const [k, v] of Object.entries(a.extra)) effects[k] = (effects[k] || 0) + v; extraNote = 'Bạn bị giao thêm việc.'; }
  const target = a.closeness === 'senior' ? ctx.senior : null;
  const got = applyEffects(s, effects, target);
  if (a.closeness && a.closeness !== 'senior') changeCloseness(s, a.closeness, a.closenessGain * closeMult, got);
  if (id === 'tam_chuyen') { const n = ctx.partner || ctx.sitting[0]; changeCloseness(s, n, (a.closenessPartner ?? 5) * closeMult, got); addUnique(s.counters.gossipWith, n); } // only the one you sit next to
  countAction(s, id);
  for (const p of perksOf(s, 'wake_bonus')) if (p.effect.after === id) s.bonusWake = (s.bonusWake || 0) + p.effect.pin;   // cô Ba's lunchbox: tomorrow's wake-up
  if (a.failChance) extraNote = delegate(s, a, id, rng);    // tầng Junior: Giao việc cho intern may go wrong (NA_NHAM the next working morning)
  s.today.action = id; s.part = 'evening';
  const lines = a.lines || ACTIONS[id]?.lines;
  const line = lines ? lines[Math.floor(rng() * lines.length)].replace('{senior}', NPC_NAME[ctx.senior] || 'Senior') : `${a.label}.`;
  s.today.notes.push(line); if (extraNote) s.today.notes.push(extraNote);
  return {got, line: extraNote ? line + ' ' + extraNote : line};
}

/* ---------- Quán trà sữa dưới tòa nhà (Lily 14/11): opens with the first card that has sceneAt "trasua"; then once per working day, after the morning, before going home; no afternoon turn.
   Tầng Junior (Lily 13/12): same rule; TS_VY_KHAO has its own day (3) so every run opens it, the other TS_* cards are later visits ---------- */
export const TEA = {
  self:      {label: 'Mua một ly cho mình',                  effects: {pin: 2}},
  colleague: {label: 'Mua một ly mang lên cho đồng nghiệp', effects: {qh: 1}},  // Quan hệ chung only, nobody's closeness
};
export const teaOpen = s => !s.ending && s.rooms?.includes('trasua') && !isLastDay(s) && (s.part === 'afternoon' || (s.part === 'evening' && !s.today.atHome));
export function buyTea(s, kind) {
  if (!teaOpen(s) || s.today.tea || !TEA[kind]) return null;
  s.today.tea = kind; (s.counters.tea ||= {})[kind] = (s.counters.tea[kind] || 0) + 1;
  return {got: applyEffects(s, TEA[kind].effects)};
}

/* ---------- Phòng trọ: ví tiền và nội thất (noi-that.json, Lily 17/11). No item changes a stat: looks, lines and the cat only ---------- */
// The page loads noi-that.json and calls useFurniture(data) once. Without it (office, tea shop, the simulator): no wallet, no pay, nothing to buy.
// Save shape (added on read, SAVE_VERSION stays 1): home = {wallet, room, owned: {id: n}, placed: {roomId: [{id, x, z, rot}]}, paid: [days]}
// A save from before the feature has no home: it starts with 0 and an empty room. A new game has home.wallet null: the first read gives mẹ's gift.
let NT = null;
export function useFurniture(data) { if (data) NT = data; }
export const furnitureData = () => NT;
export const itemById = id => NT?.items.find(i => i.id === id) || null;
export function ensureHome(s) {
  if (!NT || !s) return null;
  const h = (s.home ||= {wallet: 0});
  if (h.wallet == null) { h.wallet = NT.money.start + (h.early || 0); delete h.early; }   // a gift that came before (rollGift)
  h.room ||= Object.keys(NT.rooms)[0]; h.owned ||= {}; h.placed ||= {}; h.paid ||= [];
  h.placed[h.room] ||= [];
  return h;
}
export const homeRoom = s => (ensureHome(s) ? NT.rooms[s.home.room] : null);
export const placedHere = s => (ensureHome(s) ? s.home.placed[s.home.room] : []);
export const isPlaced = (s, id) => placedHere(s).some(p => p.id === id);
export const ownedCount = (s, id) => ensureHome(s)?.owned[id] || 0;
export const hasBox = s => !!NT?.box && ownedCount(s, NT.box) > 0;
// Not furniture (Lily 22/11, tầng Junior): `surface` = wallpaper or flooring, switched in Chợ Trọ, never in the box; `room` = moving to a bigger room.
const isThing = it => !it.surface && !it.room;
// owned but not standing in this room: with a box they wait in it; without one they are waiting to be placed (the page places them)
export function unplaced(s) {
  if (!ensureHome(s)) return [];
  const here = placedHere(s), out = [];
  for (const it of NT.items.filter(isThing)) { const n = ownedCount(s, it.id) - here.filter(p => p.id === it.id).length; if (n > 0) out.push({item: it, n}); }
  return out;
}
/* ---------- Tầng (Lily 22/11): the Junior floor opens more of Chợ Trọ. s.floor is set once, by newGame({floor}); left out on floor 1 ---------- */
export const floorOf = s => s?.floor || 'intern';
// Each run's data files and its own office page (the page a morning starts on). Pages load the set of the run in hand (phong-tro, tra-sua,
// the office pages). In dist/ the floor-1 page is index.html (build.sh).
export const FLOOR_FILES = {
  intern: {page: 'index.html', cards: 'cards.json', handbook: 'handbook.json', review: 'danh-gia.json', rhythm: 'nhip-choi.json', rank: 'Intern', no: 1},
  junior: {page: 'tang-junior.html', cards: 'cards-junior.json', handbook: 'handbook-junior.json', review: 'danh-gia-junior.json', rhythm: 'nhip-choi-junior.json', talk: 'cau-thoai-junior.json', rank: 'Junior', no: 2},
};
export const filesOf = s => FLOOR_FILES[floorOf(s)];
// the building's office floors you can ride to (thang máy 3 nút, Lily 22/11): floor 1 for every run, floor 2 for a Junior run (and up)
export const MAP_PAGES = {1: 'index.html', 2: 'tang-junior.html'};
export const mapsOf = s => (floorOf(s) === 'intern' ? [1] : [1, 2]);
// a floor's money: floor 1 = money in noi-that.json; Junior = money.junior over it (Lily 10/12: start = the promotion bonus, kpiBonus;
// the weekly pay stays floor 1's, "lương sau Tết" in cards-junior.json), paid every Friday with no last day (no paydays list).
const moneyOf = s => (floorOf(s) === 'junior' ? {weekly: NT.money.weekly, ...NT.money.junior} : NT.money);
const isPayday = s => { const m = moneyOf(s); return m.paydays ? m.paydays.includes(s.day) : weekday(s.day) === 4; };
// A Junior run's room (Lily 22/11, kept 10/12): the room of the last floor-1 run that reached Junior (the profile keeps it), with its
// money left, plus the promotion bonus. Every new Junior run starts again from that same room. No room carried over = the small room
// with the bed and laptop only. Called once, on a run made with newGame({floor: 'junior'}).
export function startJuniorHome(s, carried = null) {
  if (!NT || floorOf(s) !== 'junior') return null;
  s.home = carried ? JSON.parse(JSON.stringify(carried)) : {wallet: 0};
  s.home.wallet = (s.home.wallet || 0) + NT.money.junior.start; s.home.paid = [];
  return ensureHome(s);
}
// Friday night (paydays in noi-that.json): weekly allowance, plus a bonus when the week's KPI was met. Once per day, kept in home.paid.
function payday(s, kpi) {
  const h = ensureHome(s); if (!h || !isPayday(s) || h.paid.includes(s.day)) return null;
  const m = moneyOf(s), pay = {weekly: m.weekly, kpi: kpi?.ok ? m.kpiBonus : 0};
  h.wallet += pay.weekly + pay.kpi; h.paid.push(s.day);
  return pay;
}
// Chợ Trọ opens with chị Mai's message (noi-that.json unlock.card): it arrives on the laptop the first evening after you helped her twice.
// It is not a morning card and takes no card slot, so the balance stays as it was (Lily 17/11). From then on the laptop shows "Chợ Trọ".
export const shopOpen = s => !!NT && (floorOf(s) !== 'intern' || hasFlag(s, NT.unlock.flag));   // on the Junior floor it is open from day 1
export const shopInvite = s => (NT && !shopOpen(s) && requiresOk(s, NT.unlock.card.requires) ? NT.unlock.card : null);
export function answerShopInvite(s, index) {
  const c = shopInvite(s), ch = c?.choices[index]; if (!ch) return null;
  (ch.addFlags || []).forEach(f => addFlag(s, f)); addFlag(s, NT.unlock.flag);
  return {got: {}, comment: ch.comment || null, label: ch.label};
}
// Gifts (Lily 10/12): an item with grantedBy is never sold; it is yours the evening its flag is (cards-junior.json: the bottle from EO_GIAI,
// Na's mug from NA_DU_HOC). Returns the items just given, for the page's toast; they wait in the box, or the page places them.
export function grantGifts(s) {
  if (!ensureHome(s)) return [];
  const got = NT.items.filter(it => it.grantedBy && !ownedCount(s, it.id) && hasFlag(s, it.grantedBy));
  for (const it of got) s.home.owned[it.id] = 1;
  return got;
}
export function canBuy(s, id) {
  const it = itemById(id), h = ensureHome(s);
  if (!it || !h) return {ok: false, why: 'Không có món này'};
  if (it.grantedBy) return {ok: false, gift: true, sold: !!h.owned[id], why: 'Quà tặng, không bán'};
  if (!shopOpen(s)) return {ok: false, why: 'Chợ Trọ chưa mở'};
  if (it.floor && it.floor !== floorOf(s)) return {ok: false, locked: true, why: 'Mở ở tầng Junior'};   // shown, not sold, until that floor
  if ((h.owned[id] || 0) >= (it.max || 1)) return {ok: false, sold: true, why: 'Đã có'};
  if (it.price > h.wallet) return {ok: false, why: `Thiếu ${it.price - h.wallet} nghìn`};
  const old = inSlot(s, it.slot);   // a second bed or desk takes the slot: the one there goes in the box, so it needs a box (Lily 14/12)
  if (old && !hasBox(s)) return {ok: false, why: `Cần thùng đồ để cất ${itemById(old.id).name.toLowerCase()}`};
  return {ok: true};
}
// buying never places: the page then places it (no box, or the box itself) or it waits in the box. Returns {item, mustPlace}.
// A room is moved into at once: everything owned waits for the new room (in the box, or placed by the page without one).
// A wallpaper or floor is put on at once: the one it replaces stays owned, to switch back in Chợ Trọ.
export function buyItem(s, id) {
  if (!canBuy(s, id).ok) return null;
  const it = itemById(id), h = s.home; h.wallet -= it.price; h.owned[id] = (h.owned[id] || 0) + 1; s.counters.bought = (s.counters.bought || 0) + 1;   // KPI "mua một món ở Chợ Trọ"
  if (it.room) { h.room = it.room; ensureHome(s); return {item: it, moved: true, badge: completeStyles(s)}; }
  if (it.surface) useSurface(s, id);
  return {item: it, mustPlace: !it.surface && mustPlace(s, id), badge: completeStyles(s)};
}
export const surfaceOn = (s, kind) => itemById(placedHere(s).find(p => itemById(p.id)?.surface === kind)?.id);   // null = the landlord's paint / planks
export function useSurface(s, id) {
  const it = itemById(id); if (!it?.surface || !ownedCount(s, id)) return false;
  const here = placedHere(s), i = here.findIndex(p => itemById(p.id)?.surface === it.surface);
  if (i >= 0) here.splice(i, 1);
  here.push({id, x: 0, z: 0, rot: 0}); return true;
}
// Room styles (noi-that.json styles, Lily 18/11): own every item of a style (bought, placed or not) and its badge flag is yours, once.
export const styleOf = id => NT?.styles?.find(st => st.items.includes(id)) || null;
export const styleProgress = (s, st) => [st.items.filter(id => ownedCount(s, id) > 0).length, st.items.length];
// gives the badges you have just completed; returns the first new one ({style, flag}) for the page's toast, or null
export function completeStyles(s) {
  let got = null;
  for (const st of NT?.styles || []) {
    const [n, all] = styleProgress(s, st);
    if (n === all && !hasFlag(s, st.badge)) { addFlag(s, st.badge); got ||= {style: st, flag: st.badge}; }
  }
  return got;
}
// the box itself, and anything bought before the box, has nowhere to wait: it goes straight into the room
export const mustPlace = (s, id) => !hasBox(s) || id === NT?.box;
// x, z = floor corner after rotation (same as noi-that.js placeItem), rot = quarter turns; a slot item ignores them and goes to its slot.
// The page checks the spot is free (it knows the walls and the walk grid); the engine keeps the counts honest. Returns the index or -1.
// A slot holds one thing (Lily 14/12: styled beds and desks share the slots giuong and ban_hoc): what was in it goes back in the box.
export const inSlot = (s, slot) => (slot ? placedHere(s).find(p => itemById(p.id)?.slot === slot) || null : null);
export function putItem(s, id, x, z, rot = 0) {
  const it = itemById(id); if (!it || !unplaced(s).some(u => u.item.id === id)) return -1;
  const slot = it.slot && homeRoom(s).slots?.[it.slot];
  const here = placedHere(s), old = inSlot(s, it.slot);
  if (old) { if (!hasBox(s)) return -1; here.splice(here.indexOf(old), 1); }
  here.push(slot ? {id, x: slot.x, z: slot.z, rot: slot.rot || 0} : {id, x, z, rot: rot % 4});
  return here.length - 1;
}
export function moveItem(s, index, x, z, rot = 0) {
  const p = placedHere(s)[index], it = p && itemById(p.id); if (!it || it.slot) return false;
  Object.assign(p, {x, z, rot: rot % 4}); return true;
}
export const canStore = (s, index) => { const p = placedHere(s)[index]; return !!p && hasBox(s) && p.id !== NT.box; };
export function storeItem(s, index) { if (!canStore(s, index)) return false; placedHere(s).splice(index, 1); return true; }

// Tiệc tất niên (su-kien.json stars, Lily 15/12): at 17:55 of a special day with rules.star, the room votes the star of the year.
// Pin under lowPin wins over all; otherwise the afternoons of the whole run, counted by group (work, people, canteen): the group done most
// gives its title, two groups level give "tie" (Lily 15/12: by what the player did most, not Uy tín against Quan hệ, which nearly always lost).
export function partyStar(s, cards) {
  const c = s.today.specialId && cardById(cards, s.today.specialId), st = c?.rules?.star && eventById(c.event)?.stars;
  if (!st || s.today.star) return null;
  const n = Object.entries(st.groups).map(([g, ids]) => [g, ids.reduce((a, id) => a + (s.counters.actions[id] || 0), 0)]).sort((a, b) => b[1] - a[1]);
  const k = s.stats.pin < st.lowPin ? 'pin' : n[0][1] === n[1]?.[1] ? 'tie' : n[0][0], t = st.titles[k];
  s.today.star = k; addFlag(s, st.badge); s.today.notes.push(`${st.intro}: "${t.title}". ${t.line}`);
  return k;
}
// 17:55: the only moment burnout and early dismissal are checked (the afternoon can still save you).
// cards (the page and the bots pass them): a special day's 17:55 rules run first (partyStar)
export function endOfDay(s, cards = null) {
  if (cards) partyStar(s, cards);
  if (s.week) for (const k of STATS) s.week.low[k] = Math.min(s.week.low[k], s.stats[k]);   // KPI "giữ Pin từ 30" looks at 17:55
  const d = s.today.delta, net = d.xp + d.ut + d.qh;   // the day strip on the share card: g = a day that gained, r = ended with Pin under 20
  if (!s.today.extra) (s.dayLog ||= {})[s.day] = {g: net > 0 ? 1 : 0, r: s.stats.pin < 20 ? 1 : 0};
  if (s.stats.pin <= 0) s.ending = 'burnout';
  else if (floorOf(s) !== 'intern') watchDismissal(s);   // tầng Junior: no Uy tín floor and no day 40; Quan hệ falling fast starts the dismissal chain
  else if (s.stats.ut < 10) s.ending = 'fired';
  else if (isLastDay(s)) s.ending = 'review';   // day 40 evaluation arrives in step 3
  if (s.ending) s.part = 'over';
  return s.ending;
}
// Evening at the rented room (after 17:55 passed): sometimes a night message, never on Friday (the weekend screen follows).
export function drawNight(s, cards, rng = Math.random) {
  if (s.part !== 'evening' || s.today.nightDrawn) return null;
  s.today.nightDrawn = true;
  // tầng Junior, before the usual draw: chị Thảo's "nhắc nhẹ" (dismissal step 1), a night card with its own day (HH_A_HOI), a night follow-up
  const own = floorOf(s) !== 'intern' && juniorNight(s, cards);
  if (own) { s.today.nightCardId = own.id; addUnique(s.used, own.id); return own; }
  if (weekday(s.day) === 4) return null;
  const phase = phaseOf(s.day);
  const pool = cards.filter(c => isNightCard(c) && (c.phases || []).includes(phase) && !s.used.includes(c.id) && requiresOk(s, c.requires) && eventOk(s, c));
  // type 'visit': a colleague comes over to work. The first one arrives the first evening it is unlocked (Quan hệ >= 70),
  // and it is the colleague you are closest to; later visits wait in the normal pool.
  const visits = pool.filter(isVisit), firstVisit = !cards.some(c => isVisit(c) && s.used.includes(c.id));
  const c = visits.length && firstVisit ? visits.reduce((a, b) => ((s.close[b.npc] ?? 0) > (s.close[a.npc] ?? 0) ? b : a))
          : pool.length && rng() < NIGHT_CARD_CHANCE ? weighted(pool, rng) : null;
  if (c) { s.today.nightCardId = c.id; addUnique(s.used, c.id); }
  return c;
}
export const tonightsCard = (s, cards) => (s.today.nightCardId && !s.today.nightDone ? cardById(cards, s.today.nightCardId) : null);
/* ---------- Where the player is: the office by day; the rented room after 17:55 and at weekends ---------- */
export const isAtHome = s => s.part === 'weekend' || (s.part === 'evening' && !!s.today.atHome);
export function goHome(s) { if (s.part === 'evening') s.today.atHome = true; }
// Friday evening -> weekend screen: Pin +20 first, then sometimes a weekend card.
export function nextDay(s, cards, rng = Math.random) {
  if (floorOf(s) !== 'intern') updateOffers(s);       // tầng Junior: end of the day, after the evening: invitations open, pause, reopen
  if (s.today.extra) { wakeUp(s, cards, rng, endExtraDay); return {weekend: false}; }   // the day outside the calendar is over: the held day starts
  if (weekday(s.day) === 4) {
    const kpi = scoreWeek(s), pay = payday(s, kpi);
    s.part = 'weekend'; s.today = freshToday(); s.today.kpiResult = kpi;
    const got = applyEffects(s, {pin: 20});
    const phase = phaseOf(s.day + 3);
    const pool = cards.filter(c => c.type === 'weekend' && (c.phases || []).includes(phase) && !s.used.includes(c.id) && requiresOk(s, c.requires) && eventOk(s, c));
    const c = pool.length && rng() < WEEKEND_CARD_CHANCE ? weighted(pool, rng) : null;
    if (c) { s.today.cardId = c.id; addUnique(s.used, c.id); }
    return {weekend: true, got, card: c, kpi, pay};
  }
  s.day += 1; wakeUp(s, cards, rng);
  return {weekend: false};
}
export function endWeekend(s, cards, rng = Math.random) { s.day += 3; wakeUp(s, cards, rng); }
// waking up: Pin +5, then the morning starts; the gain is kept on today.wake (not in the day's summary) so the page can announce it once
function wakeUp(s, cards, rng, start = startMorning) { const got = applyEffects(s, {pin: giftWake(s) + (s.bonusWake || 0)}); s.bonusWake = 0; start(s, cards, rng); s.today.wake = got; }


/* ---------- tầng Junior: the rules floor 1 does not have (Plan story tầng Junior, "Dữ liệu và engine cần đổi khi code") ----------
   Data: nhip-choi-junior.json (useRhythm), danh-gia-junior.json + handbook-junior.json (useReview), cards-junior.json.
   Everything here runs only for a run with s.floor set (floorOf(s) !== 'intern'), so floor 1 plays exactly as before. */

// The afternoon starts (morning card answered, mini-game played, offer put off...): a hidden KPI due today is settled first.
function toAfternoon(s) { s.part = 'afternoon'; if (s.hidden && !s.today.extra && s.day >= s.hidden.day) settleHidden(s); }
// a morning with nothing left to answer (no card drawn): on to the afternoon, through toAfternoon so a hidden KPI is settled
export function endMorning(s) { if (s.part !== 'morning') return; s.today.cardDone = true; toAfternoon(s); }
function setMorningCard(s, c) { s.today.cardId = c.id; addUnique(s.used, c.id); s.history.push({day: s.day, card: c.id, npc: c.npc, heavy: !!c.heavy}); }

/* Hidden KPI (nhip-choi-junior.json kpi.hidden, "Hoàn hảo ngầm"): a card starts it (hiddenKpi); nobody says so. Friday of that week,
   when the afternoon starts, it is settled: met = onOk (flags, a line); missed = onFail.card takes the afternoon (HH_A_SAI, HH_B_SAI). */
function startHidden(s, id) {
  const k = (RH.kpi.hidden || []).find(x => x.id === id); if (!k) return;
  s.hidden = {id, base: {...s.counters.actions}, day: (weekOf(s.day) - 1) * 7 + 5};
}
function settleHidden(s) {
  const k = RH.kpi.hidden.find(x => x.id === s.hidden.id), g = k.goal, n = (s.counters.actions[g.action] || 0) - (s.hidden.base[g.action] || 0);
  s.hidden = null;
  if (n >= g.count) { (k.onOk?.addFlags || []).forEach(f => addFlag(s, f)); say(s, k.onOk?.line); }
  else if (k.onFail?.card) { s.today.afternoonCardId = k.onFail.card; addUnique(s.used, k.onFail.card); }
}
// the card that takes this afternoon (a hidden KPI missed): shown before any afternoon action
export const afternoonCard = (s, cards) => (s.today.afternoonCardId && !s.today.afternoonCardDone ? cardById(cards, s.today.afternoonCardId) : null);

// after any tầng Junior card: rules it starts (a timed rule until a card, a hidden KPI, next week's KPI)
function afterJuniorCard(s, c) {
  if (c.timedRule?.until) (s.timed ||= []).push({from: c.id, untilCard: c.timedRule.until, hud: c.timedRule.hud, actions: c.timedRule.actions || {}});
  if (c.hiddenKpi) startHidden(s, c.hiddenKpi);
  if (c.kpiNextWeek) s.kpiNext = {week: weekOf(s.day) + 1, id: c.kpiNextWeek};
}
// rules with an end: a number of days (mì gói, A2) or until a card is answered (trông hộ dự án, HI1 until HI2)
const activeTimed = s => (s.timed || []).filter(t => (t.until != null ? s.day <= t.until : !(s.played || []).includes(t.untilCard)));
// HUD lines for them, same on every map: "Đang trông hộ dự án của chị Hiền", "Mì gói: ăn trưa chỉ hồi nửa Pin"
export const timedLines = s => activeTimed(s).map(t => t.hud || `${t.name[0].toUpperCase()}${t.name.slice(1)}: ${t.text}`);

/* Bé Na (danh-gia-junior.json na): a hidden skill 0-10. Teaching and some choices raise it (effects.na); "Giao việc" goes wrong with a
   chance that falls as she learns (NA_NHAM the next working morning, at most onFail.max times). Her trial is read on day 45 (and 75). */
export const naOf = s => (RV?.na && floorOf(s) !== 'intern' ? (s.na ||= {skill: RV.na.start, hong: 0, nham: 0, trial: null}) : null);
export const naHere = s => !!naOf(s) && s.day >= (RV.na.fromDay || 1) && !hasFlag(s, RV.na.goneFlag);
export const naLine = s => { const n = naOf(s); return naHere(s) ? [...RV.na.hud].reverse().find(h => n.skill >= h.from)?.line || '' : ''; };
function delegate(s, a, id, rng) {
  const na = naOf(s); if (!na) return null;
  const safe = weekCount(s, id) === 1 && (a.safeWeeklyIfFlags || []).length > 0 && a.safeWeeklyIfFlags.every(f => hasFlag(s, f));   // E_NA: the first one each week never goes wrong
  if (!safe && rng() < Math.max(0, a.failChance.base + a.failChance.perSkill * na.skill)) {
    na.hong += 1;
    if (a.onFail?.card && na.nham < (a.onFail.max ?? Infinity)) { na.nham += 1; s.followups.push({card: a.onFail.card, due: nextWorkday(s.day + 1)}); }
    return null;                                             // nobody knows yet: the next morning tells
  }
  (s.counters.actionsOk ||= {})[id] = (s.counters.actionsOk[id] || 0) + 1;
  return null;
}
// mornings that belong to a rule, not to the draw (in this order): the biên bản, Na's trial, Na leaving, a card with its own day (HH_A)
function fixedMorning(s, cards) {
  const byTrigger = (kind, step) => cards.find(c => c.trigger?.kind === kind && (step == null || c.trigger.step === step));
  if (s.sack?.recordDay === s.day) { const c = byTrigger('sa_thai', 2); if (c) return c; }
  const na = naOf(s);
  if (na && naHere(s)) {
    const t = RV.na.trial, i = !na.trial ? 0 : na.trial === 'fail1' ? 1 : -1, step = t[i];
    if (step && s.day >= step.day) {
      const pass = na.skill >= step.minSkill && (step.maxHong == null || na.hong <= step.maxHong);
      na.trial = pass ? 'pass' : i === 0 && t[1] ? 'fail1' : 'fail2';
      const leave = byTrigger('na_truot_hai_lan');
      if (na.trial === 'fail2' && leave) na.leaveDay = nextWorkday(Math.max(s.day + 1, leave.trigger.day || 0));
      s.today.branch = pass ? 'pass' : 'fail';
      return byTrigger('na_thu_viec');
    }
    const leave = na.leaveDay && s.day >= na.leaveDay && byTrigger('na_truot_hai_lan');
    if (leave && !s.used.includes(leave.id)) return leave;
  }
  return cards.find(c => c.day === s.day && c.type !== 'unlock' && !c.when && !c.trigger && !s.used.includes(c.id) && roomOpen(s, c.room) && requiresOk(s, c.requires)) || null;
}
// the evening's own night card, before the usual draw: "nhắc nhẹ" (dismissal step 1), a night card with its own day (HH_A_HOI),
// then a night follow-up that is due (B2, HI_DEM); the last two keep floor 1's quiet Friday night
function juniorNight(s, cards) {
  if (s.today.nightForcedId) return cardById(cards, s.today.nightForcedId);
  const own = cards.find(c => c.day === s.day && isNightCard(c) && !c.trigger && !s.used.includes(c.id) && requiresOk(s, c.requires));
  if (own) return own;
  if (weekday(s.day) === 4) return null;
  for (const f of s.followups.filter(f => f.due <= s.day).sort((a, b) => a.due - b.due)) {
    const c = cardById(cards, f.card); if (!c || !isNightCard(c)) continue;
    s.followups.splice(s.followups.indexOf(f), 1);
    if (requiresOk(s, c.requires)) return c;
  }
  return null;
}

/* Invitations (danh-gia-junior.json endings): checked at the end of each day (nextDay). Met = open: the next morning the inviter waits
   instead of the morning card (one per morning), and the invitation stays in the Sổ tay until taken. Falling below = paused (the inviter
   texts pauseLine that evening); met again = open again, with no second visit. Taking one ends the run (s.ending 'offer', s.endingId). */
export const endingById = id => RV?.endings.find(e => e.id === id) || RV?.forced.find(e => e.id === id) || null;
const endingOk = (s, w) => requiresOk(s, w) && (!w.missionsAll || (!!HB && s.missionsDone.length >= HB.missions.length));
function updateOffers(s) {
  if (!RV || s.ending) return;
  s.offers ||= {};
  for (const e of RV.endings) {
    const ok = endingOk(s, e.when), st = s.offers[e.id];
    if (!st) { if (ok) s.offers[e.id] = {state: 'open', day: s.day, met: false}; continue; }
    if (st.state === 'open' && !ok && !e.neverPauses) { st.state = 'paused'; if (e.pauseLine) say(s, `${e.pauseLine.who[0].toUpperCase()}${e.pauseLine.who.slice(1)}: "${e.pauseLine.text}"`); }
    else if (st.state === 'paused' && ok) st.state = 'open';
  }
}
const offerToMeet = s => (RV?.endings || []).find(e => s.offers?.[e.id]?.state === 'open' && !s.offers[e.id].met) || null;
// the inviter waiting this morning (the page puts them at offer.room with a "!")
export const todaysOffer = s => (s.today.offerId && !s.today.offerDone && !s.ending ? endingById(s.today.offerId) : null);
// "Để em cân nhắc": the morning goes on to the afternoon; the invitation stays open in the Sổ tay
export function laterOffer(s) {
  const id = s.today.offerId; if (!id || s.today.offerDone) return false;
  s.offers[id].met = true; s.today.offerDone = true; s.today.cardDone = true; toAfternoon(s);
  return true;
}
// "Nhận và kết thúc" (the page asks twice): the run is over with this ending
export function acceptOffer(s, id) {
  const st = s.offers?.[id]; if (!st || st.state !== 'open' || s.ending) return null;
  st.state = 'taken'; st.met = true; if (s.today.offerId === id) s.today.offerDone = true;
  s.ending = 'offer'; s.endingId = id; s.part = 'over';
  return endingById(id);
}
// what an ending still needs, as parts the page can word: stats, closeness, flags, actions, missions, day
export function offerMissing(s, w) {
  const out = [];
  for (const [k, v] of Object.entries(w.stats || {})) if (s.stats[k] < v) out.push({kind: 'stat', key: k, need: v, have: s.stats[k]});
  for (const [k, v] of Object.entries(w.closeness || {})) if ((s.close[k] ?? 0) < v) out.push({kind: 'closeness', key: k, need: v, have: s.close[k] ?? 0});
  for (const [k, v] of Object.entries(w.actions || {})) if ((s.counters.actions[k] || 0) < v) out.push({kind: 'action', key: k, need: v, have: s.counters.actions[k] || 0});
  for (const f of w.flags || []) if (!hasFlag(s, f)) out.push({kind: 'flag', key: f});
  for (const f of w.notFlags || []) if (hasFlag(s, f)) out.push({kind: 'notFlag', key: f});
  if (w.missionsAll && HB && s.missionsDone.length < HB.missions.length) out.push({kind: 'missions', need: HB.missions.length, have: s.missionsDone.length});
  if (w.minDay && s.day < w.minDay) out.push({kind: 'day', need: w.minDay, have: s.day});
  return out;
}
// the Sổ tay's "Kết cục đang mở": every ending with its state (locked, open, paused, taken) and what it still needs
export const offerList = s => (RV?.endings || []).map(e => ({ending: e, state: s.offers?.[e.id]?.state || 'locked', missing: offerMissing(s, e.when)}));
// "sắp treo" (Lily): an open invitation whose stat or closeness is only warnMargin points or less above its bar. One HUD line each.
export function offerWarnings(s) {
  const out = [];
  for (const e of RV?.endings || []) {
    if (s.offers?.[e.id]?.state !== 'open' || e.neverPauses) continue;
    const bars = [...Object.entries(e.when.stats || {}).map(([k, v]) => [STAT_NAME[k], s.stats[k] - v]),
                  ...Object.entries(e.when.closeness || {}).map(([k, v]) => [`Thân thiết ${NPC_NAME[k] || k}`, (s.close[k] ?? 0) - v])];
    for (const [label, left] of bars) if (left >= 0 && left <= RV.warnMargin) out.push({ending: e, label, left, line: `Lời mời ${e.title} sắp bị treo: ${label} chỉ còn hơn mốc ${left} điểm.`});
  }
  return out;
}

/* Dismissal (danh-gia-junior.json forced "fired" watch): at 17:55, from day 10, Quan hệ down `drop` from its highest (or still under
   orBelow.qh from day 30) = chị Thảo's "nhắc nhẹ" that night (late by thaoDelay.days when you are close to her). Win back `recover`
   points within `days` and it is over (the highest counts again from there); if not, the biên bản the next working morning, then `days`
   more with Tám chuyện and Ăn trưa counting double; still not back by then (or `orDropWhileWatched` lower) = phòng họp riêng at 17:55. */
const watchOf = () => RV?.forced?.find(f => f.watch)?.watch || null;
function watchDismissal(s) {
  const w = watchOf(); if (!w) return;
  const qh = s.stats.qh, peak = s.qhPeak ?? qh, y = w.yellow, sk = s.sack;
  if (!s.sackTip && peak - qh >= w.tip.drop) { s.sackTip = true; say(s, w.tip.line); }
  if (!sk?.step) {
    const bad = s.day >= y.fromDay && (peak - qh >= y.drop || (s.day >= y.orBelow.fromDay && qh < y.orBelow.qh));
    if (!bad) { s.sack = null; return; }
    const late = (s.close[w.thaoDelay.npc] ?? 0) >= w.thaoDelay.closeness ? w.thaoDelay.days : 0;
    s.sack = {pending: sk?.pending ?? s.day + late};
    if (s.day < s.sack.pending) return;
    s.sack = {step: 1, base: qh, until: s.day + y.days, d1: s.day}; s.today.nightForcedId = y.card;
    return;
  }
  const recover = sk.step === 1 ? y.recover : w.record.recover;
  if (sk.step < 3 && qh - sk.base >= recover) { s.sack = null; s.qhPeak = qh; return; }   // won back: watched no more (doc chưa ghi: tạm, như bot)
  if (sk.step === 1 && s.day >= sk.until) { const d = nextWorkday(s.day + 1); s.sack = {...sk, step: 2, until: s.day + w.record.days, low: qh, recordDay: d, d2: d}; return; }
  if (sk.step === 2 && (s.day >= sk.until || qh <= sk.low - w.meeting.orDropWhileWatched)) { s.sack.step = 3; s.today.forcedCardId = w.meeting.card; s.used.push(w.meeting.card); }
}
// 17:55 card that cannot wait (phòng họp riêng): the page shows it before the evening; answering it ends the run (card.ending)
export const forcedCard = (s, cards) => (s.today.forcedCardId && !s.today.forcedCardDone ? cardById(cards, s.today.forcedCardId) : null);
// HUD line while the biên bản runs: "Đang trong diện theo dõi"
export const watchLine = s => (s.sack?.step === 2 ? watchOf()?.record.hud || '' : '');
// the dismissal paper: the run's real slips (flags, KPIs ignored), at most maxLines - 1 of them, then the silly last line
export function firedReport(s) {
  const f = RV.forced.find(x => x.watch), ignored = (s.kpiLog || []).filter(k => k.ignored).length;
  const lines = f.violations.filter(v => (v.flag ? hasFlag(s, v.flag) : ignored >= v.kpiIgnored)).map(v => v.line).slice(0, f.maxLines - 1);
  lines.push(hasFlag(s, f.lastLine.ifFlag) ? f.lastLine.line : f.lastLine.else);
  const stats = f.stats.replace('{qh}', s.stats.qh).replace('{qhPeak}', s.qhPeak ?? s.stats.qh).replace('{d1}', s.sack?.d1 ?? '').replace('{d2}', s.sack?.d2 ?? '');
  return {ending: f, lines, stats};
}

/* ---------- Handbook missions ---------- */
export function recordTalk(s, npc) { if (!NPC_IDS.includes(npc) && !(npc in s.close)) return; addUnique(s.counters.talked, npc); if (s.week) addUnique(s.week.talked ||= [], npc); }   // the week's list: KPI "chào n người"
export function recordRoom(s, room) { if (room) addUnique(s.counters.rooms, room); }
const RANK = {truot: 0, dat: 1, xuat_sac: 2};
function missionDone(s, g) {
  switch (g.type) {
    case 'talk_all_npcs': return g.npcs.every(n => s.counters.talked.includes(n));
    case 'visit_all_rooms': return g.rooms.every(r => s.counters.rooms.includes(r));
    case 'action_count': return (s.counters.actions[g.action] || 0) >= g.count;
    case 'gossip_distinct_npcs': return s.counters.gossipWith.length >= g.count;
    case 'minigame_result': { // by milestone day (days: [12, 26]) or by game id (minigames: [...])
      const results = g.days ? g.days.map(d => s.counters.minigameDays?.[d]) : g.minigames.map(m => s.counters.minigames[m]);
      const ok = r => r != null && RANK[r] >= RANK[g.minResult]; return g.anyOf ? results.some(ok) : results.every(ok); }
    case 'closeness_any': return Object.entries(s.close).some(([n, v]) => v >= g.min && (!g.npcs || g.npcs.includes(n)));
    case 'has_flag': case 'flag': return hasFlag(s, g.flag);
    case 'kpi_done': return kpiOkCount(s) >= g.count;                     // tầng Junior: "nhận và đạt KPI 3 tuần"
    case 'minigame_grade': return gradeCount(s, g.grades) >= g.count;     // tầng Junior: "đạt mini-game một lần"
    default: return false;
  }
}
const kpiOkCount = s => (s.kpiLog || []).filter(k => k.ok).length;
const gradeCount = (s, grades) => Object.values(s.counters.minigameDays || {}).filter(r => grades.includes(r)).length;
export function missionProgress(s, g) {
  switch (g.type) {
    case 'talk_all_npcs': return [g.npcs.filter(n => s.counters.talked.includes(n)).length, g.npcs.length];
    case 'visit_all_rooms': return [g.rooms.filter(r => s.counters.rooms.includes(r)).length, g.rooms.length];
    case 'action_count': return [Math.min(g.count, s.counters.actions[g.action] || 0), g.count];
    case 'gossip_distinct_npcs': return [Math.min(g.count, s.counters.gossipWith.length), g.count];
    case 'kpi_done': return [Math.min(g.count, kpiOkCount(s)), g.count];
    case 'minigame_grade': return [Math.min(g.count, gradeCount(s, g.grades)), g.count];
    case 'closeness_any': return [Math.min(g.min, Math.max(0, ...Object.entries(s.close).filter(([n]) => !g.npcs || g.npcs.includes(n)).map(([, v]) => v))), g.min];   // người thân nhất / mốc thân
    default: return [missionDone(s, g) ? 1 : 0, 1];                      // việc làm một lần (cờ, mini-game theo ngày): 0/1 → 1/1
  }
}
// Call after anything changes; returns newly finished missions (rewards already applied).
export function checkMissions(s, handbook) {
  if (!s.flags.includes('co_so_tay')) return [];
  const fresh = [];
  for (const m of handbook.missions) {
    if (s.missionsDone.includes(m.id) || !missionDone(s, m.goal)) continue;
    s.missionsDone.push(m.id);
    const got = applyEffects(s, m.reward);
    fresh.push({mission: m, got});
  }
  if (fresh.length && s.missionsDone.length === handbook.missions.length) (handbook.rewardOnAll?.addFlags || []).forEach(f => addFlag(s, f));
  return fresh;
}

/* ---------- Day 40: the review (content in danh-gia.json) ---------- */
// Part 1: three badges from the dossier ("Nhân viên mới gương mẫu" first if you have it). Kept in the save so a reload shows the same.
export function dossier(s, rv, rng = Math.random) {
  if (s.dossier) return s.dossier;
  // room-style badges (group "phong_cach") stay out of the review
  const have = Object.keys(rv.badges).filter(f => hasFlag(s, f) && !rv.badges[f].group), always = have.includes(rv.dossier.always) ? [rv.dossier.always] : [];
  const rest = have.filter(f => !always.includes(f));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  s.dossier = [...always, ...rest].slice(0, rv.dossier.pick);
  return s.dossier;
}
function whenOk(s, w, ctx) {
  if (!w) return true;
  if (w.missionsAll && !ctx.missionsAll) return false;
  if (w.notJunior && ctx.junior) return false;
  if (w.anyOf && !w.anyOf.some(x => whenOk(s, x, ctx))) return false;
  return requiresOk(s, w);
}
// Part 3: the verdict. Applies the Quan hệ bonus once, then takes the first ending whose conditions match.
export function review(s, handbook, rv) {
  if (!s.reviewed) {
    s.reviewed = true;
    if (s.stats.qh >= rv.qhBonus.qh) s.reviewBonus = applyEffects(s, rv.qhBonus.effects);
  }
  const missing = handbook.missions.length - s.missionsDone.length;
  const ctx = {missionsAll: missing === 0, junior: false};
  const jr = rv.endings.find(e => e.id === 'junior');
  ctx.junior = !!jr && whenOk(s, jr.when, ctx);
  const e = rv.endings.find(x => whenOk(s, x.when, ctx)) || rv.endings.at(-1);
  let verdict = e.verdict;
  const need = jr?.when?.stats || {}, pointsOk = ['xp', 'ut'].every(k => s.stats[k] >= (need[k] ?? 0));
  if (pointsOk && missing > 0 && e.verdictMissions) verdict = e.verdictMissions.replace('{n}', missing);
  else if (pointsOk && s.stats.qh < (need.qh ?? 0) && e.verdictQh) verdict = e.verdictQh;
  s.endingId = e.id;
  return {ending: e, verdict, missing, bonus: s.reviewBonus || null, bonusLine: s.reviewBonus ? rv.qhBonus.line : null};
}

/* ---------- Saving: the engine only talks to a store with load/save/clear ---------- */
// Today: the browser. On a server: implement the same three async methods against an API + database.
export class BrowserSaveStore {
  constructor(key = 'ssns-floor1-save') { this.key = key; }
  async load() { try { const s = JSON.parse(localStorage.getItem(this.key)); return s && s.v === SAVE_VERSION ? s : null; } catch { return null; } }
  async save(state) { try { localStorage.setItem(this.key, JSON.stringify(state)); } catch { /* private mode: play without saving */ } }
  async clear() { try { localStorage.removeItem(this.key); } catch { /* nothing saved */ } }
}

/* ---------- Data check for noi-that.json (models: names of the builders in noi-that.js, when the page has them) ---------- */
export function validateFurniture(data, cardData = null, models = null) {
  const problems = [], cats = new Set((data.shop?.categories || []).map(c => c.id)), ids = new Set();
  for (const it of data.items || []) {
    if (!it.id || ids.has(it.id)) problems.push(`món "${it.id}" thiếu id hoặc trùng`); ids.add(it.id);
    for (const k of ['name', 'desc', 'perk', 'model']) if (!it[k]) problems.push(`${it.id}: thiếu ${k}`);
    if (!(it.price > 0) && !it.grantedBy) problems.push(`${it.id}: giá phải > 0`);   // a gift (grantedBy) is 0, checked below
    if (!Array.isArray(it.size) || it.size.length !== 2) problems.push(`${it.id}: size cần [rộng, sâu]`);
    if (!cats.has(it.category)) problems.push(`${it.id}: nhóm "${it.category}" chưa có trong shop.categories`);
    if (it.slot && !Object.values(data.rooms || {}).some(r => r.slots?.[it.slot])) problems.push(`${it.id}: chỗ cố định "${it.slot}" không có phòng nào`);
    if (models && !models.includes(it.model)) problems.push(`${it.id}: noi-that.js chưa có hàm dựng "${it.model}"`);
  }
  if (data.box && !ids.has(data.box)) problems.push(`box "${data.box}" không phải một món`);
  const inStyle = new Set();
  for (const st of data.styles || []) {
    if (!st.id || !st.name || !st.badge || !(st.items || []).length) problems.push(`bộ "${st.id}": cần id, name, badge, items`);
    for (const id of st.items || []) { if (!ids.has(id)) problems.push(`bộ ${st.id}: món "${id}" không có`); if (inStyle.has(id)) problems.push(`món ${id} nằm ở hai bộ`); inStyle.add(id); }
    if (cardData && !(cardData.flagsBadges || []).includes(st.badge)) problems.push(`bộ ${st.id}: cờ "${st.badge}" chưa có trong flagsBadges của cards.json`);
  }
  for (const k of ['start', 'weekly', 'kpiBonus']) if (!(data.money?.[k] >= 0)) problems.push(`money.${k} thiếu`);
  for (const k of ['start', 'kpiBonus']) if (!(data.money?.junior?.[k] >= 0)) problems.push(`money.junior.${k} thiếu`);   // weekly: floor 1's unless given
  for (const it of data.items || []) {
    if (it.room && !data.rooms?.[it.room]) problems.push(`${it.id}: phòng "${it.room}" không có trong rooms`);
    if (it.surface && (!['wall', 'floor'].includes(it.surface) || (it.colors || []).length !== 2)) problems.push(`${it.id}: surface cần "wall" hoặc "floor" và colors [2 màu]`);
    if (it.floor && it.floor !== 'junior') problems.push(`${it.id}: floor "${it.floor}" lạ (chỉ có "junior")`);
    if (it.grantedBy && (it.price !== 0 || (data.styles || []).some(st => st.items.includes(it.id)))) problems.push(`${it.id}: quà tặng cần giá 0 và không nằm trong bộ nào`);
  }
  for (const [id, r] of Object.entries(data.rooms || {})) if (!Array.isArray(r.size) || r.size[0] < 9 || r.size[1] < 7) problems.push(`phòng ${id}: size tối thiểu [9, 7] (bếp, cửa, nhà vệ sinh cố định)`);
  const inv = data.unlock?.card;
  if (!data.unlock?.flag || !inv?.intro || !(inv.choices || []).length) problems.push('unlock cần flag và card (intro, choices)');
  if (cardData) { const flags = [...(cardData.flagsBadges || []), ...(cardData.flagsHidden || [])];
    if (!flags.includes(data.unlock?.flag)) problems.push(`cờ mở Chợ Trọ "${data.unlock?.flag}" chưa khai báo trong cards.json`); }
  return problems;
}

/* ---------- Data check for nhip-choi.json ---------- */
export function validateRhythm(data, cardData) {
  const problems = [], goals = ['action_count', 'stat_min', 'stat_gain', 'action_ok_count', 'action_max', 'talk_count', 'talk_npc', 'tea_count', 'buy_count', 'minigame_ok'], actions = data.actions || ACTIONS;
  const [lo, hi] = data.kpi?.count || [1, 1];
  if (data.kpi?.pool && !(lo >= 1 && hi >= lo)) problems.push(`kpi.count [${lo}, ${hi}] lạ`);
  if (data.kpi?.pool && hi > 1 && !data.kpi.title) problems.push('kpi.title (tên KPI nhiều việc) còn thiếu');
  for (const k of [...(data.kpi?.pool || []), ...(data.kpi?.hidden || [])]) {
    if (!k.id || !k.title) problems.push(`KPI thiếu id/title`);
    if (!goals.includes(k.goal?.type)) problems.push(`KPI ${k.id}: goal.type "${k.goal?.type}" lạ (${goals.join(', ')})`);
    if (k.goal?.action && !actions[k.goal.action]) problems.push(`KPI ${k.id}: action "${k.goal.action}" lạ`);
    if ((data.kpi?.hidden || []).includes(k)) { if (k.onFail?.card && cardData && !cardData.cards.some(c => c.id === k.onFail.card)) problems.push(`KPI ẩn ${k.id}: lá "${k.onFail.card}" không có`); continue; }
    if (k.goal?.stat && !STATS.includes(k.goal.stat)) problems.push(`KPI ${k.id}: stat "${k.goal.stat}" lạ`);
    if (k.goal?.type === 'talk_npc' && !(data.npcs || NPC_IDS).includes(k.goal.npc) && !NPC_IDS.includes(k.goal.npc)) problems.push(`KPI ${k.id}: npc "${k.goal.npc}" lạ`);
    if (k.goal?.type === 'tea_count' && k.goal.kind && !TEA[k.goal.kind]) problems.push(`KPI ${k.id}: loại trà sữa "${k.goal.kind}" lạ`);
    if (!k.side && (!k.reward || !k.lineOk || !k.lineFail)) problems.push(`KPI ${k.id}: thiếu reward / lineOk / lineFail`);   // a side task only joins: the lead's reward and lines are the week's
    if (k.side && k.cost == null && !['talk_count', 'talk_npc', 'tea_count', 'buy_count', 'minigame_ok', 'action_count', 'action_ok_count'].includes(k.goal?.type)) problems.push(`KPI ${k.id}: việc phụ dạng chỉ số cần cost`);
  }
  const badge = data.kpi?.badge;
  if (badge && cardData && !(cardData.flagsBadges || []).includes(badge.flag)) problems.push(`KPI badge "${badge.flag}" chưa có trong flagsBadges của cards.json`);
  if (cardData && (data.specialDays?.weeks || []).length && !cardData.cards.some(isSpecialDay)) problems.push('Có tuần ngày đặc biệt nhưng cards.json chưa có lá special_day');
  return problems;
}

/* ---------- Data check: catches typos in cards.json before they break a run ---------- */
// floor: the lists of another floor (tầng Junior: {rooms: cards rooms.ids, npcs: nhip-choi npcs + the floor-1 people who still appear,
// actions: nhip-choi actions}); left out = floor 1's
export function validateCards(data, floor = {}) {
  const cards = data.cards, ids = new Set(cards.map(c => c.id)), flags = new Set([...(data.flagsBadges || []), ...(data.flagsHidden || []), 'co_so_tay']);
  const rooms = floor.rooms || ROOM_IDS, npcs = floor.npcs || NPC_IDS, actions = floor.actions || ACTIONS, visitors = floor.npcs || VISITORS;
  const problems = [];
  for (const c of cards) {
    if (c.type === 'unlock' && (![c.unlocks].flat().every(r => rooms.includes(r)) || !c.day)) problems.push(`${c.id}: lá mở phòng thiếu unlocks/day`);
    if (c.type === 'visit' && (c.when !== 'night' || !visitors.includes(c.npc))) problems.push(`${c.id}: lá ghé phòng cần when "night" và npc là một trong ${visitors.join(', ')}`);
    if (c.sceneAt && !(c.sceneAt in PLACES)) problems.push(`${c.id}: sceneAt "${c.sceneAt}" lạ`);
    if (c.sceneAt && (c.when || !c.room)) problems.push(`${c.id}: lá có sceneAt phải là lá buổi sáng có room (người rủ đứng chờ ở đó)`);
    if (c.room && !rooms.includes(c.room) && !(c.room in PLACES)) problems.push(`${c.id}: phòng "${c.room}" lạ`);
    if (c.when && !['night', 'midday'].includes(c.when)) problems.push(`${c.id}: when "${c.when}" lạ`);
    if (c.stage && typeof c.stage === 'object') { const st = c.stage;   // a string stage (tầng Junior SA_PHONG_HOP) names a scene the page owns
      if (!STAGE_MAPS.includes(st.map) || !st.spot) problems.push(`${c.id}: stage cần map (${STAGE_MAPS.join(', ')}) và spot`);
      if (c.when === 'night' && st.map !== 'home') problems.push(`${c.id}: lá tối có stage phải ở map "home"`);
      if (c.when === 'midday' && st.map !== 'office') problems.push(`${c.id}: lá giữa buổi có stage phải ở map "office"`);
      for (const n of st.people || []) if (!npcs.includes(n) && !EXTRA_PEOPLE.includes(n) && n !== 'client') problems.push(`${c.id}: người "${n}" lạ trong stage`); }
    if (c.when === 'midday' && !c.stage && !floor.rooms) problems.push(`${c.id}: lá giữa buổi cần stage`);   // tầng Junior: scenes are text for now (scene)
    if (isSpecialDay(c)) for (const [a, r] of Object.entries(c.rules?.actions || {})) {
      if (!actions[a]) problems.push(`${c.id}: rules.actions "${a}" không phải việc buổi chiều`);
      if (r.replaceWith && !actions[r.replaceWith]) problems.push(`${c.id}: replaceWith "${r.replaceWith}" không phải việc buổi chiều`);
      for (const k of Object.keys(r)) if (!['off', 'mult', 'add', 'replaceWith'].includes(k)) problems.push(`${c.id}: luật "${k}" lạ ở ${a}`); }
    if (c.npc && !npcs.includes(c.npc) && !EXTRA_PEOPLE.includes(c.npc) && c.npc !== 'client') problems.push(`${c.id}: npc "${c.npc}" lạ`);
    for (const ch of c.choices || []) for (const n of Object.keys(ch.close || {})) if (!npcs.includes(n)) problems.push(`${c.id}: close "${n}" lạ`);
    for (const ch of c.choices || []) if (ch.countsAs && !actions[ch.countsAs]) problems.push(`${c.id}: countsAs "${ch.countsAs}" không phải việc buổi chiều`);
    for (const ch of c.choices || []) for (const f of [...(ch.requires?.flags || []), ...(ch.requires?.notFlags || []), ...(ch.removeFlags || [])]) if (!flags.has(f)) problems.push(`${c.id}: cờ "${f}" chưa khai báo`);
    for (const f of [...(c.requires?.flags || []), ...(c.requires?.anyFlags || []), ...(c.requires?.notFlags || [])]) if (!flags.has(f)) problems.push(`${c.id}: cờ "${f}" chưa khai báo`);
    for (const ch of c.choices || []) {
      if (ch.followup && !ids.has(ch.followup.card)) problems.push(`${c.id}: hẹn lại lá "${ch.followup.card}" không tồn tại`);
      for (const f of ch.addFlags || []) if (!flags.has(f)) problems.push(`${c.id}: cờ "${f}" chưa khai báo`);
    }
  }
  return problems;
}
