// Kiểm tra KPI tuần nhiều việc (Lily 13/12: "mỗi KPI từ 2 tới 5 nhiệm vụ, random, cả tầng Intern và Junior").
// Chạy từ thư mục này (Node 18+): node kiem-tra-kpi-tuan.mjs   (tự chạy hai lần, mỗi tầng một tiến trình, vì engine giữ dữ liệu nhịp chơi của một tầng)
// 1. Luật: số việc, việc chính trước, không trùng nhóm, ngân sách buổi chiều, đếm tiến độ từng loại việc, save cũ, làm lơ, anh Tùng gánh.
// 2. Việc nào cũng làm được: bot "người chơi lý tưởng" (làm KPI trước mọi thứ, việc phụ nào cũng làm, mini-game luôn Đạt) chơi 400 ván
//    mỗi tầng; mọi việc "làm việc X n lần", chào hỏi, trà sữa, Chợ Trọ, mini-game phải xong 100% (việc giữ chỉ số thì tuỳ cách chơi).
import {spawnSync} from 'child_process';
import {fileURLToPath} from 'url';
const FLOOR = process.argv[2];
if (!FLOOR) {
  let bad = 0;
  for (const f of ['intern', 'junior']) { const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), f], {stdio: 'inherit'}); bad += r.status !== 0; }
  console.log(bad ? `${bad} tầng có mục sai` : 'Cả hai tầng đều đúng'); process.exit(bad ? 1 : 0);
}
// the ideal player, read by the bots when they are imported
Object.assign(process.env, {N: '0', KPIFIRST: '1', KPIFREE: '1', MG: '0,100,0', KPI: 'nhan'});
const G = await import('../../visual-design/engine.js');
const fs = await import('fs');
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const UP = FLOOR === 'junior', NC = J(UP ? 'nhip-choi-junior.json' : 'nhip-choi.json'), K = NC.kpi;
const CD = J(UP ? 'cards-junior.json' : 'cards.json'), CARDS = CD.cards;
const bot = await import(UP ? './choi-thu-junior.mjs' : './mo-phong.mjs');   // loads the floor's data into the engine
let fail = 0; const ok = (c, m) => { if (!c) { fail++; console.log('FAIL', m); } else console.log('ok  ', m); };
function rngOf(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
console.log(`\n== Tầng ${UP ? 'Junior (chị Vy)' : 'Intern (anh Tuấn)'} ==`);

// ---------- dữ liệu ----------
ok(G.validateRhythm(NC, CD).length === 0, 'dữ liệu KPI hợp lệ ' + JSON.stringify(G.validateRhythm(NC, CD)));
ok(K.count[0] === 2 && K.count[1] === 5 && K.budget >= 1 && K.title, `mỗi KPI 2-5 việc, ngân sách ${K.budget} buổi chiều, tên KPI "${K.title}"`);
const ids = K.pool.map(t => t.id); ok(new Set(ids).size === ids.length, 'id việc không trùng');
ok(K.pool.filter(t => !t.side).every(t => t.reward && t.lineOk && t.lineFail), 'việc chính nào cũng có thưởng, câu khen, câu nhắc');

// ---------- luật rút việc: 300 ván thật ----------
const groupOf = t => t.group || t.goal.action || t.goal.stat || t.goal.npc || t.goal.type;
const weeks = [];
for (let i = 1; i <= 300; i++) for (const k of bot.run('chamchi', i * 7919).s.kpiLog || []) weeks.push(k);
const multi = weeks.filter(k => k.id !== 'kpi_it_tam'), sizes = {};
for (const k of multi) sizes[k.tasks.length] = (sizes[k.tasks.length] || 0) + 1;
console.log('     số việc mỗi KPI (300 ván):', JSON.stringify(sizes));
ok(multi.length > 0 && multi.every(k => k.tasks.length >= 2 && k.tasks.length <= 5), 'mỗi KPI (trừ KPI riêng của chị Thảo) có 2-5 việc');
ok(Object.keys(sizes).length === 4, 'có đủ KPI 2, 3, 4 và 5 việc');
const T = id => G.kpiById(id);
ok(multi.every(k => !T(k.tasks[0]).side && k.tasks.slice(1).every(id => T(id).side)), 'việc đầu là việc chính, các việc sau là việc phụ');
ok(multi.every(k => new Set(k.tasks.map(id => groupOf(T(id)))).size === k.tasks.length), 'hai việc trong một KPI không cùng nhóm (vd. không vừa "Báo cáo 2 lần" vừa "Báo cáo 1 lần")');
ok(multi.every(k => Object.values(k.tasks.reduce((m, id) => (m[T(id).goal.type] = (m[T(id).goal.type] || 0) + 1, m), {})).every(n => n <= 2)), 'tối đa hai việc cùng loại');
ok(multi.every(k => k.tasks.slice(1).reduce((a, id) => a + G.taskCost(T(id)), G.taskCost(T(k.tasks[0]))) <= Math.max(K.budget, G.taskCost(T(k.tasks[0])))),
  `tổng số buổi chiều các việc cần không vượt ${K.budget} (hoặc chỉ việc chính)`);
const seen = new Set(weeks.flatMap(k => k.tasks || []));
// a task behind a flag the bot reaches late (tầng Intern Chợ Trọ: chị Mai's message after helping her twice) is checked by taskOpen below
const never = K.pool.filter(t => !t.onlyAfter && !t.requires?.flags && !seen.has(t.id)).map(t => t.id);
ok(!never.length, 'mọi việc trong kho đều có lúc được rút ' + JSON.stringify(never));

// ---------- việc nào cũng làm được: người chơi lý tưởng ----------
const tally = {};
for (const k of weeks.filter(k => !k.ignored)) for (const id of k.tasks || []) { const x = (tally[id] ||= [0, 0]); x[0]++; if ((k.miss || []).includes(id)) x[1]++; }
const mustDo = t => ['action_count', 'talk_count', 'talk_npc', 'tea_count', 'buy_count', 'minigame_ok'].includes(t.goal.type);
const missed = Object.entries(tally).filter(([id, [, m]]) => m && mustDo(T(id)) && T(id).goal.type !== 'action_ok_count').map(([id, [n, m]]) => `${id} ${m}/${n}`);
ok(!missed.length, 'người chơi lý tưởng làm xong 100% mọi việc "làm X n lần", chào hỏi, trà sữa, Chợ Trọ, mini-game ' + JSON.stringify(missed));
console.log('     trượt (do may rủi hoặc chỉ số, không phải việc không làm được):', JSON.stringify(Object.fromEntries(Object.entries(tally).filter(([, [, m]]) => m).map(([id, [n, m]]) => [id, `${(100 * m / n).toFixed(0)}%`]))));

// ---------- tiến độ từng loại việc ----------
const fresh = (seed = 3) => { const r = rngOf(seed), s = G.newGame({rng: r, startRooms: CD.rooms?.start, ...(UP ? {floor: 'junior'} : {})}); s.home = {wallet: 500, owned: {}}; return {s, r}; };
function weekWith(tasks, day = 8) {   // a Monday with the given tasks, as startWeek would leave it
  const {s, r} = fresh(); s.day = day; s.part = 'afternoon'; s.rooms = [...(CD.rooms?.ids || G.ROOM_IDS), 'trasua'];
  s.week = {n: G.weekOf(day), base: {actions: {...s.counters.actions}, stats: {...s.stats}, tea: {}, bought: 0}, low: {...s.stats}, talked: [], kpi: tasks[0], tasks, kpiSeen: true};
  return {s, r};
}
const lead = K.pool.find(t => !t.side && t.goal.type === 'action_count'), side = type => K.pool.find(t => t.side && t.goal.type === type);
let {s, r} = weekWith([lead.id, side('talk_npc').id, side('tea_count').id]);
let st = G.kpiStatus(s);
ok(st.b === 3 && st.a === 0 && !st.done && G.kpiLine(s) === `KPI tuần 2 · 0/3 việc` && G.kpiLines(s).length === 4, 'HUD: một dòng tóm tắt "KPI tuần 2 · 0/3 việc" và một dòng mỗi việc');
ok(G.kpiOf(s).title === K.title.replace('{tuan}', 2).replace('{n}', 3) && JSON.stringify(G.kpiOf(s).reward) === JSON.stringify(lead.reward), 'tên KPI theo số việc, thưởng của việc chính');
const npc = side('talk_npc').goal.npc; G.recordTalk(s, npc); G.recordTalk(s, npc);
ok(G.kpiStatus(s).tasks[1].done && G.kpiStatus(s).a === 1, `nói chuyện với ${npc} trong tuần: xong việc "${side('talk_npc').title}"`);
s.counters.talked = [npc]; const s2 = weekWith([side('talk_npc').id]).s; s2.counters.talked = [npc];
ok(!G.kpiStatus(s2).done, 'đã nói chuyện ở tuần trước không tính cho tuần này');
const kind = side('tea_count').goal.kind; G.buyTea(s, kind || 'self');
ok(G.kpiStatus(s).tasks[2].done === (side('tea_count').goal.count === 1), 'mua trà sữa trong tuần được tính');
for (let i = 0; i < lead.goal.count; i++) { s.part = 'afternoon'; s.today.action = null; G.doAction(s, lead.goal.action, {sitting: ['hang'], partner: 'hang', senior: 'hang'}, r); }
ok(G.kpiStatus(s).tasks[0].done, `làm "${lead.title}" xong việc chính`);
({s} = weekWith([lead.id, side('talk_count').id]));
for (const n of ['mai', 'mai', 'tuan']) G.recordTalk(s, n);
ok(G.kpiStatus(s).tasks[1].a === 2, 'chào hỏi: đếm số người khác nhau (chào chị Mai hai lần vẫn là một người)');

// ---------- đọc KPI ở bảng / Sổ tay, thông báo xong việc (Lily 13/12: không hiện danh sách lên HUD) ----------
G.usePerks(J('than-thiet.json'));
const kpiToasts = s => G.perkNews(s, CARDS).filter(m => m.startsWith('KPI'));
const hold = K.pool.find(t => t.side && t.goal.type === 'stat_min');
({s} = weekWith([lead.id, side('talk_npc').id, ...(hold ? [hold.id] : [])]));
ok(G.kpiFresh(s), 'KPI mới chưa đọc: bảng ghi "KPI mới", nút KPI nhấp nháy');
ok(G.kpiOpened(s) && !G.kpiFresh(s) && !G.kpiOpened(s), 'mở bảng hoặc tab KPI một lần là đã đọc');
ok(!kpiToasts(s).length, 'đầu tuần không báo gì' + (hold ? ' (việc "giữ chỉ số" đạt sẵn từ thứ Hai không tính là tin mới)' : ''));
G.recordTalk(s, side('talk_npc').goal.npc);
let news = kpiToasts(s); ok(news.length === 1 && news[0].includes(side('talk_npc').title) && news[0].endsWith(`${G.kpiStatus(s).a}/${G.kpiStatus(s).b}`), 'xong một việc: một thông báo kèm tiến độ ' + JSON.stringify(news));
ok(!kpiToasts(s).length, 'mỗi việc chỉ báo một lần');
for (let i = 0; i < lead.goal.count; i++) { s.part = 'afternoon'; s.today.action = null; G.doAction(s, lead.goal.action, {sitting: ['hang'], partner: 'hang', senior: 'hang'}, r); }
news = kpiToasts(s); ok(G.kpiStatus(s).done && news.at(-1).includes('đạt cả'), 'xong việc cuối: báo đạt cả tuần ' + JSON.stringify(news));
({s} = weekWith([lead.id, side('buy_count').id]));
G.useFurniture(J('noi-that.json')); G.ensureHome(s); s.home.wallet = 500; if (!UP) s.flags.push('mo_cho_tro');
const cheap = G.furnitureData().items.filter(i => G.canBuy(s, i.id).ok).sort((a, b) => a.price - b.price)[0];
G.buyItem(s, cheap.id); ok(G.kpiStatus(s).tasks[1].done, `mua "${cheap.name || cheap.id}" ở Chợ Trọ: xong việc Chợ Trọ`);
({s} = weekWith([lead.id, side('minigame_ok').id], UP ? 22 : 8));
const mgDay = (s.week.n - 1) * 7 + 5; ok(G.isMinigameDay(mgDay), `tuần ${s.week.n} có mini-game ngày ${mgDay}`);
(s.counters.minigameDays ||= {})[mgDay] = 'truot'; ok(!G.kpiStatus(s).tasks[1].done, 'mini-game Trượt chưa xong việc');
s.counters.minigameDays[mgDay] = 'dat'; ok(G.kpiStatus(s).tasks[1].done, 'mini-game Đạt: xong việc');

// ---------- chỉ rút việc làm được trong tuần ----------
({s} = fresh()); s.day = 15; s.rooms = (CD.rooms?.start || []).slice(); s.home.wallet = 0;
const friday = 19;
ok(!G.taskOpen(s, side('tea_count'), friday), 'chưa biết đường tới quán trà sữa: không rút việc trà sữa');
ok(!G.taskOpen(s, side('buy_count'), friday), 'ví không đủ tiền (hoặc Chợ Trọ chưa mở): không rút việc Chợ Trọ');
ok(!G.taskOpen(s, side('minigame_ok'), friday), `tuần 3 không có mini-game: không rút việc mini-game`);
if (UP) { s.flags.push('na_di_du_hoc'); ok(!G.taskOpen(s, K.pool.find(t => t.goal.npc === 'na'), friday) && !G.taskOpen(s, K.pool.find(t => t.side && t.goal.action === 'day_intern'), friday), 'Na đi du học: không rút việc dạy Na, hỏi thăm Na'); }
else ok(!G.taskOpen(s, side('talk_npc') && K.pool.find(t => t.goal.npc === 'coba'), friday), 'căng tin chưa mở: không rút việc chào cô Ba');

// ---------- save, làm lơ, thứ Sáu ----------
({s, r} = fresh(9)); G.startMorning(s, CARDS, r);
while (!(s.week?.kpi && G.kpiToAnnounce(s))) { s.part = 'evening'; G.endOfDay(s); const w = G.nextDay(s, CARDS, r); if (w.weekend) G.endWeekend(s, CARDS, r); }
const saved = JSON.parse(JSON.stringify(s));
ok(saved.week.tasks.length >= 2 && JSON.stringify(G.kpiOf(saved).tasks.map(t => t.id)) === JSON.stringify(s.week.tasks), 'việc của tuần nằm trong save: tải lại không rút lại');
const old = JSON.parse(JSON.stringify(s)); old.week.kpi = lead.id; delete old.week.tasks;
ok(G.kpiOf(old).tasks.length === 1 && G.kpiLine(old).startsWith(`KPI tuần: ${lead.title}`), 'save cũ (một KPI, không có danh sách việc) vẫn chạy như trước');
const ig = G.kpiIgnore(s, r); ok(ig && !s.week.kpi && !s.week.tasks && s.kpiLog.at(-1).ignored && s.kpiLog.at(-1).tasks.length >= 2, 'làm lơ: cả tờ KPI biến mất, ghi lại các việc');
({s, r} = weekWith([lead.id, side('talk_npc').id])); s.day = 12; s.part = 'evening';
const w = G.nextDay(s, CARDS, r);
ok(w.kpi && !w.kpi.ok && w.kpi.tasks.length === 2 && JSON.stringify(s.kpiLog.at(-1).miss) === JSON.stringify([lead.id, side('talk_npc').id]), 'tối thứ Sáu: chấm cả danh sách, ghi việc còn thiếu');

console.log(fail ? `${fail} mục sai` : 'Tất cả đều đúng');
process.exit(fail ? 1 : 0);
