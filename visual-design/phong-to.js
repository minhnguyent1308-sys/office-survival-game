// Phóng to / thu nhỏ bản đồ (Lily 13/12), dùng chung cho mọi cảnh 3D: tầng Intern, tầng Junior, phòng trọ, quán trà sữa.
// Máy tính: con lăn chuột (và chụm trên touchpad), phím + / − (0 về mặc định). Điện thoại: chụm hai ngón. Mọi màn: hai nút + − bên phải.
// Zoom theo tâm khung hình; phóng to thì camera bám theo nhân vật nhiều hơn (follow) nên nhân vật luôn trong khung.
// Một mức zoom cho mọi cảnh, nhớ trong trình duyệt: qua cảnh khác, qua ngày khác vẫn giữ. Cảnh dàn dựng (phán quyết, sự kiện) dùng khung riêng của nó.
// Thu nhỏ tới khi khung hình rộng bằng span (nửa bề ngang, đơn vị ô sàn) của trang: đủ thấy cả bản đồ, không lộ cảnh kết cục dựng bên cạnh.
// Chạm để đi trên màn cảm ứng tính lúc nhấc ngón: chụm hai ngón không làm nhân vật đi. Chuột vẫn tính lúc bấm xuống như trước.
export const MAX = 2.5;
const STEP = 1.25, KEY = 'ssns-zoom', TAP_MOVE = 12;   // px: a touch that slides further than this is not a tap
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// canvas: the 3D canvas; cam: its orthographic camera (frustum at zoom 1 set by the page's resize);
// span: the widest half-width worth showing; onTap(e): a tap or click on the map (e has clientX/clientY, pointerType)
export function makeZoom({canvas, cam, span, onTap}){
  const min = () => Math.min(1, cam.right / span);                 // a phone (narrow frame) can zoom out further than a computer
  const clamp = z => Math.min(MAX, Math.max(min(), z));
  let level = 1;
  try { level = Math.min(MAX, +localStorage.getItem(KEY) || 1); } catch { /* private mode: start at 1 */ }

  // + − buttons: one card, right edge (dien-thoai.css .hud.zoom), same look as the other HUD cards
  const box = document.createElement('div'); box.className = 'hud zoom';
  box.innerHTML = '<div class="card"><button class="tool" aria-label="Phóng to bản đồ" title="Phóng to (+)">+</button>'
    + '<button class="tool" aria-label="Thu nhỏ bản đồ" title="Thu nhỏ (−)">−</button></div>';
  document.body.appendChild(box);
  const [inBtn, outBtn] = box.querySelectorAll('button');
  const show = () => { inBtn.disabled = level >= MAX - 1e-3; outBtn.disabled = level <= min() + 1e-3; };
  function set(z){
    level = clamp(z); show();
    try { localStorage.setItem(KEY, level.toFixed(3)); } catch { /* not kept */ }
  }
  addEventListener('resize', () => setTimeout(show));   // after the page's own resize: the frame (and the smallest zoom) changed
  show();
  inBtn.onclick = () => set(level * STEP); outBtn.onclick = () => set(level / STEP);

  // mouse wheel; a touchpad pinch arrives as a wheel with ctrlKey (smaller steps): zoom the map, not the page
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
    set(level * Math.exp(-dy * (e.ctrlKey ? .01 : .0015)));
  }, {passive: false});
  // keys: + / − / 0; Ctrl/⌘ + − stays the browser's own zoom; typing in a box is not a shortcut
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, [contenteditable]')) return;
    if (e.key === '+' || e.key === '=') set(level * STEP);
    else if (e.key === '-' || e.key === '_') set(level / STEP);
    else if (e.key === '0') set(1);
  });

  // pointers: a mouse click acts at once; a touch acts when the finger lifts, unless it became a pinch or a slide
  const touches = new Map(); let pinch = null, tap = null;
  const dist = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') { onTap(e); return; }
    touches.set(e.pointerId, {x: e.clientX, y: e.clientY});
    if (touches.size === 1) tap = {id: e.pointerId, x: e.clientX, y: e.clientY};
    else { tap = null; if (touches.size === 2) pinch = {d: dist(), z: level}; }   // second finger: a pinch, the first touch is no tap
  });
  canvas.addEventListener('pointermove', e => {
    const t = touches.get(e.pointerId); if (!t) return;
    t.x = e.clientX; t.y = e.clientY;
    if (tap && tap.id === e.pointerId && Math.hypot(t.x - tap.x, t.y - tap.y) > TAP_MOVE) tap = null;
    if (pinch && touches.size === 2) set(pinch.z * dist() / pinch.d);
  });
  const lift = e => {
    if (!touches.delete(e.pointerId)) return;
    if (e.type === 'pointerup' && tap && tap.id === e.pointerId) onTap(e);
    if (touches.size < 2) pinch = null;
    if (!touches.size) tap = null;
  };
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  canvas.addEventListener('gesturestart', e => e.preventDefault());   // iPhone Safari: a pinch on the map never zooms the page

  return {
    get level(){ return clamp(level); },                          // the kept level, within what this frame allows
    // the camera eases to `to` (the player's level, or a staged scene's own framing); slow = a scene's slower move
    apply(to, dt, slow = false){
      if (Math.abs(cam.zoom - to) < .002) return;
      cam.zoom = reduce ? to : cam.zoom + (to - cam.zoom) * Math.min(1, dt * (slow ? 2 : 12)); cam.updateProjectionMatrix();
    },
    // how much the camera follows the player: the page's own amount when not zoomed in, all the way from 1.6× up
    follow(k){ return k + (1 - k) * Math.min(1, Math.max(0, (cam.zoom - 1) / .6)); },
  };
}
