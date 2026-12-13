// Furniture for the rented room (phòng trọ), Lily 17/11. Data (names, prices, sizes, perks) lives in kich-ban/noi-that.json;
// this file only draws. One model = one function that returns a THREE.Group whose origin is the item's back-left floor corner,
// front facing +z (toward the camera), same box conventions as world.js. Adding a shop item = a json entry + one function here.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {P} from './world.js';

// local builders: like world.js box(), but into a group, so an item can be moved, rotated, hidden or removed as one piece
export function kitFor(g, mat){
  const box = (x, z, y, w, d, h, color, o = {}) => {
    const r = o.round ?? Math.min(.06, Math.min(w, d, h) * .25);
    const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d);
    const m = new T.Mesh(geo, o.material || mat(color)); m.position.set(x + w/2, y + h/2, z + d/2);
    m.castShadow = o.cast ?? true; m.receiveShadow = true; g.add(m); return m;
  };
  const cyl = (x, y, z, rt, rb, h, color, o = {}) => {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, o.seg || 18), o.material || mat(color)); m.position.set(x, y, z);
    m.castShadow = o.cast ?? true; m.receiveShadow = true; g.add(m); return m;
  };
  const ball = (x, y, z, r, color, s = [1, 1, 1], o = {}) => {
    const m = new T.Mesh(o.ico ? new T.IcosahedronGeometry(r, o.ico === true ? 0 : o.ico) : new T.SphereGeometry(r, 20, 14), o.material || mat(color));
    m.position.set(x, y, z); m.scale.set(...s); m.castShadow = o.cast ?? true; m.receiveShadow = true; g.add(m); return m;
  };
  return {box, cyl, ball};
}
const glow = (mat, c, k = .7) => mat(c, {emissive: c, emissiveIntensity: k});

export const MODELS = {
  // folding desk under the window (fixed slot): the laptop moves onto it
  banHoc(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, .72, 1.6, .75, .05, P.wood);
    box(0, 0, 0, .06, .75, .72, P.woodDark, {round: 0}); box(1.54, 0, 0, .06, .75, .72, P.woodDark, {round: 0});
    box(.06, .05, .4, 1.48, .04, .04, P.woodDark, {round: 0});                       // back brace
  },
  // plain wooden chair, back toward the camera (you sit facing the desk)
  gheGo(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, .45, .6, .56, .06, P.wood); box(0, .5, .5, .6, .06, .55, P.wood);
    [[.02, .02], [.54, .02], [.02, .48], [.54, .48]].forEach(([x, z]) => box(x, z, 0, .05, .05, .45, P.woodDark, {round: 0}));
  },
  // fabric wardrobe on a metal frame: sky-blue cover, zip down the middle, the right flap rolled up showing two shirts
  tuQuanAo(g, mat){ const {box, cyl} = kitFor(g, mat);
    box(0, 0, 1.5, 1.2, .55, .06, P.trim, {round: .02});                              // top
    [[0, 0], [1.16, 0], [0, .51], [1.16, .51]].forEach(([x, z]) => box(x, z, 0, .04, .04, 1.52, P.metalDark, {round: 0}));
    box(.02, .02, .12, 1.16, .51, 1.38, P.sky, {round: .04});                         // cover
    box(.59, .53, .14, .02, .015, 1.32, P.metalDark, {round: 0, cast: false});        // zip
    box(.64, .53, .5, .5, .02, .96, '#7fcbe9', {round: .02, cast: false});            // open panel
    box(.7, .55, .78, .16, .02, .62, P.shirt, {round: .02, cast: false}); box(.9, .55, .8, .16, .02, .6, P.pajama, {round: .02, cast: false});
    cyl(.89, 1.47, .555, .05, .05, .52, P.blue).rotation.z = Math.PI/2;               // rolled-up flap
  },
  // bean bag: a squashed blob with a raised back
  gheLuoi(g, mat){ const {ball} = kitFor(g, mat);
    ball(.45, .2, .5, .44, P.partition, [1, .52, 1]);
    ball(.45, .42, .22, .34, P.partition, [1.15, .9, .6]);
    ball(.45, .3, .62, .2, '#8fd0a8', [1.4, .35, .9]);                                // seat dent highlight
  },
  // bookshelf: 3 boards, books on the lower two, the badges you own on the top one (opts.badges = how many)
  keSach(g, mat, opts = {}){ const {box, cyl} = kitFor(g, mat);
    box(0, 0, 0, 1.0, .05, 1.4, P.woodDark, {round: 0});                              // back panel
    box(0, 0, 0, .05, .35, 1.4, P.wood, {round: 0}); box(.95, 0, 0, .05, .35, 1.4, P.wood, {round: 0});
    [0, .45, .9, 1.35].forEach(y => box(0, 0, y, 1.0, .35, .05, P.wood, {round: 0}));
    const books = [[P.red, .3], [P.blue, .34], [P.yellow, .28], [P.green, .32], [P.paper, .3], [P.red, .26], [P.blue, .33]];
    let x = .08; for (const [c, h] of books) { box(x, .07, .05, .1, .24, h, c, {round: .01}); x += .12; }
    x = .1; for (const [c, h] of books.slice(2, 6)) { box(x, .07, .5, .12, .24, h + .02, c, {round: .01}); x += .14; }
    box(.72, .1, .5, .18, .2, .06, P.paper, {round: .01}); box(.73, .1, .56, .16, .2, .05, P.yellow, {round: .01}); // lying stack
    const n = opts.badges ?? 3;
    for (let i = 0; i < Math.min(n, 4); i++) { cyl(.18 + i*.21, .99, .2, .07, .07, .02, P.gold).rotation.x = Math.PI/2; box(.16 + i*.21, .12, .95, .04, .04, .03, P.woodDark, {round: 0}); }
  },
  // big fiddle-leaf plant: tall pot, thin trunk, big leaves going up
  cayLon(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.3, .22, .3, .26, .2, .44, P.pot); cyl(.3, .45, .3, .23, .23, .03, '#7a4a2a');
    cyl(.3, 1.0, .3, .03, .04, 1.1, P.woodDark, {seg: 8});
    const leaves = [[.12, .75, .05, .6], [-.14, .9, .1, -.5], [.1, 1.08, -.12, .9], [-.1, 1.22, -.05, -.9], [.13, 1.36, .1, .3], [-.12, 1.5, .05, -.3], [0, 1.65, -.04, 0]];
    for (const [dx, y, dz, a] of leaves) { const m = ball(.3 + dx, y, .3 + dz, .17, P.green, [1, .35, 1.25], {ico: 1}); m.rotation.set(.4, a, dx > 0 ? -.5 : .5); }
  },
  // low table with a notebook and a cup
  banTra(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, .26, 1.3, .9, .06, P.wood);
    [[.06, .06], [1.14, .06], [.06, .74], [1.14, .74]].forEach(([x, z]) => box(x, z, 0, .1, .1, .27, P.woodDark, {round: .02}));
    box(.3, .25, .32, .3, .3, .02, P.paper, {round: .01}); box(.8, .3, .32, .16, .16, .14, P.sky, {round: .04});
  },
  // nightstand: drawer, alarm clock, small lamp
  tuDauGiuong(g, mat){ const {box, cyl} = kitFor(g, mat);
    box(0, 0, 0, .55, .5, .5, P.wood); box(.05, .49, .28, .45, .02, .16, P.woodDark, {round: .01}); box(.24, .5, .34, .08, .02, .03, P.gold, {round: .01});
    box(.33, .12, .5, .14, .12, .1, P.red, {round: .03}); box(.36, .24, .53, .08, .01, .05, P.paper, {round: 0, cast: false});  // alarm clock + face
    cyl(.15, .56, .2, .05, .07, .12, P.dark); cyl(.15, .76, .2, .1, .16, .2, P.yellow, {material: glow(mat, P.yellow, .6)});
    const l = new T.PointLight('#ffd27a', 6, 5, 1.6); l.position.set(.3, 1.1, .3); g.add(l);   // the bedside glow comes with the nightstand
  },
  // floor lamp: round base, thin pole, warm shade (the page adds a small light at `light`)
  denCay(g, mat){ const {cyl} = kitFor(g, mat);
    cyl(.2, .02, .2, .17, .19, .04, P.dark); cyl(.2, .75, .2, .025, .025, 1.42, P.metalDark, {seg: 8});
    cyl(.2, 1.5, .2, .13, .2, .26, '#ffe2a0', {material: glow(mat, '#ffe2a0', .8)});
    const l = new T.PointLight('#ffd27a', 3, 3.2, 1.6); l.position.set(.2, 1.3, .2); g.add(l);
  },
  // rug: mint with a cream border and three stripes
  tham(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, 0, 2.6, 2.0, .02, P.trim, {round: 0, cast: false});
    box(.1, .1, .005, 2.4, 1.8, .02, P.rug, {round: 0, cast: false});
    [.55, .95, 1.35].forEach(z => box(.25, z, .01, 2.1, .08, .02, '#c6e8df', {round: 0, cast: false}));
  },
  // red floor cushion (the cat's favourite spot)
  demNgoi(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, 0, .5, .5, .1, P.red, {round: .05, cast: false}); box(.22, .22, .09, .06, .06, .02, '#c93c48', {round: .01, cast: false});
  },
  // fairy lights coiled in a glass jar: a dozen little glowing dots
  denDomDom(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.15, .17, .15, .12, .12, .32, P.glass, {material: new T.MeshStandardMaterial({color: P.glass, transparent: true, opacity: .35, roughness: .1, depthWrite: false}), cast: false});
    cyl(.15, .35, .15, .1, .1, .05, P.woodDark);
    const dot = glow(mat, '#ffe27a', 1.4);
    g.userData.twinkle = dot;                                                          // the page makes it blink in the evening
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = .06 + (i % 3) * .015; ball(.15 + Math.cos(a)*r, .05 + i*.022, .15 + Math.sin(a)*r, .018, null, [1, 1, 1], {material: dot, cast: false}); }
  },
  // storage box (thùng đồ, Lily 17/11): sold first in Chợ Trọ (40 nghìn); bought items that are not placed live in it
  thungDo(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, 0, .62, .46, .4, '#c8925a', {round: .02});
    box(-.02, -.02, .4, .66, .5, .05, '#b37d47', {round: .02});                         // lid
    box(.04, .2, .44, .54, .06, .02, '#e8d3a8', {round: 0, cast: false});                // tape
    box(.16, .465, .12, .3, .01, .14, P.paper, {round: 0, cast: false});                 // label
  },
  // small pothos: little pot, a few leaves, one trailing over the edge
  chauCayNho(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.15, .1, .15, .13, .1, .2, P.pot);
    [[0, .3, 0, .1], [.07, .36, -.04, .08], [-.07, .34, .03, .085], [.02, .42, .02, .07]].forEach(([dx, y, dz, r]) => ball(.15 + dx, y, .15 + dz, r, P.green, [1, .8, 1], {ico: 0}));
    [[.12, .16, .22], [.16, .09, .26]].forEach(([dx, y, dz]) => ball(.15 + dx, y, dz, .05, P.green, [1, .6, 1], {ico: 0})); // trailing vine
  },
  // flowering plant (tầng Junior, Lily 13/12): a round pot, a leafy mound, flowers on top (opts.flower, opts.pot: colours)
  chauHoa(g, mat, {flower = '#ff7a9a', pot = '#f4efe6'} = {}){ const {cyl, ball} = kitFor(g, mat);
    cyl(.2, .14, .2, .17, .13, .28, pot); cyl(.2, .29, .2, .15, .15, .02, '#6b4a2f');
    [[0, .42, 0, .15], [.08, .5, -.06, .11], [-.08, .48, .05, .12], [.05, .4, .09, .1]].forEach(([dx, y, dz, r]) => ball(.2 + dx, y, .2 + dz, r, P.green, [1, .85, 1], {ico: 0}));
    [[0, .62, 0], [.1, .57, -.05], [-.1, .56, .06], [.06, .55, .1], [-.05, .6, -.09]].forEach(([dx, y, dz]) => ball(.2 + dx, y, .2 + dz, .055, flower, [1, 1, 1], {ico: 0}));
  },
  // armchair for a waiting corner: dark frame, a cushion in opts.color, back on -z
  gheBanh(g, mat, {color = P.yellow, frame = P.dark} = {}){ const {box} = kitFor(g, mat);
    box(0, 0, .08, .75, .7, .3, frame, {round: .05}); box(0, 0, .38, .75, .18, .45, frame, {round: .05});
    box(0, 0, .38, .1, .7, .2, frame, {round: .04}); box(.65, 0, .38, .1, .7, .2, frame, {round: .04});
    box(.1, .15, .38, .55, .52, .12, color, {round: .05}); box(.1, .17, .5, .55, .1, .32, color, {round: .04});
    [[.03, .03], [.66, .03], [.03, .61], [.66, .61]].forEach(([x, z]) => box(x, z, 0, .06, .06, .1, frame, {round: .01}));
  },
  /* ---------- Room styles (Lily 18/11, concepts in visual-design/phong-cach/). Wall items (`wall` in the json): back against z = 0, hung above the floor ---------- */
  // Ấm cúng: a string of warm bulbs, sagging in two loops across the wall
  dayDenTuong(g, mat){ const {ball} = kitFor(g, mat), bulb = glow(mat, '#ffd98a', 1.6);
    for (let i = 0; i <= 16; i++) { const t = i/16; ball(.05 + t*1.9, 2.45 - Math.sin(t*Math.PI*2) ** 2 * .3, .06, .04, null, [1, 1, 1], {material: bulb, cast: false}); }
    const l = new T.PointLight('#ffcf7a', 1.6, 2.6, 1.6); l.position.set(1, 2.1, .4); g.add(l);
  },
  // Ấm cúng: round wool rug, three rings of terracotta and cream
  thamTronLen(g, mat){ const {cyl} = kitFor(g, mat);
    cyl(.8, .01, .8, .8, .8, .02, '#f2dcc0', {seg: 40, cast: false}); cyl(.8, .02, .8, .62, .62, .02, '#c8663f', {seg: 40, cast: false}); cyl(.8, .03, .8, .4, .4, .02, '#f2dcc0', {seg: 40, cast: false});
  },
  // Ấm cúng: rattan basket with a folded wool blanket
  gioMay(g, mat){ const {cyl, box} = kitFor(g, mat);
    cyl(.25, .2, .25, .25, .2, .4, '#c99a5b'); cyl(.25, .4, .25, .26, .26, .03, '#a87a40');
    box(.03, .09, .32, .44, .3, .16, '#c8553d', {round: .07}); box(.1, .17, .4, .3, .2, .16, '#f6e3c8', {round: .07});
  },
  // Ấm cúng: wall shelf with three pots of trailing pothos
  keCayRu(g, mat){ const {box, cyl, ball} = kitFor(g, mat);
    box(0, 0, 1.9, 1.2, .3, .05, P.wood, {round: .01}); [.08, 1.08].forEach(x => box(x, 0, 1.75, .04, .25, .15, P.woodDark, {round: 0}));
    [[.2, .45], [.6, .65], [1.0, .35]].forEach(([x, len]) => { cyl(x, 2.05, .15, .1, .08, .2, P.pot);
      for (let k = 0; k < 6; k++) ball(x + (k % 2 ? .05 : -.05), 2.1 - k*len/5, .2, .06, P.green, [1, .7, 1], {ico: 0}); });
  },
  // Ấm cúng: three vanilla candles on a wooden tray, flames glowing
  nenThom(g, mat){ const {box, cyl, ball} = kitFor(g, mat), flame = glow(mat, '#ffb347', 2);
    box(.02, .02, 0, .31, .31, .03, P.wood, {round: .01});
    [[.1, .12, .12], [.22, .14, .09], [.14, .24, .07]].forEach(([x, z, h]) => { cyl(x, .03 + h/2, z, .045, .045, h, '#fff1dc'); ball(x, .03 + h + .03, z, .02, null, [1, 1.6, 1], {material: flame, cast: false}); });
    const l = new T.PointLight('#ffb35a', 1.2, 1.8, 1.6); l.position.set(.17, .45, .17); g.add(l);
  },
  // Dễ thương: big teddy bear with a pink bow, sitting
  gauBong(g, mat){ const {ball, box} = kitFor(g, mat), c = '#d9a074', l = '#f6d7b8';
    ball(.35, .3, .33, .32, c, [1, .95, .9]); ball(.35, .78, .38, .24, c); [-.17, .17].forEach(a => ball(.35 + a, .98, .36, .08, c));
    ball(.35, .74, .6, .09, l, [1, .8, .7]); ball(.35, .3, .62, .16, l, [1, 1, .4]); [-.08, .08].forEach(a => ball(.35 + a, .82, .58, .025, P.ink));
    [-.3, .3].forEach(a => ball(.35 + a, .38, .43, .1, c, [1, 1.4, 1])); [-.15, .15].forEach(a => ball(.35 + a, .08, .6, .11, c, [1, .8, 1.3]));
    box(.27, .48, .58, .16, .06, .07, '#ff8fab', {round: .03});
  },
  // Dễ thương: cloud-shaped wall lamp, soft white
  denMay(g, mat){ const {ball} = kitFor(g, mat), m = mat('#ffffff', {emissive: '#fff4f8', emissiveIntensity: .45});
    [[.3, 2.05, .22], [.58, 2.15, .3], [.86, 2.07, .24], [.58, 1.95, .24]].forEach(([x, y, r]) => ball(x, y, .08, r, null, [1, .8, .3], {material: m, cast: false}));
    const l = new T.PointLight('#fff1e0', 1.6, 2.6, 1.6); l.position.set(.55, 2, .5); g.add(l);
  },
  // Dễ thương: bunting, ten pastel triangles on a sagging string
  coPastel(g, mat){ const cols = ['#ffc4d6', '#cdeee0', '#ffe08a', '#d6c8ff'];
    for (let k = 0; k < 10; k++) { const t = (k + .5)/10, m = new T.Mesh(new T.ConeGeometry(.1, .22, 3), mat(cols[k % 4])); m.rotation.x = Math.PI;
      m.position.set(.1 + k*.24, 2.63 - Math.sin(t*Math.PI) * .2, .06); m.castShadow = true; g.add(m); }
  },
  // Dễ thương: round pink rug with two cat ears
  thamTaiMeo(g, mat){ const {cyl} = kitFor(g, mat);
    cyl(.85, .01, .9, .8, .8, .02, '#ffffff', {seg: 40, cast: false}); cyl(.85, .02, .9, .73, .73, .02, '#ffd6e2', {seg: 40, cast: false});
    [-.42, .42].forEach(a => { const e = cyl(.85 + a, .015, .24, .26, .26, .02, '#ffd6e2', {seg: 3, cast: false}); e.rotation.y = Math.PI/2; });
  },
  // Dễ thương: big glass jar of five-colour sweets
  huKeo(g, mat){ const {cyl, ball} = kitFor(g, mat);
    ['#ff8fab', '#8fd6a3', '#ffe08a', '#b9a7ff', '#7ad7ff', '#ff8fab', '#ffe08a'].forEach((c, k) => ball(.15 + Math.cos(k*1.7)*.06, .06 + k*.045, .15 + Math.sin(k*1.7)*.06, .05, c));
    cyl(.15, .2, .15, .12, .12, .4, P.glass, {material: new T.MeshStandardMaterial({color: P.glass, transparent: true, opacity: .35, roughness: .1, depthWrite: false}), cast: false});
    cyl(.15, .42, .15, .125, .125, .05, '#ff8fab');
  },
  // Wibu: two posters of original chibi girls (no real anime character), "がんばって" / "おつかれ"
  posterAnime(g, mat){ const {box} = kitFor(g, mat);
    const chibi = (hair, eye, bg, word) => { const c = document.createElement('canvas'); c.width = 220; c.height = 300; const x = c.getContext('2d');
      x.fillStyle = bg; x.fillRect(0, 0, 220, 300); x.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 14; k++) { x.beginPath(); x.arc((k*53) % 220, (k*97) % 300, 3 + k % 4, 0, 7); x.fill(); }
      x.fillStyle = hair; x.beginPath(); x.arc(110, 130, 78, Math.PI, 0); x.lineTo(188, 250); x.lineTo(32, 250); x.closePath(); x.fill();
      x.fillStyle = '#ffe3d1'; x.beginPath(); x.ellipse(110, 150, 60, 64, 0, 0, 7); x.fill();
      x.fillStyle = hair; x.beginPath(); x.moveTo(48, 130); x.quadraticCurveTo(110, 60, 172, 130); x.lineTo(150, 112); x.lineTo(128, 135); x.lineTo(108, 108); x.lineTo(86, 135); x.lineTo(66, 112); x.closePath(); x.fill();
      [86, 134].forEach(a => { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(a, 160, 13, 18, 0, 0, 7); x.fill(); x.fillStyle = eye; x.beginPath(); x.ellipse(a, 163, 10, 14, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a - 4, 156, 4, 0, 7); x.fill(); });
      x.fillStyle = '#ff9fb5'; [70, 150].forEach(a => { x.beginPath(); x.ellipse(a, 185, 10, 5, 0, 0, 7); x.fill(); });
      x.strokeStyle = '#7a3a4a'; x.lineWidth = 3; x.beginPath(); x.arc(110, 186, 8, .2, Math.PI - .2); x.stroke();
      x.fillStyle = '#fff'; x.font = '700 30px sans-serif'; x.textAlign = 'center'; x.fillText(word, 110, 285);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({map: t, roughness: .8}); };
    [[0, chibi('#ff8fc8', '#5b4bd6', '#7ad7ff', 'がんばって')], [.85, chibi('#ffd166', '#2f9e6e', '#ff8fc8', 'おつかれ')]].forEach(([x, face]) => {
      box(x + .02, 0, 1.38, .74, .03, .99, '#f4f4fa', {round: .01, cast: false});
      const faces = Array(6).fill(mat('#f4f4fa')); faces[4] = face;
      box(x + .04, .02, 1.4, .7, .03, .95, null, {round: 0, cast: false, material: faces}); });
  },
  // Wibu: lit glass cabinet, three shelves of little figures
  tuFigure(g, mat){ const {box, cyl, ball} = kitFor(g, mat), w = '#eeeef4';
    box(0, 0, 0, .6, .04, 1.5, w, {round: 0}); box(0, 0, 0, .03, .4, 1.5, w, {round: 0}); box(.57, 0, 0, .03, .4, 1.5, w, {round: 0});
    box(0, 0, 0, .6, .4, .38, w, {round: .02}); box(0, 0, 1.48, .6, .4, .04, w, {round: 0});
    box(.03, .37, .4, .54, .02, 1.08, '#cfefff', {round: 0, cast: false, material: new T.MeshStandardMaterial({color: '#cfefff', transparent: true, opacity: .22, roughness: .05, depthWrite: false})});
    [.4, .76, 1.12].forEach((y, r) => { box(.03, .03, y, .54, .34, .03, '#ffffff', {round: 0});
      ['#ff8fc8', '#7ad7ff', '#ffd166'].forEach((c, k) => { const fx = .12 + k*.18, fz = .2;
        cyl(fx, y + .06, fz, .035, .045, .06, '#2c3152'); cyl(fx, y + .15, fz, .03, .045, .12, ['#ffffff', '#2c3152', '#ff5d8f'][(k + r) % 3]);
        ball(fx, y + .27, fz, .055, '#ffe3d1'); ball(fx, y + .3, fz - .01, .06, c, [1, .8, 1]); }); });
    const l = new T.PointLight('#ffffff', .8, 1.4, 1.6); l.position.set(.3, 1.3, .5); g.add(l);
  },
  // Wibu: long body pillow lying on the bed (fixed spot tren_giuong)
  goiOm(g, mat){ const {box} = kitFor(g, mat);
    box(0, 0, .48, .28, 1.2, .16, '#ffffff', {round: .08});
    box(.02, .08, .63, .24, .36, .02, '#ffd166', {round: .01, cast: false}); box(.04, .5, .63, .2, .55, .02, '#ff8fc8', {round: .01, cast: false});
  },
  // Wibu: LED strip high on the wall, five colours
  ledRgb(g, mat){ const {box} = kitFor(g, mat), cols = ['#ff5d8f', '#ff8fc8', '#b18cff', '#7ad7ff', '#7dffc8'];
    for (let k = 0; k < 10; k++) box(k*.3, .01, 2.82, .3, .04, .05, null, {round: 0, cast: false, material: glow(mat, cols[k % 5], 1.6)});
    const l = new T.PointLight('#ff8fc8', 1.6, 3.5, 1.6); l.position.set(1.5, 2.5, .6); g.add(l);
  },
  // Wibu: beckoning lucky cat on a small wooden stand
  meoVayTay(g, mat){ const {box, ball} = kitFor(g, mat), w = '#ffffff';
    box(.02, .02, 0, .31, .31, .5, P.wood, {round: .02});
    ball(.17, .62, .17, .1, w, [1, 1.1, .9]); ball(.17, .78, .17, .085, w); ball(.26, .82, .2, .03, w, [1, 1.6, 1]);
    [-.05, .05].forEach(a => { const e = new T.Mesh(new T.ConeGeometry(.03, .06, 4), mat(w)); e.position.set(.17 + a, .87, .17); g.add(e); });
    ball(.17, .69, .25, .03, '#ffd166'); box(.13, .23, .66, .08, .02, .015, '#ff5d8f', {round: 0, cast: false});
    [-.03, .03].forEach(a => ball(.17 + a, .79, .245, .012, P.ink));
  },
  // Tầng Junior gifts (Lily 10/12, never sold): the company's steel bottle from EO_GIAI, a little blue logo band round it
  binhGiuNhiet(g, mat){ const {cyl} = kitFor(g, mat);
    cyl(.15, .2, .15, .08, .08, .4, P.metal); cyl(.15, .24, .15, .083, .083, .07, P.blue);   // body, logo band
    cyl(.15, .43, .15, .07, .075, .06, P.metalDark); cyl(.15, .47, .15, .03, .03, .03, P.dark);   // lid, button
  },
  // Na's mug "Fresher nhưng không fresh" (NA_DU_HOC): white mug, red band, handle on the right
  cocNa(g, mat){ const {box, cyl} = kitFor(g, mat);
    cyl(.12, .08, .12, .07, .065, .16, P.paper); cyl(.12, .1, .12, .072, .072, .04, P.red);
    cyl(.12, .155, .12, .055, .055, .012, '#7a4a2a', {cast: false});   // tea inside
    box(.19, .1, .03, .03, .04, .1, P.paper, {round: .015});
  },
  // Tầng Junior (Lily 22/11): the bigger room is sold as its key, on a tag with the room number
  chiaKhoa(g, mat){ const {box, cyl} = kitFor(g, mat);
    box(.04, .04, 0, .32, .32, .04, P.trim, {round: .02});                           // little dish it lies in
    cyl(.14, .08, .16, .07, .07, .02, P.gold); cyl(.14, .08, .16, .035, .035, .03, P.trim);  // key ring end
    box(.13, .2, .06, .04, .14, .02, P.gold, {round: .005}); box(.17, .3, .06, .04, .03, .02, P.gold, {round: .005}); // blade + tooth
    box(.2, .06, .06, .12, .1, .015, P.red, {round: .01});                             // tag
  },
  /* ---------- Room styles, đợt 2 (Lily 13/12, nháp đề xuất): Hoài cổ, Rừng nhiệt đới, Giáng sinh ---------- */
  // Hoài cổ: record player with a brass horn on a walnut cabinet
  mayHatDiaThan(g, mat){ const {box, cyl} = kitFor(g, mat), wal = '#6b4226';
    [[.04, .04], [.7, .04], [.04, .35], [.7, .35]].forEach(([x, z]) => box(x, z, 0, .06, .06, .3, wal, {round: 0}));
    box(0, 0, .3, .8, .45, .4, wal, {round: .03}); box(.06, .44, .36, .32, .02, .28, '#8a5a36', {round: .01, cast: false}); box(.42, .44, .36, .32, .02, .28, '#8a5a36', {round: .01, cast: false});
    box(.08, .05, .7, .64, .36, .1, '#3b2416', {round: .02});
    cyl(.32, .81, .23, .15, .15, .015, P.ink, {seg: 28}); cyl(.32, .82, .23, .05, .05, .01, '#8e2f3c', {seg: 20});
    box(.52, .08, .81, .03, .2, .03, '#d9b25a', {round: .01});
    const h = cyl(.6, 1.08, .2, .03, .05, .4, '#d9b25a', {seg: 12}); h.rotation.z = .5;
    const horn = cyl(.72, 1.38, .2, .26, .02, .38, '#e0b84f', {seg: 22}); horn.rotation.z = 1.1;
  },
  // Hoài cổ: teal velvet armchair on a walnut frame (the armchair model with other colours, buttons on the back)
  gheNhung(g, mat){ MODELS.gheBanh(g, mat, {color: '#2f7f7a', frame: '#6b4226'}); const {ball} = kitFor(g, mat);
    [[.25, .7], [.5, .7], [.375, .6]].forEach(([x, y]) => ball(x, y, .28, .018, '#d9a441'));
  },
  // Hoài cổ: Persian-style rug: burgundy field, mustard border, navy medallion, cream fringe
  thamBaTu(g, mat){ const {box} = kitFor(g, mat), f = {round: 0, cast: false};
    box(0, .08, 0, 2.4, 1.44, .02, '#d9a441', f); box(.12, .2, .005, 2.16, 1.2, .02, '#8e2f3c', f);
    const m = box(.85, .45, .01, .7, .7, .02, '#2a3a66', f); m.rotation.y = Math.PI/4; m.scale.set(1.2, 1, .8);
    const c = box(1.05, .65, .015, .3, .3, .02, '#f3e3c3', f); c.rotation.y = Math.PI/4;
    [[.25, .3], [1.95, .3], [.25, 1.3], [1.95, 1.3]].forEach(([x, z]) => box(x, z, .012, .2, .2, .02, '#2a3a66', f));
    for (let k = 0; k < 24; k++) { box(.05 + k*.1, 0, 0, .04, .08, .01, '#f3e3c3', f); box(.05 + k*.1, 1.52, 0, .04, .08, .01, '#f3e3c3', f); }
  },
  // Hoài cổ: floor lamp, brass pole, mustard shade with a fringe
  denTuaRua(g, mat){ const {cyl, box} = kitFor(g, mat), shade = glow(mat, '#e6b04a', .7);
    cyl(.22, .02, .22, .18, .2, .04, '#6b4226'); cyl(.22, .78, .22, .02, .02, 1.5, '#c9a24a', {seg: 8});
    cyl(.22, 1.55, .22, .12, .21, .28, null, {material: shade});
    for (let k = 0; k < 16; k++) { const a = k/16*Math.PI*2; box(.22 + Math.cos(a)*.2 - .01, .22 + Math.sin(a)*.2 - .01, 1.33, .02, .02, .08, '#8e2f3c', {round: 0, cast: false}); }
    const l = new T.PointLight('#ffcf80', 3, 3.2, 1.6); l.position.set(.22, 1.4, .22); g.add(l);
  },
  // Hoài cổ: gallery wall, three gold frames and a round mirror
  tuongTranh(g, mat){ const {box, cyl} = kitFor(g, mat), gold = '#c9a24a', f = {round: .005, cast: false};
    [[0, 1.55, .5, .62, '#2f7f7a', '#e6b04a'], [.6, 1.75, .42, .5, '#8e2f3c', '#f3e3c3'], [.6, 1.3, .42, .36, '#d9a441', '#2a3a66']].forEach(([x, y, w, h, a, b]) => {
      box(x, 0, y, w, .04, h, gold, f); box(x + .05, .02, y + .05, w - .1, .03, h - .1, a, f); box(x + .1, .03, y + .1, (w - .2)*.6, .02, (h - .2)*.5, b, f); });
    const r = cyl(1.33, 1.85, .03, .24, .24, .04, gold, {seg: 28, cast: false}); r.rotation.x = Math.PI/2;
    const m = cyl(1.33, 1.85, .05, .2, .2, .02, '#cfe6ee', {seg: 28, cast: false}); m.rotation.x = Math.PI/2;
  },
  // Rừng: monstera in a big cream pot, wide split leaves
  cayMonstera(g, mat){ const {cyl, ball} = kitFor(g, mat), leaf = '#2f8a4a';
    cyl(.35, .2, .35, .28, .22, .4, '#efe6d6'); cyl(.35, .41, .35, .26, .26, .03, '#6b4a2f');
    [[.0, .95, .0, 0, .7], [.2, .85, .1, 1.3, .6], [-.22, .8, .08, -1.4, .6], [.1, .7, -.2, 2.4, .5], [-.12, 1.15, -.1, -2.6, .55], [.2, 1.1, -.05, .8, .5], [-.2, .65, .2, -.6, .5]].forEach(([dx, y, dz, a, s]) => {
      const st = cyl(.35 + dx/2, (y + .42)/2, .35 + dz/2, .012, .012, y - .4, '#3f7a3a', {seg: 6}); st.rotation.set(dz*1.5, 0, -dx*1.5);
      const m = ball(.35 + dx, y, .35 + dz, s/2, leaf, [1, .12, .8]); m.rotation.set(.35*Math.cos(a), a, .35*Math.sin(a));
      const v = ball(.35 + dx, y + .012, .35 + dz, s/2*.95, '#5fb36a', [.06, .1, .78]); v.rotation.copy(m.rotation); });
  },
  // Rừng: three macramé hangers with trailing plants on a wall rod
  macrame(g, mat){ const {box, cyl, ball} = kitFor(g, mat);
    box(0, .02, 2.62, 1.4, .05, .05, '#8a5a36', {round: .02});
    [[.25, 1.75, '#e8d6b4'], [.7, 1.45, '#c8663f'], [1.15, 1.85, '#f3efe6']].forEach(([x, y, pot]) => {
      [-.07, .07].forEach(a => { const r = cyl(x + a/2, (2.62 + y)/2 + .1, .2, .008, .008, 2.62 - y - .1, '#f3e3c3', {seg: 5, cast: false}); r.rotation.z = a*.5; });
      cyl(x, y, .2, .11, .08, .18, pot);
      for (let k = 0; k < 7; k++) ball(x + (k % 2 ? .07 : -.07), y + .12 - k*.09, .2 + (k % 3 - 1)*.05, .065, k % 2 ? '#3f9a4f' : '#5fb36a', [1, .7, 1], {ico: 0}); });
  },
  // Rừng: leaning ladder shelf, a different plant on each step
  keThang(g, mat){ const {box, cyl, ball} = kitFor(g, mat), w = '#c99a5b';
    [0, .84].forEach(x => { const r = box(x, .05, 0, .06, .06, 1.75, w, {round: .01}); r.rotation.x = -.16; r.position.z = .2; });
    [[.25, .34], [.7, .26], [1.15, .18], [1.55, .1]].forEach(([y, d], i) => {
      box(.06, .38 - d, y, .78, d, .03, w, {round: .01});
      const x = .2 + (i % 2)*.3, z = .38 - d/2;
      cyl(x, y + .1, z, .07, .055, .14, ['#c8663f', '#efe6d6', '#2f7f7a', '#c8663f'][i]);
      if (i === 0) for (let k = 0; k < 6; k++) { const b = ball(x, y + .2 + k*.02, z, .025, '#3f7a3a', [1, 6, 1]); b.rotation.z = (k - 2.5)*.25; }   // snake plant
      if (i === 1) [[0, .26], [.05, .3], [-.05, .29]].forEach(([dx, h]) => cyl(x + dx, y + .1 + h/2, z, .03, .035, h - .1, '#4f9a4a', {seg: 8}));   // cactus
      if (i >= 2) for (let k = 0; k < 6; k++) ball(x + Math.cos(k)*.06, y + .2 - (k % 3)*.04, z + Math.sin(k)*.04, .06, '#5fb36a', [1, .6, 1], {ico: 0});   // fern
      if (i === 1) ball(x + .35, y + .14, z, .09, '#2f8a4a', [1, .7, 1], {ico: 0});
    });
  },
  // Rừng: hanging rattan egg chair on a stand, green cushion
  gheTreo(g, mat){ const {box, cyl} = kitFor(g, mat), rat = '#c99a5b';
    cyl(.45, .03, .3, .3, .32, .06, '#3b3b3b', {seg: 24}); box(.42, 0, 0, .06, .06, 1.95, '#3b3b3b', {round: .02});
    box(.42, 0, 1.9, .06, .48, .06, '#3b3b3b', {round: .02});
    cyl(.45, 1.65, .45, .01, .01, .5, '#3b3b3b', {seg: 4});
    const shell = new T.Mesh(new T.SphereGeometry(.42, 22, 16, Math.PI*.2, Math.PI*1.6), new T.MeshStandardMaterial({color: rat, roughness: .9, side: T.DoubleSide}));
    shell.scale.set(1, 1.3, 1); shell.rotation.y = Math.PI*3/4; shell.position.set(.45, .95, .45); shell.castShadow = true; g.add(shell);
    cyl(.45, .72, .47, .33, .33, .1, '#5fb36a', {seg: 22}); box(.25, .25, .8, .4, .14, .3, '#7cc58a', {round: .06});
  },
  // Hoài cổ: old CRT television on a low cabinet, rabbit-ear antenna, a faint blue glow on the glass
  tiviCu(g, mat){ const {box, cyl} = kitFor(g, mat), wal = '#6b4226';
    [[.04, .04], [.8, .04], [.04, .42], [.8, .42]].forEach(([x, z]) => box(x, z, 0, .06, .06, .18, wal, {round: 0}));
    box(0, 0, .18, .9, .5, .34, wal, {round: .03}); box(.06, .49, .24, .37, .02, .22, '#8a5a36', {round: .01, cast: false}); box(.47, .49, .24, .37, .02, .22, '#8a5a36', {round: .01, cast: false});
    box(.12, .04, .52, .66, .44, .5, '#d9c7a3', {round: .06});
    box(.17, .48, .58, .42, .02, .36, null, {round: .03, cast: false, material: glow(mat, '#7fa8b8', .35)});
    box(.63, .48, .62, .1, .02, .3, '#8a5a36', {round: .01, cast: false}); [.72, .82].forEach(y => cyl(.68, y, .5, .025, .025, .02, '#3b2416', {seg: 10}).rotation.x = Math.PI/2);
    [-.5, .5].forEach(a => { const r = cyl(.45 + a*.25, 1.2, .26, .006, .006, .45, '#9aa0a8', {seg: 4}); r.rotation.z = -a*.9; });
  },
  // Hoài cổ: grandfather clock, walnut case, cream face, brass pendulum behind glass
  dongHoQuaLac(g, mat){ const {box, cyl, ball} = kitFor(g, mat), wal = '#6b4226';
    box(0, 0, 0, .5, .35, .3, wal, {round: .02}); box(.05, .03, .3, .4, .3, 1.25, wal, {round: .02}); box(0, 0, 1.55, .5, .35, .42, wal, {round: .03}); box(.08, .05, 1.97, .34, .28, .06, '#8a5a36', {round: .02});
    const face = cyl(.25, 1.76, .36, .15, .15, .02, '#f3e3c3', {seg: 28, cast: false}); face.rotation.x = Math.PI/2;
    box(.24, .37, 1.76, .02, .01, .1, P.ink, {round: 0, cast: false}); box(.24, .37, 1.75, .08, .01, .02, P.ink, {round: 0, cast: false});
    box(.1, .33, .45, .3, .02, .95, null, {round: 0, cast: false, material: new T.MeshStandardMaterial({color: '#cfe6ee', transparent: true, opacity: .25, roughness: .05, depthWrite: false})});
    cyl(.25, 1.05, .26, .008, .008, .6, '#c9a24a', {seg: 4}); ball(.25, .72, .26, .07, '#e0b84f', [1, 1, .3]);
  },
  // Giáng sinh: wooden reindeer, a red scarf and a red nose
  tuanLoc(g, mat){ const {box, cyl, ball} = kitFor(g, mat), w = '#b9874f', d = '#8a5a36';
    [[.1, .06], [.1, .24], [.52, .06], [.52, .24]].forEach(([x, z]) => box(x, z, 0, .06, .06, .38, d, {round: .01}));
    box(.06, .04, .36, .56, .28, .22, w, {round: .06}); box(.5, .1, .5, .12, .14, .3, w, {round: .04});
    box(.5, .08, .78, .26, .18, .14, w, {round: .05}); ball(.78, .84, .17, .035, '#e5383b');
    [-.06, .06].forEach(dz => { const a = cyl(.56, 1.02, .17 + dz*2, .01, .012, .22, d, {seg: 5}); a.rotation.x = dz*6;
      const b = cyl(.6, 1.08, .17 + dz*2.6, .008, .008, .1, d, {seg: 4}); b.rotation.z = -.9; });
    box(.47, .08, .68, .18, .18, .06, '#e5383b', {round: .02}); box(.02, .14, .5, .06, .06, .1, '#f4f1ea', {round: .03});
  },
  // Giáng sinh: round fluffy white rug with pale blue snowflakes
  thamTuyet(g, mat){ const {cyl, box} = kitFor(g, mat), f = {cast: false};
    const r = cyl(1.0, .01, .8, .78, .78, .025, '#fbfaf6', {seg: 40, ...f}); r.scale.set(1.25, 1, 1);
    [[.55, .5], [1.4, .45], [1.0, .95], [.45, 1.1], [1.55, 1.1]].forEach(([x, z]) => [0, 1, 2].forEach(k => { const s = box(x - .09, z - .01, .02, .18, .02, .01, '#bcd7ea', {round: 0, ...f}); s.rotation.y = k*Math.PI/3; }));
  },
  /* Beds (slot giuong: in the landlord's bed's place, headboard on the left wall at x = 0) and desks (slot ban_hoc: top at .77, the laptop
     sits on x .5 to 1.05) for each style, Lily 13/12 nháp. Chairs face the desk, back toward the camera, like gheGo. */
  giuongGoCo(g, mat){ const {box, cyl} = kitFor(g, mat), wal = '#6b4226';
    box(0, 0, 0, 2.15, 1.55, .3, wal, {round: .03}); box(0, 0, 0, .1, 1.55, 1.05, wal, {round: .03});
    const arch = cyl(.05, 1.0, .775, .7, .7, .1, wal, {seg: 24}); arch.rotation.z = Math.PI/2; arch.scale.set(1, 1, .35);   // carved arch on top
    box(.1, .2, .5, .02, 1.15, .4, '#8a5a36', {round: .02, cast: false});
    box(2.07, 0, 0, .08, 1.55, .55, wal, {round: .03});
    box(.1, .05, .3, 1.97, 1.45, .16, '#f6eedc', {round: .06});
    const q = ['#e0ac4a', '#8e2f3c', '#2f7f7a', '#f3e3c3'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(.75 + i*.33, .04 + j*.37, .44, .33, .37, .1, q[(i + j*3) % 4], {round: .02, cast: false});
    box(.18, .2, .46, .42, 1.15, .14, '#f3e3c3', {round: .07}); box(.2, .3, .6, .36, .4, .03, '#e0ac4a', {round: .01, cast: false});
  },
  banNganKeo(g, mat){ const {box, cyl} = kitFor(g, mat), wal = '#6b4226', br = '#d9b25a';
    box(0, 0, .72, 1.6, .75, .05, wal, {round: .02});
    [0, 1.12].forEach(x => { box(x, .02, 0, .48, .7, .72, wal, {round: .02}); [.1, .32, .54].forEach(y => { box(x + .04, .71, y, .4, .02, .18, '#8a5a36', {round: .01, cast: false}); box(x + .2, .73, y + .08, .08, .02, .02, br, {round: .005, cast: false}); }); });
    cyl(1.35, .78, .2, .07, .08, .02, br); cyl(1.35, .88, .2, .012, .012, .18, br, {seg: 6});
    const sh = cyl(1.35, .98, .25, .06, .1, .26, '#2f7a45'); sh.rotation.x = Math.PI/2; sh.scale.set(1, 1, .5);
    box(1.2, .55, .77, .22, .14, .04, '#8e2f3c', {round: .01});
  },
  gheGoUon(g, mat){ const {box, cyl} = kitFor(g, mat), wal = '#4a2c1a';
    cyl(.3, .45, .28, .26, .26, .05, wal, {seg: 22});
    [[.1, .1], [.5, .1], [.1, .46], [.5, .46]].forEach(([x, z]) => { const l = cyl(x, .22, z, .02, .025, .45, wal, {seg: 8}); l.rotation.set((z - .28)*.3, 0, -(x - .3)*.3); });
    const hoop = new T.Mesh(new T.TorusGeometry(.24, .025, 8, 20, Math.PI), mat(wal)); hoop.position.set(.3, .75, .5); hoop.castShadow = true; g.add(hoop);
    [.14, .46].forEach(x => cyl(x, .62, .5, .02, .02, .3, wal, {seg: 8}));
    cyl(.3, .48, .28, .22, .22, .02, '#8e2f3c', {seg: 22});
  },
  giuongMay(g, mat){ const {box, cyl} = kitFor(g, mat), w = '#d8b27a', rat = '#c99a5b';
    box(0, 0, 0, 2.15, 1.55, .26, w, {round: .04});
    box(0, .05, 0, .1, 1.45, .7, rat, {round: .03});
    const arch = cyl(.05, .7, .775, .72, .72, .1, rat, {seg: 28}); arch.rotation.z = Math.PI/2; arch.scale.set(1, 1, .45);
    for (let k = 0; k < 11; k++) box(.1, .12 + k*.12, .3, .015, .03, .7 + Math.sin(k/10*Math.PI)*.28, '#a87a40', {round: 0, cast: false});   // woven slats
    box(.1, .05, .26, 1.98, 1.45, .16, '#fbfaf6', {round: .06});
    box(.85, .02, .36, 1.3, 1.5, .12, '#7cc58a', {round: .07}); box(.85, .02, .47, 1.3, 1.5, .02, '#5fb36a', {round: .02, cast: false});
    box(.18, .2, .44, .42, .55, .14, '#fbfaf6', {round: .07}); box(.18, .8, .44, .42, .55, .14, '#3f9a4f', {round: .07});
  },
  banGoTho(g, mat){ const {box, cyl, ball} = kitFor(g, mat), w = '#d8b27a', bam = '#b9a05a';
    box(0, 0, .72, 1.6, .75, .05, w, {round: .02});
    [[.06, .06], [1.5, .06], [.06, .65], [1.5, .65]].forEach(([x, z]) => { cyl(x, .36, z, .03, .03, .72, bam, {seg: 8}); [.2, .45].forEach(y => cyl(x, y, z, .034, .034, .02, '#8a7a3a', {seg: 8})); });
    cyl(.8, .3, .1, .02, .02, 1.45, bam, {seg: 6}).rotation.z = Math.PI/2;
    [[1.2, '#efe6d6'], [1.33, '#c8663f'], [1.46, '#efe6d6']].forEach(([x, pot]) => { cyl(x, .82, .15, .05, .04, .08, pot); ball(x, .9, .15, .05, '#8fc58a', [1, .7, 1], {ico: 0}); });
    cyl(.2, .84, .2, .08, .06, .14, '#c8663f'); for (let k = 0; k < 7; k++) ball(.2 + (k % 2 ? .06 : -.04), .92 - k*.09, .25 + k*.06, .05, '#3f9a4f', [1, .7, 1], {ico: 0});
  },
  gheMay(g, mat){ const {box, cyl} = kitFor(g, mat), rat = '#c99a5b';
    [[.04, .04], [.5, .04], [.04, .46], [.5, .46]].forEach(([x, z]) => box(x, z, 0, .06, .06, .44, '#a87a40', {round: .02}));
    box(0, 0, .42, .6, .56, .06, rat, {round: .03}); box(.06, .06, .48, .48, .44, .06, '#7cc58a', {round: .03});
    const back = new T.Mesh(new T.TorusGeometry(.26, .05, 8, 22, Math.PI), mat(rat)); back.position.set(.3, .62, .5); back.castShadow = true; g.add(back);
    const fill = cyl(.3, .66, .52, .22, .22, .03, '#d8b27a', {seg: 22}); fill.rotation.x = Math.PI/2; fill.scale.set(1, 1, .7);
  },
  giuongNoel(g, mat){ const {box, ball} = kitFor(g, mat), wh = '#f4f1ea';
    box(0, 0, 0, 2.15, 1.55, .3, wh, {round: .03}); box(0, 0, 0, .1, 1.55, .95, wh, {round: .03}); box(2.05, 0, 0, .1, 1.55, .55, wh, {round: .03});
    for (let k = 0; k < 14; k++) ball(.12, .8 + Math.sin(k*.9)*.06, .08 + k*.1, .06, '#2e7d4f', [1, 1, 1], {ico: 0});   // fir garland on the headboard
    box(.08, .7, .82, .08, .18, .14, '#e5383b', {round: .04});
    box(.1, .05, .3, 1.95, 1.45, .16, '#fbfaf6', {round: .06});
    box(.8, .02, .4, 1.32, 1.5, .14, '#c1272d', {round: .07}); box(.8, .02, .53, .12, 1.5, .02, '#f4f1ea', {round: 0, cast: false});
    box(.18, .2, .46, .42, .55, .14, '#fbfaf6', {round: .07}); box(.18, .8, .46, .42, .55, .14, '#2e7d4f', {round: .07});
  },
  banTrangNoel(g, mat){ const {box, ball} = kitFor(g, mat), wh = '#f4f1ea';
    box(0, 0, .72, 1.6, .75, .05, wh, {round: .02});
    [[.05, .05], [1.49, .05], [.05, .64], [1.49, .64]].forEach(([x, z]) => box(x, z, 0, .06, .06, .72, wh, {round: .01}));
    for (let k = 0; k < 16; k++) ball(.05 + k*.1, .7, .76, .03, '#2e7d4f', [1, 1, 1], {ico: 0, cast: false});   // fir trim along the front
    [.35, .85, 1.35].forEach(x => ball(x, .7, .72, .025, '#e5383b', [1, 1, 1], {cast: false}));
    const t = new T.Mesh(new T.ConeGeometry(.1, .28, 8), mat('#2e7d4f')); t.position.set(1.32, .91, .25); t.castShadow = true; g.add(t); ball(1.32, 1.06, .25, .025, '#ffd34d');
    box(1.07, .15, .77, .08, .08, .04, '#e5383b', {round: .02});
  },
  gheDemDo(g, mat){ const {box, cyl, ball} = kitFor(g, mat), wh = '#f4f1ea';
    [[.02, .02], [.54, .02], [.02, .48], [.54, .48]].forEach(([x, z]) => box(x, z, 0, .05, .05, .45, wh, {round: 0}));
    box(0, 0, .45, .6, .56, .05, wh); box(.05, .05, .5, .5, .46, .06, '#c1272d', {round: .03});
    box(0, .5, .5, .6, .06, .55, wh); box(.06, .48, .58, .48, .04, .4, '#c1272d', {round: .03});
    const hat = new T.Mesh(new T.ConeGeometry(.1, .22, 10), mat('#e5383b')); hat.position.set(.3, 1.18, .53); hat.rotation.z = -.3; g.add(hat);
    cyl(.3, 1.07, .53, .11, .11, .04, wh, {seg: 14}); ball(.36, 1.27, .53, .035, wh);
  },
  // Rừng: bird of paradise, tall paddle leaves fanning up from a dark pot
  cayThienDieu(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.3, .2, .3, .24, .19, .4, '#3b3b3b'); cyl(.3, .41, .3, .22, .22, .02, '#6b4a2f');
    [[-.5, .1, 1.5], [-.2, -.3, 1.75], [.15, .25, 1.6], [.45, -.1, 1.4], [0, .05, 1.9], [-.35, .3, 1.25], [.3, -.35, 1.2]].forEach(([tx, tz, h]) => {
      const x = .3 + tx*.45, z = .3 + tz*.45, st = cyl((.3 + x)/2, (.42 + h - .35)/2, (.3 + z)/2, .015, .02, h - .75, '#4f8a3f', {seg: 6}); st.rotation.set(tz*.5, 0, -tx*.5);
      const l = ball(x, h - .12, z, .26, '#2f7a45', [.55, 1, .08]); l.rotation.set(tz*.5, Math.PI/4 + tx*.8, -tx*.5);
    });
  },
  // Rừng: areca palm, arching fronds of thin leaflets
  cayCo(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.3, .18, .3, .22, .18, .36, '#c99a5b'); cyl(.3, .37, .3, .2, .2, .02, '#6b4a2f');
    for (let k = 0; k < 8; k++) { const a = k/8*Math.PI*2 + .3, h = 1.0 + (k % 3)*.25, r = .35 + (k % 2)*.15;
      const tip = new T.Vector3(.3 + Math.cos(a)*r*1.6, .38 + h*.85, .3 + Math.sin(a)*r*1.6), mid = new T.Vector3(.3 + Math.cos(a)*r*.7, .38 + h, .3 + Math.sin(a)*r*.7);
      const st = cyl(.3, .38 + h/2, .3, .012, .02, h, '#6f9a3a', {seg: 5}); st.rotation.set(Math.sin(a)*r*.5, 0, -Math.cos(a)*r*.5);
      const f = ball(mid.x, mid.y, mid.z, .34, k % 2 ? '#3f9a4f' : '#5fb36a', [.32, .04, 1], {cast: false}); f.lookAt(tip); }   // a frond: a long flat leaf arching out
  },
  // Rừng: a group of three floor pots: snake plant, round fern, small rubber plant
  cumChau(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.18, .2, .25, .16, .13, .4, '#efe6d6'); for (let k = 0; k < 7; k++) { const b = ball(.18 + (k - 3)*.035, .6 + (k % 3)*.06, .25, .03, '#3f7a3a', [1, 9, .5]); b.rotation.z = (k - 3)*.12; }
    cyl(.5, .1, .28, .14, .12, .2, '#c8663f'); for (let k = 0; k < 9; k++) { const a = k*.7; ball(.5 + Math.cos(a)*.09, .3 + (k % 3)*.04, .28 + Math.sin(a)*.09, .09, k % 2 ? '#5fb36a' : '#3f9a4f', [1, .55, 1], {ico: 0}); }
    cyl(.78, .14, .22, .1, .08, .28, '#2f7f7a'); cyl(.78, .42, .22, .015, .015, .3, '#4f6a3a', {seg: 5});
    [[.06, .4, .03], [-.06, .48, -.02], [.05, .55, -.04], [-.04, .62, .04], [0, .68, 0]].forEach(([dx, y, dz]) => ball(.78 + dx, y, .22 + dz, .07, '#1f5a3a', [1, .3, 1.6], {ico: 0}));
  },
  // Rừng: pothos vines climbing the wall from a pot on the floor
  dayLeo(g, mat){ const {cyl, ball} = kitFor(g, mat);
    cyl(.15, .1, .1, .1, .08, .2, '#c8663f');
    [[.15, 0], [.15, 1], [.15, 2]].forEach(([x0], v) => { let x = x0, y = .2;
      for (let k = 0; k < 16; k++) { x += [.09, .06, .1][v] + Math.sin(k*1.3 + v)*.04; y += [.14, .11, .07][v] + Math.cos(k + v)*.02; if (x > 1.55) break;
        ball(x, y, .05, .06, k % 3 ? '#3f9a4f' : '#7cc58a', [1, .8, .35], {ico: 0, cast: false}); } });
  },
  // Rừng: leaf-shaped rug, green with light veins
  thamLa(g, mat){ const {cyl, box} = kitFor(g, mat), f = {cast: false};
    const m = cyl(.9, .01, .6, .55, .55, .02, '#3f9a4f', {seg: 32, ...f}); m.scale.set(1.6, 1, 1);
    box(.1, .58, .02, 1.6, .04, .01, '#a6dba0', {round: 0, ...f});
    [.4, .75, 1.1, 1.45].forEach(x => [-1, 1].forEach(s => { const v = box(x, .58, .02, .35, .03, .01, '#a6dba0', {round: 0, ...f}); v.rotation.y = s*.6; v.position.z = .6 + s*.14; }));
  },
  // Giáng sinh: decorated tree: five tiers, baubles, a gold garland, a glowing star, presents underneath
  cayThong(g, mat){ const {cyl, ball, box} = kitFor(g, mat), star = glow(mat, '#ffd34d', 1.6);
    cyl(.5, .12, .5, .2, .24, .24, '#8e2f3c'); cyl(.5, .3, .5, .06, .07, .2, P.woodDark, {seg: 8});
    [[.4, .5, .62], [.8, .42, .52], [1.15, .34, .44], [1.45, .26, .36], [1.72, .17, .3]].forEach(([y, r, h]) => {
      const c = new T.Mesh(new T.ConeGeometry(r, h, 10), mat('#2e7d4f')); c.position.set(.5, y + h/2, .5); c.castShadow = true; c.receiveShadow = true; g.add(c); });
    const cols = ['#e5383b', '#ffd34d', '#3c83ec', '#f4f1ea', '#e5383b', '#ff8fab'];
    for (let k = 0; k < 22; k++) { const t = k/22, y = .5 + t*1.4, r = (.5 - t*.33)*.92, a = k*2.3;
      ball(.5 + Math.cos(a)*r, y, .5 + Math.sin(a)*r, .045, cols[k % 6], [1, 1, 1], {material: k % 4 === 0 ? glow(mat, cols[k % 6], .9) : null}); }
    for (let k = 0; k < 40; k++) { const t = k/40, y = .55 + t*1.35, r = (.52 - t*.34), a = t*Math.PI*6; ball(.5 + Math.cos(a)*r, y, .5 + Math.sin(a)*r, .022, '#ffd34d', [1, 1, 1], {cast: false}); }
    const s = ball(.5, 2.0, .5, .1, null, [1, 1, .4], {material: star, ico: 0, cast: false}); g.userData.twinkle = star; s.rotation.z = .3;
    box(.05, .65, 0, .3, .28, .24, '#e5383b', {round: .02}); box(.17, .65, .24, .06, .28, .02, '#ffd34d', {round: 0, cast: false});
    box(.62, .7, 0, .26, .24, .2, '#3c83ec', {round: .02}); box(.72, .7, .2, .06, .24, .02, '#f4f1ea', {round: 0, cast: false});
    box(.36, .78, 0, .2, .2, .14, '#ffd34d', {round: .02});
    const l = new T.PointLight('#ffd98a', 2.2, 3, 1.6); l.position.set(.5, 1.3, .9); g.add(l);
  },
  // Giáng sinh: wreath with a red bow and berries
  vongNguyetQue(g, mat){ const {ball, box} = kitFor(g, mat);
    const w = new T.Mesh(new T.TorusGeometry(.24, .08, 10, 24), mat('#2e7d4f')); w.position.set(.35, 1.85, .08); w.castShadow = true; g.add(w);
    for (let k = 0; k < 10; k++) { const a = k*.63; ball(.35 + Math.cos(a)*.26, 1.85 + Math.sin(a)*.26, .14, .03, k % 3 ? '#e5383b' : '#ffd34d'); }
    box(.25, .07, 1.55, .2, .06, .1, '#e5383b', {round: .03}); box(.31, .08, 1.45, .08, .05, .14, '#c1272d', {round: .02});
  },
  // Giáng sinh: string of coloured bulbs along the wall
  dayDenNoel(g, mat){ const {ball, box} = kitFor(g, mat), cols = ['#ff4d5a', '#3fd17a', '#ffd34d', '#5aa0ff'], mats = cols.map(c => glow(mat, c, 1.5));
    for (let i = 0; i <= 18; i++) { const t = i/18, y = 2.55 - Math.sin(t*Math.PI*3) ** 2 * .22; box(.05 + t*2.3, .04, y + .03, .025, .02, .04, '#2e5a3a', {round: 0, cast: false});
      ball(.06 + t*2.3, y, .07, .04, null, [1, 1.4, 1], {material: mats[i % 4], cast: false}); }
    g.userData.twinkle = mats[0];
    const l = new T.PointLight('#ffb3c0', 1.4, 2.8, 1.6); l.position.set(1.2, 2.2, .5); g.add(l);
  },
  // Giáng sinh: fake fireplace (a cardboard print, the flames are an LED), three stockings on the mantel
  loSuoi(g, mat){ const {box} = kitFor(g, mat), fire = glow(mat, '#ff8a2a', 1.4);
    box(0, 0, 0, 1.4, .4, 1.0, '#b5523b', {round: .02});
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) box(.02 + c*.235 + (r % 2)*.11, .4, .03 + r*.16, .2, .01, .02, '#d88a6f', {round: 0, cast: false});
    box(.35, .4, .1, .7, .01, .55, '#2a1a14', {round: 0, cast: false}); box(.45, .38, .12, .5, .04, .3, null, {round: .04, material: fire, cast: false});
    box(-.08, -.02, 1.0, 1.56, .46, .08, '#f4f1ea', {round: .02});
    [[.2, '#e5383b'], [.62, '#2e7d4f'], [1.04, '#e5383b']].forEach(([x, c]) => { box(x, .43, .62, .14, .05, .32, c, {round: .03}); box(x, .43, .62, .24, .05, .1, c, {round: .03}); box(x, .43, .9, .16, .06, .08, '#f4f1ea', {round: .02}); });
    g.userData.twinkle = fire;
    const l = new T.PointLight('#ff9a4a', 1.6, 2.4, 1.6); l.position.set(.7, .4, .8); g.add(l);
  },
  // Giáng sinh: plush snowman, red scarf, black hat
  nguoiTuyet(g, mat){ const {ball, cyl, box} = kitFor(g, mat), w = '#f8f8f4';
    ball(.25, .2, .25, .2, w); ball(.25, .5, .25, .14, w); ball(.25, .72, .25, .1, w);
    const n = new T.Mesh(new T.ConeGeometry(.025, .12, 8), mat('#ff8a2a')); n.rotation.x = Math.PI/2; n.position.set(.25, .72, .4); g.add(n);
    [-.04, .04].forEach(a => ball(.25 + a, .75, .335, .015, P.ink)); [.45, .52, .59].forEach(y => ball(.25, y, .385, .018, P.ink));
    cyl(.25, .62, .25, .12, .12, .05, '#e5383b'); box(.28, .33, .45, .06, .05, .16, '#e5383b', {round: .02});
    cyl(.25, .82, .25, .12, .12, .02, P.ink); cyl(.25, .9, .25, .08, .08, .14, P.ink); cyl(.25, .85, .25, .081, .081, .025, '#2e7d4f');
  },
  // wallpaper / flooring (surface items): a corner of a room with the two walls or the floor in the item's colours
  gocPhong(g, mat, {item} = {}){ const {box} = kitFor(g, mat), wall = item?.surface === 'wall', floor = item?.surface === 'floor';
    const tex = (w, h, side = 0) => new T.MeshStandardMaterial({map: surfaceTexture(item, w, h, 32, side), roughness: .9});
    box(0, 0, 0, .9, .9, .06, P.plankB, {round: 0, material: floor ? tex(.9, .9) : mat(P.plankB)});
    box(0, 0, .06, .05, .9, .8, P.wallL, {round: 0, material: wall ? tex(.9, .8) : mat(P.wallL)});
    box(.05, 0, .06, .85, .05, .8, P.wallB, {round: 0, material: wall ? tex(.9, .8, 1) : mat(P.wallB)});
  },
};
// Wallpaper and flooring as a texture, w x h in room units (Lily 22/11). Colours and pattern come from noi-that.json; on a wall the
// first colour is the left wall, so the back wall passes side = 1. k = pixels per unit (nearest filter keeps the blocky look).
export function surfaceTexture(item, w, h, k = 16, side = 0){
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w*k)); c.height = Math.max(1, Math.round(h*k)); const x = c.getContext('2d');
  const [a, b] = item.colors, base = item.surface === 'wall' ? item.colors[side] : a;
  x.fillStyle = base; x.fillRect(0, 0, c.width, c.height);
  const u = Math.max(1, Math.round(k/4));
  if (item.pattern === 'soc') { x.fillStyle = shade(base, -.07); for (let i = 0; i < c.width; i += u*2) x.fillRect(i, 0, Math.max(1, u >> 1), c.height); }
  if (item.pattern === 'cham') { x.fillStyle = '#ffffff'; for (let i = 0; i < c.width; i += u*2) for (let j = (i/(u*2)) % 2 ? u : 0; j < c.height; j += u*2) x.fillRect(i, j, Math.max(1, u >> 1), Math.max(1, u >> 1)); }
  if (item.pattern === 'van_go') for (let j = 0; j < c.height; j += u) for (let i = 0; i < c.width; i += u*4) { x.fillStyle = ((i/(u*4) + j/u) % 2) ? b : a; x.fillRect(i + ((j/u) % 2) * u*2, j, u*4, u); }
  if (item.pattern === 'gach') for (let i = 0; i < c.width; i += u*2) for (let j = 0; j < c.height; j += u*2) { x.fillStyle = ((i + j)/(u*2)) % 2 ? b : a; x.fillRect(i, j, u*2, u*2); }
  if (item.pattern === 'hoa') { const f = item.accent || shade(base, -.12); for (let i = u*2; i < c.width; i += u*6) for (let j = ((i/(u*6)) % 2 ? u*3 : 0) + u*2; j < c.height; j += u*6) {   // sparse small flowers, close to the base colour (Hoài cổ)
    x.fillStyle = f; x.fillRect(i - (u >> 1), j, u, Math.max(1, u >> 1)); x.fillRect(i, j - (u >> 1), Math.max(1, u >> 1), u); } }
  if (item.pattern === 'la') { const l = item.accent || shade(base, -.07); x.fillStyle = l; for (let i = 0; i < c.width; i += u*6) for (let j = ((i/(u*6)) % 2) * u*3; j < c.height; j += u*6) {   // sparse faint leaves (Rừng)
    x.save(); x.translate(i + u*3, j + u*3); x.rotate((i + j) % 3 - 1); x.beginPath(); x.ellipse(0, 0, u*1.2, u*.45, 0, 0, 7); x.fill(); x.restore(); } }
  if (item.pattern === 'tham') for (let i = 0; i < c.width; i++) for (let j = 0; j < c.height; j++) if ((i*7 + j*13) % 5 === 0) { x.fillStyle = b; x.fillRect(i, j, 1, 1); }
  const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace; return t;
}
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 + k)))).toString(16).padStart(2, '0')).join('');

// Builds one item from its json entry and places it: x, z = floor corner after rotation, rot = quarter turns (1 = front faces +x).
// Returns {g, rect} where rect is the footprint on the floor (for blockers and hotspots later).
export function placeItem(scene, mat, item, {x = 0, z = 0, rot = 0} = {}, opts = {}){
  const inner = new T.Group(); MODELS[item.model](inner, mat, {...opts, item});
  const [w, d] = item.size, turned = rot % 2 === 1, W = turned ? d : w, D = turned ? w : d;
  inner.position.set(-w/2, 0, -d/2);
  const g = new T.Group(); g.add(inner); g.rotation.y = rot * Math.PI/2; g.position.set(x + W/2, 0, z + D/2);
  g.userData.item = item.id; scene.add(g);
  return {g, rect: {x0: x, z0: z, x1: x + W, z1: z + D}};
}
