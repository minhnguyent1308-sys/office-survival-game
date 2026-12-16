// Bản đồ tầng 2 (khu Junior, phòng chị Vy, pantry, buồng 1:1, cầu thang bộ): phòng, đồ đạc, người, điểm bấm.
// Trang tang-junior.html gọi startOffice(F) với F là module này (van-phong.js). Cùng khung, cùng góc nhìn với tầng 1, màu riêng (LOOK, Lily 13/12);
// thang máy ở đúng chỗ của tầng 1 (cùng một trục thang). Luật ở engine.js, lá ở cards-junior.json, câu thoại ở cau-thoai-junior.json.
import * as Wd from './world.js';
import * as TN from './tat-nien.js';   // Tiệc tất niên's decor (rules.look tat_nien)
import {LINES as FLOOR1_LINES, GOSSIP as FLOOR1_GOSSIP, facing} from './ban-do-intern.js';
import * as T from 'three';
import * as NT from './noi-that.js';

const P = Wd.P;
export const id = 'junior', floorNo = '2', label = 'Tầng 2';
export const runs = ['junior'];
export const W = 28, D = 18; // same footprint as tầng 1
/* Tầng 2's own look (Lily 13/12, "tầng Junior đơn điệu, chẳng khác tầng Intern": chosen from three looks, "nhiệt đới hiện đại"):
   deep emerald walls, white half walls with an emerald top, a soft cement floor everywhere except chị Vy's wooden floor (one step darker: the first one glared),
   mustard chairs, black desk legs, plants on every wall top, a mint neon around the floor's name. Keys of world.js P, read by makeOffice (k.C). */
export const LOOK = {wallL:'#2f8a70', wallB:'#f4f7f4', trim:'#2f8a70', half:'#ffffff', partition:'#ffffff', wood:'#dcb98c', woodDark:'#34393f',
  chair:'#ffc23d', stool:'#ff7a59', hallA:'#dde2de', hallB:'#d0d7d2'};
const CEMENT = [LOOK.hallA, LOOK.hallB];   // one floor for the whole storey (Lily 13/12): rooms and corridor alike
// the decor's own colours: leaves (planters, the green island), planter troughs, the wall slogan, the blackboard, the neon, flowers
const DECOR = {leaves:['#3f8f4f', '#56a95e', '#2f7a43'], pot:'#34393f', sign:['#ffc23d', '#1f3d35'], board:['#23272b', '#ffffff'], neon:'#7dffc8', flowers:['#ff7a9a', '#ffc23d', '#ff9a5a', '#c7a2ff']};
export const ROOMS = [
  {id:'vy',       name:'Phòng chị Vy',   x0:0,  z0:0, x1:7,  z1:6,  tiles:['#dcb98c', '#d2ad7f'], pattern:'plank'},
  {id:'pantry',   name:'Pantry',         x0:14, z0:0, x1:21, z1:6,  tiles:CEMENT},
  {id:'mot1',     name:'Buồng 1:1',      x0:23, z0:0, x1:W,  z1:6,  tiles:CEMENT},
  {id:'junior',   name:'Khu Junior',     x0:0,  z0:8, x1:20, z1:D,  tiles:CEMENT},
  {id:'cauthang', name:'Cầu thang bộ',   x0:22, z0:8, x1:W,  z1:D,  tiles:CEMENT},
];
// rooms of tầng 1 that cards on this floor name (the elevator takes you there)
export const OTHER_ROOMS = {lobby:'sảnh tầng 1', canteen:'căng tin tầng 1'};
export const CENTER = [W/2, 8.5];
export const ARRIVE = {x:11.3, z:1.6, rot:0};
export const ELEV = [11.3, .7];

/* ---------- 3D: walls, rooms, furniture (world.js makeKit + makeOffice) ---------- */
export function build(k){
  const {C, mat, box, sign, plant, blockers, halfWall, glassWall, gate, desk, officeChair, roundTable} = k, seats = [];
  k.floorSlabs({W, D, rooms:ROOMS, slabs:[[7, 0, 14, 6], [21, 0, 23, 6], [0, 6, W, 8], [20, 8, 22, D], [22, 8, W, D], /* rooms that open later */ [0, 0, 7, 6], [14, 0, 21, 6], [23, 0, W, 6], [0, 8, 20, D]]});
  /* outer walls (cutaway: only the two far walls), split where a room opens later so a closed room's wall stays */
  box(-.25, -.25, 0, .25, D + .25, 3, C.wallL, {round:0, block:true});
  box(0, -.25, 0, W, .25, 3, C.wallB, {round:0, block:true, shell:true});
  box(-.25, -.25, 3, .25, D + .25, .08, C.trim, {round:0}); box(0, -.25, 3, W, .25, .08, C.trim, {round:0, shell:true});
  box(0, 0, 0, .04, D, .14, C.woodDark, {round:0, cast:false}); box(0, 0, 0, W, .04, .14, C.woodDark, {round:0, cast:false, shell:true});
  /* room dividers */
  // chị Vy's room: glass like anh Tuấn's room downstairs, door on its right side (z 2..4)
  glassWall(6.95, 0, 7.05, 2); glassWall(6.95, 4, 7.05, 6.05); glassWall(0, 5.95, 7.05, 6.05);
  // pantry: door from the landing (z 2..4) and to the corridor (x 16..18)
  halfWall(13.95, 0, 14.05, 2); halfWall(13.95, 4, 14.05, 6.05); halfWall(14, 5.95, 16, 6.05); halfWall(18, 5.95, 21.05, 6.05); halfWall(20.95, 0, 21.05, 5.95);
  // 1:1 booth: small glass box at the end of the floor, door x 24.5..26.5
  glassWall(22.95, 0, 23.05, 6.05); glassWall(23.05, 5.95, 24.5, 6.05); glassWall(26.5, 5.95, W, 6.05);
  // khu Junior: doors at x 7..9 and 11..13 (back), z 11..13 (right)
  halfWall(0, 7.95, 7, 8.05); halfWall(9, 7.95, 11, 8.05); halfWall(13, 7.95, 20.05, 8.05); halfWall(19.95, 8, 20.05, 11); halfWall(19.95, 13, 20.05, D);
  // stairwell: door z 10..12 on its left
  halfWall(21.95, 7.95, W, 8.05); halfWall(21.95, 8, 22.05, 10); halfWall(21.95, 12, 22.05, D);
  gate('junior', 7, 7.92, 9, 8.08, 4); gate('junior', 11, 7.92, 13, 8.08, 4); gate('junior', 19.92, 11, 20.08, 13, 0);
  gate('vy', 6.92, 2, 7.08, 4, 0); gate('pantry', 13.92, 2, 14.08, 4, 0); gate('pantry', 16, 5.92, 18, 6.08, 4); gate('mot1', 24.5, 5.92, 26.5, 6.08, 4);

  /* chị Vy's room: OKR board, her desk low enough to see her face (same as anh Tuấn's) */
  sign(6.95, 2, 2.3, .1, 2, .4, 'TRƯỞNG NHÓM', P.dark, '#fff', 0, 60, 640, 120);
  box(1.5, 1.8, 0, 2.6, 1.1, .62, P.wood, {block:true});
  box(1.7, 1.95, .62, .7, .5, .04, P.paper, {round:0});                    // printed OKR
  box(3.3, 2.1, .62, .5, .35, .3, P.dark, {round:.02});                    // laptop
  box(2.2, .55, 0, 1.2, .8, .55, P.blue, {block:true}); box(2.2, .4, .55, 1.2, .25, 1.15, P.blue);
  sign(0, .9, 1.1, .04, 3.2, 1.1, 'OKR Q3 · KR 2.3.1', '#fff', P.dark, 0, 64, 768, 260);
  plant(5.8, .3);

  /* landing: same elevator shaft as tầng 1, the floor's name on the wall */
  box(10, 0, 0, 2.6, .08, 2.6, P.metalDark, {round:0, cast:false});
  const doorL = box(10.15, .08, 0, 1.15, .05, 2.35, P.metal, {round:0, hot:'elevator'});
  const doorR = box(11.3, .08, 0, 1.15, .05, 2.35, P.metal, {round:0, hot:'elevator'});
  sign(10.95, .08, 2.4, .7, .03, .16, '▲ 2', P.dark, P.yellow, 4, 90, 256, 64);
  box(12.75, .04, 1.05, .14, .04, .26, P.dark, {round:0});
  sign(7.6, .02, 1.6, 2.2, .04, .7, 'TẦNG 2 · JUNIOR', P.ink, P.yellow, 4, 80, 768, 200);
  box(7.3, 4.4, 0, .9, 1.4, .45, P.wood, {block:true}); box(7.3, 4.4, .45, .3, 1.4, .45, P.wood);   // bench by Vy's glass
  plant(13.2, 4.9, .8);

  /* pantry: counter with the coffee machine and the kettle, a fridge, one table with stools (people sit there to gossip) */
  box(14.6, .1, 0, 4.2, .75, .9, P.paper, {block:true, hot:'pantry'});
  box(14.55, .05, .9, 4.3, .85, .06, P.wood);
  box(15.0, .2, .96, .6, .5, .55, P.dark, {round:.04}); box(15.1, .62, 1.1, .4, .06, .12, P.red, {round:.02});   // coffee machine
  box(16.2, .25, .96, .3, .3, .35, P.metal, {round:.08});                                                        // kettle
  [[17.0, P.red], [17.35, P.yellow], [17.7, P.green]].forEach(([x, c]) => box(x, .3, .96, .22, .22, .26, c, {round:.05}));   // mugs
  // the fridge (Lily 13/12, "tủ đỏ xịn sò, dán nhiều sticker"): a red retro fridge, same footprint; freezer line, chrome handles, a small display, stickers on the front and the side
  box(19.4, .1, .06, .9, .8, 1.84, '#e63946', {block:true, round:.1}); box(19.45, .15, 0, .8, .7, .08, P.dark, {round:.02});   // body on a dark plinth
  box(19.42, .9, 1.3, .86, .015, .025, '#a8202c', {round:0, cast:false});                                                // freezer line
  [[19.52, .4, .25], [19.52, 1.4, .45]].forEach(([x, y, h]) => box(x, .9, y, .05, .06, h, '#e9edf2', {round:.02, material:mat('#e9edf2', {metalness:.7, roughness:.25})}));   // chrome handles
  box(19.95, .905, 1.45, .25, .01, .12, P.ink, {round:0, cast:false}); box(19.98, .91, 1.48, .1, .01, .06, LOOK.chair, {round:0, cast:false, material:mat('#7dffc8', {emissive:'#7dffc8', emissiveIntensity:1})});   // display
  // stickers: [x or z, y, w, h, colour] on the front (+z) and the side (+x)
  [[19.75, 1.65, .16, .16, P.yellow], [20.0, 1.72, .14, .1, '#7dffc8'], [19.65, 1.05, .2, .12, '#c7a2ff'], [19.95, .95, .14, .14, '#ffffff'], [20.05, 1.15, .12, .18, P.sky], [19.7, .55, .18, .14, '#ff9ac1'], [19.98, .7, .16, .12, P.green], [19.8, .3, .14, .1, '#ffc23d']]
    .forEach(([x, y, w, h, c]) => box(x, .905, y, w, .01, h, c, {round:0, cast:false}));
  [[.25, 1.6, .18, .16, '#ffffff'], [.55, 1.4, .16, .2, P.yellow], [.3, 1.05, .2, .14, '#7dffc8'], [.6, .8, .14, .14, '#c7a2ff'], [.35, .45, .18, .12, '#ff9ac1'], [.62, .3, .12, .16, P.sky]]
    .forEach(([z, y, w, h, c]) => box(20.305, .1 + z, y, .01, w, h, c, {round:0, cast:false}));
  box(19.6, .905, 1.25, .18, .012, .18, P.yellow, {round:0, cast:false});                                         // the sticky note, still there
  roundTable(17.6, 3.6, seats);
  plant(20.3, 5.2, .7);

  /* 1:1 booth: two chairs, a small table, a snake plant (cards-junior MO_1V1) */
  box(24.9, 2.4, 0, 1.4, .9, .7, P.wood, {block:true});
  officeChair(24.2, 2.85, -1, 'x'); officeChair(27.0, 2.85, 1, 'x');
  box(25.3, 2.6, .7, .5, .35, .04, P.paper, {round:0});
  box(27.2, .3, 0, .5, .5, .4, P.pot, {block:true});
  for (const [dx, h] of [[0, 1.2], [.15, 1.0], [.3, 1.3], [.1, .9]]) box(27.25 + dx, .45, .4, .08, .1, h, P.green, {round:.03});   // lưỡi hổ leaves

  /* khu Junior: your desk with Na's next to it (NA_DEN), Khoa and anh Tùng across, chị Hiền's empty desk, the front row */
  sign(0, 9.2, 1.6, .05, 4.6, .7, 'Ở ĐÂY NGƯỜI TA KHÔNG NHỜ, NGƯỜI TA GIAO', DECOR.sign[0], DECOR.sign[1], 0, 44, 1024, 160);
  desk(3.2, 10.5, 1, {mine:true}); desk(5.2, 10.5, 1);
  box(5.6, 10.6, .92, .2, .2, .22, '#ff8fb1', {round:.05});                 // Na's cup
  box(3.2, 10.4, 0, 4, .1, 1.35, C.partition, {round:.02, block:true});
  desk(3.2, 9.4, -1, {chair:false}); desk(5.2, 9.4, -1, {chair:false});
  desk(9.6, 10.5, 1); box(10.0, 10.65, .92, .35, .35, .4, P.red, {round:.1}); box(10.05, 10.7, 1.3, .25, .25, .2, P.yellow, {round:.08});   // chị Hiền's desk: flowers
  desk(1.0, 14.4, 1); box(2.6, 14.5, .92, .3, .3, .06, P.paper, {round:0});
  desk(4.4, 14.4, 1); box(6.0, 14.5, .92, .2, .2, .22, P.dark, {round:.05});
  desk(7.8, 14.4, 1); box(9.4, 14.5, .92, .25, .25, .25, P.yellow, {round:.04});
  desk(12.4, 14.4, 1); box(12.5, 14.5, .92, .5, .35, .08, P.red, {round:0}); // chị Thảo: the red file of biên bản
  box(15.6, 8.3, 0, 2.8, .5, 1.2, P.woodDark, {block:true});               // filing cabinets
  plant(19.0, 17.0, 1.1); plant(.4, 17.2, .8);                             // the big plant in the corner (anh Tùng's spot)

  /* stairwell: steps going down, a rail */
  for (let i = 0; i < 6; i++) box(24.2, 9.6 + i * .9, 0, 3.4, .9, .6 - i * .1, CEMENT[i % 2], {round:0, block:true});   // steps, lower towards the front
  box(24.05, 9.6, 0, .08, 5.4, 1.0, P.metalDark, {round:.02});
  box(22.6, 16.2, 0, 1.2, .5, .45, P.wood, {block:true});                  // a bench on the landing
  const underAdvent = decor(k);
  return {doors:[doorL, doorR], seats, underAdvent};
}

/* ---------- Cửa sổ, bảng đen, cây xanh, hoa, giá sách, góc tiếp khách, góc cạnh bàn bạn (Lily 13/12): only on free ground (walls, wall tops, corners, desk tops, dead corners);
   every path, seat and person stays where it was ---------- */
function decor(k){
  const L = DECOR;
  const {C, box, sign, mat, scene, blockers} = k;
  const put = (model, size, x, z, rot = 0, y = 0, block = false, opts = {}) => { const it = NT.placeItem(scene, mat, {id:model, model, size}, {x, z, rot}, opts); it.g.position.y += y; if (block) blockers.push(it.rect); return it; };
  const leaf = (x, y, z, r, c) => { const m = new T.Mesh(new T.IcosahedronGeometry(r, 0), mat(c)); m.position.set(x, y, z); m.castShadow = true; scene.add(m); };
  // windows on the back wall: daylight, sky-blue glass in white frames (vy's room, pantry, 1:1 booth)
  const sky = mat('#bfe9ff', {emissive:'#bfe9ff', emissiveIntensity:.35});
  const win = (x0, x1, y0 = 1.0, y1 = 2.6) => { box(x0, .26, y0, x1 - x0, .02, y1 - y0, null, {round:0, cast:false, material:sky});
    box(x0 - .06, .26, y0 - .06, x1 - x0 + .12, .05, .06, '#ffffff', {round:0, cast:false}); box(x0 - .06, .26, y1, x1 - x0 + .12, .05, .06, '#ffffff', {round:0, cast:false});
    for (let x = x0 - .06; x <= x1 + .01; x += (x1 - x0) / Math.round((x1 - x0) / 1.1)) box(x, .26, y0, .06, .05, y1 - y0, '#ffffff', {round:0, cast:false}); };
  win(1.0, 3.9); win(14.6, 16.8, 1.25); win(23.6, 27.6);
  // blackboard on the left wall of khu Junior, behind the front row (Lily 13/12: a board, not a moss wall): wooden frame, chalk title, chalk notes.
  // It is the floor's Bảng KPI (Lily 13/12): click it (or E) to read chị Vy's OKR lines of the week (van-phong.js kpiBoard)
  box(0, 14.1, .55, .05, 3.6, 1.9, C.wood, {round:0, cast:false, hot:'kpi'});
  sign(.02, 14.2, .65, .05, 3.4, 1.7, 'OKR TUẦN', L.board[0], L.board[1], 0, 56, 768, 384);
  [[14.5, 1.25, 2.4], [14.5, 1.05, 1.8], [14.5, .85, 2.1]].forEach(([z, y, w]) => box(.08, z, y, .02, w, .04, L.board[1], {round:0, cast:false}));   // chalk lines under the title
  // planters on the half walls: a trough on the top, low leaves (people behind stay visible)
  const trough = (x0, z, x1) => { box(x0 + .1, z - .17, 1.11, x1 - x0 - .2, .34, .2, L.pot, {round:.04});
    let i = 0; for (let x = x0 + .3; x < x1 - .2; x += .26, i++) { leaf(x, 1.4 + (i % 3) * .06, z + (i % 2 ? .07 : -.07), .19 + (i % 3) * .03, L.leaves[i % 3]);
      if (i % 4 === 1) leaf(x + .05, 1.68, z, .12, L.leaves[1]); } };
  trough(0, 8, 7); trough(13, 8, 20); trough(22, 8, W); trough(18, 6, 21);
  // tall plants in the corners
  put('cayLon', [.6, .6], .25, 8.3, 0, 0, true); put('cayLon', [.6, .6], 18.8, 8.25, 0, 0, true); put('cayLon', [.6, .6], 27.3, 16.9, 0, 0, true);
  // trailing plants on the back wall (landing, pantry). The pantry one hangs where Lịch Advent goes (ADVENT): van-phong.js hides it while the board is up (Lily 15/12)
  put('keCayRu', [1.2, .3], 12.7, .25); const pantryPlants = put('keCayRu', [1.2, .3], 17.6, .25);
  // beside your desk (Lily 13/12, "cạnh bàn main đỡ trống"): a low drawer cabinet with the printer on it, a tall plant, a rattan basket with a blanket (for the long afternoons)
  box(2.3, 10.55, 0, .8, .8, .68, C.woodDark, {block:true}); box(2.28, 10.53, .68, .84, .84, .04, C.wood, {round:0});
  [.18, .4].forEach(y => box(2.32, 11.35, y, .76, .01, .03, '#9aa3ad', {round:0, cast:false}));                    // drawer lines
  box(2.4, 10.65, .72, .6, .55, .26, '#eef1f4', {round:.04}); box(2.48, 10.62, .98, .44, .4, .03, P.dark, {round:.01});   // printer
  box(2.52, 11.1, .82, .36, .12, .02, P.paper, {round:0, cast:false});                                                     // a page coming out
  put('cayLon', [.6, .6], 1.5, 10.65, 0, 0, true);
  put('gioMay', [.5, .5], .7, 11.35, 0, 0, true);
  // a small plant on the desks of the front row and chị Thảo's
  [[1.1, 14.45], [7.9, 14.45]].forEach(([x, z]) => put('chauCayNho', [.3, .3], x, z, 0, .92));
  // flowers: on the front row's other desks, chị Vy's desk, the pantry counter, the 1:1 table; on the floor in chị Vy's corner and by the stairs bench
  const flower = (x, z, y, i, big = false) => { const it = put('chauHoa', [.4, .4], x, z, 0, y, false, {flower:L.flowers[i % L.flowers.length]});
    if (big) { it.g.scale.setScalar(1.6); blockers.push({x0:x - .12, z0:z - .12, x1:x + .52, z1:z + .52}); } };   // big: a floor pot, 1.6× (its footprint grows around its centre)
  flower(4.45, 14.4, .92, 0); flower(13.85, 14.4, .92, 1); flower(1.55, 1.85, .62, 3); flower(18.3, .15, .96, 2); flower(25.85, 2.5, .7, 0);
  flower(.2, 5.35, 0, 1, true); flower(24.0, 16.25, 0, 3, true);
  // bookshelves: chị Vy's back wall (where the window stops), khu Junior's left wall by the back corner
  put('keSach', [1.0, .35], 4.3, .25, 0, 0, true, {badges:2}); put('keSach', [1.0, .35], .05, 9.4, 1, 0, true, {badges:0});
  // a waiting corner on the landing, under the floor's name: a low table with a vase between two armchairs (off every path: the corner left of the elevator)
  put('banTra', [1.3, .9], 7.95, .35, 0, 0, true); flower(8.4, .55, .32, 0);
  put('gheBanh', [.75, .7], 7.15, .4, 1, 0, true, {color:C.chair, frame:C.woodDark}); put('gheBanh', [.75, .7], 9.35, .4, 3, 0, true, {color:C.chair, frame:C.woodDark});
  // a green island in the open front corner of khu Junior: a long planter, two tall plants (nobody walks there: the doors are at the back and the side)
  const ix = 16.8, iz = 16.7;   // its corner: far enough to the front and right that every walk across khu Junior keeps its line
  box(ix, iz, 0, 2.0, .9, .45, L.pot, {round:.05, block:true}); box(ix + .05, iz + .05, .45, 1.9, .8, .04, '#6b4a2f', {round:0, cast:false});
  for (let i = 0; i < 7; i++) leaf(ix + .25 + i * .26, .62 + (i % 2) * .12, iz + .25 + (i % 3) * .18, .2, L.leaves[i % 3]);
  put('cayLon', [.6, .6], ix + .05, iz + .15, 0, .45); put('cayLon', [.6, .6], ix + 1.35, iz + .15, 0, .45);
  // the floor's name in light (only the looks with a neon)
  { const g = mat(L.neon, {emissive:L.neon, emissiveIntensity:1.2});
    for (const [x, w, y, h] of [[7.5, 2.4, 1.52, .05], [7.5, 2.4, 2.36, .05], [7.5, .05, 1.52, .89], [9.85, .05, 1.52, .89]]) box(x, .03, y, w, .03, h, null, {round:0, cast:false, material:g}); }
  return [pantryPlants.g];   // what Lịch Advent covers: hidden while it hangs (build → underAdvent)
}

/* ---------- People ---------- */
export const NPCS = {
  vy:   {at:[2.8, 1.35],  rot:0,       look:Wd.NPC_LOOKS.vy},
  na:   {at:[6.2, 11.95], rot:Math.PI, look:Wd.NPC_LOOKS.na, present:(S, G) => G.naHere(S)},   // from day 5 until she leaves (du học)
  khoa: {at:[2.0, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.khoa},
  tung: {at:[5.4, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.tung},
  linh: {at:[8.8, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.linh},
  thao: {at:[13.4, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.thao},
  // only on the floor the morning their card calls them (runs:[] = a guest: up by elevator, waits, back down). Lily 13/12: chị Hiền quay lại showed a "!" with nobody under it
  hien:     {at:[10.6, 11.95], rot:Math.PI, look:Wd.NPC_LOOKS.hien, runs:[]},   // on maternity leave (HI1), back in HI2
  sep_tong: {at:[11.3, 1.6],   rot:0,       look:Wd.NPC_LOOKS.sep_tong, runs:[]}, // comes down to look (BB3)
};
export const PEOPLE = ['vy','na','khoa','tung','linh','thao','hien','sep_tong'];
// who wanders to the pantry (sits = Tám chuyện with them), or stands by the counter
export const WANDER = {ids:['khoa','tung','linh'], room:'pantry', stand:[16.2, 1.6]};
export const TO_3D = {};
// lines when you talk: cau-thoai-junior.json tang2 (Vy, Na, Khoa, Thảo); anh Tùng and chị Linh keep their tầng 1 lines (doc chưa có bản sửa)
export const TALK = 'tang2';
// the sign-in form of a new Junior run (no save yet): mo-dau.json's rows are the intern's
export const FORM_ROWS = [['Vị trí', 'Junior · Tầng 2'], ['Mức lương', 'Sẽ trao đổi sau'], ['Người hướng dẫn', 'Chị Vy (trưởng nhóm)']];
export const LINES = {tung: FLOOR1_LINES.tung, linh: FLOOR1_LINES.linh};
// pantry gossip: anh Tùng and chị Linh keep their tầng 1 stories; Khoa has none yet, so sitting with him uses his normal lines (van-phong.js openSheet)
export const GOSSIP = {tung: FLOOR1_GOSSIP.tung, linh: FLOOR1_GOSSIP.linh};

/* ---------- Hotspots ---------- */
export const HOT = {
  desk:     {at:[4.2,12.5],  tag:'Bàn của bạn', act:'Làm việc', eyebrow:'Khu Junior', title:'Bàn của bạn', text:'Bàn Junior đầu tiên của bạn, ngay cạnh bàn intern.'},
  vy:       {at:[2.8,4.2],   tag:'Chị Vy', eyebrow:'Trưởng nhóm', title:'Chị Vy, Trưởng nhóm', intro:'"Chị là Vy, trưởng nhóm. Cửa phòng chị luôn mở. Lịch của chị thì không, em đặt trước nhé."'},
  na:       {at:[6.9,12.8],  tag:'Na', eyebrow:'Intern của bạn', title:'Na, Intern'},
  khoa:     {at:[2.7,16.6],  tag:'Khoa', eyebrow:'Junior cùng đợt', title:'Khoa, Junior', intro:'"Tôi là Khoa, Junior, lên cùng đợt với bạn. Tôi lập sẵn file theo dõi rồi, bạn ở dòng 2. Dòng 1 là tôi."'},
  tung:     {at:[6.1,16.6],  tag:'Anh Tùng', eyebrow:'Junior', title:'Anh Tùng', meet:'Gặp lại ở tầng 2', intro:'"Ơ, lại ngồi gần nhau à? Anh lên Junior trước em ba tháng, nên giờ anh là Junior lâu năm."'},
  linh:     {at:[9.5,16.6],  tag:'Chị Linh', eyebrow:'Senior', title:'Chị Linh', meet:'Gặp lại ở tầng 2', intro:'"Em lên tầng 2 rồi à? Thế là phải có tiệc chào mừng. Quỹ thì em góp nhé."'},
  hien:     {at:[11.3,12.8], tag:'Chị Hiền', eyebrow:'Junior', title:'Chị Hiền', text:'"Chị về rồi đây. Để chị xem bàn chị còn không đã."'},
  sep_tong: {at:[11.3,2.4],  tag:'Sếp tổng', eyebrow:'Ban giám đốc', title:'Sếp tổng', text:'Sếp tổng gật đầu với bạn một cái, không nói gì thêm.'},
  thao:     {at:[14.1,16.6], tag:'Chị Thảo', eyebrow:'Nhân sự', title:'Chị Thảo, Nhân sự', intro:'"Chị là Thảo, Nhân sự. Em cười đẹp đấy. Chị chỉ nói vậy thôi, chưa ghi vào đâu."'},
  kpi:      {at:[0.8,13.6],  tag:'Bảng KPI', where:'Bảng KPI ở khu Junior', eyebrow:'Khu Junior · Bảng KPI', title:'Bảng KPI tuần', kpi:true},
  elevator: {at:[11.3,1.2],  tag:'Thang máy', act:'Đi thang máy', eyebrow:'Di chuyển giữa các tầng', title:'Thang máy', elevator:true},
  advent:   {at:[17.9,1.7],  advent:true, tag:'Lịch Advent', eyebrow:'Mùa lễ cuối năm · 1 đến 24/12', title:'Lịch Advent'},   // event Mùa lễ (su-kien.json advent): over the pantry counter
  pantry:   {at:[16.4,1.6],  tag:'Pantry', act:'Pha cà phê', eyebrow:'Pantry tầng 2', title:'Quầy pantry', text:'Máy pha cà phê, ấm siêu tốc và ba cái cốc không ai nhận là của mình.'},
  mot1:     {at:[25.6,4.4],  tag:'Buồng 1:1', act:'Ngồi thử', eyebrow:'Buồng 1:1', title:'Buồng 1:1', text:'Hai cái ghế, một cái bàn nhỏ, một chậu lưỡi hổ. Vách kính, nên ai đi ngang cũng thấy ai đang được gọi vào.'},
  cauthang: {at:[23.4,15.6], tag:'Cầu thang bộ', act:'Ngồi một lát', eyebrow:'Cầu thang bộ', title:'Cầu thang bộ tầng 2', text:'Bậc thứ ba hơi lạnh. Đèn hành lang hắt xuống, không ai đi thang bộ trừ người cần ngồi một mình.'},
  lock_junior:  {at:[8,7.3],    lock:'junior', tag:'Chưa mở', act:'Xem biển', eyebrow:'Khu Junior · tạm đóng', title:'Cửa khu Junior'},
  lock_vy:      {at:[7.6,3],    lock:'vy',     tag:'Chưa mở', act:'Xem biển', eyebrow:'Phòng chị Vy · tạm đóng', title:'Cửa phòng chị Vy'},
  lock_pantry:  {at:[17,6.7],   lock:'pantry', tag:'Chưa mở', act:'Xem biển', eyebrow:'Pantry · tạm đóng', title:'Cửa pantry'},
  lock_mot1:    {at:[25.5,6.7], lock:'mot1',   tag:'Chưa mở', act:'Xem biển', eyebrow:'Buồng 1:1 · tạm đóng', title:'Cửa buồng 1:1'},
};
export const ANCHOR = {kpi:[.1,1.0,15.4], advent:[17.85,2.55,.1], mot1:[25.6,1.6,2.9], cauthang:[23.2,1.4,16.4], desk:[4.2,2.0,10.7], elevator:[11.3,2.95,.1], pantry:[16.4,1.7,.5], lock_junior:[8,1.25,8], lock_vy:[7,1.25,3], lock_pantry:[17,1.25,6], lock_mot1:[25.5,1.25,6]};
// Lịch Advent (Mùa lễ cuối năm, Lily 14/12): on the pantry's back wall over the mugs, right of the window, facing the room (+z). van-phong.js builds it
export const ADVENT = {x:17.85, y:1.75, z:.06, rot:0};
// Tiệc tất niên (rules.look tat_nien, Lily 15/12, phương án C + nhiều hoa đào): the party is in the pantry (the Advent board's room);
// peach trees in the pantry, by the elevator, in khu Junior and on the stairs landing; lanterns over the pantry, the landing and the corridor
const TAT_NIEN = {area:{x0:14.2, x1:20.8, z0:.2, z1:5.8, back:.06}, banner:[15.9, 2.62, .14], scrolls:[14.45, 19.05], crackers:null, tables:[[17.6, 3.6]],
  peach:[[15.0, 4.9, .85], [20.4, 4.3, .8], [20.5, 2.5, .75], [13.5, .8, .85], [7.6, 5.3, .8], [.7, 8.7, .9], [19.3, 8.7, .9], [19.3, 13.0, .9], [27.3, 8.7, .8]], mai:[[16.0, 4.9, .75]],
  lanterns:[{x0:14.2, x1:20.8, z0:1.6, z1:5.8, rows:2, cols:3}, {x0:7.2, x1:13.8, z0:2.4, z1:5.6, rows:1, cols:2}], corridor:{z:7, x0:1.5, x1:27}};
export const LOOKS = {tat_nien: TN.look(TAT_NIEN)};
export const WAIT = {junior:[7.6, 12.9], vy:[4.6, 4.2], mot1:[25.6, 4.4], pantry:[16.8, 5.0], cauthang:[23.2, 11.0]}; // where a summoned person stands
export const HOME_ROOM = {vy:'vy', na:'junior', khoa:'junior', tung:'junior', linh:'junior', thao:'junior'};
export const ROOM_SPOT = {junior:'desk', vy:'vy', pantry:'pantry', mot1:'mot1', cauthang:'cauthang'};                // a card with no person opens here
export const HOT_PLACE = {desk:'junior', vy:'vy', na:'na'};                          // afternoon places (nhip-choi-junior.json actions[].place)
export const TASK_TAG = {desk:'Làm việc', vy:'1:1 với chị Vy', na:'Kèm Na'};
export const afternoonPlaces = (S, G) => 'Buổi chiều: chọn một việc ở ' + [!G.placeOffToday(S, 'junior') && 'bàn làm việc', G.naHere(S) && 'bàn Na', 'phòng chị Vy', 'pantry (người đang ngồi)', 'căng tin tầng 1'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' hoặc $1');

/* ---------- Staged events: named spots (cards stage), see ban-do-intern.js ---------- */
export const SPOTS = {
  mot1:    {name:'Buồng 1:1', player:{x:24.2, z:4.6, rot:Math.PI/2}, people:[{x:26.2, z:4.6, rot:-Math.PI/2}, {x:26.6, z:1.6, rot:-Math.PI/2}], focus:[25.5, 3], half:[5.5, 4.4], phoneShift:1.2, exit:[25.5, 7]},
  cauthang:{name:'Cầu thang bộ', player:{x:23.2, z:13.5, rot:Math.PI/2}, people:[{x:23.2, z:15, rot:0}], focus:[24.5, 13], half:[6, 5]},
  thang_may_noel:{name:'Trước thang máy', player:{x:11.3, z:4.5, rot:Math.PI}, crowd:true, focus:[12.2, 4.2], half:[5.2, 4.2], guest:[11.3, 2.7]},   // ông già Noel (Lily 16/12): the landing between chị Vy's room and the pantry
  junior:  {name:'Khu Junior', player:{x:4.2, z:12.5, rot:Math.PI}, crowd:true, focus:[6, 12.5], half:[8, 6]},
  // ending scenes (canh-ket-cuc.js)
  ket_cua_so: {name:'Góc cạnh cửa sổ', player:{x:1.0, z:13.4, rot:facing(1.0, 13.4, [4.2, 11.95])}, people:[{x:4.2, z:11.95, rot:Math.PI, sit:true, y:.53}], focus:[2.6, 13.2], half:[4.6, 3.8], phoneShift:1, anchor:[.06, .95, 15.5]},   // the window goes under the wall sign's end
  ket_pantry: {name:'Pantry', player:{x:16.0, z:4.7, rot:facing(16.0, 4.7, [16.2, 3.3])}, people:[{x:16.2, z:3.3, rot:facing(16.2, 3.3, [16.0, 4.7])}], focus:[16.6, 3.6], half:[4.4, 3.6], phoneShift:1},
  ket_cay_goc:{name:'Cái cây góc phòng', player:{x:18.2, z:17.4, rot:Math.PI/4}, people:[{x:15.8, z:15.0, rot:facing(15.8, 15.0, [18.2, 17.4])}, {x:16.6, z:12.8, rot:facing(16.6, 12.8, [18.2, 17.4])}], focus:[17.4, 15.8], half:[4.6, 3.8], phoneShift:1},   // you left of the plant (the camera sees both)
  thang_may:  {name:'Thang máy', focus:[9.8, -1.1], half:[1.9, 1.5], anchor:[11.3, 2.48, .105]},   // focus sits low: the screen is high on the wall
};
// the faint scene (burnout): who runs over
export const FAINT_PEOPLE = ['vy','na','khoa','thao'];
