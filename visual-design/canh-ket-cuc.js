// Cảnh kết cục (Lily 13/12): every ending plays a short scene where its "scene" text says it happens, before the end card.
// The scene is data on the ending (danh-gia.json / danh-gia-junior.json, endings[].canh, early.*.canh, forced[].canh):
//   spot    a named spot of the floor map (ban-do-*.js SPOTS): where you stand, where the people go, what the camera frames
//   time    the clock on the scene-change card; when (optional) replaces the weekday on it ("Một tuần sau")
//   people  story ids placed on the spot's places in order (someone not on that floor walks on with a look from LOOKS)
//   tang    (optional) the floor it plays on when not the run's own (a Junior ending in the tầng 1 lobby): the elevator takes you there first
//   opens   (optional) rooms opened for the scene (a Junior run finds Phòng Intern and the meeting room downstairs closed)
//   from    (optional) a hotspot id: you start there and walk to the spot (cảm ơn em: from your desk to the lobby)
//   wear    (optional) what you wear in the scene (OUTFITS below): Về quê nuôi gà puts you in áo bà ba and a nón lá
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

// what you wear in a scene (canh.wear): the base goes to playerLook like phong-tro's pajamas, trim adds the details on the body
// ba_ba (Lily 13/12, Về quê nuôi gà): a long blue áo bà ba over black trousers, centre buttons, two low pockets, a nón lá
export const OUTFITS = {
  ba_ba: {base:{shirt:'#6d8fb3', pants:'#2b2b33', lanyard:false}, trim(c, mat){
    const add = (w, h, d, x, y, z, col, parent = c.g) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col)); m.position.set(x, y + h/2, z); m.castShadow = true; parent.add(m); return m; };
    add(.64, .16, .4, 0, .28, 0, '#6d8fb3');                                        // the top runs past the hips, over the belt line
    add(.16, .05, .02, 0, .8, .185, P.skin);                                       // round neck
    [.7, .58, .46].forEach(y => add(.05, .05, .02, 0, y, .19, '#f4ecd8'));          // buttons
    [-.17, .17].forEach(x => add(.14, .1, .02, x, .32, .21, '#5a7aa0'));            // pockets
    const hat = new T.Mesh(new T.ConeGeometry(.78, .42, 24), mat('#e9d59c')); hat.position.set(0, 1.22, 0); hat.castShadow = true; c.parts.head.add(hat); } },   // nón lá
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
  // ông già Noel (Lily 16/12): a gift box tied with a gold ribbon and a bow; the sack he carries on his back
  hop_qua:    (g, mat) => { cube(g, mat, 0, -.06, 0, .36, .28, .3, P.red); cube(g, mat, 0, -.06, 0, .07, .29, .31, P.yellow); cube(g, mat, 0, -.06, 0, .37, .29, .07, P.yellow);
    cube(g, mat, -.06, .22, 0, .1, .07, .06, P.yellow); cube(g, mat, .06, .22, 0, .1, .07, .06, P.yellow); },
  bao_tai:    (g, mat) => { cube(g, mat, 0, 0, 0, .62, .6, .44, '#b3242d'); cube(g, mat, 0, .6, 0, .3, .1, .24, '#8f1c24'); cube(g, mat, 0, .7, 0, .2, .12, .16, '#b3242d');
    cube(g, mat, -.12, .5, .23, .2, .16, .02, P.green); cube(g, mat, .14, .44, .23, .16, .2, .02, P.yellow); },   // gifts peeking out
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
// a furniture item (noi-that.json) shrunk to fit in two hands: the gift opened in the scene is the very thing sent home
// measured, not read from item.size: a wall item (đèn dây, vòng nguyệt quế) is built at its height on the wall
export function miniItem(item, mat, size = .8){
  const inner = new T.Group(); NT.MODELS[item.model](inner, mat, {item});
  const box = new T.Box3().setFromObject(inner), c = box.getCenter(new T.Vector3()), dim = box.getSize(new T.Vector3());
  inner.position.set(-c.x, -box.min.y, -c.z); const g = new T.Group(); g.add(inner); g.scale.setScalar(size / Math.max(dim.x, dim.y, dim.z, .01)); g.userData.prop = item.id; return g;
}
export function holdIn(prop, c){ c.g.add(prop); prop.position.set(...HAND); prop.rotation.set(0, 0, 0); }
export function standAt(prop, scene, [x, y, z], rot = 0){ scene.add(prop); prop.position.set(x, y, z); prop.rotation.set(0, rot, 0); }
export function carryOnBack(prop, c){ c.g.add(prop); prop.position.set(0, .4, -.44); prop.rotation.set(0, 0, 0); }   // ông già Noel's sack
// held up over the head to show it off (ông già Noel's gift, opened): holdPose then lifts both arms
export function holdUp(prop, c){ c.g.add(prop); prop.position.set(0, 2.0, .05); prop.rotation.set(0, 0, 0); prop.userData.up = true; }
// arms forward around what is held (after the walk swing has moved them), or straight up under something held up
export function holdPose(c){ c.parts.armL.rotation.x = c.parts.armR.rotation.x = c.g.children.some(p => p.userData.up) ? -2.9 : -1.15; }

// the data check (a console warning when the floor's page opens): every scene's spot, people, props and text
export function checkEndScenes(endings, spots, people){
  const bad = [];
  for (const e of endings) { const c = e.canh; if (!c) continue;
    const at = `${e.id}.canh`;
    if (!spots[c.spot]?.player) bad.push(`${at}: spot "${c.spot}" không có trên bản đồ`);
    if (c.wear && !OUTFITS[c.wear]) bad.push(`${at}: bộ đồ "${c.wear}" chưa có`);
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
  const {scene, mat} = k;
  const g = new T.Group(); scene.add(g); countryside(NT.kitFor(g, mat), g, mat, ox, QUE);
  const cx = ox + 26; newCompany(k, cx);   // the new company (công ty mới có bể cá): see newCompany below
  return {
    que:         {name:'Quê nhà', outside:true, bg:QUE.bg, player:{x:ox + 3, z:4.4, rot:Math.PI/4}, people:[], focus:[ox + 3.2, 3.4], half:[5.8, 4.8], phoneShift:.3},
    cong_ty_moi: {name:'Công ty mới', outside:true, player:{x:cx + 2, z:5.6, rot:Math.PI/4}, people:[{x:cx + 4, z:4.4, rot:facing(cx + 4, 4.4, [cx + 2, 5.6])}], focus:[cx + 3, 3.2], half:[4.6, 3.8], phoneShift:1},
  };
}

/* ---------- Quê nhà (Lily 13/12, bản 2: "Làng quê Bắc Bộ", chosen from three looks) ----------
   A small diorama island floating on a misty morning colour: yellow lime walls, a stepped terracotta roof, a red brick yard,
   bamboo behind, a lotus pond, a well, haystacks, a strip of young rice; hens, chicks and the rooster crowing on the fence. */
const QUE = {bg:'#dcebe4', grass:['#9fcf78', '#8cc069'], soil:['#b98a5e', '#9c7049'], yard:'#c9745a', yardLine:'#e3a088',
  wall:'#f1d27a', roof:['#cf5b3f', '#b84a31'], door:'#7a4a2a', win:'#7a4a2a', coop:[P.wood, '#cf5b3f'], fence:'#d7b98a'};
function countryside({box, cyl, ball}, g, mat, ox, L){
  const X0 = ox - 4.5, Z0 = -3.5, W = 15, D = 13;
  // the island: two layers of soil under a grass top, so the edge reads as a cut of earth, not a sheet floating in space
  box(X0, Z0, -.9, W, D, .45, L.soil[1], {round:.08}); box(X0, Z0, -.48, W, D, .4, L.soil[0], {round:.04}); box(X0, Z0, -.1, W, D, .1, L.grass[0], {round:.03, cast:false});
  for (let i = 0; i < 40; i++) { const a = i * 2.39, r = 2.5 + (i * 7 % 11) * .5;   // grass tufts
    const tx = ox + 3 + Math.cos(a) * r * 1.2, tz = 3 + Math.sin(a) * r;
    if (tx > X0 + .3 && tx < X0 + W - .3 && tz > Z0 + .3 && tz < Z0 + D - .3) [[0, 0, .16], [.08, .05, .11], [-.07, .04, .12]].forEach(([dx, dz, h]) => box(tx + dx, tz + dz, 0, .05, .05, h, L.grass[1], {round:0, cast:false})); }
  // the yard in front of the house
  box(ox - .2, 2.6, -.02, 6.6, 4.2, .05, L.yard, {round:0, cast:false});
  for (let i = 1; i < 7; i++) box(ox - .2, 2.6 + i * .6, .03, 6.6, .03, .005, L.yardLine, {round:0, cast:false});   // brick courses
  for (let i = 1; i < 11; i++) box(ox - .2 + i * .6, 2.6, .03, .03, 4.2, .005, L.yardLine, {round:0, cast:false});
  house({box}, ox + .4, .2, L);
  coop({box}, ox + 5.4, .6, L);
  // the fence along the front, and the rooster crowing on its post
  const fence = L.fence;
  for (let i = 0; i < 9; i++) box(ox - .4 + i * .85, 7.4, 0, .14, .14, .62, fence, {round:.03});
  box(ox - .4, 7.42, .22, 7, .06, .08, fence, {round:0}); box(ox - .4, 7.42, .46, 7, .06, .08, fence, {round:0});
  chicken(g, mat, ox + 2.995, 7.47, .64, .2, 'rooster');
  [[ox + 4.4, 5.4, .6, 'hen'], [ox + 5.4, 4.4, 2.2, 'henW'], [ox + 3.4, 6.1, -.8, 'hen'], [ox + 5.9, 5.8, 3.6, 'henW'],
   [ox + 4.8, 6.0, 1.0, 'chick'], [ox + 4.6, 6.3, .4, 'chick'], [ox + 5.1, 6.2, 2.6, 'chick']].forEach(([x, z, r, kind]) => chicken(g, mat, x, z, 0, r, kind));
  for (let i = 0; i < 14; i++) box(ox + 4.7 + (i * 37 % 7) * .09, 4.8 + (i * 53 % 9) * .07, .03, .04, .04, .02, '#f2e3a8', {round:0, cast:false});   // a scatter of grain
  const tree = (x, z, s = 1, leaf = ['#5fae5a', '#4e9a4b']) => { box(x - .1*s, z - .1*s, 0, .2*s, .2*s, 1.0*s, P.woodDark, {round:.03});
    [[0, 1.25, 0, .62], [.32, 1.0, .2, .42], [-.3, 1.05, -.1, .44], [0, 1.7, .05, .44]].forEach(([dx, y, dz, r], i) => ball(x + dx*s, y*s, z + dz*s, r*s, leaf[i % 2], [1, .9, 1], {ico:1})); };
  // bamboo grove behind the house (lũy tre), a lotus pond front-left, a haystack, a well, a strip of young rice at the back
  for (let i = 0; i < 22; i++) { const x = ox - 3.8 + (i % 11) * .62 + (i > 10 ? .3 : 0), z = -2.9 + (i > 10 ? .5 : 0), h = 1.6 + (i * 5 % 7) * .18;
    box(x, z, 0, .09, .09, h, i % 3 ? '#7fae4a' : '#6c9a3e', {round:0});
    [[0, h, 0, .4], [.12, h * .7, .1, .3]].forEach(([dx, y, dz, r], j) => ball(x + .05 + dx, y, z + .05 + dz, r + (i % 3) * .06, (i + j) % 2 ? '#6fa84d' : '#5c9442', [1, 1.4, 1], {ico:1})); }
  box(ox - 4.2, 3.0, -.03, 3.3, 3.9, .06, '#6fbad0', {round:.2, cast:false}); box(ox - 4.35, 2.85, -.05, 3.6, 4.2, .06, '#8a6b4a', {round:.2, cast:false});
  [[-3.6, 3.6], [-2.6, 4.4], [-3.3, 5.4], [-1.9, 5.9], [-2.4, 3.5], [-3.8, 6.3]].forEach(([dx, z], i) => { cyl(ox + dx, .05, z, .26, .26, .03, '#4f9a4b');
    if (i % 2 === 0) { ball(ox + dx, .2, z, .13, '#f59ab0', [1, .9, 1], {ico:0}); ball(ox + dx, .26, z, .07, '#fbd2dd', [1, 1, 1], {ico:0}); } });
  hay({cyl}, ox + 8.2, 2.2); hay({cyl}, ox + 8.6, 3.4, .8);
  cyl(ox + 7.6, .3, 5.6, .42, .45, .6, '#b9b2a6'); cyl(ox + 7.6, .58, 5.6, .32, .32, .05, '#3d6f88', {cast:false});   // the well
  box(ox + 7.2, 5.2, 0, .08, .08, 1.3, P.woodDark, {round:0}); box(ox + 7.95, 5.2, 0, .08, .08, 1.3, P.woodDark, {round:0}); box(ox + 7.2, 5.2, 1.25, .84, .08, .08, P.woodDark, {round:0});
  paddy({box}, ox + 6.8, -3.2, 3.6, 3.4, ['#8ccf5c', '#79bb4c'], '#8fd0e0');
  tree(ox + 9.4, 6.8, 1.1); tree(ox - 2.0, 7.6, .9);
}
// a house: walls, a door and two windows on the front (+z), a stepped voxel gable roof along x
function house({box}, x, z, L){
  const w = 4.2, d = 2.1, h = 1.7;
  box(x, z, 0, w, d, .14, '#b9b2a6', {round:.02});   // plinth
  box(x, z, .1, w, d, h - .1, L.wall, {round:.02});
  box(x + 1.75, z + d, 0, .75, .05, 1.3, L.door, {round:.01}); box(x + 1.6, z + d, 0, 1.05, .08, .08, '#b9b2a6', {round:0});   // door, step
  for (const wx of [.5, 3.0]) { box(x + wx, z + d, .65, .72, .04, .6, P.sky, {round:0}); box(x + wx - .06, z + d, .6, .84, .05, .06, '#ffffff', {round:0});
    for (let i = 0; i < 4; i++) box(x + wx + .08 + i * .17, z + d, .65, .05, .06, .6, L.win, {round:0}); }   // wooden bars
  roof({box}, x - .25, z - .3, w + .5, d + .6, h, L.roof, 5);
  box(x - .3, z + d * .5 + .2, h + 5 * .13, w + .6, .2, .12, L.roof[1], {round:.03});   // ridge
}
// stepped gable roof: each layer narrower front to back, alternating two shades (the tile courses)
function roof({box}, x, z, w, d, y, [a, b], n){
  const step = d / 2 / n;
  for (let i = 0; i < n; i++) box(x, z + i * step, y + i * .13, w, d - 2 * i * step, .14, i % 2 ? b : a, {round:.03});
}
// the coop: a little wooden house on legs, a ramp, a roof like the house's
function coop({box}, x, z, L){
  [[0, 0], [1.5, 0], [0, 1.1], [1.5, 1.1]].forEach(([dx, dz]) => box(x + dx, z + dz, 0, .12, .12, .35, P.woodDark, {round:0}));
  box(x - .05, z - .05, .35, 1.72, 1.3, .9, L.coop[0], {round:.03});
  box(x + .55, z + 1.25, .45, .5, .04, .5, P.dark, {round:0});   // the hatch
  box(x + .55, z + 1.25, 0, .5, .9, .06, P.woodDark, {round:0}).rotation.x = -.45;   // the ramp
  roof({box}, x - .2, z - .2, 2.02, 1.7, 1.25, [L.coop[1], L.coop[1]], 3);
}
function hay({cyl}, x, z, s = 1){ cyl(x, .45 * s, z, .55 * s, .65 * s, .9 * s, '#e9c25f'); cyl(x, 1.08 * s, z, .05, .56 * s, .45 * s, '#ddb24a'); cyl(x, 1.4 * s, z, .03, .03, .3 * s, P.woodDark); }
// a paddy: raised rows of rice with water lines between, inside a low bund
function paddy({box}, x, z, w, d, [a, b], water){
  box(x, z, -.04, w, d, .08, water, {round:0, cast:false});
  const rows = Math.floor(d / .32);
  for (let i = 0; i < rows; i++) box(x + .1, z + .12 + i * .32, 0, w - .2, .16, .2 + (i % 3) * .03, i % 2 ? b : a, {round:.03, cast:false});
}
// chickens: hen (brown), henW (white), rooster (red-gold, tall tail, crowing: head up), chick (tiny, yellow)
function chicken(g0, mat, x, z, y, turn, kind){
  const g = new T.Group(), c = (px, py, pz, w, h, d, col) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col)); m.position.set(px, py + h/2, pz); m.castShadow = true; g.add(m); };
  if (kind === 'chick') { c(0, .02, 0, .12, .1, .14, '#fbe17a'); c(0, .1, .06, .08, .08, .08, '#fbe17a'); c(0, .12, .11, .03, .02, .04, '#f49b3f'); }
  else { const rooster = kind === 'rooster', body = rooster ? '#c8553d' : kind === 'henW' ? '#fdfdfb' : '#c98a4b', head = rooster ? '#e9a13f' : body;
    c(-.06, 0, 0, .04, .1, .04, P.yellow); c(.06, 0, 0, .04, .1, .04, P.yellow);
    c(0, .1, 0, .28, .24, .36, body); c(0, .3, .14, .17, rooster ? .24 : .17, .15, head);
    c(0, rooster ? .54 : .47, .14, .05, rooster ? .1 : .06, rooster ? .16 : .1, P.red); c(0, rooster ? .4 : .32, .25, .06, .05, .08, P.yellow);
    c(0, .26, .23, .04, .07, .03, P.red);   // wattle
    if (rooster) { c(0, .22, -.22, .12, .34, .1, '#2f5a3a'); c(0, .34, -.3, .1, .3, .08, '#3a7a4a'); }
    else c(0, .22, -.2, .14, .16, .06, kind === 'henW' ? '#e9e2d6' : '#a86d36'); }
  if (kind === 'rooster') g.children.forEach(m => { if (m.position.z > .05) { m.position.y += .02; } });
  g.position.set(x, y, z); g.scale.setScalar(1.25); g.rotation.y = turn; if (kind === 'rooster') g.rotation.x = -.25; g0.add(g);
}
const facing = (x, z, [tx, tz]) => Math.atan2(tx - x, tz - z);

/* ---------- Công ty mới (Lily 13/12): the client's office, greener and trendier than the old one ----------
   Chosen from three looks: "xanh thiên nhiên" (sage walls, a moss wall, plants everywhere, terracotta sofa) on the pastel terrazzo floor.
   A neon sign and a coffee bar on the back wall, the fish tank (the scene's "bể cá"), a hot desk in the middle, a lounge on the left wall.
   Furniture from the rented room's shop is reused (noi-that.js). */
const LOOK = {floor:'#f6efe6', chips:['#f4a6b4', '#9fd3c7', '#c7b7f0', '#fbd27c'], wallB:'#c9dcc0', wallL:'#e9e1cf', moss:['#5f9a5a', '#6fae5f', '#4f8a48'],
  sign:['#f6efe2', '#3f7a43'], sofa:['#d4774f', '#b45f3a'], bar:['#ffffff', P.wood], art:['#d4774f', '#5f9a5a', '#e3b23c']};
// terrazzo: a cream floor with scattered coloured chips (world.js paintFloor: the same painter as the office floors)
function terrazzo(){
  const c = document.createElement('canvas'); c.width = c.height = 256;
  Wd.paintFloor(c.getContext('2d'), 0, 0, 256, 256, {tiles:[LOOK.floor], pattern:'terrazzo', chips:LOOK.chips}, 0, 7, 64);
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
