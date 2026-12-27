/* Driving feel and controls: steering choices, nitro, drifting, near misses, camera views, day and night. */
const OPT = { steer: TOUCH ? 'buttons' : 'keys', auto: 0, sens: 1, cam: 0, hold: 0, view: 'auto' }; // view: auto, tall or wide // hold: 1 keeps the time of day still
const tilt = { v: 0, seen: 0, on: false };
function startTilt() {
  const go = () => { if (tilt.on) return; tilt.on = true; addEventListener('deviceorientation', e => { if (e.gamma == null) return; tilt.seen = 1; const a = FRAME.rot ? mod(FRAME.rot, 360) : (screen.orientation?.angle ?? window.orientation ?? 0) % 360, g = a === 90 ? e.beta : a === 270 || a === -90 ? -e.beta : e.gamma; tilt.v = clamp((Math.abs(g) < 2.5 ? 0 : g - Math.sign(g) * 2.5) / 24, -1, 1); }); };
  try { const D = window.DeviceOrientationEvent; if (D?.requestPermission) D.requestPermission().then(r => r === 'granted' && go()).catch(() => { }); else go(); } catch { } setTimeout(() => { if (OPT.steer === 'tilt' && !tilt.seen) { OPT.steer = 'buttons'; layoutTouch(); toast('This device does not share its tilt here. Using buttons.'); } }, 1500);
}
function layoutTouch() { const t = $('touch'); t.dataset.steer = OPT.steer; t.classList.toggle('auto', !!OPT.auto); }
/* what the player is asking the car to do: [steer, throttle] */
function carInput() {
  let st = (key.KeyA || key.ArrowLeft || key.tL ? 1 : 0) - (key.KeyD || key.ArrowRight || key.tR ? 1 : 0), th = (key.KeyW || key.ArrowUp ? 1 : 0) - (key.KeyS || key.ArrowDown ? 1 : 0); if (OPT.steer === 'stick') st -= Math.sign(stick.x) * stick.x * stick.x; if (OPT.steer === 'tilt') st -= tilt.v; st += GP.st; if (!th) th = GP.th; if (OPT.auto && TOUCH && th === 0) th = 1; return [clamp(st, -1, 1), th];
}
/* nitro: fills by drifting, near misses, air time and speed. Tap again in the red zone for a perfect boost. */
const NOS = { v: .5, on: 0, perfect: 0, miss: 0 };
function tapNos() { if (!P.car || P.car.dead) return; if (NOS.on) { if (NOS.v > .14 && NOS.v < .34 && !NOS.perfect) { NOS.perfect = 1; toast('Perfect nitro!'); AU.sfx('win'); cam.shake = .25; } else NOS.on = 0; return; } if (NOS.v > .12) { NOS.on = 1; NOS.perfect = 0; cam.shake = .2; AU.sfx('ui'); } }
function tickNos(v, dt) {
  const f = Math.abs(v.f || 0); if (NOS.on) { NOS.v -= dt * (NOS.perfect ? .2 : .27); if (NOS.v <= 0 || (key.KeyS || key.ArrowDown) || v.hp <= 0) { NOS.v = Math.max(0, NOS.v); NOS.on = 0; NOS.perfect = 0; } else { const s = Math.sin(v.h), c = Math.cos(v.h); for (const k of [-.45, .45]) if (Math.random() < dt * 45) parts.add(v.x - s * v.hl + c * k, v.y + .32, v.z - c * v.hl - s * k, v.vx * .75 - s * 3 + RN(.3), RN(.3), v.vz * .75 - c * 3 + RN(.3), .22, .4, NOS.perfect ? [.75, .45, 1] : [.35, .65, 1], -1); } }
  else NOS.v = Math.min(1, NOS.v + dt * (v.drift ? .2 : 0) + dt * (f > 18 ? .018 : .006) + (v.y > groundAt(v.x, v.z, v.y) + .4 ? dt * .3 : 0));
  // skimming past traffic at speed
  if (f > 13) for (const o of cars) { if (o === v || o.mode === 'parked' || o.nm > clock || Math.abs(o.y - v.y) > 2) continue; const dx = o.x - v.x, dz = o.z - v.z, a = dx * Math.sin(v.h) + dz * Math.cos(v.h), b = Math.abs(dx * Math.cos(v.h) - dz * Math.sin(v.h)); if (Math.abs(a) < v.hl + o.hl * .6 && b < v.hw + o.hw + 1.1 && b > v.hw + o.hw + .12 && Math.hypot(o.vx - v.vx, o.vz - v.vz) > 9) { o.nm = clock + 5; NOS.v = Math.min(1, NOS.v + .14); G.cash += 50; NOS.miss++; toast('Near miss, Rs 50'); } }
}
const boost = v => v === P.car && NOS.on ? (NOS.perfect ? 1.6 : 1.38) : 1;
function drive(v, th, st, hand, dt) {
  const T = v.T, me = v === P.car, sn = Math.sin(v.h), cs = Math.cos(v.h), B = boost(v); let f = v.vx * sn + v.vz * cs, l = v.vx * cs - v.vz * sn; const af = Math.abs(f), air = v.y > groundAt(v.x, v.z, v.y) + .25, dmg = v.hp < 30 ? .6 : 1;
  // the wheel turns in gently and comes back to centre faster, and turns less at speed
  v.st += clamp(st - v.st, -dt * (Math.abs(st) < Math.abs(v.st) || st * v.st < 0 ? 9 : 4.6), dt * (Math.abs(st) < Math.abs(v.st) || st * v.st < 0 ? 9 : 4.6));
  if (!air) {
    const big = T.mass > 3, can = me && !T.bike && !big && af > 9; if (can && (hand || th < 0 && Math.abs(st) > .5 && f > 14)) v.drift = Math.max(v.drift || 0, .55); else if (v.drift) { v.drift -= dt * (Math.abs(st) > .3 && Math.abs(l) > 1.5 && af > 8 ? .12 : 2.2); if (v.drift <= 0 || af < 6) v.drift = 0; } const dr = v.drift > 0;
    if (B > 1) f += T.acc * 1.5 * B * dt * (1 - clamp(f / (T.top * B * dmg), 0, 1)); else if (th > 0) f += T.acc * th * dt * (1 - clamp(f / (T.top * dmg), 0, 1)) * (f < 0 ? 3 : f < 9 ? 1.3 : 1); else if (th < 0) f += (f > .5 ? (dr ? 7 : 24) : T.acc * .7) * th * dt * (f > .5 ? 1 : clamp(1 + f / 11, 0, 1));
    if (B === 1 && f > T.top) f -= (f - T.top) * dt * 1.2; f -= f * dt * (th === 0 ? .5 : .1); if (hand) f -= f * dt * (dr ? .28 : 1.1); if (th === 0 && Math.abs(f) < .3) f = 0;
    const grip = dr ? 1.7 : hand ? 1.6 : T.bike ? 9 : 7.5 - clamp(af / 16, 0, 2.6), l0 = l; l *= Math.exp(-grip * dt); if (dr) f += (Math.abs(l0) - Math.abs(l)) * .55 * Math.sign(f);
    const tr = v.st * clamp(af / 5, 0, 1) * Math.sign(f) * (2.45 - clamp(af / 26, 0, 1.5)) * (dr ? 1.5 : 1) * (big ? .55 : 1); v.yr = (v.yr || 0) + (tr - (v.yr || 0)) * Math.min(1, dt * (dr ? 6 : 13)); v.h += v.yr * dt;
  }
  const s2 = Math.sin(v.h), c2 = Math.cos(v.h); v.vx = s2 * f + c2 * l; v.vz = c2 * f - s2 * l; v.f = f; v.lat = l; moveCar(v, dt); const sl = Math.abs(l); if (!air && (sl > 4 || hand && af > 6)) { for (const k of [-1, 1]) if (Math.random() < dt * 22) parts.add(v.x - s2 * v.hl * .62 + c2 * k * v.hw * .8, v.y + .15, v.z - c2 * v.hl * .62 - s2 * k * v.hw * .8, RN(.6), .5 + Math.random() * .5, RN(.6), .9 + Math.random() * .5, .5, [.86, .85, .83], 1.7, 0, .3); v.skid = Math.min(1, sl / 8 + .2); if (me) skidMark(v, s2, c2); } else { v.skid = 0; v.sk = null; }
}
/* tyre marks left on the road */
let skM; function skidMark(v, s, c) {
  const N = 260; if (!skM) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 12), 3)); const ix = []; for (let i = 0; i < N; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(ix); skM = flatten(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x0c0c0d, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide }))); skM.renderOrder = -11; skM.frustumCulled = false; skM.n = 0; scene.add(skM); }
  const p = [-1, 1].map(k => [v.x - s * v.hl * .6 + c * k * v.hw * .78, v.y + .025, v.z - c * v.hl * .6 - s * k * v.hw * .78]); if (v.sk && Math.hypot(p[0][0] - v.sk[0][0], p[0][2] - v.sk[0][2]) < .5) return; if (v.sk) { const a = skM.geometry.attributes.position; for (const k of [0, 1]) { const A = v.sk[k], B = p[k], dx = B[0] - A[0], dz = B[2] - A[2], d = Math.hypot(dx, dz) || 1, nx = -dz / d * .1, nz = dx / d * .1, q = skM.n++ % N * 4; a.setXYZ(q, A[0] - nx, A[1], A[2] - nz); a.setXYZ(q + 1, A[0] + nx, A[1], A[2] + nz); a.setXYZ(q + 2, B[0] - nx, B[1], B[2] - nz); a.setXYZ(q + 3, B[0] + nx, B[1], B[2] + nz); } a.needsUpdate = true; } v.sk = p;
}
/* day and night */
let sunrise = null; const isDay = () => tod > 6.2 && tod < 18.6;
function dayNight() { const to = isDay() ? 21 : 11; sunrise = { from: tod, to: to < tod ? to + 24 : to, t: 0 }; OPT.hold = 1; toast(to === 21 ? 'Night. It stays night until you change it.' : 'Day. It stays day until you change it.'); }
function tickSun(dt) { if (!sunrise) return; const s = sunrise; s.t += dt / (CALM ? .2 : 2.4); const e = Math.min(1, s.t), k = e * e * (3 - 2 * e); tod = (s.from + (s.to - s.from) * k) % 24; if (!G.inside) setTime(); if (s.t >= 1) { sunrise = null; if (!G.inside) bakeEnv(); } }
const CAMS = ['Close camera', 'Far camera', 'Bonnet camera']; function nextCam() { OPT.cam = (OPT.cam + 1) % 3; toast(CAMS[OPT.cam]); }
/* screen shape: follow the device, or force tall (portrait) or wide (landscape). Where the browser will not
   turn the screen, the whole page is turned instead and touches are turned back. */
const FRAME = { w: innerWidth, h: innerHeight, rot: 0 }, turned = (x, y) => FRAME.rot === 90 ? [y, -x] : FRAME.rot === -90 ? [-y, x] : [x, y];
function layoutFrame() {
  const W = innerWidth, H = innerHeight, b = document.body.style, tall = H > W, v = OPT.view, turn = TOUCH && (v === 'wide' && tall || v === 'tall' && !tall); let w = W, h = H, t = ''; FRAME.rot = 0;
  if (turn) { w = H; h = W; FRAME.rot = v === 'wide' ? 90 : -90; t = v === 'wide' ? `translate(${W}px,0) rotate(90deg)` : `translate(0,${H}px) rotate(-90deg)`; } else if (!TOUCH && v === 'tall' && !tall) { w = Math.round(H * .56); t = `translate(${(W - w) / 2 | 0}px,0)`; } else if (!TOUCH && v === 'wide' && tall) { h = Math.round(W * .56); t = `translate(0,${(H - h) / 2 | 0}px)`; }
  b.width = w + 'px'; b.height = h + 'px'; b.transform = t; FRAME.w = w; FRAME.h = h; const c = document.documentElement; c.style.setProperty('--vw', w / 100 + 'px'); c.style.setProperty('--vh', h / 100 + 'px'); c.classList.toggle('n440', w <= 440); c.classList.toggle('n720', w <= 720); c.classList.toggle('h480', h <= 480); { const m = Math.min(w, h); c.classList.toggle('r38', m < 384 && m >= 350); c.classList.toggle('r34', m < 350); c.classList.toggle('big', m > 700 && TOUCH); } c.classList.toggle('tall', h > w);
}
function goWide() { if (!TOUCH && OPT.view === 'auto') return; try { const lock = () => OPT.view === 'auto' ? 0 : screen.orientation?.lock?.(OPT.view === 'wide' ? 'landscape' : 'portrait').then(() => setTimeout(resize, 200)).catch(() => { }); if (document.fullscreenElement) lock(); else document.documentElement.requestFullscreen?.()?.then?.(lock).catch(() => { }); } catch { } }
function nextView(v) { OPT.view = v || { auto: 'tall', tall: 'wide', wide: 'auto' }[OPT.view]; try { if (OPT.view === 'auto') screen.orientation?.unlock?.(); } catch { } resize(); goWide(); viewLabel(); }
function viewLabel() { for (const b of document.querySelectorAll('[data-view]')) b.classList.toggle('on', b.dataset.view === OPT.view); }
function touchState() { const c = $('touch').classList; c.toggle('jet', !!P.jet); c.toggle('fly', !!P.fly); c.toggle('nopow', !powered()); c.toggle('boss', G.who === 'usman'); $('bFly').classList.toggle('lit', !!P.fly); setFace('bGrab', POW.held ? 'throw' : 'grab', POW.held ? 'Throw' : 'Grab'); setFace('bDown', 'down', 'Down'); $('touch').style.setProperty('--hero', G.who === 'usman' ? '#2fd27a' : me().hex); $('bGrab').classList.toggle('lit', !!POW.held); { const g = GUNS[G.w]; setFace('bGun', g.gun ? 'gun' : g.k === 'pow' ? 'power' : 'fists', g.n.split(' ')[0]); setFace('bHit', P.jet?.plane ? 'jet' : P.jet ? 'rocket' : g.gun ? 'gun' : g.k === 'pow' ? 'blast' : 'fists', P.jet?.plane ? 'Plane' : P.jet ? 'Missile' : g.gun ? 'Fire' : g.k === 'pow' ? 'Blast' : 'Hit'); } setFace('bSp', G.who === 'usman' ? 'destroy' : 'power', me().sp || 'Power'); $('bSp').classList.toggle('wait', clock < POW.sp); setFace('bNos', P.jet ? 'jet' : 'fly', P.jet ? 'Boost' : 'Nitro'); }
function faces() { for (const [id, ic, tx] of [['bL', 'left', ''], ['bR', 'right', ''], ['bGas', 'gas', 'Gas'], ['bBrk', 'brake', 'Brake'], ['bNos', 'fly', 'Nitro'], ['bHand', 'drift', 'Drift'], ['bHorn', 'horn', 'Horn'], ['bCam', 'view', 'View'], ['bFly', 'fly', 'Fly'], ['bSlam', 'slam', 'Slam'], ['bCall', 'call', 'Call'], ['bJump', 'up', 'Jump'], ['bDown', 'down', 'Down'], ['bF', 'car', 'Car'], ['bE', 'hand', 'Do'], ['bMenu', 'pause', ''], ['bMap', 'map', 'Map']]) setFace(id, ic, tx); $('who').insertAdjacentHTML('afterbegin', icon('hero')); $('info').insertAdjacentHTML('afterbegin', icon('pin')); $('pad').insertAdjacentHTML('beforeend', '<svg viewBox="0 0 100 100" aria-hidden="true"><path stroke-width="3" d="m44 14 6-6 6 6M44 86l6 6 6-6M14 44l-6 6 6 6M86 44l6 6-6 6"/></svg>'); }
function bindControls() {
  faces(); { const t = $('touch'), off = e => { for (const b of t.querySelectorAll('.dn')) if (b._p === e.pointerId) b.classList.remove('dn'); }; t.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { b._p = e.pointerId; b.classList.add('dn'); } }); for (const n of ['pointerup', 'pointercancel']) t.addEventListener(n, off); }
  const hold = (id, k, f) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { } b.classList.add('dn'); if (k) key[k] = true; if (f) f(); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('dn'); if (k) key[k] = false; }); };
  hold('bL', 'tL'); hold('bR', 'tR'); hold('bNos', 'jB', () => P.car && tapNos()); document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => nextView(b.dataset.view)); viewLabel(); hold('bCam', null, nextCam); $('bSun').onclick = dayNight;
  $('holdT').onclick = () => { OPT.hold = OPT.hold ? 0 : 1; openMenu(); }; layoutTouch();
}
function menuControls() { viewLabel(); $('holdT').textContent = 'Clock: ' + (OPT.hold ? 'stopped' : 'moving'); }
