// Islamabad data: the sector grid, avenues, chowks and hills. Loaded before world.js, which turns the lists into roads and areas.
// Sector grid, avenue names and landmark positions were read from OpenStreetMap (© OpenStreetMap contributors) and Wikipedia's
// list of sectors, then squared up: every sector is 396 m here (about 2 km in life) and the grid is turned 12 degrees so that it
// lines up with the game's own street grid. Roads marked "Sector Road" are real sector edges whose real names were not checked.
const ISB = { U: 17028, V: -2112, S: 396, ROWS: 'ABCDEFGHI', sec: {}, extra: [], lake: [], apt: { x: 6150, z: -9000 } };
// local axes: lu runs along the avenues' cross direction (north-east), lv runs from the hills down to Rawalpindi (south-east).
// lu = 0 is Faisal Avenue, lv = 0 is Jinnah Avenue.
const isbXZ = (lu, lv) => { const u = lu + ISB.U, v = lv + ISB.V, k = Math.SQRT1_2; return [(u + v) * k, (v - u) * k]; };
const isbLoc = (x, z) => { const k = Math.SQRT1_2; return [(x - z) * k - ISB.U, (x + z) * k - ISB.V]; };
const isbIn = (x, z) => { if (z > -5700) return false; const [a, b] = isbLoc(x, z); return a > -7600 && a < 3600 && b > -4600 && b < 3500; };

// row letter: "number style" pairs. Styles as in data.js plus u campus or offices, g green
const SECTORS_RAW = { A: '17v 18r', B: '17v 18v', C: '13r 14r 15v 16r 17v 18r', D: '10g 11r 12p 13r 14r 15r 16v 17v 18v', E: '7p 8h 9h 10g 11a 12v 13r 14r 15r 16v 17v 18v', F: '5u 6p 7p 8p 9g 10p 11p 12r 13r 14v 15v 16v 17v 18v', G: '4p 5u 6h 7h 8h 9h 10h 11a 12k 13a 14v 15v 16v 17v 18v', H: '8u 9u 10u 11r 12u 13k 14r 15v 16u 17v 18v', I: '8h 9i 10i 11i 12v 13r 14h 15v 16v 17i 18r' };
const MARKAZ_RAW = { 'F-6': 'Super Market', 'F-7': 'Jinnah Super', 'F-8': 'Ayub Market', 'F-10': 'F-10 Markaz', 'F-11': 'F-11 Markaz', 'G-6': 'Melody Market', 'G-7': 'Sitara Market', 'G-8': 'G-8 Markaz', 'G-9': 'Karachi Company', 'G-10': 'G-10 Markaz', 'G-11': 'G-11 Markaz', 'G-13': 'G-13 Markaz', 'I-8': 'I-8 Markaz', 'I-9': 'I-9 Markaz', 'I-10': 'I-10 Markaz', 'I-11': 'Fruit and Vegetable Market', 'E-11': 'E-11 Markaz', 'D-12': 'D-12 Markaz', 'I-14': 'I-14 Markaz', 'B-17': 'B-17 Markaz' };
{
  const S = ISB.S;
  for (const row in SECTORS_RAW) for (const q of SECTORS_RAW[row].split(' ')) { const n = parseInt(q), st = q.at(-1), r = ISB.ROWS.indexOf(row), id = row + '-' + n, half = n === 5, lu = half ? 924 : (7.5 - n) * S, lv = (r - 5.5) * S, [x, z] = isbXZ(lu, lv), a = { name: id, x, z, st, district: 'Islamabad', isb: 1, lu, lv }; ISB.sec[id] = a; if (MARKAZ_RAW[id]) { const m = MARKAZ_RAW[id]; a.mk = { name: m.includes(id) ? m : `${m}, ${id}`, x, z, st: 'c', district: 'Islamabad', isb: 1, p: a, lu, lv }; } }
  const f9 = ISB.sec['F-9']; f9.sub = 'Fatima Jinnah Park';
  ISB.blue = { name: 'Blue Area', st: 't', district: 'Islamabad', isb: 1, lu: 200, lv: 66 }; [ISB.blue.x, ISB.blue.z] = isbXZ(200, 66);
  for (const q of 'Shakarparian,450,700,g|Rose and Jasmine Garden,760,480,g|Red Zone,1122,-100,g|Saidpur Village,620,-510,k|Nurpur Shahan,1400,-190,k|Quaid-i-Azam University,1850,-60,u|Bhara Kahu,2150,420,k|Bani Gala,1780,1180,p|Rawal Lake,1180,800,g|Chak Shahzad,1040,1520,v|Faizabad,70,1330,c|Khanna Pul,330,1760,k|Ghauri Town,620,2080,v|Gulberg Greens,680,2480,v|Koral,260,2420,k|Satellite Town,-330,1500,h,R|Raja Bazaar,-760,1900,o,R|Rawalpindi Saddar,-700,2330,c,R|Chaklala,-130,1960,p,R|Westridge,-1330,1900,h,R|Pirwadhai,-1000,1430,k,R|Bahria Town Rawalpindi,-130,2850,p,R|DHA Islamabad Phase 2,480,2960,p'.split('|')) { const [name, a, b, st, R] = q.split(','), [x, z] = isbXZ(+a, +b); ISB.extra.push({ name, x, z, st, lu: +a, lv: +b, district: R ? 'Rawalpindi' : 'Islamabad', isb: 1 }); }
  ISB.air = { name: 'Islamabad International Airport', x: ISB.apt.x, z: ISB.apt.z, st: 'x', district: 'Islamabad', isb: 1, lu: 0, lv: 0 }; [ISB.air.lu, ISB.air.lv] = isbLoc(ISB.apt.x, ISB.apt.z); ISB.extra.push(ISB.air);
  const [hx, hz] = isbXZ(-300, -1350); ISB.hills = { name: 'Margalla Hills', x: hx, z: hz, st: 'm', district: 'Islamabad', isb: 1, lu: -300, lv: -1350 };
  // Rawal Lake, traced from the map
  ISB.px = (x, y) => { const a = x - 455, b = y - 735; return [(a * .85 - b * .53) * 1.65, (a * .53 + b * .85) * 1.65]; };
  ISB.lake = [[1215, 610], [1275, 650], [1300, 690], [1360, 640], [1430, 610], [1520, 590], [1525, 690], [1450, 760], [1425, 900], [1290, 962], [1175, 962], [1135, 880], [1125, 800], [1110, 700], [1160, 640]].map(p => isbXZ(...ISB.px(...p)));
}
const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
{ const xs = ISB.lake.map(p => p[0]), zs = ISB.lake.map(p => p[1]); ISB.lbox = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; }
const inLake = (x, z) => x > ISB.lbox[0] && x < ISB.lbox[1] && z > ISB.lbox[2] && z < ISB.lbox[3] && inPoly(ISB.lake, x, z);

/* ---------- avenues, in local axes ---------- */
const ISB_ROADS = `Jinnah Avenue|3|1056,0;-792,0
Nazimuddin Road|2|-792,0;-4356,0
Srinagar Highway|3|1584,396;-4356,396
Khayaban-e-Iqbal, Margalla Road|2|1056,-396;-4356,-396
Margalla Avenue|2|396,-792;-4356,-792
Margalla Expressway|2|-1584,-1188;-4356,-1188
Sector Road B/C|1|-3564,-1584;-4356,-1584
Sector Road A/B|1|-3564,-1980;-4356,-1980
Ibn-e-Sina Road|1|1056,132;-1584,132
Khayaban-e-Johar|2|0,792;-4356,792
IJP Road|3|0,1188;-4356,1188
Constitution Avenue|3|1056,-396;1056,396
Ataturk Avenue|2|792,-396;792,396
7th Avenue|3|396,-480;396,396
Faisal Avenue|3|0,-860;0,396
Islamabad Expressway|3|0,396;0,1188;170,1700;250,2420;210,3200
9th Avenue (Agha Shahi)|3|-396,-396;-396,1188
10th Avenue|2|-792,-396;-792,1188
11th Avenue (Ahmed Faraz)|2|-1188,-792;-1188,1188
NUST Link Road|2|-1584,-1188;-1584,1188
Golra Road|2|-2376,-1188;-2376,1188
Sector Road 12/13|1|-1980,-1188;-1980,1188
Sector Road 14/15|1|-2772,-1188;-2772,1188
Sector Road 15/16|2|-3168,-1188;-3168,1188
Sector Road 16/17|1|-3564,-2376;-3564,1188
Sector Road 17/18|1|-3960,-2376;-3960,1188
Sector Road 18|1|-4356,-2376;-4356,1188
Grand Trunk Road (N-5)|3|-4356,-900;-3700,-300;-3168,396;-2660,1188;-2180,1760;-1330,2180;-700,2330
Murree Road|2|2700,640;@1536,420;@1390,535;@1250,588;@1120,615;@1066,690;@1082,800;@1108,900;@1105,1000;@1040,1090;@940,1160;@880,1270;0,1188
Murree Road Rawalpindi|2|0,1188;-330,1560;-560,1900;-700,2330;-760,2700
The Mall Rawalpindi|2|-700,2330;-250,2390;250,2420
Park Road Chak Shahzad|2|@1105,1000;980,1200;1060,1520;760,1880;190,1880
Bani Gala Road|1|980,1200;1420,1260;1780,1180
Nurpur Road|2|1056,-396;1400,-190;1850,-60;1790,503
Ispahani Road|1|1056,198;1584,198
Garden Avenue|1|396,396;430,560;330,700;150,760;0,792
Shakarparian Road|1|430,560;620,560;720,760;@1040,1090
School Road F-6|1|396,-198;792,-198
Bhittai Road F-7|1|0,-198;396,-198
Kaghan Road F-8|1|-396,-198;0,-198
Sumbal Road F-10|1|-1188,-198;-792,-198
Bilal Road F-11|1|-1584,-198;-1188,-198
Saddar Road G-6|1|396,198;792,198
Rohtas Road G-7|1|0,198;396,198
Chaman Road G-8|1|-396,198;0,198
Neelum Road G-9|1|-792,198;-396,198
Sawan Road G-10|1|-1188,198;-792,198
Sachal Sarmast Road G-11|1|-1584,198;-1188,198
Faiz Ahmed Faiz Road H-8|1|-396,594;0,594
Pitras Bukhari Road H-8|1|-198,396;-198,792
Tipu Sultan Road I-8|1|-396,990;0,990
Potohar Road|1|-1188,990;-396,990
Bahria Avenue|2|210,3200;-130,2850;-760,2700
DHA Boulevard|1|250,2420;480,2960;210,3200`.split('\n').map(l => { const [n, c, ps] = l.split('|'); return [n, +c, ps.split(';').map(p => p[0] === '@' ? isbXZ(...ISB.px(...p.slice(1).split(',').map(Number))) : isbXZ(...p.split(',').map(Number)))]; });
{ const w = isbXZ(-4356, 396); // the long road from the M-9 and the airport road
  ISB_ROADS.push(['Karachi–Islamabad Motorway', 3, [project(25.0700, 67.5200), [10450, -4700], [10300, -5700], [9100, -6900], [7700, -7900], [6900, -8900], [7050, -9700], w]], ['Islamabad Airport Road', 2, [[6900, -8900], [6560, -8960], [6290, -9000]]]); }
const ISB_SPOTS = 'Zero Point,0,396|D-Chowk,1056,0|Peshawar Mor,-396,396|Faizabad Interchange,0,1188|Aabpara Chowk,560,396|Faisal Chowk,0,-396|Centaurus Chowk,0,0|26 Number Chungi,-3168,396|Golra Mor,-2376,396|Serena Chowk,792,396|I-8 Interchange,0,792|Pirwadhai Mor,-1188,1188|Khanna Pul Chowk,170,1700|Koral Chowk,250,2420|G-9 Chowk,-792,198|G-11 Chowk,-1188,396|F-10 Roundabout,-792,-198|Kashmir Chowk,1056,396|Zoo Chowk,396,-396|Saddar Chowk,-700,2330'.split('|').map(q => { const [name, a, b] = q.split(','), [x, z] = isbXZ(+a, +b); return { name, x, z, st: undefined, district: '', isb: 1 }; });

/* ---------- which place is this ---------- */
function isbArea(x, z) {
  if (!isbIn(x, z)) return null; const [lu, lv] = isbLoc(x, z), S = ISB.S;
  if (Math.abs(x - (ISB.apt.x - 200)) < 520 && Math.abs(z - ISB.apt.z) < 820) return { a: ISB.air, d: 0 };
  if (lv < isbFoot(lu) && lv > -4400 && lu > -3400 && lu < 2500) return { a: ISB.hills, d: 0 };
  if (lv > 0 && lv < 132 && lu > -396 && lu < 792) return { a: ISB.blue, d: 0 };
  const r = Math.floor(lv / S) + 6, n = 7 - Math.floor(lu / S);
  if (r >= 0 && r < 9 && !(n === 5 && lu > 1056)) { const a = ISB.sec[ISB.ROWS[r] + '-' + n]; if (a) { const p = lu - (7 - n) * S, q = lv - (r - 6) * S; return { a: a.mk && p > 132 && p < 264 && q > 132 && q < 264 ? a.mk : a, d: Math.hypot(lu - a.lu, lv - a.lv) * .8 }; } }
  let b = null, m = 1e18; for (const a of ISB.extra) { const d = (a.x - x) ** 2 + (a.z - z) ** 2; if (d < m) { m = d; b = a; } } m = Math.sqrt(m); return { a: b, d: m < 340 ? m : m + 200 };
}
// F-7/3 and so on: 1 south-west, 2 north-west, 3 north-east, 4 south-east on this grid, as on the real one
function isbSub(a, x, z) { const s = a.p || a; if (!ISB.sec[s.name] || s.sub || s.name.endsWith('-5')) return s.sub ? `${s.name}, ${s.sub}` : s.name; const [lu, lv] = isbLoc(x, z), e = lu > s.lu, d = lv > s.lv; return `${s.name}/${d ? e ? 4 : 1 : e ? 3 : 2}`; }
const cityAt = (x, z) => isbIn(x, z) && (([a, b]) => a > -5000 || b < 900)(isbLoc(x, z)) ? 'Islamabad' : 'Karachi';

/* ---------- Margalla Hills: a height grid shared by the mesh, the feet and the wheels ---------- */
const FOOT = [[-3500, -2500], [-2900, -2420], [-2500, -1900], [-2340, -1330], [-1560, -1290], [-1200, -900], [-160, -870], [-150, -1090], [150, -1090], [160, -870], [396, -870], [520, -640], [1000, -600], [1400, -430], [2500, -330]];
function isbFoot(lu) { if (lu <= FOOT[0][0]) return FOOT[0][1]; for (let i = 1; i < FOOT.length; i++) if (lu < FOOT[i][0]) { const [a, b] = FOOT[i - 1], [c, d] = FOOT[i], t = (lu - a) / (c - a); return b + (d - b) * t; } return FOOT.at(-1)[1]; }
const HROAD_RAW = [[396, -470, 0], [430, -590, 0], [530, -720, 16], [650, -770, 34], [600, -850, 50], [440, -850, 72], [330, -900, 90], [370, -985, 106], [480, -1010, 118], [600, -1070, 130], [700, -1180, 150], [600, -1280, 172], [440, -1330, 196], [330, -1330, 204]];
const HG = { d: 20, u0: -3500, v0: -4000, nu: 301, nv: 184, h: null, road: [] };
function buildHeights() {
  const { d, u0, v0, nu, nv } = HG, H = HG.h = new Float32Array(nu * nv), sm = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, hs = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); }, ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = sm(x - i), g = sm(y - j); return (hs(i, j) * (1 - f) + hs(i + 1, j) * f) * (1 - g) + (hs(i, j + 1) * (1 - f) + hs(i + 1, j + 1) * f) * g; };
  const cur = new THREE.CatmullRomCurve3(HROAD_RAW.map(p => new THREE.Vector3(...p)), false, 'centripetal'), R = HG.road = cur.getSpacedPoints(300).map(p => [p.x, p.y, Math.max(0, p.z)]);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = u0 + i * d, v = v0 + j * d, e = isbFoot(u) - v; if (e <= 0) continue; const rid = 1 - Math.abs(ns(u / 340 + 3, v / 230) * 2 - 1), big = ns(u / 900, v / 700 + 9), end = sm((u + 3480) / 600) * sm((2480 - u) / 700) * sm((v + 3990) / 900);
    let h = (sm(e / 460) * (52 + 105 * rid * (.5 + big)) + sm((e - 420) / 900) * (90 + 90 * big) + ns(u / 90, v / 90) * 16 * sm(e / 120)) * end;
    if (u > 200 && u < 880 && v > -1500 && v < -420) { let m = 1e9, y = 0; for (const p of R) { const q = (p[0] - u) ** 2 + (p[1] - v) ** 2; if (q < m) { m = q; y = p[2]; } } m = Math.sqrt(m); for (const [a, b, c, r] of [[500, -1040, 118, 34], [320, -1345, 204, 40]]) { const q = Math.max(0, Math.hypot(u - a, v - b) - r); if (q < m) { m = q; y = c; } } h = y + (h - y) * sm((m - 20) / 60); }
    H[j * nu + i] = h; }
}
// height of the hills at a world point, on the same triangles that are drawn
function hillH(x, z) {
  const [lu, lv] = isbLoc(x, z), { d, u0, v0, nu, nv, h: H } = HG, a = (lu - u0) / d, b = (lv - v0) / d; if (!H || a < 0 || b < 0 || a >= nu - 1 || b >= nv - 1) return 0;
  const i = a | 0, j = b | 0, f = a - i, g = b - j, k = j * nu + i, p = H[k], q = H[k + 1], r = H[k + nu], s = H[k + nu + 1]; return f + g < 1 ? p + (q - p) * f + (r - p) * g : s + (r - s) * (1 - f) + (q - s) * (1 - g);
}
