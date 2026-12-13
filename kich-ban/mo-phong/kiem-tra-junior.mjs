// Kiểm tra luật tầng Junior trong engine (visual-design/engine.js). Chạy từ thư mục này (Node 18+): node kiem-tra-junior.mjs
// Mỗi mục là một luật của doc Plan story / Kịch bản tầng Junior (danh-gia-junior.json, nhip-choi-junior.json, cards-junior.json).
// Tầng Intern không đổi: xem mo-phong.mjs (40,6% / 39,7%) và kiem-tra-noi-that.mjs, kiem-tra-gieng-than.mjs.
import * as G from '../../visual-design/engine.js';
import fs from 'fs';
import {validateMinigames} from '../../visual-design/minigames.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const CD = J('cards-junior.json'), CARDS = CD.cards, RV = J('danh-gia-junior.json'), NC = J('nhip-choi-junior.json'), HB = J('handbook-junior.json');
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
const byId = id => CARDS.find(c => c.id === id);
function rngOf(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }

// ---------- dữ liệu ----------
G.useRhythm(NC); G.useReview(RV, HB);
const floor = {rooms: CD.rooms.ids, npcs: [...NC.npcs, 'tuan', 'hang', 'minh'], actions: NC.actions};
ok(G.validateCards(CD, floor).length === 0, 'cards-junior.json hợp lệ ' + JSON.stringify(G.validateCards(CD, floor)));
const rhythm = G.validateRhythm(NC, CD);
ok(rhythm.length === 0, 'nhip-choi-junior.json hợp lệ, KPI nào cũng có câu khen và câu nhắc ' + JSON.stringify(rhythm));
ok(NC.kpi.intro && NC.kpi.ignoreLine && NC.kpi.pool.every(k => k.by === 'thao' || /^KR \d\.\d · /.test(k.title)), 'chị Vy giao KPI bằng mã KR, có câu giao và câu làm lơ');
const MGD = J('minigames.json'), JG = MGD.games.filter(g => g.floor === 'junior');
ok(validateMinigames(MGD).length === 0 && JG.length === 2 && JG.every(g => !g.days), 'minigames.json hợp lệ, có 2 game tầng Junior (không cần days) ' + JSON.stringify(validateMinigames(MGD)));
G.useMinigames(MGD);
{ const at = (day, flags = []) => ({day, floor: 'junior', flags, stats: {}, close: {}, counters: {minigames: {}}});
  ok(G.drawMinigame(at(12), () => 0)?.floor === 'junior' && G.drawMinigame(at(54), () => 0)?.floor === 'junior' && !G.drawMinigame(at(13), () => 0), 'tầng Junior chỉ rút game tầng Junior, cả sau ngày 40');
  ok(G.drawMinigame(at(12, ['na_di_du_hoc']), () => 0)?.id === 'review_cheo', 'Na đi du học: không còn Inbox của Junior (có giỏ Giao Na), chỉ còn Review chéo');
  ok(G.drawMinigame({day: 12, flags: [], stats: {}, close: {}, counters: {minigames: {}}}, () => 0)?.id === 'don_inbox', 'tầng Intern ngày 12 vẫn là Dọn inbox, không lẫn game tầng Junior'); }
const BD = fs.readFileSync(new URL('../../visual-design/ban-do-junior.js', import.meta.url), 'utf8');
ok(['vy', 'khoa', 'thao', 'tung', 'linh'].every(id => new RegExp(`^  ${id}: .*intro:'`, 'm').test(BD)) && !/^  na: .*intro:/m.test(BD), 'lời chào lần đầu cho người tầng 2 (Na chào bằng lá NA_DEN)');
{ const onMap = new Set([...BD.matchAll(/^  (\w+): +\{at:/gm)].map(m => m[1])), floorRooms = ['vy', 'pantry', 'mot1', 'junior', 'cauthang'];   // NPCS and HOT keys of ban-do-junior.js
  const nobody = CARDS.filter(c => c.npc && floorRooms.includes(c.room) && c.ui !== 'lockscreen' && !onMap.has(c.npc)).map(c => c.id);
  ok(!nobody.length, 'lá buổi sáng ở tầng 2 gọi ai thì người đó có mặt trên bản đồ (Lily 13/12: chị Hiền quay lại chỉ có dấu "!") ' + JSON.stringify(nobody)); }
{ const wander = BD.match(/export const WANDER = \{ids:\[([^\]]*)\]/)[1].match(/\w+/g), gossip = BD.match(/export const GOSSIP = \{([^}]*)\}/)[1], talk = J('cau-thoai-junior.json').tang2;
  const mute = wander.filter(id => !new RegExp(`\\b${id}:`).test(gossip) && !talk[id]);
  ok(!mute.length, 'ai ngồi tám ở pantry cũng có câu để nói (Lily 13/12: tám với anh Tùng làm đứng game) ' + JSON.stringify(mute)); }
ok(byId('EN_CHU_TRO_JUNIOR').choices[0].label.includes('em lên tầng chứ lương em vẫn ở tầng 1'), 'câu trả giá với chủ trọ đúng bản Lily chốt 11/12');
ok(J('cards.json').cards.every(c => !c.trigger) && G.validateCards(J('cards.json')).length === 0, 'cards.json tầng Intern vẫn hợp lệ');

// ---------- ván mới ----------
const fresh = (seed = 1) => { const r = rngOf(seed), s = G.newGame({rng: r, floor: 'junior', startRooms: CD.rooms.start}); return {s, r}; };
let {s, r} = fresh();
ok(JSON.stringify(s.stats) === JSON.stringify(NC.start) && Object.keys(s.close).length === NC.npcs.length && s.close.vy === 20, 'vào tầng 2: XP 0, Pin 80, Uy tín 0, Quan hệ 0, thân thiết 20 với 9 người');
ok(G.hasFlag(s, 'co_so_tay') && s.floor === 'junior' && s.qhPeak === 0, 'có sổ tay từ đầu, ghi Quan hệ cao nhất');
const s1 = G.newGame({rng: rngOf(1)});
ok(!('qhPeak' in s1) && !('offers' in s1) && s1.stats.ut === 30 && s1.close.tuan === 20 && !s1.flags.length, 'ván tầng Intern giữ nguyên như cũ');
ok(G.dayLine(s) === 'Ngày 1' && G.phaseOf(40) === 3 && G.phaseOf(41) === 4 && G.phaseOf(500) === 4, 'không có "/ 40", giai đoạn 4 từ ngày 41 không có ngày cuối');
G.startMorning(s, CARDS, r);
ok(s.today.unlockId === 'MO_TANG2' && s.today.cardId !== 'D1' && byId(s.today.cardId), 'ngày 1: chị Mai mở tầng 2, rồi một lá buổi sáng (không có lá ngày đầu của tầng 1)');
G.chooseOption(s, byId('MO_TANG2'), 0);
ok(['junior', 'vy', 'pantry'].every(x => s.rooms.includes(x)) && !s.rooms.includes('mot1'), 'MO_TANG2 mở khu Junior, bàn chị Vy, pantry; buồng 1:1 chưa mở');
ok(G.chooseOption(s, byId('MO_TANG2'), 0).after?.npc === 'tung', 'lá trả về câu nối afterLine cho trang');

// ---------- bot nhanh: chọn lựa chọn đầu nhìn thấy (lá trong LAST: lựa chọn cuối), chiều làm task ----------
const LAST = new Set(); let HOLD = false;   // HOLD: để phòng họp riêng chờ, cho mục kiểm tra tự trả lời
const pick = (s, c) => { const l = G.choicesFor(s, c); return (LAST.has(c.id) ? l.at(-1) : l[0])?.index ?? 0; };
function step(s, r, act = () => 'lam_task') {
  if (s.part === 'morning') {
    const u = G.todaysUnlock(s, CARDS); if (u) return G.chooseOption(s, u, G.choicesFor(s, u)[0]?.index ?? 0);
    const sp = G.todaysSpecial(s, CARDS); if (sp) return G.chooseOption(s, sp, 0);
    if (G.kpiToAnnounce(s)) return G.kpiSeen(s);
    if (s.today.minigame && !s.today.cardDone) return G.playMinigame(s, 'dat');
    if (G.todaysOffer(s)) return G.laterOffer(s);
    const c = G.todaysCard(s, CARDS); if (c && !s.today.cardDone) return G.chooseOption(s, c, G.choicesFor(s, c)[0]?.index ?? 0);
    return G.endMorning(s);
  }
  if (s.part === 'afternoon') {
    const ev = G.todaysEvent(s, CARDS); if (ev) return G.chooseOption(s, ev, 0);
    const ac = G.afternoonCard(s, CARDS); if (ac) return G.chooseOption(s, ac, 0);
    let a = act(s); if (s.stats.pin < 35 || !G.actionAvailable(s, a).ok) a = 'an_trua_co_ba';   // không để xỉu giữa chừng
    return G.doAction(s, a, {partner: 'khoa'}, r);
  }
  if (s.part === 'evening') {
    if (G.endOfDay(s)) return;
    const f = G.forcedCard(s, CARDS); if (f) return HOLD ? undefined : G.chooseOption(s, f, 0);
    G.goHome(s); const n = G.drawNight(s, CARDS, r); if (n) G.chooseOption(s, n, pick(s, n));
    const x = G.nextDay(s, CARDS, r); if (x.weekend) { G.endWeekend(s, CARDS, r); }
  }
}
const toMorning = (s, r, day, act) => { for (let g = 0; g < 5000 && s.part !== 'over' && !(s.day >= day && s.part === 'morning'); g++) step(s, r, act); };

// ---------- việc chiều ----------
({s, r} = fresh(2)); G.startMorning(s, CARDS, r); toMorning(s, r, 4);
while (s.part === 'morning') step(s, r);
ok(!G.actionAvailable(s, 'day_intern').ok && G.actionAvailable(s, 'day_intern').why === 'Mở từ ngày 5', 'Dạy intern chưa mở trước ngày 5 (Na chưa đến)');
ok(!G.actionAvailable(s, 'hoc_ai').ok, 'Học dùng AI chưa mở trước SD_AI');
toMorning(s, r, 5); ok(s.today.unlockId === 'NA_DEN', 'ngày 5: lá Na đến');
while (s.part === 'morning') step(s, r);
ok(G.actionAvailable(s, 'day_intern').ok && G.actionAvailable(s, 'giao_viec').ok, 'từ ngày 5: Dạy intern, Giao việc mở');
let before = G.naOf(s).skill; G.doAction(s, 'day_intern', {}, r);
ok(G.naOf(s).skill === before + 2 && s.close.na > 20, 'Dạy intern: tay nghề Na +2, thân thiết Na +');
({s, r} = fresh(3)); s.day = 11; s.rooms.push('junior', 'vy', 'pantry'); s.part = 'afternoon'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []};
G.doAction(s, 'mot_mot', {}, r);
ok(s.counters.actions.mot_mot === 1 && s.counters.actions.bao_tien_do === 1 && s.close.vy === 23, '1:1 với chị Vy: Uy tín +, thân thiết Vy +3, tính là một lần báo tiến độ');

// Giao việc: hỏng theo tay nghề, NA_NHAM sáng làm việc kế tiếp, tối đa 3 lần
({s, r} = fresh(4)); s.day = 8; s.rooms.push('junior', 'vy', 'pantry'); G.naOf(s).skill = 0;
let fails = 0;
for (let i = 0; i < 40; i++) { s.part = 'afternoon'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; const h = G.naOf(s).hong; G.doAction(s, 'giao_viec', {}, () => 0.1); if (G.naOf(s).hong > h) fails++; }
ok(fails === 40 && s.followups.filter(f => f.card === 'NA_NHAM').length === 3 && s.followups.every(f => f.due === 9), 'tay nghề 0: hỏng 50%; NA_NHAM hẹn sáng làm việc kế tiếp, tối đa 3 lần');
G.naOf(s).skill = 10; const okBefore = s.counters.actionsOk?.giao_viec || 0;
s.part = 'afternoon'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; G.doAction(s, 'giao_viec', {}, () => 0);
ok(s.counters.actionsOk.giao_viec === okBefore + 1, 'tay nghề 10: không bao giờ hỏng, đếm "giao việc không hỏng"');
({s, r} = fresh(5)); s.day = 8; s.rooms.push('junior'); G.naOf(s).skill = 0; s.flags.push('than_voi_na'); s.week = {n: 2, base: {actions: {}, stats: s.stats}, low: s.stats};
s.part = 'afternoon'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; G.doAction(s, 'giao_viec', {}, () => 0);
ok(G.naOf(s).hong === 0, 'đặc quyền E_NA: lần giao việc đầu tuần không hỏng');

// ---------- Na thử việc ngày 45, 75, đi du học ----------
function trial(skill, hong, seed) {
  const {s, r} = fresh(seed); G.startMorning(s, CARDS, r); toMorning(s, r, 44);
  G.naOf(s).skill = skill; G.naOf(s).hong = hong; toMorning(s, r, 45); return {s, r};
}
({s, r} = trial(6, 2, 6));
let c = G.todaysCard(s, CARDS);
ok(c?.id === 'NA_THU_VIEC' && c.branchLine.includes('qua rồi') && c.choices.every(ch => ch.addFlags.includes('na_qua_thu_viec')), 'ngày 45, tay nghề 6, hỏng 2: Na qua, nhánh "qua"');
({s, r} = trial(6, 3, 7)); c = G.todaysCard(s, CARDS);
ok(c?.id === 'NA_THU_VIEC' && s.today.branch === 'fail' && G.naOf(s).trial === 'fail1', 'hỏng 3 lần: trượt lần 1, ở thêm 30 ngày');
G.chooseOption(s, c, 0); toMorning(s, r, 74); while (s.part !== 'evening') step(s, r); G.naOf(s).skill = 5; toMorning(s, r, 75);
ok(G.todaysCard(s, CARDS)?.id === 'NA_THU_VIEC' && s.today.branch === 'fail' && G.naOf(s).leaveDay === 78, 'ngày 75, tay nghề dưới 8: trượt lần 2, Na đi sau cuối tuần (ngày 78)');
toMorning(s, r, 78); c = G.todaysCard(s, CARDS);
ok(c?.id === 'NA_DU_HOC', 'ngày 78: Na báo đi du học');
G.chooseOption(s, c, 0); while (s.part === 'morning') step(s, r);
ok(!G.naHere(s) && !G.actionAvailable(s, 'day_intern').ok && G.naLine(s) === '', 'Na đi rồi: hết Dạy intern, Giao việc, không còn dòng tay nghề');

// ---------- KPI ẩn "Hoàn hảo ngầm" ----------
LAST.add('HH_A_HOI');   // "Seen, mai trả lời": không tính là báo tiến độ
({s, r} = fresh(8)); G.startMorning(s, CARDS, r); toMorning(s, r, 15);
ok(G.todaysCard(s, CARDS)?.id === 'HH_A', 'ngày 15: lá HH_A (ngày cố định)');
toMorning(s, r, 19);
while (s.part === 'morning') step(s, r);
ok(G.afternoonCard(s, CARDS)?.id === 'HH_A_SAI' && !G.actionAvailable(s, 'lam_task').ok, 'cả tuần không 1:1: chiều thứ Sáu là HH_A_SAI, chưa làm gì khác được');
G.chooseOption(s, G.afternoonCard(s, CARDS), 0);
ok(s.part === 'evening' && G.hasFlag(s, 'hh_a_sai'), 'trả lời xong là hết buổi chiều');
LAST.clear();
({s, r} = fresh(8)); G.startMorning(s, CARDS, r); toMorning(s, r, 16);
toMorning(s, r, 19, s => (s.day === 16 ? 'mot_mot' : 'lam_task')); while (s.part === 'morning') step(s, r);
ok(!G.afternoonCard(s, CARDS) && G.hasFlag(s, 'khong_ai_ot'), 'có một lần 1:1 trong tuần: cờ khong_ai_ot (ô sổ tay 6), không có lá hậu quả');
({s, r} = fresh(8)); G.startMorning(s, CARDS, r); toMorning(s, r, 17);
while (s.part !== 'evening') step(s, r); G.endOfDay(s); G.goHome(s);
ok(G.drawNight(s, CARDS, r)?.id === 'HH_A_HOI', 'tối ngày 17 chưa 1:1: chị Vy nhắn "sắp xong chưa em?" (HH_A_HOI)');
G.chooseOption(s, byId('HH_A_HOI'), 0);
ok(s.counters.actions.mot_mot === 1, 'trả lời tin nhắn = tính như một lần 1:1 (countsAs)');

// ---------- ngày đặc biệt có tuần riêng (SD_AI) ----------
const aiWeeks = {};
for (let seed = 1; seed <= 40; seed++) {
  ({s, r} = fresh(100 + seed)); G.startMorning(s, CARDS, r); let wk = 'khong';
  for (let g = 0; g < 5000 && !(s.day >= 43 && s.part === 'morning'); g++) { if (s.today.specialId === 'SD_AI') wk = G.weekOf(s.day); step(s, r); }
  aiWeeks[wk] = (aiWeeks[wk] || 0) + 1;
}
ok(Object.keys(aiWeeks).every(k => k === '5' || k === '6') && aiWeeks[5] > 10 && aiWeeks[6] > 10, 'SD_AI đến ở mọi ván, tuần 5 hoặc 6, chia đều ' + JSON.stringify(aiWeeks));
({s, r} = fresh(9)); G.startMorning(s, CARDS, r); toMorning(s, r, 29);
for (let g = 0; g < 400 && !(s.today.specialId === 'SD_AI'); g++) step(s, r);
G.chooseOption(s, byId('SD_AI'), 0); while (s.part === 'morning') step(s, r);
ok(G.actionFor(s, 'lam_task') === 'hoc_ai' && G.actionAvailable(s, 'lam_task').ok, 'ngày SD_AI: Làm task đổi thành Học dùng AI');
before = s.counters.actions.lam_task; G.doAction(s, 'lam_task', {}, r);
ok(s.counters.actions.hoc_ai === 1 && s.counters.actions.lam_task === before, 'bấm Làm task hôm đó là một buổi Học dùng AI');
toMorning(s, r, s.day + 1); while (s.part === 'morning') step(s, r);
ok(G.weekday(s.day) === 0 || !G.actionAvailable(s, 'hoc_ai').ok, 'Học dùng AI: một buổi mỗi tuần');

// ---------- lời mời kết cục ----------
({s, r} = fresh(10)); G.startMorning(s, CARDS, r); toMorning(s, r, 20);
while (s.part !== 'evening') step(s, r);
s.flags.push('bb_xong', 'giu_nu_cuoi'); s.stats.qh = 44; G.endOfDay(s); G.goHome(s); G.nextDay(s, CARDS, r);
ok(s.offers.guong_mat?.state === 'open', 'đủ mốc Gương mặt tuyển dụng: lời mời mở cuối ngày');
ok(G.offerWarnings(s).some(w => w.ending.id === 'guong_mat' && w.left === 4 && w.line.includes('Quan hệ chỉ còn hơn mốc 4 điểm')), 'còn hơn mốc 4 điểm: cảnh báo sắp treo');
ok(G.todaysOffer(s)?.id === 'guong_mat' && !s.today.cardId, 'sáng hôm sau người mời đứng chờ, thay lá buổi sáng');
G.laterOffer(s);
ok(s.part === 'afternoon' && s.offers.guong_mat.met, '"Để em cân nhắc": vào buổi chiều, lời mời ở lại Sổ tay');
while (s.part !== 'evening') step(s, r); s.stats.qh = 30; G.endOfDay(s); G.goHome(s); G.takeNews(s); G.nextDay(s, CARDS, r);
const news = G.takeNews(s);
ok(s.offers.guong_mat.state === 'paused' && news.some(n => n.includes('Chiến dịch tạm hoãn')), 'tụt dưới mốc: lời mời tạm treo, chị Thảo nhắn câu pauseLine');
ok(G.offerList(s).find(o => o.ending.id === 'guong_mat').missing.some(m => m.kind === 'stat' && m.key === 'qh' && m.need === 40), 'Sổ tay ghi lời mời treo còn thiếu gì');
while (s.part === 'morning') step(s, r); while (s.part !== 'evening') step(s, r);
s.stats.qh = 45; G.endOfDay(s); G.goHome(s); G.nextDay(s, CARDS, r);
ok(s.offers.guong_mat.state === 'open' && !G.todaysOffer(s), 'đủ mốc lại: mở lại trong Sổ tay, người mời không đứng chờ lần hai');
ok(!G.acceptOffer(s, 'senior') && G.acceptOffer(s, 'guong_mat')?.id === 'guong_mat' && s.ending === 'offer' && s.endingId === 'guong_mat' && s.part === 'over', 'Nhận: hết ván với kết cục đó; lời mời chưa mở thì không nhận được');
({s, r} = fresh(11)); s.day = 50; s.part = 'evening'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; G.nextDay(s, CARDS, r);
ok(s.offers.ky_cuu?.state === 'open', 'ngày 50: Junior kỳ cựu mở (không bao giờ treo)');
({s, r} = fresh(12)); Object.assign(s.stats, {xp: 100, ut: 60, qh: 50}); s.flags.push('na_qua_thu_viec');
s.missionsDone = HB.missions.slice(0, 9).map(m => m.id); s.part = 'evening'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []}; G.nextDay(s, CARDS, r);
ok(!s.offers.senior, 'Senior cần đủ 10 ô sổ tay');
s.missionsDone.push(10); s.part = 'evening'; G.nextDay(s, CARDS, r);
ok(s.offers.senior?.state === 'open', 'đủ XP 100, Uy tín 60, Quan hệ 50, sổ tay, Na qua thử việc: lời mời Senior');

// ---------- sa thải ----------
function sackRun(seed, setup = () => {}) {
  const {s, r} = fresh(seed); G.startMorning(s, CARDS, r); toMorning(s, r, 11); setup(s);
  s.stats.qh = 40; s.qhPeak = 40;
  while (s.part !== 'evening') step(s, r); s.stats.qh = 24; G.endOfDay(s); G.goHome(s);
  return {s, r};
}
({s, r} = sackRun(13));
ok(s.sack?.step === 1 && s.sack.d1 === 11 && G.drawNight(s, CARDS, r)?.id === 'SA_THE_VANG', 'Quan hệ tụt 16 từ mức cao nhất (từ ngày 10): tối đó chị Thảo nhắc nhẹ');
G.chooseOption(s, byId('SA_THE_VANG'), 2); G.nextDay(s, CARDS, r);
for (let g = 0; g < 400 && !(s.sack?.step === 2 && s.part === 'morning' && s.day === s.sack.recordDay); g++) { step(s, r, () => 'lam_task'); }
ok(G.todaysCard(s, CARDS)?.id === 'SA_BIEN_BAN' && s.day === 16, 'không lấy lại 10 điểm sau 3 ngày (thẻ vàng thứ Năm, hết hạn Chủ nhật): sáng làm việc sau đó là biên bản');
G.chooseOption(s, byId('SA_BIEN_BAN'), 2); while (s.part === 'morning') step(s, r);
ok(G.watchLine(s) === 'Đang trong diện theo dõi', 'HUD: Đang trong diện theo dõi');
s.part = 'afternoon'; let q = s.stats.qh; s.today.action = null; G.doAction(s, 'tam_chuyen', {partner: 'khoa'}, r);
ok(s.stats.qh - q === 10, 'đang bị theo dõi: Tám chuyện được gấp đôi Quan hệ');
s.stats.qh = q; G.endOfDay(s); G.goHome(s); G.nextDay(s, CARDS, r); HOLD = true;
for (let g = 0; g < 400 && s.part !== 'over' && !G.forcedCard(s, CARDS); g++) { step(s, r, () => 'lam_task'); if (s.part === 'evening') { s.stats.qh = Math.min(s.stats.qh, q); } }
ok(G.forcedCard(s, CARDS)?.id === 'SA_PHONG_HOP' && s.day === 22, 'hết 5 ngày (tới thứ Bảy) vẫn chưa lấy lại: 17:55 thứ Hai phòng họp riêng');
HOLD = false; G.chooseOption(s, G.forcedCard(s, CARDS), 0);
const rep = G.firedReport(s);
ok(s.ending === 'fired' && s.part === 'over' && rep.lines.length <= 4 && rep.lines.at(-1) === 'Đăng nhập Zalo trên máy tính công ty.' && rep.stats.includes('Thẻ vàng ngày 11, biên bản ngày 16'), 'kết cục Nội quy đã ghim trên nhóm, có danh sách vi phạm và ngày');
({s, r} = sackRun(14)); G.chooseOption(s, byId('SA_THE_VANG'), 2); G.nextDay(s, CARDS, r);
while (s.part !== 'evening') step(s, r); s.stats.qh = 35; G.endOfDay(s);
ok(!s.sack && s.qhPeak === 35, 'lấy lại 10 điểm trong 3 ngày: hết bị theo dõi, mức cao nhất tính lại từ đây');
({s, r} = sackRun(15, s => { s.close.thao = 45; }));
ok(s.sack?.pending === 13 && !s.sack.step, 'thân chị Thảo từ 40: thẻ vàng đến chậm 2 ngày');
({s, r} = fresh(16)); G.startMorning(s, CARDS, r); toMorning(s, r, 8); while (s.part !== 'evening') step(s, r);
s.qhPeak = 40; s.stats.qh = 20; G.endOfDay(s);
ok(!s.sack?.step, 'trước ngày 10 chưa xét thẻ vàng');
({s, r} = fresh(17)); G.startMorning(s, CARDS, r); toMorning(s, r, 12); while (s.part !== 'evening') step(s, r);
s.stats.ut = 2; G.endOfDay(s);
ok(!s.ending, 'tầng Junior không có luật Uy tín dưới 10 là bị cho nghỉ của tầng Intern');

// ---------- luật có hạn, KPI, sổ tay ----------
({s, r} = fresh(18)); s.day = 6; s.rooms.push('junior'); s.part = 'morning'; s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []};
G.chooseOption(s, byId('A2'), 0); s.part = 'afternoon'; s.stats.pin = 50; G.doAction(s, 'an_trua_co_ba', {}, r);
ok(s.stats.pin === 58, 'mì gói (A2): ăn trưa chỉ hồi nửa Pin (15 → 8) trong 5 ngày');
ok(G.timedLines(s)[0] === 'Mì gói: ăn trưa chỉ hồi nửa Pin', 'HUD có dòng luật có hạn');
s.day = 12; s.part = 'afternoon'; s.today.action = null; s.stats.pin = 50; G.doAction(s, 'an_trua_co_ba', {}, r);
ok(s.stats.pin === 65 && !G.timedLines(s).length, 'hết 5 ngày thì ăn trưa như cũ');
({s, r} = fresh(19)); s.day = 13; s.rooms.push('junior', 'mot1'); s.today = {delta: {xp: 0, pin: 0, ut: 0, qh: 0}, notes: []};
G.chooseOption(s, byId('HI1'), 0); s.part = 'afternoon'; q = s.stats.xp; G.doAction(s, 'lam_task', {}, r);
ok(s.stats.xp - q === 3 && G.timedLines(s)[0] === 'Đang trông hộ dự án của chị Hiền', 'trông hộ dự án (HI1): Làm task +1 XP, −2 Pin tới khi xong HI2');
G.chooseOption(s, byId('HI2'), 0); ok(!G.timedLines(s).length, 'xong HI2 thì hết');
({s, r} = fresh(20)); G.startMorning(s, CARDS, r);
ok(!s.week.kpi, 'tuần 1 không có KPI');
toMorning(s, r, 8); ok(!!s.week.kpi && G.kpiLine(s).startsWith('KPI tuần') && s.week.tasks.length >= 1, 'từ tuần 2 tuần nào cũng có KPI của chị Vy');
s.kpiNext = {week: 3, id: 'kpi_it_tam'}; toMorning(s, r, 15);
ok(s.week.kpi === 'kpi_it_tam' && G.kpiStatus(s).done, 'sau BB1: tuần sau KPI "Tám chuyện không quá 1 lần" (chị Thảo), đạt cho tới khi vượt');
s.part = 'afternoon'; s.today.action = null; G.doAction(s, 'tam_chuyen', {partner: 'khoa'}, r); s.part = 'afternoon'; s.today.action = null; G.doAction(s, 'tam_chuyen', {partner: 'khoa'}, r);
ok(!G.kpiStatus(s).done && G.kpiLine(s).includes('đã 2, tối đa 1'), 'tám 2 lần thì trượt');
({s, r} = fresh(21)); s.kpiLog = [{id: 'a', ok: true}, {id: 'b', ok: true}, {id: 'c', ok: false, ignored: true}, {id: 'd', ok: true}];
s.counters.minigameDays = {12: 'dat'}; s.close.khoa = 41; s.flags.push('khong_ai_ot');
G.checkMissions(s, HB);
ok([6, 7, 8, 9].every(id => s.missionsDone.includes(id)), 'sổ tay: cờ, đạt KPI 3 tuần, đạt mini-game, một người thân ở tầng 2');
({s, r} = fresh(22)); s.close.tuan = 90; G.checkMissions(s, HB);
ok(!s.missionsDone.includes(9), '"người thân ở tầng 2" không tính người tầng 1');

// ---------- lá buổi sáng ----------
({s, r} = fresh(23)); s.day = 20;
ok(G.choicesFor(s, byId('B1')).map(ch => ch.index).join() === '2,3', 'lựa chọn có requires chỉ hiện khi đủ cờ (B1)');
s.flags.push('vy_noi_hoa_don'); ok(G.choicesFor(s, byId('B1')).map(ch => ch.index).join() === '0,2,3', 'có cờ thì hiện thêm, giữ số thứ tự gốc cho chooseOption');
ok(G.cardIntro(s, byId('E_NA')) === byId('E_NA').intro && (s.flags.push('biet_na_tim_viec'), G.cardIntro(s, byId('E_NA'))) === byId('E_NA').introIf[0].intro, 'introIf đổi câu mở đầu theo cờ');
ok(G.cardIntro(s, byId('NA_NHAM')) === G.cardIntro(s, byId('NA_NHAM')) && byId('NA_NHAM').introVariants.includes(G.cardIntro(s, byId('NA_NHAM'))), 'introVariants: một câu, cả ngày như nhau');
({s, r} = fresh(24)); G.startMorning(s, CARDS, r); toMorning(s, r, 43); let rep4 = 0;
for (let g = 0; g < 600; g++) { if (s.part === 'morning' && s.today.cardId && byId(s.today.cardId)?.phases?.includes(4)) rep4++; step(s, r); }
ok(rep4 > 5 && s.part !== 'over', 'giai đoạn 4: lá lặp lại vẫn ra, ván chạy tiếp không có ngày cuối');

// Quán trà sữa tầng Junior (Lily 13/12): mở như tầng Intern (lá sceneAt "trasua"), lá mở quán TS_VY_KHAO có ngày riêng (3) nên ván nào cũng mở
{ const TS = CARDS.filter(c => c.sceneAt === 'trasua');
  ok(TS.length >= 5 && TS.every(c => c.sceneLine && c.npc && c.room && c.choices.length === 3), 'có lá rủ xuống quán (sceneAt trasua), lá nào cũng có câu ở quán, người rủ, chỗ chờ, 3 lựa chọn ' + TS.map(c => c.id));
  ok(byId('TS_VY_KHAO').day === 3 && byId('TS_VY_KHAO').sceneAt === 'trasua', 'TS_VY_KHAO: sáng ngày 3 chị Vy dẫn xuống quán');
  let {s, r} = fresh(31);
  ok(!s.rooms.includes('trasua') && !G.requiresOk(s, byId('EO_THANG_MAY').requires), 'ván mới chưa biết quán; "Thang máy dừng ở tầng 1" (bấm nút Quán trà sữa) chưa ra được');
  G.startMorning(s, CARDS, r); toMorning(s, r, 3);
  const c = G.todaysCard(s, CARDS);
  ok(s.day === 3 && c?.id === 'TS_VY_KHAO' && !s.rooms.includes('trasua'), 'sáng ngày 3: lá buổi sáng là TS_VY_KHAO, quán chưa mở trước khi xuống');
  G.chooseOption(s, c, 0);
  ok(s.rooms.includes('trasua') && G.requiresOk(s, byId('EO_THANG_MAY').requires), 'chọn xong ở quán: quán mở cho cả ván, lá thang máy ra được');
  if (s.part === 'morning') G.endMorning(s);
  ok(s.part === 'afternoon' && G.teaOpen(s) && G.buyTea(s, 'self') && !G.buyTea(s, 'self'), 'chiều ngày 3 xuống quán mua được, mỗi ngày một ly');
  let opened = 0, later = 0, N = 60;
  for (let seed = 0; seed < N; seed++) { const f = fresh(500 + seed); G.startMorning(f.s, CARDS, f.r); toMorning(f.s, f.r, 4); opened += f.s.rooms.includes('trasua');
    toMorning(f.s, f.r, 40); later += f.s.used.filter(id => byId(id)?.sceneAt === 'trasua' && id !== 'TS_VY_KHAO').length; }
  ok(opened === N, `${N} ván: sáng ngày 4 ván nào cũng đã mở quán (${opened}/${N})`);
  ok(later / N >= 1, `sau đó vẫn có người rủ xuống quán: trung bình ${(later / N).toFixed(1)} lần mỗi ván tới ngày 40`); }

// Sổ tay "Về thăm tầng 1": ai trong nhiệm vụ cũng đứng ở một phòng tầng 1 mở cho ván Junior (trước đây họ ở Phòng sếp, Phòng Intern đang đóng: 0/3 mãi)
{ const BI = fs.readFileSync(new URL('../../visual-design/ban-do-intern.js', import.meta.url), 'utf8'), to3d = {tuan: 'boss', mai: 'letan', coba: 'chef'};
  const runAt = Object.fromEntries([...(BI.match(/RUN_AT = \{junior:\{([\s\S]*?)\}\};/)?.[1] || '').matchAll(/^  (\w+): *\{.*room:'(\w+)'/gm)].map(m => [m[1], m[2]]));
  const tang1 = HB.missions.find(m => m.title === 'Về thăm tầng 1').goal.npcs, home = {letan: 'lobby', chef: 'canteen'};
  const stuck = tang1.filter(n => !CD.rooms.start.includes(runAt[to3d[n] || n] || home[to3d[n] || n]));
  ok(!stuck.length, 'Về thăm tầng 1: anh Tuấn, chị Hằng, anh Minh đứng ở phòng tầng 1 mở cho ván Junior ' + JSON.stringify(stuck)); }

console.log(fail ? `${fail} mục sai` : 'Tất cả đều đúng');
process.exit(fail ? 1 : 0);
