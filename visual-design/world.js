// Shared 3D toolkit for every map of "Sống sót nơi công sở" (tầng Intern, phòng trọ).
// One palette, one set of prop builders, one character builder, one walk grid: similar problem, same solution.
// Pages: import * as Wd from './world.js'; const kit = Wd.makeKit(scene); ... Wd.makeWalkGrid({W, D, blockers: kit.blockers}).
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- Design tokens for the 3D world (one palette for every map) ---------- */
export const P = {
  floorA:'#f7ecd6', floorB:'#f0ddbc', carpet:'#b2504a', hallA:'#e1e4e4', hallB:'#d5dadb',
  wallL:'#c8e8ee', wallB:'#e0f2f4', trim:'#fbfdfc', half:'#b5e2d1',
  wood:'#da9c60', woodDark:'#8e542d', dark:'#2f3542', screen:'#58cef8', paper:'#fdfdfb', metal:'#c0c6d0', metalDark:'#7e8895',
  red:'#f45561', yellow:'#fbd242', green:'#44ba6a', pot:'#e77e49', sky:'#96defa', blue:'#3c83ec', partition:'#77c096', chair:'#3c83ec', stool:'#f45561',
  skin:'#f3c9a5', hair:'#2b1d16', pants:'#3a4660', shirt:'#ffffff', glass:'#bfe6f5', leather:'#4a2c22', gold:'#e3b23c', ink:'#2a2230',
  // home (phòng trọ)
  plankA:'#ecc796', plankB:'#e2b783', tileA:'#eef7f9', tileB:'#d3eaf0', rug:'#9fd3c7', night:'#34407a', balA:'#eeb08c', balB:'#e39f78',
  cat:'#f0a04b', pajama:'#b8a9e6', pajamaTrim:'#fdfdfb'
};

export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const reduce = reduceMotion;

/* ---------- Renderer: one setup for every 3D page (tầng Intern, tầng Junior, phòng trọ, quán trà sữa) ----------
   Phones (Lily 12/12, "chơi trên điện thoại 1 lúc thì game bị đơ"): the floor draws ~750 times a frame (scene + shadow) at 60 fps,
   so a phone heats up and slows down after a few minutes. On a touch screen the game draws at most 30 frames a second,
   at 1.5× pixels instead of 2×, with a lighter shadow (same look, softer edge). Computers keep everything as before.
   Movement uses real time (dt), so walking speed and every timer stay the same at 30 fps. */
export const PHONE = matchMedia('(pointer: coarse)').matches;
export function makeRenderer(stage){
  const r = new T.WebGLRenderer({antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio, PHONE ? 1.5 : 2));
  r.shadowMap.enabled = true; r.shadowMap.type = PHONE ? T.PCFShadowMap : T.PCFSoftShadowMap;
  r.outputColorSpace = T.SRGBColorSpace;
  stage.appendChild(r.domElement);
  // leaving the page (next scene, next day): give the GPU memory back now, the phone keeps old pages around for a while.
  // If the browser brings this page back from its cache (Back button), the 3D is gone: load it fresh, the save is in storage.
  addEventListener('pagehide', () => { r.dispose(); r.forceContextLoss(); });
  addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  return r;
}
export const shadowSize = n => PHONE ? n / 2 : n;   // shadow map side: half on phones
// frame cap: frameDue(now) is false for a frame that comes too soon after the last one (phones: 30 fps; computers: every frame)
export function frameCap(fps = PHONE ? 30 : 0){
  let last = -Infinity; const gap = fps ? 1000 / fps - 2 : 0;   // 2 ms slack: a 60 Hz screen's every other frame always passes
  return now => { if (now - last < gap) return false; last = now; return true; };
}

// icon labels share one stroke style so they read as one set
export const ICON = {
  // rounded speech bubble, tail at bottom-left, small ellipsis (from Lily's reference)
  dots: '<svg class="bubble" viewBox="0 0 48 46" aria-hidden="true"><path d="M24 3C12.4 3 4 10.6 4 20c0 6 3.4 11.2 8.6 14.2L10.5 43l9.3-6.4c1.4.3 2.8.4 4.2.4 11.6 0 20-7.6 20-17S35.6 3 24 3z" fill="#f2d058" stroke="#111" stroke-width="2.2" stroke-linejoin="round"/><circle cx="18.5" cy="21.5" r="1.9" fill="#111"/><circle cx="24" cy="21.5" r="1.9" fill="#111"/><circle cx="29.5" cy="21.5" r="1.9" fill="#111"/></svg>',
  // same bubble, '!' inside: today's card waits with this person
  alert: '<svg class="bubble" viewBox="0 0 48 46" aria-hidden="true"><path d="M24 3C12.4 3 4 10.6 4 20c0 6 3.4 11.2 8.6 14.2L10.5 43l9.3-6.4c1.4.3 2.8.4 4.2.4 11.6 0 20-7.6 20-17S35.6 3 24 3z" fill="#f2d058" stroke="#111" stroke-width="2.2" stroke-linejoin="round"/><rect x="21.8" y="10" width="4.4" height="12.5" rx="2.2" fill="#111"/><circle cx="24" cy="27.6" r="2.5" fill="#111"/></svg>',
};

/* ---------- People's size (Lily 19/11: a little smaller so they fit the desks and doors) ----------
   BODY_SCALE shrinks every voxel person evenly (big-head proportions stay); TAG_Y is where a label or bubble sits above a standing person's feet. */
export const BODY_SCALE = .8;
export const TAG_Y = 1.95;

/* ---------- Voxel mềm: toon light in 3 steps, and an ink outline (a slightly bigger copy, drawn from the inside) ---------- */
const TOON = (() => { const t = new T.DataTexture(new Uint8Array([115, 190, 255]), 3, 1, T.RedFormat); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; })();
const INK = new T.MeshBasicMaterial({color:P.ink, side:T.BackSide});
const OUTLINE = .03;    // outline width, in a person's own units (before BODY_SCALE); bảng nhân vật 15/12: nét viền đậm hơn
function outlineOf(geos){ const g = mergeGeometries(geos), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i)*OUTLINE, p.getY(i) + n.getY(i)*OUTLINE, p.getZ(i) + n.getZ(i)*OUTLINE);
  const m = new T.Mesh(g, INK); m.castShadow = m.receiveShadow = false; m.userData.outline = true; return m; }

/* ---------- Builders + characters, bound to one scene ---------- */
export function makeKit(scene){
  const matCache = {};
  const mat = (c, extra={}) => { const k = c + JSON.stringify(extra); return matCache[k] ||= new T.MeshStandardMaterial({color:c, roughness:.8, ...extra}); };
  const blockers = []; // floor-plan rectangles nobody can walk through
  const hotMeshes = [];
  function box(x, z, y, w, d, h, color, o={}){
    const r = o.round ?? Math.min(.06, Math.min(w, d, h) * .25);
    const g = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d);
    const mesh = new T.Mesh(g, o.faces || o.material || mat(color));
    mesh.position.set(x + w/2, y + h/2, z + d/2);
    mesh.castShadow = o.cast ?? true; mesh.receiveShadow = true;
    if (o.hot) { mesh.userData.hot = o.hot; hotMeshes.push(mesh); }
    if (o.shell) mesh.userData.shell = true; // floor and walls: stay drawn even while the room is closed
    scene.add(mesh);
    if (o.block) blockers.push({x0:x, z0:z, x1:x+w, z1:z+d});
    return mesh;
  }
  function textTex(text, {w=512, h=128, bg='#fff', fg=P.ink, size=64}={}){
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${size}px "Baloo 2", sans-serif`; x.fillText(text, w/2, h/2 + size*.06);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z. The camera sees +x, +y, +z.
  const faceMats = (base, idx, m) => { const a = Array(6).fill(mat(base)); a[idx] = m; return a; };
  const sign = (x, z, y, w, d, h, text, bg, fg, face, size=64, tw=512, th=128) =>
    box(x, z, y, w, d, h, bg, {round:0, cast:false, faces:faceMats(bg, face, new T.MeshStandardMaterial({map:textTex(text,{bg,fg,size,w:tw,h:th}), roughness:.8}))});
  const plant = (x, z, s=1) => { box(x, z, 0, .6*s, .6*s, .5*s, P.pot, {block:true});
    [[0,.95,0,.38],[.18,1.3,.1,.3],[-.14,1.25,-.12,.27],[0,1.6,0,.22]].forEach(([dx,y,dz,r])=>{
      const m = new T.Mesh(new T.IcosahedronGeometry(r*s,0), mat(P.green)); m.position.set(x+.3*s+dx*s, y*s, z+.3*s+dz*s); m.castShadow = true; scene.add(m); }); };
  /* Voxel people (Lily 19/11, approved from the preview in nhan-vat-voxel/): big head, big white eyes, short body, stepped hair.
     Voxel mềm (Lily 14/12, chosen from phong-cach-nhan-vat-3d/): the same blocks with rounded edges like the furniture, 3-step toon
     light and an ink outline. Same options and same parts as before, so every page keeps walking, sitting and talking the same way.
     Boxes of one colour inside one moving part are merged into one mesh, and each part gets one outline mesh. */
  /* Bảng nhân vật (Lily 15/12, "đổi búp bê luôn"): a smaller head on a longer body, like the sheet. Everything above the hips is built as before
     and lifted by LEG (longer legs); the head (hair, face, hats and all) is the same model shrunk to HEAD_K. Total height stays about the same,
     so desks, doors, name tags and bubbles still fit. */
  const HIP = .36, SHOULDER = .86, HEAD_W = .92, HEAD_H = .8, HEAD_D = .82, K = BODY_SCALE, LEG = .24, ARM = .08, HEAD_K = .8;
  const charMats = {}, charMat = c => charMats[c] ||= new T.MeshToonMaterial({color:c, gradientMap:TOON});   // what anything worn on a person is made of
  const voxel = (w, h, d) => { const r = Math.min(.05, Math.min(w, h, d) * .3);                                // rounded like the furniture; tiny bits stay square
    return (r > .012 ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d).toNonIndexed()); };
  const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString();
  function makeChar({hair=P.hair, shirt=P.shirt, pants=P.pants, tie=null, lanyard=false, style='short', bag=false, chefHat=false, helmet=null,
                     glasses=null, sunglasses=false, mustache=false, headphones=null, scarf=null, apron=false, clip=null, blush=false, scale=[1,1,1],
                     bow=null, sparkle=false, collar=null, skirt=null, starClip=null, belly=null, tieBand=null, sprite=null,
                     eyeColor='#5a3a24', mood='thuong'}={}){
    const g = new T.Group(), parts = {}, buckets = new Map(), lines = new Map();
    // b(x, y, z, w, h, d): a box centred on x/z, sitting on y, inside `parent`; drawn when that parent is flushed.
    // Blocks at least .05 thick get the outline; flat face details (eyes, mouth, badge) do not, so a face stays clean
    const b = (x, y, z, w, h, d, c, parent=g, rot=0) => { if (parent === g) y += LEG; const geo = voxel(w, h, d); if (rot) geo.rotateZ(rot); geo.translate(x, y + h/2, z);   // the torso sits on the longer legs
      let m = buckets.get(parent); if (!m) buckets.set(parent, m = new Map()); if (!m.has(c)) m.set(c, []); m.get(c).push(geo);
      if (Math.min(w, h, d) >= .05) { if (!lines.has(parent)) lines.set(parent, []); lines.get(parent).push(geo.clone()); } };
    // SHIRT stands for the shirt colour and marks those meshes (userData.shirt), so a dress-code day recolours the shirt and nothing else of the same colour
    const SHIRT = 'shirt:' + shirt;
    const flush = parent => { for (const [c, geos] of buckets.get(parent) || []) { const isShirt = c === SHIRT;
        const mesh = new T.Mesh(mergeGeometries(geos), charMat(isShirt ? shirt : c)); mesh.castShadow = mesh.receiveShadow = true; mesh.userData.shirt = isShirt; parent.add(mesh); geos.forEach(x => x.dispose()); }
      const ln = lines.get(parent); if (ln) { parent.add(outlineOf(ln)); ln.forEach(x => x.dispose()); }
      buckets.delete(parent); lines.delete(parent); };
    const pivot = (x, y) => { const p = new T.Group(); p.position.set(x, y, 0); g.add(p); return p; };
    const shoe = shade(pants, .55), skinDark = '#e3a983';

    // legs (pivot at the hip) with shoes; arms (pivot at the shoulder) with hands
    parts.legL = pivot(-.13, HIP + LEG); parts.legR = pivot(.13, HIP + LEG);
    for (const L of [parts.legL, parts.legR]) { b(0, -HIP - LEG, .03, .2, .1, .28, shoe, L); b(0, -.26 - LEG, 0, .19, .26 + LEG, .21, pants, L); }
    parts.armL = pivot(-.39, SHOULDER + LEG); parts.armR = pivot(.39, SHOULDER + LEG);
    for (const A of [parts.armL, parts.armR]) { b(0, -.36 - ARM, 0, .17, .36 + ARM, .21, SHIRT, A); b(0, -.48 - ARM, 0, .15, .13, .17, P.skin, A); }
    if (bag) b(.13, -.66 - ARM, 0, .1, .3, .4, P.leather, parts.armR);
    // torso + what is worn on it
    b(0, HIP, 0, .6, .5, .36, SHIRT);
    b(0, HIP, 0, .62, .08, .38, pants);                                                    // belt line = top of the trousers
    if (skirt) { b(0, HIP - .2, 0, .72, .28, .46, skirt); b(0, HIP - .22, 0, .76, .05, .5, collar || '#ffffff');               // A-line skirt, frill hem, pleats
      [-.24, 0, .24].forEach(x => b(x, HIP - .2, .23, .04, .26, .02, shade(skirt, .85))); }
    if (collar) { [-1, 1].forEach(s => b(s*.13, .74, .17, .22, .1, .06, collar));                                             // round collar, a bow at the neck
      if (bow) { [-1, 1].forEach(s => b(s*.07, .7, .21, .1, .08, .03, bow)); b(0, .7, .22, .05, .06, .03, shade(bow, .8)); } }
    if (lanyard) { b(0, .5, .19, .14, .16, .02, P.blue); b(0, .54, .19, .08, .06, .025, P.paper); [-.08, .08].forEach(x => b(x, .66, .185, .04, .2, .02, P.red)); }
    if (tie) { b(0, .5, .185, .1, .34, .02, tie); b(0, .78, .185, .14, .07, .025, tie); }
    if (apron) { const ap = typeof apron === 'string' ? apron : '#f2efe6';   // a colour: cô Ba's brown canteen apron (bảng nhân vật 15/12)
      b(0, .3, .19, .5, .52, .02, ap); b(0, .52, .2, .22, .1, .02, typeof apron === 'string' ? shade(ap, .75) : P.red); }
    if (belly) b(0, HIP - .04, .2, .44, .38, .12, belly);                                  // chị Hiền, đang mang bầu: the dress rounds out in front
    if (scarf) { b(0, .8, 0, .66, .1, .42, scarf); b(.14, .58, .2, .1, .24, .04, scarf); }

    // head: one big cube; face on +z
    const H = new T.Group(); H.position.y = SHOULDER + LEG; H.scale.setScalar(HEAD_K); g.add(H); parts.head = H;
    const hw = HEAD_W, hh = HEAD_H, hd = HEAD_D, fz = hd/2;
    b(0, 0, 0, hw, hh, hd, P.skin, H);
    [-.47, .47].forEach(x => b(x, .3, 0, .06, .16, .14, skinDark, H));                   // ears
    if (sunglasses) [-1, 1].forEach(s => b(s*.19, .24, fz + .01, .3, .3, .03, '#111111', H));
    b(0, .2, fz + .02, .08, .08, .04, skinDark, H);                                        // small nose
    if (mustache) b(0, .12, fz + .02, .32, .07, .04, hair, H);
    const frame = sunglasses ? '#111111' : glasses;
    if (frame) { [-1, 1].forEach(s => { const x = s*.19;
        b(x, .56, fz + .03, .3, .04, .03, frame, H); b(x, .24, fz + .03, .3, .04, .03, frame, H);
        b(x - .13, .24, fz + .03, .04, .32, .03, frame, H); b(x + .13, .24, fz + .03, .04, .32, .03, frame, H); });
      b(0, .42, fz + .03, .1, .04, .03, frame, H); }
    if (clip) b(hw/2 + .08, hh - .22, .18, .08, .14, .2, clip, H);
    if (starClip) { const X = hw/2 + .06; b(X, hh - .3, .2, .06, .2, .07, starClip, H); b(X, hh - .24, .2, .06, .07, .2, starClip, H); }
    // headphones (Lily 14/12): a band that rides above any hair, soft pad, metal sliders, big cups with a white plate and a light, a mic to the mouth
    if (headphones) { const pad = '#2f3542', side = hw/2;
      b(0, hh + .38, 0, .5, .1, .2, headphones, H); b(0, hh + .34, 0, .44, .05, .14, pad, H);
      [-1, 1].forEach(s => { b(s*.32, hh + .3, 0, .16, .12, .2, headphones, H); b(s*.44, hh + .18, 0, .14, .16, .2, headphones, H);
        b(s*(side + .1), .56, 0, .06, hh - .32, .1, '#d6dbe3', H);
        b(s*(side + .14), .08, 0, .16, .5, .42, headphones, H); b(s*(side + .05), .12, 0, .05, .42, .34, pad, H);
        b(s*(side + .23), .16, 0, .03, .32, .26, '#ffffff', H); b(s*(side + .245), .27, .06, .02, .06, .06, P.screen, H); });
      b(-(side + .17), .06, .24, .05, .05, .3, pad, H); b(-(side + .1), .04, .42, .1, .06, .12, pad, H); b(-.36, .02, fz + .05, .1, .08, .08, headphones, H); }
    // chef hat: the band is a little wider and taller than the hair's top slab (hw + .06, .18 tall) so it wraps it whole;
    // a band that ends at the same height leaves two top faces in one plane and they flicker grey/white as the camera moves (Lily 13/12)
    if (chefHat) { b(0, hh, 0, hw + .1, .2, hd + .1, '#ffffff', H); b(0, hh + .2, 0, .7, .16, .62, '#f4f4f0', H); b(0, hh + .36, 0, 1.0, .24, .9, '#ffffff', H); b(0, hh + .6, 0, .7, .1, .6, '#ffffff', H); }
    if (helmet) { b(0, hh - .12, -.02, hw + .1, .32, hd + .1, helmet, H); b(0, hh + .2, -.02, hw - .1, .08, hd - .1, helmet, H); b(0, hh - .12, fz + .03, hw + .1, .06, .14, shade(helmet, .8), H); }
    flush(H);

    // hair: stepped slabs, in its own group so it can change (setHair)
    const hairG = new T.Group(); H.add(hairG);
    parts.setHair = (st) => { hairG.clear(); const Hg = hairG; if (st === 'none') return;
      const top = (h=.18) => b(0, hh, -.01, hw + .06, h, hd + .06, hair, Hg);
      const back = (h=hh) => b(0, hh - h, -fz - .03, hw + .06, h, .08, hair, Hg);
      const sides = (h=.4, depth=hd) => [-1, 1].forEach(s => b(s*(hw/2 + .03), hh - h, -.02, .06, h, depth, hair, Hg));
      const fringe = () => b(0, hh - .1, fz - .02, .9, .1, .08, hair, Hg);
      if (st === 'bald') { back(.36); [-1, 1].forEach(s => b(s*(hw/2 + .03), .34, -.12, .06, .3, .5, hair, Hg)); }
      else if (st === 'curly') { top(.14); back(.5); sides(.36, .6);
        for (let i=-2;i<=2;i++) for (let j=-2;j<=1;j++) if ((i+j)%2===0) b(i*.18, hh + .14, j*.18 + .04, .18, .1, .18, shade(hair, 1.25), Hg); }
      else { top(); back(st === 'short' || st === 'spiky' ? .5 : hh);
        if (st === 'short') { sides(.28, .6); b(-.12, hh - .14, fz - .02, .62, .14, .08, hair, Hg); b(.32, hh - .24, fz - .02, .22, .24, .08, hair, Hg); }
        if (st === 'spiky') { sides(.28, .6); [[-.3,.08],[-.1,-.1],[.12,.06],[.3,-.12],[0,.24]].forEach(([x,z], i) => b(x, hh + .18, z, .2, .12 + (i%2)*.08, .2, hair, Hg)); b(0, hh - .1, fz - .02, .9, .1, .08, hair, Hg); }
        if (st === 'long') { sides(hh + .22, hd); b(0, -.3, -fz - .03, hw + .06, hh + .3, .08, hair, Hg); b(0, hh - .16, fz - .02, .5, .16, .08, hair, Hg); b(-.34, hh - .26, fz - .02, .24, .26, .08, hair, Hg); }
        if (st === 'bob') { sides(hh - .08, hd); b(0, hh - .12, fz - .02, hw + .06, .12, .08, hair, Hg); }
        if (st === 'bun') { sides(.36, .7); b(0, hh + .18, -.12, .34, .28, .34, hair, Hg); b(0, hh + .2, -.12, .38, .06, .38, shade(hair, 1.3), Hg); fringe(); }
        if (st === 'twintails') { sides(.36, .7); b(0, hh - .14, fz - .02, hw + .06, .14, .08, hair, Hg);                          // blunt bangs
          [-1, 1].forEach(s => { const x = s*(hw/2 + .1); b(x, hh - .16, -.12, .16, .2, .2, hair, Hg);                                    // tied high,
            b(s*(hw/2 + .24), hh - .3, -.12, .2, .26, .24, hair, Hg); b(s*(hw/2 + .32), .2, -.12, .2, .36, .22, hair, Hg);               // spring out, then fall
            b(s*(hw/2 + .3), .06, -.1, .16, .16, .18, shade(hair, 1.2), Hg);
            if (bow) { b(x, hh - .12, 0, .1, .1, .08, shade(bow, .8), Hg); [-1, 1].forEach(t => b(x, hh - .14 + .02*t, t*.13, .1, .22, .16, bow, Hg)); } }); }
        if (st === 'ponytail') { sides(.36, .7); b(0, .1, -fz - .14, .2, .5, .2, hair, Hg); b(0, .56, -fz - .1, .14, .1, .14, tieBand || P.yellow, Hg); fringe(); }
      }
      flush(Hg); };
    parts.setHair(helmet ? 'none' : style);                                              // hair stays under the helmet
    /* face (Lily 14/12, expressions): pixel-art eyes (white, iris, pupil, shine, upper lid), brows, mouth, blush, in their own group
       so a mood can swap them: parts.setFace('thuong' | 'vui' | 'ngac' | 'met' | 'lo' | 'gian'). Glasses and sunglasses stay on the head. */
    const faceG = new T.Group(); H.add(faceG);
    const IRIS = eyeColor, LIP = '#8a3b3b', F = (x, y, w, h, c, dz = 0, rot = 0) => b(x, y, fz + .005 + dz, w, h, .02, c, faceG, rot);
    parts.setFace = (mood = 'thuong') => { faceG.children.forEach(m => m.geometry.dispose()); faceG.clear(); parts.mood = mood;
      const eyesOpen = (h = .3, iris = .2, lookY = 0) => [-1, 1].forEach(s => { const x = s*.19, big = sparkle ? 1.12 : 1;
        F(x, .28, .24*big, h*big, '#ffffff'); F(x - s*.02, .29 + lookY, .16*big, iris*big, IRIS, .01); F(x - s*.02, .31 + lookY, .08, iris*.55, P.ink, .02);   // white, iris, pupil
        F(x - s*.06, .28 + h*big - .1 + lookY, .05, .05, '#ffffff', .03); if (sparkle) F(x + s*.03, .32 + lookY, .03, .03, '#ffffff', .03);              // shine
        F(x, .28 + h*big - .01, .26*big, .035, P.ink, .03); if (sparkle) F(x + s*.14, .28 + h*big - .04, .04, .05, P.ink, .03); });         // upper lid (+ lash)
      const brows = (y = .62, tilt = 0, w = .2, t = .045) => { if (!frame) [-1, 1].forEach(s => F(s*.19, y, w, t, hair, 0, -s*tilt)); };
      const mouth = {
        smile: () => { F(0, .07, .12, .035, LIP); [-1, 1].forEach(s => F(s*.07, .095, .035, .035, LIP)); },
        grin:  () => { F(0, .04, .18, .09, LIP); F(0, .1, .18, .03, '#ffffff', .005); F(0, .04, .1, .03, '#e8707a', .005); },
        o:     () => { F(0, .03, .1, .12, LIP); F(0, .05, .05, .06, '#e8707a', .005); },
        flat:  () => F(0, .08, .14, .03, LIP),
        frown: () => { F(0, .09, .12, .035, LIP); [-1, 1].forEach(s => F(s*.07, .065, .035, .035, LIP)); },
        wavy:  () => [-.06, 0, .06].forEach((x, i) => F(x, .07 + (i%2)*.025, .05, .03, LIP)) };
      if (!sunglasses) {
        if (mood === 'vui') [-1, 1].forEach(s => { F(s*.19 - .05, .4, .14, .04, P.ink, 0, .6); F(s*.19 + .05, .4, .14, .04, P.ink, 0, -.6); });   // ^ ^
        else if (mood === 'ngac') eyesOpen(.36, .16);
        else if (mood === 'met') [-1, 1].forEach(s => { F(s*.19, .28, .24, .14, '#ffffff'); F(s*.19 - s*.02, .28, .16, .1, IRIS, .01); F(s*.19 - s*.02, .28, .08, .07, P.ink, .02);
          F(s*.19, .41, .27, .04, P.ink, .03); F(s*.19, .24, .18, .025, shade(P.skin, .85), .0); });                          // heavy lids, dark circles
        else if (mood === 'lo') eyesOpen(.28, .18, -.04);
        else if (mood === 'gian') [-1, 1].forEach(s => { F(s*.19, .28, .24, .2, '#ffffff'); F(s*.19 - s*.02, .28, .16, .16, IRIS, .01); F(s*.19 - s*.02, .3, .08, .1, P.ink, .02);
          F(s*.19, .47, .27, .04, P.ink, .03, s*.25); });
        else eyesOpen();
      }
      ({vui: () => { brows(.66); mouth.grin(); }, ngac: () => { brows(.72); mouth.o(); }, met: () => { brows(.56); mouth.flat(); },
        lo: () => { brows(.62, .3); mouth.wavy(); F(hw/2 - .08, .56, .06, .1, '#9fdcf5', .02); F(hw/2 - .08, .53, .04, .04, '#9fdcf5', .02); },   // a drop of sweat
        gian: () => { brows(.56, -.35, .22, .06); mouth.frown(); }, thuong: () => { brows(); mouth.smile(); }})[mood]?.() ?? (brows(), mouth.smile());
      if (blush) [-1, 1].forEach(s => { F(s*.31, .13, .14, .06, '#f2a0a6'); F(s*.31, .11, .08, .1, '#f2a0a6'); });   // round blush
      flush(faceG); };
    parts.setFace(mood);
    for (const p of [g, parts.legL, parts.legR, parts.armL, parts.armR]) flush(p);
    g.scale.set(...scale.map(v => v * K));
    if (sprite) paper2D(g, sprite);   // thử nhân vật 2D (Lily 15/12): the drawing stands in for the voxel body, every part still moves underneath
    scene.add(g);
    // hip: leg pivot height (sitting puts it on the seat); headY: resting head height; lie: lift that keeps the head above the floor when lying on the back
    return {g, parts, path:[], phase:0, hip: (HIP + LEG) * scale[1] * K, headY: SHOULDER + LEG, lie: (fz * HEAD_K + .07) * scale[2] * K};
  }
  const tagHot = (c, id) => c.g.traverse(m => { if (m.isMesh) { m.userData.hot = id; hotMeshes.push(m); } });
  return {mat, charMat, box, textTex, faceMats, sign, plant, makeChar, tagHot, blockers, hotMeshes};
}

/* ---------- Thử nhân vật 2D (Lily 15/12, chọn "Thử nhân vật 2D cắt từ tranh") ----------
   A person drawn on Lily's character sheet (front, side, back, cut out in nhan-vat-2d/) stands in the 3D room as a flat card that always faces
   the camera. The voxel body is still built and still walks, sits and turns underneath (every page's code stays the same); it is only hidden.
   Each frame, just before it is drawn, the card picks the drawing for the way the person faces from the camera (side view flipped for the other side)
   and bobs a little while walking. One card, one draw call a person, cheaper than the voxel body. */
const SPRITE_H = 1.6;                                    // card height in tiles: about as tall as a voxel person (head included)
const spriteTex = {};
function spriteMap(who, view){ const k = who + '-' + view; if (spriteTex[k]) return spriteTex[k];
  const t = spriteTex[k] = new T.TextureLoader().load(`nhan-vat-2d/${k}.png`, x => { x.userData.ready = true; });
  t.colorSpace = T.SRGBColorSpace; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; }
const SPRITE_ASPECT = {truoc:.46, nghieng:.4, sau:.45};   // width / height of each cut-out (nhan-vat-2d/*.png), close for both people
function paper2D(g, who){
  for (const ch of [...g.children]) ch.visible = false;   // voxel body: built, animated, not drawn
  const mats = {}; for (const v of ['truoc', 'nghieng', 'sau']) mats[v] = new T.MeshBasicMaterial({map:spriteMap(who, v), alphaTest:.5, side:T.DoubleSide});
  const geo = new T.PlaneGeometry(1, 1); geo.translate(0, .5, 0);   // pivot at the feet
  const card = new T.Mesh(geo, mats.truoc); card.castShadow = true; card.matrixAutoUpdate = false; card.matrixWorldAutoUpdate = false;
  card.raycast = T.Mesh.prototype.raycast; card.userData.card = true; card.frustumCulled = false;
  const at = new T.Vector3(), q = new T.Quaternion(), face = new T.Vector3(), eye = new T.Vector3(), sc = new T.Vector3(), up = new T.Vector3(0, 1, 0), cq = new T.Quaternion();
  let lastY = null, bob = 0, last = 0;
  card.onBeforeRender = (r, scn, camera) => {
    g.getWorldPosition(at); g.getWorldQuaternion(q);
    face.set(0, 0, 1).applyQuaternion(q).setY(0).normalize();                   // the way the person looks
    eye.set(0, 0, 1).applyQuaternion(camera.quaternion); const tilt = Math.hypot(eye.x, eye.z) || 1; eye.setY(0).normalize();    // from the person towards the camera
    const dot = face.dot(eye), side = face.x * eye.z - face.z * eye.x;
    const view = dot > .55 ? 'truoc' : dot < -.55 ? 'sau' : 'nghieng';
    card.material = mats[view];
    const now = performance.now(), moving = lastY != null && Math.abs(at.x - lastY.x) + Math.abs(at.z - lastY.z) > 1e-4;
    bob = moving ? bob + (now - last) / 1000 * 11 : 0; last = now; lastY = (lastY || new T.Vector3()).copy(at);
    const h = SPRITE_H * (g.scale.y / BODY_SCALE), w = h * SPRITE_ASPECT[view] * (view === 'nghieng' && side > 0 ? -1 : 1);   // the side drawing looks left; flip it for the other side
    at.y += moving && !reduce ? Math.abs(Math.sin(bob)) * .06 : 0;
    // the card stands upright (turns only round its feet), so a seated person never leans into the desk; stretched by the camera's tilt to keep its height on screen
    cq.setFromAxisAngle(up, Math.atan2(eye.x, eye.z)); card.matrixWorld.compose(at, cq, sc.set(w, h / tilt, 1));
  };
  g.add(card);
}

/* ---------- Moods (Lily 14/12): a face reacts for a moment, then goes back to how that person feels at rest ----------
   const feel = feelings(); feel.now(c, 'vui') after a good choice; feel.rest(c, mood) a few times a second (cheap: the face is rebuilt only when it changes). */
export const restingMood = s => s.stats.pin < 30 ? 'met' : 'thuong';   // the player: low Pin shows on the face
export function feelings(){
  const until = new WeakMap(), set = (c, mood) => { if (c?.parts?.setFace && c.parts.mood !== mood) c.parts.setFace(mood); };
  return {now(c, mood, ms = 2500){ if (!c) return; set(c, mood); until.set(c, performance.now() + ms); },
          rest(c, mood){ if (c && (until.get(c) || 0) <= performance.now()) set(c, mood); }};
}

/* ---------- Floor patterns: one painter for every patterned floor (office floors, công ty mới) ----------
   paintFloor(ctx, px, py, w, h, {tiles, pattern, chips}, parity, seed, ppu): fills a w x h pixel area, ppu pixels a tile.
   'checker' (default): one of the two tiles (parity picks); 'plank': light wood boards, staggered; 'terrazzo': tiles[0] with coloured chips
   (a fixed pseudo-random sequence from seed, so it looks the same every time). */
export function paintFloor(x, px, py, w, h, {tiles, pattern = 'checker', chips = []}, parity = 0, seed = 7, ppu = w){
  if (pattern === 'plank') {   // four boards a tile, along x, joints staggered
    const rh = h / 4;
    for (let r = 0; r < 4; r++) { x.fillStyle = tiles[(r + parity) % 2]; x.fillRect(px, py + r*rh, w, rh);
      x.fillStyle = 'rgba(110,70,30,.16)'; x.fillRect(px, py + (r + 1)*rh - 1, w, 1); x.fillRect(px + ((r*5 + parity*3) % 8) * w/8, py + r*rh, 1, rh); }
    return;
  }
  x.fillStyle = pattern === 'terrazzo' ? tiles[0] : tiles[parity % 2]; x.fillRect(px, py, w, h);
  if (pattern !== 'terrazzo') return;
  let r = seed; const next = () => (r = (r * 9301 + 49297) % 233280) / 233280, u = ppu / 64;
  const n = Math.round(w * h / (ppu * ppu) * 16.25);   // about 16 chips a tile
  for (let i = 0; i < n; i++) { x.fillStyle = chips[i % chips.length]; x.beginPath(); x.ellipse(px + next()*w, py + next()*h, (2 + (i % 3)) * u, (1.5 + (i % 2)) * u, i, 0, Math.PI*2); x.fill(); }
}

/* ---------- Office kit: the pieces every office floor is built from (tầng Intern, tầng Junior). Same desk, same chair, same wall on every floor ----------
   look: the floor's own colours (Lily 13/12, tầng Junior "tươi sáng, thời thượng"): any key of P, read by the pieces below
   (walls, half walls, desks, chairs, stools, plants). The map's build gets the merged palette as k.C. No look = tầng Intern, unchanged. */
// Pages: const office = Wd.makeOffice(scene, kit, F.LOOK); office.floorSlabs({W, D, rooms, slabs}); office.desk(...); ...
export function makeOffice(scene, {mat, box, sign, faceMats, blockers}, look = {}){
  const C = {...P, ...look};
  const roomIn = rooms => (x, z) => rooms.find(r => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
  // Floor: one texture, each room its own tiles (and pattern). The slab is cut into pieces (slabs: [x0, z0, x1, z1]) along the rooms that open later,
  // so a closed room keeps its floor in grey: same checker, no colour (the room is there, just not yet yours)
  function floorSlabs({W, D, rooms, slabs}){
    const roomAt = roomIn(rooms), K = 32;   // pixels a tile: room for a pattern, nearest filter keeps the checker crisp
    const c = document.createElement('canvas'); c.width = W*K; c.height = D*K; const x = c.getContext('2d');
    for (let i=0;i<W;i++) for (let j=0;j<D;j++){ const r = roomAt(i+.5, j+.5); paintFloor(x, i*K, j*K, K, K, r || {tiles:[C.hallA, C.hallB]}, i+j, i*31 + j*17 + 7, K); }
    const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; t.colorSpace = T.SRGBColorSpace;
    const g = document.createElement('canvas'); g.width = W; g.height = D; const gx = g.getContext('2d');
    for (let i=0;i<W;i++) for (let j=0;j<D;j++){ gx.fillStyle = ['#d6d6d3', '#cbcbc8'][(i+j)%2]; gx.fillRect(i,j,1,1); }
    const gt = new T.CanvasTexture(g); gt.magFilter = T.NearestFilter; gt.colorSpace = T.SRGBColorSpace;
    const part = (tex, x0, z0, x1, z1) => { const c = tex.clone(); c.repeat.set((x1-x0)/W, (z1-z0)/D); c.offset.set(x0/W, 1 - z1/D); c.needsUpdate = true; return new T.MeshStandardMaterial({map:c, roughness:.9}); };
    for (const [x0, z0, x1, z1] of slabs) { const top = part(t, x0, z0, x1, z1);
      const m = box(x0, z0, -.2, x1-x0, z1-z0, .2, C.floorB, {round:0, cast:false, shell:true, faces:[mat('#d8c39e'),mat(C.floorB),top,mat(C.floorB),mat('#e2cfab'),mat(C.floorB)]});
      m.userData.floor = {open:top, closed:part(gt, x0, z0, x1, z1)}; }
  }
  // Room dividers: low walls keep every room visible from above; glass for closed rooms (the boss, meetings)
  const halfWall = (x0, z0, x1, z1) => { box(x0, z0, 0, x1-x0, z1-z0, 1.05, C.half, {round:0, block:true, shell:true}); box(x0-.02, z0-.02, 1.05, x1-x0+.04, z1-z0+.04, .06, C.trim, {round:0, shell:true}); };
  const glass = new T.MeshStandardMaterial({color:C.glass, transparent:true, opacity:.28, roughness:.1, depthWrite:false});
  const glassWall = (x0, z0, x1, z1) => { const w = x1-x0, d = z1-z0;
    box(x0, z0, 0, w, d, 2.3, C.glass, {round:0, material:glass, cast:false, block:true, shell:true});
    box(x0, z0, 2.3, w, d, .08, C.metalDark, {round:0, shell:true}); box(x0, z0, 0, w, d, .08, C.metalDark, {round:0, cast:false, shell:true}); };
  // rooms that open later (cards rooms + 'unlock' cards): a striped barrier blocks each door until then; gates[room] = [{meshes, rect}]
  const gates = {};
  function gate(room, x0, z0, x1, z1, face){
    const along = x1 - x0 > z1 - z0, len = along ? x1 - x0 : z1 - z0, meshes = [];
    const post = (x, z) => meshes.push(box(x - .07, z - .07, 0, .14, .14, 1.05, P.dark, {round:.03}));
    if (along) { post(x0 + .12, (z0 + z1) / 2); post(x1 - .12, (z0 + z1) / 2); meshes.push(sign(x0 + .05, z0, .45, len - .1, z1 - z0, .42, 'TẠM ĐÓNG', P.yellow, P.dark, face, 70, 512, 96)); }
    else { post((x0 + x1) / 2, z0 + .12); post((x0 + x1) / 2, z1 - .12); meshes.push(sign(x0, z0 + .05, .45, x1 - x0, len - .1, .42, 'TẠM ĐÓNG', P.yellow, P.dark, face, 70, 512, 96)); }
    const rect = {x0, z0, x1, z1}; blockers.push(rect); (gates[room] ||= []).push({meshes, rect});
  }
  const desk = (x, z, facing, {mine=false, chair=true, hot}={}) => { // facing +1: screen faces +z
    if (mine) hot = 'desk';
    box(x, z, .86, 2, 1, .06, C.wood, {round:0, cast:false});
    box(x, z, 0, .08, 1, .86, C.woodDark, {round:0}); box(x + 1.92, z, 0, .08, 1, .86, C.woodDark, {round:0});
    blockers.push({x0:x, z0:z, x1:x+2, z1:z+1});
    const mz = facing > 0 ? z + .12 : z + .8;
    box(x + .55, mz, .92, .9, .08, .58, P.dark, {round:.02, hot, faces: facing > 0 ? faceMats(P.dark, 4, mat(P.screen,{emissive:P.screen, emissiveIntensity:.45})) : undefined});
    box(x + .6, facing > 0 ? z + .45 : z + .3, .92, .7, .22, .03, P.metal, {round:.01});
    if (mine){
      for (let k=0;k<9;k++) box(x + .1 + (k%2)*.04, z + .25, .95 + k*.085, .38, .48, .075, P.paper, {round:.01, hot});
      box(x + 1.55, z + .6, .95, .14, .14, .18, P.paper, {round:.04});
      box(x + 1.38, mz + .085, 1.25, .13, .01, .13, P.yellow, {round:0, cast:false});
    }
    if (chair) officeChair(x + 1, facing > 0 ? z + 1.43 : z - .48, facing);
  };
  function officeChair(cx, cz, facing, axis = 'z'){ // seat + back + gas lift + 4-star base with casters; facing = side the backrest is on
    box(cx - .3, cz - .28, .45, .6, .55, .08, C.chair);
    if (axis === 'z') box(cx - .3, facing > 0 ? cz + .22 : cz - .28, .5, .6, .07, .6, C.chair);
    else box(facing > 0 ? cx + .23 : cx - .3, cz - .28, .5, .07, .55, .6, C.chair);
    box(cx - .04, cz - .04, .1, .08, .08, .36, P.metalDark, {round:.02});
    box(cx - .3, cz - .03, .07, .6, .06, .04, P.dark, {round:.01}); box(cx - .03, cz - .3, .07, .06, .6, .04, P.dark, {round:.01});
    [[-.3,0],[.3,0],[0,-.3],[0,.3]].forEach(([dx,dz]) => { const w = new T.Mesh(new T.SphereGeometry(.045, 10, 8), mat(P.ink)); w.position.set(cx + dx, .045, cz + dz); scene.add(w); });
  }
  // a round table with three stools; seats get [seat x, z, facing, approach x, z] (people sit there to gossip)
  function roundTable(cx, cz, seats){
    const t = new T.Mesh(new T.CylinderGeometry(.7,.7,.06,28), mat(C.wood)); t.position.set(cx,.76,cz); t.castShadow = t.receiveShadow = true; scene.add(t);
    const l = new T.Mesh(new T.CylinderGeometry(.08,.12,.74,12), mat(P.dark)); l.position.set(cx,.37,cz); l.castShadow = true; scene.add(l);
    const f = new T.Mesh(new T.CylinderGeometry(.35,.35,.04,20), mat(P.dark)); f.position.set(cx,.02,cz); scene.add(f);
    box(cx - .15, cz - .15, .79, .3, .3, .1, P.paper, {round:.05});
    blockers.push({x0:cx-.7, z0:cz-.7, x1:cx+.7, z1:cz+.7});
    [Math.PI/2, Math.PI*7/6, Math.PI*11/6].forEach(a => {
      const sx = cx + Math.cos(a)*1.05, sz = cz + Math.sin(a)*1.05;
      const st = new T.Mesh(new T.CylinderGeometry(.24,.24,.06,18), mat(C.stool)); st.position.set(sx,.45,sz); st.castShadow = true; scene.add(st);
      const sl = new T.Mesh(new T.CylinderGeometry(.05,.07,.42,10), mat(P.metalDark)); sl.position.set(sx,.21,sz); sl.castShadow = true; scene.add(sl);
      blockers.push({x0:sx-.24, z0:sz-.24, x1:sx+.24, z1:sz+.24});
      seats.push([sx, sz, Math.atan2(cx - sx, cz - sz), cx + Math.cos(a)*1.75, cz + Math.sin(a)*1.75]);
    });
  }
  return {C, roomIn, floorSlabs, halfWall, glassWall, gate, gates, desk, officeChair, roundTable};
}

/* ---------- Walk grid (0.5 tile cells) + A*; walkable(x, z) leaves out ground that is not part of the map ---------- */
export function makeWalkGrid({W, D, blockers, walkable = () => true}){
  const CELL = .5, GW = Math.round(W/CELL), GD = Math.round(D/CELL), R = .22;
  const blocked = new Uint8Array(GW*GD);
  function buildGrid(){ blocked.fill(0);
    for (let i=0;i<GW;i++) for (let j=0;j<GD;j++){
      if (!walkable((i+.5)*CELL, (j+.5)*CELL)) { blocked[i+j*GW] = 1; continue; }
      const x0 = i*CELL - R, x1 = (i+1)*CELL + R, z0 = j*CELL - R, z1 = (j+1)*CELL + R;
      for (const b of blockers) if (x0 < b.x1 && x1 > b.x0 && z0 < b.z1 && z1 > b.z0) { blocked[i+j*GW] = 1; break; }
    } }
  buildGrid();
  const cellOf = (x, z) => [Math.max(0, Math.min(GW-1, Math.floor(x/CELL))), Math.max(0, Math.min(GD-1, Math.floor(z/CELL)))];
  function nearestFree(i, j){
    if (!blocked[i+j*GW]) return [i,j];
    for (let r=1;r<8;r++) for (let di=-r;di<=r;di++) for (let dj=-r;dj<=r;dj++){
      const a=i+di, b=j+dj; if (a>=0&&b>=0&&a<GW&&b<GD&&!blocked[a+b*GW]) return [a,b]; }
    return null;
  }
  function astar(s, t){
    const key = (i,j) => i + j*GW, open = new Map(), came = new Map(), gS = new Map();
    const h = (i,j) => Math.hypot(i-t[0], j-t[1]);
    open.set(key(...s), h(...s)); gS.set(key(...s), 0);
    while (open.size){
      let cur, best = Infinity; for (const [k,f] of open) if (f < best) { best = f; cur = k; }
      open.delete(cur); const ci = cur % GW, cj = (cur/GW)|0;
      if (ci === t[0] && cj === t[1]) { const path = []; let k = cur; while (k !== undefined){ path.unshift([(k%GW+.5)*CELL, (((k/GW)|0)+.5)*CELL]); k = came.get(k); } return path; }
      for (let di=-1;di<=1;di++) for (let dj=-1;dj<=1;dj++){
        if (!di && !dj) continue; const ni = ci+di, nj = cj+dj;
        if (ni<0||nj<0||ni>=GW||nj>=GD||blocked[key(ni,nj)]) continue;
        if (di && dj && (blocked[key(ci+di,cj)] || blocked[key(ci,cj+dj)])) continue;
        const g = gS.get(cur) + Math.hypot(di,dj), nk = key(ni,nj);
        if (g < (gS.get(nk) ?? Infinity)) { gS.set(nk, g); came.set(nk, cur); open.set(nk, g + h(ni,nj)); }
      }
    }
    return null;
  }
  const free = (x, z) => { if (x < R || z < R || x > W-R || z > D-R || !walkable(x, z)) return false;
    for (const b of blockers) if (x+R > b.x0 && x-R < b.x1 && z+R > b.z0 && z-R < b.z1) return false; return true; };
  // shared by player and client: plan a path for any character
  function planPath(c, x, z){
    const s = nearestFree(...cellOf(c.g.position.x, c.g.position.z)), t = nearestFree(...cellOf(x, z));
    if (!s || !t) return false; const p = astar(s, t); if (!p) return false;
    if (free(x, z)) p[p.length-1] = [x, z];
    c.path = p.slice(1); return true;
  }
  return {buildGrid, free, planPath};
}

/* ---------- Movement for any character built by makeChar ---------- */
export function stepChar(c, dt, speed){ // returns true while walking
  if (!c.path.length) return false;
  const pos = c.g.position, [tx, tz] = c.path[0], dx = tx - pos.x, dz = tz - pos.z, d = Math.hypot(dx, dz), step = speed*dt;
  if (d <= step) { pos.x = tx; pos.z = tz; c.path.shift(); }
  else { pos.x += dx/d*step; pos.z += dz/d*step; c.g.rotation.y = Math.atan2(dx, dz); }
  return true;
}
export function animateWalk(c, moving, dt){
  c.phase = moving ? c.phase + dt*10 : c.phase * .8;
  const sw = reduce ? 0 : Math.sin(c.phase) * (moving ? .6 : 0);
  c.parts.legL.rotation.x = sw; c.parts.legR.rotation.x = -sw; c.parts.armL.rotation.x = -sw*.8; c.parts.armR.rotation.x = sw*.8;
  c.g.position.y = moving && !reduce ? Math.abs(Math.sin(c.phase))*.05 : 0;
}

// shuffle bag: every line comes up once before any repeats, and never the same line twice in a row
/* ---------- Colleagues' looks (keyed by story id): one source for tầng Intern and the rented room (visits) ---------- */
export const NPC_LOOKS = {
  tuan: {shirt:'#d8e4f5', pants:'#2b2f3a', tie:P.red, hair:'#5a5a5a', style:'bald', mustache:true, scale:[1.1,1.02,1.1]},
  mai: {shirt:'#7a5cc2', hair:'#3a2418', pants:'#2b2f3a', style:'bob', clip:'#ff8fb1', blush:true},
  hang: {shirt:'#f6c9d0', hair:'#5a3322', style:'bun', glasses:P.red, blush:true, scale:[.95,.93,.95]},
  linh: {shirt:'#2f7f86', collar:'#ffffff', hair:'#6b3a22', pants:'#2f3542', style:'long', blush:true},   // phong trào: teal blazer, long brown hair (bảng nhân vật 15/12)
  minh: {shirt:'#fbe7b0', hair:'#2b1d16', pants:'#2f4a3a', style:'spiky', headphones:'#e8505b', scale:[1,1.08,1]},
  tung: {shirt:'#e3d3b4', hair:'#3b2a1e', pants:'#55545a', style:'curly', lanyard:true, glasses:'#2a2230'},   // Junior kỳ cựu: beige shirt, grey trousers (bảng nhân vật 15/12)
  // tầng Junior (cards-junior.json): same body, own signature each, none with the player's white shirt and lanyard (Na is the intern: lanyard, pink shirt)
  /* Bảng nhân vật Lily gửi 15/12 ("Danh sách tất cả nhân vật"): each person's clothes, hair and accessories follow the sheet; the body stays the same */
  vy:   {shirt:'#3f6696', collar:'#ffffff', pants:'#2b2f3a', hair:'#1f1a17', style:'long', glasses:'#2a2230'},                         // trưởng nhóm OKR: blue blazer, white shirt, dark glasses
  // Na: beige cardigan, white collar, dark plaid skirt, high ponytail with a pink scrunchie, pink hair clip, intern lanyard
  na:   {sprite:'na', shirt:'#ead7b2', pants:'#3e4656', skirt:'#3e4656', collar:'#ffffff', hair:'#5a3322', style:'ponytail', tieBand:'#ff8fb1', clip:'#ff7aa8', sparkle:true, lanyard:true, blush:true, scale:[.95,.92,.95]},
  khoa: {shirt:'#3f9a52', scarf:'#33803f', pants:'#2f3542', hair:'#1f1a17', style:'spiky', headphones:'#3a3f4a'},                      // đồng nghiệp Excel: green hoodie, black headphones
  thao: {shirt:'#e8b84a', pants:'#2f3542', skirt:'#2f3542', hair:'#6b3a22', style:'bob', lanyard:true},                                 // nhân sự HR: mustard blouse, black skirt, lanyard
  hien: {shirt:'#f2b3a6', pants:'#3a4660', skirt:'#f6dccb', belly:'#f6dccb', hair:'#8a4a2a', style:'long', blush:true},                 // nghỉ thai sản: pink cardigan over a cream dress
  // people who only appear in staged events (engine.js EXTRA_PEOPLE): same body, own colours (Lily 15/11)
  sep_tong: {shirt:'#2a2a30', pants:'#2a2a30', tie:'#4a4f5c', collar:'#ffffff', hair:'#8a8a8a', style:'short', scale:[1.08,1.05,1.08]},   // black suit, white shirt, grey hair (bảng nhân vật 15/12)
  co_ba: {shirt:'#f3e7d3', pants:'#4a3b32', apron:'#8a5a36', hair:'#3a2418', style:'bun', blush:true, scale:[1.08,1,1.08]},   // căng tin: cream top, brown apron, hair in a bun (bảng nhân vật 15/12)
  chu_tro:  {shirt:'#e9a6a6', pants:'#6b4a3a', hair:'#6b6b6b', style:'bun', blush:true, scale:[1.05,.95,1.05]},
  shipper:  {shirt:'#2fb36b', pants:'#2b2f3a', hair:'#2b1d16', style:'short', bag:true},
  hang_xom: {shirt:'#f2c14e', pants:'#3a4660', hair:'#1f1a17', style:'spiky', headphones:'#3c83ec'},
};

/* ---------- Scene change office → room: one quote per day, every trip a different line ---------- */
/* ---------- The player's look (opening "Ảnh thẻ hồ sơ", mo-dau.js): looks only, no stats (Lily 15/11) ----------
   White shirt + intern lanyard stay fixed so you always spot yourself; hair styles and accessories avoid every NPC's signature look. No briefcase: it stuck to you all day, even in bed (Lily 17/11); an old save with extra:'bag' falls back to 'none'. */
export const LOOKS = {
  hair:  [{id:'short', label:'Ngắn'}, {id:'long', label:'Dài'}],
  color: [{id:'den', label:'Đen', hex:'#2b1d16'}, {id:'hatde', label:'Nâu hạt dẻ', hex:'#6b3a22'}, {id:'nausang', label:'Nâu sáng', hex:'#a8703f'}],
  extra: [{id:'none', label:'Không'}, {id:'glasses', label:'Kính gọng vàng', short:'Kính', set:{glasses:'#c9a227'}}, {id:'clip', label:'Kẹp tóc', short:'Kẹp', set:{clip:'#f7d046'}}],
};
const pick = (list, id) => list.find(o => o.id === id) || list[0];
// makeChar options for a look; base = what the page dresses you in (pyjamas at home)
export const PLAYER_SHIRT = '#a9d3a0';   // Nam on the character sheet (15/12): light green shirt; a dark green tie with short hair, only in office clothes (no tie on pajamas or áo bà ba)
export const playerLook = (look = {}, base = {}) => ({lanyard:true, shirt:PLAYER_SHIRT, ...(pick(LOOKS.hair, look.hair).id === 'short' && !base.shirt ? {tie:'#2f6b3a', sprite:'nam'} : {}), ...base, style:pick(LOOKS.hair, look.hair).id, blush:pick(LOOKS.hair, look.hair).id === 'long', hair:pick(LOOKS.color, look.color).hex, ...pick(LOOKS.extra, look.extra).set});

export const HOME_QUOTES = [
  "Xe buýt đông, nhưng ít ra không ai giao việc trên xe.",
  "Hết giờ làm rồi. Điện thoại vẫn rung, nhưng mình quyết định không nghe thấy.",
  "Ra khỏi thang máy là ra khỏi vai intern. Ít nhất là đến 8 giờ sáng mai.",
  "Kẹt xe 40 phút. Bằng đúng thời gian họp mà không ai nhớ đã bàn gì.",
  "Trên đường về, mình nhẩm lại những việc đã làm hôm nay. Nhẩm mãi không ra.",
  "Đèn đỏ 90 giây. Lần đầu tiên trong ngày mình được ngồi yên.",
  "Về đến nhà, con mèo nhìn mình như sếp nhìn intern đi về đúng giờ.",
  "Tiền lương chưa về, nhưng mình thì về rồi.",
  "Hôm nay không ai khen, không ai mắng. Một ngày thành công.",
  "Gói xôi mua lúc sáng vẫn còn trong cặp. Coi như bữa tối có sẵn.",
  "Ngoài kia trời đã tối. Trong nhóm chat công ty vẫn sáng đèn.",
  "Mình tự thưởng một ly trà sữa. Lý do: đã sống sót qua thêm một ngày.",
  "Đi bộ từ trạm xe về phòng, mình nghĩ ra câu trả lời hay cho cuộc họp sáng nay. Muộn rồi.",
  "Shipper gọi đúng lúc mình vừa lên tới tầng năm. Phòng trọ không có thang máy.",
  "Mẹ nhắn hỏi đi làm vui không. Mình gửi lại một cái sticker.",
  "Mưa đúng giờ tan làm. Hình như ông trời cũng có KPI riêng.",
  "Ngày mai là một ngày mới. Deadline thì vẫn là deadline cũ.",
  "Trên xe có người ngủ gật dựa vào vai mình. Ít ra mình cũng có ích cho một ai đó.",
  "Mình về phòng với một tâm hồn mệt mỏi và một túi rau muống giảm giá.",
  "Cả ngày nói 'dạ vâng' 37 lần. Về phòng mới được nói 'thôi' với chính mình.",
  "Bác bảo vệ khu trọ chào mình. Lời chào thật lòng đầu tiên trong ngày.",
  "Gió chiều mát. Không có điều hòa chỉnh theo nhiệt độ của anh Minh.",
  "Lương intern không đủ mua nhà, nhưng đủ thuê một căn phòng có mèo.",
  "Hôm nay mình học được một điều: 'nhanh thôi em' không bao giờ nhanh.",
  "Leo năm tầng cầu thang. Tập thể dục miễn phí, theo lời chị Mai lễ tân.",
  "Bước qua cửa phòng, mình tắt chế độ chuyên nghiệp, bật chế độ nằm.",
  "Ai đó trong xóm trọ đang nấu canh chua. Mùi của sự bình yên.",
  "Mình đếm ngược ngày thử việc. Còn nhiều hơn số tiền trong ví.",
  "Về muộn nửa tiếng vì sếp bảo 'em ở lại chút xíu'. Chút xíu của sếp dài lắm.",
  "Đèn đường vừa bật. Một ngày nữa trôi qua, mình vẫn ổn, theo kiểu của mình.",
  "Ví còn 48 nghìn. Mì gói hôm nay sẽ có thêm trứng.",
  "Hết ngày rồi. Những gì chưa xong, cứ để mai mình tính.",
];
export const homeQuote = day => HOME_QUOTES[(day - 1) % HOME_QUOTES.length];

/* ---------- Scene change room → office: "Sáng hôm sau", one quote per day ---------- */
export const OFFICE_QUOTES = [
  "Báo thức kêu lần thứ hai. Lần thứ ba là sếp gọi.",
  "Thẻ đã quẹt. Tinh thần chưa.",
  "Cà phê sữa đá trên tay, 47 email trong hộp thư. Một ngày cân bằng.",
  "Thang máy đông quá. Mình đứng chờ, coi như đã bắt đầu làm việc.",
  "Đến sớm năm phút. Không ai thấy, trừ chị Mai lễ tân.",
  "Nhóm chat công ty có 12 tin nhắn mới từ lúc 6 giờ sáng.",
  "Hôm nay mình hứa sẽ không nói 'dạ để em làm luôn'. Hứa vậy thôi.",
  "Bánh mì ăn dở trong cặp, laptop sạc dở trên vai.",
  "Bước vào sảnh, mình bật lại chế độ chuyên nghiệp. Đang khởi động.",
  "Trời đẹp quá. Rất hợp để ngồi trong phòng điều hòa làm báo cáo.",
  "Sếp đến sớm hơn mình. Hôm nay sẽ là một ngày dài.",
  "Mình đi làm với một trái tim nhiệt huyết và một cái bụng chưa ăn sáng.",
  "Thứ duy nhất đúng giờ ở công ty là giờ vào làm.",
  "Kẹt xe 30 phút, nhưng vẫn kịp. Hôm nay mình là người may mắn.",
  "Mở laptop lên, máy đòi cập nhật. Máy cũng chưa muốn đi làm.",
  "Mỗi sáng là một cơ hội mới. Cơ hội được giao thêm việc.",
  "Đi qua phòng sếp, mình bước nhẹ như ninja.",
  "Hôm qua để việc lại cho hôm nay. Hôm nay đến rồi.",
  "Cái cây góc phòng vẫn xanh. Ít ra một trong hai đứa mình ổn.",
  "Đồng hồ ở sảnh nhanh năm phút. Mình đi muộn mà nó bảo mình đi sớm.",
  "Chị Linh đứng ở cửa, tay cầm sổ thu quỹ. Mình đổi lối đi.",
  "Ngày thử việc thứ mấy rồi nhỉ? Mình đếm, rồi thôi không đếm nữa.",
  "Mình lại nhớ ra cái file 'làm luôn nhé em' từ chiều qua.",
  "Áo khoác đã mang. Điều hòa của anh Minh đã sẵn sàng.",
  "Người ta bảo đi làm là để trưởng thành. Mình đang trưởng thành từng email một.",
  "Sáng nay không ai nhắn gì. Nghi lắm.",
  "Mình chào cả phòng thật to. Anh Minh tháo một bên tai nghe ra rồi đeo lại.",
  "Tuần này mình sẽ làm tốt hơn. Câu này mình nói từ tuần trước.",
  "Xe buýt đến đúng giờ. Có lẽ hôm nay thật sự là một ngày đặc biệt.",
  "Ly trà đá sáng nay 5 nghìn. Rẻ hơn mọi thứ khác ở tòa nhà này.",
  "Cửa thang máy mở. Một ngày nữa bắt đầu, dù mình đã sẵn sàng hay chưa.",
  "Ngủ được sáu tiếng. Với intern, thế là một giấc ngủ dài.",
];
export const officeQuote = day => OFFICE_QUOTES[(day - 1) % OFFICE_QUOTES.length];
// the two cards of the day: going home after work, waking up for the office
export const homeCard = (dayName, day) => ({eyebrow:`${dayName} · 18:40`, title:'Về phòng trọ', sub:homeQuote(day)});
export const morningCard = (dayName, day) => ({eyebrow:`${dayName} · 07:30`, title:'Sáng hôm sau', sub:officeQuote(day)});
export function paintFade({eyebrow = '', title = '', sub = ''}){
  document.getElementById('fade-eyebrow').textContent = eyebrow; document.getElementById('fade-title').textContent = title; document.getElementById('fade-sub').textContent = sub; }
// hand the card to the next page: its inline script paints it on the first frame, so the cut does not flash
export function carryFade(card){ try { sessionStorage.setItem('ssns-fade', JSON.stringify(card)); } catch {} }

export function makeLineBag(){
  const bags = {}, lastLine = {};
  function nextLine(key, pool){
    let b = bags[key];
    if (!b?.length) {
      b = bags[key] = [...pool];
      for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random()*(i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
      if (b.length > 1 && b[b.length - 1] === lastLine[key]) b.unshift(b.pop());
    }
    return lastLine[key] = b.pop();
  }
  return nextLine;
}
