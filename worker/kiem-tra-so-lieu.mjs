// Kiểm tra máy nhận số liệu (worker/index.js) trên SQLite trong máy, không cần Cloudflare: `node worker/kiem-tra-so-lieu.mjs` (Node 22+).
// 1. Bảng su_kien cũ (chưa có cột tang) được thêm cột mà không mất dòng nào; chạy lại không lỗi.
// 2. Sự kiện có trường f (tầng) được ghi vào cột tang; f lạ bị bỏ; ngày > 99 (tầng Junior không có ngày cuối) vẫn được giữ.
// 3. stats() chia hai tầng: dòng cũ (tang NULL) tính là tầng Intern, ván Junior không lẫn vào phễu, kết cục, KPI của tầng Intern.
import {DatabaseSync} from 'node:sqlite';

// D1 tối giản trên node:sqlite: prepare().bind().all()/first()/run() và batch(), đủ cho worker/index.js
export function fakeD1(file = ':memory:') {
  const sql = new DatabaseSync(file);
  const stmt = (q, args = []) => ({
    bind: (...a) => stmt(q, a),
    all: async () => ({results: sql.prepare(q).all(...args)}),
    first: async () => sql.prepare(q).get(...args) ?? null,
    run: async () => { sql.prepare(q).run(...args); return {success: true}; },
  });
  return {sql, prepare: q => stmt(q), batch: async list => Promise.all(list.map(s => s.run()))};
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  let bad = 0;
  const ok = (c, msg) => { console.log((c ? '  ok  ' : '  SAI ') + msg); if (!c) bad++; };
  const db = fakeD1();
  // bảng như trên Cloudflare trước bản này
  db.sql.exec(`CREATE TABLE su_kien (t INTEGER NOT NULL, ngay TEXT NOT NULL, id TEXT NOT NULL, run TEXT, e TEXT NOT NULL, day INTEGER, k TEXT, r TEXT, n INTEGER)`);
  const now = Date.parse('2026-12-11T05:00:00Z'), today = '2026-12-11', old = now - 3 * 86400e3;
  const put = (e, run, day, k = null, r = null, id = 'a1', t = old) => db.sql.prepare('INSERT INTO su_kien (t, ngay, id, run, e, day, k, r) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(t, today, id, run, e, day, k, r);
  put('run_start', 'v1', 1); put('day', 'v1', 1); put('day', 'v1', 40); put('run_end', 'v1', 40, 'junior'); put('kpi', 'v1', 3, 'kpi_pin', 'dat');
  const before = db.sql.prepare('SELECT COUNT(*) AS n FROM su_kien').get().n;

  const W = await import('./index.js'), env = {DB: db, KHOA_DASHBOARD: 'k'};
  const post = b => W.default.fetch(new Request('https://x/api/su-kien', {method: 'POST', body: JSON.stringify(b)}), env);
  ok((await post({id: 'a1', run: 'j1', e: 'run_start', day: 1, f: 'junior'})).status === 204, 'gửi sự kiện tầng Junior: 204');
  const cols = db.sql.prepare('PRAGMA table_info(su_kien)').all().map(c => c.name);
  ok(cols.includes('tang'), 'bảng cũ được thêm cột tang');
  ok(db.sql.prepare('SELECT COUNT(*) AS n FROM su_kien WHERE tang IS NULL').get().n === before, `${before} dòng cũ còn nguyên, tầng để trống`);
  // một bản Worker mới (ready = null) chạy lại ALTER: cột đã có, không được lỗi
  const W2 = await import('./index.js?lan-hai');
  ok((await W2.default.fetch(new Request('https://x/api/su-kien', {method: 'POST', body: JSON.stringify({id: 'a1', run: 'j1', e: 'day', day: 1, f: 'junior'})}), env)).status === 204, 'chạy lại khi cột đã có: không lỗi');
  await post({id: 'a1', run: 'j1', e: 'day', day: 120, f: 'junior'});
  await post({id: 'a1', run: 'j1', e: 'kpi', day: 8, k: 'kpi_pin', r: 'truot', f: 'junior'});
  await post({id: 'a1', run: 'j1', e: 'run_end', day: 120, k: 'burnout', f: 'junior'});
  await post({id: 'a2', run: 'x1', e: 'run_start', day: 1, f: 'tang-99'}); await post({id: 'a2', run: 'x1', e: 'day', day: 1, f: 'tang-99'});
  ok(db.sql.prepare(`SELECT day FROM su_kien WHERE run = 'j1' AND e = 'run_end'`).get().day === 120, 'ngày 120 của tầng Junior được giữ (trước đây quá 99 thành trống)');
  ok(db.sql.prepare(`SELECT COUNT(*) AS n FROM su_kien WHERE run = 'x1' AND tang IS NULL`).get().n === 2, 'tầng lạ bị bỏ');
  ok(db.sql.prepare(`SELECT COUNT(*) AS n FROM su_kien WHERE tang = 'junior'`).get().n === 5, '5 sự kiện ghi tầng junior');

  const s = await W.stats(db, 7, Date.now());
  const rd = fl => s.runDays.filter(r => r.tang === fl);
  ok(rd('intern').reduce((a, r) => a + r.n, 0) === 2 && rd('junior').reduce((a, r) => a + r.n, 0) === 1, 'phễu: 2 ván Intern (gồm 1 ván cũ và 1 ván tầng lạ), 1 ván Junior');
  ok(rd('junior')[0].day === 120 && rd('junior')[0].xong === 1, 'ván Junior tới ngày 120 và có kết cục');
  ok(s.endings.some(e => e.tang === 'intern' && e.k === 'junior') && s.endings.some(e => e.tang === 'junior' && e.k === 'burnout'), 'kết cục chia theo tầng');
  ok(s.kpi.find(k => k.tang === 'intern' && k.k === 'kpi_pin').r === 'dat' && s.kpi.find(k => k.tang === 'junior' && k.k === 'kpi_pin').r === 'truot', 'KPI cùng mã (kpi_pin) không lẫn giữa hai tầng');
  ok(s.up.dat === 1 && s.up.vao === 1 && s.up.nguoi_junior === 1, 'lên tầng 2: 1 người đạt Junior, 1 người đã vào tầng 2');
  const res = await W.default.fetch(new Request('https://x/api/so-lieu?days=7', {headers: {'x-khoa': 'k'}}), env);
  ok(res.status === 200, 'dashboard /api/so-lieu: 200');
  console.log(bad ? `\n${bad} mục SAI` : '\nTất cả đều đúng'); process.exit(bad ? 1 : 0);
}
