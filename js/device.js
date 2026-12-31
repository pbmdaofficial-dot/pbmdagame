/* What this phone or computer can manage. The picture level is chosen before anything is built, so a weak device never
   has to start heavy and then slow down. Levels: 0 lightest, 1 light, 2 full on phones and basic on computers, 3 full on computers.
   The level that worked is remembered; if the game was closed by the system in the middle of play, the next start is lighter. */
const DEV = { lv: 2, gpu: '', key: 'khi-dev', crashed: 0, busy: 0 };
{
  let s = {}; try { s = JSON.parse(localStorage.getItem(DEV.key)) || {}; } catch { }
  try { const g = document.createElement('canvas').getContext('webgl2', { powerPreference: 'high-performance' }), e = g?.getExtension('WEBGL_debug_renderer_info'); DEV.gpu = g ? String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { }
  const g = DEV.gpu, mem = navigator.deviceMemory || 0, cpu = navigator.hardwareConcurrency || 4, soft = /swiftshader|llvmpipe|softpipe|basic render/i.test(g); let lv;
  if (TOUCH) { const old = /Mali-(4|T|G31|G5[127]\b)|Adreno \(TM\) ([345]\d\d|61[0-3])|PowerVR|Vivante|VideoCore/i.test(g); lv = soft || mem && mem <= 2 ? 0 : old || mem && mem <= 3 || cpu <= 4 && mem && mem <= 4 ? 1 : 2; }
  else { const strong = /NVIDIA|GeForce|RTX|GTX|Quadro|Radeon (RX|Pro)|\bArc\b|Apple M\d|Apple GPU/i.test(g) && !/GeForce (GT |[2-9]\d0M?\b|MX)/i.test(g); lv = soft ? 0 : strong && !(mem && mem <= 4) ? 3 : mem && mem <= 2 || cpu <= 2 ? 0 : mem && mem <= 4 ? 1 : 2; }
  DEV.first = lv; if (s.v === 1 && s.gpu === g) { lv = s.lv; if (s.good && lv < (TOUCH ? 2 : 3) && !(s.bad && s.bad.lv <= lv + 1 && Date.now() - s.bad.at < 288e5)) lv++; } // it ran well last time: try one level higher, unless that was too much in the last eight hours
  if (s.run && Date.now() - s.run < 2 * 864e5) { lv = Math.max(0, s.lv - 1); s.bad = { lv: s.lv, at: Date.now() }; DEV.crashed = 1; }
  if (window.__lv != null) lv = window.__lv; DEV.lv = lv; DEV.s = { v: 1, gpu: g, lv, run: 0, bad: s.bad || null, good: 0, lost: s.lost || [] };
}
/* game files carry the build number in their address, so a saved offline copy never mixes two versions */
const VQ = document.documentElement.dataset.build ? '?v=' + document.documentElement.dataset.build : '';
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.__inst = e; }); addEventListener('appinstalled', () => { window.__inst = null; });
const saveDev = () => { try { localStorage.setItem(DEV.key, JSON.stringify(DEV.s)); } catch { } }; saveDev();
const setLevel = lv => { DEV.lv = lv; if (DEV.s.lv !== lv) { DEV.s.lv = lv; saveDev(); } };
/* a mark that stands only while someone is playing: if it is still there at the next start, the game was killed */
const markRun = on => { if (!!DEV.s.run === !!on) return; DEV.s.run = on ? Date.now() : 0; saveDev(); };
addEventListener('pagehide', () => markRun(0)); document.addEventListener('visibilitychange', () => markRun(!document.hidden && typeof started !== 'undefined' && started));
const PBR = !TOUCH && DEV.lv > 1, LITE = DEV.lv < 1; // the richest wall shader only on computers that can take it
/* once a mesh or picture is on the graphics card the copy in memory is dead weight, and phones close pages that use too much */
const gone = new Float32Array(0); function dropCopy() { this.array = gone; }
function gpuOnly(g) { if (!g || g.userData.kept) return g; if (!g.boundingSphere) g.computeBoundingSphere(); for (const k in g.attributes) g.attributes[k].onUpload(dropCopy); g.index?.onUpload(dropCopy); return g; }
/* the graphics card gave up: save, go one level lighter and start again */
function watchContext(c) {
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); window.__hold = true; const now = Date.now(); DEV.s.lost = DEV.s.lost.filter(t => now - t < 6e5).concat(now); DEV.s.run = 0; if (DEV.lv > 0) { DEV.s.bad = { lv: DEV.lv, at: now }; setLevel(DEV.lv - 1); } saveDev(); try { if (started) save(); OPT.gfx = 'auto'; } catch { }
    const d = document.createElement('div'); d.id = 'gpu'; d.setAttribute('role', 'alert'); const many = DEV.s.lost.length > 3; d.innerHTML = `<b>${many ? 'The graphics stopped again' : 'The graphics stopped'}</b><span>${many ? 'Close other apps and tabs, then start the game again. Your progress is saved.' : 'Starting again with a lighter picture. Your progress is saved.'}</span><button>Start again</button>`; d.querySelector('button').onclick = () => location.reload(); document.body.append(d); if (!many) setTimeout(() => location.reload(), 2500); });
}
