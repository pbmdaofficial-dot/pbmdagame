/* Keyboard, mouse and gamepad for computers. Every key can be changed; the rest of the game keeps using the
   original key names, and codeOf() turns the pressed key into the one the game knows. */
const KEYS = [
  ['Move', [['KeyW', 'Forward, gas'], ['KeyS', 'Back, brake'], ['KeyA', 'Left'], ['KeyD', 'Right'], ['ShiftLeft', 'Run, fly fast, nitro'], ['Space', 'Jump, fly up, drift'], ['KeyZ', 'Fly down'], ['KeyQ', 'Start or stop flying']]],
  ['Powers and guns', [['KeyX', 'Blast, shoot or punch'], ['KeyJ', 'Grab, then throw'], ['KeyB', 'Ground slam'], ['KeyU', 'Special power'], ['KeyG', 'Next gun'], ['KeyL', 'Usman: jets and cars. Thor: powers'], ['KeyI', 'Fight another character']]],
  ['Cars and people', [['KeyF', 'Get in or out'], ['KeyE', 'Talk, doors, shops'], ['KeyV', 'Car view'], ['KeyH', 'Horn'], ['KeyR', 'Radio'], ['KeyT', 'Take passengers']]],
  ['Screen', [['KeyM', 'City map'], ['KeyP', 'Pause'], ['KeyC', 'Next character'], ['KeyO', 'Pick a character'], ['KeyN', 'Day or night'], ['KeyK', 'Show or hide key hints'], ['KeyY', 'Full screen']]]];
const KEY_ALL = KEYS.flatMap(g => g[1].map(k => k[0])), NAMES = { ShiftLeft: 'Shift', ShiftRight: 'Right Shift', Space: 'Space', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/', Backslash: '\\', CapsLock: 'Caps', Enter: 'Enter', Tab: 'Tab' };
const bound = d => OPT.keys?.[d] || d, keyName = c => NAMES[c] || c.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num '), keyLabel = d => keyName(bound(d));
/* pressed key -> original key; null when that key was moved to something else */
function codeOf(c) { if (!OPT.keys) return c; for (const d in OPT.keys) if (OPT.keys[d] === c) return d; return OPT.keys[c] ? null : c; }
/* shows the player's own keys wherever a message mentions one */
function keyText(s) { return TOUCH || !OPT.keys ? s : s.replace(/<kbd>([^<]+)<\/kbd>/g, (m, t) => '<kbd>' + t.split(' ').map(k => { const d = k === 'Shift' ? 'ShiftLeft' : k === 'Space' ? 'Space' : 'Key' + k; return KEY_ALL.includes(d) ? keyLabel(d) : k; }).join(' ') + '</kbd>'); }
/* ---------- choosing keys, in Settings ---------- */
let asking = null, keyNote = '';
function keyList() { if (TOUCH || !$('keys')) return; $('keys').innerHTML = KEYS.map(([t, l]) => `<h3>${t}</h3>` + l.map(([d, n]) => `<div class="kr"><span>${n}</span><button data-k="${d}" class="${asking === d ? 'ask' : ''}" aria-label="${n}: ${keyLabel(d)}. Click to change">${asking === d ? 'Press a key' : keyLabel(d)}</button></div>`).join('')).join('') + `<p id="keyN" role="status">${keyNote || 'Click a key to change it. A game controller works too.'}</p><button id="keyR" class="ghost">Reset keys</button>`; }
function setKey(d, c) { const o = { ...(OPT.keys || {}) }, was = bound(d), other = KEY_ALL.find(k => k !== d && (o[k] || k) === c); o[d] = c; if (other) o[other] = was; for (const k in o) if (o[k] === k) delete o[k]; OPT.keys = Object.keys(o).length ? o : null; const nm = k => KEYS.flatMap(g => g[1]).find(q => q[0] === k)[1]; keyNote = other ? `Swapped: ${nm(other)} is now ${keyLabel(other)}.` : `${nm(d)} is now ${keyLabel(d)}.`; barK = ''; save(); }
function askKey(e) { if (!asking) return false; e.preventDefault(); if (e.repeat) return true; if (e.code !== 'Escape') { if (/^(F\d+|Meta|Control|Alt|Arrow|Digit|Context|PrintScreen)/.test(e.code) || !e.code) { keyNote = 'That key cannot be used. Try a letter.'; keyList(); return true; } setKey(asking, e.code); } asking = null; keyList(); return true; }
/* ---------- mouse ---------- */
const MOUSE = { free: 0, moved: 0, want: 0 }; let camZoom = 1;
const locked = () => document.pointerLockElement === $('view');
function grabMouse() { if (TOUCH || MOUSE.free || locked()) return; const c = $('view'); try { const p = c.requestPointerLock(); MOUSE.want = 1; if (p?.catch) p.catch(e => { if (e?.name === 'NotSupportedError' || e?.name === 'SecurityError' && !/exit|recent/i.test(e.message)) freeMouse(); }); } catch { freeMouse(); } }
/* some pages do not allow holding the mouse: then drag to look and click to fire */
function freeMouse() { if (MOUSE.free) return; MOUSE.free = 1; if (started && !paused) { hint('Hold the mouse button and drag to look. Click to fire.'); hintT = clock + 6; } }
function bindMouse(c, look) {
  let drag = null; const fire = () => { key.fire = true; attack(); };
  document.addEventListener('pointerlockchange', () => { if (!locked() && MOUSE.want) { MOUSE.want = 0; key.fire = key.aim = false; if (started && !paused && !talk && !dead) openMenu(); } else if (locked()) drag = null; });
  c.addEventListener('mousedown', e => { if (paused) return; c.focus(); if (e.button === 1) { e.preventDefault(); if (!P.car) grab(); return; } if (e.button === 2) { key.aim = true; if (!locked()) drag = [e.clientX, e.clientY]; return; } if (e.button) return; if (talk) return nextLine(); if (locked()) { if (!P.car) fire(); return; } drag = [e.clientX, e.clientY]; MOUSE.moved = 0; grabMouse(); });
  addEventListener('mouseup', e => { if (MOUSE.free && drag && !e.button && MOUSE.moved < 6 && !paused && !P.car) attack(); drag = null; key.fire = false; if (e.button === 2) key.aim = false; });
  addEventListener('mousemove', e => { if (paused) return; const z = key.aim && !P.car ? OPT.aim : 1; if (locked()) { if (Math.abs(e.movementX) + Math.abs(e.movementY) < 700) look(e.movementX, e.movementY, .0024 * z); } else if (drag) { const x = e.clientX - drag[0], y = e.clientY - drag[1]; MOUSE.moved += Math.abs(x) + Math.abs(y); look(x, y, .005 * z); drag = [e.clientX, e.clientY]; } });
  c.addEventListener('wheel', e => { if (paused) return; if (P.car) camZoom = clamp(camZoom * (e.deltaY > 0 ? 1.12 : 1 / 1.12), .75, 1.9); else { if (clock < (MOUSE.wh || 0)) return; MOUSE.wh = clock + .12; nextGun(e.deltaY > 0 ? 1 : -1); } }, { passive: true }); c.addEventListener('contextmenu', e => e.preventDefault()); c.addEventListener('auxclick', e => e.preventDefault());
}
function fullScreen() { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.()?.catch?.(() => toast('Full screen is not allowed here. Try F11.')); } catch { toast('Full screen is not allowed here. Try F11.'); } }
/* ---------- game controller (standard layout) ---------- */
const GP = { on: 0, b: [], st: 0, th: 0, held: {} };
function tickPad(dt) {
  const L_ = navigator.getGamepads ? [...navigator.getGamepads()].filter(q => q && q.connected && q.mapping === 'standard') : [], g = L_[0]; if (!g) { if (GP.on) { GP.on = GP.st = GP.th = 0; for (const k in GP.held) key[k] = false; GP.held = {}; stick.x = stick.y = 0; } return; }
  if (!started) return; const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84, [lx, ly, rx, ry] = [0, 1, 2, 3].map(i => dz(g.axes[i] || 0)), was = GP.b, now = g.buttons.map(b => b.value > .35), hit = i => now[i] && !was[i]; GP.b = now;
  if (!GP.on && (now.some(Boolean) || lx || ly || rx || ry)) { GP.on = 1; toast('Controller connected'); } if (!GP.on) return;
  if (hit(9)) return open ? hide() : openMenu(); if (hit(8)) return open === 'mapS' ? hide() : openMap(); if (open) { if (hit(1)) hide(); return; } if (paused) return;
  const hold = (k, v) => { if (v) { key[k] = true; GP.held[k] = 1; } else if (GP.held[k]) { key[k] = false; delete GP.held[k]; } }, car = !!P.car; if (talk) { if (hit(0) || hit(2)) nextLine(); return; }
  cam.yaw -= rx * Math.abs(rx) * 3.1 * OPT.sens * dt; cam.pitch += ry * Math.abs(ry) * 2.2 * OPT.sens * dt * (OPT.inv ? -1 : 1); if (rx || ry) cam.idle = 0;
  stick.x = car ? 0 : lx; stick.y = car ? 0 : ly; GP.st = car ? -lx * Math.abs(lx) : 0; GP.th = car ? (g.buttons[7]?.value || 0) - (g.buttons[6]?.value || 0) : 0; if (Math.abs(GP.th) < .06) GP.th = 0;
  hold('Space', now[0]); hold('fire', !car && now[7]); hold('aim', !car && now[6]); hold('ShiftLeft', !car && (now[10] || (P.fly || P.jet) && Math.hypot(lx, ly) > .95)); hold('KeyZ', !car && now[1] && P.fly); hold('KeyH', car && now[11]); if (hit(7) && !car) attack(); if (hit(3)) use(); if (hit(2)) $('prompt').className ? act() : car ? tapNos() : grab(); if (hit(1) && car) tapNos();
  if (car) { if (hit(5)) nextCam(); if (hit(14) || hit(15)) radio(); } else { if (hit(4)) slam(); if (hit(5)) special(); if (hit(12)) toggleFly(); if (hit(13)) openCall(); if (hit(14)) nextGun(-1); if (hit(15)) nextGun(1); }
}
/* ---------- aiming mark and key hints ---------- */
let barK = ''; const doKey = d => { if (paused) return; ({ KeyQ: toggleFly, KeyJ: grab, KeyB: slam, KeyU: special, KeyF: use, KeyG: () => nextGun(), KeyL: openCall, KeyI: openFight, KeyV: nextCam, KeyR: radio, KeyM: openMap, KeyP: openMenu, KeyT: fares })[d]?.(); };
function deskHud() {
  if (TOUCH) return; const w = GUNS[G.w], on = !P.car && !G.inside && !talk && !dead && !paused, lk = on && DRN.length && !P.jet ? lockOn(camera.position, camera.getWorldDirection(deskHud.v || (deskHud.v = new V3())), 170) : null; $('aim').className = on ? (lk ? 'on lock' : 'on') + (key.aim ? ' in' : '') : '';
  const fire = P.jet && !P.jet.A.mis ? ['jet', P.jet.A.s] : P.jet ? ['rocket', 'Missile'] : w.gun ? ['gun', 'Fire'] : w.k === 'pow' ? ['blast', isWeb() ? 'Web' : 'Blast'] : ['fists', 'Hit'], F = ['mouse', ...fire], pw = powered(), L_ = OPT.nobar || talk || dead ? [] : G.inside ? [['KeyE', 'hand', 'Use'], ['KeyM', 'map', 'Map']] : P.car ? [['ShiftLeft', 'fly', 'Nitro', NOS.on || NOS.v > .3], ['Space', 'drift', 'Drift', P.car.drift], ['KeyV', 'view', 'View'], ['KeyH', 'horn', 'Horn'], ['KeyF', 'exit', 'Exit']] : P.jet ? [F, ['ShiftLeft', 'jet', 'Boost', key.ShiftLeft], ...(P.jet.A.hover ? [['Space', 'up', 'Up', key.Space], ['KeyZ', 'down', 'Down', key.KeyZ]] : []), ['KeyF', 'exit', 'Exit']] : [F, ...(pw ? [['KeyQ', 'fly', isWeb() ? 'Swing' : 'Fly', P.fly], ...(P.fly ? [['Space', 'up', 'Up', key.Space], ['KeyZ', 'down', 'Down', key.KeyZ], ['ShiftLeft', 'jet', 'Fast', key.ShiftLeft]] : []), ['KeyJ', POW.held ? 'throw' : 'grab', POW.held ? 'Throw' : 'Grab', POW.held], ['KeyB', 'slam', 'Slam'], ['KeyU', G.who === 'usman' ? 'destroy' : 'storm' in ICON && G.who === 'thor' ? 'storm' : 'power', me().sp || 'Power', 0, clock < POW.sp]] : [['Space', 'up', 'Jump']]), ['KeyG', w.gun ? 'gun' : w.k === 'pow' ? 'power' : 'fists', 'Guns'], ['KeyF', jetNear() ? 'jet' : 'car', jetNear() ? JET.A.s : 'Car', jetNear()], ...(G.who === 'thor' ? [['KeyL', 'power', 'Powers']] : !P.fly ? [['KeyL', 'call', 'Order']] : []), ...(P.fly ? [] : [['KeyI', 'fists', ACT?.k === 'duel' ? 'Stop' : 'Fight']])];
  const s = L_.map(q => q[0] + q[1] + q[2]).join() + OPT.steer; if (s !== barK) { barK = s; $('bar2').innerHTML = L_.map(([d, i, t]) => `<button tabindex="-1" data-d="${d}" class="${i}">${icon(i)}<b>${t}</b><kbd>${d === 'mouse' ? 'Click' : keyLabel(d)}</kbd></button>`).join(''); } [...$('bar2').children].forEach((b, i) => { b.classList.toggle('lit', !!L_[i][3]); b.classList.toggle('wait', !!L_[i][4]); });
}
function keyClick(b) { if (b.id === 'keyR') { OPT.keys = null; asking = null; barK = ''; keyNote = 'Keys are back to normal.'; save(); } else if (b.dataset.k) asking = asking === b.dataset.k ? null : b.dataset.k; else return; keyList(); if (asking) $('keys').querySelector('.ask').focus(); }
function bindDesk() {
  if (TOUCH) return; document.documentElement.classList.add('desk');
  $('bar2').onpointerdown = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); doKey(b.dataset.d); } }; addEventListener('gamepaddisconnected', () => { if (started && !paused && GP.on) openMenu(); });
}
