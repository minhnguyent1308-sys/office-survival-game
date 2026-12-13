// How the balance bots play the weekly KPI's tasks (Lily 13/12: 2-5 tasks a week). Shared by mo-phong.mjs (tầng Intern) and
// choi-thu-junior.mjs (tầng Junior), so both floors follow the same habits.
// A real player sees the task list on the HUD but does not always follow it: each day, each free task still open (talk, tea, Chợ Trọ)
// is done with probability KPIFREE (default 0.7). Afternoon tasks are chased by the bots' own afternoon() through kpiAction.
import * as G from '../../visual-design/engine.js';
export const KPIFREE = +(process.env.KPIFREE ?? 0.7), KPIFIRST = process.env.KPIFIRST === '1';
const open = s => G.kpiStatus(s)?.tasks.filter(t => !t.done).map(t => t.task) || [];
// an afternoon action an open task asks for, that the bot can do now (ok(id) = the bot's own check)
export function kpiAction(s, ok) {
  const t = open(s).find(t => ['action_count', 'action_ok_count'].includes(t.goal.type) && ok(t.goal.action));
  return t?.goal.action || null;
}
// morning in the office: talk tasks. here = the people the bot can reach today (on any floor it can ride to)
export function kpiTalks(s, here, R) {
  for (const t of open(s)) {
    if (R() >= KPIFREE) continue;
    if (t.goal.type === 'talk_npc' && here.includes(t.goal.npc)) G.recordTalk(s, t.goal.npc);
    if (t.goal.type === 'talk_count') for (const n of [...here].sort(() => R() - .5).slice(0, t.goal.count)) G.recordTalk(s, n);
  }
}
// the tea kind an open tea task asks for (null = no tea task, or the bot skips it today)
export function kpiTea(s, R) {
  const t = open(s).find(t => t.goal.type === 'tea_count'); if (!t || R() >= KPIFREE) return null;
  return t.goal.kind || 'self';
}
// evening at the rented room: Chợ Trọ (opens with chị Mai's message on floor 1) and a buy task: the cheapest thing on sale
export function kpiShop(s, R) {
  if (G.shopInvite(s)) G.answerShopInvite(s, 0);
  const t = open(s).find(t => t.goal.type === 'buy_count'); if (!t || R() >= KPIFREE) return;
  const it = G.furnitureData().items.filter(i => G.canBuy(s, i.id).ok).sort((a, b) => a.price - b.price)[0];
  if (it) G.buyItem(s, it.id);
}
