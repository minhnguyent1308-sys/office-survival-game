// Trang trí Tiệc tất niên (rules.look "tat_nien", Lily 15/12: phương án C "Tết sớm", thêm nhiều hoa đào).
// Đèn lồng đỏ, cây và cành hoa đào hồng (nhiều), một chậu mai vàng, băng rôn "TẤT NIÊN <năm>", câu đối hai bên, dây pháo,
// bánh chưng và mâm ngũ quả trên bàn, cánh đào rơi chậm. Hai bản đồ dùng chung, mỗi bản đồ chỉ khai báo chỗ đặt (ban-do-*.js TAT_NIEN).
// Chỉ là đồ trang trí: không điểm bấm, không chặn đường đi (cây đặt sát tường, góc phòng). Dựng một lần, chỉ hiện ngày có look này.
import * as T from 'three';

const PEACH = ['#ff8fb1', '#ffa8c5', '#ff7aa2'], MAI = ['#ffd23f', '#ffc61a'];
// spots: {area: {x0, x1, z0, z1, back}, banner: [x, y, dz], scrolls: [xLeft, xRight], crackers: x (left out: right of the banner; null: none), tables: [[x, z]], tableY,
//         peach: [[x, z, scale]], mai: [[x, z, scale]], lanterns: [{x0, x1, z0, z1, rows, cols}], corridor: {z, x0, x1}}
export function look(spots){
  const petals = [], lanterns = [];
  const build = ({mat}) => {
    const g = new T.Group(), M = {}, glow = (c, i) => M[c + i] ||= new T.MeshStandardMaterial({color:c, emissive:c, emissiveIntensity:i, roughness:.6});
    const add = (geo, m, x, y, z, parent = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
    const a = spots.area, year = new Date().getFullYear();
    // a blossom tree in a pot: crooked brown branches, clusters of petals; peach (pink) or apricot (yellow)
    const tree = (x, z, s, colors) => {
      add(new T.CylinderGeometry(.26 * s, .2 * s, .42 * s, 14), mat('#7a3b22'), x, .21 * s, z);
      add(new T.CylinderGeometry(.24 * s, .24 * s, .03, 14), mat('#3b2a1f'), x, .43 * s, z);
      const tips = [];
      for (const [dx, dz, h, lean] of [[0, 0, 1.25, 0], [.32, .12, 1.0, .55], [-.3, -.06, 1.05, -.55], [.12, -.28, .85, .3], [-.16, .26, .9, -.3]]) {
        const b = add(new T.CylinderGeometry(.02 * s, .045 * s, h * s, 5), mat('#4a2a1a'), x + dx * .5 * s, (.43 + h / 2) * s, z + dz * .5 * s);
        b.rotation.z = -lean * .55; b.rotation.x = dz * .9; tips.push([x + dx * s, (.43 + h * .95) * s, z + dz * s]);
      }
      const bloom = new T.SphereGeometry(.055 * s, 6, 4);
      for (const [tx, ty, tz] of tips) for (let i = 0; i < 26; i++) {
        const p = add(bloom, glow(colors[i % colors.length], .3), tx + (Math.random() - .5) * .55 * s, ty - Math.random() * .6 * s, tz + (Math.random() - .5) * .45 * s); p.castShadow = false; }
      return tips;
    };
    for (const [x, z, s = 1] of spots.peach || []) { const tips = tree(x, z, s, PEACH); petals.push(...Array.from({length: 4}, () => ({base: tips[Math.floor(Math.random() * tips.length)], m: null}))); }
    for (const [x, z, s = 1] of spots.mai || []) tree(x, z, s, MAI);
    // falling petals: each starts under a peach tree's branch and drifts down, then starts again
    const petalGeo = new T.PlaneGeometry(.06, .05);
    for (const p of petals) { p.m = add(petalGeo, new T.MeshBasicMaterial({color:PEACH[1], side:T.DoubleSide}), ...p.base); p.m.castShadow = false; p.t0 = Math.random() * 10; }
    // red lanterns with gold caps and a tassel; they sway a little
    const lantern = (x, y, z, s = 1) => { const q = new T.Group(); q.position.set(x, y, z); g.add(q);
      add(new T.SphereGeometry(.2 * s, 14, 10).scale(1, .85, 1), glow('#e8473e', .8), 0, 0, 0, q);
      for (const dy of [-.17, .17]) add(new T.CylinderGeometry(.09 * s, .09 * s, .05, 12), mat('#f2c94c'), 0, dy * s, 0, q);
      add(new T.CylinderGeometry(.015, .03, .22 * s, 6), mat('#f2c94c'), 0, -.32 * s, 0, q);
      add(new T.CylinderGeometry(.006, .006, .4, 3), mat('#2b2f3a'), 0, .38 * s, 0, q); lanterns.push(q); };
    for (const L of spots.lanterns || []) for (let i = 0; i < L.rows; i++) for (let j = 0; j < L.cols; j++)
      lantern(L.x0 + (L.x1 - L.x0) * (j + .5) / L.cols, 2.25, L.z0 + (L.z1 - L.z0) * (i + .5) / L.rows);
    const c = spots.corridor; if (c) for (let x = c.x0; x <= c.x1; x += 3) lantern(x, 2.3, c.z, .8);
    // banner, scrolls (written top to bottom, one word a line), firecrackers
    const tex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'));
      const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({map:t, roughness:.8}); };
    const frame = (k, w, h) => { k.fillStyle = '#b3122b'; k.fillRect(0, 0, w, h); k.strokeStyle = '#ffd76a'; k.lineWidth = 10; k.strokeRect(10, 10, w - 20, h - 20); k.fillStyle = '#ffd76a'; k.textAlign = 'center'; k.textBaseline = 'middle'; };
    const [bx, by, bz = .03] = spots.banner;
    add(new T.BoxGeometry(3.2, .55, .03), tex(1024, 176, k => { frame(k, 1024, 176); k.font = '800 112px "Baloo 2", sans-serif'; k.fillText(`TẤT NIÊN ${year}`, 512, 96); }), bx, by, a.back + bz).castShadow = false;
    const scroll = (x, words) => add(new T.BoxGeometry(.3, 1.3, .02), tex(160, 700, k => { frame(k, 160, 700); k.font = '800 52px "Baloo 2", sans-serif'; words.forEach((w, i) => k.fillText(w, 80, 115 + i * 157)); }), x, 1.55, a.back + bz).castShadow = false;
    if (spots.scrolls) { scroll(spots.scrolls[0], ['Tiền', 'vào', 'như', 'nước']); scroll(spots.scrolls[1], ['KPI', 'đạt', 'trăm', 'phần']); }
    const cx = spots.crackers === undefined ? bx + 1.75 : spots.crackers;   // null: no firecrackers (tầng 2: the Advent board is right of the banner)
    if (cx != null) for (let i = 0; i < 12; i++) add(new T.CylinderGeometry(.03, .03, .1, 8), mat(i % 2 ? '#e8473e' : '#c8303b'), cx + (i % 2) * .05, by + .15 - i * .09, a.back + bz + .03).rotation.z = Math.PI / 2;
    // tables: red cloth, a square green cake with its bamboo string, a tray of five fruits, a vase with one peach branch
    const y = spots.tableY ?? .74;
    for (const [x, z] of spots.tables || []) {
      add(new T.CylinderGeometry(.74, .78, .12, 28), mat('#c8303b'), x, y, z);
      add(new T.BoxGeometry(.26, .12, .26), mat('#3f8f4f'), x - .25, y + .13, z + .05); add(new T.BoxGeometry(.27, .02, .03), mat('#e9dcb8'), x - .25, y + .19, z + .05);
      add(new T.CylinderGeometry(.2, .16, .05, 16), mat('#f2c94c', {metalness:.5, roughness:.3}), x + .25, y + .09, z + .1);
      ['#ff8a3d', '#ffd23f', '#6fbf4a', '#e8473e', '#ffffff'].forEach((col, k) => add(new T.SphereGeometry(.06, 8, 6), mat(col), x + .25 + Math.cos(k * 1.26) * .09, y + .16, z + .1 + Math.sin(k * 1.26) * .09));
      add(new T.CylinderGeometry(.05, .07, .22, 10), mat('#2f6fb3'), x + .05, y + .17, z - .3);
      add(new T.CylinderGeometry(.008, .012, .5, 4), mat('#4a2a1a'), x + .05, y + .5, z - .3);
      for (let k = 0; k < 9; k++) add(new T.SphereGeometry(.04, 6, 4), glow(PEACH[k % 3], .3), x + .05 + (Math.random() - .5) * .18, y + .45 + Math.random() * .35, z - .3 + (Math.random() - .5) * .12).castShadow = false;
    }
    const warm = new T.PointLight('#ffb070', 2.2, 9, 1.4); warm.position.set((a.x0 + a.x1) / 2, 2.2, (a.z0 + a.z1) / 2); g.add(warm);
    return g;
  };
  const animate = t => {
    lanterns.forEach((q, i) => { q.rotation.z = Math.sin(t * 1.2 + i) * .06; });
    for (const p of petals) { const k = ((t + p.t0) % 6) / 6; p.m.position.set(p.base[0] + Math.sin((t + p.t0) * 1.3) * .25, p.base[1] * (1 - k), p.base[2] + k * .3); p.m.rotation.set(t * 2 + p.t0, t + p.t0, 0); }
  };
  return {bg:'#fff1e0', sky:'#fff3dc', ground:'#c0703c', hemi:1.35, sun:'#ffd9a8', sunI:2.1, accent:'#c8303b', build, animate};
}
