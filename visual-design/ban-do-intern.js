// Bản đồ tầng 1 (sảnh, căng tin, phòng Intern, phòng sếp, phòng họp): phòng, đồ đạc, người, điểm bấm, câu thoại, cảnh dàn dựng.
// Trang tầng gọi startOffice(F) với F là module này (van-phong.js). Luật chơi ở engine.js, lá ở cards.json.
import * as T from 'three';
import * as Wd from './world.js';
import * as TN from './tat-nien.js';   // Tiệc tất niên's decor (rules.look tat_nien)

const P = Wd.P;
export const id = 'intern', floorNo = '1', label = 'Tầng 1';
export const runs = ['intern', 'junior'];   // runs that walk this floor: the Intern run, and a Junior run riding down (lunch with cô Ba, chị Mai at the lobby)
export const W = 28, D = 18; // floor size in tiles (x, z)
export const ROOMS = [
  {id:'boss',   name:'Phòng sếp',    x0:0,  z0:0, x1:7,  z1:6,  tiles:[P.carpet, '#a64842']},
  {id:'lobby',  name:'Sảnh',         x0:9,  z0:0, x1:18, z1:6,  tiles:[P.floorA, P.floorB]},
  {id:'intern', name:'Phòng Intern', x0:0,  z0:8, x1:12, z1:D,  tiles:[P.floorA, P.floorB]},
  {id:'canteen',name:'Căng tin',     x0:14, z0:8, x1:W,  z1:D,  tiles:[P.floorA, P.floorB]},
  {id:'meeting',name:'Phòng họp',    x0:18, z0:0, x1:W,  z1:6,  tiles:[P.floorA, P.floorB]},
];
// rooms of tầng 2 that a Junior run's cards name (the elevator takes you there)
export const OTHER_ROOMS = {junior:'khu Junior tầng 2', vy:'phòng chị Vy tầng 2', mot1:'buồng 1:1 tầng 2', pantry:'pantry tầng 2', cauthang:'cầu thang bộ tầng 2'};
export const CENTER = [W/2, 8.5];   // where the camera looks when you stand in the middle
export const ARRIVE = {x:11.3, z:1.6, rot:0};   // every new day starts just out of the elevator, facing the floor (Lily 15/11)
export const ELEV = [11.3, .7];                 // where people step out of the elevator

/* ---------- 3D: walls, rooms, furniture. k = world.js makeKit + makeOffice, bound to the page's scene ---------- */
export function build(k){
  const {mat, box, sign, plant, blockers, halfWall, glassWall, gate, desk, officeChair, roundTable} = k, seats = [];
  k.floorSlabs({W, D, rooms:ROOMS, slabs:[[0, 0, 14, D], [14, 0, 18, 8], [18, 6, W, 8], /* canteen, meeting room */ [14, 8, W, D], [18, 0, W, 6]]});
  /* ---------- Outer walls (cutaway: only the two far walls) ---------- */
  box(-.25, -.25, 0, .25, D + .25, 3, P.wallL, {round:0, block:true});
  box(0, -.25, 0, 18, .25, 3, P.wallB, {round:0, block:true}); box(18, -.25, 0, W-18, .25, 3, P.wallB, {round:0, block:true, shell:true}); // split at the meeting room
  box(-.25, -.25, 3, .25, D + .25, .08, P.trim, {round:0});
  box(0, -.25, 3, 18, .25, .08, P.trim, {round:0}); box(18, -.25, 3, W-18, .25, .08, P.trim, {round:0, shell:true});
  box(0, 0, 0, .04, D, .14, P.woodDark, {round:0, cast:false});
  box(0, 0, 0, 18, .04, .14, P.woodDark, {round:0, cast:false}); box(18, 0, 0, W-18, .04, .14, P.woodDark, {round:0, cast:false, shell:true});
  /* ---------- Room dividers: low walls keep every room visible from above ---------- */
  // boss room: glass, door on its right side (z 2..4)
  glassWall(6.95, 0, 7.05, 2); glassWall(6.95, 4, 7.05, 6.05); glassWall(0, 5.95, 7.05, 6.05);
  // lobby: door from corridor (z 2..4) and to the front corridor (x 14.5..16.5)
  halfWall(8.95, 0, 9.05, 2); halfWall(8.95, 4, 9.05, 6.05); halfWall(9, 5.95, 14.5, 6.05); halfWall(16.5, 5.95, 17.95, 6.05);
  // intern room: doors at x 7..9 (back) and z 11..13 (right)
  halfWall(0, 7.95, 7, 8.05); halfWall(9, 7.95, 12.05, 8.05); halfWall(11.95, 8, 12.05, 11); halfWall(11.95, 13, 12.05, D);
  // canteen: doors at x 16..18 (back) and z 11..13 (left)
  halfWall(13.95, 7.95, 16, 8.05); halfWall(18, 7.95, W, 8.05); halfWall(13.95, 8, 14.05, 11); halfWall(13.95, 13, 14.05, D);
  // meeting room: glass like the boss room (a closed room), door at x 26.4..28 from the corridor
  glassWall(17.95, 0, 18.05, 6.05); glassWall(18.05, 5.95, 26.4, 6.05);
  // rooms that open later (cards.json rooms + 'unlock' cards): a striped barrier blocks each door until then
  gate('canteen', 16, 7.92, 18, 8.08, 4); gate('canteen', 13.92, 11, 14.08, 13, 0); gate('meeting', 26.4, 5.92, 28, 6.08, 4);

  /* ---------- Boss room ---------- */
  sign(6.95, 2, 2.3, .1, 2, .4, 'TRƯỞNG PHÒNG', P.dark, '#fff', 0, 60, 640, 120);
  box(1.5, 1.8, 0, 2.6, 1.1, .62, P.woodDark, {block:true});   // 30 cm lower than a work desk so anh Tuấn's face shows (Lily 20/11)
  box(1.6, 1.95, .62, .9, .6, .05, P.gold);
  box(3.4, 2.1, .62, .22, .22, .26, P.gold, {round:.05});
  box(2.2, .55, 0, 1.2, .8, .55, P.leather, {block:true});
  box(2.2, .4, .55, 1.2, .25, 1.15, P.leather);
  box(0, 3.4, 0, .9, 1.8, .45, P.leather, {block:true});
  box(0, 3.4, .45, .3, 1.8, .45, P.leather);
  plant(5.8, .3);
  sign(0, .6, 1.2, .04, 1.6, .9, 'TẦM NHÌN 2030', '#fff', P.dark, 0, 54);

  /* ---------- Lobby ---------- */
  box(10, 0, 0, 2.6, .08, 2.6, P.metalDark, {round:0, cast:false});
  const doorL = box(10.15, .08, 0, 1.15, .05, 2.35, P.metal, {round:0, hot:'elevator'});
  const doorR = box(11.3, .08, 0, 1.15, .05, 2.35, P.metal, {round:0, hot:'elevator'});

  sign(10.95, .08, 2.4, .7, .03, .16, '▲ 1', P.dark, P.yellow, 4, 90, 256, 64);
  box(12.75, .04, 1.05, .14, .04, .26, P.dark, {round:0});
  sign(13.3, .02, 1.5, 4.5, .04, .9, 'TẬP ĐOÀN DEADLINE', P.ink, P.yellow, 4, 92, 1024, 180);
  box(14.0, 2.8, 0, 3.5, .8, .75, P.paper, {block:true, hot:'letan'});   // reception desk, low enough to see chị Mai's face (Lily 20/11)
  box(13.95, 2.75, .75, 3.6, .9, .07, P.wood);
  box(16.7, 3.1, .82, .2, .2, .12, P.gold, {round:.05});                // bell
  box(14.3, 2.95, .82, .5, .35, .04, P.paper, {round:0});                // guest book
  box(9.1, 4.1, 0, .9, 1.8, .45, P.blue, {block:true});                    // sofa against the left wall
  box(9.1, 4.1, .45, .3, 1.8, .45, P.blue);
  plant(9.4, .3); plant(17.3, .3, .8);

  /* ---------- Intern room ---------- */
  sign(0, 6.3, 1.1, .05, 1.5, 1.0, 'DEADLINE: HÔM QUA', '#ffffff', P.red, 0, 48);
  sign(0, 10, 1.7, .05, 4.4, .7, 'CHÚNG TA LÀ MỘT GIA ĐÌNH', P.red, '#fff', 0, 62, 1024, 160);
  box(5.4, 0, 1.9, .5, .06, .5, P.paper, {round:.05, cast:false}); // clock
  // intern pod, still next to the photocopier, but with room to walk around
  desk(3.2, 9.4, -1); desk(5.2, 9.4, -1);
  desk(3.2, 10.5, 1, {mine:true}); desk(5.2, 10.5, 1);
  box(3.2, 10.4, 0, 4, .1, 1.35, P.partition, {round:.02, block:true});
  box(.7, 9.0, 0, 1.2, 1.3, 1.05, P.metal, {block:true, hot:'copier'});
  box(.85, 9.1, 1.05, .7, .55, .05, P.red);
  box(1.9, 9.3, .62, .3, .8, .04, P.paper, {round:0});
  box(.7, 10.7, 0, .8, .6, .45, '#c9a46a', {block:true}); box(.75, 10.75, .45, .7, .5, .4, '#d8b67c');
  // senior desks: one row along the front, spaced apart
  desk(1.0, 14.4, 1); box(2.6, 14.5, .92, .25, .25, .25, P.pot, {round:.04});
  desk(4.4, 14.4, 1); box(6.0, 14.5, .92, .2, .2, .22, P.red, {round:.05});
  desk(7.8, 14.4, 1); box(7.9, 14.5, .92, .3, .3, .3, P.dark, {round:.04});
  plant(11.1, 8.4, .8); plant(11.1, 17.1, .8);
  // Bảng KPI (Lily 13/12): the week's list lives here, not on the HUD. Same wall and size as tầng 2's blackboard: a whiteboard in a wooden frame,
  // anh Tuấn's red marker title, his sticky notes. Click it (or E) to read the list (van-phong.js kpiBoard)
  box(0, 14.1, .55, .05, 3.6, 1.9, P.wood, {round:0, cast:false, hot:'kpi'});
  sign(.02, 14.2, .65, .05, 3.4, 1.7, 'KPI TUẦN', '#ffffff', P.red, 0, 60, 768, 384);
  [[14.5, 1.15], [15.1, 1.05], [15.7, 1.18], [16.3, 1.02], [16.9, 1.12]].forEach(([z, y], i) => box(.08, z, y, .02, .42, .42, i % 2 ? '#ffe08a' : P.yellow, {round:0, cast:false, hot:'kpi'}));

  /* ---------- Canteen ---------- */
  box(18.4, 8.95, 0, 3.2, .8, .65, P.paper, {block:true, hot:'chef'});   // counter, chef stands behind it, low enough to see cô Ba's face (Lily 20/11)
  box(18.35, 8.9, .65, 3.3, .9, .06, P.metal);
  [[18.6,P.red],[19.6,P.yellow],[20.6,P.green]].forEach(([x,c]) => box(x, 9.1, .71, .9, .6, .12, c, {round:.03}));
  box(18.5, 8.06, 1.1, .08, .06, 1.3, P.dark, {round:0}); box(21.4, 8.06, 1.1, .08, .06, 1.3, P.dark, {round:0});
  sign(18.4, 8.08, 1.6, 3.2, .05, .7, 'CƠM VĂN PHÒNG 35K', P.yellow, P.ink, 4, 66, 1024, 220);
  // two round tables, three stools each; stools double as seats for gossip
  roundTable(16.6, 12.2, seats); roundTable(19.4, 15.2, seats); roundTable(22.8, 12.2, seats); roundTable(25.6, 15.2, seats);
  box(22.4, 8.15, 0, .6, .6, 1.0, P.paper, {block:true, hot:'water'});
  box(22.5, 8.25, 1.0, .4, .4, .5, P.sky, {round:.08, material:mat(P.sky,{transparent:true, opacity:.85})});
  // fridge against the canteen's left wall, next to the plant, doors facing the camera
  box(14.1, 15.2, 0, .8, .85, 1.9, P.metal, {block:true});
  box(14.9, 15.25, 1.22, .02, .75, .03, P.metalDark, {round:0, cast:false}); // seam between freezer and fridge doors
  box(14.9, 15.3, 1.35, .04, .05, .35, P.dark, {round:.01}); box(14.9, 15.3, .55, .04, .05, .5, P.dark, {round:.01}); // handles
  box(14.9, 15.6, .8, .01, .18, .18, P.yellow, {round:0, cast:false}); // sticky note
  plant(14.4, 17.2, .8); plant(27.2, 17.2, .8); plant(27.2, 8.4, .8);
  // vending machine against the back wall, front panel facing the camera
  box(26.0, 8.1, 0, .9, .7, 1.9, P.red, {block:true}); box(26.1, 8.8, .8, .7, .02, .9, P.sky, {round:0, cast:false}); box(26.1, 8.8, .3, .7, .02, .2, P.dark, {round:0, cast:false});

  /* ---------- Meeting room ---------- */
  box(20.4, 2.2, .74, 6, 1.6, .07, P.woodDark, {round:.03});                  // long table
  box(20.7, 2.4, 0, 5.4, .12, .74, P.dark, {round:0}); box(20.7, 3.48, 0, 5.4, .12, .74, P.dark, {round:0});
  blockers.push({x0:20.4, z0:2.2, x1:26.4, z1:3.8});
  [21.0, 22.4, 23.8, 25.2].forEach(x => { officeChair(x + .3, 1.75, -1); officeChair(x + .3, 4.25, 1); });
  officeChair(26.95, 3, 1, 'x');                                               // head of the table, facing the screen
  [[21.1, 2.6], [23.3, 3.0], [24.9, 2.5]].forEach(([x, z]) => box(x, z, .81, .42, .32, .02, P.paper, {round:0, cast:false})); // printouts
  box(22.6, 2.85, .81, .3, .3, .06, P.dark, {round:.03});                      // conference phone
  box(18.1, 1.6, 0, .45, 2.8, .7, P.woodDark, {block:true});                   // low cabinet under the screen
  sign(18.15, 1.4, .85, .08, 3.2, 1.7, 'KPI QUÝ 4  ↗ 300%', P.dark, P.screen, 0, 64, 768, 400); // TV facing the table
  box(21.6, .02, .8, 2.6, .06, 1.3, P.paper, {round:0, cast:false});          // whiteboard on the back wall
  box(21.8, .08, 1.5, 1.6, .02, .04, P.red, {round:0, cast:false}); box(21.8, .08, 1.2, 1.1, .02, .04, P.blue, {round:0, cast:false});
  plant(27.3, .3, .8);

  return {doors:[doorL, doorR], seats};
}

/* ---------- People: one signature look each so the player can tell them apart without name tags ---------- */
export const NPCS = { // each person gets one signature look so the player can tell them apart without name tags
  boss:   {at:[2.8, 1.35],  rot:0,       look:Wd.NPC_LOOKS.tuan},
  hang:   {at:[2.0, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.hang},
  linh:   {at:[5.4, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.linh, runs:['intern']},   // moved up to tầng 2 with you
  minh:   {at:[8.8, 15.85], rot:Math.PI, look:Wd.NPC_LOOKS.minh},
  tung:   {at:[6.2, 11.95], rot:Math.PI, look:Wd.NPC_LOOKS.tung, runs:['intern']},
  chef:   {at:[20.0, 8.5],  rot:0,       look:{shirt:'#ffffff', pants:'#4a4a4a', chefHat:true, apron:true, style:'short', hair:'#6b6b6b', blush:true, scale:[1.08,1,1.08]}},
  letan:  {at:[15.75, 2.15], rot:0,      look:Wd.NPC_LOOKS.mai},
};
// tầng 1 in a Junior run (Lily 11/12): chị Linh and anh Tùng moved up, Phòng Intern is closed, so people of other departments fill the floor.
// Background only: no tag, no talk, no rule. seat: a canteen stool (index in build()'s seats) or a desk chair height; at/rot: standing
export const EXTRAS = {runs:['junior'], people:[
  {at:[2.0, 15.85], rot:Math.PI, sit:.53, look:{shirt:'#ffd8a8', pants:'#3a3f55', hair:'#2b1d16', style:'short', lanyard:true, blush:true}},           // the new interns, at chị Hằng's and anh Minh's old desks
  {at:[8.8, 15.85], rot:Math.PI, sit:.53, look:{shirt:'#d6f0c2', pants:'#2b2f3a', hair:'#5a3322', style:'ponytail', lanyard:true, clip:'#7a5cc2'}},
  {seat:0, look:{shirt:'#9fc5e8', pants:'#2b2f3a', hair:'#1f1a17', style:'spiky', glasses:'#222'}},                                         // coffee in the canteen
  {seat:2, look:{shirt:'#f4b6c2', pants:'#4a3b52', hair:'#3a2418', style:'long', blush:true}},
  {at:[22.7, 9.5], rot:Math.PI, look:{shirt:'#e8d5a3', pants:'#3a4660', hair:'#6b6b6b', style:'bald', tie:'#3d5a80'}},                         // at the water cooler
  {at:[13.6, 2.0], rot:.4, look:{shirt:'#c3b1e1', pants:'#2f3542', hair:'#2b1d16', style:'bob', scarf:'#e3b23c'}},                          // lobby, waiting for the elevator
]};
// tầng 1 in a Junior run: Phòng sếp and Phòng Intern stay closed, so anh Tuấn, chị Hằng and anh Minh wait for you in the canteen, by the right-hand wall
// (Sổ tay Junior "Về thăm tầng 1": talk to all three; before this they stood in the closed rooms and could not be reached)
export const RUN_AT = {junior:{
  boss: {at:[25.0, 10.4], rot:.5,  room:'canteen'},
  hang: {at:[26.4, 10.0], rot:-.3, room:'canteen'},
  minh: {at:[26.0, 11.5], rot:-1.6, room:'canteen'},
}};
export const CLIENT ={look:{shirt:'#30343f', pants:'#30343f', tie:P.yellow, hair:'#9a9a9a', style:'short', bag:true, sunglasses:true}, desk:[14.9, 4.3], sofa:[10.35, 5.0]}; // the random client: signs in, waits on the sofa
export const PEOPLE = ['boss','hang','linh','minh','tung','letan','client']; // no name tags over people
// seniors who wander: sometimes sit in the canteen (that opens gossip mode), or stand by the water cooler
export const WANDER = {ids:['hang','linh','minh','tung'], room:'canteen', stand:[22.7, 9.5]};
// cards name people by their story id; the 3D scene uses its own ids for three of them
export const TO_3D = {tuan:'boss', mai:'letan', coba:'chef'};

// what each person says when you talk to them; one line per click, no repeats until all have been heard
export const LINES = {
  hang: [
    '"Em mới vào à? Chị dặn một câu thôi: đừng bao giờ nói là em rảnh."',
    '"Chị ở đây tám năm, đổi bốn đời sếp rồi. Chỉ có cái máy photo là chưa đổi."',
    '"Việc nào sếp bảo là nhỏ thôi, em cứ nhân thời gian lên ba cho chắc."',
    '"Họp xong mà không ai ghi biên bản thì người ghi sẽ là em. Chị báo trước thế."',
    '"Lương à? Chị đã bảo rồi, chuyện gì cũng hỏi được trừ chuyện đó."',
    '"Đi làm đúng giờ không ai nhớ đâu. Về sớm năm phút thì cả phòng nhớ."',
    '"Em cứ gửi email cc sếp vào. Không để làm gì cả, để sau này có cái mà đối chiếu."',
    '"Hồi chị còn là intern, chị cũng tin là làm tốt thì sẽ được tăng lương."',
    '"Phòng mình có ba loại deadline: gấp, rất gấp, và hôm qua."',
    '"Em thấy cái cây góc phòng không? Nó sống lâu hơn ba đời intern rồi đấy."',
    '"Ai hỏi em có bận không thì đừng trả lời ngay. Hỏi lại xem việc gì đã."',
    '"Chị không khó tính đâu, chị chỉ nhớ dai thôi."',
    '"Báo cáo tháng này em làm nhé. Chị hướng dẫn rồi đấy, lúc em đi lấy nước ấy."',
    '"Đừng ngồi gần cửa phòng sếp. Ai đi ngang qua cũng tiện tay giao việc."',
    '"Em đọc kỹ quy trình nhé. Rồi làm theo cách mọi người vẫn làm, hơi khác quy trình một chút."',
    '"Thử việc có 40 ngày thôi mà. Chị thử việc ở đây tám năm rồi đây."',
    '"Ai khen em giỏi Excel thì cẩn thận, sắp có file nhờ đấy."',
    '"Chị nghỉ phép ba ngày, em trực điện thoại giúp chị nhé. Ai hỏi thì bảo chị đang họp."',
    '"Sếp mà bảo để anh xem, nghĩa là không đâu em."',
    '"Làm ở đây lâu em sẽ hiểu, im lặng cũng là một kỹ năng mềm."',
  ],
  linh: [
    '"Chiều nay sinh nhật sếp, em góp quỹ 200 nghìn nhé. À, em đi mua bánh luôn giúp chị."',
    '"Team building năm nay đi Vũng Tàu, thứ Bảy Chủ nhật. Không tính công em nhé."',
    '"Quỹ phòng còn 37 nghìn. Chị nghĩ tháng này mình sẽ có thêm vài sinh nhật bất ngờ."',
    '"Tiệc cuối năm phòng mình thiếu một tiết mục văn nghệ, và chị vừa đăng ký tên em."',
    '"Mai mặc áo đồng phục màu cam nhé, chụp ảnh đăng fanpage công ty."',
    '"Chị lập nhóm chat mới rồi, nhóm thứ mười hai của phòng. Nhóm này chỉ để bàn chuyện mua quà."',
    '"Ai cưới em cũng đi nhé. Phong bì thì em tự quyết, nhưng chị sẽ biết."',
    '"Phòng mình có truyền thống intern mới phải khao trà sữa. Truyền thống chị vừa nghĩ ra sáng nay."',
    '"Lịch họp 5 giờ 30 chiều thứ Sáu là chị đặt đấy. Tại chỉ giờ đó cả phòng mới rảnh."',
    '"Em điền form khảo sát mức độ hạnh phúc giúp chị. Ẩn danh, nhưng có ô ghi tên."',
    '"Bánh sinh nhật sếp em mua vị gì cũng được, miễn là sầu riêng."',
    '"Chị không bắt ép ai góp quỹ đâu. Chị chỉ ghi lại tên những ai chưa góp thôi."',
    '"Năm nay công ty có giải chạy bộ. Phòng mình cử người trẻ nhất, tức là em."',
    '"Trung thu này phòng mình làm lồng đèn thi với phòng bên. Em khéo tay không?"',
    '"Chị cần một người dẫn chương trình tiệc. Không cần hay, chỉ cần không dám từ chối."',
    '"Ảnh chụp chung em đứng hàng sau nhé. Hàng đầu là cho người có thâm niên."',
    '"Chị có danh sách sinh nhật cả phòng. Riêng sinh nhật em thì chị chưa kịp ghi."',
    '"Đợt từ thiện này mỗi người góp 100 nghìn. Ai góp nhiều hơn chị sẽ khen trong nhóm chat."',
    '"Tiệc tất niên có bốc thăm trúng thưởng. Giải đặc biệt là được nghỉ thêm một buổi chiều."',
    '"Mệt thì cứ nói với chị nhé. Chị sẽ tổ chức một buổi workshop chống kiệt sức, vào thứ Bảy."',
  ],
  minh: [
    '"File Excel này có 47 sheet, sheet nào cũng tên là final. Em tìm giúp anh bản đúng."',
    '"Anh đeo tai nghe không phải để nghe nhạc. Là để không ai hỏi anh có rảnh không."',
    '"Em đừng bấm nút đó... Thôi, bấm rồi thì anh ghi vào tài liệu bài học kinh nghiệm."',
    '"Máy em chậm à? Em thử tắt 37 tab Chrome đi xem sao."',
    '"Mật khẩu wifi là tên công ty viết hoa, thêm năm thành lập. Đừng nói ai là anh nói."',
    '"Anh viết macro tự động cái báo cáo đó rồi. Đừng kể với sếp, kể là sếp giao thêm việc."',
    '"Họp online em cứ tắt camera. Bật lên thì phải làm mặt như đang chú ý."',
    '"File để trên ổ chung, thư mục Mới, trong đó có thư mục Mới Nhất, trong đó nữa là Dùng Cái Này."',
    '"Lỗi này không phải do em. Nhưng người sửa thì là em."',
    '"Anh nói ít vì anh đã thấy hậu quả của việc nói nhiều trong cuộc họp."',
    '"Cái gì không có trong email thì coi như chưa từng được nói."',
    '"Ctrl Z cứu được file, nhưng không cứu được câu em vừa gửi vào nhóm chat."',
    '"Em biết VLOOKUP chưa? Biết rồi thì đừng để ai biết là em biết."',
    '"Máy in không kết nối à? Tắt đi bật lại. Không được thì gọi anh, anh cũng tắt đi bật lại."',
    '"Anh đang làm ba dự án, cả ba đều ưu tiên số một."',
    '"Đừng đặt tên file là final nhé. Cứ đặt là v1, rồi em sẽ thấy nó lên tới v23."',
    '"Em hỏi gì cũng được, nhưng nhắn tin nhé. Nói chuyện trực tiếp anh hơi ngại."',
    '"Hệ thống chấm công lại lỗi. Hôm nay ai cũng đi muộn, kể cả người đến lúc 7 giờ."',
    '"Anh từng đề xuất đổi phần mềm. Kết quả là anh được giao viết hướng dẫn cho phần mềm cũ."',
    '"Em cứ làm đi, sai đâu anh comment. Comment màu đỏ, cỡ chữ 14."',
  ],
  tung: [
    '"Anh mới lên Junior được hai tuần. Bí kíp của anh: họp thì cứ gật đầu, về chỗ rồi mới hỏi lại."',
    '"Lên Junior rồi anh mới biết, khác biệt duy nhất là có thêm intern để nhờ."',
    '"Em ăn trưa chưa? Xuống canteen sớm nhé, muộn là chỉ còn trứng kho."',
    '"Lúc thử việc anh cũng sợ lắm. Giờ hết thử việc rồi, anh vẫn sợ, nhưng có lương đầy đủ."',
    '"Bí kíp số hai: đi đâu cũng cầm theo một tập giấy. Nhìn sẽ giống đang bận."',
    '"Ai giao việc thì em ghi vào sổ. Cuối tuần mọi người sẽ quên, nhưng sổ thì không."',
    '"Anh Tuấn nhắn lúc 11 giờ đêm thì sáng mai hẵng trả lời. Trả lời ngay là thành thói quen đấy."',
    '"Em đừng lo, ai cũng từng gửi nhầm email cho cả công ty. Anh gửi hai lần."',
    '"Chị Linh hỏi em có rảnh cuối tuần không thì nói là em về quê nhé."',
    '"Anh có file tổng hợp mấy câu intern hay hỏi. Viết năm ngoái, chưa ai đọc."',
    '"Lúc nào bí thì cứ hỏi anh. Anh không biết đâu, nhưng mình cùng tra Google."',
    '"Bàn mình gần cửa sổ, nắng chiều hơi gắt. Bù lại được ngắm trời trong lúc chờ file tải."',
    '"Họp mà sếp hỏi em có ý kiến gì không, thì nói là em sẽ gửi lại qua email."',
    '"Anh đang tính học thạc sĩ. Nghe bảo lên Middle thì cần, hoặc ít nhất là cần nói là đang học."',
    '"Chiều thứ Sáu là lúc nguy hiểm nhất tuần. Việc gấp hay rơi vào đúng lúc đó."',
    '"Có cái ghế xoay hỏng ở góc phòng, ai ngồi cũng sẽ từ từ tụt xuống. Em tránh nhé."',
    '"Hôm nào được khen trong họp thì tối đó đừng vui quá, mai sẽ có việc mới."',
    '"Review cuối kỳ cứ viết là em học hỏi được rất nhiều. Câu đó an toàn nhất."',
    '"Em mang theo áo khoác nhé. Điều hòa phòng mình chỉnh theo nhiệt độ của anh Minh."',
    '"Cố lên nhé, 40 ngày qua nhanh lắm. Anh nói thế cho em vui thôi."',
  ],
  boss: [
    '"Em xem giúp anh file này nhé, không gấp đâu. Sáng thứ Hai anh cần."',
    '"Công ty mình như một gia đình. Nên lương cũng tính theo kiểu gia đình."',
    '"Anh thích nhân viên chủ động. Ví dụ như chủ động ở lại muộn."',
    '"Em có ý tưởng gì cứ nói. Anh sẽ lắng nghe, rồi mình làm theo ý anh."',
    '"Mục tiêu quý này tăng 30 phần trăm. Nhân sự giữ nguyên, tinh thần thì tăng gấp đôi."',
    '"Cửa phòng anh lúc nào cũng mở. Trừ lúc anh đang họp, tức là phần lớn thời gian."',
    '"Anh không quan tâm em làm mấy giờ, anh chỉ quan tâm kết quả. Và mấy giờ em về."',
    '"Tuần sau em thuyết trình cho cả phòng nhé. Chủ đề anh nghĩ ra rồi, sáng hôm đó anh gửi."',
    '"Ngày trước anh làm intern còn vất vả hơn nhiều. Em may mắn lắm đấy."',
    '"Mình không gọi là tăng ca. Mình gọi là cơ hội học hỏi ngoài giờ."',
    '"Thất bại là mẹ thành công. Nhưng em đừng thất bại nhiều quá nhé."',
    '"Em gửi anh bản tóm tắt nhé, một trang thôi. Anh không có thời gian đọc dài."',
    '"Bản tóm tắt em gửi hơi ngắn. Em bổ sung thêm chi tiết đi."',
    '"Chuyện tăng lương mình để sau kỳ đánh giá. Kỳ đánh giá thì mình để sau Tết."',
    '"Anh vừa đi học một khóa lãnh đạo. Từ giờ phòng mình họp đứng, cho nhanh."',
    '"Em đừng gọi anh là sếp, cứ gọi là anh. Nhưng việc thì vẫn làm như sếp giao."',
    '"Khách hàng luôn đúng. Khi khách hàng sai thì là do mình chưa hiểu ý khách."',
    '"Cuối tuần anh có nhắn em mấy việc, em không cần trả lời đâu. Thứ Hai làm xong là được."',
    '"Anh rất trân trọng sự cố gắng của em. Anh sẽ ghi nhận bằng một lời khen trong buổi họp."',
    '"Thử việc không phải để công ty thử em. Là để em thử xem mình chịu được bao lâu."',
  ],
  letan: [
    '"Em ký sổ giúp chị nhé. Khách của anh Tuấn hẹn 9 giờ, giờ anh ấy vẫn đang họp, em ra mời nước khách giúp chị được không?"',
    '"Hôm qua em đến lúc 8 giờ 07. Chị không nói gì đâu, chị chỉ ghi lại thôi."',
    '"Có bưu phẩm cho phòng em. Ghi gửi anh Tuấn, nhưng chắc là em mang lên rồi."',
    '"Thang máy số hai lại hỏng. Em đi thang bộ nhé, coi như tập thể dục miễn phí."',
    '"Ai đi muộn chị đều biết, ai về sớm chị cũng biết. Chị chỉ không biết lương của ai thôi."',
    '"Em ăn sáng chưa? Chị có bánh mì, nhưng phải nghe chị kể chuyện phòng kế toán."',
    '"Khách đến em cứ cười thật tươi. Chuyện khách đợi bao lâu thì để sếp lo."',
    '"Thẻ ra vào của em chưa làm xong. 40 ngày nữa mới có, đúng lúc em hết thử việc."',
    '"Điện thoại bàn này một ngày reo năm mươi lần. Bốn mươi lần là hỏi mật khẩu wifi."',
    '"Hôm nay sếp tổng ghé. Em xếp lại bàn ghế cho thẳng, đừng để ai thấy em rảnh."',
    '"Chị làm lễ tân năm năm rồi. Nhìn cách ai bấm thang máy là biết người đó đang trễ họp."',
    '"Có đặt trà sữa không em? Có thì nhớ đặt thêm một ly cho người ngồi ở sảnh."',
    '"Em mượn bút nhớ trả chị nhé. Cây bút này chị mượn phòng nhân sự từ năm ngoái."',
    '"Khách hỏi nhà vệ sinh thì chỉ bên trái. Khách hỏi giá dịch vụ thì chỉ lên tầng."',
    '"Chị chưa thấy ai bước ra từ phòng sếp mà mặt vui. Em cố làm người đầu tiên nhé."',
    '"Cuối tháng có diễn tập phòng cháy. Chị đã ghi tên em vào đội phản ứng nhanh."',
    '"Đồng hồ ở sảnh nhanh năm phút. Không ai chỉnh, vì nó giúp mọi người đi làm sớm."',
    '"Em nghe điện thoại giúp chị nhé, chị đi ăn trưa. Ai hỏi gì cứ nói là sẽ báo lại."',
    '"Hồ sơ của em chị để ở ngăn thứ ba. Ngăn đó toàn hồ sơ intern, năm nào cũng đầy."',
    '"Chị biết hết mọi chuyện trong tòa nhà này. Nhưng chị chỉ kể vào giờ ăn trưa."',
  ],
  chef: [
    '"Hôm nay có cá kho, thịt kho, trứng kho. Em chọn món kho nào?"',
    '"Ăn nhiều vào cho có sức, chiều nay sếp em họp ba tiếng đấy."',
    '"Canh hôm nay là canh rau. Rau gì thì cô cũng không chắc."',
    '"Ai đến sau 12 giờ 15 là chỉ còn cơm với nước mắm. Cô nói trước rồi nhé."',
    '"Em gầy quá. Cô thêm cho một muôi cơm, chuyện giảm cân để sau thử việc."',
    '"Cô nấu ở đây mười năm, nuôi lớn bao nhiêu lứa intern rồi đấy."',
    '"Thứ Sáu có món đặc biệt: những món còn lại từ thứ Hai đến thứ Năm."',
    '"Ăn từ từ thôi con. Việc thì lúc nào cũng có, cơm nóng thì không."',
    '"Anh Minh tuần nào cũng xin thêm trứng. Cô biết hết khẩu vị cả phòng em rồi."',
    '"Muốn ăn chay thì báo cô trước một tuần. Báo hôm nay thì cô cho em cơm trắng."',
    '"Đừng chê cơm căng tin nhé. Ra ngoài ăn vừa đắt, vừa phải đi bộ dưới nắng."',
    '"Cô không hiểu KPI là gì. Cô chỉ biết hết cơm là xong việc."',
    '"Hôm nay tráng miệng có chuối. Chuối hơi xanh, nhưng tinh thần thì chín."',
    '"Mấy đứa intern năm ngoái giờ lên Junior hết rồi, vẫn xuống ăn cơm cô. Em cũng sẽ thế."',
    '"Cô để phần em một miếng sườn. Đừng nói với ai nhé, nhất là phòng kế toán."',
    '"Ai cũng than bận không kịp ăn trưa. Đến chiều lại xuống hỏi còn gì ăn không."',
    '"Ăn cơm thì ngồi xuống ghế. Vừa ăn vừa đọc email là đau dạ dày đấy con."',
    '"Nồi canh này nấu từ sáng, ngọt lắm. Ngọt hơn lời hứa tăng lương."',
    '"Cô biết ai sắp nghỉ việc, vì họ bắt đầu ăn hết suất mà không than."',
    '"Mai cô nấu bún bò. Nhớ xuống sớm, bún bò hết còn nhanh hơn deadline đến."',
  ],
  client: [
    '"Chào em, anh có hẹn với sếp em lúc 9h. Giờ là 11h, chắc vẫn kịp nhỉ?"',
    '"Anh chỉ muốn sửa yêu cầu một chút thôi. Đổi hết từ đầu."',
    '"Bên em làm gấp giúp chị nhé, chiều nay chị cần. Ngân sách thì tuần sau mình bàn."',
    '"Logo to lên một chút, nhưng nhỏ lại một chút. Em hiểu ý anh mà."',
    '"Bên anh muốn thiết kế đơn giản, sang trọng, nổi bật, nhưng đừng nổi quá."',
    '"Em gửi anh báo giá nhé. Rồi giảm 30 phần trăm, vì anh là khách quen."',
    '"Anh không rành kỹ thuật, nhưng anh nghĩ cái này làm một buổi là xong."',
    '"Hợp đồng ký rồi, nhưng anh muốn thêm vài hạng mục nhỏ. Không tính thêm tiền nhé."',
    '"Anh gửi góp ý qua Zalo lúc nửa đêm rồi, em xem sớm giúp anh."',
    '"Màu xanh này hơi xanh quá. Em làm xanh hơn một chút nhưng bớt xanh đi."',
    '"Sếp anh chưa duyệt, nhưng em cứ làm trước đi, có gì mình sửa sau."',
    '"Bên khác làm cái này rẻ hơn một nửa. Anh không nhớ bên nào, nhưng rẻ lắm."',
    '"Anh ngồi chờ ở sảnh được không? Mười phút thôi, anh cũng đang trễ một cuộc họp khác."',
    '"Em là intern à? Tốt quá, thế thì có thời gian sửa cho anh nhiều bản."',
    '"Lần trước bên em làm tốt lắm. Nên lần này anh mong làm nhanh gấp đôi."',
    '"Anh thích phương án một. Nhưng em ghép thêm phần đẹp nhất của phương án hai và ba."',
    '"Wifi ở đây là gì em? Anh cần gửi gấp cái file 2 GB."',
    '"Thanh toán thì bên anh theo quy trình, khoảng 40 ngày. Bằng thời gian thử việc của em đấy."',
    '"Anh mang mẫu tham khảo đây. Em làm giống hệt, nhưng đừng để ai nhận ra là giống."',
    '"Chào em, anh đến sớm hơn giờ hẹn hai tiếng. Sếp em rảnh luôn chứ?"',
  ],
};
// canteen gossip: off-topic company scandals, each person has their own stories, picked at random
export const GOSSIP = {
  hang: [
    '"Em biết vì sao phòng mình không ai tên Phong không? Năm 2019 có anh Phong ôm cả danh sách khách hàng sang đối thủ. Từ đó sếp nghe tên Phong là nhíu mày."',
    '"Chị Hương kế toán với anh Đạt kinh doanh cãi nhau giữa họp vì tờ hóa đơn 50 nghìn. Ba tháng sau hai người cưới. Giờ ly hôn rồi, mà vẫn ngồi chung một tầng."',
    '"Giải Nhân viên xuất sắc năm ngoái ấy, người nhận là cháu của phó giám đốc. Cả năm chị thấy cậu ta đi làm đúng bốn lần."',
    '"Đợt cắt giảm năm 2020, sếp tổng hứa không ai mất việc. Tuần sau mất luôn nửa phòng marketing. Đến giờ phòng đó vẫn không ai dám tin lời hứa nào."',
    '"Phòng anh Tuấn trước là phòng của chị Loan. Chị ấy nghỉ ngang, để lại lá thư dài ba trang. Chị đọc rồi, chỉ nói được là trang hai rất gắt."',
    '"Năm ngoái két sắt phòng tài chính mất 30 triệu, đúng hôm đó camera lại hỏng. Ai cũng biết là ai, chỉ là không ai dám nói."',
    '"Anh Tuấn lên Trưởng phòng là nhờ một bài thuyết trình. Bài đó do chị Loan làm. Thôi, chị không nói gì đâu nhé."',
    '"Hồi trước có một intern dám hỏi chuyện lương ngay trong buổi họp toàn công ty. Hôm sau bạn ấy vẫn đi làm, nhưng bàn đã bị chuyển xuống kho."',
    '"Phòng nhân sự từng gửi nhầm bảng lương cả công ty vào nhóm chat chung. Thu hồi sau đúng hai phút, nhưng hai phút đó đủ để ba người nộp đơn nghỉ."',
    '"Sếp tổng có hai cái điện thoại. Một cái để làm việc, một cái không ai biết để làm gì. Cái thứ hai mà reo là ông ấy ra tận ban công nghe."',
  ],
  linh: [
    '"Tiệc tất niên năm ngoái anh trưởng phòng kinh doanh say, lên sân khấu tỏ tình với chị lễ tân. Vợ anh ấy ngồi ngay bàn số ba."',
    '"Quỹ team building năm kia mất 20 triệu. Người giữ quỹ bảo là chuột gặm. Chuột gặm đúng 20 triệu, không lẻ một đồng."',
    '"Chị Ngọc thiết kế với anh Hải IT đang hẹn hò bí mật. Bí mật đến mức cả tòa nhà biết, chỉ hai người đó tưởng không ai biết."',
    '"Sinh nhật sếp năm ngoái có người tặng cái đồng hồ 15 triệu. Ba tháng sau người đó lên chức. Năm nay chị thấy cả phòng đang tìm hiểu giá đồng hồ."',
    '"Phòng kế toán với phòng kinh doanh không bao giờ đi chung thang máy. Từ vụ tranh nhau cái bàn cạnh sân khấu ở tiệc tất niên, đến nay là năm năm rồi."',
    '"Ảnh team building đăng fanpage có một người bị cắt khỏi khung hình. Hôm sau người đó nộp đơn nghỉ. Chị đoán không chỉ vì cái ảnh đâu."',
    '"Có người gửi hoa ẩn danh cho chị Mai lễ tân suốt ba tuần liền. Camera cho thấy người đặt hoa đi ra từ phòng giám đốc."',
    '"Đợt bình chọn Nhân viên được yêu thích, có người tạo 40 email để tự bầu cho mình. Bị lộ vì cả 40 email đều tên là mình yêu mình."',
    '"Tiệc chia tay anh Bảo tuần trước cả phòng khóc. Hôm sau anh ấy quay lại làm, vì công ty mới đã tuyển người khác. Giờ không ai dám nhìn mặt nhau."',
    '"Phòng nhân sự đang âm thầm tuyển một Trưởng phòng mới cho phòng mình. Đừng hỏi chị vì sao. Nhưng chị đã đặt sẵn bánh chia tay rồi."',
  ],
  minh: [
    '"Anh quản lý hệ thống email, anh không đọc thư của ai cả. Nhưng có người gửi CV cho ba công ty khác bằng máy công ty, và người đó ngồi phòng sếp."',
    '"Server sập hôm thứ Sáu không phải do lỗi. Có người cắm ấm siêu tốc vào ổ điện phòng máy. Anh có ảnh, anh đang giữ để dùng lúc cần."',
    '"Có người xóa nguyên thư mục dự án của phòng bên rồi bảo là do virus. Lịch sử hệ thống ghi rõ ràng, con virus đó có tài khoản đăng nhập hẳn hoi."',
    '"Tháng trước có người bên kinh doanh nhờ anh khôi phục tin nhắn đã xóa. Khôi phục xong thì người đó xin nghỉ luôn. Anh không xem nội dung đâu. Chỉ hơi hơi thôi."',
    '"Phần mềm chấm công có nút sửa giờ vào. Chỉ ba người có quyền, và một trong ba người đó chưa từng đi muộn trên hệ thống, dù anh thấy họ đến lúc 10 giờ."',
    '"Camera hành lang tầng 3 không hỏng đâu, là có người xin tắt. Từ đó tầng 3 có rất nhiều cuộc họp kín lúc 7 giờ tối."',
    '"Laptop sếp tổng gửi đi sửa, tiệm trả về kèm một thư mục tên Kế hoạch B. Anh không mở. Nhưng anh nhớ tên các file bên trong là tên các phòng ban."',
    '"Có người dùng máy in màu in 500 tấm thiệp cưới. Máy in lưu lại tên người in. Thiệp mời cả công ty, trừ đúng phòng mình."',
    '"Anh từng phát hiện có người dùng tài khoản của một intern cũ để vào hệ thống. Intern đó nghỉ hai năm rồi. Đến giờ anh vẫn chưa tìm ra là ai."',
    '"Wifi đổi mật khẩu hôm qua vì có người phòng bên dùng mạng công ty chơi chứng khoán. Lỗ 200 triệu, nên giờ cả tòa nhà cũng bị phạt lây."',
  ],
  tung: [
    '"Hôm qua anh đi vệ sinh, nghe sếp Tuấn gọi điện bảo đợt này phải cắt hai người. Anh đếm rồi, phòng mình đúng hai người đang thử việc."',
    '"Nghe đồn chị Linh giữ quỹ phòng xong thì có cái túi mới ngay trong tuần. Anh không nói gì đâu, anh chỉ thấy cái túi đẹp lắm."',
    '"Người ngồi bàn em trước đây là một intern rất giỏi. Bạn ấy làm hộ báo cáo cho một senior suốt cả đợt thử việc, senior đó được thưởng, còn bạn ấy thì trượt thử việc."',
    '"Có tin công ty sắp sáp nhập với đối thủ. Anh không biết thật không, nhưng sáng nay anh thấy sếp tổng ngồi ăn phở với giám đốc bên đó."',
    '"Anh Minh không bao giờ đi tiệc công ty. Có người bảo hồi xưa anh ấy say, gửi thư chửi sếp cũ vào email toàn công ty. Không ai xác nhận, mà cũng không ai phủ nhận."',
    '"Hôm trước anh lỡ nghe chị Hằng nói chuyện điện thoại. Chị ấy đang đi phỏng vấn công ty khác, lần thứ ba trong năm nay rồi."',
    '"Hồi anh mới vào, có một anh nổi nóng đá cái máy photo, vỡ luôn khay giấy. Bị trừ lương ba tháng. Đến giờ cái máy vẫn kẹt giấy, chắc nó còn thù."',
    '"Chị Mai lễ tân biết lương cả công ty. Chị ấy không nói, nhưng nhìn cách chị chào từng người là anh đoán được ai lương cao."',
    '"Phòng mình có một nhóm chat riêng không có sếp. Và anh nghi trong đó còn một nhóm nhỏ hơn, không có anh."',
    '"Đợt rồi có thư nặc danh tố sếp lên ban giám đốc. Ai cũng nghi anh Minh, vì cái thư được căn lề quá đẹp."',
  ],
};

/* ---------- Hotspots: where the player stands + what they read ---------- */
// Lịch Advent (Mùa lễ cuối năm, Lily 14/12): the board hangs on the lobby's left wall over the sofa, facing the room (+x). van-phong.js builds it
export const ADVENT = {x:9.08, y:1.75, z:5.0, rot:Math.PI / 2};
export const WELL = [10.05, 2.35];   // Giếng thần well: lobby, back left corner between the plant and the sofa (shown on that day only, see dayLook)
export const HOT = {
  desk:     {at:[4.2,12.5],  runs:['intern'], tag:'Bàn của bạn', act:'Làm task', eyebrow:'Hoạt động: làm task', title:'Bàn intern', text:'Màn hình hiện 47 email chưa đọc. Tờ note vàng dán trên màn hình ghi: "Em ơi làm giúp chị file này nhé ❤".'},
  kpi:      {at:[0.8,13.6],  runs:['intern'], tag:'Bảng KPI', where:'Bảng KPI ở phòng Intern', eyebrow:'Phòng Intern · Bảng KPI', title:'Bảng KPI tuần', kpi:true},
  copier:   {at:[1.3,11.8],  runs:['intern'], tag:'Máy photo', act:'Sửa máy photo', eyebrow:'Sự kiện ngẫu nhiên', title:'Máy photo kẹt giấy', text:'Máy báo kẹt giấy lần thứ ba trong ngày. Theo truyền thống của phòng, người sửa luôn là intern.'},
  hang:     {at:[2.7,16.6],  tag:'Chị Hằng', eyebrow:'Senior', title:'Chị Hằng, Senior', intro:'"Chị là Hằng, Senior. Chị ở phòng này lâu nhất, có gì cứ hỏi chị, trừ chuyện lương."'},
  linh:     {at:[6.1,16.6],  tag:'Chị Linh', eyebrow:'Senior', title:'Chị Linh, Senior', intro:'"Chị là Linh, Senior, kiêm lo sự kiện nội bộ. Nên sinh nhật ai em cũng sẽ phải góp quỹ nhé."'},
  minh:     {at:[9.5,16.6],  tag:'Anh Minh', eyebrow:'Senior', title:'Anh Minh, Senior', intro:'"Anh là Minh, Senior. Anh đeo tai nghe cả ngày, nhưng thật ra không bật nhạc đâu."'},
  tung:     {at:[6.9,12.8],  tag:'Anh Tùng', eyebrow:'Junior · ngồi cạnh bạn', title:'Anh Tùng, Junior', intro:'"Anh là Tùng, Junior, mới lên chức được hai tuần. Mình ngồi cạnh nhau, có gì giúp nhau nhé."'},
  boss:     {at:[2.8,4.2],   tag:'Sếp', eyebrow:'Trưởng phòng', title:'Anh Tuấn, Trưởng phòng', intro:'"{ten} hả? Anh là Tuấn, Trưởng phòng. Anh tin em sẽ làm tốt, vì anh đã giao hơi nhiều việc."'},
  elevator: {at:[11.3,1.2],  tag:'Thang máy', act:'Đi thang máy', eyebrow:'Di chuyển giữa các tầng', title:'Thang máy', elevator:true},
  letan:    {at:[15.75,4.3], tag:'Chị Mai lễ tân', eyebrow:'Lễ tân', title:'Chị Mai, lễ tân', intro:'"Chị là Mai, lễ tân. Ai ra vào tòa nhà chị đều biết, kể cả giờ em đi làm muộn."'},
  chef:     {at:[20.0,10.4],  tag:'Quầy cơm', act:'Ăn trưa', later:'Quầy cơm · hoạt động: ăn trưa', eyebrow:'Quầy cơm · hoạt động: ăn trưa', title:'Cô Ba, đầu bếp', intro:'"Cô là cô Ba, đầu bếp căng tin. Cơm ngon hay không thì tùy, nhưng phải ăn đúng giờ."'},
  water:    {at:[22.7,9.5], tag:'Cây nước', act:'Uống nước', eyebrow:'Hoạt động: trốn đi uống nước', title:'Cây nước', text:'Ra lấy nước lần thứ năm trong buổi sáng. Không ai biết, trừ camera.'},
  lock_canteen:  {at:[17,7.3],   lock:'canteen', tag:'Chưa mở', act:'Xem biển', eyebrow:'Căng tin · tạm đóng', title:'Biển dán trên cửa căng tin'},
  lock_canteen2: {at:[13.3,12],  lock:'canteen', tag:'Chưa mở', act:'Xem biển', eyebrow:'Căng tin · tạm đóng', title:'Biển dán trên cửa căng tin'},
  lock_meeting:  {at:[27.2,6.7], lock:'meeting', tag:'Chưa mở', act:'Xem biển', eyebrow:'Phòng họp · tạm đóng', title:'Biển dán trên cửa phòng họp'},
  advent:   {at:[10.8,4.9],  advent:true, tag:'Lịch Advent', eyebrow:'Mùa lễ cuối năm · 1 đến 24/12', title:'Lịch Advent'},   // event Mùa lễ (su-kien.json advent): over the sofa
  well:     {at:[11.4,4.0],  look:'gieng_than', tag:'Giếng thần', act:'Xem giếng', eyebrow:'Event Giếng thần · năm 2005', title:'Giếng thần kho hồ sơ', guide:true},
  client:   {at:[0,0],       tag:'Khách hàng', eyebrow:'Nhân vật ngẫu nhiên', title:'Khách hàng', dynamic:true, intro:'"Chào em, anh là khách hàng bên đối tác."'},
};
export const ANCHOR = {kpi:[.1,1.0,15.4], advent:[9.1,2.35,5.0], well:[WELL[0],1.7,WELL[1]], desk:[4.2,2.0,10.7], copier:[1.3,1.6,9.6], elevator:[11.3,2.95,.1], water:[22.7,1.9,8.45], lock_canteen:[17,1.25,8], lock_canteen2:[14,1.25,12], lock_meeting:[27.2,1.25,6]};
export const WAIT = {intern:[9.8, 12.9], lobby:[12.8, 4.6], canteen:[17.6, 10.2], boss:[4.6, 4.2], meeting:[27.3, 4.6]}; // where a summoned person stands
export const HOME_ROOM = {boss:'boss', letan:'lobby', chef:'canteen', hang:'intern', linh:'intern', minh:'intern', tung:'intern'};
export const ROOM_SPOT = {canteen:'chef', lobby:'letan', boss:'boss', intern:'desk'};        // a card with no person opens here
export const HOT_PLACE = {desk:'desk', chef:'canteen', boss:'boss', letan:'lobby'};          // afternoon places in the 3D world
export const TASK_TAG = {desk:'Làm việc', chef:'Ăn trưa · tám', boss:'Báo cáo sếp', letan:'Giúp chị Mai'};
// afternoon hint: which places offer today's free action
export const afternoonPlaces = (S, G) => G.floorOf(S) !== 'intern' ? 'Buổi chiều: ăn trưa với cô Ba ở căng tin, hoặc đi thang máy lên tầng 2 làm việc'   // a Junior run downstairs: the canteen is its only afternoon place here
  : 'Buổi chiều: chọn một việc ở ' + [!G.placeOffToday(S, 'desk') && 'bàn làm việc', G.roomOpen(S, 'canteen') && 'căng tin', 'phòng sếp', 'sảnh'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' hoặc $1');


/* ---------- Staged events (cards stage, Lily 15/11) ---------- */
// Named spots on this map (stage.spot). Each says where you stand and where the people listed in stage.people go:
// people: one place per person in order · lead: anh Tuấn's place · seats: chairs, in order (a number = a canteen stool) · crowd: a ring around you · keep: stays where they are.
// meeting.exit: where you stand after a meeting-room scene (the corridor by its door).
// day 40: anh Tuấn and the player stand at the head of the meeting room by the screen, the others sit (back row first, the camera sees it best)
const VERDICT_FRONT = {boss:[19.4, 2.45], player:[19.4, 3.55]};                  // head of the room, by the TV
const VERDICT_SEATS = [[21.3, 1.75], [22.7, 1.75], [24.1, 1.75], [25.5, 1.75], [26.95, 3], [21.3, 4.25], [22.7, 4.25]]; // back row first (the camera sees it best)
const VERDICT_LOOK = [19.4, 3];
export const facing = (x, z, [tx, tz]) => Math.atan2(tx - x, tz - z);   // the rotation that turns someone at x, z towards a point (tầng 2 uses it too)
export const SPOTS = {
  meeting:         {name:'Phòng họp', player:{x:VERDICT_FRONT.player[0], z:VERDICT_FRONT.player[1], rot:Math.PI/2}, lead:{x:VERDICT_FRONT.boss[0], z:VERDICT_FRONT.boss[1], rot:Math.PI/2},
                    seats:VERDICT_SEATS.map(([x, z]) => ({x, z, rot:facing(x, z, VERDICT_LOOK), sit:true})), focus:[22.8, 3.1], half:[6, 5.6], phoneShift:1.4, exit:[27.2, 7.2]},
  elevator:        {name:'Trước thang máy', player:{x:10.7, z:1.8, rot:Math.PI/2}, people:[{x:11.8, z:1.8, rot:-Math.PI/2}], focus:[11.3, 2.4], half:[6.4, 5]},
  copier:          {name:'Máy photo, phòng Intern', player:{x:1.4, z:11.2, rot:Math.PI}, people:[{x:2.5, z:11.4, rot:-Math.PI*.7}], focus:[2.4, 11], half:[6.4, 5]},
  lobby_crowd:     {name:'Sảnh', player:{x:13.2, z:3.6, rot:0}, crowd:true, focus:[13.4, 3.6], half:[7, 5.4]},
  sanh_noel:       {name:'Sảnh', player:{x:12.2, z:4.9, rot:Math.PI}, crowd:true, focus:[13.1, 4.6], half:[5.2, 4.2], guest:[12.2, 3.0]},   // ông già Noel (Lily 16/12): guest = where a stage.visitor stops, in the open between the elevator and the sofa
  canteen_tables:  {name:'Căng tin', player:{seat:4, y:.45}, seats:[6, 7, 8, 3].map(k => ({seat:k, y:.45})), focus:[21, 12.6], half:[8.2, 6.4], phoneShift:1.2},
  boss_room:       {name:'Phòng sếp', player:{x:4.9, z:4.3, rot:-Math.PI/2}, people:[{x:3.7, z:4.3, rot:Math.PI/2}], focus:[3.8, 3.4], half:[6.4, 5]},
  canteen_counter: {name:'Quầy cơm cô Ba', player:{x:20, z:10.5, rot:Math.PI}, people:[{keep:true}], focus:[20, 10], half:[6.4, 5]},
  // ending scenes (canh-ket-cuc.js): where each ending happens. Explicit places, not keep: after the day-40 meeting chị Mai is still in the meeting room
  ket_canteen:     {name:'Căng tin', player:{x:20, z:10.6, rot:Math.PI}, people:[{x:20, z:8.5, rot:0}, {x:22.2, z:10.3, rot:facing(22.2, 10.3, [20, 10.6])}], focus:[20.5, 10.2], half:[4.6, 3.8], phoneShift:1},
  ket_cua_sep:     {name:'Cửa phòng anh Tuấn', player:{x:8.2, z:1.9, rot:facing(8.2, 1.9, [7.6, 2.8])}, lead:{x:5.6, z:3.0, rot:Math.PI/2}, people:[{x:7.6, z:2.8, rot:-Math.PI/2}], focus:[6.8, 3.1], half:[4.6, 3.8], phoneShift:1},
  ket_le_tan:      {name:'Quầy lễ tân', player:{x:13.8, z:4.3, rot:facing(13.8, 4.3, [15.75, 2.15])}, people:[{x:15.75, z:2.15, rot:0}], focus:[15, 3], half:[4.4, 3.6], phoneShift:1},   // in front of the desk, a little to the side: both faces show
  ket_ra_sanh:     {name:'Sảnh', player:{x:11.0, z:2.3, rot:facing(11.0, 2.3, [9.7, .6])}, people:[], focus:[10.8, 2.2], half:[4.2, 3.4], phoneShift:1},   // by the elevator, looking at the plant in the corner
  // ending scenes of a Junior run, played down here (danh-gia-junior.json canh.tang "1")
  ket_poster:      {name:'Sảnh tầng 1', player:{x:14.2, z:3.3, rot:facing(14.2, 3.3, [11.6, 3.2])}, people:[{x:10.2, z:2.6, rot:facing(10.2, 2.6, [11.6, 3.2])}, {x:12.6, z:2.5, rot:Math.PI/4}], focus:[12.2, 3.2], half:[4.2, 3.4], phoneShift:1, anchor:[11.6, 0, 3.2]},   // the standee faces the camera, chị Mai beside it, you to the right
  ket_intern_cu:   {name:'Phòng Intern tầng 1', player:{x:4.0, z:13.2, rot:facing(4.0, 13.2, [6.2, 11.95])}, people:[{x:6.2, z:11.95, rot:facing(6.2, 11.95, [4.0, 13.2])}, {x:7.4, z:11.4, rot:facing(7.4, 11.4, [4.0, 13.2])}], focus:[5.6, 12], half:[4.4, 3.6], phoneShift:1},
  ket_chia_tay:    {name:'Sảnh tầng 1', player:{x:14.6, z:4.5, rot:facing(14.6, 4.5, [15.75, 2.15])}, people:[{x:15.75, z:2.15, rot:0}, {x:13.1, z:4.7, rot:facing(13.1, 4.7, [14.6, 4.5])}, {x:11.3, z:1.5, rot:0}], focus:[13.6, 3], half:[5, 4], phoneShift:1},
  // partner slots (placements.json): only an anchor on the wall, no scene
  bang_tin_sanh:   {name:'Bảng tin ở sảnh', anchor:[13.6, 2.2, .1]},
};
// day 5, canteen opening (MO_CANTEEN choice scene): the centre of the view, the queue in front of the counter, your place behind it, then back on the customer side
export const CANTEEN_SCENE = {center:[21, 12.6], queue:[19.8, 10.5], behind:{x:21.1, z:8.5, rot:0}, after:[20, 10.6]};

/* ---------- Day looks (rules.look): the whole floor dressed for one day ---------- */
// "gieng_than" (event Giếng thần, Lily 19/11): the floor of 2005 seen through an old legend. Dusk indigo sky, warm lantern
// light, crimson uniforms (rules.shirt), paper lanterns over the corridor, the stone well in the lobby with glowing shards above it.
// Inspired by the mood only: no names, characters or logos from any existing work. Built once (build(k) with the page's kit), shown only on that day.
// "tat_nien" (Tiệc tất niên, Lily 15/12, phương án C "Tết sớm" + nhiều hoa đào): the party is in the canteen; peach trees in the canteen,
// the lobby and the Intern room, lanterns over the canteen, the lobby and the corridor. tat-nien.js builds it from these spots.
const TAT_NIEN = {area:{x0:14.3, x1:27.7, z0:8.2, z1:17.8, back:8.06}, banner:[20, 2.45], scrolls:[17.9, 22.1], tables:[[16.6, 12.2], [19.4, 15.2], [22.8, 12.2], [25.6, 15.2]],
  peach:[[15.2, 9.0], [24.7, 8.75, .9], [27.3, 12.4], [17.0, 17.3, .9], [23.0, 17.3, .9], [17.4, .8, .9], [13.6, 5.3, .85], [.7, 8.7, .9], [11.3, 8.7, .85]], mai:[[20.0, 17.3, .95]],
  lanterns:[{x0:14.3, x1:27.7, z0:9.2, z1:17.8, rows:3, cols:4}, {x0:9.2, x1:17.8, z0:2.4, z1:5.6, rows:1, cols:3}], corridor:{z:7, x0:1.5, x1:27}};
export const LOOKS = {gieng_than: {bg:'#2e2748', sky:'#d9c8ff', ground:'#6b3f3a', hemi:1.25, sun:'#ffbf80', sunI:1.9, accent:'#b3322b', build:buildLegend, animate:animateLegend},
  tat_nien: TN.look(TAT_NIEN)};
const legendShards = [];
function buildLegend({mat, hotMeshes}){
  const [wx, wz] = WELL, g = new T.Group(), add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  const stone = mat('#8d8a96'), stoneDark = mat('#6c6878'), wood = mat('#6b3b22'), roof = mat('#3b2a3f'), rope = mat('#e9dcb8');
  const glow = (c, i = 1.2) => new T.MeshStandardMaterial({color:c, emissive:c, emissiveIntensity:i, roughness:.4});
  // the well: a ring of stones, a wooden frame with a little roof, blue light rising from inside (lobby, right corner)
  const ring = add(new T.CylinderGeometry(.62, .66, .55, 18, 1, true), new T.MeshStandardMaterial({color:'#8d8a96', roughness:.8, side:T.DoubleSide}), wx, .28, wz);
  ring.userData.hot = 'well'; hotMeshes.push(ring);                                                   // click the well: how to get back
  add(new T.TorusGeometry(.62, .07, 8, 24), stoneDark, wx, .56, wz).rotation.x = Math.PI / 2;
  add(new T.CircleGeometry(.58, 24), glow('#6fd2ff', 1.6), wx, .45, wz).rotation.x = -Math.PI / 2;
  for (const dx of [-.62, .62]) add(new T.BoxGeometry(.09, 1.25, .09), wood, wx + dx, .62, wz);
  add(new T.BoxGeometry(1.45, .08, .1), wood, wx, 1.2, wz);
  const r1 = add(new T.BoxGeometry(1.6, .06, .62), roof, wx, 1.36, wz - .2); r1.rotation.x = .55;
  const r2 = add(new T.BoxGeometry(1.6, .06, .62), roof, wx, 1.36, wz + .2); r2.rotation.x = -.55;
  add(new T.CylinderGeometry(.11, .11, .1, 10), wood, wx, .95, wz).rotation.z = Math.PI / 2;
  add(new T.TorusGeometry(.66, .025, 6, 28), rope, wx, .4, wz).rotation.x = Math.PI / 2;               // a sacred rope around the stones
  for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2;                                          // paper tassels on the rope
    add(new T.BoxGeometry(.07, .2, .01), mat('#fdfdfb'), wx + Math.cos(a) * .67, .27, wz + Math.sin(a) * .67).rotation.y = -a; }
  const well = new T.PointLight('#7fd4ff', 2.2, 4.5, 1.6); well.position.set(wx, .9, wz); g.add(well);
  // five shards of the lost report, floating above the well
  for (let i = 0; i < 5; i++) { const m = add(new T.OctahedronGeometry(.11), glow('#e58bd8', 1.4), wx, 1.9, wz); m.castShadow = false; legendShards.push({m, a: i / 5 * Math.PI * 2}); }
  // paper lanterns over the corridor between the rooms
  for (const x of [2.5, 5.5, 8.5, 13, 16, 19.5, 23, 26]) {
    add(new T.CylinderGeometry(.008, .008, .5, 4), mat(P.ink), x, 2.85, 7);
    add(new T.CylinderGeometry(.1, .1, .05, 12), mat(P.ink), x, 2.6, 7);
    add(new T.SphereGeometry(.22, 14, 10).scale(1, 1.25, 1), glow('#e8473e', .9), x, 2.33, 7);
    add(new T.CylinderGeometry(.1, .1, .05, 12), mat(P.ink), x, 2.05, 7);
  }
  return g;
}
function animateLegend(t){
  for (const s of legendShards) { const a = s.a + t * .6; s.m.position.x = WELL[0] + Math.cos(a) * .45; s.m.position.z = WELL[1] + Math.sin(a) * .45; s.m.position.y = 1.85 + Math.sin(t * 2 + s.a) * .08; s.m.rotation.y = t * 1.5; }
}
