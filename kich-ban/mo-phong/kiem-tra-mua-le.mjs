// Kiểm tra event Mùa lễ cuối năm (Lily 14/12, đợt 1: nền tảng + Ông già Noel + Lịch Advent; Lily 15/12, đợt 2: Tiệc tất niên). Chạy từ thư mục này (Node 18+): node kiem-tra-mua-le.mjs
// Env: N (số ván mỗi tầng, mặc định 1000). Event chạy 1/12 đến 31/12 mỗi năm, cả hai tầng; lá chung ở su-kien-la.json.
import * as G from '../../visual-design/engine.js';
import fs from 'fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const EV = J('su-kien.json'), SHARED = J('su-kien-la.json'), MG = J('minigames.json'), NT = J('noi-that.json');
const CD = G.withSharedCards(J('cards.json'), SHARED), CDJ = G.withSharedCards(J('cards-junior.json'), SHARED);
const NC = J('nhip-choi.json'), NCJ = J('nhip-choi-junior.json'), N = +(process.env.N || 1000);
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
function rngOf(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
const NOEL = new Set(SHARED.cards.map(c => c.id));
G.useMinigames(MG); G.usePerks(J('than-thiet.json'));
const at = (day, floor = 'intern') => G.useEvents(EV, day, {floor, items: NT.items, rooms: floor === 'intern' ? null : CDJ.rooms.ids});   // like the pages: the floor's rooms (events wait until all are open)

// ---------- dữ liệu ----------
at('2026-12-14');
ok(G.validateSharedCards(SHARED).length === 0, 'su-kien-la.json: chỉ người có ở cả hai tầng, không ghi room ' + JSON.stringify(G.validateSharedCards(SHARED)));
ok(G.validateEvents(EV, CD, MG).length === 0, 'su-kien.json hợp lệ với tầng Intern ' + JSON.stringify(G.validateEvents(EV, CD, MG)));
ok(G.validateCards(CD).length === 0, 'cards.json + lá chung hợp lệ ' + JSON.stringify(G.validateCards(CD)));
at('2026-12-14', 'junior');
ok(G.validateEvents(EV, CDJ, MG).length === 0, 'su-kien.json hợp lệ với tầng Junior (Giếng thần không bị kiểm ở tầng 2) ' + JSON.stringify(G.validateEvents(EV, CDJ, MG)));
{ const floor = {rooms: CDJ.rooms.ids, npcs: [...NCJ.npcs, 'tuan', 'hang', 'minh'], actions: NCJ.actions};
  ok(G.validateCards(CDJ, floor).length === 0, 'cards-junior.json + lá chung hợp lệ ' + JSON.stringify(G.validateCards(CDJ, floor))); }
{ const bad = G.validateSharedCards({cards: [{id: 'X', event: 'mua_le', npc: 'vy', room: 'pantry', choices: [{close: {khoa: 2}}]}]});
  ok(bad.length === 3, 'lá chung nhắc chị Vy, ghi room, thân thiết với Khoa: báo đủ 3 lỗi'); }
{ const bad = G.validateEvents({events: [{id: 'x', from: '2026-12-01', to: '12-31', yearly: true, floors: ['tang3'], midday: {chance: 2},
    giftTables: {t: {intro: 'A', items: [{kind: 'money', amount: 25}, {kind: 'stat', stat: 'pin', amount: 1}, {kind: 'item', from: ['khong_co']}, {kind: 'la'}]}}}]}, null, null);
  ok(bad.length === 7, 'su-kien.json sai: ngày, floors, midday, tiền lẻ, stat thiếu line, món lạ, loại quà lạ đều bị báo ' + bad.length); }

// ---------- ngày bật tắt ----------
const on = (day, floor = 'intern', id = 'mua_le') => (at(day, floor), G.eventOn(id));
ok(on('2026-12-01') && on('2026-12-31') && on('2027-12-15', 'junior') && on('2030-12-24'), 'Mùa lễ bật 1/12 và 31/12, năm nào cũng có, cả tầng Junior');
ok(!on('2026-11-30') && !on('2027-01-01') && !on('2027-06-15', 'junior'), 'Mùa lễ tắt 30/11, 1/1 và giữa năm');
ok(on('2026-11-20', 'intern', 'gieng_than') && !on('2026-11-20', 'junior', 'gieng_than') && !on('2027-11-20', 'intern', 'gieng_than'), 'Giếng thần như cũ: chỉ 19/11 đến 1/12/2026, chỉ tầng Intern');
{ G.useEvents({events: [...EV.events, {id: 'tet', from: '12-20', to: '01-05', yearly: true}]}, '2027-01-03');
  const a = G.eventOn('tet'); G.useEvents(null, '2026-12-10'); const b = G.eventOn('tet');
  G.useEvents({events: EV.events}, '2026-12-14');
  ok(a && !b, 'event vắt qua năm mới (20/12 đến 5/1): bật ngày 3/1, tắt ngày 10/12'); }
at('2026-12-14'); ok(G.eventLines({events: {}}).includes('Mùa lễ cuối năm · đến hết 31/12'), 'dòng event trên HUD');

// ---------- quà ----------
let OPEN_WALLET = () => {};
{ at('2026-12-14'); const s = G.newGame({rng: rngOf(1)}), r = rngOf(7);
  ok(s.home.wallet === null, 'ván mới: ví chưa mở (chưa nhận quà của mẹ)');
  const money = {...EV, events: [{...EV.events[1], giftTables: {t: {intro: 'Quà', items: [{kind: 'money', amount: [20, 50]}]}, i: {intro: 'Quà', items: [{kind: 'item', from: ['tuan_loc'], else: {kind: 'money', amount: 50}}]}}}]};
  G.useEvents(money, '2026-12-14', {items: NT.items});
  const g = G.rollGift(s, 'mua_le', 't', r);
  ok(g && [20, 30, 40, 50].includes(s.home.early) && g.line.startsWith('Quà: ') && s.home.wallet === null, `quà tiền trước khi ví mở: giữ ở home.early (${s.home.early} nghìn)`);
  const i1 = G.rollGift(s, 'mua_le', 'i', r), early = s.home.early, i2 = G.rollGift(s, 'mua_le', 'i', r);
  ok(s.home.owned.tuan_loc === 1 && /Tuần lộc/i.test(i1.line) && s.home.early === early + 50 && /50 nghìn/.test(i2.line), 'quà đồ: gửi về phòng trọ; đã có rồi thì đổi sang 50 nghìn');
  OPEN_WALLET = () => { G.useFurniture(NT); const h = G.ensureHome(s);   // last: the room's data stays loaded after it (payday)
    ok(h.wallet === NT.money.start + early + 50 && h.early == null && h.owned.tuan_loc === 1, 'mở ví: quà của mẹ cộng tiền quà Noel, đồ vẫn còn'); };
  at('2026-12-14'); const c = SHARED.cards.find(x => x.id === 'NOEL_BANH_KHUC'), s2 = G.newGame({rng: rngOf(3)}); s2.today.eventId = c.id;
  const res = G.chooseOption(s2, c, 1, rngOf(5));
  ok(res.gift?.startsWith('Trong gói quà: ') && s2.today.notes.includes(res.gift), 'lựa chọn có gift: trả câu quà cho trang và ghi vào nhật ký ngày'); }

// ---------- Lịch Advent ----------
{ at('2026-12-14'); const s = G.newGame({rng: rngOf(9)}), r = rngOf(11), b = G.adventBoard(s, [], 0);
  ok(b && b.today === 14 && b.boxes[13].state === 'today' && b.boxes[0].state === 'catch' && b.boxes[14].state === 'locked' && b.boxes[23].last, '14/12: ô 14 là hôm nay, ô 1 đến 13 bóc bù được, ô 15 trở đi khoá, ô 24 là ô cuối');
  ok(G.openAdvent(s, 15, [], 0, r) === null, 'không bóc trước ô của ngày mai');
  const o14 = G.openAdvent(s, 14, [], 0, r), opened = [14];
  ok(o14 && !o14.catchUp && o14.line.startsWith('Trong gói quà: '), 'bóc ô hôm nay: có quà, không tính là bóc bù');
  ok(G.openAdvent(s, 14, opened, 0, r) === null, 'ô đã bóc không bóc lại');
  let caught = 0; for (const n of [1, 2, 3]) { const x = G.openAdvent(s, n, opened, caught, r); if (x?.catchUp) { opened.push(n); caught++; } }
  ok(caught === 3 && G.openAdvent(s, 4, opened, caught, r) === null && G.adventBoard(s, opened, caught).boxes[3].state === 'wait', 'bóc bù tối đa 3 ô mỗi ngày thật, ô bù thứ 4 chờ hôm sau');
  ok(G.adventBoard(s, opened, 0).boxes[3].state === 'catch', 'sang ngày thật khác: lại bóc bù được');
  at('2026-12-24'); const s2 = G.newGame({rng: rngOf(4)}), o24 = G.openAdvent(s2, 24, [], 0, r);
  ok(o24 && s2.home.owned.cay_thong === 1 && o24.line.startsWith('Ô 24, ô to nhất: Cây thông'), 'ô 24: cây thông Noel về phòng trọ');
  const s3 = G.newGame({rng: rngOf(5)}); s3.home.owned = {cay_thong: 1}; const o24b = G.openAdvent(s3, 24, [], 0, r);
  ok(o24b && /150 nghìn/.test(o24b.line) && s3.home.early === 150, 'ô 24 khi đã có cây thông: 150 nghìn');
  at('2026-12-25'); const late = G.adventBoard(s3, [1, 2], 0);
  ok(late.over && late.boxes[5].state === 'missed' && late.boxes[0].state === 'open' && late.ready === 0 && G.openAdvent(s3, 6, [1, 2], 0, r) === null, '25/12: lịch vẫn treo để xem, không bóc thêm ô nào');
  at('2026-11-30'); ok(G.adventBoard(s) === null, '30/11: chưa có lịch');
  at('2027-12-03', 'junior'); ok(G.adventBoard(G.newGame({floor: 'junior', startRooms: CDJ.rooms.ids}), [], 0)?.today === 3, 'tầng Junior và năm sau: có lịch, hôm nay là ô 3'); }

// ---------- điều kiện mở hết phòng (Lily 28/12) ----------
{ const sp = 'SD_TAT_NIEN', W = 'SD_GIENG_THAN', CDI = J('cards.json');
  const run = (floor, rooms) => { const s = G.newGame({rng: rngOf(21), floor: floor === 'intern' ? null : floor, startRooms: rooms}); s.day = 9; return s; };
  for (const [floor, cards, ids] of [['intern', CD, G.ROOM_IDS], ['junior', CDJ, CDJ.rooms.ids]]) {
    at('2026-12-21', floor); const last = cards.cards.filter(c => c.type === 'unlock').at(-1);
    const shut = run(floor, ids.filter(r => ![last.unlocks].flat().includes(r))), full = run(floor, ids);
    ok(!G.floorAllOpen(shut) && !G.liveEvents(shut).length && !G.eventLines(shut).length && !G.adventBoard(shut, [], 0) && G.queueEventDay(shut, cards.cards, sp) === null,
      `${floor}: còn ${[last.unlocks].flat().join(', ')} chưa mở (${last.id} ngày ${last.day}): không HUD, không Lịch Advent, không mời tiệc`);
    shut.today.openRooms = [last.unlocks].flat();
    ok(!G.floorAllOpen(shut), `${floor}: phòng chỉ mở trong ngày (rules.openRooms) không tính là đã mở`);
    ok(G.floorAllOpen(full) && G.eventLines(full).length && G.adventBoard(full, [], 0) && G.queueEventDay(full, cards.cards, sp) === 'now', `${floor}: mở hết phòng: có HUD, Lịch Advent, tiệc đến ngay`);
    const trasua = run(floor, [...ids.filter(r => r !== ids[0])]); trasua.rooms.push('trasua');
    ok(!G.floorAllOpen(trasua), `${floor}: quán trà sữa không thay được phòng nào của tầng`);
  }
  at('2026-12-21'); const old = run('intern', G.ROOM_IDS); delete old.rooms;
  ok(G.floorAllOpen(old) && G.eventLines(old).length, 'save cũ không có danh sách phòng (mọi phòng đã mở): thấy event');
  ok(G.tryDay(CD.cards, sp, {rooms: CDI.rooms.start}).today.specialId === sp, 'bản nháp ?thu=mua_le&phong=dau vẫn xem được tiệc khi căng tin đóng');
  at('2026-11-20'); const g9 = run('intern', CDI.rooms.start), g11 = run('intern', G.ROOM_IDS);
  ok(G.queueEventDay(g9, CD.cards, W) === null && G.queueEventDay(g11, CD.cards, W) === 'now', 'Giếng thần (tháng 11, tầng Intern) cũng chờ mở hết phòng'); }

// ---------- bot: mỗi tầng N ván 40 ngày trong tháng 12, so với tháng 11 (không có event) ----------
// MIXED (the party check): any morning choice, and each run plays the afternoons its own way (s.style: one of the star's groups, or none =
// any action), like players who do not all play the same way; Pin under 40 still sends everyone to lunch
let MIXED = false;
function styleAction(s, r, opts) {
  const groups = G.eventById('mua_le').stars.groups, ok = x => G.actionAvailable(s, x, opts).ok, all = Object.values(groups).flat().filter(ok);
  if (s.stats.pin < 40 && ok('an_trua_co_ba')) return 'an_trua_co_ba';
  const mine = (groups[s.style] || []).filter(ok);
  return (mine.length && r() < .6 ? mine : all)[Math.floor(r() * (mine.length && r() < .6 ? mine : all).length)] || 'an_trua_co_ba';
}
function step(s, r, cards) {
  if (s.part === 'morning') {
    const u = G.todaysUnlock(s, cards); if (u) return G.chooseOption(s, u, G.choicesFor(s, u)[0]?.index ?? 0, r);
    const sp = G.todaysSpecial(s, cards); if (sp) return G.chooseOption(s, sp, 0, r);
    if (G.kpiToAnnounce(s)) return G.kpiSeen(s);
    const eg = G.eventGameToPlay(s); if (eg) return G.playEventGame(s, eg.event.id, 'dat');
    if (s.today.minigame && !s.today.cardDone) return G.playMinigame(s, 'dat');
    if (G.todaysOffer?.(s)) return G.laterOffer(s);
    const c = G.todaysCard(s, cards); if (c && !s.today.cardDone) { const ch = G.choicesFor(s, c); return G.chooseOption(s, c, (MIXED ? ch[Math.floor(r() * ch.length)] : ch[0])?.index ?? 0, r); }
    return G.endMorning(s);
  }
  if (s.part === 'afternoon') {
    const ev = G.todaysEvent(s, cards); if (ev) return G.chooseOption(s, ev, Math.floor(r() * ev.choices.length), r);
    const ac = G.afternoonCard?.(s, cards); if (ac) return G.chooseOption(s, ac, 0, r);
    const opts = {sitting: s.today.canteen, partner: G.floorOf(s) === 'intern' ? s.today.canteen?.[0] : 'khoa', senior: G.SENIORS[0]};
    if (MIXED) return G.doAction(s, styleAction(s, r, opts), opts, r);
    const pool = ['lam_task', 'bao_cao_sep', 'giup_chi_mai', 'hoi_senior'].filter(x => G.actionAvailable(s, x, opts).ok);
    const a = s.stats.pin < 40 && G.actionAvailable(s, 'an_trua_co_ba', opts).ok ? 'an_trua_co_ba' : pool[0] || 'an_trua_co_ba';
    return G.doAction(s, a, opts, r);
  }
  if (s.part === 'evening') {
    if (!G.isAtHome(s)) { if (G.endOfDay(s, cards)) return; const f = G.forcedCard?.(s, cards); if (f) return G.chooseOption(s, f, 0, r); G.goHome(s); return; }
    const n = G.drawNight(s, cards, r); if (n) G.chooseOption(s, n, 0, r);
    const x = G.nextDay(s, cards, r); if (x.weekend) { const c = G.todaysCard(s, cards); if (c) G.chooseOption(s, c, 0, r); G.endWeekend(s, cards, r); }
    return;
  }
  if (s.part === 'weekend') { const c = G.todaysCard(s, cards); if (c) G.chooseOption(s, c, 0, r); G.endWeekend(s, cards, r); }
}
// Lily 28/12: a run sees no event until every room of its floor is open (engine floorAllOpen). early = steps where something of an event
// showed (HUD line, Lịch Advent, a day outside the calendar, a shard, an event card played) while a room was still closed; openDay = the day the last one opened
const EVENT_IDS = cards => new Set(cards.filter(c => c.event).map(c => c.id));
function watchGate(s, ev, out) {
  const open = G.floorAllOpen(s); if (open && out.openDay == null) out.openDay = s.day;
  const played = (s.played || []).filter(id => ev.has(id)).length;
  if (!open && (G.eventLines(s).length || G.adventBoard(s, [], 0) || s.today.extra || s.today.shard || played > (out.playedBefore || 0))) out.early++;
  out.playedBefore = played;
}
function runs(floor, day) {
  const cards = floor === 'intern' ? CD : CDJ; G.useRhythm(floor === 'intern' ? {...NC, actions: null} : NCJ);   // actions: null = tầng Intern's own (after a Junior run)
  if (floor === 'junior') G.useReview(J('danh-gia-junior.json'), J('handbook-junior.json')); else G.useReview(null);
  at(day, floor);
  const out = {noel: [], midday: [], money: [], items: 0, dup: 0, early: 0, openDays: new Set()}, ev = EVENT_IDS(cards.cards);
  for (let i = 1; i <= N; i++) {
    const r = rngOf(i * 2654435761), s = G.newGame({rng: r, floor: floor === 'intern' ? null : floor, startRooms: cards.rooms?.start}), gate = {early: 0};
    G.startMorning(s, cards.cards, r);
    for (let g = 0; g < 3000 && s.part !== 'over' && s.day <= 40; g++) { step(s, r, cards.cards); watchGate(s, ev, gate); }
    out.early += gate.early; out.openDays.add(gate.openDay);
    const seen = (s.played || []).filter(id => NOEL.has(id)), mid = (s.played || []).filter(id => cards.cards.find(c => c.id === id)?.when === 'midday');
    out.noel.push(seen.length); out.midday.push(mid.length); if (new Set(seen).size !== seen.length) out.dup++;
    out.money.push((s.home?.early || 0) + (s.home?.wallet || 0)); out.items += Object.keys(s.home?.owned || {}).length;
  }
  const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  return {noel: avg(out.noel), none: out.noel.filter(n => !n).length / N, midday: avg(out.midday), money: avg(out.money), items: out.items / N, dup: out.dup, early: out.early, openDays: [...out.openDays]};
}
const f = x => x.toFixed(2).replace('.', ',');
for (const floor of ['intern', 'junior']) {
  const dec = runs(floor, '2026-12-14'), nov = runs(floor, '2026-11-10');
  console.log(`\n${floor}: tháng 12 gặp Ông già Noel ${f(dec.noel)} lần/ván (${f(dec.none * 100)}% ván không gặp), chuyện giữa buổi ${f(dec.midday)} (tháng 11: ${f(nov.midday)}), quà tiền ${f(dec.money)} nghìn, quà đồ ${f(dec.items)} món/ván`);
  ok(dec.noel >= 2 && dec.noel <= 4, `${floor}: trung bình 2 đến 4 lần gặp Ông già Noel mỗi ván 40 ngày`);
  ok(dec.dup === 0, `${floor}: không lá Ông già Noel nào lặp trong một ván`);
  ok(nov.noel === 0 && nov.money === 0, `${floor}: ngoài tháng 12 không có lá Noel, không có quà`);
  ok(dec.early === 0 && dec.openDays.length === 1 && dec.openDays[0] === 10, `${floor}: ${N} ván tháng 12: không thấy gì của event trước khi mở hết phòng (mở hết ở ngày ${dec.openDays.join(', ')})`);
}

// ---------- Tiệc tất niên (đợt 2): ngày ngoài lịch từ 20/12, mỗi người một lần mỗi năm ----------
{ const ready = d => (at(d), G.firstOpenReady(G.eventById('mua_le')));
  ok(!ready('2026-12-19') && ready('2026-12-20') && ready('2026-12-31') && ready('2027-12-25'), 'tiệc mời từ 20/12 đến hết 31/12, năm nào cũng vậy');
  at('2026-12-20'); const k26 = G.eventKey('mua_le'); at('2027-12-20'); const k27 = G.eventKey('mua_le');
  ok(k26 === 'mua_le:2026' && k27 === 'mua_le:2027' && G.eventKey('gieng_than') === 'gieng_than', 'hồ sơ nhớ tiệc theo năm (mua_le:2026, mua_le:2027), Giếng thần vẫn nhớ một lần');
  const bad = G.validateEvents({events: [{...EV.events[1], firstOpenFrom: '11-20', stars: {badge: 'x', intro: 'A', lowPin: 30, groups: {work: ['lam_task'], people: ['tam_chuyen']}, titles: {work: {title: 'a', line: 'b'}}}}]}, {cards: [], flagsBadges: []}, null);
  ok(bad.length === 5, 'su-kien.json sai: firstOpenFrom ngoài event, stars thiếu danh hiệu, nhóm thiếu việc của tầng, huy hiệu chưa khai báo, firstOpen không có lá đều bị báo ' + bad.length); }
const DECK = new Set(SHARED.cards.filter(c => c.deck === 'tat_nien').map(c => c.id));
const KEEP = ['cardId', 'minigame', 'unlockId', 'specialId', 'eventId', 'offerId', 'afternoonCardId', 'forcedCardId'];
function party(floor) {
  const cards = floor === 'intern' ? CD : CDJ; G.useRhythm(floor === 'intern' ? {...NC, actions: null} : NCJ);   // actions: null = tầng Intern's own (after a Junior run)
  if (floor === 'junior') G.useReview(J('danh-gia-junior.json'), J('handbook-junior.json')); else G.useReview(null);
  at('2026-12-20', floor);
  const room = floor === 'intern' ? 'canteen' : 'pantry', out = {roomShut: 0, roomBack: 0, once: 0, deck: 0, kept: 0, flag: 0, day: 0, money: [], star: {work: 0, people: 0, canteen: 0, tie: 0, pin: 0}};
  const cash = s => (s.home?.early || 0) + (s.home?.wallet || 0);
  for (let i = 1; i <= N; i++) {
    const r = rngOf(i * 40503 + 7), s = G.newGame({rng: r, floor: floor === 'intern' ? null : floor, startRooms: cards.rooms?.start});
    s.style = ['work', 'people', 'canteen', null][i % 4]; G.startMorning(s, cards.cards, r);
    const at3 = 3 + Math.floor(r() * 30); let held = null, before = 0, dayAt = 0, done = false;
    for (let g = 0; g < 4000 && s.part !== 'over' && s.day <= 40; g++) {
      if (!held && !done && s.part === 'morning' && s.day >= at3 && !s.today.extra) {   // like the page: the first morning in the office
        before = cash(s); dayAt = s.day;
        if (G.queueEventDay(s, cards.cards, 'SD_TAT_NIEN', r) === 'now') held = Object.fromEntries(KEEP.map(k => [k, s.heldDay[k] ?? null]));
      }
      if (held && s.today.extra && !(G.roomOpen(s, room) && s.rooms.includes(room) && G.floorAllOpen(s))) out.roomShut++;   // the party comes once every room is open: its room is open for good, no day-only opening needed
      step(s, r, cards.cards);
      if (held && !s.today.extra) {
        if (G.roomOpen(s, room) === s.rooms.includes(room)) out.roomBack++;             // and the next morning it is as the run left it                                                     // the party is over: the held day is back as it was
        if (KEEP.every(k => (s.today[k] ?? null) === held[k]) && s.day === dayAt) out.kept++;
        out.money.push(cash(s) - before); held = null; done = true;
      }
      if (s.today.star) lastStar = s.today.star;
    }
    const p = s.played || [];
    if (p.filter(id => id === 'SD_TAT_NIEN').length === 1) out.once++;
    if (p.filter(id => DECK.has(id)).length === 1) out.deck++;
    if (s.flags.includes('ngoi_sao_tat_nien')) { out.flag++; out.star[lastStar]++; }
    if (floor !== 'intern' || s.part === 'over' || s.day > 40) out.day++;
  }
  return out;
}
let lastStar = null; MIXED = true;
for (const floor of ['intern', 'junior']) {
  const p = party(floor), pct = x => f(x / N * 100) + '%', avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  console.log(`\n${floor}: tiệc tất niên dự ${pct(p.once)} ván, ngày giữ lại nguyên ${pct(p.kept)}, tiền thêm trong ngày tiệc ${f(avg(p.money))} nghìn, Ngôi sao: Chiến thần ${pct(p.star.work)}, Được yêu mến ${pct(p.star.people)}, Tín đồ căng tin ${pct(p.star.canteen)}, Bí ẩn ${pct(p.star.tie)}, Sống sót ${pct(p.star.pin)}`);
  ok(p.roomShut === 0 && p.roomBack === N, `${floor}: tiệc chỉ đến khi đã mở hết phòng, phòng tiệc (${floor === 'intern' ? 'căng tin' : 'pantry'}) đã mở hẳn, sáng hôm sau như trước tiệc`);
  ok(p.once === N && p.deck === N, `${floor}: mỗi ván dự tiệc đúng một lần và gặp đúng một tiết mục`);
  ok(p.kept === N, `${floor}: ngày thật bị giữ lại (lá sáng, mini-game, mở phòng, ngày đặc biệt, KPI ẩn…) quay lại nguyên vẹn, số ngày không đổi`);
  ok(p.flag === N, `${floor}: ai dự tiệc cũng nhận huy hiệu Ngôi sao tất niên`);
  ok(['work', 'people', 'canteen'].every(k => p.star[k] >= N * .05) && Object.values(p.star).every(n => n <= N * .7), `${floor}: ba danh hiệu chính đều ra (mỗi cái từ 5%), không danh hiệu nào quá 70%`);
}
OPEN_WALLET();
console.log(fail ? `\n${fail} mục FAIL` : '\nTất cả đều ok');
process.exit(fail ? 1 : 0);
