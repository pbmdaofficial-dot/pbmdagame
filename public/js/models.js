/* Real 3D car models. Each js/cars/*.js file calls CARM(name, header, data): packed positions, normals and colours for
   three levels of detail. They load while the title screen is up; until one arrives its hand-built version is used. */
const MODELS = {}, MODEL_FILES = ['corolla', 'alto', 'civic', 'hilux', 'sportage', 'prado', 'rav4', 'odyssey', 'expedition', 'q8', 'j7', 'c3', 'gwagon', 'porsche', 'bumblebee', 'gtr'];
let modelsLeft = MODEL_FILES.length, modelsDone; const modelsReady = new Promise(r => modelsDone = r);
async function CARM(name, head, b64) {
  try {
    const bin = atob(b64), z = new Uint8Array(bin.length); for (let i = 0; i < z.length; i++) z[i] = bin.charCodeAt(i);
    const D = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); let o = 0;
    const lods = head.lod.map(h => { const out = {}; for (const k in h) {
      const [nv, ni] = h[k], p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), g = new THREE.BufferGeometry();
      for (let a = 0; a < 3; a++) { let v = 0; for (let i = 0; i < nv; i++) { v = (v + (D[o + a * nv + i] | D[o + nv * 3 + a * nv + i] << 8)) << 16 >> 16; p[i * 3 + a] = v * head.sc; } } o += nv * 6;
      for (let a = 0; a < 3; a++) for (let i = 0; i < nv; i++) n[i * 4 + a] = D[o + a * nv + i]; o += nv * 3 + (nv & 1);
      g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true));
      if (k === 'de' || k === 'w') { const c = new Uint16Array(nv * 4), q = new Uint8Array(nv * 4); for (let i = 0; i < nv; i++) { for (let a = 0; a < 3; a++) { const v = D[o + a * nv + i]; c[i * 4 + a] = v * v / 65025 * 65535; } c[i * 4 + 3] = 65535; q[i * 4] = D[o + 3 * nv + i]; q[i * 4 + 1] = D[o + 4 * nv + i]; } o += nv * 5 + (nv & 1); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); g.setAttribute('mr', new THREE.BufferAttribute(q, 4, true)); }
      const ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0; for (let i = 0; i < ni; i++) { v = (v + (D[o + i] | D[o + ni + i] << 8)) & 65535; ix[i] = v; } o += ni * 2; g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere(); out[k] = g; } return out; });
    MODELS[name] = { ...head, lods }; useModel(name);
  } catch (e) { console.warn('car model', name, e); }
  modelDone();
}
function modelDone() { if (--modelsLeft <= 0) modelsDone(); }
function loadModels() { for (const f of MODEL_FILES) { const s = document.createElement('script'); const own = document.getElementById('car-' + f); if (own) s.textContent = own.textContent; else { s.src = 'js/cars/' + f + '.js' + VQ; s.async = true; } s.onerror = modelDone; document.head.append(s); } }
// the wheel on the right is the left one otherSide round
const otherSide = g => { const q = g.clone(), p = q.attributes.position = g.attributes.position.clone(), n = q.attributes.normal = g.attributes.normal.clone(); for (const a of [p, n]) for (let i = 0; i < a.count; i++) { a.setX(i, -a.getX(i)); a.setZ(i, -a.getZ(i)); } return q; };
function modelGeo(M, lod) { const l = M.lods[lod]; if (l.geo) return l.geo; const w = M.wh.map(q => [q[0], q[1], q[2], q[4]]), r = l.w && otherSide(l.w); return l.geo = { pa: l.pa, gl: l.gl, de: l.de, hd: l.hd, tl: l.tl, ln: l.ln || null, art: null, wheels: w, wg: w.map(q => q[0] > 0 ? l.w : r) }; }
function useModel(name) { // swap in for every kind of vehicle that wears it
  for (const t in VT) { const T = VT[t]; if (T.model !== name) continue; const M = MODELS[name]; T.r = M.wh[0][3]; T.wb = M.wh[0][2] - M.wh[1][2]; vehGeos[t] = modelGeo(M, 0); vehGeos[t + '_mid'] = modelGeo(M, 1); vehGeos[t + '_lo'] = modelGeo(M, 2); if (typeof cars !== 'undefined') for (const v of cars) if (v.type === t) dressCar(v); if (pools['car_' + t]) { const P = pools['car_' + t], g = parkedGeo(t); P.geo = g; for (const k of [0, 1]) if (P.m[k]) { scene.remove(P.m[k]); P.m[k].dispose(); P.m[k] = null; } instDirty = true; } }
}
function dressCar(v) { const G = vehGeos[v.type]; if (!v.parts) return; v.lod = 0; for (const k in v.parts) { const m = v.parts[k]; m.geometry = G[k] || EMPTY; m.visible = !!G[k]; } v.parts.de.material = VM.trim; v.wh.forEach((q, i) => { const w = G.wheels[i]; q.p.position.set(w[0], w[1], w[2]); q.m.geometry = G.wg[i]; q.m.material = VM.trim; q.front = w[2] > 0; }); }
const EMPTY = new THREE.BufferGeometry(); EMPTY.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3));
// trim: one material whose metal and roughness are stored on the model
function trimMaterial() { const m = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: 1, envMapIntensity: 1.1 }); m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 mr;varying vec2 vMR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMR=mr.xy;'); s.fragmentShader = 'varying vec2 vMR;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMR.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMR.x;'); }; m.customProgramCacheKey = () => 'trim'; return m; }
