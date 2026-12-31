// Procedural instancing. Repeated things are stored as small records (matrix, colour, wall layers)
// and drawn with one call per kind. Every city wall is the same unit box, dressed by the shader.
// Tier 0 is drawn to the horizon, tier 1 to middle distance, tier 2 close up, tier 3 (shrubs) only nearby.
const REACH = DEV.lv < 1 ? [1e9, 260, 110, 35] : DEV.lv < 2 ? [1e9, 340, 160, 45] : TOUCH ? [1e9, 430, 210, 60] : [1e9, 560, 300, 160], pools = {}; let instMat, instDirty = true;
const FACE = { 0: 2, 1: 2, 2: 3, 3: 4, 4: 0, 5: 1 }; // BoxGeometry side order: +x -x +y -y +z -z
function unitBox(quad) {
  const g = quad ? new THREE.PlaneGeometry(1, 1).translate(0, .5, 0) : new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), n = g.attributes.position.count, f = new Float32Array(n), c = new Float32Array(n * 3).fill(1);
  for (let i = 0; i < n; i++) f[i] = quad ? 0 : FACE[i / 4 | 0];
  g.setAttribute('face', new THREE.BufferAttribute(f, 1)); g.setAttribute('layer', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
function wallMaterial() { // the city material, reading its layers and repeats from the instance
  const m = cityMaterial(), base = m.onBeforeCompile; m.onBeforeCompile = s => { base(s); s.vertexShader = 'attribute float face;attribute vec4 iLay;attribute vec4 iRep;\n' + s.vertexShader.replace('vLay=layer;vT=uv;', `float f=face;vLay=f<.5?iLay.x:f<1.5?iLay.z:f<2.5?iLay.y:f<3.5?iLay.w:0.;
    vT=uv*(f<1.5?iRep.xz:f<2.5?iRep.yz:f<3.5?vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz))/6.:vec2(1.));if(f>2.5&&f<3.5&&iRep.w>.5)vColor=vec3(1.);`)
    .replace('vW=(modelMatrix*vec4(position,1.)).xyz;vH=vW.y;', 'vW=instanceMatrix[3].xyz;vH=(instanceMatrix*vec4(position,1.)).y;'); }; m.customProgramCacheKey = () => 'wall'; return m;
}
// shadows of leaves are cut out like the leaves themselves
let _ld = null; function leafDepth() { if (_ld) return _ld; _ld = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); _ld.onBeforeCompile = s => { s.uniforms.uAtlas = U.atlas; s.vertexShader = 'attribute float layer;varying float vLay;varying vec2 vT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay=layer;vT=uv;'); s.fragmentShader = 'precision highp sampler2DArray;uniform sampler2DArray uAtlas;varying float vLay;varying vec2 vT;\n' + s.fragmentShader.replace('#include <map_fragment>', 'if(vLay>29.5&&vLay<31.5&&texture(uAtlas,vec3(vT,floor(vLay+.5))).a<.4)discard;'); }; return _ld; }
class Pool {
  constructor(geo, mat, walls) { this.geo = geo; this.mat = mat; this.walls = walls; this.m = [null, null]; }
  need(k, n) { // k: 0 near with shadows, 1 far without
    let m = this.m[k]; if (m && m.userData.cap >= n) return m; if (m) { scene.remove(m); m.dispose(); } const cap = Math.max(64, Math.ceil(n * 1.6)), g = this.geo.clone(); for (const a in this.geo.attributes) g.setAttribute(a, this.geo.attributes[a]);
    m = this.m[k] = new THREE.InstancedMesh(g, this.mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
    if (this.walls) { m.userData.lay = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); m.userData.rep = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(THREE.DynamicDrawUsage); g.setAttribute('iLay', m.userData.lay); g.setAttribute('iRep', m.userData.rep); }
    if (this.leafy && k === 0) m.customDepthMaterial = leafDepth(); m.userData.cap = cap; m.castShadow = k === 0 && !this.beam; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  }
}
// A geometry builder that sends what it can to the pools and keeps only odd shapes as real triangles
class IB extends GB {
  constructor() { super(); this.rec = {}; }
  put(key, x, y, z, sx, sy, sz, ry, col, tier, lay, rep) {
    const r = this.rec[key + '|' + tier] || (this.rec[key + '|' + tier] = { m: [], c: [], l: [], r: [] }), { ca, sa } = this, c = ca * Math.cos(ry) - sa * Math.sin(ry), s = sa * Math.cos(ry) + ca * Math.sin(ry);
    r.m.push(c * sx, 0, -s * sx, 0, 0, sy, 0, 0, s * sz, 0, c * sz, 0, this.ox + x * ca + z * sa, this.oy + y, this.oz - x * sa + z * ca, 1); r.c.push(col[0], col[1], col[2]); if (lay) { r.l.push(...lay); r.r.push(...rep); }
  }
  box(x, y, z, w, h, d, col, o = {}) {
    const f = o.front ?? o.side ?? 0, s = o.side ?? 0, bay = o.bay || 4, fl = o.floor || 3.4, tier = w * h * d > 90 || h > 9 ? 0 : 2;
    this.put('wall', x, y, z, w, h, d, 0, col, tier, [f, s, o.back ?? s, o.top ?? 0], [Math.max(1, Math.round(w / bay)), Math.max(1, Math.round(d / bay)), Math.max(1, Math.round(h / fl)), o.topCol ? 1 : 0]);
  }
  quad(a, b, c, d, col, l = 0, u = 1, v = 1) {
    if (a[2] === b[2] && b[2] === c[2] && a[1] === b[1] && c[1] === d[1] && a[0] === d[0] && b[0] > a[0] && c[1] > a[1]) return this.put('sheet', (a[0] + b[0]) / 2, a[1], a[2], b[0] - a[0], c[1] - a[1], 1, 0, col, 1, [l, l, l, l], [u, u, v, 0]);
    super.quad(a, b, c, d, col, l, u, v);
  }
  cyl(x, y, z, r0, r1, h, col, seg, l) { if (l) return super.cyl(x, y, z, r0, r1, h, col, seg, l); this.put('drum', x, y, z, r0, h, r0, 0, col, h > 9 ? 1 : 2); }
  ball(x, y, z, r, ry, col) { this.put('ball', x, y, z, r, ry, r, 0, col, 2); }
  pack() { const o = []; for (const k in this.rec) { const [key, t] = k.split('|'), r = this.rec[k]; o.push({ key, tier: +t, n: r.m.length / 16, m: new Float32Array(r.m), c: new Float32Array(r.c), l: new Float32Array(r.l), r: new Float32Array(r.r) }); } return o; }
}
const WHITE = [1, 1, 1], CAR_KINDS = ['alto', 'alto', 'sedan', 'sedan', 'civic', 'hilux', 'suv', 'sportage', 'fortuner', 'c3', 'j7', 'odyssey', 'bike', 'bike', 'rickshaw'];
// a parked car as one mesh: paint takes the instance colour
function parkedGeo(t) { const g = new GB(); const G = vehGeo(t, 1), dark = rgb('#1c262d'); if (G.pa) g.geo(G.pa, M4(0, 0, 0), WHITE); if (G.gl) g.geo(G.gl, M4(0, 0, 0), dark); const own = (q, m) => { const n = g.p.length / 3; g.geo(q, m, WHITE); const c = q.attributes.color; for (let i = 0; i < c.count; i++) { g.c[(n + i) * 3] = c.getX(i); g.c[(n + i) * 3 + 1] = c.getY(i); g.c[(n + i) * 3 + 2] = c.getZ(i); } }; own(G.de, M4(0, 0, 0)); G.wheels.forEach((w, i) => own(G.wg[i], M4(w[0], w[1], w[2]))); if (G.hd) g.geo(G.hd, M4(0, 0, 0), rgb('#fff6df')); if (G.tl) g.geo(G.tl, M4(0, 0, 0), rgb('#b01010'));  return g.mesh(null).geometry; }
function buildPools() {
  beamPools();
  instMat = wallMaterial(); pools.wall = new Pool(unitBox(), instMat, true); pools.sheet = new Pool(unitBox(true), instMat, true);
  const proto = (key, f) => { const g = new GB(); f(g); pools[key] = new Pool(g.mesh(null).geometry, cityMat); };
  proto('drum', g => g.cyl(0, 0, 0, 1, .82, 1, WHITE, 9)); proto('ball', g => g.ball(0, 0, 0, 1, 1, WHITE));
  [.1, .22, .36, .5, .7, .92].forEach((k, i) => proto('tree' + i, g => tree(g, 0, 0, k, 1))); for (let i = 0; i < 6; i++) pools['tree' + i].leafy = 1; for (let i = 0; i < 3; i++) { proto('shrub' + i, g => shrub(g, 0, 0, 0, 1, 1, 1, .2 + i * .3)); pools['shrub' + i].leafy = 1; } for (let i = 0; i < 2; i++) proto('tuft' + i, g => tuft(g, i));
  const I = (t, o) => g => item(g, { t, x: 0, z: 0, a: 0, ...o }); proto('lampM', I('lampM')); proto('lampS', I('lampS')); proto('pole', I('pole')); for (let i = 0; i < 4; i++) proto('thela' + i, I('thela', { k: .13 + i * .21 }));
  for (const c of [2, 3]) for (let k = 0; k < 6; k++) proto('median' + c + k, I('median', { c, k, l: 16 }));
  for (const t of new Set(CAR_KINDS)) { pools['car_' + t] = new Pool(parkedGeo(t), cityMat); }
}
// Copy the records of every chunk in view into the pools
const _fr = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sp = new THREE.Sphere(), lastCull = { x: 1e9, z: 0, q: new THREE.Quaternion() };
const casts = (h, d) => { if (!sun.castShadow || d > 175) return false; const D = sun.userData.dir, t = sun.target.position, x = h.x - t.x, z = h.z - t.z, l = Math.hypot(D.x, D.z) || 1, a = Math.abs((x * D.z - z * D.x) / l), b = (x * D.x + z * D.z) / l; return a < SHR + 64 && b > -SHR / Math.max(.25, D.y) - 64 && b < SHR + 64 + 40 * l / Math.max(.25, D.y); };
function cullInstances(force) {
  const c = camera.position; if (!force && !instDirty && Math.hypot(c.x - lastCull.x, c.z - lastCull.z) < (P.fly || P.jet ? 16 : 5) && camera.quaternion.angleTo(lastCull.q) < .05) return; if (!force && (P.fly || P.jet) && (cullInstances.f = (cullInstances.f || 0) + 1) % 3 && Math.hypot(c.x - lastCull.x, c.z - lastCull.z) < 30 && camera.quaternion.angleTo(lastCull.q) < .12) return; instDirty = false; lastCull.x = c.x; lastCull.z = c.z; lastCull.q.copy(camera.quaternion);
  camera.updateMatrixWorld(); _fr.setFromProjectionMatrix(_pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const use = {}; let total = 0;
  for (const h of chunks.values()) { const d = Math.hypot(h.x - c.x, h.z - c.z), near = casts(h, d); _sp.center.set(h.x, 20, h.z); _sp.radius = 112 + d * .06; if (!near && !_fr.intersectsSphere(_sp)) continue; for (const lists of [h.packs, h.cars]) for (const p of lists) { if (d > REACH[p.tier] + 70) continue; const u = use[p.key] || (use[p.key] = [[], [], 0, 0]), k = near ? 0 : 1; u[k].push(p); u[2 + k] += p.n; total += p.n; } }
  for (const key in pools) for (const k of [0, 1]) { const u = use[key], n = u ? u[2 + k] : 0, P = pools[key]; if (!n) { if (P.m[k]) P.m[k].count = 0; continue; } const m = P.need(k, n), D = m.userData; let i = 0; for (const p of u[k]) { m.instanceMatrix.array.set(p.m, i * 16); m.instanceColor.array.set(p.c, i * 3); if (P.walls) { D.lay.array.set(p.l, i * 4); D.rep.array.set(p.r, i * 4); } i += p.n; } m.count = n; for (const [a, s] of [[m.instanceMatrix, 16], [m.instanceColor, 3], ...(P.walls ? [[D.lay, 4], [D.rep, 4]] : [])]) { a.clearUpdateRanges?.(); a.addUpdateRange?.(0, n * s); a.needsUpdate = true; } }
  cullInstances.total = total;
}
// Parked vehicles are instances until the player is close, then become real ones that can be driven
function packCars(c) { const g = new IB(); for (const p of c.parked) if (!p.live && !p.gone) { g.set(p.x, 0, p.z, p.a); g.put('car_' + p.type, 0, 0, 0, 1, 1, 1, 0, rgb(p.col), 1); } c.cars = g.pack(); instDirty = true; }
function wakeParked() { for (const c of chunks.values()) { if (Math.hypot(c.x - P.x, c.z - P.z) > 215) { if (!c.woke) continue; } let ch = false, any = false; for (const p of c.parked) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (!p.live && !p.gone && d < 62) { p.live = spawnCar(p.type, p.x, p.z, p.a, 'parked', p.col); p.live.spot = p; ch = true; } else if (p.live) { const v = p.live; if (v.mode !== 'parked' || !cars.includes(v) || Math.hypot(v.x - p.x, v.z - p.z) > 1.5) { p.live = null; p.gone = 1; ch = true; } else if (d > 80) { killCar(v); p.live = null; ch = true; } } if (p.live) any = true; } c.woke = any; if (ch) packCars(c); } }
