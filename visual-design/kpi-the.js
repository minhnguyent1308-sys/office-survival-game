// KPI tuần đọc ở đâu (Lily 13/12): bảng KPI trong văn phòng, tab KPI trong Sổ tay, nút nhỏ "KPI 1/5". Không hiện danh sách lên HUD nữa,
// HUD chỉ còn một dòng chỉ chỗ xem. Một chỗ dựng nội dung cho mọi nơi (văn phòng hai tầng, phòng trọ): cùng dòng, cùng chữ, cùng kiểu .mission của Sổ tay.
// Luật và tiến độ ở engine.js (kpiStatus); file này chỉ viết chữ và dựng DOM.
import * as G from './engine.js';

const node = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const effects = e => G.STATS.filter(k => e?.[k]).map(k => `${G.STAT_NAME[k]} ${e[k] > 0 ? '+' : '−'}${Math.abs(e[k])}`).join(' · ');
const live = s => !!G.kpiStatus(s) && !s.week.scored;   // after Friday's scoring the week is over: nothing left to read

// the KPI button and the board's floating label: "KPI mới" until read, then "KPI 1/5", "KPI ✓"
export function kpiShort(s) {
  if (!live(s)) return '';
  const st = G.kpiStatus(s);
  return G.kpiFresh(s) ? 'KPI mới' : st.done ? 'KPI ✓' : `KPI ${st.a}/${st.b}`;
}
// the one HUD line: where to read it, never the tasks themselves. board: this map's board, e.g. "Bảng KPI ở phòng Intern" (null: no board here)
export function kpiHint(s, board) {
  if (!live(s)) return '';
  const where = ['nút KPI', board].filter(Boolean).join(' hoặc ');
  return G.kpiFresh(s) ? `Có KPI tuần mới: xem ở ${where}` : `KPI tuần: xem tiến độ ở ${where}`;
}
// the list: what is done, the deadline, one row a task (done: ticked and struck through), the reward. Reading it marks the week's KPI as read.
export function kpiNodes(s) {
  const st = G.kpiStatus(s);
  if (!live(s)) return [node('p', null, s.week?.kpiIgnored ? 'Tuần này bạn đã làm lơ KPI, nên không có việc nào để theo dõi.'
    : s.week?.scored ? 'KPI tuần này đã chấm xong. Tuần KPI mới bắt đầu từ sáng thứ Hai.' : 'Chưa có KPI. Sáng thứ Hai của tuần KPI, việc mới sẽ được ghim lên đây.')];
  G.kpiOpened(s);
  const left = 4 - G.weekday(s.day);   // days left until Friday (weekday: 0 = Monday)
  const list = node('div');
  st.tasks.forEach((t, i) => {
    const row = node('div', 'mission' + (t.done ? ' done' : ''));
    row.append(node('i', 'tick', t.done ? '✓' : String(i + 1)), node('span', null, t.task.title), node('small', null, t.done ? 'Xong' : t.line.split(' · ').pop()));
    list.appendChild(row);
  });
  return [
    node('p', 'note', `Đã xong ${st.a}/${st.b} việc · Hạn 17:55 thứ Sáu${left > 0 ? ` (còn ${left} ngày)` : ' (hôm nay)'}`),
    list,
    node('p', 'note', `Đạt${st.b > 1 ? ` cả ${st.b} việc` : ''}: ${effects(st.kpi.reward)}. Chưa đạt: không sao, tuần sau làm tiếp.`),
  ];
}
