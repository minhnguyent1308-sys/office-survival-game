// Bản đồ tầng 2 (khu Junior, phòng chị Vy, pantry, buồng 1:1, cầu thang bộ): phòng, đồ đạc, người, điểm bấm.
// Trang tang-junior.html gọi startOffice(F) với F là module này (van-phong.js). Cùng khung, cùng góc nhìn, cùng bảng màu với tầng 1;
// thang máy ở đúng chỗ của tầng 1 (cùng một trục thang). Luật ở engine.js, lá ở cards-junior.json, câu thoại ở cau-thoai-junior.json.
import * as Wd from './world.js';
import {LINES as FLOOR1_LINES, GOSSIP as FLOOR1_GOSSIP, facing} from './ban-do-intern.js';

const P = Wd.P;
export const id = 'junior', floorNo = '2', label = 'Tầng 2';
export const runs = ['junior'];
export const W = 28, D = 18; // same footprint as tầng 1
export const ROOMS = [
  {id:'vy',       name:'Phòng chị Vy',   x0:0,  z0:0, x1:7,  z1:6,  tiles:['#cfd9e8', '#c2cfe1']},
  {id:'pantry',   name:'Pantry',         x0:14, z0:0, x1:21, z1:6,  tiles:[P.tileA, P.tileB]},
  {id:'mot1',     name:'Buồng 1:1',      x0:23, z0:0, x1:W,  z1:6,  tiles:[P.floorA, P.floorB]},
  {id:'junior',   name:'Khu Junior',     x0:0,  z0:8, x1:20, z1:D,  tiles:[P.floorA, P.floorB]},
  {id:'cauthang', name:'Cầu thang bộ',   x0:22, z0:8, x1:W,  z1:D,  tiles:['#d9d4cc', '#cfc9bf']},
];
// rooms of tầng 1 that cards on this floor name (the elevator takes you there)
export const OTHER_ROOMS = {lobby:'sảnh tầng 1', canteen:'căng tin tầng 1'};
export const CENTER = [W/2, 8.5];
export const ARRIVE = {x:11.3, z:1.6, rot:0};
export const ELEV = [11.3, .7];

/* ---------- 3D: walls, rooms, furniture (world.js makeKit + makeOffice) ---------- */
export function build(k){
  const {mat, box, sign, plant, blockers, halfWall, glassWall, gate, desk, officeChair, roundTable} = k, seats = [];
  k.floorSlabs({W, D, rooms:ROOMS, slabs:[[7, 0, 14, 6], [21, 0, 23, 6], [0, 6, W, 8], [20, 8, 22, D], [22, 8, W, D], /* rooms that open later */ [0, 0, 7, 6], [14, 0, 21, 6], [23, 0, W, 6], [0, 8, 20, D]]});
  /* outer walls (cutaway: only the two far walls), split where a room opens later so a closed room's wall stays */
  box(-.25, -.25, 0, .25, D + .25, 3, P.wallL, {round:0, block:true});
  box(0, -.25, 0, W, .25, 3, P.wallB, {round:0, block:true, shell:true});
  box(-.25, -.25, 3, .25, D + .25, .08, P.trim, {round:0}); box(0, -.25, 3, W, .25, .08, P.trim, {round:0, shell:true});
  box(0, 0, 0, .04, D, .14, P.woodDark, {round:0, cast:false}); box(0, 0, 0, W, .04, .14, P.woodDark, {round:0, cast:false, shell:true});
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
  box(19.4, .1, 0, .9, .8, 1.9, P.metal, {block:true}); box(19.4, .9, 1.22, .9, .02, .03, P.metalDark, {round:0, cast:false});
  box(19.6, .92, .8, .18, .01, .18, P.yellow, {round:0, cast:false});                                            // sticky note on the fridge
  roundTable(17.6, 3.6, seats);
  plant(20.3, 5.2, .7);

  /* 1:1 booth: two chairs, a small table, a snake plant (cards-junior MO_1V1) */
  box(24.9, 2.4, 0, 1.4, .9, .7, P.wood, {block:true});
  officeChair(24.2, 2.85, -1, 'x'); officeChair(27.0, 2.85, 1, 'x');
  box(25.3, 2.6, .7, .5, .35, .04, P.paper, {round:0});
  box(27.2, .3, 0, .5, .5, .4, P.pot, {block:true});
  for (const [dx, h] of [[0, 1.2], [.15, 1.0], [.3, 1.3], [.1, .9]]) box(27.25 + dx, .45, .4, .08, .1, h, P.green, {round:.03});   // lưỡi hổ leaves

  /* khu Junior: your desk with Na's next to it (NA_DEN), Khoa and anh Tùng across, chị Hiền's empty desk, the front row */
  sign(0, 9.2, 1.6, .05, 4.6, .7, 'Ở ĐÂY NGƯỜI TA KHÔNG NHỜ, NGƯỜI TA GIAO', P.blue, '#fff', 0, 52, 1024, 160);
  desk(3.2, 10.5, 1, {mine:true}); desk(5.2, 10.5, 1);
  box(5.6, 10.6, .92, .2, .2, .22, '#ff8fb1', {round:.05});                 // Na's cup
  box(3.2, 10.4, 0, 4, .1, 1.35, P.partition, {round:.02, block:true});
  desk(3.2, 9.4, -1, {chair:false}); desk(5.2, 9.4, -1, {chair:false});
  desk(9.6, 10.5, 1); box(10.0, 10.65, .92, .35, .35, .4, P.red, {round:.1}); box(10.05, 10.7, 1.3, .25, .25, .2, P.yellow, {round:.08});   // chị Hiền's desk: flowers
  desk(1.0, 14.4, 1); box(2.6, 14.5, .92, .3, .3, .06, P.paper, {round:0});
  desk(4.4, 14.4, 1); box(6.0, 14.5, .92, .2, .2, .22, P.dark, {round:.05});
  desk(7.8, 14.4, 1); box(9.4, 14.5, .92, .25, .25, .25, P.yellow, {round:.04});
  desk(12.4, 14.4, 1); box(12.5, 14.5, .92, .5, .35, .08, P.red, {round:0}); // chị Thảo: the red file of biên bản
  box(15.6, 8.3, 0, 2.8, .5, 1.2, P.woodDark, {block:true});               // filing cabinets
  plant(19.0, 17.0, 1.1); plant(.4, 17.2, .8);                             // the big plant in the corner (anh Tùng's spot)

  /* stairwell: exit sign, steps going down, a rail */
  sign(22.05, 13.5, 1.9, .04, 1.6, .45, 'LỐI THOÁT HIỂM', P.green, '#fff', 0, 60, 640, 160);
  for (let i = 0; i < 6; i++) box(24.2, 9.6 + i * .9, 0, 3.4, .9, .6 - i * .1, i % 2 ? '#cfc9bf' : '#d9d4cc', {round:0, block:true});   // steps, lower towards the front
  box(24.05, 9.6, 0, .08, 5.4, 1.0, P.metalDark, {round:.02});
  box(22.6, 16.2, 0, 1.2, .5, .45, P.wood, {block:true});                  // a bench on the landing
  return {doors:[doorL, doorR], seats};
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
  elevator: {at:[11.3,1.2],  tag:'Thang máy', act:'Đi thang máy', eyebrow:'Di chuyển giữa các tầng', title:'Thang máy', elevator:true},
  pantry:   {at:[16.4,1.6],  tag:'Pantry', act:'Pha cà phê', eyebrow:'Pantry tầng 2', title:'Quầy pantry', text:'Máy pha cà phê, ấm siêu tốc và ba cái cốc không ai nhận là của mình.'},
  mot1:     {at:[25.6,4.4],  tag:'Buồng 1:1', act:'Ngồi thử', eyebrow:'Buồng 1:1', title:'Buồng 1:1', text:'Hai cái ghế, một cái bàn nhỏ, một chậu lưỡi hổ. Vách kính, nên ai đi ngang cũng thấy ai đang được gọi vào.'},
  cauthang: {at:[23.4,15.6], tag:'Cầu thang bộ', act:'Ngồi một lát', eyebrow:'Cầu thang bộ', title:'Cầu thang bộ tầng 2', text:'Bậc thứ ba hơi lạnh. Đèn hành lang hắt xuống, không ai đi thang bộ trừ người cần ngồi một mình.'},
  lock_junior:  {at:[8,7.3],    lock:'junior', tag:'Chưa mở', act:'Xem biển', eyebrow:'Khu Junior · tạm đóng', title:'Cửa khu Junior'},
  lock_vy:      {at:[7.6,3],    lock:'vy',     tag:'Chưa mở', act:'Xem biển', eyebrow:'Phòng chị Vy · tạm đóng', title:'Cửa phòng chị Vy'},
  lock_pantry:  {at:[17,6.7],   lock:'pantry', tag:'Chưa mở', act:'Xem biển', eyebrow:'Pantry · tạm đóng', title:'Cửa pantry'},
  lock_mot1:    {at:[25.5,6.7], lock:'mot1',   tag:'Chưa mở', act:'Xem biển', eyebrow:'Buồng 1:1 · tạm đóng', title:'Cửa buồng 1:1'},
};
export const ANCHOR = {mot1:[25.6,1.6,2.9], cauthang:[23.2,1.4,16.4], desk:[4.2,2.0,10.7], elevator:[11.3,2.95,.1], pantry:[16.4,1.7,.5], lock_junior:[8,1.25,8], lock_vy:[7,1.25,3], lock_pantry:[17,1.25,6], lock_mot1:[25.5,1.25,6]};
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
  junior:  {name:'Khu Junior', player:{x:4.2, z:12.5, rot:Math.PI}, crowd:true, focus:[6, 12.5], half:[8, 6]},
  // ending scenes (canh-ket-cuc.js)
  ket_cua_so: {name:'Góc cạnh cửa sổ', player:{x:1.0, z:13.4, rot:facing(1.0, 13.4, [4.2, 11.95])}, people:[{x:4.2, z:11.95, rot:Math.PI, sit:true, y:.53}], focus:[2.6, 13.2], half:[4.6, 3.8], phoneShift:1, anchor:[.06, .95, 15.5]},   // the window goes under the wall sign's end
  ket_pantry: {name:'Pantry', player:{x:16.0, z:4.7, rot:facing(16.0, 4.7, [16.2, 3.3])}, people:[{x:16.2, z:3.3, rot:facing(16.2, 3.3, [16.0, 4.7])}], focus:[16.6, 3.6], half:[4.4, 3.6], phoneShift:1},
  ket_cay_goc:{name:'Cái cây góc phòng', player:{x:18.2, z:17.4, rot:Math.PI/4}, people:[{x:15.8, z:15.0, rot:facing(15.8, 15.0, [18.2, 17.4])}, {x:16.6, z:12.8, rot:facing(16.6, 12.8, [18.2, 17.4])}], focus:[17.4, 15.8], half:[4.6, 3.8], phoneShift:1},   // you left of the plant (the camera sees both)
  thang_may:  {name:'Thang máy', focus:[9.8, -1.1], half:[1.9, 1.5], anchor:[11.3, 2.48, .105]},   // focus sits low: the screen is high on the wall
};
// the faint scene (burnout): who runs over
export const FAINT_PEOPLE = ['vy','na','khoa','thao'];
