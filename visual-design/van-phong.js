// Khung trang văn phòng: HUD, hộp thoại, vòng một ngày, cảnh dàn dựng, đi lại, camera. Dùng chung cho mọi tầng.
// Mỗi trang tầng chỉ gọi startOffice(F), với F là bản đồ của tầng đó (ban-do-*.js): phòng, đồ đạc, người, điểm bấm, câu thoại.
import * as T from 'three';
import * as G from './engine.js'; // rules of the 40-day loop (no 3D inside)
import * as Wd from './world.js';
import * as Op from './mo-dau.js';      // opening screens, Day-1 tutorial, first-time tips (text: mo-dau.json)
import * as Card from './the-ket-cuc.js'; // the shareable end card (canvas picture)
import * as KC from './canh-ket-cuc.js'; // each ending's own scene: props, walk-ons, data check (the staging is here: endScene)
import * as Ho from './ho-so.js';      // player profile across runs: collection, gifts, share card, counters
import * as Pl from './placements.js'; // partner slots (affiliate): declared, empty for now
import {theNhanVien} from './the-nhan-vien.js'; // HUD: thẻ nhân viên + dock đồ nghề, máy tính và điện thoại (Lily 15/12)
import {makeZoom} from './phong-to.js'; // zoom the map: wheel, + / −, pinch, two buttons (Lily 13/12)
import * as Kpi from './kpi-the.js';     // KPI tuần: the board, the Sổ tay tab, the KPI button, the HUD hint (Lily 13/12)
import {runMinigame, validateMinigames} from './minigames.js'; // mini-game screens; content in minigames.json  // palette, builders, characters, walk grid shared with the rented room

export async function startOffice(F){
// the page's HUD, sheet and modal: one markup for every floor (the page itself only holds the fade card, painted before this loads)
document.body.insertAdjacentHTML('beforeend', `
<div id="stage"></div>
<div id="tags"></div>
<div class="hud tl">
  <div class="card where"><b id="room-name">${F.label} · Hành lang</b><span id="day-line">Ngày 1 / 40 · Thứ Hai, 08:29</span><span id="who-line"></span><span class="today" id="day-note" hidden></span><span class="goal" id="goal"></span><span class="kpi" id="kpi-line" hidden></span><span class="event" id="event-line" hidden></span><span class="event" id="floor-lines" hidden></span></div>
  <div class="card stats" id="stats" aria-label="Chỉ số"></div>
</div>
<div class="hud tr">
  <button class="card tool" id="open-kpi" hidden>KPI</button>
  <button class="card tool" id="open-handbook" hidden>Sổ tay</button>
  <button class="card tool" id="open-friends">Thân thiết</button>
  <!-- Bộ sưu tập shown again (Lily 17/11); Mini-game stays hidden for now -->
  <button class="card tool" id="open-collection">Bộ sưu tập</button>
  <button class="card tool" id="open-minigames" hidden>Mini-game</button>
</div>
<div class="hud br"><button class="card tool primary" id="leave-work" hidden>Tan làm →</button></div>
<div class="toast" id="toast" hidden role="status"></div>
<div class="cat-wrap" id="collection" hidden></div>
<div class="modal-wrap" id="modal-wrap" hidden><div class="card modal" id="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"></div></div>
<div class="hint" id="hint">Chạm vào sàn để đi · WASD / phím mũi tên · E để tương tác</div>
<div class="card sheet" id="sheet" hidden role="dialog" aria-modal="false" aria-labelledby="sheet-title">
  <div class="eyebrow" id="sheet-eyebrow"></div>
  <h2 id="sheet-title"></h2>
  <div id="sheet-body"></div>
  <div class="row"><button class="btn" id="sheet-close">Đóng</button></div>
</div>
`);

const P = Wd.P; // one palette for every map
const {W, D, ROOMS} = F; // floor size in tiles (x, z) and its rooms
const roomAt = (x, z) => ROOMS.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
// wait briefly for the display font so wall signs render in it
await Promise.race([document.fonts?.load('800 60px "Baloo 2"').catch(()=>{}), new Promise(r => setTimeout(r, 1500))]);

/* ---------- Renderer, scene, camera ---------- */
const stage = document.getElementById('stage');
const renderer = Wd.makeRenderer(stage);   // shared setup (world.js): lighter on phones
const scene = new T.Scene(); scene.background = new T.Color(getComputedStyle(document.documentElement).getPropertyValue('--ground').trim()); // one source: the CSS token
const cam = new T.OrthographicCamera(-1,1,1,-1,0.1,200);
const camOffset = new T.Vector3(20, 19, 20);
const CENTER = new T.Vector3(F.CENTER[0], 0, F.CENTER[1]);
const camTarget = CENTER.clone();
const hemi = new T.HemisphereLight('#ffffff', '#c9b89b', 1.6); scene.add(hemi);
const sun = new T.DirectionalLight('#fff5e3', 2.15);
sun.position.set(W/2 + 8, 18, D/2 - 6); sun.target.position.set(W/2, 0, D/2); scene.add(sun.target);
sun.castShadow = true; sun.shadow.mapSize.setScalar(Wd.shadowSize(2048)); sun.shadow.bias = -0.0006;
Object.assign(sun.shadow.camera, {left:-21, right:21, top:21, bottom:-21, near:1, far:80}); scene.add(sun);

/* ---------- Builders: one helper for every prop, shared with every map (world.js) ---------- */
const kit = Wd.makeKit(scene), {mat, charMat, makeChar, tagHot, blockers, hotMeshes} = kit;

/* ---------- The map: walls, rooms, furniture (the floor's module), built from the shared office kit (world.js) ---------- */
const office = Wd.makeOffice(scene, kit, F.LOOK);   // the floor's own colours (ban-do-*.js LOOK), none = the shared palette
const {doors:[doorL, doorR], seats:SEATS, underAdvent:UNDER_ADVENT = []} = F.build({...kit, ...office, scene});
const OUTSIDE = KC.buildOutside({...kit, ...Wd.makeOffice(scene, kit), scene});   // ending scenes that leave the building (quê, công ty mới): one set, beside every floor, in the shared palette (not the floor's LOOK)
const GATES = office.gates;           // rooms that open later: their barriers
const doorX = [doorL.position.x, doorR.position.x];

/* ---------- Characters: one builder for player and every NPC ---------- */
// makeChar + tagHot come from world.js
let player = makeChar(Wd.playerLook(G.DEFAULT_LOOK));
const hud = theNhanVien({renderer, makeChar});   // the old HUD cards stay in the page as its data; the badge and the dock show them
// the look from "Ảnh thẻ hồ sơ" (or an old save's Nam/Nữ): rebuild the character in place
function wearLook(look, outfit = null){   // outfit: a scene's clothes (canh-ket-cuc.js OUTFITS)
  const old = player; player = makeChar(Wd.playerLook(look, outfit?.base)); outfit?.trim(player, charMat);
  player.g.position.copy(old.g.position); player.g.rotation.copy(old.g.rotation); player.path = old.path; scene.remove(old.g);
}
// every new day and every new run starts here: just out of the elevator, facing the floor (Lily 15/11).
// Also clears a scene pose (fainted, seated) so nothing from the last scene follows you.
const ARRIVE = F.ARRIVE;
function arriveByElevator(){ player.path = []; player.g.rotation.set(0, ARRIVE.rot, 0); player.g.position.set(ARRIVE.x, 0, ARRIVE.z); }
arriveByElevator();
const NPCS = F.NPCS; // each person: {at, rot, look}; the page adds c (the character), wander, quest
for (const [id, n] of Object.entries(NPCS)) {
  n.c = makeChar(n.look); n.c.g.position.set(n.at[0], 0, n.at[1]); n.c.g.rotation.y = n.rot; tagHot(n.c, id);
  if (n.runs?.length !== 0) blockers.push({x0:n.at[0]-.45, z0:n.at[1]-.4, x1:n.at[0]+.45, z1:n.at[1]+.4});   // room for the big voxel head: walking up to someone never pushes into their face (a guest of no run, runs:[], never stands there)
}
const client = makeChar(F.CLIENT?.look || {});   // the random client (tầng 1 only: maps without CLIENT never call one)
client.g.visible = false; tagHot(client, 'client');

/* ---------- Hotspots: where the player stands + what they read ---------- */
// what each person says when you talk to them; one line per click, no repeats until all have been heard
const LINES = {...F.LINES};   // + the run's own lines once the data is in (cau-thoai-junior.json: F.TALK or tang1)
let lookNow = null;          // today's look (rules.look), set by dayLook
const HOT = F.HOT;
const ANCHOR = F.ANCHOR;
const anchorOf = id => { if (ANCHOR[id]) return ANCHOR[id]; const g = (id === 'client' ? client : NPCS[id].c).g; return [g.position.x, (isGossip(id) ? Wd.TAG_Y - .15 : Wd.TAG_Y) + g.position.y, g.position.z]; }; // gossip bubble tail touches the head
// who is on this map today: their room is open, they belong to this run's floor (tầng 1 people who moved up stay upstairs), and the map's own rule (Na from day 5 until she leaves)
const shown = id => { const n = NPCS[id]; return !!n && (!n.runs || n.runs.includes(RUN_FLOOR)) && (!HOME_ROOM[id] || G.roomOpen(S, HOME_ROOM[id])) && (!n.present || n.present(S, G)); };
const hotActive = id => { if (id === 'client') return client.g.visible;
  if (HOT[id].runs && !HOT[id].runs.includes(RUN_FLOOR)) return false;   // e.g. the intern desk, for a Junior run downstairs
  if (NPCS[id] && !shown(id) && !NPCS[id].quest) return false;
  if (!NPCS[id] && HOT_PLACE[id] && G.placeOffToday(S, HOT_PLACE[id])) return false;   // a place with nothing to do this afternoon (mất điện: the desk) is locked, not a box of greyed-out buttons
  if (HOT[id].lock) return !G.roomOpen(S, HOT[id].lock);
  if (HOT[id].advent) return !!adventMesh?.visible;                     // Lịch Advent: only while its event runs
  if (HOT[id].look) return lookNow === HOT[id].look;                   // a thing that only exists on that day's look (the well)
  const q = NPCS[id]?.quest && NPCS[id].c.g.position;                // someone called to today's card: the room they stand in now, not their desk's (chị Linh, Junior run downstairs: her desk is in the closed Phòng Intern)
  return G.roomOpen(S, roomAt(...(q ? [q.x, q.z] : HOT[id].at))?.id); }; // a closed room's people and things are out of reach
const hotAt = id => { if (id === 'client') return [client.g.position.x + .7, client.g.position.z + .75];
  const n = NPCS[id]; if (n?.quest) { const p = n.c.g.position; return [p.x + .7, p.z + .75]; }
  if (n?.wander && n.wander.phase !== 'desk') { const p = n.c.g.position, s = n.wander.seat; return s && n.wander.phase === 'sitting' ? [s[3], s[4]] : [p.x + .7, p.z + .75]; }
  return HOT[id].at; };
const ICON = Wd.ICON;
const PEOPLE = new Set(F.PEOPLE); // no name tags over people
const met = new Set();
const isGossip = id => NPCS[id]?.wander?.phase === 'sitting';

/* ---------- Walk grid + movement (world.js) ---------- */
const {buildGrid, free, planPath} = Wd.makeWalkGrid({W, D, blockers});
const reduce = Wd.reduceMotion, stepChar = Wd.stepChar, animateWalk = Wd.animateWalk;

/* ---------- Input ---------- */
let pendingHot = null; const keys = new Set();
const ray = new T.Raycaster(), ndc = new T.Vector2(), floorPlane = new T.Plane(new T.Vector3(0,1,0), 0);
let cutscene = false; // day 40 gathering: the player is walked to their spot, input waits
function walkTo(x, z, hot=null){ if (cutscene) return; if (planPath(player, x, z)) { pendingHot = hot; closeSheet();
  if (hot && !player.path.length) { pendingHot = null; openSheet(hot); } } } // already standing there: open it right away
const goHot = id => walkTo(...hotAt(id), id);
const zoom = makeZoom({canvas: renderer.domElement, cam, span: 19, onTap: e => {   // a click, or a touch that was a tap (not a pinch)
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ndc, cam);
  const hit = ray.intersectObjects(hotMeshes, false).find(h => h.object.visible && hotActive(h.object.userData.hot));
  if (hit) { goHot(hit.object.userData.hot); return; }
  const p = new T.Vector3(); if (ray.ray.intersectPlane(floorPlane, p)) walkTo(p.x, p.z);
}});
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('button')) return;
  const k = e.key.toLowerCase();
  if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)) { keys.add(k); player.path = []; pendingHot = null; e.preventDefault(); }
  if (k === 'e' || k === 'enter') { if (nearId) openSheet(nearId); }
  if (k === 'escape' && !cutscene) closeSheet();
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => keys.clear());


/* ---------- Tags, room labels, dialog ---------- */
const tagsEl = document.getElementById('tags'), tagEls = {};
for (const [id, h] of Object.entries(HOT)) {
  const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-label', h.tag); b.textContent = h.tag; b.onclick = () => goHot(id);
  tagsEl.appendChild(b); tagEls[id] = b;
}
const sheet = document.getElementById('sheet');
// the elevator's buttons (thang máy 3 nút, Lily 22/11): the building's seven floors; the ones this run can ride to light up
const FLOORS = [
  ['7','Giám đốc bộ phận','Bể cá, cây kim tiền, ghế massage'],['6','Trưởng bộ phận',''],['5','Lead',''],['4','Senior',''],['3','Middle',''],['2','Junior','Mở khi qua thử việc'],
  ['1','Sảnh · Căng tin · Intern','']];
let talkId = null;
const nextLine = Wd.makeLineBag(); // shuffle bag (world.js)
// a character you clicked (or are talking to) stops what they are doing and turns to you
const engaged = id => pendingHot === id || (!sheet.hidden && talkId === id);
const faceP = c => { const p = player.g.position, q = c.g.position; c.g.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); };
// the well (event Giếng thần, Lily 19/11): a wooden sign on its rim says how to get back to 2026; steps already done today get a tick
const WELL_GUIDE = {
  intro: 'Lòng giếng sáng xanh. Trên thành giếng có tấm biển gỗ, nét chữ run run: "CÁCH VỀ LẠI HIỆN TẠI".',
  steps: [
    ['Xong chuyện buổi sáng với người đang chờ bạn (người có dấu ! trên đầu).', s => s.today.cardDone],
    ['Buổi chiều làm một việc như mọi ngày: làm task, hỏi senior, ăn trưa, tám chuyện, báo cáo hay giúp chị Mai.', s => !!s.today.action],
    ['17:55 bấm "Tan làm". Bước qua cửa là bạn về lại năm 2026, ngay phòng trọ của mình. Hôm nay không tính vào 40 ngày thực tập: sáng mai vẫn là đúng ngày bạn rơi xuống giếng.', s => s.part === 'evening'],
  ],
  back: 'Bản báo cáo còn thiếu mảnh, nên sáng mai giếng sẽ kéo bạn về 2005 thêm một ngày nữa. Đủ mảnh thì giếng mới để bạn ở lại 2026.',
  warn: 'Ghi chú bên dưới, chữ nhỏ hơn: "Đừng nhảy xuống giếng lần nữa. Lần trước có người về nhầm năm 1998, giờ vẫn đang làm kế toán ở đó."',
};
function wellGuide(body){
  const list = el('div', 'choices');
  WELL_GUIDE.steps.forEach(([text, done], i) => { const row = el('div', 'mission'); const ok = done(S);
    row.innerHTML = `<i class="tick">${ok ? '✓' : i + 1}</i><span></span><small></small>`; row.querySelector('span').textContent = text; if (ok) row.classList.add('done'); list.appendChild(row); });
  body.append(el('p', null, WELL_GUIDE.intro), list, ...(G.wellReturns(S, CARDS) ? [el('p', 'note', WELL_GUIDE.back)] : []), el('p', 'note', WELL_GUIDE.warn));
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  sheet.hidden = false; document.getElementById('hint').hidden = true;
}
// Lịch Advent (Mùa lễ cuối năm, Lily 14/12): the board of su-kien.json advent, on the wall where the map hangs it (F.ADVENT).
// Opened boxes live in the profile (Ho: by year; catch-ups by real date), the gift goes to the run in hand. engine.js adventBoard/openAdvent.
const adventKey = () => { const d = G.adventToday(); return {year: d.slice(0, 4), date: d}; };
const adventNow = () => { const k = adventKey(); return G.adventBoard(S, PROFILE.adventOpened(k.year), PROFILE.adventCaught(k.date)); };
const adventCan = () => !standIn && !DRAFT && S.part !== 'over';    // a box needs a run to give its gift to
const ADVENT_TEXT = {open: 'Đã bóc', today: 'Hôm nay', catch: 'Bóc bù', wait: 'Mai bóc bù', missed: 'Đã qua', locked: ''};
function adventSheet(body){
  const b = adventNow(); body.replaceChildren(); if (!b) return;
  const can = adventCan(), grid = el('div', 'advent');
  for (const x of b.boxes) {
    const open = can && (x.state === 'today' || x.state === 'catch'), btn = document.createElement(open ? 'button' : 'div');
    btn.className = `advent-box ${x.state}${x.last ? ' last' : ''}`; btn.innerHTML = `<b>${x.n}</b><small>${ADVENT_TEXT[x.state]}</small>`;
    if (open) { btn.type = 'button'; btn.setAttribute('aria-label', `Bóc ô ${x.n}`); btn.onclick = () => openAdventBox(body, x.n); }
    grid.appendChild(btn);
  }
  const line = b.over ? 'Lịch đã hết ô để bóc. Hẹn mùa lễ năm sau.'
    : `Mỗi ngày từ 1 đến 24/12 bóc được một ô. Hôm nay là ô ${b.today}.` + (b.boxes.some(x => x.state === 'catch') ? ` Hôm nay bạn còn bóc bù được ${b.catchLeft} ô của những ngày đã qua.` : '');
  body.append(el('p', null, line), grid, ...(can ? [] : [el('p', 'note', 'Vào một ván để bóc ô: quà sẽ vào ván đó.')]), el('p', 'note', 'Ô 24 là ô to nhất. Ô đã bóc không bóc lại được, kể cả khi chơi ván mới.'));
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  sheet.hidden = false; document.getElementById('hint').hidden = true;
  const a = anchorOf('advent'); player.g.rotation.y = Math.atan2(a[0] - player.g.position.x, a[2] - player.g.position.z);
}
function openAdventBox(body, n){
  const k = adventKey(), r = G.openAdvent(S, n, PROFILE.adventOpened(k.year), PROFILE.adventCaught(k.date)); if (!r) return adventSheet(body);
  PROFILE.markAdvent(k.year, n, k.date, r.catchUp); S.today.notes.push(r.line); react(r.got); afterChange(); paintAdvent();
  body.replaceChildren(el('p', 'quote', `Bạn bóc ô ${n}.`), el('p', 'comment', r.line), deltaChips(r.got));
  sheetAction('Xem lại bảng lịch', () => { sheetAction(null); adventSheet(body); });
}
// the board itself: 24 little doors that show what is open, what is today's, what waits (built once, only while the event runs)
let adventMesh = null; const adventDoors = [];
const ADVENT_COLOR = {open: '#fbf3e4', today: '#ffd76a', catch: '#f4a7ae', wait: '#c8303b', missed: '#9a8f88', locked: '#c8303b'};
function paintAdvent(){
  const b = adventNow(), A = F.ADVENT; if (!A || (!b && !adventMesh)) return;
  if (!adventMesh) {
    const g = new T.Group(), add = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = false; g.add(m); return m; };
    const back = add(1.5, 1.12, .04, '#1f6b45', 0, 0, 0); back.userData.hot = 'advent'; hotMeshes.push(back);
    for (const y of [-.58, .58]) add(1.6, .07, .07, '#b8860b', 0, y, .01);                       // gold frame
    for (const x of [-.78, .78]) add(.07, 1.23, .07, '#b8860b', x, 0, .01);
    add(.5, .08, .03, '#fbf3e4', 0, .47, .03);                                                    // the name plate
    for (let i = 0; i < 24; i++) { const c = i % 6, r = Math.floor(i / 6), big = i === 23;
      const d = add(big ? .2 : .18, big ? .2 : .17, .03, ADVENT_COLOR.locked, -.6 + c * .24, .27 - r * .22, .035); d.userData.hot = 'advent'; hotMeshes.push(d); adventDoors.push(d); }
    g.position.set(A.x, A.y, A.z); g.rotation.y = A.rot || 0; scene.add(g); adventMesh = g;
  }
  adventMesh.visible = !!b; UNDER_ADVENT.forEach(o => { o.visible = !b; });   // the map's decor on that wall (ban-do-*.js underAdvent) steps aside while the board hangs
  if (!b) return;
  b.boxes.forEach((x, i) => { adventDoors[i].material = mat(x.last && x.state === 'locked' ? '#1f9d5a' : ADVENT_COLOR[x.state]); });
}
// Bảng KPI (Lily 13/12): the week's list on the wall of the floor's main room, in the Sổ tay's rows
function kpiBoard(body){
  body.append(...Kpi.kpiNodes(S)); afterChange();
  const t = G.kpiStatus(S); if (t && !S.week.scored) document.getElementById('sheet-title').textContent = t.kpi.title;
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  sheet.hidden = false; document.getElementById('hint').hidden = true;
  const a = anchorOf('kpi'); player.g.rotation.y = Math.atan2(a[0] - player.g.position.x, a[2] - player.g.position.z);
}
function openSheet(id){
  if (gameTalk(id)) return; // today's card takes over the conversation
  talkId = id; sheetAction(null);
  const h = HOT[id]; document.getElementById('sheet-eyebrow').textContent = h.eyebrow; document.getElementById('sheet-title').textContent = h.title;
  const body = document.getElementById('sheet-body'); body.replaceChildren();
  if (h.guide) return wellGuide(body);
  if (h.advent) return adventSheet(body);
  if (h.kpi) return kpiBoard(body);
  if (h.elevator){
    const list = document.createElement('div'); list.className = 'floors';
    const rides = G.mapsOf(S).map(String);
    for (const [n, name, note] of FLOORS){
      const here = n === F.floorNo, go = !here && rides.includes(n) && !G.isAtHome(S) && S.part !== 'over';
      const row = document.createElement('button'); row.className = 'floor' + (here ? ' here' : go ? ' go' : ''); row.disabled = !go;
      row.innerHTML = `<span class="n">${n}</span><span>${name}${here ? '<br><small>Bạn đang ở đây</small>' : go ? '<br><small>Bấm để đi</small>' : note && !rides.includes(n) ? `<br><small>${note}</small>` : ''}</span><span>${here ? '●' : go ? (n > F.floorNo ? '▲' : '▼') : 'Khóa'}</span>`;
      if (go) row.onclick = () => goFloor(n);
      list.appendChild(row);
    }
    body.appendChild(list);
    // ground floor: the milk tea shop, known once a colleague has taken you there (cards with sceneAt "trasua")
    const known = !!S.rooms?.includes('trasua'), open = known && G.teaOpen(S);
    const row = document.createElement('div'); row.className = 'floor' + (open ? ' go' : '');
    row.innerHTML = `<span class="n">T</span><span>Tầng trệt · Quán trà sữa<br><small>${!known ? 'Chưa ai rủ bạn xuống' : open ? (S.today.tea ? 'Hôm nay bạn mua rồi, vẫn xuống được' : 'Mua cho mình hoặc cho đồng nghiệp') : G.isLastDay(S) ? 'Hôm nay không phải lúc' : 'Xong chuyện buổi sáng rồi hẵng xuống'}</small></span><span>${open ? '▼' : 'Khóa'}</span>`;
    list.appendChild(row);
    if (open) sheetAction('Xuống quán trà sữa', () => goShop());
  } else {
    const p = document.createElement('p');
    const gossip = isGossip(id) && GOSSIP[id]?.length ? GOSSIP[id] : null;   // no stories for this person on this map: their normal lines (an empty pool used to throw inside the frame loop and freeze the game, Lily 13/12)
    const line = gossip ? nextLine('gossip:' + id, gossip) : LINES[id] ? nextLine(id, LINES[id]) : h.text;
    if (h.intro) { // first meeting: they introduce themselves once; after that the player has to remember
      const first = !met.has(id); met.add(id);
      document.getElementById('sheet-eyebrow').textContent = first ? (h.meet || 'Lần đầu gặp mặt') : (h.later || '');
      document.getElementById('sheet-title').textContent = h.title; // speaker name always shows in the dialog box
      p.textContent = G.fillName(first ? h.intro + ' ' + line : line, S);
    } else p.textContent = G.fillName(line, S);   // tầng Junior: Na's lines say {anh_chi}
    body.appendChild(p);
    if (isGossip(id)) { document.getElementById('sheet-eyebrow').textContent = 'Chế độ tám chuyện'; NPCS[id].wander.timer = Math.max(NPCS[id].wander.timer, 6); }
    else if (NPCS[id]?.wander && NPCS[id].wander.phase !== 'desk') NPCS[id].wander.hold = 4;
    if (id === 'client') clientState.wait = Math.max(clientState.wait, 6); // stays while you talk
  }
  if (!h.elevator) appendGameExtras(id, body);
  for (const k of ['sheet-eyebrow','sheet-title']) { const e = document.getElementById(k); e.hidden = !e.textContent; }
  sheet.hidden = false; document.getElementById('hint').hidden = true;
  const a = anchorOf(id); player.g.rotation.y = Math.atan2(a[0] - player.g.position.x, a[2] - player.g.position.z);
}
function closeSheet(){ sheet.hidden = true; document.getElementById('hint').hidden = false; sheetAction(null); }
// One main button beside "Đóng" in the sheet's bottom row (Đóng turns secondary while it is there); null removes it.
function sheetAction(label, onClick){
  const close = document.getElementById('sheet-close'); close.parentElement.querySelector('.sheet-main')?.remove();
  close.classList.toggle('ghost', !!label); if (!label) return;
  const b = el('button', 'btn sheet-main', label); b.onclick = onClick; close.after(b);
}
document.getElementById('sheet-close').onclick = closeSheet;
const toastEl = document.getElementById('toast'); let toastT = 0;
const toast = msg => { toastEl.textContent = msg; toastEl.hidden = false; toastT = 3.5; };

/* ---------- Random client: arrives by elevator, signs in, waits, leaves ---------- */
const ELEV = F.ELEV;
const clientState = {phase:'away', timer:6, wait:0};
let doorOpen = 0, doorTarget = 0;
const rand = (a, b) => a + Math.random()*(b - a);
function updateClient(dt){
  const s = clientState; let moving = false;
  if (client.g.visible && engaged('client')) faceP(client);
  else if (s.phase === 'questTo') { moving = stepChar(client, dt, 2.2); if (doorOpen > .9 && client.g.position.z > 1.8) doorTarget = 0; if (!moving) s.phase = 'questWait'; }
  else if (s.phase === 'questWait') faceP(client);
  else if (s.phase === 'away') { if (!cutscene && F.CLIENT) { s.timer -= dt; if (s.timer <= 0) { s.phase = 'arrive'; s.timer = .7; doorTarget = 1; } } }   // the doors below still move: a stage.visitor uses them in a scene
  else if (s.phase === 'arrive') { s.timer -= dt; if (s.timer <= 0) {
      client.g.position.set(ELEV[0], 0, ELEV[1]); client.g.rotation.y = 0; client.g.visible = true;
      planPath(client, ...F.CLIENT.desk); s.phase = 'toDesk'; toast('Có khách hàng vừa tới sảnh'); } }
  else if (s.phase === 'toDesk') { moving = stepChar(client, dt, 2.2); if (doorOpen > .9 && client.g.position.z > 1.8) doorTarget = 0;
      if (!moving) { s.phase = 'sign'; s.wait = 3; client.g.rotation.y = Math.PI; } }
  else if (s.phase === 'sign') { s.wait -= dt; if (s.wait <= 0) { planPath(client, ...F.CLIENT.sofa); s.phase = 'toSofa'; } }
  else if (s.phase === 'toSofa') { moving = stepChar(client, dt, 2.2); if (!moving) { s.phase = 'waiting'; s.wait = rand(12, 20); client.g.rotation.y = Math.PI/2; } }
  else if (s.phase === 'waiting') { s.wait -= dt; if (s.wait <= 0) { planPath(client, ELEV[0], ELEV[1] + .3); s.phase = 'leave'; } }
  else if (s.phase === 'leave') { moving = stepChar(client, dt, 2.4);
      if (client.g.position.distanceTo(new T.Vector3(ELEV[0], 0, ELEV[1] + .3)) < 1.6) doorTarget = 1;
      if (!moving) { client.g.visible = false; met.delete('client'); doorTarget = 0; s.phase = 'away'; s.timer = rand(20, 45); if (nearId === 'client') closeSheet(); } }
  animateWalk(client, moving, dt);
  doorOpen += (doorTarget - doorOpen) * Math.min(1, dt*4);
  doorL.position.x = doorX[0] - doorOpen*.95; doorR.position.x = doorX[1] + doorOpen*.95;
}

/* ---------- Seniors wander: sometimes sit in the canteen for 10 s (that opens gossip mode) ---------- */
// canteen gossip: off-topic company scandals, each person has their own stories, picked at random
const GOSSIP = F.GOSSIP || {};
const taken = new Set();
F.WANDER.ids.forEach((id, i) => NPCS[id].wander = {phase:'desk', timer:3 + i*5, seat:null, hold:0});
// seat = height of the seat under the hips (canteen stool .45, office and meeting chairs .53)
function sitPose(c, on, seat = .45){ if (!on) return; c.parts.legL.rotation.x = c.parts.legR.rotation.x = -Math.PI/2; c.parts.armL.rotation.x = c.parts.armR.rotation.x = -.5; c.g.position.y = seat - c.hip; }
// Afternoon (before the free action): the engine's roll decides who sits in the canteen; they stay until the action is used.
const canteenPlan = () => S.part === 'afternoon' && !S.today.action && G.roomOpen(S, F.WANDER.room) ? S.today.canteen.filter(id => F.WANDER.ids.includes(id)) : null;   // the engine rolls tầng 1's seniors; upstairs only those who wander here count
function updateSeniors(dt){
  for (const [id, n] of Object.entries(NPCS)) {
    const w = n.wander; if (!w || n.quest || !shown(id)) continue; const c = n.c; let moving = false;
    if (engaged(id)) { if (w.phase !== 'sitting') faceP(c); }
    else if (w.hold > 0) w.hold -= dt;
    else if (w.phase === 'desk') { const plan = canteenPlan(); if (plan?.includes(id)) w.timer = Math.min(w.timer, 1); w.timer -= dt;
      if (w.timer <= 0 && !G.roomOpen(S, F.WANDER.room)) w.timer = rand(8, 18);          // canteen (and its water cooler) still closed: stay at the desk
      if (w.timer <= 0) {
        const open = SEATS.map((s, k) => k).filter(k => !taken.has(k));
        if (open.length && (plan ? plan.includes(id) : Math.random() < .75)) { w.seatK = open[Math.floor(Math.random()*open.length)]; taken.add(w.seatK); w.seat = SEATS[w.seatK];
          planPath(c, w.seat[3], w.seat[4]); }
        else { w.seat = null; planPath(c, ...F.WANDER.stand); }
        w.phase = 'going'; } }
    else if (w.phase === 'going') { moving = stepChar(c, dt, 2.4); if (!moving) {
        if (w.seat) { c.g.position.set(w.seat[0], 0, w.seat[1]); c.g.rotation.y = w.seat[2]; w.phase = 'sitting'; w.timer = 10; w.sitAge = 0; }
        else { w.phase = 'standing'; w.timer = rand(2, 3); } } }
    else if (w.phase === 'sitting' || w.phase === 'standing') { if (w.phase === 'sitting' && canteenPlan()?.includes(id)) w.timer = Math.max(w.timer, 5); w.timer -= dt; if (w.timer <= 0) {
        if (w.seat) { taken.delete(w.seatK); c.g.position.set(w.seat[3], 0, w.seat[4]); } w.seat = null;
        planPath(c, n.at[0], n.at[1]); w.phase = 'back'; } }
    else if (w.phase === 'back') { moving = stepChar(c, dt, 2.4); if (!moving) { c.g.position.set(n.at[0], 0, n.at[1]); c.g.rotation.y = n.rot; w.phase = 'desk'; w.timer = rand(8, 18); } }
    animateWalk(c, moving, dt);
    if (w.phase === 'sitting') w.sitAge += dt;
    sitPose(c, w.phase === 'sitting');
    sitPose(c, w.phase === 'desk' && w.hold <= 0, .53); // seated at their own office chair
  }
}

/* ---------- Game: the 40-day loop. Rules live in engine.js, content in cards.json + handbook.json ---------- */
// the run comes back from the rented room in storage; the URL carries a copy for browsers that block storage
const fromHash = () => { try { const m = location.hash.match(/s=([^&]+)/); return m ? JSON.parse(decodeURIComponent(m[1])) : null; } catch { return null; } };
const realStore = new G.BrowserSaveStore(), saved = (await realStore.load()) || fromHash();
// one run in hand at a time; its floor picks the data (engine FLOOR_FILES). No save: this map's own floor (the stand-in run below)
// ?van-moi: a new run of this page's floor (the welcome screen's "Ván mới ở tầng 2", floor 1's "Lên tầng 2"; on floor 1, "Ván mới" over a Junior run).
// On an upper floor it asks first when another run is still going
const FRESH = new URLSearchParams(location.search).has('van-moi');
const PREVIEW_ID = new URLSearchParams(location.search).get('canh');   // ?canh=<ending id>: watch that ending's scene (see PREVIEW below); &van=junior: a Junior ending staged on this floor
const LA_ID = new URLSearchParams(location.search).get('la');   // ?la=<event card id>: try that midday event on this page's floor (see DRAFT below)
const RUN_FLOOR = saved && !FRESH && !PREVIEW_ID && !LA_ID ? G.floorOf(saved) : PREVIEW_ID && F.runs.includes(new URLSearchParams(location.search).get('van')) ? new URLSearchParams(location.search).get('van') : F.id, FILES = G.FLOOR_FILES[RUN_FLOOR], UP = RUN_FLOOR !== 'intern';
if (!F.runs.includes(RUN_FLOOR)) { location.replace(FILES.page); await new Promise(() => {}); }   // a run that has no business on this map: back to its own floor
const [FLOOR_CARDS, HANDBOOK, MINIGAMES, REVIEW, RHYTHM, PLACEMENTS, OPENING, PERKS, EVENTS, EVENT_CARDS, TALK, FURNITURE] = await Promise.all([FILES.cards, FILES.handbook, 'minigames.json', FILES.review, FILES.rhythm, 'placements.json', 'mo-dau.json', 'than-thiet.json', 'su-kien.json', 'su-kien-la.json', FILES.talk, 'noi-that.json'].map(u => u ? fetch(u).then(r => r.json()) : null));
const CARD_DATA = G.withSharedCards(FLOOR_CARDS, EVENT_CARDS), CARDS = CARD_DATA.cards;   // + the event cards both floors share (su-kien-la.json, Lily 14/12)
G.useMinigames(MINIGAMES); G.useRhythm(RHYTHM); G.usePerks(PERKS); Pl.usePlacements(PLACEMENTS);
if (UP) { G.useReview(REVIEW, HANDBOOK); G.useFurniture(FURNITURE); }   // tầng Junior: invitations, bé Na, dismissal (floor 1 has its own day-40 review)
G.useEvents(EVENTS, new URLSearchParams(location.search).get('ngay'), {floor: RUN_FLOOR, items: FURNITURE.items, rooms: CARD_DATA.rooms?.ids});   // live events on real dates (su-kien.json) of this run's floor, once all its rooms are open (rooms.ids; tầng Intern: engine ROOM_IDS); ?ngay=2026-12-02 tries another date. items: to name a gift (the room's money stays in phong-tro)
{ const floor = UP ? {rooms: CARD_DATA.rooms.ids, npcs: [...RHYTHM.npcs, ...Object.keys(TALK?.tang1 || {})], actions: RHYTHM.actions} : {};
  const bad = [...G.validateCards(CARD_DATA, floor), ...validateMinigames(MINIGAMES), ...G.validateRhythm(RHYTHM, CARD_DATA), ...G.validateEvents(EVENTS, CARD_DATA, MINIGAMES), ...G.validateSharedCards(EVENT_CARDS)]; if (bad.length) console.warn(`${FILES.cards} / minigames.json / ${FILES.rhythm} / su-kien.json / su-kien-la.json:`, bad); }
// cards.json names people by their story id; the 3D scene uses its own ids for three of them
const TO_3D = F.TO_3D || {}, FROM_3D = Object.fromEntries(Object.entries(TO_3D).map(([k, v]) => [v, k]));
const id3d = n => TO_3D[n] || n, storyId = id => FROM_3D[id] || id;
// the run's own talk lines (cau-thoai-junior.json): tang2 upstairs, tang1 for the people downstairs once you are Junior
for (const [n, lines] of Object.entries(TALK?.[F.TALK || 'tang1'] || {})) LINES[id3d(n)] = lines;
const ROOM_NAME = {...F.OTHER_ROOMS, ...Object.fromEntries(ROOMS.map(r => [r.id, r.name.replace(/^./, ch => ch.toLowerCase())]))};   // only the first letter: "phòng chị Vy", "khu Junior"   // rooms of the other floor too (cards name them; the elevator goes there)
const onMap = room => ROOMS.some(r => r.id === room);
const WAIT = F.WAIT;
const HOME_ROOM = F.HOME_ROOM;
const ROOM_SPOT = F.ROOM_SPOT;
const HOT_PLACE = F.HOT_PLACE;
const TASK_TAG = F.TASK_TAG;
const TIME = {morning:'08:29', afternoon:'13:30', evening:'17:55', weekend:'Cuối tuần', over:'17:55'};
// ?thu=gieng_than (an event id): a draft run on the morning of that event's special day. Nothing is saved, nothing goes to the collection (Lily 19/11)
// ?la=NOEL_PHAT_QUA (an event's midday card, Lily 16/12, for the test link): the same draft, this page's floor, the card at 10:30
const DRAFT = (() => { const id = new URLSearchParams(location.search).get('thu'); return id && G.eventById(id) ? CARDS.find(c => G.isSpecialDay(c) && c.event === id) || null : null; })()
  || CARDS.find(c => c.id === LA_ID && c.event && G.isMidday(c)) || null;
// ?canh=<ending id> (Lily 13/12, for the test link and for checking a scene without playing 40 days): this floor's ending, on a copy run.
// Nothing is saved and nothing reaches the collection: after the scene a small box replaces the end card
const PREVIEW = PREVIEW_ID ? (UP ? [...REVIEW.endings, ...REVIEW.forced] : [...REVIEW.endings, ...Object.entries(REVIEW.early).map(([id, e]) => ({id, ...e}))]).find(e => e.id === PREVIEW_ID && e.canh) || null : null;
const store = DRAFT || PREVIEW ? {load: () => realStore.load(), save: async () => {}, clear: async () => {}} : realStore;
const PROFILE = await Ho.open({badges: CARD_DATA.flagsBadges});   // survives "Chơi lại"; filled from whatever save is in hand
let S = FRESH ? null : saved;
const fromHome = location.hash.includes('from=home'), fromShop = location.hash.includes('from=trasua'), fromLift = location.hash.includes('from=thangmay');
if (location.hash) history.replaceState(null, '', location.pathname + location.search);
if (DRAFT) S = G.tryDay(CARDS, DRAFT.id, {name: S?.name || '', look: S?.look || null, floor: UP ? RUN_FLOOR : null, rooms: new URLSearchParams(location.search).get('phong') === 'dau' ? CARD_DATA.rooms?.start : CARD_DATA.rooms?.ids});   // &phong=dau: only the rooms a new run starts with (the canteen still closed)   // the real save's name and look, on a copy of nothing else
if (PREVIEW) { S = G.newGame({name: S?.name || '', look: S?.look || null, gender: S?.gender, floor: UP ? RUN_FLOOR : null, startRooms: CARD_DATA.rooms?.ids || ['lobby', 'intern', 'boss', 'canteen', 'meeting']});
  Object.assign(S, UP ? {ending: REVIEW.forced.includes(PREVIEW) ? PREVIEW.id : 'offer', endingId: PREVIEW.id} : {ending: REVIEW.early[PREVIEW.id] ? PREVIEW.id : 'review'}, {part: 'over', day: UP ? 60 : G.TOTAL_DAYS}); }
const hadSave = !!S;
// no save yet: a stand-in run keeps the floor alive behind the welcome screen; it is never saved (the opening starts the real one)
let standIn = !S;
if (!S) { S = G.newGame({startRooms: CARD_DATA.rooms?.start, floor: UP ? RUN_FLOOR : null, ...(saved && {look: saved.look, name: saved.name, gender: saved.gender})}); G.startMorning(S, CARDS); }   // ?van-moi: the last run's look and name fill the forms
S.today.canteen ||= G.rollCanteen(); // saves made before the canteen roll existed
G.catchUpWeek(S, CARDS);             // saves made before the weekly KPI existed
const save = () => standIn ? null : store.save(S);
let staging = false, stageTime = null; // a staged event is playing (runStage); the clock shows the event's time
let questId = null; // hotspot that carries today's "!" (a person, or a place for cards with no person)

/* -- people walking to the room their card names, then back home -- */
function summon(id, spot){
  const n = NPCS[id], w = n.wander;
  if (w) { if (w.seat) taken.delete(w.seatK); w.seat = null; w.phase = 'desk'; w.hold = 0; }
  n.c.g.position.y = 0; n.quest = {phase:'going'}; planPath(n.c, ...spot);
}
function release(id){
  const n = NPCS[id];
  if (id === 'client') { if (client.g.visible) { planPath(client, ELEV[0], ELEV[1] + .3); clientState.phase = 'leave'; } return; }
  if (n?.quest) { n.quest.phase = 'returning'; planPath(n.c, ...(n.quest.guest ? [ELEV[0], ELEV[1] + .3] : n.at)); }
}
function updateQuests(dt){
  for (const [id, n] of Object.entries(NPCS)) {
    const q = n.quest; if (!q) continue; let moving = false;
    if (q.phase === 'going') { moving = stepChar(n.c, dt, 2.4);
      if (!moving && q.spot) { n.c.g.position.set(q.spot.x, 0, q.spot.z); n.c.g.rotation.y = q.spot.rot; q.phase = q.spot.sit ? 'seated' : 'standing'; }
      else if (!moving) q.phase = 'waiting'; }
    else if (q.phase === 'waiting') faceP(n.c);
    else if (q.phase === 'returning') { moving = stepChar(n.c, dt, 2.4);
      if (!moving) { n.c.g.position.set(n.at[0], 0, n.at[1]); n.c.g.rotation.y = n.rot; if (q.guest) n.c.g.visible = false; delete n.quest; if (n.wander) { n.wander.phase = 'desk'; n.wander.timer = rand(8, 18); } } }   // a guest is gone, back up in the elevator
    animateWalk(n.c, moving, dt);
    if (q.phase === 'seated') sitPose(n.c, true, q.spot?.y ?? .53);                  // on a meeting-room chair
  }
}
function summonClient(spot){
  const s = clientState;
  if (!client.g.visible) { client.g.position.set(ELEV[0], 0, ELEV[1]); client.g.rotation.y = 0; client.g.visible = true; doorTarget = 1; toast('Có khách hàng vừa tới sảnh'); }
  planPath(client, ...spot); s.phase = 'questTo';
}

/* -- HUD -- */
const statsEl = document.getElementById('stats'), goalEl = document.getElementById('goal');
const hbBtn = document.getElementById('open-handbook'), kpiBtn = document.getElementById('open-kpi');
const boardWhere = () => HOT.kpi && hotActive('kpi') ? HOT.kpi.where : null;   // this floor's Bảng KPI, when this run can reach it
function renderHUD(){
  hud.photo(Wd.playerLook(G.lookOf(S)), Wd.restingMood(S));   // ảnh thẻ: taken again only when the look or the face changes
  document.getElementById('day-line').textContent = `${G.dayLine(S)} · ${G.weekdayName(S.day)}, ${stageTime || TIME[S.part]}`;
  const row = (k, max, extra = '') => { const v = S.stats[k], warn = k === 'pin' && v < 20;
    const on = statsEl.dataset.focus === k ? ' on' : '';                                  // tutorial points at one bar
    return `<span class="${warn ? 'warn' : ''}${on}">${G.STAT_NAME[k]}</span><span class="bar${on}" style="--c:var(--${k})"><i style="width:${v / max * 100}%"></i>${extra}</span><span class="val ${warn ? 'warn' : ''}${on}">${v}</span>`; };
  statsEl.innerHTML = row('xp', 150, `<s style="left:${G.JUNIOR_XP / 150 * 100}%"></s>`) + row('pin', 100) + row('ut', 100) + row('qh', 100);
  document.getElementById('who-line').textContent = FILES.rank + ' · ' + G.playerName(S) + (DRAFT ? ' · Ván nháp, không lưu' : '');
  hbBtn.hidden = !G.hasFlag(S, 'co_so_tay');
  // Lily 13/12: nút Sổ tay không ghi số nhiệm vụ nữa (dễ lẫn với số KPI "1/5" cạnh bên); số nằm ở tab Nhiệm vụ bên trong
  hbBtn.classList.toggle('flash', S.day >= 30 && S.missionsDone.length < HANDBOOK.missions.length);
  goalEl.textContent = goalText();
  // KPI tuần (Lily 13/12): never the list on the HUD, only where to read it (the KPI button, this floor's board); the button blinks until it is read
  const hint = S.part === 'over' || standIn ? '' : Kpi.kpiHint(S, boardWhere()), kEl = document.getElementById('kpi-line');
  kEl.hidden = !hint; kEl.textContent = kEl.dataset.short = hint;
  kpiBtn.hidden = !hint; kpiBtn.textContent = Kpi.kpiShort(S); kpiBtn.classList.toggle('flash', G.kpiFresh(S));
  const note = G.todaysSpecial(S, CARDS) ? null : G.cardById(CARDS, S.today.specialId)?.note, nEl = document.getElementById('day-note');
  nEl.hidden = !note; nEl.textContent = note || '';
  const ev = standIn || S.part === 'over' ? [] : G.eventLines(S), eEl = document.getElementById('event-line');
  eEl.hidden = !ev.length; eEl.textContent = ev.join(' · ');
  // tầng Junior: Na's progress, rules with an end (mì gói, trông hộ), the biên bản watch, invitations about to pause
  const fl = UP && !standIn && S.part !== 'over' ? [G.naLine(S), ...G.timedLines(S), G.watchLine(S), ...G.offerWarnings(S).map(w => w.line)].filter(Boolean) : [], fEl = document.getElementById('floor-lines');
  fEl.hidden = !fl.length; lines(fEl, fl);
}
const lines = (e, list) => e.replaceChildren(...list.flatMap((t, i) => i ? [document.createElement('br'), t] : [t]));
function goalText(){
  if (S.part === 'morning' && !S.today.cardDone) {
    const o = G.todaysOffer(S); if (o) return `${G.NPC_NAME[o.offer.npc] || o.offer.who} đang đợi bạn ở ${ROOM_NAME[o.offer.room] || o.offer.who}`;
    const c = G.todaysCard(S, CARDS); if (!c) return '';
    if (c.npc && c.room) return `${G.NPC_NAME[c.npc] || c.npc} đang đợi bạn ở ${ROOM_NAME[c.room] || c.room}`;
    if (c.room) return `Có chuyện đang chờ bạn ở ${ROOM_NAME[c.room]}`;
    return '';
  }
  if (S.part === 'afternoon' && G.todaysEvent(S, CARDS)) return 'Có chuyện vừa xảy ra…';
  if (S.part === 'afternoon') return S.today.action ? '' : afternoonPlaces();
  if (S.part === 'evening') return 'Xong việc hôm nay. Bấm "Tan làm" để sang ngày mới';
  return '';
}
const deltaChips = got => { const d = document.createElement('div'); d.className = 'deltas';
  for (const k of G.STATS) if (got[k]) d.insertAdjacentHTML('beforeend', `<span class="delta ${got[k] < 0 ? 'down' : ''}">${G.STAT_NAME[k]} ${got[k] > 0 ? '+' : '−'}${Math.abs(got[k])}</span>`);
  for (const [n, v] of Object.entries(got.close || {})) d.insertAdjacentHTML('beforeend', `<span class="delta ${v < 0 ? 'down' : ''}">Thân với ${G.NPC_NAME[n]} ${v > 0 ? '+' : '−'}${Math.abs(v)}</span>`);
  return d; };
const effectText = e => G.STATS.filter(k => e[k]).map(k => `${G.STAT_NAME[k]} ${e[k] > 0 ? '+' : '−'}${Math.abs(e[k])}`).join(' · ');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = G.fillName(text, S); return e; };
let toastQueue = [];
const notify = msg => { toastQueue.push(msg); };
function afterChange(){ for (const f of G.checkMissions(S, HANDBOOK)) notify(`Xong nhiệm vụ: ${f.mission.title}`); renderHUD(); if (!standIn) for (const m of G.perkNews(S, CARDS)) notify(m); save(); if (!standIn && !DRAFT) PROFILE.sync(S); }

/* -- modal (17:55, weekend, mini-game, handbook, closeness, end) -- */
const modalWrap = document.getElementById('modal-wrap'), modalEl = document.getElementById('modal');
function modal({eyebrow = '', title, nodes = [], actions = []}){
  modalEl.replaceChildren();
  if (eyebrow) modalEl.appendChild(el('div', 'eyebrow', eyebrow));
  const h = el('h2', null, title); h.id = 'modal-title'; modalEl.appendChild(h);
  nodes.forEach(n => modalEl.appendChild(typeof n === 'string' ? el('p', null, n) : n));
  if (actions.length) { const row = el('div', 'row'); for (const a of actions) { const b = el('button', 'btn' + (a.ghost ? ' ghost' : ''), a.label); b.onclick = a.onClick; row.appendChild(b); } modalEl.appendChild(row); }
  modalWrap.hidden = false; closeSheet(); modalEl.querySelector('.choice,.btn:not(.take)')?.focus();   // never auto-focus a Sổ tay "Nhận lời mời" (no ring, no Enter-to-accept)
}
const closeModal = () => { modalWrap.hidden = true; };
// one choice list for cards, wherever they show (sheet or modal)
function choiceList(c, onPick){
  const box = el('div', 'choices');
  if (G.autoResolves(S, c)) { const b = el('button', 'choice', 'Tiếp'); b.onclick = () => onPick(0); box.appendChild(b); return box; }
  G.choicesFor(S, c).forEach((ch, k) => { const b = el('button', 'choice'); b.innerHTML = `<b>${'ABCD'[k]}</b>`; b.append(G.fillName(ch.label, S)); b.onclick = () => onPick(ch.index); box.appendChild(b); });   // only choices whose requires hold, with their own index
  return box;
}
// faces react to a choice: you smile when Uy tín, Quan hệ or XP go up, worry when they drop; a colleague whose closeness moved smiles or frowns
const feel = Wd.feelings(); let moodAt = 0;
function react(got = {}){
  const up = (got.ut || 0) + (got.qh || 0) + (got.xp > 0 ? 1 : 0), down = Math.min(0, got.ut || 0) + Math.min(0, got.qh || 0) + Math.min(0, got.pin || 0);
  if (up > 0) feel.now(player, 'vui'); else if (down < 0) feel.now(player, 'lo');
  for (const [n, d] of Object.entries(got.close || {})) feel.now(NPCS[id3d(n)]?.c, d > 0 ? 'vui' : 'gian');
}
// at rest: tired when Pin is low; worried on a Friday with this week's KPI still open, or while the boss has news for you; whoever carries today's "!" looks surprised
function restMoods(){
  const k = G.kpiStatus(S), kpiDue = k && !k.done && !S.week?.scored && G.weekday(S.day) === 4;
  const mine = Wd.restingMood(S);
  feel.rest(player, mine !== 'thuong' ? mine : kpiDue || questId === 'tuan' ? 'lo' : 'thuong');
  for (const [id, n] of Object.entries(NPCS)) if (n.c) feel.rest(n.c, id === questId ? 'ngac' : 'thuong');
}
function resultNodes(res){
  react(res.got);
  const out = [];
  if (res.label) out.push(el('p', 'quote', 'Bạn chọn: ' + res.label));
  if (res.comment) out.push(el('p', 'comment', res.comment));
  if (res.after) out.push(el('p', 'note', res.after));                     // tầng Junior: what happens next (afterLine)
  if (res.gift) out.push(el('p', 'note', res.gift));                       // a gift from su-kien.json giftTables (Ông già Noel)
  out.push(deltaChips(res.got));
  return out;
}

/* -- morning: today's card -- */
function setupMorning(){
  questId = null; renderHUD(); dressForToday();
  if (S.part !== 'morning' || S.today.cardDone) return;
  const u = G.todaysUnlock(S, CARDS); if (u) return showUnlock(u);
  const sp = G.todaysSpecial(S, CARDS); if (sp) return showSpecial(sp);
  const k = G.kpiToAnnounce(S); if (k) return showKpi(k);
  const eg = G.eventGameToPlay(S); if (eg) return showEventGame(eg);
  if (G.isLastDay(S) && !S.today.dossierSeen) return showDossier();
  if (S.today.minigame) return showMinigame();
  const o = G.todaysOffer(S);                                                   // tầng Junior: the inviter waits instead of the morning card
  if (o) return (onMap(o.offer.room) ? G.roomOpen(S, o.offer.room) : o.offer.room in (F.OTHER_ROOMS || {})) ? waitFor(o.offer.npc, o.offer.room) : openOffer(null);   // a place no map of this run has open (quán trà sữa, phòng họp tầng 1): it comes as a message
  const c = G.todaysCard(S, CARDS);
  if (!c) { if (UP) G.endMorning(S); else S.part = 'afternoon'; afterChange(); return; }   // tầng Junior: endMorning settles a hidden KPI due today
  if (!c.room && c.stage && c.ui !== 'lockscreen') return runStage(c);        // a shared event card (su-kien-la.json, Tiệc tất niên): staged like a midday event
  if (!c.room || c.ui === 'lockscreen') return showPhoneCard(c);
  waitFor(c.npc, c.room);
}
// who waits for you this morning, where: their "!" (a card of another floor: nobody here, the goal line says where)
function waitFor(npc, room){
  if (!onMap(room)) return;
  if (npc === 'client' && F.CLIENT) { questId = 'client'; summonClient(WAIT[room]); }
  else if (!npc || !NPCS[id3d(npc)]) questId = ROOM_SPOT[room];                  // nobody of this map: the card opens at the room's spot
  else { questId = id3d(npc); const n = NPCS[questId];
    const guest = n.runs && !n.runs.includes(RUN_FLOOR);                           // works on another floor this run (chị Linh, anh Tùng moved up): comes down by elevator, like the client
    if (guest && !n.quest) { n.c.g.position.set(ELEV[0], 0, ELEV[1]); n.c.g.rotation.y = 0; }
    n.c.g.visible = true;
    if (HOME_ROOM[questId] !== room || guest) { summon(questId, WAIT[room]); n.quest.guest = guest; }
    else if (n.wander) summon(questId, n.at); }                                   // a wanderer waits at their own desk
}
// 08:29 special day (cards.json type special_day): the news, one choice, today's rules in a note; then the normal morning
function showSpecial(c){
  const eyebrow = `${G.dayName(S)} · 08:29 · ${c.event ? 'Event ' + (G.eventById(c.event)?.name || '') : 'Ngày đặc biệt'}`;
  const note = [c.note, G.isExtraDay(S) && `Ngày ngoài lịch: không tính vào ${G.TOTAL_DAYS} ngày thực tập. ${G.wellReturns(S, CARDS) ? `Báo cáo còn thiếu mảnh: tan làm hôm nay, sáng mai giếng sẽ kéo bạn về 2005 thêm một ngày, ngày ${S.day} chờ đến khi bạn tìm đủ.` : `Tan làm hôm nay, sáng mai bạn quay lại đúng ngày ${S.day} như cũ.`}`].filter(Boolean).map(x => el('p', 'note', x));
  const intro = S.today.again && G.eventById(c.event)?.shards?.again || G.cardIntro(S, c);   // the well again (shards still missing): it says so
  modal({eyebrow, title:c.title, nodes:[el('p', null, intro), ...note, choiceList(c, i => {
    const res = G.chooseOption(S, c, i); S.today.specialPick = i; if (c.event && !DRAFT) PROFILE.markEvent(G.eventKey(c.event), S.runId); afterChange(); dressForToday();
    modal({eyebrow, title:c.title, nodes:[...resultNodes(res), ...note], actions:[{label:'Vào làm', onClick:() => { closeModal(); setupMorning(); }}]});
  })]});
}
// Monday of a KPI week (nhip-choi.json): anh Tuấn's sticky note. Nhận: missing it costs nothing. Làm lơ: no KPI this week,
// and a random 2-5 off Pin, Uy tín or Quan hệ right away (Lily 15/11). Lily 13/12: the note lists 2-5 tasks; met = every task done.
function showKpi(k){
  const reward = effectText(k.reward), [lo, hi] = G.KPI_IGNORE_COST, eyebrow = `${G.dayName(S)} · KPI tuần ${S.week.n}`, many = k.tasks.length > 1;
  const note = el('p', 'quote'); lines(note, many ? [...k.tasks.map(t => `• ${t.title}`), 'Hạn: 17:55 thứ Sáu.'] : [`"${k.title}. Hạn: 17:55 thứ Sáu."`]);
  modal({eyebrow, title:k.title, nodes:[el('p', null, RHYTHM.kpi.intro), note,
      el('p', 'note', `Nhận việc · Đạt${many ? ` (xong cả ${k.tasks.length} việc)` : ''}: ${reward}. Chưa đạt: không sao, tuần sau làm tiếp. Danh sách được ghim lên ${boardWhere() || 'bảng KPI'} và trong Sổ tay (nút KPI).`),
      el('p', 'note', `Làm lơ · Tuần này không có KPI, nhưng mất ngay ${lo}–${hi} điểm của một chỉ số ngẫu nhiên (${G.KPI_IGNORE_STATS.map(x => G.STAT_NAME[x]).join(', ')}).`)],
    actions:[{label:'Nhận việc', onClick:() => { G.kpiSeen(S); save(); closeModal(); setupMorning(); }},
             {label:'Làm lơ', ghost:true, onClick:() => {
               const r = G.kpiIgnore(S); afterChange(); if (!r) { closeModal(); return setupMorning(); }
               const lost = -(r.got[r.stat] || 0);
               modal({eyebrow, title:'Bạn làm lơ KPI tuần', nodes:[el('p', 'comment', RHYTHM.kpi.ignoreLine || ''),
                   el('p', 'note', `Bị trừ: ${G.STAT_NAME[r.stat]} −${lost}${lost < r.amount ? ` (mức trừ ${r.amount}, nhưng chỉ số đã chạm đáy)` : ''}. Tuần này không có KPI, tối thứ Sáu anh Tuấn không chấm.`),
                   deltaChips(r.got)],
                 actions:[{label:'Vào làm', onClick:() => { closeModal(); setupMorning(); }}]});
             }}]});
}
// "Thứ Sáu áo cam": colleagues (and you, if you said yes) wear the day's shirt colour; any other day, back to their own.
// rules.look dresses the whole floor for the day (dayLook below)
function dressForToday(){
  G.openTodaysRooms(S, CARDS); applyRooms();   // rules.openRooms: the party's room is open today only (a save from before 28/12 may be on Tiệc tất niên with the canteen closed)
  dayLook(G.rulesToday(S, CARDS).look);
  const color = G.rulesToday(S, CARDS).shirt || null, who = [...F.PEOPLE.filter(id => NPCS[id]).map(id => [id, NPCS[id].c]), ['player', player]];   // colleagues dress for the day, the cook keeps her apron
  for (const [id, c] of who) {
    const own = (id === 'player' ? P.shirt : NPCS[id].look.shirt) || P.shirt, wear = color && (id !== 'player' || S.today.specialPick === 0) ? color : own;
    c.g.traverse(m => { if (m.isMesh && m.userData.shirt) m.material = charMat(wear); });   // makeChar marks the shirt meshes
  }
}
// rules.look "gieng_than" (event Giếng thần, Lily 19/11): the floor of 2005 seen through an old legend. Dusk indigo sky, warm lantern
// light, crimson uniforms (rules.shirt), paper lanterns over the corridor, the stone well in the lobby with glowing shards (decor only, nothing to click) above it.
// Inspired by the mood only: no names, characters or logos from any existing work. Built once, shown only on that day.
const LOOKS3D = F.LOOKS || {};
const DEFAULT_LOOK = {bg:scene.background.clone(), sky:hemi.color.clone(), ground:hemi.groundColor.clone(), hemi:hemi.intensity, sun:sun.color.clone(), sunI:sun.intensity};
const lookProps = {};
function dayLook(id){
  const L = LOOKS3D[id] || null; if ((L ? id : null) === lookNow) return; lookNow = L ? id : null;
  const v = L || DEFAULT_LOOK;
  scene.background.set(v.bg); hemi.color.set(v.sky); hemi.groundColor.set(v.ground); hemi.intensity = v.hemi; sun.color.set(v.sun); sun.intensity = v.sunI;
  for (const [k, g] of Object.entries(lookProps)) g.visible = k === lookNow;
  if (L && !lookProps[id]) { lookProps[id] = L.build(kit); scene.add(lookProps[id]); }
  for (const k of Object.keys(LOOKS3D)) document.body.classList.toggle('look-' + k, k === lookNow);   // page tokens follow (CSS body.look-…)
}
function animateLook(t){ if (!reduce) LOOKS3D[lookNow]?.animate?.(t); }
// 08:29 room opening (MO_CANTEEN, MO_MEETING): a modal announcement, then the normal morning
function showUnlock(u){
  if (u.stage || u.openScene) return showUnlockScene(u);
  const rooms = [u.unlocks].flat().map(r => ROOM_NAME[r]).filter(Boolean), opened = rooms.length ? rooms.join(', ') : null;
  modal({eyebrow:`${G.dayName(S)} · 08:29 · ${opened ? opened + ' mở cửa' : G.cardById(CARDS, u.id)?.title || ''}`, title:u.title, nodes:[el('p', null, G.cardIntro(S, u)), choiceList(u, i => {
    const res = G.chooseOption(S, u, i); applyRooms(); afterChange();
    const sc = u.choices[i]?.scene;
    modal({eyebrow: opened ? `${opened} đã mở` : G.dayName(S), title:u.title, nodes:resultNodes(res), actions:[{label: sc ? sc.open || 'Xem cảnh' : 'Vào làm', onClick:() => { closeModal(); if (sc) showCanteenScene(sc); else setupMorning(); }}]});
  })]});
}
// what the save says is open: remove those barriers, bring cô Ba in once the canteen opens
// every static mesh whose centre sits in a room that opens later (outer walls just outside the floor count too)
let ROOM_MESH = null;
function roomMeshes(){
  const gateParts = new Set(Object.values(GATES).flat().flatMap(g => g.meshes)), out = {}, box3 = new T.Box3(), v = new T.Vector3(), e = .07;
  for (const room of Object.keys(GATES)) { const r = ROOMS.find(q => q.id === room);
    const x0 = r.x0 - (r.x0 === 0 ? .6 : 0), z0 = r.z0 - (r.z0 === 0 ? .6 : 0), x1 = r.x1 + (r.x1 === W ? .6 : e), z1 = r.z1 + (r.z1 === D ? .6 : e);
    out[room] = scene.children.filter(m => m.isMesh && !gateParts.has(m) && (box3.setFromObject(m).getCenter(v), v.x >= x0 && v.x <= x1 && v.z >= z0 && v.z <= z1)); }
  return out;
}
function applyPeople(){ for (const [id, n] of Object.entries(NPCS)) if (!n.quest) n.c.g.visible = shown(id); }   // nobody waits in a room that is still closed
function applyRooms(){
  let changed = false;
  ROOM_MESH ||= roomMeshes();
  for (const [room, list] of Object.entries(ROOM_MESH)) { const open = G.roomOpen(S, room);   // closed: grey floor and bare walls, nothing inside
    list.forEach(m => { if (m.userData.floor) m.material[2] = open ? m.userData.floor.open : m.userData.floor.closed; else if (!m.userData.shell) m.visible = open; }); }
  for (const [room, gates] of Object.entries(GATES)) {
    const open = G.roomOpen(S, room);
    for (const g of gates) { const i = blockers.indexOf(g.rect), shown = i >= 0;
      if (open === !shown) continue; changed = true;
      g.meshes.forEach(m => m.visible = !open);
      if (open) blockers.splice(i, 1); else blockers.push(g.rect); }
  }
  applyPeople();
  if (changed) buildGrid();
  paintAdvent();   // Lịch Advent waits until every room of the floor is open (engine floorAllOpen): the last room opening hangs it
}
const afternoonPlaces = () => F.afternoonPlaces(S, G);
function openCard(id){
  const c = G.todaysCard(S, CARDS);
  talkId = id; sheetAction(null);
  document.getElementById('sheet-eyebrow').textContent = `${G.dayName(S)} · ${c.npc ? (HOT[id3d(c.npc)]?.title || G.NPC_NAME[c.npc]) : 'Kịch bản hôm nay'}`;
  document.getElementById('sheet-title').textContent = G.fillName(c.title, S);
  const body = document.getElementById('sheet-body');
  if (c.sceneAt === 'trasua') { body.replaceChildren(el('p', null, G.cardIntro(S, c))); sheetAction(`Xuống quán cùng ${withWhom(c.npc)}`, () => goShop(c));
    for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
    sheet.hidden = false; document.getElementById('hint').hidden = true; return; }
  body.replaceChildren(el('p', null, G.cardIntro(S, c)), choiceList(c, i => {
    const res = G.chooseOption(S, c, i); release(id); questId = null; afterChange();
    body.replaceChildren(...resultNodes(res), el('p', 'note', afternoonPlaces() + '.')); // "Đóng" closes it
  }));
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  sheet.hidden = false; document.getElementById('hint').hidden = true;
}
function showPhoneCard(c){ showCardModal(c, `${G.dayName(S)} · Điện thoại rung`, 'Đi làm thôi'); }
// one card in the centred modal: a phone message (lock screen when ui "lockscreen"), a midday event or an afternoon card with no staged scene
function showCardModal(c, eyebrow, button = 'Tiếp tục'){
  feel.now(player, 'ngac', 2000);
  const intro = el('p', null, G.cardIntro(S, c));
  modal({eyebrow, title:c.title, nodes:[...(c.ui === 'lockscreen' ? [lockScreen(c)] : []), intro, choiceList(c, i => {
    const res = G.chooseOption(S, c, i); afterChange();
    modal({eyebrow, title:c.title, nodes:resultNodes(res), actions:[{label: S.part === 'over' ? 'Tiếp' : button, onClick:() => { closeModal(); if (S.part === 'over') showFinale(); else if (S.part === 'evening' && !S.today.action) showEvening(); else setupMorning(); }}]});
  })]});
}
// Lock screen (Plan story: "thông báo hiện lần lượt kiểu màn hình khóa"): the notifications drop in one by one, then the card's question
function lockScreen(c){
  const box = el('div', 'lock'), who = c.uiNote && !/^hiện /.test(c.uiNote) ? c.uiNote : G.NPC_NAME[c.npc] || 'Tin nhắn';
  box.append(el('div', 'lock-time', /^\d{1,2}:\d{2}/.exec(c.intro || '')?.[0] || TIME[S.part] || ''), el('div', 'lock-who', who));
  (c.messages?.length ? c.messages : []).forEach((m, i) => { const n = el('div', 'lock-msg', m); n.style.animationDelay = (reduce ? 0 : i * .9) + 's'; box.appendChild(n); });
  return box;
}
// the inviter's morning (danh-gia-junior.json endings[].offer): take it (the run ends here, asked twice) or think it over (it stays in the Sổ tay)
function openOffer(id){
  const e = G.todaysOffer(S), eyebrow = `${G.dayName(S)} · Lời mời · ${e.offer.who}`, box = el('div', 'choices');
  const body = id ? document.getElementById('sheet-body') : el('div');   // id null: in the modal (a message), not at a person
  const take = el('button', 'choice'); take.innerHTML = '<b>A</b>'; take.append('Nhận lời'); take.appendChild(el('small', null, 'Kết thúc ván ở kết cục này')); take.onclick = () => confirmOffer(e);
  const later = el('button', 'choice'); later.innerHTML = '<b>B</b>'; later.append('Để em cân nhắc'); later.appendChild(el('small', null, 'Lời mời vẫn nằm trong Sổ tay, chừng nào còn đủ mốc'));
  later.onclick = () => { G.laterOffer(S); if (id) release(id); questId = null; afterChange(); body.replaceChildren(el('p', 'comment', 'Bạn cất lời mời vào Sổ tay.'), el('p', 'note', afternoonPlaces() + '.'));
    if (!id) modal({eyebrow, title:e.title, nodes:[...body.childNodes], actions:[{label:'Đi làm thôi', onClick:closeModal}]}); };
  box.append(take, later);
  body.replaceChildren(el('p', null, e.offer.line), box);
  if (!id) return modal({eyebrow, title:e.title, nodes:[body]});
  talkId = id; sheetAction(null);
  document.getElementById('sheet-eyebrow').textContent = eyebrow; document.getElementById('sheet-title').textContent = e.title;
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  sheet.hidden = false; document.getElementById('hint').hidden = true;
}
// "Nhận là hết ván" (danh-gia-junior.json text.confirm): "Nhận và kết thúc" asks a second press ("Bấm lần nữa để ký")
function confirmOffer(e){
  let armed = false;
  const take = ev => { if (!armed) { armed = true; ev.target.textContent = 'Bấm lần nữa để ký'; return; }
    closeModal(); closeSheet(); if (G.acceptOffer(S, e.id)) { questId = null; afterChange(); showFinale(); } };
  modal({eyebrow:'Nhận là hết ván', title:e.title, nodes:[el('p', null, 'Nhận kết cục này là kết thúc ván. Bạn sẽ không chơi tiếp được ván này.')],
    actions:[{label:'Chơi tiếp', ghost:true, onClick:() => { closeModal(); if (G.todaysOffer(S) && !questId) setupMorning(); }}, {label:'Nhận và kết thúc', onClick:take}]});
}
// milestone morning: today's game from the library (minigames.json), played full screen, graded by the engine
let mgRunning = false;
const badgeName = f => REVIEW.badges[f]?.name || f;
async function showMinigame(){
  const game = G.todaysMinigame(S); if (!game || mgRunning) return;
  mgRunning = true; closeSheet();
  const eyebrow = `${G.dayName(S)} · Mini-game`;
  const res = await runMinigame(G.perkGame(S, game), {eyebrow, hasFlag: f => G.hasFlag(S, f), badgeName});   // anh Tuấn's perk: more time
  mgRunning = false;
  const {grade} = G.gradeFor(S, game, res.score), gradeName = Object.fromEntries(G.minigameGrades())[grade];
  const got = G.playMinigame(S, grade, res.extras || []); afterChange();
  modal({eyebrow, title:`${game.name}: ${gradeName}`, nodes:[el('p', null, res.detail), el('p', 'comment', game.lines?.[grade] || ''), deltaChips(got),
      el('p', 'note', S.part === 'evening' ? 'Tiếp theo: phán quyết của anh Tuấn.' : afternoonPlaces() + '.')],
    actions:[{label:'Tiếp tục', onClick:() => { closeModal(); if (S.part === 'evening') showEvening(); else renderHUD(); }}]});
}
// live event (su-kien.json): every shard found, so this morning the pieces get put together. Once per run; no perks (they belong to milestone games)
async function showEventGame({event, game}){
  if (mgRunning) return; mgRunning = true; closeSheet();
  const eyebrow = `${G.dayName(S)} · Event ${event.name}`;
  const res = await runMinigame(game, {eyebrow, hasFlag: f => G.hasFlag(S, f), badgeName});
  mgRunning = false;
  const grade = G.gradeOf(game, res.score), gradeName = Object.fromEntries(G.minigameGrades())[grade];
  const got = G.playEventGame(S, event.id, grade, res.extras || []); afterChange();
  const won = G.hasFlag(S, event.shards.badge) ? [el('p', 'note', `Huy hiệu mới: ${badgeName(event.shards.badge)}. Xem trong Bộ sưu tập.`)] : [];
  modal({eyebrow, title:`${game.name}: ${gradeName}`, nodes:[el('p', null, res.detail), el('p', 'comment', game.lines?.[grade] || ''), deltaChips(got), ...won],
    actions:[{label:'Vào làm', onClick:() => { closeModal(); setupMorning(); }}]});
}
// day 40, part 1: anh Tuấn reads three badges from your file (danh-gia.json)
function showDossier(){
  const picks = G.dossier(S, REVIEW); save();
  const nodes = [el('p', null, REVIEW.dossier.intro)];
  if (picks.length < REVIEW.dossier.pick) nodes.push(el('p', 'comment', REVIEW.dossier.thin));
  for (const f of picks) { const row = el('div', 'mission'); row.innerHTML = '<i class="tick">★</i><span></span><small></small>';
    row.querySelector('span').append(el('b', null, REVIEW.badges[f].name), el('br'), el('span', 'comment', REVIEW.badges[f].line)); nodes.push(row); }
  modal({eyebrow:`${G.dayName(S)} · 09:00 · Phòng sếp`, title:'Anh Tuấn lật hồ sơ', nodes,
    actions:[{label: S.today.minigame ? 'Vào phần hỏi đáp' : 'Tiếp', onClick:() => { S.today.dossierSeen = true; save(); closeModal(); setupMorning(); }}]});
}

/* -- afternoon: one free action, offered at four places -- */
const wanderers = () => F.WANDER.ids.filter(shown);
const sittingNow = () => wanderers().filter(n => NPCS[n].wander?.phase === 'sitting' && !NPCS[n].quest);
function pickSenior(){ const all = wanderers(), free = all.filter(n => !NPCS[n].quest && NPCS[n].wander?.phase === 'desk'); const list = free.length ? free : all; return list[Math.floor(Math.random() * list.length)]; }
function actionsFor(id){
  const at = G.placeActions();   // the run's afternoon actions by place (nhip-choi*.json)
  if (isGossip(id)) return (at[F.WANDER.room] || []).includes('tam_chuyen') ? ['tam_chuyen'] : [];   // a Junior run downstairs gossips in the pantry, not here
  return (at[HOT_PLACE[id]] || []).filter(a => a !== 'tam_chuyen'); // gossip only by clicking the person sitting there, never from Cô Ba's counter
}
function appendGameExtras(id, body){
  const ids = actionsFor(id); if (!ids.length) return;
  if (S.part === 'morning' && !S.today.cardDone) { body.appendChild(el('p', 'note', 'Xong chuyện buổi sáng rồi mới đến lượt chiều.')); return; }
  if (S.part !== 'afternoon' || S.today.action) return;
  const box = el('div', 'choices'), ctx = {sitting:sittingNow()};
  for (const a of ids) {
    const av = G.actionAvailable(S, a, ctx), b = el('button', 'choice');
    const extra = a === 'tam_chuyen' ? ` với ${G.NPC_NAME[storyId(id)]}` : '';
    b.innerHTML = `<b>Chiều</b>`; b.append(G.actionById(a).label + extra); b.appendChild(el('small', null, av.ok ? effectText(G.actionById(a).effects) || 'Không tốn gì' : av.why));
    b.disabled = !av.ok; b.onclick = () => doAfternoon(a, body, id); box.appendChild(b);
  }
  body.appendChild(box);
}
function doAfternoon(a, body, id){
  const res = G.doAction(S, a, {sitting:sittingNow(), partner:id, senior:pickSenior()}); afterChange();
  body.replaceChildren(el('p', 'comment', res.line), deltaChips(res.got));
  sheetAction('Tan làm', () => { closeSheet(); showEvening(); });
}

/* -- 17:55, weekend, end -- */
// Day's work done (card + afternoon action) but the summary was closed: keep a way to end the day on screen.
const leaveBtn = document.getElementById('leave-work');
leaveBtn.onclick = () => { closeSheet(); showEvening(); };
function showEvening(){
  S.part = 'evening'; renderHUD(); save();
  if (G.endOfDay(S, CARDS)) { save(); return showFinale(); }   // CARDS: Tiệc tất niên's star of the year goes into today's notes
  const fc = G.forcedCard(S, CARDS); if (fc) { save(); return showCardModal(fc, `${G.dayName(S)} · 17:55`); }   // tầng Junior: phòng họp riêng
  const d = S.today.delta;
  modal({eyebrow:`${G.dayName(S)} · 17:55`, title:'Tan làm', nodes:[
    ...(S.today.notes.length ? S.today.notes.slice(-3).map(n => el('p', 'comment', n)) : [el('p', 'comment', 'Một ngày bình thường. Đáng ngờ.')]),
    deltaChips(d), S.stats.pin < 20 ? el('p', 'note', 'Pin dưới 20. Về 0 là burnout, nên chiều mai ghé cô Ba nhé.') : el('span')],
    actions:[{label:'Về phòng trọ', onClick:() => { closeModal(); G.goHome(S); goHome(); }}]});
}
// 17:55 -> the rented room (phong-tro.html): night messages, the bed, the weekend. It sends the player back here in the morning.
const fadeEl = document.getElementById('fade');
// the draft ends at 17:55: no rented room, no shop (both would carry the draft into the real save)
function endDraft(){
  const well = DRAFT.rules?.shard;   // Giếng thần comes back from 2005; another event's day simply ends (Tiệc tất niên)
  modal({eyebrow:'Ván nháp · không lưu', title: well ? 'Về lại năm 2026' : 'Hết ngày thử', nodes:[`Ngày thử ${DRAFT.title} kết thúc ở đây. Ván nháp không được lưu, ván thật của bạn vẫn nguyên như cũ.`],
    actions:[{label:'Về ván thật', onClick:() => { location.href = location.pathname; }}, {label:'Thử lại từ đầu', ghost:true, onClick:() => location.reload()}]});
}
async function goHome(){
  if (DRAFT) return endDraft();
  const card = Wd.homeCard(G.weekdayName(S.day), S.day);
  Wd.paintFade(card); Wd.carryFade(card); fadeEl.classList.add('on'); await store.save(S); await new Promise(r => setTimeout(r, 600));
  location.href = 'phong-tro.html#s=' + encodeURIComponent(JSON.stringify(S));
}
// the milk tea shop downstairs (tra-sua.html): with today's card (its choices play there), or a free visit once it is known
const withWhom = n => n === 'tuan' ? 'sếp' : G.NPC_NAME[n].replace(/^./, ch => ch.toLowerCase()); // "chị Hằng", "anh Tùng", "sếp"
// another office floor of this run (thang máy): same day, same part of the day; you step out of its elevator
async function goFloor(n){
  const card = {eyebrow:`${G.weekdayName(S.day)} · ${TIME[S.part] || ''}`, title:`Tầng ${n}`, sub: n === '1' ? 'Sảnh, căng tin. Chị Mai vẫn ngồi ở quầy.' : 'Khu Junior. Thẻ ra vào đã quẹt được.'};
  closeSheet(); Wd.paintFade(card); Wd.carryFade(card); fadeEl.classList.add('on'); await store.save(S); await new Promise(r => setTimeout(r, 600));
  location.href = G.MAP_PAGES[n] + '#from=thangmay&s=' + encodeURIComponent(JSON.stringify(S));
}
async function goShop(c = null){
  if (DRAFT) return endDraft();
  const card = c ? {eyebrow:`${G.weekdayName(S.day)} · 10:15`, title:'Quán trà sữa', sub:`Xuống tầng trệt cùng ${withWhom(c.npc)}.`}
                 : {eyebrow:`${G.weekdayName(S.day)} · ${S.part === 'afternoon' ? '15:00' : '17:30'}`, title:'Quán trà sữa', sub:'Thang máy xuống tầng trệt. Mùi trân châu lên tận cửa.'};
  closeSheet(); Wd.paintFade(card); Wd.carryFade(card); fadeEl.classList.add('on'); await store.save(S); await new Promise(r => setTimeout(r, 600));
  location.href = 'tra-sua.html#s=' + encodeURIComponent(JSON.stringify(S));
}
// day 40, part 3a: everyone in danh-gia.json gather.people walks to the meeting room (chị Mai stays at the lobby);
// anh Tuấn and the player stand at the head of the room by the screen; the camera zooms in, then the verdict

let camFocus = null, focusHalf = [6, 5.6];
const focusZoom = () => Math.max(1, Math.min(cam.right / focusHalf[0], cam.top / focusHalf[1])); // the meeting room fills the view, on a phone too

// shared by the verdict and the canteen opening: walk a group to their spots (or place them at once), then resolve
// assign: [[3D id, {x, z, rot, sit?, y?}]]; ps: the player's spot {x, z, rot, sit?, teleport?}
let sceneSit = null; // player sits on a chair/stool during a scene (value = seat height, see sitPose)
function sceneGroup(assign, ps, instant){
  return new Promise(resolve => {
    for (const [id, spot] of assign) {
      const n = NPCS[id]; if (!n) continue;
      const w = n.wander; if (w) { if (w.seat) taken.delete(w.seatK); w.seat = null; w.phase = 'desk'; w.hold = 0; }
      n.c.g.visible = true; n.c.g.position.y = 0; n.quest = {phase:'going', spot};
      if (instant || !planPath(n.c, spot.x, spot.z)) n.c.path = [];            // no route (or a reload): appear in place
    }
    pendingHot = null;
    if (instant || ps.teleport) { player.path = []; player.g.position.set(ps.x, 0, ps.z); }
    else if (!planPath(player, ps.x, ps.z)) player.path = [];
    const t0 = performance.now();
    const done = () => {
      const late = performance.now() - t0 > 9000;                                // nobody waits more than 9 s for a slow walker
      const all = Object.values(NPCS).every(n => !n.quest || n.quest.phase !== 'going') && !player.path.length;
      if (!all && !late) return setTimeout(done, 200);
      for (const n of Object.values(NPCS)) if (n.quest?.phase === 'going') n.c.path = [];
      player.path = []; player.g.position.set(ps.x, 0, ps.z); player.g.rotation.y = ps.rot; sceneSit = ps.sit ? (ps.y ?? .45) : null;
      setTimeout(resolve, instant ? 50 : 700);
    };
    done();
  });
}
// the meeting room, used for the verdict (day 40) and the room's opening (day 10): anh Tuấn at the head, the others seated, you beside anh Tuấn
function meetingScene(people, instant){
  closeSheet(); closeModal(); questId = null; cutscene = true;
  const sp = SPOTS.meeting; focusOn(sp);
  const {assign, ps} = stageAssign(sp, people);
  return sceneGroup(assign, ps, instant).then(() => assign);
}
/* -- staged events (cards.json stage, Lily 15/11): "!" over you, a scene change, everyone in place, then the story -- */
// Named spots on this map (stage.spot). Each says where you stand and where the people listed in stage.people go:
// people: one place per person in order · lead: anh Tuấn's place · seats: chairs, in order · crowd: a ring around you · keep: stays where they are.
const SPOTS = {...F.SPOTS, ...OUTSIDE}; // named spots on this map (stage.spot): see the map module; plus the set outside the building (canh-ket-cuc.js)
const seatSpot = q => q.seat == null ? q : (t => ({x:t[0], z:t[1], rot:t[2], sit:true, y:q.y}))(SEATS[q.seat]);
function focusOn(sp){
  focusHalf = sp.half; const c = new T.Vector3(sp.focus[0], 0, sp.focus[1]);
  camFocus = innerHeight > innerWidth ? c.add(new T.Vector3(sp.phoneShift ?? 1.2, 0, sp.phoneShift ?? 1.2)) : c; // phone: lift the scene above the dialog
}
// people (story ids) -> [[3D id, spot]] + your own spot; ids not in NPCS (client, extras) come back in `others`
function stageAssign(sp, people){
  const ps = seatSpot(sp.player), assign = [], others = [];
  let k = 0, seat = 0;
  const ring = sp.crowd ? ringAround(ps, people.length) : null;
  for (const story of people) {
    const id = id3d(story), place = sp.crowd ? ring[k] : id === 'boss' && sp.lead ? sp.lead : sp.seats ? sp.seats[seat++] : sp.people?.[Math.min(k, sp.people.length - 1)];
    k++; if (!place) continue;
    if (place.keep) continue;
    if (NPCS[id]) assign.push([id, seatSpot(place)]); else others.push([story, seatSpot(place)]);
  }
  return {assign, ps:{...ps, teleport:true}, others};
}
// spots in a ring around a point, walkable and not on top of each other (the faint scene and the fire alarm)
function ringAround(P, n){
  const spots = [];
  for (const r of [1.5, 2.2, 2.9, 3.6]) for (let k = 0; k < 16 && spots.length < n; k++) {   // voxel heads are ~.95 wide: keep 1.05 between people so heads never touch
    const a = k * Math.PI / 8 + .4, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
    if (free(x, z) && !spots.some(q => Math.hypot(q.x - x, q.z - z) < 1.05)) spots.push({x, z, rot: Math.atan2(P.x - x, P.z - z)});
  }
  return spots;
}
// people who only appear in events (sếp tổng…): built once from world.js NPC_LOOKS, hidden when the scene ends
const EXTRA = {};
function extraChar(id){ if (!EXTRA[id]) { EXTRA[id] = makeChar(Wd.NPC_LOOKS[id] || KC.LOOKS[id] || {}); } EXTRA[id].g.visible = true; return EXTRA[id]; }
let meBubble = 0; const meBubbleEl = document.createElement('div'); meBubbleEl.className = 'chip quest'; meBubbleEl.innerHTML = ICON.alert; meBubbleEl.hidden = true; meBubbleEl.setAttribute('aria-hidden', 'true');
document.getElementById('tags').appendChild(meBubbleEl);
async function runStage(c){
  const st = {...c.stage, ...c.stage?.floors?.[F.id]}, sp = SPOTS[st.spot]; if (staging) return;   // floors: this floor's own spot and people (a shared card, su-kien-la.json)
  if (!sp) return showCardModal(c, `${G.dayName(S)} · ${c.id === S.today.afternoonCardId ? 'Buổi chiều' : c.id === S.today.cardId ? 'Buổi sáng' : 'Giữa buổi'}${ROOM_NAME[c.room] ? ' · ' + ROOM_NAME[c.room] : ''}`);   // tầng Junior: midday events and afternoon cards have no staged spot
  staging = true; closeSheet(); questId = null; cutscene = true; player.path = []; pendingHot = null;
  meBubble = 99; await wait(reduce ? 600 : 1300); meBubble = 0;                // 1. "!" over your head
  const v = sp.guest && st.visitor;                                               // stage.visitor: someone comes out of the elevator first, then the people walk over
  const card = {eyebrow:`${G.weekdayName(S.day)} · ${st.time}`, title:c.title, sub:sp.name};
  const {assign, shown} = v ? await visitorArrives(v, sp, st.people || [], card, st.time) : await enterStage(sp, st.people || [], card, st.time);   // 2-3. scene change, everyone in place
  const close = document.getElementById('sheet-close'), body = document.getElementById('sheet-body');   // 4. the story
  document.getElementById('sheet-eyebrow').textContent = `${G.dayName(S)} · ${st.time} · ${sp.name}`; document.getElementById('sheet-title').textContent = G.fillName(c.title, S);
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  body.replaceChildren(el('p', null, G.cardIntro(S, c)), choiceList(c, async i => {
    const res = G.chooseOption(S, c, i); afterChange();
    if (v) { sheet.hidden = true; await visitorGives(v, sp, assign, shown, res.giftItem); sheet.hidden = false; }   // the gifts change hands before the result
    body.replaceChildren(...resultNodes(res), el('p', 'note', afternoonPlaces() + '.'));
    sheetAction(st.button || 'Tiếp tục', () => {                                   // everyone back to their own place
      close.hidden = false; closeSheet(); cutscene = false; camFocus = null; sceneSit = null; staging = false; stageTime = null;
      if (v) visitorLeaves(v);
      if (sp.player.seat != null) { const t = SEATS[sp.player.seat]; player.g.position.set(t[3], 0, t[4]); }   // off the stool, beside it
      if (!G.roomOpen(S, roomAt(player.g.position.x, player.g.position.z)?.id)) arriveByElevator();   // never left inside a room whose doors are still barred (Lily 28/12)
      for (const [id] of assign) release(id);
      for (const [story, ch] of shown) { if (story === 'client') release('client'); else ch.g.visible = false; }
      renderHUD();
    });
  }));
  close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
}
/* -- stage.visitor (Lily 16/12, ông già Noel thật): out of the elevator to the spot's guest place, the people walk over and stand around,
   after the choice a gift prop for each of them, and for you the gift itself when the choice gave a furniture item (the box opens into it) -- */
async function visitorArrives(v, sp, people, card, time){
  const {ps} = await enterStage(sp, [], card, time), ch = extraChar(v.who), [gx, gz] = sp.guest;
  if (v.carry !== false) KC.carryOnBack(prop(`bao_tai#${v.who}`), ch);
  ch.path = []; ch.g.position.set(ELEV[0], 0, ELEV[1]); ch.g.rotation.y = 0; doorTarget = 1;
  await wait(500); speaker = ch; await walkExtra(ch, gx, gz); doorTarget = 0;   // "Ho ho ho" over his head on the way
  const P = player.g.position; ch.g.rotation.y = Math.atan2(P.x - gx, P.z - gz); player.g.rotation.y = Math.atan2(gx - P.x, gz - P.z);
  await wait(700); speaker = null;
  const ring = ringAround({x:gx, z:gz}, people.length + 3).filter(q => Math.hypot(q.x - P.x, q.z - P.z) > 1.05).slice(0, people.length);   // around him, not on you
  const assign = [], shown = [];
  people.forEach((story, k) => { const q = ring[k], id = id3d(story); if (!q) return;
    if (NPCS[id]) assign.push([id, q]); else { const e = extraChar(story); e.path = []; e.g.position.set(q.x, 0, q.z); e.g.rotation.y = q.rot; shown.push([story, e]); } });
  await sceneGroup(assign, {...ps, x:P.x, z:P.z, rot:player.g.rotation.y, teleport:true}, false);   // they come over on foot
  return {assign, shown};
}
async function visitorGives(v, sp, assign, shown, item){
  const ch = EXTRA[v.who], turn = c => { const a = c.g.position, b = ch.g.position; ch.g.rotation.y = Math.atan2(a.x - b.x, a.z - b.z); };
  for (const c of [...assign.map(([id]) => NPCS[id].c), ...shown.map(([, e]) => e)]) { turn(c); handTo(`${v.gift}#${c.g.id}`, c); await wait(450); }
  const it = item && FURNITURE.items.find(x => x.id === item); if (!it) return;
  const P = player.g.position, B = ch.g.position; focusHalf = [3.2, 2.6]; camFocus = new T.Vector3((P.x + B.x)/2, 0, (P.z + B.z)/2);   // closer, on the two of you
  turn(player); await wait(600); give(`${v.gift}#player`, 'player'); await wait(1100);
  prop(`${v.gift}#player`).removeFromParent(); held.get(player)?.delete(`${v.gift}#player`);
  propObj[`item#${it.id}`] ||= KC.miniItem(it, mat); give(`item#${it.id}`, 'player');   // the box opens: the very thing that goes home
  await wait(500); player.g.rotation.y = Math.PI/4; KC.holdUp(prop(`item#${it.id}`), player); await wait(2200);   // you turn round and hold it up for everyone
  focusOn(sp);
}
function visitorLeaves(v){
  const ch = EXTRA[v.who]; dropProps(); if (!ch) return; if (v.carry !== false) KC.carryOnBack(prop(`bao_tai#${v.who}`), ch);   // the gifts are given, the sack goes back with him
  walkExtra(ch, ELEV[0], ELEV[1] + .3, () => { doorTarget = 1; }).then(async () => { await wait(400); ch.g.visible = false; for (const p of [...ch.g.children]) if (p.userData.prop) p.removeFromParent(); doorTarget = 0; });
}
// someone who is not a colleague (EXTRA) walking somewhere in a scene; near: called once when close (the elevator doors open); nobody walks more than 10 s
const walkers = new Map();
function walkExtra(c, x, z, near = null){
  return new Promise(res => { const end = () => { walkers.delete(c); c.path = []; c.g.position.set(x, 0, z); animateWalk(c, false, 0); res(); };
    if (!planPath(c, x, z)) return end();
    walkers.set(c, {end, near, x, z}); setTimeout(() => walkers.get(c)?.end === end && end(), 10000); });
}
function updateWalkers(dt){
  for (const [c, w] of walkers) { const moving = stepChar(c, dt, 2.2); animateWalk(c, moving, dt);
    if (w.near && Math.hypot(c.g.position.x - w.x, c.g.position.z - w.z) < 1.6) { w.near(); w.near = null; }
    if (!moving) w.end(); }
}
// the scene change shared by staged events and ending scenes: the fade card, everyone placed on the spot, the camera on it.
// from: [x, z] where you appear instead, then walk to your place with the camera on you (ending scenes). Returns who was moved.
async function enterStage(sp, people, card, time, from = null){
  Wd.paintFade(card); fadeEl.classList.add('on'); await wait(600);
  stageTime = time; renderHUD();
  const {assign, ps, others} = stageAssign(sp, people);
  await sceneGroup(assign, ps, true);
  const shown = others.map(([story, q]) => { const ch = story === 'client' ? (clientState.phase = 'questWait', client) : extraChar(story);
    ch.path = []; ch.g.visible = true; ch.g.position.set(q.x, 0, q.z); ch.g.rotation.y = q.rot; return [story, ch]; });
  focusOn(sp); if (from) { player.g.position.set(from[0], 0, from[1]); sceneSit = null; camFocus = player.g.position; }
  camTarget.copy(camFocus); cam.zoom = focusZoom(); cam.updateProjectionMatrix();
  await wait(700); fadeEl.classList.remove('on'); await wait(450);
  if (from) { document.getElementById('hint').hidden = true; await walkPlayer(ps); focusOn(sp); }
  return {assign, shown, ps};
}
// walk the player to a place (a scene's own walk), whatever is on the way; nobody waits more than 10 s
function walkPlayer(ps){
  return new Promise(res => { if (!planPath(player, ps.x, ps.z)) { player.g.position.set(ps.x, 0, ps.z); return res(); }
    const t0 = performance.now(), check = () => { if (player.path.length && performance.now() - t0 < 10000) return setTimeout(check, 150);
      player.path = []; player.g.position.set(ps.x, 0, ps.z); player.g.rotation.y = ps.rot; res(); }; check(); });
}
const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 300) : ms));
{ const ends = UP ? [...REVIEW.endings, ...REVIEW.forced] : [...REVIEW.endings, ...Object.entries(REVIEW.early).map(([id, e]) => ({id, ...e}))];   // ending scenes of this run's floor, on this map
  const bad = KC.checkEndScenes(ends.filter(e => e.canh && (e.canh.tang || FILES.no) === F.floorNo), SPOTS, [...Object.keys(NPCS).map(storyId), ...Object.keys(Wd.NPC_LOOKS), ...(F.CLIENT ? ['client'] : [])]); if (bad.length) console.warn(`${FILES.review} canh:`, bad); }
if (F.id === 'intern') { const bad = Pl.validatePlacements(PLACEMENTS, 'office', Object.keys(SPOTS)); if (bad.length) console.warn('placements.json:', bad); } // partner slots live on the tầng 1 map only
const updateSlots = Pl.mountSlots({map:'office', anchorOf:id => SPOTS[id]?.anchor, layer:document.getElementById('tags'), save:() => store.save(S), project:(el, [x, y, z]) => place(el, x, y, z)});
const gatherForVerdict = instant => meetingScene(REVIEW.gather.people, instant);
// day 10, 08:29: the room opens on a scene (cards.json MO_MEETING.openScene): everyone already sits inside, the story and your choice happen there, then each goes back to their own place
async function showUnlockScene(u){
  const os = u.stage || u.openScene;                                               // cards.json stage (spot "meeting"); openScene = saves/data from before 15/11
  if (!G.roomOpen(S, u.unlocks)) { S.rooms.push(u.unlocks); applyRooms(); save(); }   // the room must exist to be shown; chooseOption confirms it
  const assign = await meetingScene(os.people, false), close = document.getElementById('sheet-close');
  document.getElementById('sheet-eyebrow').textContent = os.eyebrow; document.getElementById('sheet-title').textContent = G.fillName(u.title, S);
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  const body = document.getElementById('sheet-body');
  body.replaceChildren(el('p', null, G.cardIntro(S, u)), choiceList(u, i => {
    const res = G.chooseOption(S, u, i); applyRooms(); afterChange();
    body.replaceChildren(...resultNodes(res));
    sheetAction(os.button || 'Về chỗ', () => {
      close.hidden = false; closeSheet(); cutscene = false; camFocus = null; sceneSit = null;
      player.g.position.set(SPOTS.meeting.exit[0], 0, SPOTS.meeting.exit[1]); player.path = [];   // back in the corridor by the door
      for (const [id] of assign) release(id);                                          // everyone walks back to their own place
      setupMorning();
    });
  }));
  close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
}
// day 5, canteen opening (a scene on the MO_CANTEEN choice, data in cards.json): the whole room sits to eat, or you stand by cô Ba while 2-3 queue
const CANTEEN = F.CANTEEN_SCENE; // the canteen opening scene: where the queue stands, where you stand, the centre
async function showCanteenScene(sc){
  if (!sc || !G.roomOpen(S, 'canteen')) return setupMorning();
  closeSheet(); closeModal(); questId = null; cutscene = true; focusHalf = [8.2, 6.4];
  const center = new T.Vector3(CANTEEN.center[0], 0, CANTEEN.center[1]);
  camFocus = innerHeight > innerWidth ? center.clone().add(new T.Vector3(1.2, 0, 1.2)) : center;
  let assign, ps;
  if (sc.kind === 'sitAll') {
    ({assign, ps} = stageAssign(SPOTS.canteen_tables, ['hang', 'linh', 'minh', 'tung']));   // stools: three at one table, one beside the player
  } else {                                                                         // queue: 2-3 colleagues in a straight line in front of the counter
    const crew = G.SENIORS.slice().sort(() => Math.random() - .5).slice(0, 2 + Math.floor(Math.random() * 2));
    assign = crew.map((id, i) => [id, {x:CANTEEN.queue[0], z:CANTEEN.queue[1] + i * .85, rot:Math.PI}]);   // facing the counter
    ps = {...CANTEEN.behind, teleport:true};                                        // behind the counter, next to cô Ba
  }
  await sceneGroup(assign, ps, false);
  const close = document.getElementById('sheet-close');
  document.getElementById('sheet-eyebrow').textContent = sc.eyebrow; document.getElementById('sheet-title').textContent = sc.title;
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  document.getElementById('sheet-body').replaceChildren(el('p', null, sc.line));
  close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
  sheetAction(sc.button || 'Vào làm thôi', () => {
    close.hidden = false; closeSheet(); cutscene = false; camFocus = null; sceneSit = null; focusHalf = [6, 5.6];
    player.g.position.set(CANTEEN.after[0], 0, CANTEEN.after[1]); player.path = [];   // back on the customer side of the counter
    for (const [id] of assign) release(id);
    setupMorning();
  });
}
async function showVerdictScene(){
  if (!G.roomOpen(S, 'meeting')) return endScene();
  await gatherForVerdict(!!S.verdictSeen);
  if (S.verdictSeen) return endScene();
  const g = REVIEW.gather, close = document.getElementById('sheet-close');
  document.getElementById('sheet-eyebrow').textContent = g.eyebrow; document.getElementById('sheet-title').textContent = g.title;
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  document.getElementById('sheet-body').replaceChildren(el('p', null, g.line));
  close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
  sheetAction(g.button, () => { close.hidden = false; S.verdictSeen = true; save(); const r = G.review(S, HANDBOOK, REVIEW);   // anh Tuấn reads the verdict where everyone sits, then the ending's own scene
    endScene({who:'tuan', title:r.ending.title, eyebrow:g.eyebrow, text:r.verdict}); });
}
// which ending screen: the review gathers in the meeting room first; burnout starts with you fainting at your spot; being let go goes straight to the card
const faintOf = () => UP ? G.endingById('burnout')?.faint : REVIEW.early.burnout.faint;   // tầng Junior: danh-gia-junior.json forced burnout
const showFinale = () => S.ending === 'review' ? showVerdictScene() : S.ending === 'burnout' && faintOf() ? showFaintScene() : endScene();
let fainted = false;
async function showFaintScene(){
  const f = faintOf(), wait = ms => new Promise(r => setTimeout(r, ms));
  closeSheet(); closeModal(); questId = null; cutscene = true; player.path = []; sceneSit = null;
  focusHalf = [4.5, 3.6]; camFocus = new T.Vector3(player.g.position.x, 0, player.g.position.z);
  await wait(reduce ? 200 : 1000);
  player.g.rotation.order = 'YXZ'; fainted = true;                              // keep the heading, fall backwards onto the floor
  if (reduce) player.g.rotation.x = -Math.PI / 2;
  else await new Promise(res => { const t0 = performance.now(), step = now => { const k = Math.min(1, (now - t0) / 700); player.g.rotation.x = -Math.PI / 2 * k * k; k < 1 ? requestAnimationFrame(step) : res(); }; requestAnimationFrame(step); });
  await wait(reduce ? 200 : 700);
  // the others run over and stop in a ring around where you fell (spots must be walkable; wider ring if the room is crowded)
  const P = player.g.position, spots = ringAround(P, f.people.length);
  focusHalf = [6.5, 5];
  const crowd = (f.people || F.FAINT_PEOPLE || []).map(id3d).filter(id => NPCS[id]).map((id, i) => [id, spots[i] || spots[0]]).filter(([, sp]) => sp);
  await sceneGroup(crowd, {x: P.x, z: P.z, rot: player.g.rotation.y, teleport: true}, false);
  await wait(reduce ? 100 : 500);
  const close = document.getElementById('sheet-close');
  document.getElementById('sheet-eyebrow').textContent = f.eyebrow; document.getElementById('sheet-title').textContent = f.title;
  for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
  document.getElementById('sheet-body').replaceChildren(el('p', null, f.line || f.text));
  close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
  sheetAction(f.button || 'Tiếp', () => { close.hidden = false; closeSheet(); endScene(); });
}
/* -- the ending's own scene (canh-ket-cuc.js, Lily 13/12): where its scene text happens, beat by beat, then the end card -- */
// the ending this run reached: tầng 1's verdict or early end, or tầng Junior's invitation / forced end
const endingNow = () => PREVIEW || (UP ? G.endingById(S.ending === 'offer' ? S.endingId : S.ending) : REVIEW.early[S.ending] ? {id:S.ending, ...REVIEW.early[S.ending]} : G.review(S, HANDBOOK, REVIEW).ending);
let outsideAt = null;   // an ending scene outside the building: its name on the HUD instead of the floor's
let speaker = null; const held = new Map(), propObj = {};   // who talks (a bubble over the head), who holds what (arms forward)
const sayEl = document.createElement('div'); sayEl.className = 'chip gossip'; sayEl.innerHTML = ICON.dots; sayEl.hidden = true; sayEl.setAttribute('aria-hidden', 'true');
document.getElementById('tags').appendChild(sayEl);
const flashEl = document.createElement('div'); flashEl.className = 'cam-flash'; document.body.appendChild(flashEl);
const charOf = who => who === 'player' ? player : NPCS[id3d(who)]?.c || EXTRA[who] || null;
const prop = id => propObj[id] ||= KC.makeProp(id.split('#')[0], mat);   // "hop_qua#tung": one more of the same prop
const give = (id, who) => handTo(id, charOf(who));
function handTo(id, c){ const p = prop(id); for (const [ch, set] of held) set.delete(id);
  if (!c) return; p.visible = true; KC.holdIn(p, c); if (!held.has(c)) held.set(c, new Set()); held.get(c).add(id); }
function dropProps(){ for (const p of Object.values(propObj)) p.removeFromParent(); held.clear(); }
let dressed = false;   // the player wears the scene's clothes (canh.wear): back to their own look when the scene clears
function clearEndScene(){ if (dressed) { dressed = false; wearLook(G.lookOf(S)); } speaker = null; outsideAt = null; scene.background.copy((LOOKS3D[lookNow] || DEFAULT_LOOK).bg); dropProps(); for (const c of Object.values(EXTRA)) c.g.visible = false; flashEl.classList.remove('on'); }
// one beat: the line in the sheet, a bubble over whoever says it, and what happens on it (a prop changes hands, a prop shows, the camera moves, a photo flash)
function playBeat(b, eyebrow, title, button){
  return new Promise(res => {
    for (const id of b.give?.props || []) give(id, b.give.to);
    if (b.show) prop(b.show).visible = true;
    if (b.focus) focusOn(SPOTS[b.focus]);
    if (b.flash && !reduce) { flashEl.classList.remove('on'); flashEl.offsetWidth; flashEl.classList.add('on'); }
    speaker = b.who && b.who !== 'player' ? charOf(b.who) : null;
    const close = document.getElementById('sheet-close');
    document.getElementById('sheet-eyebrow').textContent = eyebrow; document.getElementById('sheet-title').textContent = title;
    for (const k of ['sheet-eyebrow', 'sheet-title']) document.getElementById(k).hidden = false;
    document.getElementById('sheet-body').replaceChildren(el('p', null, G.fillName(b.text, S)));
    close.hidden = true; sheet.hidden = false; document.getElementById('hint').hidden = true;
    sheetAction(button, () => { speaker = null; res(); });
  });
}
// pre: a beat played where you already are (the verdict in the meeting room), before the scene change. Seen once: a reload goes to the card
async function endScene(pre = null){
  const e = endingNow(), cv = e?.canh, sp = cv && SPOTS[cv.spot];
  if (pre) await playBeat(pre, pre.eyebrow, pre.title, 'Tiếp');
  if (cv?.tang && cv.tang !== F.floorNo && !S.endSceneSeen) {                     // the scene is on another floor: the elevator first, the scene plays there
    if (PREVIEW) { location.href = G.MAP_PAGES[cv.tang] + `?canh=${PREVIEW.id}&van=${RUN_FLOOR}`; return; }
    return goFloor(cv.tang); }
  if (!sp || S.endSceneSeen) { closeSheet(); return showEnd(); }
  if (cv.opens?.some(r => !G.roomOpen(S, r))) { for (const r of cv.opens) if (!G.roomOpen(S, r)) S.rooms.push(r); applyRooms(); }
  closeSheet(); closeModal(); questId = null; cutscene = true; player.path = []; pendingHot = null; fainted = false; player.g.rotation.x = 0;
  const where = cv.place || sp.name, eyebrow = `${cv.when || G.weekdayName(S.day)} · ${cv.time}`;
  clearEndScene(); if (cv.wear) { wearLook(G.lookOf(S), KC.OUTFITS[cv.wear]); dressed = true; }
  outsideAt = sp.outside ? sp.name : null; if (sp.bg) scene.background.set(sp.bg);   // a set outside the building brings its own backdrop
  for (const [id, n] of Object.entries(NPCS)) if (n.quest && !(cv.people || []).map(id3d).includes(id)) {   // whoever is not in the scene is back at their own place (the day-40 meeting is over)
    n.c.path = []; n.c.g.position.set(n.at[0], 0, n.at[1]); n.c.g.rotation.y = n.rot; if (n.quest.guest) n.c.g.visible = false; delete n.quest; if (n.wander) n.wander.phase = 'desk'; }
  const from = cv.from && hotAt(cv.from);
  // props in hands go on before the fade lifts; props on a spot stand there (hidden ones wait for their beat)
  const setProps = () => { for (const p of cv.props || []) { if (p.on) give(p.id, p.on); else { const a = SPOTS[p.at].anchor; KC.standAt(prop(p.id), scene, a, p.rot || 0); prop(p.id).visible = !p.hidden; } } };
  const stage = enterStage(sp, cv.people || [], {eyebrow, title:where, sub:e.title}, cv.time, from);
  await wait(650); setProps();                                                    // under the fade card: everyone is placed by now
  await stage;
  const beats = cv.beats || [{text:e.scene}];
  for (let i = 0; i < beats.length; i++) await playBeat(beats[i], `${eyebrow} · ${where}`, e.title, i === beats.length - 1 ? cv.button || 'Xem kết cục' : 'Tiếp');
  S.endSceneSeen = true; save(); closeSheet(); document.getElementById('sheet-close').hidden = false;
  stageTime = null;                                                               // the scene stays behind the card
  if (!PREVIEW) return showEnd();
  modal({eyebrow:'Xem thử cảnh kết cục · không lưu', title:e.title, nodes:[el('p', 'note', 'Ván của bạn vẫn nguyên như cũ, kết cục này không vào Bộ sưu tập.')],
    actions:[{label:'Xem lại', ghost:true, onClick:() => location.reload()}, {label:'Về ván thật', onClick:() => { location.href = location.pathname; }}]});
}
// day 40, part 3 (or an early ending): the verdict, the closing scene, then the run's collection and fun numbers
// tầng Junior's end: an invitation taken, burnout or the dismissal paper (danh-gia-junior.json), the ending count (text.after) and the share card
function showEndUpper(){
  save(); renderHUD();
  const id = S.ending === 'offer' ? S.endingId : S.ending, fired = S.ending === 'fired' ? G.firedReport(S) : null, e = G.endingById(id);
  PROFILE.finish(S, id);
  const nodes = [el('p', null, e.verdict), el('p', 'comment', e.scene)];
  if (fired) { const list = el('div'); for (const line of fired.lines) { const row = el('div', 'mission'); row.innerHTML = '<i class="tick">·</i><span></span><small></small>'; row.querySelector('span').textContent = G.fillName(line, S); list.appendChild(row); }
    nodes.push(list, el('p', 'note', fired.stats)); }
  const stats = el('div', 'deltas'); for (const k of G.STATS) stats.insertAdjacentHTML('beforeend', `<span class="delta">${G.STAT_NAME[k]} ${S.stats[k]}</span>`);
  const ids = Object.keys(S.close), closest = ids.reduce((a, b) => (S.close[b] > S.close[a] ? b : a));
  const [got, of] = Ho.offerEndingsGot(PROFILE.p, REVIEW, RUN_FLOOR), cat = Ho.catalogue(REVIEW, CARDS, RUN_FLOOR), bd = Ho.badgeCount(PROFILE.p, cat);
  nodes.push(stats, el('p', 'note', `Dừng ở ngày ${S.day} · Sổ tay ${S.missionsDone.length}/${HANDBOOK.missions.length} · thân nhất: ${G.NPC_NAME[closest] || closest} (${S.close[closest]})`),
    el('p', null, got >= of ? `Đã phá giải cả ${of}. Tầng ${FILES.no} không còn gì giấu bạn, trừ bảng lương.` : `Đã phá giải ${got}/${of} kết cục tầng ${FILES.rank}. Còn ${of - got}.`));
  const kicker = S.ending === 'offer' ? 'KẾT CỤC TỰ NHẬN' : 'KẾT THÚC';
  const sh = shareCard({name: S.name, title: e.title, verdict: e.verdict, scene: G.fillName(e.scene, S), endDay: S.day, totalDays: S.day, stats: S.stats, dayLog: S.dayLog,
    tag: `TẦNG ${FILES.no} · ${FILES.rank.toUpperCase()}`, sub: `${S.name || FILES.rank} · ${FILES.rank} ${S.day} ngày`, kicker,
    closest: {name: G.NPC_NAME[closest] || closest, value: S.close[closest]}, got: {badges: bd[0], badgesTotal: bd[1], endings: got, endingsTotal: of}, url: REVIEW.share?.url || ''},
    `${G.playerName(S)} vừa chơi "Sống sót nơi công sở", tầng ${FILES.rank}: ${e.title}. ${e.verdict}`);
  nodes.push(sh.preview);
  const fb = PROFILE.feedback(() => ({day: S.day, ket_cuc: id, trang: location.pathname})); if (fb) nodes.push(fb);
  modal({eyebrow: `Tầng ${FILES.no} · ` + (S.ending === 'offer' ? 'Kết cục tự nhận' : 'Kết thúc'), title:e.title, nodes, actions:[...sh.actions, {label:`Ván mới ở tầng ${FILES.no}`, onClick:restart}]});   // the run's floor, wherever it ended
}
// the end screen's picture (the-ket-cuc.js): its preview, and "Lưu ảnh" / "Chia sẻ" (the share sheet with the picture and text, or a download and the text copied)
function shareCard(data, text){
  let cardBlob = null;
  const preview = el('div'); Card.drawCard(data).then(async cv => { cv.style.cssText = 'width:100%;border-radius:12px;border:2px solid var(--ink)'; preview.replaceChildren(cv); cardBlob = await Card.toBlob(cv); }).catch(() => {});
  const file = () => cardBlob && new File([cardBlob], 'ket-cuc-song-sot-noi-cong-so.png', {type: 'image/png'});
  const download = () => { const u = URL.createObjectURL(cardBlob), a = document.createElement('a'); a.href = u; a.download = 'ket-cuc-song-sot-noi-cong-so.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); };
  const saveImg = e => { if (!cardBlob) return; download(); PROFILE.track('share'); e.target.textContent = 'Đã lưu ảnh'; };
  const share = async e => { if (!cardBlob) return; PROFILE.track('share');
    try { const f = file(); if (navigator.canShare?.({files: [f]})) await navigator.share({files: [f], text}); else { download(); await navigator.clipboard?.writeText(text); e.target.textContent = 'Đã lưu ảnh và chép lời, dán cho bạn bè nhé'; } } catch { /* the player closed the share sheet */ } };
  return {preview, actions: [{label:'Lưu ảnh', ghost:true, onClick:saveImg}, {label:'Chia sẻ', ghost:true, onClick:share}]};
}
function showEnd(){
  if (UP) return showEndUpper();
  const early = REVIEW.early[S.ending], r = early ? null : G.review(S, HANDBOOK, REVIEW); save(); renderHUD();
  const end = early || r.ending, nodes = []; PROFILE.finish(S, early ? S.ending : r.ending.id);
  if (r?.bonusLine) nodes.push(el('p', 'note', r.bonusLine), deltaChips(r.bonus));
  nodes.push(el('p', null, early ? end.verdict : r.verdict), el('p', 'comment', end.scene));
  const stats = el('div', 'deltas'); for (const k of G.STATS) stats.insertAdjacentHTML('beforeend', `<span class="delta">${G.STAT_NAME[k]} ${S.stats[k]}</span>`);
  const badges = Object.keys(REVIEW.badges).filter(f => G.hasFlag(S, f)).map(badgeName);
  const closest = G.NPC_IDS.reduce((a, b) => (S.close[b] > S.close[a] ? b : a));
  const mg = Object.entries(S.counters.minigames).map(([id, g]) => `${G.minigameById(id)?.name || id}: ${Object.fromEntries(G.minigameGrades())[g]}`);
  nodes.push(stats,
    el('p', 'note', `Huy hiệu (${badges.length}): ${badges.join(', ') || 'chưa có'}`),
    el('p', 'note', `Sổ tay: ${S.missionsDone.length}/${HANDBOOK.missions.length} nhiệm vụ · Mini-game: ${mg.join(' · ') || 'chưa chơi'}`),
    el('p', 'note', Ho.summaryLine(PROFILE.p, REVIEW, CARDS, S) + (S.gift ? ` Quà mang theo: ${G.giftById(S.gift.id)?.name}${S.gift.npc ? ' (' + G.NPC_NAME[S.gift.npc] + ')' : ''}.` : '')),
    el('p', 'note', `${S.counters.actions.an_trua_co_ba || 0} bữa cơm cô Ba · ${S.counters.gossipWith.length} người cùng tám chuyện · thân nhất: ${G.NPC_NAME[closest]} (${S.close[closest]})` + (early ? ` · dừng ở ngày ${S.day}` : '')));
  const cardData = () => { const cat = Ho.catalogue(REVIEW, CARDS), e = Ho.counts(PROFILE.p, cat)[0], bd = Ho.badgeCount(PROFILE.p, cat);
    return {name: S.name, title: end.title, verdict: early ? end.verdict : r.verdict, scene: G.fillName(end.scene, S), secret: !!end.secret, early: !!early, endDay: S.day, totalDays: G.TOTAL_DAYS, stats: S.stats, dayLog: S.dayLog,
      closest: {name: G.NPC_NAME[closest], value: S.close[closest]}, got: {badges: bd[0], badgesTotal: bd[1], endings: e[0], endingsTotal: e[1]},
      gift: S.gift ? G.giftById(S.gift.id)?.name : null, url: REVIEW.share?.url || ''}; };
  const text = `${G.playerName(S)} vừa chơi "Sống sót nơi công sở": ${end.title}. ${early ? end.verdict : r.verdict}` + (REVIEW.share?.url ? ' ' + REVIEW.share.url : '');
  const sh = shareCard(cardData(), text);
  nodes.push(sh.preview);
  const fb = PROFILE.feedback(() => ({day: S.day, ket_cuc: early ? S.ending : r.ending.id, trang: location.pathname})); if (fb) nodes.push(fb);
  modal({eyebrow: early ? 'Kết thúc sớm' : `Ngày ${G.TOTAL_DAYS} · Phán quyết` + (end.secret ? ' · Kết cục bí mật' : ''), title:end.title, nodes,
    actions:[...sh.actions, ...(end.id === 'junior' ? [{label:'Lên tầng ' + G.FLOOR_FILES.junior.no, onClick:() => { location.href = G.FLOOR_FILES.junior.page + '?van-moi'; }}] : []), {label:'Chơi lại', ghost: end.id === 'junior', onClick:restart}]});   // Junior reached: the way up is the main button
}
// "Chơi lại" (end screen, Sổ tay): Ảnh thẻ and Phiếu keep the last choices, then the story (Bỏ qua on every card)
const restart = () => { closeModal(); closeSheet(); if (UP && F.id !== RUN_FLOOR) { location.href = FILES.page + '?van-moi'; return; } return UP ? startUpperRun() : runOpening(); };   // a Junior run that ended downstairs starts over on its own floor
async function newRun({look, name, gender, gift = null}){
  cutscene = false; camFocus = null; fainted = false; sceneSit = null; pendingHot = null; focusHalf = [6, 5.6]; document.getElementById('sheet-close').hidden = false;
  clearEndScene(); arriveByElevator();                          // the old run may have ended in a room the new run starts with closed (the meeting room)
  standIn = false; PROFILE.track('run_start'); await store.clear(); S = G.newGame({look, name, gender, startRooms: CARD_DATA.rooms?.start, floor: UP ? RUN_FLOOR : null}); if (gift) G.applyGift(S, gift.id, gift.npc);
  if (UP) G.startJuniorHome(S, PROFILE.p.home || null);   // the room (and money) of the last floor-1 run that reached Junior, plus the promotion bonus
  G.startMorning(S, CARDS); applyRooms(); wearLook(look);
  eventDayCheck();                             // a live event's day waits for day 2 (day 1 is chị Mai's tutorial)
  for (const id of Object.keys(NPCS)) if (NPCS[id].quest) release(id);
  if (questId === 'client') release('client');
  met.clear(); elapsed = 0; tut.reset();       // everyone introduces themselves again; the desk label bounces again
  closeModal(); afterChange(); setupMorning();
}

/* -- opening (mo-dau.js): welcome -> Ảnh thẻ hồ sơ -> Phiếu nhân viên mới -> 4 story cards -> Day 1 by the elevator -- */
let opening = null;                                 // 'welcome' | 'look' | null: an opening screen covers the page, the 3D floor waits
function openingMode(mode){
  opening = mode; document.body.classList.toggle('opening', !!mode); cutscene = !!mode;
  if (mode) { closeSheet(); coach.hide(); }
  camFocus = null; focusHalf = [6, 5.6];
}
// the elevator mirror on "Ảnh thẻ hồ sơ": its own small view with only you in it (no floor behind), drag to turn,
// then you ease back to face the mirror. shoot(): head and shoulders on the photo backdrop, for the form.
function makeMirror(host){
  const r = new T.WebGLRenderer({antialias:true, alpha:true});
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.outputColorSpace = T.SRGBColorSpace;
  const sc = new T.Scene(), kit = Wd.makeKit(sc), cm = new T.PerspectiveCamera(26, 1, .1, 50);
  sc.add(new T.HemisphereLight('#ffffff', '#c9b89b', 1.6));
  const key = new T.DirectionalLight('#fff5e3', 1.8); key.position.set(3, 6, 8); sc.add(key);
  const fit = () => { const w = host.clientWidth || 1, h = host.clientHeight || 1; r.setSize(w, h, false); cm.aspect = w / h; cm.updateProjectionMatrix(); };
  const frame = () => { const k = Wd.BODY_SCALE; cm.position.set(0, 1.2 * k, 6.6 * k); cm.lookAt(0, .95 * k, 0); };   // voxel body: whole person in view, the big head clear of the arch, feet not cut on phones
  host.prepend(r.domElement); frame(); fit();
  const ro = new ResizeObserver(fit); ro.observe(host);
  let me = null, dragX = null, hold = 0, raf = 0, t0 = performance.now();
  const wrapPi = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
  const loop = now => {
    const dt = Math.min(.05, (now - t0) / 1000); t0 = now;
    if (me && dragX == null && (hold -= dt) <= 0) { const want = reduce ? 0 : Math.sin(now / 1400) * .35, ry = me.g.rotation;
      ry.y = want + wrapPi(ry.y - want); ry.y += (want - ry.y) * Math.min(1, dt * 3); }   // the shortest way back to the front
    r.render(sc, cm); raf = requestAnimationFrame(loop);
  };
  const cv = r.domElement;
  cv.addEventListener('pointerdown', e => { dragX = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (dragX == null || !me) return; me.g.rotation.y += (e.clientX - dragX) * .012; dragX = e.clientX; hold = 1.5; });
  const up = () => { dragX = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  raf = requestAnimationFrame(loop);
  return {
    wear(look){ const ry = me ? me.g.rotation.y : 0; if (me) sc.remove(me.g); me = kit.makeChar(Wd.playerLook(look)); me.g.rotation.y = ry; },
    shoot(){
      if (!me) return null;
      try {
        me.g.rotation.y = 0; sc.background = new T.Color('#fff2c4');
        r.setPixelRatio(1); r.setSize(320, 400, false); cm.aspect = .8; cm.updateProjectionMatrix();
        const k = Wd.BODY_SCALE; cm.position.set(0, 1.3 * k, 4.1 * k); cm.lookAt(0, 1.15 * k, 0); r.render(sc, cm);   // head and shoulders
        return cv.toDataURL('image/jpeg', .85);
      } catch { return null; }
    },
    close(){ cancelAnimationFrame(raf); ro.disconnect(); r.dispose(); r.forceContextLoss(); cv.remove(); },
  };
}
async function runOpening(){
  openingMode('look');
  const {look, photo} = await Op.lookPicker(OPENING, G.lookOf(S), makeMirror);
  const {name, gender} = await Op.nameForm(OPENING, {name: S?.name || '', gender: S?.gender, photo});
  const have = Ho.unlockedGifts(PROFILE.p, PERKS.gifts.list), gift = have.length ? await Ho.giftScreen(PERKS.gifts.screen, have, G.NPC_NAME) : null;   // from the second run on: one gift to carry
  const close = await Op.prologue(OPENING, name);
  await newRun({look, name, gender, gift}); openingMode(null);
  await close();
}
// a fresh page (not back from the rented room or the shop): the welcome screen first
// a new run of an upper floor (tầng Junior): same name and look as the run in hand; the run in hand is replaced, so ask first if it is still going
async function startUpperRun(){
  const prev = saved && !standIn ? S : saved;
  if (prev && prev.part !== 'over') {   // any run still going, this floor's too
    const go = await new Promise(res => modal({eyebrow:'Ván mới · ' + F.label, title:`Bắt đầu tầng ${FILES.rank}?`,
      nodes:[el('p', null, `Bạn đang có một ván tầng ${G.FLOOR_FILES[G.floorOf(prev)].rank}, ${G.dayName(prev)}. Ván mới ở tầng ${FILES.rank} sẽ thay ván đó.`)],
      actions:[{label:'Về ván đang chơi', ghost:true, onClick:() => res(false)}, {label:'Vào tầng ' + FILES.rank, onClick:() => res(true)}]}));
    closeModal(); if (!go) { location.replace(G.filesOf(prev).page); return; }
  }
  openingMode('name');
  const r = prev?.name && prev.gender ? {name: prev.name, gender: prev.gender} : await Op.nameForm({...OPENING, name:{...OPENING.name, rows:F.FORM_ROWS || OPENING.name.rows}}, {name: prev?.name || '', gender: prev?.gender});
  await newRun({look: G.lookOf(prev), name: r.name, gender: r.gender}); openingMode(null);
  history.replaceState(null, '', location.pathname);
}
async function welcomeScreen(){
  openingMode('welcome');
  const w = OPENING.welcome, where = UP ? w.resumeFloor.replace('{rank}', FILES.rank) + ' · ' : '';
  const resume = hadSave ? `${where}${G.dayName(S)} · ${G.weekdayName(S.day)}${S.name ? ' · ' + S.name : ''}` : null;
  const upper = Object.entries(G.FLOOR_FILES).filter(([f]) => f !== F.id && Ho.reachedFloor(PROFILE.p, f)).map(([floor, ff]) => ({floor, label: w.newUpper.replace('{n}', ff.no)}));
  const pick = await Op.welcome(OPENING, resume, upper);
  if (pick.startsWith('floor:')) { location.href = G.FLOOR_FILES[pick.slice(6)].page + '?van-moi'; return; }   // a new run upstairs (it asks first if this run is still going)
  if (pick === 'new') { if (hadSave) PROFILE.forgetEvents(); return UP ? location.replace(location.pathname + '?van-moi') : runOpening(); }   // "Ván mới" twice = delete the run: its events come back. Over a Junior run the page reloads as floor 1's
  if (UP && F.id !== RUN_FLOOR) { location.href = FILES.page; return; }   // "Đi làm tiếp" on a Junior run: its own floor
  await fillPhieu();
  openingMode(null); resumeRun();
}
// saves from before the opening have no name, saves from before 10/12 no gender: back to the Phiếu (name kept) before playing
async function fillPhieu(){
  if (S.name && S.gender) return;
  openingMode('name');
  const r = await Op.nameForm(OPENING, {name: S.name || '', gender: S.gender, back: !!S.name}); S.name = r.name; S.gender = r.gender; save();
  openingMode(null);
}

/* -- Day-1 tutorial (chị Mai) and first-time tips: one coach bubble, shown only while nothing else is open -- */
const coach = Op.makeCoach(), TUT = OPENING.tutorial;
const tut = {done:new Set(), stat:0, ringed:[], reset(){ this.done.clear(); this.stat = 0; }};
const hideCoach = () => { coach.hide(); ring([]); };
function ring(els, stat = null){
  for (const e of tut.ringed) e.classList.remove('coach-ring'); tut.ringed = els; for (const e of els) e.classList.add('coach-ring');
  if ((statsEl.dataset.focus || null) !== stat) { if (stat) statsEl.dataset.focus = stat; else delete statsEl.dataset.focus; renderHUD(); }
}
const say = line => G.fillName(line, S);
const offBtn = {label:TUT.off, ghost:true, onClick:() => { Op.setGuide({off:true}); hideCoach(); }};
function tutorialStep(){
  if (UP) return null;                     // a Junior run: the player knows the ropes (chị Mai's Day-1 tutorial is floor 1's)
  const st = TUT.steps, d = tut.done;
  if (S.today.cardId === 'D1' && !S.today.cardDone)
    return nearId === 'letan' ? {key:'talk', text:say(st.talk), buttons:[offBtn]} : {key:'walk', text:say(st.walk), ring:[goalEl], buttons:[offBtn]};
  if (G.hasFlag(S, 'co_so_tay') && !d.has('stats')) { const s = st.stats[tut.stat], last = tut.stat === st.stats.length - 1;
    return {key:'stats' + tut.stat, text:say(s.line), ring:[statsEl], stat:s.stat, buttons:[{label:TUT.next, onClick:() => { if (last) d.add('stats'); else tut.stat++; }}]}; }
  if (G.hasFlag(S, 'co_so_tay') && !d.has('handbook')) return {key:'handbook', text:say(st.handbook), ring:[hbBtn]};
  if (nearId && PEOPLE.has(nearId) && nearId !== 'letan' && !met.has(nearId) && !d.has('meet')) return {key:'meet', text:say(st.meet)};
  if (S.part === 'afternoon' && !S.today.action) return {key:'afternoon', text:say(st.afternoon)};
  if (S.part === 'evening') return {key:'evening', text:say(st.evening), ring:[leaveBtn]};
  return null;
}
const TIPS = [
  ['canteen', () => G.roomOpen(S, 'canteen') && S.day > 1],
  ['trasua', () => S.rooms?.includes('trasua')],
  ['kpi', () => S.week?.kpi && S.week.kpiSeen],
  ['special', () => !!S.today.specialId && S.today.specialDone],
  ['lowPin', () => S.stats.pin < 20],
  ['close', () => G.NPC_IDS.some(n => S.close[n] >= G.CLOSE_UNLOCK)],
];
function tipStep(){
  if (Op.guide().off) return null;
  const seen = Op.guide().tips || [], hit = TIPS.find(([id, when]) => !seen.includes(id) && when());
  if (!hit) return null;
  const id = hit[0], t = OPENING.tips[id], n = id === 'close' ? G.NPC_IDS.find(x => S.close[x] >= G.CLOSE_UNLOCK) : null;
  const who = n ? G.NPC_NAME[n] : t.who, text = n ? t.line.replace('{toi}', G.NPC_NAME[n].split(' ')[0].toLowerCase()) : t.line;
  return {key:'tip:' + id, who, text:say(text), buttons:[{label:TUT.ok, onClick:() => { Op.tipOnce(id); hideCoach(); }}]};
}
function updateCoach(){
  const busy = opening || cutscene || staging || mgRunning || !sheet.hidden || !modalWrap.hidden || !collEl.hidden || fadeEl.classList.contains('on');
  if (busy) { if (coach.shown) hideCoach(); return; }
  if (S.day > 1 && Op.guide().started && !Op.guide().done) Op.setGuide({done:true});   // the first day is behind you
  const on = Op.tutorialOn(S), step = on ? tutorialStep() : tipStep();
  if (!step) { if (coach.shown) hideCoach(); return; }
  if (on && !Op.guide().started) Op.setGuide({started:true});
  if (coach.key !== step.key) { coach.show({key:step.key, who:step.who || TUT.who, text:step.text, buttons:step.buttons}); ring(step.ring || [], step.stat || null); }
}


/* -- handbook + closeness panels -- */
// tầng Junior's Sổ tay, "Kết cục đang mở" (Plan story): every invitation that came, its state, what it still needs; an open one can be taken from here
const STATE_NAME = {open:'Đang mở', paused:'Tạm treo', taken:'Đã nhận', locked:'Chưa mở'};
function missingText(m){
  if (m.kind === 'stat') return `${G.STAT_NAME[m.key]} ${m.have}/${m.need}`;
  if (m.kind === 'closeness') return `Thân ${G.NPC_NAME[m.key] || m.key} ${m.have}/${m.need}`;
  if (m.kind === 'action') return `${G.actionById(m.key)?.label || m.key} ${m.have}/${m.need}`;
  if (m.kind === 'missions') return `Sổ tay ${m.have}/${m.need}`;
  if (m.kind === 'day') return `Từ ngày ${m.need}`;
  return null;                                                   // flags: the hint says it in words
}
// Lily 11/12: an ending shows only once its invitation came (open, paused, taken); a locked one stays hidden, name and conditions too
function endingsOpen(){
  const list = G.offerList(S), seen = list.filter(o => o.state !== 'locked'), hidden = list.length - seen.length, box = el('div');
  box.appendChild(el('h3', 'eyebrow', `Kết cục đang mở · ${list.filter(o => o.state === 'open').length}/${list.length}`));
  for (const {ending: e, state, missing} of seen) {
    const row = el('div', 'mission'), left = missing.map(missingText).filter(Boolean).join(' · ');
    row.innerHTML = `<i class="tick">${state === 'taken' ? '✓' : state === 'open' ? '!' : ''}</i><span></span><small class="state ${state}"></small>`;
    row.querySelector('small').textContent = STATE_NAME[state];
    const t = row.querySelector('span'); t.append(el('b', null, e.title), el('br'), el('span', 'comment', [e.hint, state !== 'open' && left].filter(Boolean).join(' · ')));
    if (state === 'open' && S.part !== 'over') { const b = el('button', 'btn ghost take', 'Nhận lời mời'); b.onclick = () => confirmOffer(e); t.append(b); }   // Lily 11/12: outlined, small, on its own line
    box.appendChild(row);
  }
  if (hidden) box.appendChild(el('p', 'note', `Còn ${hidden} kết cục chưa lộ diện. Đủ điều kiện thì sẽ có người tìm tới mời bạn.`));
  return [box];
}
// Sổ tay (Lily 13/12): two tabs, the missions and this week's KPI (the same list as the board). The KPI button opens it on the KPI tab;
// before the Sổ tay is given (co_so_tay) the KPI tab is all there is.
function missionList(){
  const list = el('div');
  for (const m of HANDBOOK.missions) {
    const done = S.missionsDone.includes(m.id), [a, b] = G.missionProgress(S, m.goal);
    const row = el('div', 'mission' + (done ? ' done' : ''));
    row.innerHTML = `<i class="tick">${done ? '✓' : ''}</i><span></span><small>${done && m.reward ? effectText(m.reward) : `${a}/${b}`}</small>`;
    row.querySelector('span').textContent = m.title;   // Lily 11/12: mọi ô có bộ đếm a/b ở cột phải; tên không ghi số lần (số nằm ở bộ đếm)
    if (!done && m.hint) row.querySelector('span').appendChild(el('em', 'how', m.hint));   // handbook.json hint: how to do it (Lily 11/12)
    list.appendChild(row);
  }
  return [list, ...(UP ? endingsOpen() : [])];
}
function openHandbook(tab = 'missions'){
  const book = G.hasFlag(S, 'co_so_tay'); if (!book) tab = 'kpi';
  if (tab === 'missions') tut.done.add('handbook');
  const kpi = tab === 'kpi', k = G.kpiStatus(S), kpiTitle = k && !S.week.scored ? k.kpi.title : 'KPI tuần';
  const nodes = kpi ? Kpi.kpiNodes(S) : missionList(); if (kpi) afterChange();   // reading the KPI marks it read (before the tab's label is written)
  const tabs = el('div', 'seg card book-tabs'); tabs.setAttribute('role', 'group'); tabs.setAttribute('aria-label', 'Sổ tay');
  for (const [id, label] of [['missions', `Nhiệm vụ ${S.missionsDone.length}/${HANDBOOK.missions.length}`], ['kpi', Kpi.kpiShort(S) || 'KPI tuần']]) {
    const b = el('button', null, label); b.setAttribute('aria-pressed', id === tab); b.onclick = () => openHandbook(id); tabs.appendChild(b); }
  let armed = false;
  modal({eyebrow: kpi ? 'KPI tuần · cùng danh sách với bảng KPI' : UP ? 'Đủ sổ tay là một điều kiện lên Senior' : 'Xong cả 10 mới được lên Junior',
    title: kpi ? kpiTitle : UP ? 'Sổ tay Junior' : 'Sổ tay nhân viên mới', nodes:[...(book ? [tabs] : []), ...nodes], actions:[
    ...(kpi ? [] : [{label:'Chơi lại từ đầu', ghost:true, onClick:e => { if (armed) { PROFILE.forgetEvents(); return restart(); } armed = true; e.target.textContent = 'Bấm lần nữa để xóa ván này'; }}]),
    {label:'Đóng', onClick:closeModal}]});
}
hbBtn.onclick = () => openHandbook('missions');
kpiBtn.onclick = () => openHandbook('kpi');
document.getElementById('open-friends').onclick = () => {
  const list = el('div'), tiers = G.perkData().tiers;
  for (const n of UP ? Object.keys(S.close) : G.NPC_IDS) { const v = S.close[n], row = el('div', 'friend');
    row.innerHTML = `<span></span><span class="bar"><i style="width:${v}%"></i>${tiers.map(x => `<s style="left:${x}%"></s>`).join('')}</span><span class="val">${v}</span>`; row.querySelector('span').textContent = G.NPC_NAME[n]; list.appendChild(row);
    for (const p of G.perksFor(n)) { const on = v >= p.at, line = el('div', 'perk' + (on ? ' on' : ''));   // two perks per person: faint until closeness reaches it
      line.append(el('b', null, `${p.at} · ${p.name}`), el('span', null, on ? (p.effect.once && G.perkUsed(S, p.id) ? ' Đã dùng trong ván này.' : ' ' + p.line) : ' Mở ở ' + p.at + ' điểm.')); list.appendChild(line); }
    if (v >= tiers.at(-1)) list.appendChild(el('div', 'perk on', `${tiers.at(-1)} · ${G.perkData().title80}`)); }
  modal({eyebrow:'Thân 40 mở chuyện riêng, 40 và 60 mở đặc quyền', title:'Thân thiết', nodes:[list], actions:[{label:'Đóng', onClick:closeModal}]});
};
const collEl = document.getElementById('collection');   // Bộ sưu tập: the so.css book, drawn by ho-so.js
document.getElementById('open-collection').onclick = () => { closeSheet(); Ho.openCollection(collEl, PROFILE.p, REVIEW, CARDS, S.runId, PROFILE, () => ({day: S.day, trang: location.pathname}), G.floorOf(S), S); };
modalWrap.addEventListener('keydown', e => { if (e.key === 'Escape' && modalEl.querySelector('.row .btn:last-child')?.textContent === 'Đóng') closeModal(); });

// talking: today's card first; every talk counts for "Chào hỏi cả công ty"
function gameTalk(id){
  if (PEOPLE.has(id) && id !== 'letan') tut.done.add('meet');
  if (PEOPLE.has(id) || id === 'chef') { G.recordTalk(S, storyId(id)); afterChange(); }
  if (id === questId && S.part === 'morning' && G.todaysOffer(S)) { openOffer(id); return true; }
  if (id === questId && S.part === 'morning' && !S.today.cardDone) { openCard(id); return true; }
  return false;
}
// people this run puts somewhere else on the map (F.RUN_AT, ban-do-*.js): their spot, home room and click point move there, and they stand still (no wandering)
for (const [id, p] of Object.entries(F.RUN_AT?.[RUN_FLOOR] || {})) { const n = NPCS[id];
  n.at = p.at; n.rot = p.rot; n.c.g.position.set(p.at[0], 0, p.at[1]); n.c.g.rotation.y = p.rot; delete n.wander;
  HOME_ROOM[id] = p.room; HOT[id] = {...HOT[id], at:[p.at[0] + .7, p.at[1] + .75]};
  blockers.push({x0:p.at[0]-.45, z0:p.at[1]-.4, x1:p.at[0]+.45, z1:p.at[1]+.4}); buildGrid(); }
// people of other departments (F.EXTRAS, ban-do-*.js): only on the runs the map names, to keep a floor from looking empty. Background only: no tag, no talk
if (F.EXTRAS?.runs.includes(RUN_FLOOR)) { for (const e of F.EXTRAS.people) {
  const c = makeChar(e.look), st = e.seat != null ? SEATS[e.seat] : null, [x, z, rot] = st || [...e.at, e.rot];
  c.g.position.set(x, 0, z); c.g.rotation.y = rot; sitPose(c, !!st || !!e.sit, e.sit || .45);
  if (st) taken.add(e.seat); else blockers.push({x0:x-.4, z0:z-.4, x1:x+.4, z1:z+.4}); }   // a stool stays theirs (the seniors' gossip skips it); a standing one is in the way
  buildGrid(); }
wearLook(G.lookOf(S));
for (const id of Object.keys(HOT).filter(k => HOT[k].lock)) HOT[id].text = CARD_DATA.rooms?.lockedSigns?.[HOT[id].lock] || 'Phòng này chưa mở.';
dressForToday();
paintAdvent();   // Lịch Advent (Mùa lễ cuối năm): on the wall while the event runs
// resume exactly where the save left off
// live event with firstOpen (su-kien.json, Lily 19/11): each player meets its special day once, on this morning if the story has not
// started yet, otherwise on the next ordinary working morning. The profile remembers it once played; a draft (?thu=) never counts.
function eventDayCheck(){
  if (standIn || DRAFT) return;         // live events of this run's floor only (su-kien.json floors)
  for (const e of G.liveEvents(S)) {
    if (!e.firstOpen || !G.firstOpenReady(e) || PROFILE.eventDone(G.eventKey(e.id))) continue;   // Tiệc tất niên: from 20/12, once a year
    const r = G.queueEventDay(S, CARDS, e.firstOpen);
    if (r === 'done') PROFILE.markEvent(G.eventKey(e.id), S.runId);
    if (r === 'later' && S.part !== 'over' && S.day > 1 && !S.today.eventSoonTold) { S.today.eventSoonTold = true; notify(e.soon); }
    save();
  }
}
function resumeRun(){
  eventDayCheck();
  if (G.isAtHome(S)) goHome();                  // evening after 17:55 or the weekend: that happens in the rented room
  else if (S.part === 'evening' && !fromShop) showEvening(); // back from the shop after the afternoon: "Tan làm" waits on its button
  else if (S.part === 'over') showFinale();
  else setupMorning();
}
if (PREVIEW) endScene(); else if (DRAFT) resumeRun(); else if (FRESH && !UP) { history.replaceState(null, '', location.pathname); runOpening(); }   /* the flag goes at once: a reload must not start over */ else if (FRESH || (UP && !hadSave)) startUpperRun(); else if (UP && F.id === RUN_FLOOR && !fromHome && !fromShop && !fromLift) resumeRun(); else if (fromHome || fromShop || fromLift) { if (S?.name && S.gender) resumeRun(); else fillPhieu().then(resumeRun); } else welcomeScreen();
afterChange();
if (S.today.wake?.pin && !S.today.wakeShown) { S.today.wakeShown = true; notify(`Ngủ dậy: Pin +${S.today.wake.pin}`); save(); } // the room sent us here the morning after
// arriving from the rented room: the room's "Sáng hôm sau" card (already on screen) fades out on the office
if (fromHome && !G.isAtHome(S)) {
  Wd.paintFade(Wd.morningCard(G.weekdayName(S.day), S.day));
  fadeEl.style.transition = 'none'; fadeEl.classList.add('on'); fadeEl.offsetWidth; fadeEl.style.transition = '';
  setTimeout(() => fadeEl.classList.remove('on'), 700);
} else if (fromShop || fromLift) {              // back from the milk tea shop, or another floor: out of the elevator, the shop's card fades out
  fadeEl.style.transition = 'none'; fadeEl.classList.add('on'); fadeEl.offsetWidth; fadeEl.style.transition = '';
  setTimeout(() => fadeEl.classList.remove('on'), 700);
} else fadeEl.classList.remove('on');

/* ---------- Loop ---------- */
let followK = 1;
function resize(){
  const w = innerWidth, h = innerHeight, a = w/h; renderer.setSize(w, h, false);
  const f = a >= 1 ? Math.max(18 / a, 10.8) : 7.5 / a; followK = a >= 1 ? .25 : 1;
  Object.assign(cam, {left:-f*a, right:f*a, top:f, bottom:-f}); cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
cam.zoom = zoom.level; cam.updateProjectionMatrix();   // the zoom kept from the last scene, from the first frame
let nearId = null, t0 = performance.now(), lastRoom = null, elapsed = 0, evIdle = 0;
const INTRO_S = 10; // the desk label shows (bouncing) for the first 10 s, then behaves like every other spot
const v3 = new T.Vector3();
const place = (el, x, y, z) => { v3.set(x, y, z).project(cam);
  el.style.left = ((v3.x+1)/2*innerWidth) + 'px'; el.style.top = ((1-v3.y)/2*innerHeight) + 'px';
  return Math.abs(v3.x) <= 1 && v3.y <= .97 && v3.y >= -1; };
const frameDue = Wd.frameCap();
function tick(now){
  if (!frameDue(now)) { requestAnimationFrame(tick); return; }   // phones: 30 fps (world.js frameCap)
  if (now - moodAt > 300) { moodAt = now; restMoods(); }   // faces settle back a few times a second, not every frame
  const dt = Math.min(.05, (now - t0)/1000); t0 = now; elapsed += dt; const speed = 3.4; let moving = false;
  const pos = player.g.position;
  let kx = 0, kz = 0;
  if (cutscene) keys.clear();
  if (keys.has('w')||keys.has('arrowup')) { kx -= 1; kz -= 1; }
  if (keys.has('s')||keys.has('arrowdown')) { kx += 1; kz += 1; }
  if (keys.has('a')||keys.has('arrowleft')) { kx -= 1; kz += 1; }
  if (keys.has('d')||keys.has('arrowright')) { kx += 1; kz -= 1; }
  if (kx || kz) {
    const l = Math.hypot(kx, kz), dx = kx/l*speed*dt, dz = kz/l*speed*dt;
    if (free(pos.x + dx, pos.z)) pos.x += dx; if (free(pos.x, pos.z + dz)) pos.z += dz;
    player.g.rotation.y = Math.atan2(kx, kz); moving = true; closeSheet();
  } else if (player.path.length) {
    moving = stepChar(player, dt, speed);
    if (!player.path.length && pendingHot) { const id = pendingHot; pendingHot = null; if (hotActive(id)) openSheet(id); }
  }
  animateWalk(player, moving, dt);
  if (sceneSit != null) sitPose(player, true, sceneSit);
  if (fainted) player.g.position.y = player.lie;                                        // lying on the floor, not through it
  updateClient(dt);
  updateSeniors(dt);
  updateQuests(dt);
  updateWalkers(dt);
  for (const [id, n] of Object.entries(NPCS)) if (!n.wander && !n.quest) { if (engaged(id)) faceP(n.c); else n.c.g.rotation.y = n.rot; }
  const br = reduce ? 0 : Math.sin(now/600)*.015;
  Object.values(NPCS).forEach((n, i) => n.c.parts.head.position.y = n.c.headY + (i%2 ? br : -br));
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.hidden = true; }
  else if (toastQueue.length) toast(toastQueue.shift());
  // staged midday event (cards.json when "midday"): once the morning is over and nothing is on screen, it starts by itself
  const ev = !staging && !cutscene && !mgRunning && sheet.hidden && modalWrap.hidden && collEl.hidden && !fadeEl.classList.contains('on') ? G.afternoonCard(S, CARDS) || G.todaysEvent(S, CARDS) : null;
  if (ev) { evIdle += dt; if (evIdle > 1.2) { evIdle = 0; runStage(ev); } } else evIdle = 0;
  updateSlots();
  updateCoach();
  for (const c of held.keys()) if (held.get(c).size) KC.holdPose(c);                // ending scenes: arms around what is held
  sayEl.hidden = !speaker || !place(sayEl, speaker.g.position.x, Wd.TAG_Y + speaker.g.position.y, speaker.g.position.z);
  if (meBubble > 0) { meBubble -= dt; meBubbleEl.hidden = !place(meBubbleEl, pos.x, Wd.TAG_Y + pos.y, pos.z); } else meBubbleEl.hidden = true;
  // HUD room name
  const room = roomAt(pos.x, pos.z), rn = outsideAt || (room ? room.name : 'Hành lang');
  if (rn !== lastRoom) { lastRoom = rn; document.getElementById('room-name').textContent = outsideAt || F.label + ' · ' + rn; if (room) { G.recordRoom(S, room.id); afterChange(); } }
  // camera follow
  const fk = zoom.follow(followK);                                         // zoomed in: the camera keeps you in frame
  if (camFocus) v3.copy(camFocus); else v3.set(CENTER.x + (pos.x - CENTER.x)*fk, 0, CENTER.z + (pos.z - CENTER.z)*fk);
  camTarget.lerp(v3, reduce ? 1 : Math.min(1, dt*3));
  zoom.apply(camFocus ? focusZoom() : zoom.level, dt, !!camFocus);       // verdict scene: the meeting room fills the screen; else the player's zoom
  cam.position.copy(camTarget).add(camOffset); cam.lookAt(camTarget);
  // nearest hotspot
  nearId = null; let best = 1.4;
  for (const id of Object.keys(HOT)) { if (!hotActive(id)) continue; const a = hotAt(id), d = Math.hypot(a[0]-pos.x, a[1]-pos.z); if (d < best) { best = d; nearId = id; } }
  for (const [id, el] of Object.entries(tagEls)) {
    const on = place(el, ...anchorOf(id)) && hotActive(id); el.hidden = !on;
    const near = id === nearId;
    const intro = id === 'desk' && elapsed < INTRO_S && !near && S.day === 1;
    const quest = id === questId && S.part === 'morning' && !S.today.cardDone;                    // today's card: bouncing "!"
    const task = !quest && S.part === 'afternoon' && !S.today.action && !!TASK_TAG[id] && actionsFor(id).length > 0;   // afternoon places light up (the run's own: a Junior run downstairs has only the canteen)
    const gos = !quest && isGossip(id) && (near || NPCS[id].wander.sitAge < 3), board = id === 'kpi' ? Kpi.kpiShort(S) : id === 'advent' && adventCan() && adventNow()?.ready ? 'Lịch Advent · có ô để bóc' : '', state = [near, gos, intro, quest, task, board].join('|'); // bubble shows 3 s after sitting down, then hides (back when you walk up)
    if (el.dataset.state !== state) { el.dataset.state = state; el.classList.toggle('near', near); el.classList.toggle('gossip', gos); el.classList.toggle('intro', intro); el.classList.toggle('quest', quest); el.classList.toggle('task', task || !!board);
      const label = quest ? ICON.alert : board ? board : task ? TASK_TAG[id] : PEOPLE.has(id) ? (gos ? ICON.dots : 'Nói chuyện') : intro ? HOT[id].tag : HOT[id].act || HOT[id].tag;
      el.innerHTML = label + (near && !gos && !quest ? '<kbd> · E / chạm</kbd>' : ''); }
    if ((PEOPLE.has(id) || HOT[id].act) && !near && !gos && !intro && !quest && !task) el.hidden = true; // no floating label; prompt only when close
    if (cutscene) el.hidden = true;                                                     // verdict scene: no prompts over the meeting
  }
  leaveBtn.hidden = !(S.part === 'evening' && sheet.hidden && modalWrap.hidden && collEl.hidden);
  animateLook(performance.now() / 1000);
  if (!opening) renderer.render(scene, cam);                                  // an opening screen covers the floor
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
// Practice: every mini-game on its own, nothing is saved. Opened by the "Mini-game" button, or by a link ?thu=<id>[&flags=a,b] (ids: minigames.json)
const practiceFlags = game => [...new Set((game.questions || []).flatMap(q => q.answers.map(a => a.needFlag)).filter(Boolean))]; // every badge answer is playable
async function practice(game, flags = practiceFlags(game)){
  if (mgRunning) return; mgRunning = true; closeModal(); closeSheet();
  const res = await runMinigame(game, {eyebrow: 'Chơi thử · ' + game.name, hasFlag: f => flags.includes(f), badgeName});
  mgRunning = false;
  const grade = G.gradeOf(game, res.score), gradeName = Object.fromEntries(G.minigameGrades())[grade];
  modal({eyebrow: 'Chơi thử · không lưu vào ván', title: `${game.name}: ${gradeName}`,
    nodes: [el('p', null, res.detail), el('p', 'comment', game.lines?.[grade] || '')],
    actions: [{label: 'Chơi lại', onClick: () => practice(game, flags)}, {label: 'Danh sách', ghost: true, onClick: openMinigameMenu}, {label: 'Đóng', ghost: true, onClick: closeModal}]});
}
const KIND_NAME = {sort: 'Phân loại', schedule: 'Xếp lịch', quiz: 'Hỏi đáp'};
function openMinigameMenu(){
  const list = el('div', 'choices');
  for (const g of G.minigameList().filter(g => (g.floor || 'intern') === RUN_FLOOR)) {   // each floor practises its own games
    const b = el('button', 'choice'); b.innerHTML = '<b>' + (KIND_NAME[g.kind] || g.kind) + '</b>'; b.append(g.name);
    b.appendChild(el('small', null, `${g.floor ? 'Ngày mini-game của ' + F.label.toLowerCase() : 'Ngày mốc ' + (g.days || []).join(', ')} · ${g.howto ? g.howto.split('. ')[0] : ''}`));
    b.onclick = () => practice(g); list.appendChild(b);
  }
  modal({eyebrow: 'Chơi thử, không ảnh hưởng ván đang chơi', title: 'Kho mini-game', nodes: [list], actions: [{label: 'Đóng', onClick: closeModal}]});
}
document.getElementById('open-minigames').onclick = openMinigameMenu;
{ const q = new URLSearchParams(location.search), g = G.minigameById(q.get('thu') || window.__THU);
  if (g) setTimeout(() => practice(g, q.has('flags') ? q.get('flags').split(',').filter(Boolean) : window.__THUFLAGS ? window.__THUFLAGS.split(',') : undefined), 600); }
window.__office = {get S(){ return S; }, get questId(){ return questId; }, goHot, openSheet, hotAt, hotActive, player:() => player};   // for the headless checks (kich-ban/mo-phong): no game rule reads it
window.__ready = true;
}
