// Cảnh kết cục (Lily 13/12): every ending plays a short scene where its "scene" text says it happens, before the end card.
// The scene is data on the ending (danh-gia.json / danh-gia-junior.json, endings[].canh, early.*.canh, forced[].canh):
//   spot    a named spot of the floor map (ban-do-*.js SPOTS): where you stand, where the people go, what the camera frames
//   time    the clock on the scene-change card; when (optional) replaces the weekday on it ("Một tuần sau")
//   people  story ids placed on the spot's places in order (someone not on that floor walks on with a look from LOOKS)
//   tang    (optional) the floor it plays on when not the run's own (a Junior ending in the tầng 1 lobby): the elevator takes you there first
//   opens   (optional) rooms opened for the scene (a Junior run finds Phòng Intern and the meeting room downstairs closed)
//   from    (optional) a hotspot id: you start there and walk to the spot (cảm ơn em: from your desk to the lobby)
//   props   [{id, on}] a prop in someone's hands (on: "player" or a story id), or [{id, at, hidden}] on a spot's anchor
//   beats   the scene's text, cut in order: {text, who?, give?: {props, to}, show?, focus?, flash?}. Joined with spaces they
//           must equal the ending's own scene text (one source: the end card and the share picture keep using "scene")
//   button  the last beat's button (default "Xem kết cục")
// The staging itself is van-phong.js (enterStage, the same scene change as the staged card events). This module only holds the
// props, the walk-on looks and the data check, so a new ending scene is a block of data, never new code.
import * as T from 'three';
import * as Wd from './world.js';
import * as NT from './noi-that.js';

const P = Wd.P;

// walk-ons who are nobody's colleague on that floor
export const LOOKS = {
  intern_moi: {shirt:'#ffd8a8', pants:'#3a3f55', hair:'#2b1d16', style:'short', lanyard:true, blush:true, scale:[.95,.92,.95]},
};

// props: small voxel things, built around the point where hands hold them (in front of the chest), or standing on a spot's anchor
const HAND = [0, .62, .34];   // a held prop, in the character's own space (before BODY_SCALE)
function label(text, bg, fg){ const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 64); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '800 48px "Baloo 2", sans-serif'; x.fillText(text, 128, 35);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function posterTex(){ const c = document.createElement('canvas'); c.width = 390; c.height = 525; const x = c.getContext('2d');
  x.fillStyle = '#fbd242'; x.fillRect(0, 0, 390, 525);
  x.fillStyle = '#f3c9a5'; x.fillRect(95, 70, 200, 190); x.fillStyle = '#2b1d16'; x.fillRect(85, 50, 220, 55);   // a voxel face: you
  x.fillStyle = '#fff'; x.fillRect(135, 130, 40, 40); x.fillRect(215, 130, 40, 40); x.fillStyle = '#111'; x.fillRect(150, 145, 20, 20); x.fillRect(230, 145, 20, 20);
  x.fillStyle = '#e8505b'; x.fillRect(150, 200, 90, 22); x.fillRect(140, 190, 12, 14); x.fillRect(238, 190, 12, 14);   // the smile
  x.fillStyle = '#ffffff'; x.fillRect(95, 260, 200, 70);
  x.fillStyle = '#2a2230'; x.textAlign = 'center'; x.font = '800 42px "Baloo 2", sans-serif';
  x.fillText('Chúng tôi cười', 195, 395); x.fillText('có kế hoạch', 195, 445);
  x.font = 'italic 600 22px sans-serif'; x.textAlign = 'right'; x.fillText('Duyệt: Thảo', 370, 505);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
function cube(g, mat, x, y, z, w, h, d, c){ const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y + h/2, z); m.castShadow = true; g.add(m); return m; }
const BUILD = {
  thung_giay: (g, mat) => { cube(g, mat, 0, -.12, 0, .62, .42, .44, '#c9a46a'); cube(g, mat, 0, .3, 0, .64, .02, .46, '#b38d55');
    cube(g, mat, -.14, .3, 0, .14, .22, .14, P.pot); cube(g, mat, -.14, .52, 0, .2, .16, .2, P.green); cube(g, mat, .16, .3, .04, .14, .16, .14, '#ff8fb1'); },   // a pot plant and a cup sticking out
  micro:      (g, mat) => { cube(g, mat, .12, -.02, 0, .07, .3, .07, P.dark); cube(g, mat, .12, .28, 0, .14, .14, .14, P.metalDark); },
  so_quy:     (g, mat) => { cube(g, mat, -.1, 0, .02, .26, .34, .06, P.red); cube(g, mat, -.1, .1, .055, .16, .06, .01, P.paper); },
  va:         (g, mat) => { cube(g, mat, .2, -.05, 0, .05, .55, .05, P.metal); cube(g, mat, .2, -.12, .06, .2, .08, .2, P.metal); },
  giay:       (g, mat) => { cube(g, mat, 0, 0, .02, .36, .48, .02, P.paper); [.34, .26, .18].forEach(y => cube(g, mat, 0, y, .035, .26, .02, .005, '#c9c3bb')); },
  the:        (g, mat) => { cube(g, mat, .08, .02, .02, .16, .22, .02, P.blue); cube(g, mat, .08, .12, .035, .1, .05, .005, P.paper); cube(g, mat, .08, .24, .02, .03, .2, .02, P.red); },
  dien_thoai: (g, mat) => { cube(g, mat, 0, .12, .02, .2, .34, .04, P.dark); cube(g, mat, 0, .15, .045, .16, .28, .005, P.screen); },
  the_cu:     (g, mat) => { cube(g, mat, -.1, .02, .02, .16, .22, .02, '#fbd242'); cube(g, mat, -.1, .12, .035, .1, .05, .005, P.paper); cube(g, mat, -.1, .24, .02, .03, .2, .02, P.blue); },   // the old intern card, still in the drawer
  coc:        (g, mat) => { cube(g, mat, .12, 0, .02, .16, .2, .16, '#ff8fb1'); cube(g, mat, .12, .06, .105, .1, .06, .005, P.paper); },   // the cup with words on it
  hop_com:    (g, mat) => { cube(g, mat, 0, -.04, 0, .4, .16, .28, P.paper); cube(g, mat, 0, .12, 0, .42, .04, .3, P.green); },
  // on a spot: a standee poster in the lobby (Gương mặt tuyển dụng): your smile, the slogan, chị Thảo's signature in the corner
  poster:     (g, mat) => { cube(g, mat, 0, 0, 0, .9, .06, .5, P.dark); cube(g, mat, 0, .06, -.1, .08, 1.0, .08, P.dark);
    const m = new T.Mesh(new T.PlaneGeometry(1.3, 1.75), new T.MeshBasicMaterial({map:posterTex()})); m.position.set(0, 1.05, .0); g.add(m);
    const back = new T.Mesh(new T.BoxGeometry(1.36, 1.81, .04), mat(P.dark)); back.position.set(0, 1.05, -.03); g.add(back); },
  // on a spot: the elevator's screen lighting a "3" (Senior), a window by your new corner desk
  so_3:       (g, mat) => { const m = new T.Mesh(new T.PlaneGeometry(.7, .16), new T.MeshBasicMaterial({map:label('▲ 3', P.dark, P.yellow)})); m.position.z = .01; g.add(m); },   // over the floor's own "▲ 2"
  cua_so:     (g, mat) => { cube(g, mat, 0, 0, 0, .06, 1.1, 1.8, '#fbfdfc'); cube(g, mat, .02, .08, 0, .06, .94, 1.64, P.sky); cube(g, mat, .04, 0, 0, .06, 1.1, .06, '#fbfdfc'); },
};
export const PROPS = Object.keys(BUILD);

// one prop, built once per page; hand it to a character (attach) or stand it on a spot's anchor ([x, y, z], rot)
export function makeProp(id, mat){ const g = new T.Group(); BUILD[id](g, mat); g.userData.prop = id; return g; }
export function holdIn(prop, c){ c.g.add(prop); prop.position.set(...HAND); prop.rotation.set(0, 0, 0); }
export function standAt(prop, scene, [x, y, z], rot = 0){ scene.add(prop); prop.position.set(x, y, z); prop.rotation.set(0, rot, 0); }
// arms forward around what is held (after the walk swing has moved them)
export function holdPose(c){ c.parts.armL.rotation.x = c.parts.armR.rotation.x = -1.15; }

// the data check (a console warning when the floor's page opens): every scene's spot, people, props and text
export function checkEndScenes(endings, spots, people){
  const bad = [];
  for (const e of endings) { const c = e.canh; if (!c) continue;
    const at = `${e.id}.canh`;
    if (!spots[c.spot]?.player) bad.push(`${at}: spot "${c.spot}" không có trên bản đồ`);
    for (const p of c.people || []) if (!people.includes(p) && !LOOKS[p]) bad.push(`${at}: người "${p}" không có trên tầng và không có trong LOOKS`);
    const held = new Set(['player', ...(c.people || [])]);
    for (const p of c.props || []) { if (!BUILD[p.id]) bad.push(`${at}: đạo cụ "${p.id}" chưa có`);
      if (p.on && !held.has(p.on)) bad.push(`${at}: đạo cụ "${p.id}" trên tay "${p.on}", người này không có trong cảnh`);
      if (p.at && !spots[p.at]?.anchor) bad.push(`${at}: đạo cụ "${p.id}" đặt ở "${p.at}", chỗ này không có anchor`); }
    for (const b of c.beats || []) {
      if (b.who && !held.has(b.who)) bad.push(`${at}: "${b.who}" nói nhưng không có trong cảnh`);
      if (b.focus && !spots[b.focus]?.focus) bad.push(`${at}: focus "${b.focus}" không có trên bản đồ`);
      for (const id of b.give?.props || []) if (!(c.props || []).some(p => p.id === id)) bad.push(`${at}: trao "${id}" nhưng cảnh không có đạo cụ này`);
      if (b.give && !held.has(b.give.to)) bad.push(`${at}: trao cho "${b.give.to}", người này không có trong cảnh`);
      if (b.show && !(c.props || []).some(p => p.id === b.show && p.hidden)) bad.push(`${at}: show "${b.show}" cần một đạo cụ hidden`); }
    const said = (c.beats || []).map(b => b.text).join(' ');
    if (said !== e.scene) bad.push(`${at}: lời trong beats khác câu scene của kết cục (beats nối lại phải đúng từng chữ)`);
  }
  return bad;
}

/* ---------- Ngoài tòa nhà (Lily 13/12): one shared set for the endings that leave the building ----------
   Built once on every floor map, far to the side of the floor (the camera only goes there for an ending scene):
   a yard in the countryside with a chicken coop (Về quê nuôi gà) and the new company's office with its fish tank
   (Chuyên viên sửa một chút). Returns named spots, the same shape as a map's SPOTS (outside: true = no floor name on the HUD). */
export const OUT_X = 40;   // how far from the floor's origin the set starts (the floors are 28 wide)
export function buildOutside(k, ox = OUT_X){
  const {box, sign, plant, mat, desk, scene} = k;
  const flat = (x, z, w, d, c) => box(x, z, -.02, w, d, .04, c, {round:0, cast:false});
  // the countryside: grass, a dirt yard, a little house with a red roof, a coop, a fence, a tree, chickens
  flat(ox - 2, -2, 11, 14, '#a8d67f'); flat(ox + .6, 2.6, 6.6, 4.4, '#e2bd86');
  box(ox + .4, .2, 0, 4.2, 2.1, 1.7, '#f6e7c8', {round:.02}); box(ox + .2, 0, 1.7, 4.6, 2.5, .3, '#c9504a', {round:.03});
  box(ox + 1.9, 2.28, 0, .8, .04, 1.25, P.woodDark, {round:0}); box(ox + .9, 2.28, .7, .7, .04, .55, P.sky, {round:0}); box(ox + 3.2, 2.28, .7, .7, .04, .55, P.sky, {round:0});
  box(ox + 5.4, .6, 0, 1.7, 1.3, .8, P.wood, {round:.02}); box(ox + 5.3, .5, .8, 1.9, 1.5, .18, '#c9504a', {round:.02}); box(ox + 6.0, 1.88, 0, .5, .04, .5, P.dark, {round:0});
  for (let i = 0; i < 10; i++) box(ox - .4 + i * .85, 7.4, 0, .12, .12, .62, '#efdcb4', {round:.02});
  box(ox - .4, 7.42, .36, 8.2, .08, .08, '#efdcb4', {round:0});
  plant(ox + 7.4, 3.6, 1.7); plant(ox - 1.2, 4.6, 1.2);
  const chicken = (x, z, turn) => { const g = new T.Group(), c = (px, py, pz, w, h, d, col) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col)); m.position.set(px, py + h/2, pz); m.castShadow = true; g.add(m); };
    c(0, .08, 0, .26, .22, .34, '#fdfdfb'); c(0, .28, .14, .16, .16, .14, '#fdfdfb'); c(0, .44, .14, .05, .06, .1, P.red); c(0, .3, .24, .06, .05, .08, P.yellow);
    c(-.06, 0, 0, .04, .08, .04, P.yellow); c(.06, 0, 0, .04, .08, .04, P.yellow); c(0, .2, -.2, .14, .14, .06, '#e9e2d6');
    g.position.set(x, 0, z); g.rotation.y = turn; scene.add(g); };
  [[ox + 4.6, 5.6, .6], [ox + 5.4, 4.6, 2.2], [ox + 3.6, 6.2, -.8], [ox + 6.2, 5.9, 3.6]].forEach(a => chicken(...a));
  const cx = ox + 12; newCompany(k, cx);   // the new company (công ty mới có bể cá): see newCompany below
  return {
    que:         {name:'Quê nhà', outside:true, player:{x:ox + 3, z:4.4, rot:Math.PI/4}, people:[], focus:[ox + 3.4, 3.6], half:[4.6, 3.8], phoneShift:1},
    cong_ty_moi: {name:'Công ty mới', outside:true, player:{x:cx + 2, z:5.6, rot:Math.PI/4}, people:[{x:cx + 4, z:4.4, rot:facing(cx + 4, 4.4, [cx + 2, 5.6])}], focus:[cx + 3, 3.2], half:[4.6, 3.8], phoneShift:1},
  };
}
const facing = (x, z, [tx, tz]) => Math.atan2(tx - x, tz - z);

/* ---------- Công ty mới (Lily 13/12): the client's office, greener and trendier than the old one ----------
   Chosen from three looks: "xanh thiên nhiên" (sage walls, a moss wall, plants everywhere, terracotta sofa) on the pastel terrazzo floor.
   A neon sign and a coffee bar on the back wall, the fish tank (the scene's "bể cá"), a hot desk in the middle, a lounge on the left wall.
   Furniture from the rented room's shop is reused (noi-that.js). */
const LOOK = {floor:'#f6efe6', chips:['#f4a6b4', '#9fd3c7', '#c7b7f0', '#fbd27c'], wallB:'#c9dcc0', wallL:'#e9e1cf', moss:['#5f9a5a', '#6fae5f', '#4f8a48'],
  sign:['#f6efe2', '#3f7a43'], sofa:['#d4774f', '#b45f3a'], bar:['#ffffff', P.wood], art:['#d4774f', '#5f9a5a', '#e3b23c']};
// terrazzo: a cream floor with scattered coloured chips (a fixed pseudo-random sequence, so it looks the same every time)
function terrazzo(){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = LOOK.floor; x.fillRect(0, 0, 256, 256);
  let r = 7; const next = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 260; i++) { x.fillStyle = LOOK.chips[i % LOOK.chips.length]; x.beginPath(); x.ellipse(next()*256, next()*256, 2 + (i % 3), 1.5 + (i % 2), i, 0, Math.PI*2); x.fill(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(2, 2); return t;
}
function newCompany(k, cx){
  const L = LOOK, {box, sign, plant, mat, desk, scene} = k;
  const put = (model, size, x, z, rot = 0) => NT.placeItem(scene, mat, {id:model, model, size}, {x, z, rot});
  const glow = (c, i = 1.2) => mat(c, {emissive:c, emissiveIntensity:i});
  // floor and the two walls (left wall faces +x, back wall faces +z); the moss wall on the left, behind the desk
  box(cx - .5, -.25, -.02, 8, 8.5, .04, L.floor, {round:0, cast:false, material:new T.MeshStandardMaterial({map:terrazzo(), roughness:.85})});
  box(cx - .5, -.25, 0, 8, .25, 2.6, L.wallB, {round:0}); box(cx - .75, -.25, 0, .25, 8.5, 2.6, L.wallL, {round:0});
  box(cx - .52, 1.0, .5, .04, 2.6, 1.8, L.moss[0], {round:0, cast:false});
  for (let i = 0; i < 40; i++) { const m = new T.Mesh(new T.IcosahedronGeometry(.12, 0), mat(i % 3 ? L.moss[1] : L.moss[2])); m.position.set(cx - .45, .65 + (i % 8) * .2, 1.1 + Math.floor(i / 8) * .5 + (i % 2) * .2); scene.add(m); }
  // neon sign on the back wall: a light board, green letters, a glowing frame
  sign(cx + .5, .0, 1.55, 3.6, .05, .62, 'CÔNG TY MỚI', L.sign[0], L.sign[1], 4, 74, 1024, 176);
  for (const [x, w, y, h] of [[.45, 3.7, 1.5, .05], [.45, 3.7, 2.2, .05], [.45, .05, 1.5, .75], [4.1, .05, 1.5, .75]]) box(cx + x, .03, y, w, .03, h, null, {round:0, cast:false, material:glow(L.sign[1])});
  // coffee bar under the sign: counter, machine, cups, a pot of herbs
  box(cx + .4, .0, 0, 2.6, .6, .95, L.bar[0], {round:.02}); box(cx + .35, -.02, .95, 2.7, .66, .05, L.bar[1], {round:.01});
  box(cx + .6, .1, 1.0, .5, .4, .55, P.metalDark, {round:.04}); box(cx + .68, .48, 1.2, .34, .04, .2, P.dark, {round:.01, cast:false});
  [[1.4, '#ffffff'], [1.65, L.moss[0]], [1.9, '#ffffff']].forEach(([x, c]) => box(cx + x, .25, 1.0, .14, .14, .16, c, {round:.04}));
  box(cx + 2.3, .12, 1.0, .5, .32, .4, P.green, {round:.08}); box(cx + 2.2, .1, 1.0, .7, .1, .1, P.pot, {round:.02});
  // the fish tank, bigger and lit: stand, glass, water, gravel, plants, fish
  box(cx + 4.5, .3, 0, 2.5, .8, .7, L.bar[0], {round:.02});
  box(cx + 4.55, .35, .7, 2.4, .7, 1.0, P.sky, {round:.02, material:mat('#7fd8f6', {transparent:true, opacity:.5, emissive:'#5fc8f0', emissiveIntensity:.25})});
  box(cx + 4.6, .4, .7, 2.3, .6, .1, '#e8d6b0', {round:0, cast:false});
  [[.3, .25], [1.9, .3], [1.1, .15]].forEach(([dx, dz]) => box(cx + 4.55 + dx, .4 + dz, .78, .12, .12, .55, P.green, {round:.05, cast:false}));
  [[.5, .3, 1.15, '#f49b3f'], [1.3, .5, 1.4, '#f45561'], [1.7, .25, 1.05, '#fbd242'], [.9, .45, 1.3, '#7ad7ff']].forEach(([dx, dz, y, c]) => box(cx + 4.55 + dx, .4 + dz, y, .24, .1, .13, c, {round:.03, cast:false}));
  { const l = new T.PointLight('#7fd8f6', 2.5, 3.5, 1.6); l.position.set(cx + 5.8, 1.4, 1.4); scene.add(l); }
  // plants everywhere: tall ones in the corners and beside the bar, a trailing shelf over the tank, a pot near the front
  put('cayLon', [.6, .6], cx + 6.85, .05); put('cayLon', [.6, .6], cx - .45, .0); put('cayLon', [.6, .6], cx + 3.3, .05);
  put('keCayRu', [1.2, .3], cx + 5.2, -.2); plant(cx + 6.8, 6.6, 1.1);
  // the hot desk in the middle (the boss hands you "the file" here): the kit's desk, a pot and a plant on it
  desk(cx + 1, 3.4, 1); box(cx + 2.55, 3.55, .92, .3, .3, .25, P.wood, {round:.08}); box(cx + 2.62, 3.62, 1.17, .16, .16, .2, P.green, {round:.06});
  // the lounge on the left wall: a rug, a sofa facing the room, a low table, a floor lamp, three frames above
  put('thamTronLen', [1.6, 1.6], cx + .1, 5.0);
  box(cx - .5, 4.8, 0, .9, 2.2, .42, L.sofa[1], {round:.06}); box(cx - .5, 4.8, .42, .25, 2.2, .55, L.sofa[1], {round:.06});
  box(cx - .25, 4.85, .4, .62, 1.05, .14, L.sofa[0], {round:.06}); box(cx - .25, 5.9, .4, .62, 1.05, .14, L.sofa[0], {round:.06});
  box(cx - .5, 4.7, 0, .9, .18, .65, L.sofa[1], {round:.05}); box(cx - .5, 7.0, 0, .9, .18, .65, L.sofa[1], {round:.05});
  box(cx - .1, 5.1, .54, .22, .4, .36, L.art[2], {round:.08}); box(cx - .1, 6.4, .54, .22, .4, .36, L.sofa[0], {round:.08});   // cushions
  put('banTra', [1.3, .9], cx + .5, 5.4, 1);
  put('denCay', [.4, .4], cx - .45, 7.4);
  L.art.forEach((c, i) => { box(cx - .5, 5.0 + i*.72, 1.25 + (i % 2)*.15, .04, .6, .75 - (i % 2)*.25, P.trim, {round:0, cast:false});   // frames over the sofa
    box(cx - .47, 5.05 + i*.72, 1.3 + (i % 2)*.15, .03, .5, .65 - (i % 2)*.25, c, {round:0, cast:false}); });
}
