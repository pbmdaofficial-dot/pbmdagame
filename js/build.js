// Geometry builder and texture set. Everything static in a city chunk becomes one mesh.
const V3 = THREE.Vector3, rand = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, mod = (a, n) => ((a % n) + n) % n;
const angDiff = (a, b) => mod(a - b + Math.PI, Math.PI * 2) - Math.PI;
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
const colCache = {}; // hex -> linear rgb
const rgb = hex => colCache[hex] || (colCache[hex] = (c => [c.r, c.g, c.b])(new THREE.Color(hex)));

class GB {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.l = []; this.i = []; this.set(0, 0, 0, 0); }
  set(x, y, z, a) { this.ox = x; this.oy = y; this.oz = z; this.ca = Math.cos(a); this.sa = Math.sin(a); return this; }
  v(x, y, z, nx, ny, nz, u, v, c, l) {
    const { ca, sa } = this;
    this.p.push(this.ox + x * ca + z * sa, this.oy + y, this.oz - x * sa + z * ca);
    this.n.push(nx * ca + nz * sa, ny, -nx * sa + nz * ca); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.l.push(l);
    return this.p.length / 3 - 1;
  }
  // four corners, counter-clockwise seen from the front
  quad(a, b, c, d, col, l = 0, u = 1, v = 1) {
    const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = d[0] - a[0], e2y = d[1] - a[1], e2z = d[2] - a[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const m = Math.hypot(nx, ny, nz) || 1; nx /= m; ny /= m; nz /= m;
    const k = this.v(...a, nx, ny, nz, 0, 0, col, l); this.v(...b, nx, ny, nz, u, 0, col, l); this.v(...c, nx, ny, nz, u, v, col, l); this.v(...d, nx, ny, nz, 0, v, col, l);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // box standing on y with separate layers for front, sides and top; uv repeats per bay and floor
  box(x, y, z, w, h, d, col, o = {}) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h, f = o.front ?? o.side ?? 0, s = o.side ?? 0, b = o.back ?? s;
    const bay = o.bay || 4, fl = o.floor || 3.4, uw = Math.max(1, Math.round(w / bay)), ud = Math.max(1, Math.round(d / bay)), v = Math.max(1, Math.round(h / fl)), sc = o.sideCol || col;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], col, f, uw, v);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], sc, b, uw, v);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], sc, s, ud, v);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], sc, s, ud, v);
    if (!o.noTop) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], o.topCol || col, o.top ?? 0, w / 6, d / 6);
    if (o.bottom) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], col, 0, 1, 1);
  }
  // any three.js geometry, coloured
  geo(g, m, col, l = 0) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index, base = this.p.length / 3, v = new V3(), nm = new THREE.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); const x = v.x, y = v.y, z = v.z; v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      this.v(x, y, z, v.x, v.y, v.z, u ? u.getX(i) : 0, u ? u.getY(i) : 0, typeof col === 'function' ? col(x, y, z) : col, l);
    }
    if (ix) for (let i = 0; i < ix.count; i++) this.i.push(base + ix.getX(i)); else { const f = g.type === 'ExtrudeGeometry' && m.determinant() < 0; for (let i = 0; i < p.count; i += 3) this.i.push(base + i, base + i + (f ? 2 : 1), base + i + (f ? 1 : 2)); } // a mirrored wing keeps its outside outside
  }
  cyl(x, y, z, r0, r1, h, col, seg = 8, l = 0) { this.geo(cylGeo(seg, r1 / r0), M4(x, y + h / 2, z, r0, h, r0), col, l); }
  ball(x, y, z, r, ry, col, l = 0) { this.geo(BALL, M4(x, y, z, r, ry, r), col, l); }
  mesh(mat, cast = true) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('layer', new THREE.Float32BufferAttribute(this.l, 1));
    g.setIndex(this.i); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; m.matrixAutoUpdate = false; return m;
  }
}
const cg = {}, cylGeo = (s, t) => cg[s + '_' + t.toFixed(2)] || (cg[s + '_' + t.toFixed(2)] = new THREE.CylinderGeometry(t, 1, 1, s, 1));
const BALL = new THREE.IcosahedronGeometry(1, 1), DOME = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), SPH = new THREE.SphereGeometry(1, 14, 10);
const _q = new THREE.Quaternion(), _e = new THREE.Euler();
const M4 = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new V3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)).clone(), new V3(sx, sy, sz));

/* ---------- wall textures: one 512px layer, painted in 256 units, per bay and floor; alpha marks glass ---------- */
const L = { plain: 0, flat: 1, balcony: 2, pair: 3, glass: 4, office: 5, old: 6, shed: 7, villa: 8, stone: 9, roof: 10, hut: 11, truck: 12, shop: 13, shops: 14, lamp: 27, gate: 28, brick: 29, leaf: 30, palm: 31, jali: 32, tile: 33, wood: 34, bark: 35, flat2: 36, balcony2: 37, pair2: 38, mural: 39, count: 42 };
const SHOPS = [['شاہی بریانی', 'SHAHI BIRYANI', '#b3261e', '#ffe9a8'], ['مدینہ میڈیکل', 'MADINA MEDICAL', '#0f7a4d', '#fff'], ['کیفے گلشن', 'CAFE GULSHAN', '#17458f', '#ffd54a'], ['نیو موبائل زون', 'MOBILE ZONE', '#f2b705', '#1c1c1c'],
  ['کراچی بیکرز', 'KARACHI BAKERS', '#7a1f3d', '#ffe3c2'], ['پان شاپ', 'BABU PAN SHOP', '#1d6e3a', '#fff36b'], ['ہائر جنرل اسٹور', 'BISMILLAH STORE', '#e4572e', '#fff'], ['درزی', 'STYLE TAILORS', '#2b2d5b', '#f4d9ff'],
  ['برگر پوائنٹ', 'BUNDU BURGERS', '#d7263d', '#fff'], ['فوٹو اسٹیٹ', 'STUDENT PHOTOSTAT', '#f7f7f2', '#c1121f'], ['جوس کارنر', 'FRESH JUICE', '#ff8a1f', '#10371c'], ['آٹوز', 'BHAI JAAN AUTOS', '#22313f', '#ffd166'], ['کتاب گھر', 'BOOK CORNER', '#0b5d8a', '#fff']];

function makeAtlas(aniso) {
  const S = 256, Q = LITE ? 1 : 2, SQ = S * Q, data = new Uint8Array(SQ * SQ * 4 * L.count), cv = document.createElement('canvas'), mk = document.createElement('canvas'); cv.width = cv.height = mk.width = mk.height = SQ;
  const g = cv.getContext('2d', { willReadFrequently: true }), m = mk.getContext('2d', { willReadFrequently: true }), r = rand(7); g.scale(Q, Q); m.scale(Q, Q);
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const glass = (x, y, w, h, c = '#3f5566') => { const q = g.createLinearGradient(x, y, x + w * .6, y + h); q.addColorStop(0, '#8aa3b0'); q.addColorStop(.35, c); q.addColorStop(1, '#263540'); g.fillStyle = q; g.fillRect(x, y, w, h); m.fillStyle = '#fff'; m.fillRect(x, y, w, h); };
  const frame = (x, y, w, h, c, t = 5) => { g.strokeStyle = c; g.lineWidth = t; g.strokeRect(x, y, w, h); };
  const wall = (c = '#e9e5dc') => { R(0, 0, S, S, c); for (let i = 0; i < 900; i++) R(r() * S, r() * S, 2 + r() * 5, 1 + r() * 3, `rgba(${r() < .5 ? '60,50,40' : '255,255,255'},.05)`); for (let i = 0; i < 7; i++) { const x = r() * S, q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0, 'rgba(70,55,40,.16)'); q.addColorStop(1, 'rgba(70,55,40,0)'); g.fillStyle = q; g.fillRect(x, 0, 4 + r() * 14, S * (.4 + r() * .6)); } };
  const slab = () => { R(0, 0, S, 9, '#c9c3b6'); R(0, 9, S, 5, 'rgba(0,0,0,.28)'); };
  const ac = (x, y) => { R(x, y, 50, 32, '#dcdcd6'); g.fillStyle = '#8b8f90'; g.beginPath(); g.arc(x + 19, y + 16, 12, 0, 7); g.fill(); R(x + 36, y + 6, 10, 20, '#b5b8b6'); R(x + 2, y + 32, 46, 4, 'rgba(0,0,0,.3)'); };
  const grill = (x, y, w, h) => { g.strokeStyle = '#4b4f52'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x + w * i / 6, y); g.lineTo(x + w * i / 6, y + h); g.stroke(); } g.beginPath(); g.moveTo(x, y + h / 2); g.lineTo(x + w, y + h / 2); g.stroke(); };
  const T = [];
  T[L.plain] = () => wall('#f4f2ee');
  T[L.flat] = () => { wall(); slab(); glass(70, 62, 112, 112); frame(70, 62, 112, 112, '#f3f0e9', 7); R(123, 62, 6, 112, '#f3f0e9'); grill(70, 62, 112, 112); R(58, 44, 136, 12, '#cfc8ba'); R(58, 56, 136, 7, 'rgba(0,0,0,.3)'); R(62, 176, 128, 8, '#cfc8ba'); ac(190, 196); };
  T[L.balcony] = () => { wall('#ddd8cd'); slab(); R(20, 20, 216, 150, '#8f8a80'); glass(120, 40, 100, 130); frame(120, 40, 100, 130, '#e8e4da', 6); R(167, 40, 5, 130, '#e8e4da'); R(36, 46, 66, 124, '#6d4a2f'); R(42, 54, 54, 50, '#7f5a3c'); R(20, 14, 216, 14, 'rgba(0,0,0,.35)'); for (let i = 0; i < 5; i++) R(30 + i * 26, 60, 20, 34 + r() * 18, ['#c94f4f', '#e9e9e9', '#3f77a8', '#e0b23c', '#5a9a6b'][i]); R(6, 168, 244, 70, '#efeae0'); for (let i = 0; i < 9; i++) R(18 + i * 25, 180, 12, 46, '#b9b2a3'); R(0, 164, 256, 9, '#fbf8f1'); };
  T[L.pair] = () => { wall(); slab(); for (const x of [28, 146]) { glass(x, 58, 82, 118); frame(x, 58, 82, 118, '#5d4a38', 7); R(x + 38, 58, 6, 118, '#5d4a38'); R(x - 8, 42, 98, 12, '#d8d1c3'); R(x - 8, 54, 98, 6, 'rgba(0,0,0,.28)'); } };
  T[L.glass] = () => { R(0, 0, S, S, '#5b6d78'); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) glass(i * 64 + 2, j * 128 + 3, 60, 122, j ? '#4b6c82' : '#55788e'); };
  T[L.office] = () => { wall('#dedcd6'); glass(0, 78, 256, 110, '#3e5560'); for (let i = 0; i <= 4; i++) R(i * 64 - 3, 78, 6, 110, '#c9c9c4'); R(0, 68, 256, 10, '#efede7'); R(0, 188, 256, 8, 'rgba(0,0,0,.25)'); };
  T[L.old] = () => { wall('#e6d6b4'); R(0, 0, S, 14, '#cdb88d'); R(0, 14, S, 6, 'rgba(60,30,0,.3)'); g.save(); g.beginPath(); g.moveTo(74, 200); g.lineTo(74, 96); g.arc(128, 96, 54, Math.PI, 0); g.lineTo(182, 200); g.closePath(); g.fillStyle = '#c8ae7c'; g.lineWidth = 16; g.strokeStyle = '#c8ae7c'; g.stroke(); g.clip(); glass(74, 40, 108, 160, '#40545c'); R(74, 98, 50, 104, '#35705a'); R(132, 98, 50, 104, '#35705a'); for (let y = 104; y < 198; y += 8) R(74, y, 108, 3, 'rgba(0,0,0,.28)'); g.restore(); R(58, 204, 140, 10, '#c8ae7c'); R(8, 20, 12, 236, '#d6c193'); R(236, 20, 12, 236, '#d6c193'); };
  T[L.shed] = () => { for (let i = 0; i < 32; i++) R(i * 8, 0, 8, S, i % 2 ? '#c5c9c8' : '#a5abab'); for (let i = 0; i < 16; i++) R(r() * S, r() * 90, 5, 60 + r() * 90, 'rgba(140,70,30,.18)'); glass(30, 40, 196, 40); for (let i = 1; i < 6; i++) R(30 + i * 33, 40, 4, 40, '#777'); };
  T[L.villa] = () => { wall('#f7f5f0'); glass(40, 60, 176, 130, '#466171'); frame(40, 60, 176, 130, '#2e2e2e', 6); R(97, 60, 5, 130, '#2e2e2e'); R(155, 60, 5, 130, '#2e2e2e'); R(24, 44, 208, 14, '#d9d4c8'); R(24, 58, 208, 6, 'rgba(0,0,0,.3)'); R(0, 196, 256, 60, '#d5c4a4'); for (let y = 196; y < 256; y += 15) for (let x = -20; x < 256; x += 36) { g.strokeStyle = 'rgba(90,65,35,.25)'; g.lineWidth = 1.5; g.strokeRect(x + (y % 2) * 18, y, 36, 15); } };
  T[L.stone] = () => { R(0, 0, S, S, '#f0ece2'); for (let y = 0; y < 256; y += 32) for (let x = 0; x < 320; x += 64) { g.fillStyle = `rgba(${160 + r() * 60},${140 + r() * 50},${110 + r() * 40},.14)`; g.fillRect(x - (y / 32 % 2) * 32, y, 63, 31); g.strokeStyle = 'rgba(90,80,60,.16)'; g.strokeRect(x - (y / 32 % 2) * 32, y, 64, 32); } };
  T[L.roof] = () => { wall('#c9c4b8'); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(80,70,55,${r() * .1})`; g.beginPath(); g.arc(r() * S, r() * S, 6 + r() * 26, 0, 7); g.fill(); } };
  T[L.hut] = () => { R(0, 0, S, S, '#b8a996'); for (let y = 0; y < 256; y += 21) for (let x = -20; x < 256; x += 43) { R(x + (y / 21 % 2) * 21, y, 41, 19, `rgb(${168 + r() * 28},${150 + r() * 26},${128 + r() * 24})`); } R(60, 0, 80, 256, 'rgba(255,255,255,.09)'); glass(140, 74, 70, 66, '#30383c'); frame(140, 74, 70, 66, '#46657a', 8); R(170, 74, 7, 66, '#46657a'); R(0, 0, S, 12, '#a39a8c'); };
  T[L.truck] = () => { R(0, 0, S, S, '#0d5c63'); const cs = ['#f94144', '#f9c74f', '#43aa8b', '#f3722c', '#fff', '#e056a0']; for (let k = 0; k < 4; k++) { const cx = 64 + (k % 2) * 128, cy = 64 + (k >> 1) * 128; for (let j = 5; j > 0; j--) for (let i = 0; i < 12; i++) { g.fillStyle = cs[(j + i) % 6]; g.beginPath(); g.ellipse(cx + Math.cos(i * .5236) * j * 10, cy + Math.sin(i * .5236) * j * 10, 8, 4, i * .5236, 0, 7); g.fill(); } } for (let i = 0; i < 16; i++) { R(i * 16, 0, 8, 8, cs[i % 6]); R(i * 16, 248, 8, 8, cs[(i + 2) % 6]); } };
  T[L.shop] = () => { wall('#cfcac0'); R(14, 40, 228, 216, '#8d9496'); for (let y = 44; y < 256; y += 9) R(14, y, 228, 3, '#6d7476'); R(110, 230, 36, 8, '#333'); R(0, 0, 256, 34, '#b9b3a6'); };
  SHOPS.forEach(([u, e, bg, fg], i) => T[L.shops + i] = () => {
    R(0, 0, S, S, '#a7a196'); R(0, 0, S, 92, bg); R(0, 86, S, 6, 'rgba(0,0,0,.35)'); m.fillStyle = '#fff'; m.fillRect(0, 0, S, 86); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 40px "Noto Nastaliq Urdu","Noto Naskh Arabic","Geeza Pro",Tahoma,Arial'; g.fillText(u, 128, 32, 240); g.font = '900 23px Arial'; g.fillText(e, 128, 70, 240);
    // inside of the shop: lit back wall, shelves with rows of the same goods, a counter and hanging stock
    const q = g.createLinearGradient(0, 92, 0, 256); q.addColorStop(0, '#fff0cf'); q.addColorStop(.25, '#cdb48a'); q.addColorStop(1, '#5a4836'); g.fillStyle = q; g.fillRect(8, 92, 240, 164); m.fillStyle = '#bbb'; m.fillRect(8, 92, 240, 164); const food = [0, 2, 4, 8, 10].includes(i), cloth = [7].includes(i), PK = ['#b5432f', '#d9a43a', '#e8e0cc', '#3f6f8f', '#4f7d4a', '#7d3f5a', '#c9c3b2', '#8a5a34'];
    for (const x of [60, 128, 196]) { R(x - 22, 93, 44, 4, '#fffbe8'); }
    if (food) { R(14, 104, 150, 40, '#2a211b'); for (let k = 0; k < 4; k++) { R(18 + k * 37, 107, 33, 34, PK[(k + i) % 8]); g.fillStyle = '#f3e3b8'; g.beginPath(); g.ellipse(34 + k * 37, 122, 11, 7, 0, 0, 7); g.fill(); R(22 + k * 37, 134, 24, 3, '#fff'); } for (let k = 0; k < 5; k++) { const x = 26 + k * 30; g.fillStyle = '#a9adae'; g.beginPath(); g.ellipse(x, 186, 13, 5, 0, 0, 7); g.fill(); R(x - 13, 186, 26, 18, '#8d9294'); g.fillStyle = ['#c9702a', '#e2b04a', '#7d3a20'][k % 3]; g.beginPath(); g.ellipse(x, 185, 10, 3.500, 0, 0, 7); g.fill(); } for (let k = 0; k < 3; k++) { R(190 + k * 18, 110, 10, 62, PK[k + 1]); } }
    else if (cloth) { for (let k = 0; k < 11; k++) { const x = 20 + k * 20; R(x, 112, 15, 78 + r() * 18, PK[k % 8]); R(x + 6, 112, 2, 80, 'rgba(0,0,0,.18)'); } R(14, 108, 228, 3, '#8d9294'); }
    else for (let y = 104; y < 200; y += 25) { R(12, y + 20, 232, 4, '#6b5338'); R(12, y + 24, 232, 5, 'rgba(0,0,0,.28)'); for (let x = 14; x < 240;) { const c = PK[r() * 8 | 0], w = i === 12 ? 4 + r() * 3 : 7 + r() * 5, h = 11 + r() * 8, n = 2 + (r() * 4 | 0); for (let k = 0; k < n && x < 238; k++) { R(x, y + 20 - h, w - 1, h, c); R(x, y + 20 - h * .62, w - 1, h * .26, 'rgba(255,255,255,.55)'); x += w; } x += 1.5; } }
    R(100, 112, 54, 144, 'rgba(30,20,12,.42)'); R(104, 116, 46, 140, '#7a6448'); R(104, 116, 46, 36, '#5f4c36'); // the way in
    R(12, 204, 84, 52, '#7b5a3a'); R(12, 200, 86, 6, '#d8cbb2'); R(158, 204, 86, 52, '#7b5a3a'); R(156, 200, 88, 6, '#d8cbb2'); for (let k = 0; k < 4; k++) { R(16 + k * 21, 210, 17, 40, k % 2 ? '#8d6a45' : '#6b4d31'); R(162 + k * 21, 210, 17, 40, k % 2 ? '#8d6a45' : '#6b4d31'); } g.fillStyle = '#3a2a20'; g.beginPath(); g.arc(206, 178, 8, 0, 7); g.fill(); R(195, 186, 22, 16, ['#d8d2c4', '#5a7a94', '#7a8a5a'][i % 3]);
    for (let k = 0; k < 7; k++) R(20 + k * 34, 97, 2, 9 + r() * 9, '#4b3f31'), R(16 + k * 34, 105, 10, 13, PK[(k * 3 + i) % 8]); R(0, 92, 8, 164, '#cfc6b4'); R(248, 92, 8, 164, '#cfc6b4'); R(8, 92, 240, 10, 'rgba(0,0,0,.30)');
    if (i % 3 == 0) for (let x = 0; x < 256; x += 32) { R(x, 92, 16, 18, bg); R(x + 16, 92, 16, 18, '#fff'); } });
  T[L.lamp] = () => { R(0, 0, S, S, '#fff3d6'); m.fillStyle = '#fff'; m.fillRect(0, 0, S, S); };
  T[L.gate] = () => { wall('#efe9dd'); R(0, 0, S, 20, '#c7a26b'); R(40, 40, 176, 216, '#2f3b40'); for (let x = 48; x < 216; x += 14) R(x, 44, 5, 212, '#55666d'); R(125, 40, 6, 216, '#111'); };
  T[L.brick] = () => { R(0, 0, S, S, '#b9a08c'); for (let y = 0; y < 256; y += 16) for (let x = -20; x < 256; x += 32) R(x + (y / 16 % 2) * 16, y, 30, 14, `rgb(${168 + r() * 40},${92 + r() * 26},${66 + r() * 20})`); };
  // foliage: the mask channel is the leaf outline
  const leafAt = (x, y, a, l, w, c) => { for (const [q, col] of [[g, c], [m, '#fff']]) { q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = col; q.beginPath(); q.moveTo(0, 0); q.quadraticCurveTo(w, l * .45, 0, l); q.quadraticCurveTo(-w, l * .45, 0, 0); q.fill(); q.restore(); } };
  T[L.leaf] = () => { R(0, 0, S, S, '#5b7a3c'); g.strokeStyle = m.strokeStyle = '#6b5a40'; g.lineWidth = m.lineWidth = 3; for (let i = 0; i < 9; i++) { const a = i * .7 + r() * .4, l = 50 + r() * 50; for (const q of [g, m]) { q.strokeStyle = q === m ? '#fff' : '#66583c'; q.beginPath(); q.moveTo(128, 128); q.lineTo(128 + Math.cos(a) * l, 128 + Math.sin(a) * l); q.stroke(); } } for (let i = 0; i < 420; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 104, v = r(); leafAt(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, a - 1.57 + (r() - .5) * 2.4, 15 + r() * 13, 5 + r() * 4, `hsl(${84 + v * 32},${36 + r() * 20}%,${15 + (1 - d / 150) * 7 + r() * 20}%)`); } };
  T[L.palm] = () => { R(0, 0, S, S, '#75893f'); for (let y = 6; y < 250; y += 4.2) { const t = y / 256, l = 112 * Math.sin(Math.PI * Math.min(1, t * .86 + .14)) + 8; for (const s of [-1, 1]) leafAt(128, 256 - y, s * (2.05 - t * .55) + (r() - .5) * .16 + Math.PI * 0, l * (.88 + r() * .14), 5.5, `hsl(${76 + r() * 18},${27 + r() * 13}%,${17 + r() * 17}%)`); } R(125, 0, 6, 256, '#a8a05c'); m.fillStyle = '#fff'; m.fillRect(125, 0, 6, 256); };
  // breeze-block screens on stair towers, small wall tiles, timber cladding
  T[L.jali] = () => { R(0, 0, S, S, '#d9d1c1'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * 32, Y = y * 32; R(X + 3, Y + 3, 26, 26, '#3a332b'); R(X + 3, Y + 3, 26, 5, '#1f1a15'); g.strokeStyle = '#cfc6b4'; g.lineWidth = 4; g.beginPath(); g.arc(X + 16, Y + 16, 9, 0, 7); g.moveTo(X + 3, Y + 16); g.lineTo(X + 29, Y + 16); g.moveTo(X + 16, Y + 3); g.lineTo(X + 16, Y + 29); g.stroke(); } };
  T[L.tile] = () => { R(0, 0, S, S, '#cfc7b8'); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) R(x * 16 + 1, y * 16 + 1, 14, 14, `hsl(${30 + r() * 14},${14 + r() * 12}%,${80 + r() * 12}%)`); };
  T[L.wood] = () => { for (let y = 0; y < 16; y++) { R(0, y * 16, S, 16, `hsl(${22 + r() * 6},${36 + r() * 10}%,${58 + r() * 14}%)`); for (let k = 0; k < 9; k++) R(r() * S, y * 16 + r() * 14, 30 + r() * 60, 1, 'rgba(70,35,15,.22)'); R(0, y * 16 + 15, S, 1.500, 'rgba(30,15,5,.6)'); } };
  // second versions of the common windows, so neighbouring flats differ
  T[L.flat2] = () => { wall(); slab(); glass(62, 58, 132, 112, '#3a4c55'); R(62, 58, 66, 112, '#b9a37c'); for (let x = 62; x < 128; x += 9) R(x, 58, 3, 112, 'rgba(60,40,20,.25)'); frame(62, 58, 132, 112, '#6b5a48', 7); R(125, 58, 6, 112, '#6b5a48'); R(48, 40, 160, 12, '#cfc8ba'); R(48, 52, 160, 8, 'rgba(0,0,0,.32)'); R(54, 172, 148, 8, '#cfc8ba'); ac(8, 120); R(24, 156, 3, 90, '#7a756c'); g.fillStyle = 'rgba(70,60,45,.22)'; g.fillRect(12, 158, 40, 98); };
  T[L.balcony2] = () => { wall('#ddd8cd'); slab(); R(20, 20, 216, 150, '#7f7a70'); glass(26, 44, 122, 126, '#34444c'); frame(26, 44, 122, 126, '#cfd2d0', 6); R(84, 44, 5, 126, '#cfd2d0'); R(168, 46, 56, 124, '#4d5f56'); for (let y = 52; y < 166; y += 7) R(172, y, 48, 3, '#3d4c45'); R(20, 14, 216, 14, 'rgba(0,0,0,.35)'); ac(158, 28); R(6, 168, 244, 70, '#e5dfd2'); g.strokeStyle = '#4b4f52'; g.lineWidth = 3; for (let i = 0; i < 25; i++) { g.beginPath(); g.moveTo(10 + i * 10, 176); g.lineTo(10 + i * 10, 234); g.stroke(); } R(0, 164, 256, 9, '#fbf8f1'); for (const x of [40, 74, 200]) { R(x, 150, 20, 16, '#a4502f'); g.fillStyle = '#4f7238'; g.beginPath(); g.arc(x + 10, 142, 14, 0, 7); g.fill(); } };
  T[L.pair2] = () => { wall(); slab(); for (const x of [28, 146]) { glass(x, 58, 82, 118, '#33434b'); if (x < 99) R(x, 58, 82, 62, '#9a5b4a'); else for (let y = 58; y < 176; y += 8) R(x, y, 82, 4, '#9aa39a'); frame(x, 58, 82, 118, '#d9d5ca', 6); R(x + 38, 58, 5, 118, '#d9d5ca'); grill(x, 58, 82, 118); R(x - 8, 42, 98, 12, '#d8d1c3'); R(x - 8, 54, 98, 6, 'rgba(0,0,0,.28)'); } ac(102, 200); };
  wallArt(T, R, g, wall, r, S);
  // photos take the place of the drawn brick, bark and leaves once they have loaded
  const pic = (l, n, k, mask) => { const i = PHOTO_IMG[n]; if (i) T[l] = () => { g.drawImage(i, 0, 0, S, S); g.globalCompositeOperation = 'multiply'; if (k) R(0, 0, S, S, k); g.globalCompositeOperation = 'source-over'; if (mask) m.drawImage(PHOTO_IMG[mask] || i, 0, 0, S, S); }; else if (!T[l]) T[l] = () => wall('#8a7358'); };
  pic(L.brick, 'brick', '#ffd0b4'); pic(L.bark, 'bark', '#fff'); if (PHOTO_IMG.leafmask) pic(L.leaf, 'leaf', '', 'leafmask');
  for (let k = 0; k < L.count; k++) {
    m.fillStyle = '#000'; m.fillRect(0, 0, S, S); T[k](); const a = g.getImageData(0, 0, SQ, SQ).data, b = m.getImageData(0, 0, SQ, SQ).data;
    for (let y = 0; y < SQ; y++) for (let x = 0; x < SQ; x++) { const s = (y * SQ + x) * 4, d = (k * SQ * SQ + (SQ - 1 - y) * SQ + x) * 4; data[d] = a[s]; data[d + 1] = a[s + 1]; data[d + 2] = a[s + 2]; data[d + 3] = b[s]; }
  }
  const t = new THREE.DataArrayTexture(data, SQ, SQ, L.count); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; if (PBR) U.rel.value = reliefAtlas(t, SQ, L.count); t.onUpdate = () => { t.image.data = null; }; return t;
}

const U = { lite: { value: 0 }, rel: { value: null }, night: { value: 0 }, sky: { value: new THREE.Color('#bcd0dc') }, top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, sd: { value: new V3() }, atlas: { value: null }, time: { value: 0 } };
// rooms behind the windows: a ray is followed into a box behind each bay, so near windows have depth
const INNER = `float gIn=0.;if(uLite<.5){vec2 a0=dFdx(vT),a1=dFdy(vT);vec3 p0=dFdx(-vViewPosition),p1=dFdy(-vViewPosition);float vd=length(vViewPosition);if(gMask>.5&&ly>.5&&ly<11.5&&vd<120.){float dt=a0.x*a1.y-a0.y*a1.x;if(abs(dt)>1e-12){vec3 tT=(p0*a1.y-p1*a0.y)/dt,tB=(p1*a0.x-p0*a1.x)/dt,vv=-vViewPosition/vd;vec3 nn=normalize(cross(tT,tB));vec3 d=vec3(dot(vv,tT)/dot(tT,tT),dot(vv,tB)/dot(tB,tB),abs(dot(vv,nn))/3.4);vec2 p=fract(vT),id=floor(vT)+floor(vW.xz*.05)*7.;float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5),h2=fract(h*57.3);
  vec3 t3=vec3((d.x>0.?1.-p.x:-p.x)/(abs(d.x)<1e-5?1e-5:d.x),(d.y>0.?1.-p.y:-p.y)/(abs(d.y)<1e-5?1e-5:d.y),1./max(d.z,1e-4));float t=min(t3.x,min(t3.y,t3.z));vec3 q=vec3(p,0.)+d*t;vec3 wc=mix(vec3(.72,.62,.48),mix(vec3(.5,.62,.6),vec3(.7,.5,.42),step(.5,h2)),step(.4,h));
  if(t==t3.z){gRoom=wc;if(q.x>.12+h*.3&&q.x<.34+h*.3&&q.y<.72)gRoom=vec3(.2,.12,.07);else if(abs(q.x-.72)<.13&&abs(q.y-.6)<.12)gRoom=mix(vec3(.12,.16,.22),vec3(.6,.45,.2),h2);if(q.y<.3&&q.x>.5)gRoom=mix(vec3(.28,.1,.09),vec3(.12,.18,.28),h);}else if(t==t3.y)gRoom=d.y>0.?vec3(.85):vec3(.34,.27,.2);else gRoom=wc*.8;gRoom*=mix(1.05,.42,clamp(q.z,0.,1.));
  if(h2>.52){float cx=fract(p.x*17.+h);float open=.2+.55*h;if(abs(p.x-.5)>open*.5)gRoom=mix(vec3(.62,.2,.16),mix(vec3(.75,.68,.5),vec3(.2,.36,.42),h),step(.35,h))*(.55+.45*abs(cx*2.-1.));}
  gIn=(.82-.45*pow(1.-abs(dot(vv,nn)),3.))*(1.-smoothstep(70.,120.,vd));}}}\n`;
const SKYREF = `uniform vec3 uTop,uHor,uSd,uSc;vec3 skyRef(vec3 r){float y=max(r.y,0.);vec3 c=mix(uHor,uTop,pow(y,.42));float a=atan(r.x,r.z)*9.,b=floor(a),f=fract(a),h=.04+.2*h21(vec2(b,3.7))*step(.06,f);float w=step(r.y,h);vec3 t=mix(uHor*.62,vec3(.2,.19,.175),.55)*(.7+.5*h21(vec2(b,9.1)));t*=1.-.35*step(.55,fract(r.y*46.))*step(.4,fract(f*7.));c=mix(c,t,w*.8);c+=uSc*pow(max(dot(r,uSd),0.),260.)*5.*(1.-uNight)*(1.-w);return c;}\n`;
// real plaster over every painted wall, with worn patches low down and under the ledges
const WALLPH = `if(uLite<.5&&((ly<11.5||ly>38.5)&&gMask<.5||ly>27.5&&ly<28.5)){vec3 wn=inverseTransformDirection(normalize(vNormal),viewMatrix);vec2 wu=abs(wn.y)>.6?vW.xz:vec2(vW.x*wn.z-vW.z*wn.x,vW.y);float wr=smoothstep(.45,.8,n21(wu*.23+ly)*.65+n21(wu*.9)*.35)*(ly<.5?.35:.8);vec3 w=mix(ph(4.,wu*.31),ph2(5.,wu*.19,.3),wr);diffuseColor.rgb*=mix(vec3(1.),w,(1.-gMask)*.8);}\nif(uLite<.5&&ly<11.5&&ly>.5&&gMask<.5){vec2 zu=vT+floor(vW.xz*.021)*5.3;float so=fbm(zu*.42)*.7+n21(vec2(zu.x*3.1,zu.y*.27))*.3;diffuseColor.rgb*=mix(vec3(.66,.63,.58),vec3(1.07),smoothstep(.3,.68,so));}
if(ly>9.5&&ly<10.5){float rk=hh(floor(vW.xz*.31));vec3 rc=rk<.5?vec3(.74,.7,.64):rk<.72?vec3(.58,.57,.55):rk<.86?vec3(.7,.5,.39):vec3(.92,.9,.86);diffuseColor.rgb*=rc*(.72+.5*fbm(vT*1.9+rk*40.));}\n`;
function cityMaterial(opts = {}, kind = '') { // kind: clean (looked-after buildings) or indoor
  const pbr = PBR, m = new (pbr ? THREE.MeshStandardMaterial : THREE.MeshLambertMaterial)({ vertexColors: true, ...(pbr ? { roughness: 1, metalness: 1, envMapIntensity: .28 } : {}), ...opts });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLite: U.lite, uTime: U.time, uNight: U.night, uSky: U.sky, uTop: U.top, uHor: U.hor, uSd: U.sd, uSc: U.sc, uAtlas: U.atlas, uRel: U.rel, uPh: PH });
    s.vertexShader = 'uniform float uTime;attribute float layer;varying float vLay;varying vec2 vT;varying vec3 vW;varying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay=layer;vT=uv;vW=(modelMatrix*vec4(position,1.)).xyz;vH=vW.y;if(layer>29.5&&layer<31.5)transformed.xz+=vec2(sin(uTime*1.5+position.y*1.7+position.x),cos(uTime*1.2+position.z*1.9))*.05;');
    s.fragmentShader = `precision highp sampler2DArray;uniform sampler2DArray uAtlas;uniform float uNight;uniform float uLite;uniform vec3 uSky;varying float vLay;varying vec2 vT;varying vec3 vW;varying float vH;float gMask;${pbr ? 'uniform sampler2DArray uRel;vec4 rel;' : ''}\nfloat h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n` + HH + NOISE + PHGL + SKYREF + s.fragmentShader
      .replace('#include <map_fragment>', 'float ly=floor(vLay+.5),la=ly;if(ly>.5&&ly<3.5&&h21(floor(vT)+floor(vW.xz*.04)*3.+ly)>.52)la=ly+35.;vec4 tx=texture(uAtlas,vec3(vT,la));gMask=tx.a;vec3 gRoom=vec3(1.);if(ly>29.5&&ly<31.5){if(tx.a<.38)discard;gMask=0.;}\n' + INNER + (kind ? 'if(ly<.5)tx.rgb=vec3(.97);' : '') + (pbr ? 'rel=texture(uRel,vec3(vT,la));' + (kind ? 'if(ly<.5)rel=vec4(.5,.5,.55,0.);' : AGE) : '') + 'diffuseColor.rgb*=tx.rgb;' + (kind === 'indoor' ? 'diffuseColor.rgb*=mix(.74,1.,smoothstep(-.05,.45,vH))*mix(1.,.86,smoothstep(2.6,3.3,vH));if(ly<-.5)' : kind ? 'if(ly<29.5||ly>31.5)' : WALLPH + 'if(ly<29.5||ly>31.5)') + '{float gd=1.-smoothstep(.05,uLite<.5?.9+.9*n21(vW.xz*.7+vT*2.):1.3,vH);diffuseColor.rgb*=mix(vec3(1.),vec3(.6,.51,.4),gd*' + (kind ? '.25' : '.62') + ');}totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.6,.28)*uNight*exp(-max(vH,0.)*.17)*(ly<.5?.06:.17)*step(-14000.,vW.x);if(ly>.5&&ly<26.5&&vT.y<1.)diffuseColor.rgb*=mix(.62,1.,smoothstep(0.,.55,vT.y));if(ly>.5&&ly<3.5)diffuseColor.rgb*=1.-.3*smoothstep(.84,.97,fract(vT.y))*step(fract(vT.y),.968);' + (pbr ? '' : 'if(uLite<.5&&ly<11.5&&gMask<.5){float st=smoothstep(.5,.9,n21(vec2(vT.x*9.+vW.x,vT.y*.35)));diffuseColor.rgb*=1.-st*.13;diffuseColor.rgb*=.93+.14*n21(vT*1.7+vW.xz);}') + 'if(gIn>0.)diffuseColor.rgb=mix(diffuseColor.rgb,gRoom*.42,gIn);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=rel.b;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=rel.a*.6;').replace('#include <normal_fragment_maps>', pbr ? RELIEF : '#include <normal_fragment_maps>')
      .replace('#include <emissivemap_fragment>', `bool shop=ly>${L.shops - .5}&&ly<${L.lamp - .5};vec2 ce=floor(vT)+floor(vW.xz*.05)*7.+ly;float rn=h21(ce);
        if(shop)totalEmissiveRadiance+=tx.rgb*gMask*uNight*(vT.y>.6?1.9:1.3)*(1.25-.75*dot(tx.rgb,vec3(.33)));
        else if(ly>${L.lamp - .5}&&ly<${L.lamp + .5})totalEmissiveRadiance+=diffuseColor.rgb*(.15+7.*uNight);
        else totalEmissiveRadiance+=gRoom*gMask*uNight*step(rn,.46)*mix(vec3(1.,.66,.3),vec3(.75,.9,1.),step(.3,fract(rn*17.)))*(.35+.8*fract(rn*31.));`)
      .replace('#include <opaque_fragment>', `if(uLite<.5&&!shop&&ly<26.5){vec3 vd=normalize(vViewPosition);float fr=pow(1.-max(dot(vd,normal),0.),2.);if(gMask>.02){vec2 pn=h21(floor(vT*vec2(4.,2.))+ly)*vec2(.05,.03)-vec2(.025,.015);vec3 wn=inverseTransformDirection(normal,viewMatrix),wr=reflect(inverseTransformDirection(-vd,viewMatrix),normalize(wn+vec3(pn.x,pn.y,-pn.x)));float tw=(ly>3.5&&ly<5.5)?.34:.14;outgoingLight=mix(outgoingLight,skyRef(wr),gMask*(tw+.62*fr)*(1.-.6*uNight));}}
        #include <opaque_fragment>`);
  };
  if (kind) m.customProgramCacheKey = () => 'city-' + kind + TOUCH;
  return m;
}

// Canvas text panel, used for real signs
function textTex(w, h, draw) { const c = document.createElement('canvas'), k = DEV.lv < 2 && w * h > 9e4 ? DEV.lv ? .7 : .5 : 1; c.width = w * k; c.height = h * k; const g = c.getContext('2d'); if (k < 1) g.scale(k, k); draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LITE ? 2 : 12; if (TOUCH) t.onUpdate = () => { if (!t.userData.live) c.width = c.height = 1; }; return t; }
const signMats = [];
function panel(w, h, tex, glow = .9) { const m = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0 }); m.userData.glow = glow; signMats.push(m); return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); }
