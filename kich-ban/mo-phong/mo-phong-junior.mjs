// Mô phỏng cân bằng tầng Junior. Chạy từ thư mục này (Node 22+): node mo-phong-junior.mjs
// Env: N (số ván mỗi kiểu bot, mặc định 2000), SEED, DAYS (chạy tới ngày nào, mặc định 90), NOISE (0.65 như bot tầng Intern),
//      MG (tỉ lệ Xuất sắc,Đạt,Trượt %, mặc định 25,50,25), SLACK (4), BOTS (chamchi,xahoi,kemna,lo).
// Tầng Junior chưa có engine riêng, nên script này tự chạy luật của doc Kịch bản tầng Junior và Plan story
// trên dữ liệu cards-junior.json, danh-gia-junior.json, nhip-choi-junior.json, handbook-junior.json. Xem README.md, mục Tầng Junior.
// Bot không nhận lời mời kết cục nào: nó chơi tiếp để đo mỗi kết cục mở lần đầu vào ngày nào. Chỉ burnout và sa thải dừng ván.
import fs from 'fs';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const CD = J('cards-junior.json'), CARDS = CD.cards, RV = J('danh-gia-junior.json'), NC = J('nhip-choi-junior.json'), HB = J('handbook-junior.json');
const MGAMES = J('minigames.json').games.filter(g => g.rewards && (g.days || []).length);   // tầng Junior chưa có game riêng: dùng thưởng của game tầng Intern
const byId = Object.fromEntries(CARDS.map(c => [c.id, c]));
const N = +(process.env.N || 2000), DAYS = +(process.env.DAYS || 90), SLACK = +(process.env.SLACK ?? 4);
const NOISE = +(process.env.NOISE ?? 0.65), MGR = (process.env.MG || '25,50,25').split(',').map(x => +x / 100);
const CAP = {xp: 150, pin: 100, ut: 100, qh: 100}, WAKE_PIN = 5, STATS = ['xp', 'pin', 'ut', 'qh'];
const TANG2 = NC.tang2, A = NC.actions, FIRED = RV.forced.find(f => f.id === 'fired').watch, NA = RV.na;

function rngOf(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; }; }
let R = Math.random;
const weekday = d => (d - 1) % 7, isWeekend = d => weekday(d) >= 5, weekOf = d => Math.floor((d - 1) / 7) + 1;
const phaseOf = d => NC.phases.find(p => p.to === null || d <= p.to).phase;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const has = (s, f) => s.flags.has(f);
const nextWorkday = d => { while (isWeekend(d)) d++; return d; };

/* ---------- state ---------- */
function newRun() {
  return {day: 1, stats: {...NC.start}, close: Object.fromEntries(NC.npcs.map(n => [n, NC.closeStart])), flags: new Set(), used: new Set(),
    rooms: new Set(CD.rooms.start), actions: {}, okGiao: 0, followups: [], made: new Set(), history: [],
    na: {skill: NA.start, hong: 0, nham: 0, trial: null}, kpiDone: 0, kpiIgnored: 0, mgOk: 0, week: null, hidden: null,
    timed: [], qhPeak: NC.start.qh, sack: null, tipShown: false, firstAvail: {}, offered: new Set(), ending: null, endDay: null,
    aiOpen: false, aiWeek: 0, special: null, log: {naPass45: false, naPass75: false, duHoc: false, yellow: 0, record: 0}};
}
const naHere = s => s.day >= 5 && !has(s, 'na_di_du_hoc');

function req(s, r) {
  if (!r) return true;
  if (r.flags && !r.flags.every(f => has(s, f))) return false;
  if (r.anyFlags && !r.anyFlags.some(f => has(s, f))) return false;
  if (r.notFlags && r.notFlags.some(f => has(s, f))) return false;
  if (r.stats && !Object.entries(r.stats).every(([k, v]) => s.stats[k] >= v)) return false;
  if (r.closeness && !Object.entries(r.closeness).every(([k, v]) => (s.close[k] ?? 0) >= v)) return false;
  if (r.actions && !Object.entries(r.actions).every(([k, v]) => (s.actions[k] || 0) >= v)) return false;
  if (r.minDay && s.day < r.minDay) return false;
  if (r.weekActionsMax && !Object.entries(r.weekActionsMax).every(([k, v]) => (s.week?.actions[k] || 0) <= v)) return false;
  if (r.missionsAll && missionsDone(s) < HB.missions.length) return false;
  return true;
}

function addStats(s, e) {
  for (const k of STATS) { let d = e[k] || 0; if (k === 'xp' && d < 0) d = 0; s.stats[k] = clamp(s.stats[k] + d, 0, CAP[k]); }
  if (e.na) s.na.skill = clamp(s.na.skill + e.na, 0, NA.max);
  s.qhPeak = Math.max(s.qhPeak, s.stats.qh);
}
const addClose = (s, n, d) => { if (n && n in s.close) s.close[n] = clamp(s.close[n] + d, 0, 100); };
function count(s, a, n = 1) { s.actions[a] = (s.actions[a] || 0) + n; if (s.week) s.week.actions[a] = (s.week.actions[a] || 0) + n; }

/* ---------- cards ---------- */
const choicesOf = (s, c) => (c.choices || []).filter(ch => req(s, ch.requires));
function score(s, ch, c, w) {
  const e = ch.effects || {}, tgt = 'qhTarget' in ch ? ch.qhTarget : c.npc;
  let v = (e.xp || 0) * w.xp + (e.ut || 0) * w.ut + (e.qh || 0) * w.qh + (e.pin || 0) * w.pin * (s.stats.pin < 35 ? 4 : 1) + (e.na || 0) * w.na;
  if (tgt === 'na' || ch.close?.na) v += ((tgt === 'na' ? e.qh : 0) + (ch.close?.na || 0)) * w.naClose;
  for (const f of ch.addFlags || []) v += w.flags?.[f] || 0;
  return v;
}
function pick(s, c, w, list = choicesOf(s, c)) {
  if (!list.length) return null;
  if (R() < NOISE) return list[Math.floor(R() * list.length)];
  return list.reduce((b, ch) => (score(s, ch, c, w) > score(s, b, c, w) ? ch : b));
}
function play(s, c, w, list) {
  const ch = pick(s, c, w, list); s.used.add(c.id); s.history.push(c);
  if (!ch) return null;
  addStats(s, ch.effects || {});
  const tgt = 'qhTarget' in ch ? ch.qhTarget : c.npc;
  if (ch.effects?.qh) addClose(s, tgt, ch.effects.qh);
  for (const [n, d] of Object.entries(ch.close || {})) addClose(s, n, d);
  (ch.addFlags || []).forEach(f => s.flags.add(f)); (ch.removeFlags || []).forEach(f => s.flags.delete(f));
  if (ch.followup) { const key = c.id + '>' + ch.followup.card; if (!s.made.has(key)) { s.made.add(key); s.followups.push({card: ch.followup.card, due: s.day + ch.followup.afterDays}); } }
  if (ch.countsAs === 'mot_mot') count(s, 'bao_tien_do');
  if (ch.countsAs === 'day_intern') count(s, 'day_intern');
  if (ch.timedRule) s.timed.push({until: s.day + ch.timedRule.days, action: 'an_trua_co_ba', mult: {pin: 0.5}});
  if (c.timedRule) s.timed.push({untilCard: c.timedRule.until, action: 'lam_task', add: c.timedRule.actions.lam_task.add});
  if (c.id === 'BB1') s.bbKpiWeek = weekOf(s.day) + 1;
  return ch;
}
function weighted(list) {
  const t = list.reduce((a, c) => a + (c.weight ?? 1), 0); if (!t) return null;
  let r = R() * t; for (const c of list) { r -= c.weight ?? 1; if (r < 0) return c; } return list.at(-1);
}
const roomOk = (s, c) => !c.room || s.rooms.has(c.room) || c.room === 'trasua';
function pool(s, filter) {
  const ph = phaseOf(s.day);
  return CARDS.filter(c => filter(c) && (c.phases || []).includes(ph) && req(s, c.requires) && roomOk(s, c) && (!s.used.has(c.id) || c.repeatable)
    && (c.weight ?? 0) > 0 && (c.weekday === undefined || c.weekday === weekday(s.day)));
}
function dueFollowup(s, night) {
  const due = s.followups.filter(f => f.due <= s.day && !!byId[f.card].when === night && (byId[f.card].when !== 'midday')).sort((a, b) => a.due - b.due);
  for (const f of due) { s.followups.splice(s.followups.indexOf(f), 1); const c = byId[f.card]; if (req(s, c.requires)) return c; }
  return null;
}
function drawMorning(s) {
  const p = pool(s, c => ['normal', 'character_event'].includes(c.type) && !c.when && c.day === undefined);
  const ev = p.find(c => c.type === 'character_event'); if (ev) return ev;
  const last = s.history.at(-1), prev = s.history.at(-2), twoHeavy = last?.heavy && prev?.heavy;
  let paced = p.filter(c => !(last && c.npc && c.npc === last.npc) && !(twoHeavy && c.heavy));
  if (!paced.length) paced = p;
  return weighted(paced);
}

/* ---------- missions, endings ---------- */
function missionOk(s, m) {
  const g = m.goal;
  switch (g.type) {
    case 'talk_all_npcs': return g.npcs.includes('tuan') ? s.day >= 3 : s.day >= (g.npcs.includes('na') ? 5 : 1);   // trò chuyện không tốn lượt: coi như xong sớm, như bot tầng Intern
    case 'action_count': return (s.actions[g.action] || 0) >= g.count;
    case 'flag': return has(s, g.flag);
    case 'kpi_done': return s.kpiDone >= g.count;
    case 'minigame_grade': return s.mgOk >= g.count;
    case 'closeness_any': return g.npcs.some(n => s.close[n] >= g.min);
  }
  return false;
}
function missionsDone(s) { s.mDone ||= new Set(); for (const m of HB.missions) if (!s.mDone.has(m.id) && missionOk(s, m)) s.mDone.add(m.id); return s.mDone.size; }
function checkEndings(s) {
  missionsDone(s);
  for (const e of RV.endings) if (!(e.id in s.firstAvail) && req(s, e.when)) s.firstAvail[e.id] = s.day;
}

/* ---------- weekly: KPI, special day ---------- */
function kpiProgress(s, k) {
  const g = k.goal, wk = s.week;
  switch (g.type) {
    case 'action_count': return (wk.actions[g.action] || 0) >= g.count;
    case 'action_ok_count': return wk.okGiao >= g.count;
    case 'action_max': return (wk.actions[g.action] || 0) <= g.max;
    case 'stat_min': return wk.minPin >= g.min;
    case 'stat_gain': return s.stats[g.stat] - wk.start[g.stat] >= g.gain;
  }
}
function startWeek(s, w) {
  const wk = weekOf(s.day);
  s.week = {actions: {}, okGiao: 0, start: {...s.stats}, minPin: s.stats.pin, kpi: null};
  if (wk >= NC.kpi.fromWeek) {
    let list = NC.kpi.pool.filter(k => !k.onlyAfter && (naHere(s) || !['kpi_day_na', 'kpi_giao_viec'].includes(k.id)));
    const k = s.bbKpiWeek === wk ? NC.kpi.pool.find(k => k.id === 'kpi_it_tam') : list[Math.floor(R() * list.length)];
    if (R() < NOISE && R() < 0.5) {   // làm lơ, như bot tầng Intern
      s.kpiIgnored++; const st = STATS[Math.floor(R() * 4)], d = 2 + Math.floor(R() * 4);
      s.stats[st] = clamp(s.stats[st] - d, 0, CAP[st]);
    } else s.week.kpi = k;
  }
  if (wk === 3) s.hidden = {kpi: NC.kpi.hidden[0], day: 19};
  // ngày đặc biệt: tối đa một ngày mỗi tuần; SD_AI rơi vào tuần 5 hoặc 6 (đã chọn lúc vào ván)
  s.special = null;
  if (wk === s.aiWeek) s.special = {card: byId.SD_AI, day: s.day + Math.floor(R() * 5)};
  else if (wk >= NC.specialDays.fromWeek && R() < NC.specialDays.chance) {
    const ph = phaseOf(s.day + 2);
    const sp = CARDS.filter(c => c.type === 'special_day' && c.id !== 'SD_AI' && (c.phases || []).includes(ph) && !s.used.has(c.id) && req(s, c.requires) && (c.weight ?? 0) > 0);
    const c = weighted(sp); if (c) s.special = {card: c, day: s.day + (c.weekday ?? Math.floor(R() * 5))};
  }
}
function endWeek(s) {
  const k = s.week?.kpi;
  if (k && kpiProgress(s, k)) { s.kpiDone++; addStats(s, k.reward); }
}

/* ---------- afternoon ---------- */
function actionOk(s, id) {
  const a = A[id];
  if (s.todayRules?.[id]?.off) return false;
  if (a.fromDay && (s.day < a.fromDay || !naHere(s))) return false;
  if (id === 'hoc_ai') return s.aiOpen && (s.week.actions.hoc_ai || 0) < (a.daysPerWeek || 1);
  return true;
}
function doAction(s, id, partner) {
  let rid = id;
  if (id === 'lam_task' && s.todayRules?.lam_task?.replaceWith) rid = s.todayRules.lam_task.replaceWith;
  const a = A[rid], rule = s.todayRules?.[rid] || {};
  const e = {...a.effects};
  for (const [k, m] of Object.entries(rule.mult || {})) if (k in e) e[k] *= m;
  for (const t of s.timed) if (t.action === rid) { for (const [k, v] of Object.entries(t.add || {})) e[k] = (e[k] || 0) + v; for (const [k, m] of Object.entries(t.mult || {})) if (k in e) e[k] = Math.round(e[k] * m); }
  if (s.sack?.step === 2 && FIRED.record.actions[rid]) for (const [k, m] of Object.entries(FIRED.record.actions[rid].mult)) e[k] = (e[k] || 0) * m;
  addStats(s, e);
  if (a.closeness) addClose(s, a.closeness, a.closenessGain);
  if (rid === 'tam_chuyen') addClose(s, partner, a.closenessPartner);
  count(s, rid); if (rid === 'mot_mot') count(s, 'bao_tien_do');
  if (rid === 'giao_viec') {
    const perk = has(s, 'than_voi_na') && !s.week.giaoPerkUsed;
    const fail = !perk && R() < Math.max(0, a.failChance.base + a.failChance.perSkill * s.na.skill);
    if (perk) s.week.giaoPerkUsed = true;
    if (fail) { s.na.hong++; if (s.na.nham < 3) { s.na.nham++; s.followups.push({card: 'NA_NHAM', due: nextWorkday(s.day + 1), nham: true}); } }
    else { s.okGiao++; s.week.okGiao++; }
  }
  s.week.minPin = Math.min(s.week.minPin, s.stats.pin);
}
const W = {
  chamchi: {xp: 3, ut: 1.6, qh: .6, pin: .25, na: 1, naClose: .2, flags: {}},
  xahoi:   {xp: 1, ut: 1, qh: 3, pin: .3, na: .5, naClose: .5, flags: {}},
  kemna:   {xp: 1.5, ut: 1, qh: 1, pin: .3, na: 3, naClose: 1, flags: {}},
  lo:      {xp: 1, ut: 1, qh: -3, pin: .3, na: 0, naClose: -1, flags: {}},   // cố tình làm tụt Quan hệ: kiểm tra chuỗi sa thải
};
function afternoon(s, kind) {
  const ok = id => actionOk(s, id), Ac = s.actions;
  const hid = s.hidden && !(s.week.actions[s.hidden.kpi.goal.action] >= 1) ? s.hidden.kpi.goal.action : null;
  if (s.stats.pin < 30 && ok('an_trua_co_ba')) return 'an_trua_co_ba';
  if (hid && ok(hid) && kind !== 'lo') return hid;
  if (kind === 'lo') return ok('lam_task') ? 'lam_task' : 'mot_mot';
  if (kind === 'xahoi') return ok('tam_chuyen') ? 'tam_chuyen' : 'an_trua_co_ba';
  if (ok('hoc_ai') && kind !== 'xahoi') return 'hoc_ai';
  if (kind === 'kemna' && naHere(s)) return s.na.skill < 8 ? (ok('day_intern') ? 'day_intern' : 'lam_task') : (s.day % 2 && ok('giao_viec') ? 'giao_viec' : ok('day_intern') ? 'day_intern' : 'lam_task');
  // chăm chỉ: lo đủ sổ tay trước ngày 40, giữ Na đủ tay nghề cho ngày 45
  const need = [];
  if ((Ac.an_trua_co_ba || 0) < 3) need.push('an_trua_co_ba');
  if (naHere(s) && (Ac.day_intern || 0) < 5) need.push('day_intern');
  if (naHere(s) && (Ac.giao_viec || 0) < 5 && s.na.skill >= 4) need.push('giao_viec');
  if ((Ac.mot_mot || 0) < 4) need.push('mot_mot');
  if (!TANG2.some(n => s.close[n] >= 40)) need.push('tam_chuyen');
  const left = Math.round(Math.max(0, 40 - s.day) * 5 / 7);
  if (need.length && need.length >= left - SLACK) { const a = need.find(ok); if (a) return a; }
  if (naHere(s) && s.day < 45 && s.na.skill < 6 + 1 && s.day > 20 && ok('day_intern')) return 'day_intern';
  if (s.day > 18 && s.stats.qh < 50 && ok('tam_chuyen')) return 'tam_chuyen';
  const k = s.week.kpi;
  if (k && !kpiProgress(s, k) && k.goal.type === 'action_count' && ok(k.goal.action)) return k.goal.action;
  return s.stats.ut < 62 && s.day % 2 && ok('mot_mot') ? 'mot_mot' : 'lam_task';
}

/* ---------- sa thải ---------- */
function sackCheck(s, w) {
  const qh = s.stats.qh;
  if (!s.sack) {
    const late = has(s, 'than_voi_thao') || s.close.thao >= FIRED.thaoDelay.closeness ? FIRED.thaoDelay.days : 0;
    const bad = s.day >= FIRED.yellow.fromDay && (s.qhPeak - qh >= FIRED.yellow.drop || (s.day >= FIRED.yellow.orBelow.fromDay && qh < FIRED.yellow.orBelow.qh));
    if (bad) { s.pendingYellow ??= s.day + late; if (s.day >= s.pendingYellow) { s.sack = {step: 1, base: qh, until: s.day + FIRED.yellow.days}; s.log.yellow++; s.pendingYellow = null; return 'SA_THE_VANG'; } }
    else s.pendingYellow = null;
    return null;
  }
  const back = qh - s.sack.base >= FIRED.yellow.recover;
  if (back) { s.sack = null; s.qhPeak = qh; return null; }     // lấy lại đủ: hết bị theo dõi, mức cao nhất tính lại từ đây (doc chưa ghi, tạm)
  if (s.sack.step === 1 && s.day >= s.sack.until) { s.sack = {step: 2, base: s.sack.base, until: s.day + FIRED.record.days, low: qh}; s.log.record++; s.recordTomorrow = true; return null; }
  if (s.sack.step === 2 && (s.day >= s.sack.until || qh <= s.sack.low - FIRED.meeting.orDropWhileWatched)) return 'SA_PHONG_HOP';
  return null;
}

/* ---------- one run ---------- */
export function run(kind, seed) {
  R = rngOf(seed); const s = newRun(), w = W[kind];
  s.aiWeek = R() < .5 ? 5 : 6;
  for (s.day = 1; s.day <= DAYS && !s.ending; s.day++) {
    if (isWeekend(s.day)) continue;
    const d = s.day;
    if (weekday(d) === 0 || d === 1) startWeek(s, w);
    if (d > 1) addStats(s, {pin: WAKE_PIN});
    s.todayRules = null; s.timed = s.timed.filter(t => (t.until ? t.until >= d : !s.used.has(t.untilCard)));
    // 08:29: lá mở tầng, ngày đặc biệt
    const u = CARDS.find(c => c.type === 'unlock' && c.day === d);
    if (u) { play(s, u, w); (u.unlocks || []).forEach(r => s.rooms.add(r)); }
    if (s.special?.day === d) { const c = s.special.card; play(s, c, w); s.todayRules = c.rules?.actions || null; if (c.id === 'SD_AI') s.aiOpen = true; }
    // buổi sáng
    const mgDay = d >= NC.minigames.firstDay && (d - NC.minigames.firstDay) % NC.minigames.every === 0;
    const newOffer = RV.endings.find(e => e.id in s.firstAvail && !s.offered.has(e.id));
    if (s.recordTomorrow) { s.recordTomorrow = false; play(s, byId.SA_BIEN_BAN, w); }
    else if (d === 45 || (d === 75 && s.na.trial === 'fail1')) {
      const pass = d === 45 ? s.na.skill >= NA.trial[0].minSkill && s.na.hong <= NA.trial[0].maxHong : s.na.skill >= NA.trial[1].minSkill;
      const c = byId.NA_THU_VIEC, br = c.branches[pass ? 'pass' : 'fail'];
      play(s, {...c, choices: br.choices}, w);
      if (pass) { s.na.trial = 'pass'; s.log[d === 45 ? 'naPass45' : 'naPass75'] = true; }
      else if (d === 45) s.na.trial = 'fail1';
      else { s.na.trial = 'fail2'; s.duHocDay = nextWorkday(d + 1); }
    }
    else if (d === s.duHocDay) { play(s, byId.NA_DU_HOC, w); s.flags.add('na_di_du_hoc'); s.log.duHoc = true; }
    else if (d === 15) { play(s, byId.HH_A, w); }
    else if (mgDay) {
      const g = MGAMES[Math.floor(R() * MGAMES.length)], r = R(), grade = r < MGR[0] ? 'xuat_sac' : r < MGR[0] + MGR[1] ? 'dat' : 'truot';
      addStats(s, g.cost || {}); addStats(s, g.rewards[grade] || {}); if (grade !== 'truot') s.mgOk++;
    }
    else if (newOffer) s.offered.add(newOffer.id);     // người mời đứng chờ thay lá buổi sáng
    else {
      const c = dueFollowup(s, false) || drawMorning(s);
      if (c) { play(s, c, w); if (c.hiddenKpi === 'kpi_an_day_na') s.hidden = {kpi: NC.kpi.hidden[1], day: d + 4}; }
    }
    // giữa buổi
    if (R() < NC.events.midday) { const c = weighted(pool(s, c => c.type === 'event' && c.when === 'midday')); if (c) play(s, c, w); }
    // buổi chiều
    if (s.hidden && d === s.hidden.day && !(s.week.actions[s.hidden.kpi.goal.action] >= 1)) { play(s, byId[s.hidden.kpi.onFail.card], w); s.hidden = null; }
    else {
      if (s.hidden && d === s.hidden.day) { (s.hidden.kpi.onOk?.addFlags || []).forEach(f => s.flags.add(f)); s.hidden = null; }
      const id = afternoon(s, kind), partner = TANG2.filter(n => n !== 'na' || naHere(s))[Math.floor(R() * (naHere(s) ? 6 : 5))];
      doAction(s, actionOk(s, id) ? id : 'lam_task', partner);
    }
    // tối
    const sack = sackCheck(s, w);
    if (sack === 'SA_PHONG_HOP') { play(s, byId.SA_PHONG_HOP, w); s.ending = 'fired'; s.endDay = d; break; }
    if (sack) play(s, byId[sack], w);
    else if (d === 17 && !(s.week.actions.bao_tien_do >= 1)) play(s, byId.HH_A_HOI, w);
    else { const f = dueFollowup(s, true); if (f) play(s, f, w); else if (R() < NC.events.night) { const c = weighted(pool(s, c => c.when === 'night' && c.type !== 'followup')); if (c) play(s, c, w); } }
    if (s.stats.pin <= 0) { s.ending = 'burnout'; s.endDay = d; break; }
    if (weekday(d) === 4) endWeek(s);
    checkEndings(s);
    if (d === 40) s.at40 = {...s.stats, missions: missionsDone(s), na: s.na.skill};
  }
  return s;
}

/* ---------- report ---------- */
const pct = (a, n) => (100 * a / n).toFixed(1).replace('.', ',') + '%';
const median = a => { if (!a.length) return '–'; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
if (import.meta.url === `file://${process.argv[1]}`) report();
function report() {
const BOTS = (process.env.BOTS || 'chamchi,xahoi,kemna,lo').split(',');
const SEED = +(process.env.SEED || 0);
console.log(`Tầng Junior, ${N} ván mỗi bot, chạy tới ngày ${DAYS}, SEED=${SEED}, NOISE=${NOISE}`);
for (const kind of BOTS) {
  const runs = Array.from({length: N}, (_, i) => run(kind, SEED * 100003 + i + 1));
  const alive = r => (r.endDay ?? 1e9);
  console.log(`\n== Bot ${kind} ==`);
  const at40 = runs.filter(r => r.at40);
  const avg = k => (at40.reduce((a, r) => a + r.at40[k], 0) / (at40.length || 1)).toFixed(1).replace('.', ',');
  console.log(`Ngày 40 (còn chơi ${pct(at40.length, N)}): XP ${avg('xp')} · Pin ${avg('pin')} · Uy tín ${avg('ut')} · Quan hệ ${avg('qh')} · sổ tay ${avg('missions')}/10 · tay nghề Na ${avg('na')}`);
  console.log(`Na qua thử việc ngày 45: ${pct(runs.filter(r => r.log.naPass45).length, N)} · qua ngày 75: ${pct(runs.filter(r => r.log.naPass75).length, N)} · đi du học: ${pct(runs.filter(r => r.log.duHoc).length, N)}`);
  console.log(`Burnout: ${pct(runs.filter(r => r.ending === 'burnout').length, N)} (trung vị ngày ${median(runs.filter(r => r.ending === 'burnout').map(r => r.endDay))}) · Sa thải: ${pct(runs.filter(r => r.ending === 'fired').length, N)} (trung vị ngày ${median(runs.filter(r => r.ending === 'fired').map(r => r.endDay))}) · có thẻ vàng: ${pct(runs.filter(r => r.log.yellow).length, N)}`);
  console.log('Kết cục mở (lời mời đến) | trước ngày 40 | trước ngày 60 | trước ngày ' + DAYS + ' | ngày mở trung vị');
  for (const e of RV.endings) {
    const days = runs.map(r => r.firstAvail[e.id]).filter(x => x !== undefined);
    const by = D => pct(days.filter(x => x <= D).length, N);
    console.log(`  ${e.n} ${e.title.padEnd(36)} | ${by(40).padStart(6)} | ${by(60).padStart(6)} | ${by(DAYS).padStart(6)} | ${median(days)}`);
  }
}
}
