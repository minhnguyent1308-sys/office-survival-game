// Bot chơi tầng Junior bằng engine thật (visual-design/engine.js), không tự chạy luật như mo-phong-junior.mjs.
// Chạy từ thư mục này (Node 18+): node choi-thu-junior.mjs
// Env: N (số ván mỗi bot, mặc định 1000), SEED, DAYS (chạy tới ngày nào, mặc định 90), NOISE (0.65), MG (25,50,25), BOTS (chamchi,xahoi,kemna,lo).
// Bốn bot và cách chọn giống hệt mo-phong-junior.mjs, để so số của engine với số của bản mô phỏng (README, mục Tầng Junior).
// Bot không nhận lời mời nào ("Để em cân nhắc"): nó chơi tiếp để đo mỗi kết cục mở lần đầu vào ngày nào. Chỉ burnout và sa thải dừng ván.
// Mini-game tầng Junior: các game "floor": "junior" trong minigames.json, vào các ngày 12, 26, 40...
import * as G from '../../visual-design/engine.js';
import fs from 'fs';
import {kpiAction, kpiTalks, kpiTea, kpiShop, KPIFIRST} from './kpi-bot.mjs';   // weekly KPI tasks (Lily 13/12), same habits as mo-phong.mjs
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const CD = J('cards-junior.json'), CARDS = CD.cards, RV = J('danh-gia-junior.json'), NC = J('nhip-choi-junior.json'), HB = J('handbook-junior.json');
const N = +(process.env.N || 1000), DAYS = +(process.env.DAYS || 90), SEED = +(process.env.SEED || 0);
const NOISE = +(process.env.NOISE ?? 0.65), MGR = (process.env.MG || '25,50,25').split(',').map(x => +x / 100), SLACK = 4;
G.useRhythm(NC); G.useReview(RV, HB); G.useMinigames(J('minigames.json')); G.useFurniture(J('noi-that.json'));   // engine draws only "floor": "junior" games here

function rngOf(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
const W = {
  chamchi: {xp: 3, ut: 1.6, qh: .6, pin: .25, na: 1, naClose: .2},
  xahoi:   {xp: 1, ut: 1, qh: 3, pin: .3, na: .5, naClose: .5},
  kemna:   {xp: 1.5, ut: 1, qh: 1, pin: .3, na: 3, naClose: 1},
  lo:      {xp: 1, ut: 1, qh: -3, pin: .3, na: 0, naClose: -1},
};
function score(s, c, ch, w) {
  const e = ch.effects || {}, tgt = 'qhTarget' in ch ? ch.qhTarget : c.npc;
  let v = (e.xp || 0) * w.xp + (e.ut || 0) * w.ut + (e.qh || 0) * w.qh + (e.pin || 0) * w.pin * (s.stats.pin < 35 ? 4 : 1) + (e.na || 0) * w.na;
  if (tgt === 'na' || ch.close?.na) v += ((tgt === 'na' ? e.qh || 0 : 0) + (ch.close?.na || 0)) * w.naClose;
  return v;
}
function play(s, c, w, R) {
  if (G.autoResolves(s, c)) return G.chooseOption(s, c, 0);
  const list = G.choicesFor(s, c); if (!list.length) return G.chooseOption(s, c, 0);
  const ch = R() < NOISE ? list[Math.floor(R() * list.length)] : list.reduce((b, x) => (score(s, c, x, w) > score(s, c, b, w) ? x : b));
  return G.chooseOption(s, c, ch.index);
}
const wk = (s, id) => (s.counters.actions[id] || 0) - (s.week?.base.actions[id] || 0);
function afternoon(s, kind) {
  const ok = id => G.actionAvailable(s, id).ok, A = s.counters.actions, na = G.naOf(s), here = G.naHere(s);
  const hid = s.hidden && NC.kpi.hidden.find(k => k.id === s.hidden.id).goal.action;
  if (KPIFIRST) { const k = kpiAction(s, ok); if (k) return k; }   // KPIFIRST=1: the KPI before anything else (kiem-tra-kpi-tuan.mjs)
  if (s.stats.pin < 30 && ok('an_trua_co_ba')) return 'an_trua_co_ba';
  if (hid && wk(s, hid) < 1 && ok(hid) && kind !== 'lo') return hid;
  if (kind === 'lo') return ok('lam_task') ? 'lam_task' : 'mot_mot';
  if (kind === 'xahoi') return ok('tam_chuyen') ? 'tam_chuyen' : 'an_trua_co_ba';
  if (ok('hoc_ai')) return 'hoc_ai';
  if (kind === 'kemna' && here) return na.skill < 8 ? (ok('day_intern') ? 'day_intern' : 'lam_task') : (s.day % 2 && ok('giao_viec') ? 'giao_viec' : ok('day_intern') ? 'day_intern' : 'lam_task');
  const need = [];
  if ((A.an_trua_co_ba || 0) < 3) need.push('an_trua_co_ba');
  if (here && (A.day_intern || 0) < 5) need.push('day_intern');
  if (here && (A.giao_viec || 0) < 5 && na.skill >= 4) need.push('giao_viec');
  if ((A.mot_mot || 0) < 4) need.push('mot_mot');
  if (!NC.tang2.some(n => s.close[n] >= 40)) need.push('tam_chuyen');
  const left = Math.round(Math.max(0, 40 - s.day) * 5 / 7);
  if (need.length && need.length >= left - SLACK) { const a = need.find(ok); if (a) return a; }
  if (here && s.day < 45 && na.skill < 7 && s.day > 20 && ok('day_intern')) return 'day_intern';
  if (s.day > 18 && s.stats.qh < 50 && ok('tam_chuyen')) return 'tam_chuyen';
  const k = kpiAction(s, ok); if (k) return k;
  return s.stats.ut < 62 && s.day % 2 && ok('mot_mot') ? 'mot_mot' : 'lam_task';
}

export function run(kind, seed) {
  const R = rngOf(seed), w = W[kind];
  const s = G.newGame({rng: R, floor: 'junior', startRooms: CD.rooms.start});
  const firstOpen = {}, log = {yellow: false, record: false};
  const missions = () => G.checkMissions(s, HB);
  G.startJuniorHome(s); G.startMorning(s, CARDS, R);
  for (let guard = 0; guard < 2000 && s.part !== 'over' && s.day <= DAYS; guard++) {
    for (const [id, st] of Object.entries(s.offers || {})) if (!(id in firstOpen) && st.state !== 'locked') firstOpen[id] = s.day;
    if (s.sack?.step >= 1) log.yellow = true; if (s.sack?.step >= 2) log.record = true;
    if (s.part === 'morning') {
      for (const n of NC.tang2) if (n !== 'na' || G.naHere(s)) G.recordTalk(s, n);
      if (s.day >= 3) for (const n of ['tuan', 'hang', 'minh']) G.recordTalk(s, n);
      kpiTalks(s, [...NC.tang2.filter(n => n !== 'na' || G.naHere(s)), 'tuan', 'hang', 'minh', 'mai', 'coba'], R);
      const u = G.todaysUnlock(s, CARDS); if (u) { play(s, u, w, R); missions(); continue; }
      const sp = G.todaysSpecial(s, CARDS); if (sp) { play(s, sp, w, R); missions(); continue; }
      if (G.kpiToAnnounce(s)) { if (R() < NOISE && R() < .5) G.kpiIgnore(s, R); else G.kpiSeen(s); continue; }
      if (s.today.minigame && !s.today.cardDone) { const r = R(), gr = r < MGR[0] ? 'xuat_sac' : r < MGR[0] + MGR[1] ? 'dat' : 'truot'; G.playMinigame(s, gr); missions(); continue; }
      if (G.todaysOffer(s)) { G.laterOffer(s); continue; }
      const c = G.todaysCard(s, CARDS);
      if (c && !s.today.cardDone) { play(s, c, w, R); missions(); continue; }
      G.endMorning(s); continue;
    }
    if (s.part === 'afternoon') {
      const ev = G.todaysEvent(s, CARDS); if (ev) { play(s, ev, w, R); missions(); continue; }
      const ac = G.afternoonCard(s, CARDS); if (ac) { play(s, ac, w, R); missions(); continue; }
      let a = afternoon(s, kind); if (!G.actionAvailable(s, a).ok) a = 'lam_task';
      if (!G.actionAvailable(s, a).ok) a = Object.keys(NC.actions).find(x => G.actionAvailable(s, x).ok);
      const pool = NC.tang2.filter(n => n !== 'na' || G.naHere(s)), partner = pool[Math.floor(R() * pool.length)];
      G.doAction(s, a, {partner}, R); missions();
      const tea = kpiTea(s, R); if (tea) G.buyTea(s, tea);   // the bot buys tea only for a KPI task
      continue;
    }
    if (s.part === 'evening') {
      if (G.endOfDay(s)) break;
      const f = G.forcedCard(s, CARDS); if (f) { play(s, f, w, R); break; }
      if (s.day === 40) s.at40 = {...s.stats, missions: s.missionsDone.length, na: G.naOf(s).skill};
      G.goHome(s); kpiShop(s, R); const n = G.drawNight(s, CARDS, R); if (n) { play(s, n, w, R); missions(); }
      const r = G.nextDay(s, CARDS, R);
      if (r.weekend) { const c = G.todaysCard(s, CARDS); if (c) play(s, c, w, R); G.endWeekend(s, CARDS, R); }
      missions(); continue;
    }
  }
  return {s, firstOpen, log, end: s.ending, endDay: s.day};
}

const pct = (a, n) => (100 * a / n).toFixed(1).replace('.', ',') + '%';
const median = a => { if (!a.length) return '–'; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
if (import.meta.url === `file://${process.argv[1]}`) {
  const BOTS = (process.env.BOTS || 'chamchi,xahoi,kemna,lo').split(',');
  console.log(`Tầng Junior bằng engine thật, ${N} ván mỗi bot, tới ngày ${DAYS}, SEED=${SEED}, NOISE=${NOISE}`);
  for (const kind of BOTS) {
    const runs = Array.from({length: N}, (_, i) => run(kind, SEED * 100003 + i + 1));
    const at40 = runs.filter(r => r.s.at40), avg = k => (at40.reduce((a, r) => a + r.s.at40[k], 0) / (at40.length || 1)).toFixed(1).replace('.', ',');
    const na = runs.map(r => r.s.na || {});
    console.log(`\n== Bot ${kind} ==`);
    console.log(`Ngày 40 (còn chơi ${pct(at40.length, N)}): XP ${avg('xp')} · Pin ${avg('pin')} · Uy tín ${avg('ut')} · Quan hệ ${avg('qh')} · sổ tay ${avg('missions')}/10 · tay nghề Na ${avg('na')}`);
    const kl = runs.flatMap(r => (r.s.kpiLog || []).filter(k => k.week <= 6)), took = kl.filter(k => !k.ignored);
    console.log(`KPI chị Vy tuần 2-6: ${(took.reduce((a, k) => a + (k.tasks || [k.id]).length, 0) / (took.length || 1)).toFixed(2).replace('.', ',')} việc/KPI · đạt ${pct(took.filter(k => k.ok).length, took.length || 1)} số KPI đã nhận · làm lơ ${(kl.filter(k => k.ignored).length / N).toFixed(2).replace('.', ',')}/ván`);
    console.log(`Na qua thử việc: ${pct(na.filter(n => n.trial === 'pass').length, N)} · trượt hai lần: ${pct(na.filter(n => n.trial === 'fail2').length, N)} · đi du học: ${pct(runs.filter(r => G.hasFlag(r.s, 'na_di_du_hoc')).length, N)}`);
    const by = e => runs.filter(r => r.end === e);
    console.log(`Burnout: ${pct(by('burnout').length, N)} (trung vị ngày ${median(by('burnout').map(r => r.endDay))}) · Sa thải: ${pct(by('fired').length, N)} (trung vị ngày ${median(by('fired').map(r => r.endDay))}) · có thẻ vàng: ${pct(runs.filter(r => r.log.yellow).length, N)} · có biên bản: ${pct(runs.filter(r => r.log.record).length, N)}`);
    console.log('Kết cục mở (lời mời đến) | trước ngày 40 | trước ngày 60 | trước ngày ' + DAYS + ' | ngày mở trung vị');
    for (const e of RV.endings) {
      const days = runs.map(r => r.firstOpen[e.id]).filter(x => x !== undefined), le = D => pct(days.filter(x => x <= D).length, N);
      console.log(`  ${e.n} ${e.title.padEnd(36)} | ${le(40).padStart(6)} | ${le(60).padStart(6)} | ${le(DAYS).padStart(6)} | ${median(days)}`);
    }
  }
}
