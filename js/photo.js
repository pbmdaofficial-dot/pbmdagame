// Photo textures (CC0, Poly Haven and ambientCG): asphalt, paving, grass, ground, plaster, worn wall, brick and bark.
// They are evened out to a middle grey, so a shader can multiply them over any paint colour.
const PHOTO = ['asphalt', 'paving', 'grass', 'ground', 'plaster', 'worn', 'brick', 'bark'], PHOTO_FILES = [...PHOTO.map(n => n + '.jpg'), 'leaf.jpg', 'leafmask.png'], PHOTO_IMG = {}, PH = { value: null };
const photosReady = Promise.race([Promise.all(PHOTO_FILES.map(f => new Promise(done => { const i = new Image(); i.onload = () => { PHOTO_IMG[f.split('.')[0]] = i; done(); }; i.onerror = done; i.src = window.__TEX?.[f] || 'tex/' + f + VQ; }))), new Promise(r => setTimeout(r, 12000))]);
function photoArray(aniso) {
  const S = LITE ? 256 : TOUCH || !PBR ? 512 : 1024, d = new Uint8Array(S * S * 4 * PHOTO.length).fill(128), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true });
  PHOTO.forEach((n, k) => { const i = PHOTO_IMG[n]; if (!i) return; g.drawImage(i, 0, 0, S, S); d.set(g.getImageData(0, 0, S, S).data, k * S * S * 4); });
  const t = new THREE.DataArrayTexture(d, S, S, PHOTO.length); t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; for (const k in PHOTO_IMG) if (PHOTO.includes(k)) delete PHOTO_IMG[k]; return PH.value = t;
}
// ph(): one photo layer as a multiplier around 1. ph2(): the same at two sizes and angles, so the tiling does not show
const PHGL = `precision highp sampler2DArray;uniform sampler2DArray uPh;vec3 ph(float l,vec2 u){vec3 c=texture(uPh,vec3(u,l)).rgb*2.;return c*c*(.35+.65*c)/1.06;}vec3 ph2(float l,vec2 u,float k){return mix(ph(l,u),ph(l,mat2(.8,.6,-.6,.8)*u*.37+.3),k);}\n`;
