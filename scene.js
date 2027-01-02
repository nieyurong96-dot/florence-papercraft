// scene.js — Expanded 480m Florence (Ponte Vecchio <-> Piazza della Signoria) interactive pop-up world
// Features:
// - Real 480m OpenStreetMap street/river/building geometry connecting Ponte Vecchio, Uffizi & Piazza della Signoria
// - Hand-built Ponte Vecchio (12 botteghe + Cellini loggia + Corridoio Vasariano), Palazzo Vecchio + Torre di Arnolfo,
//   Loggia dei Lanzi, and Fountain of Neptune
// - Authentic Florentine white-marble street signs (targhe stradali) on every street
// - Clip-free inward origami folding animation (zero neighbor/ground interpenetration)
// - WASD 360° camera rotation & pitch tilt + Arrow-key strict street-only walking (never enters buildings)
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { CanonViolinGuitarPlayer, FlorenceAmbience } from './florence-audio.js?v=54';
import { createHarness, MOODS } from './harness.js?v=21';
import {
  PAL, CHARACTER_ROSTER, createMaterialPool, buildOrigamiHouse, createTreeLibrary, createStreetLampLibrary,
  buildCharacterDoll, buildPonteVecchio, buildPalazzoVecchio,
  buildLoggiaDeiLanzi, buildNeptuneFountain, buildCosimoStatue, buildStreetSign, buildDirectionSign,
  buildRiversideCafe, buildRiversideParapet, buildArnoBoat, buildTrattoriaStorefront, buildNpcDoll,
  addSnowCap,
} from './florence-kit.js?v=55';

if (new URLSearchParams(location.search).has('shot')) document.body.classList.add('shot-mode');
const DATA = await fetch('./data/florence-scene.json?v=10').then((r) => r.json());
const S = 0.45; // 1 real metre -> 0.45 world units (480m -> 216 units)
const toXZ = ([x, y]) => [x * S, -y * S];

// Real OSM Ponte Vecchio endpoints (480m plot centered between Ponte Vecchio & Piazza della Signoria)
const PV_SOUTH = [-68.73, 61.68];
const PV_NORTH = [-47.19, 21.40];
const PV_CENTER = [(PV_SOUTH[0] + PV_NORTH[0]) / 2, (PV_SOUTH[1] + PV_NORTH[1]) / 2];
const PV_DX = PV_NORTH[0] - PV_SOUTH[0];
const PV_DZ = PV_NORTH[1] - PV_SOUTH[1];
const PV_SPAN = Math.hypot(PV_DX, PV_DZ);
const PV_YAW = Math.atan2(-PV_DX, -PV_DZ);

const HERO_START = [-71.0, 66.2];       // Oltrarno south approach to Ponte Vecchio
const SIGNORIA_SPOT = [32.5, -34.0];    // Open center of Piazza della Signoria
const CAFE_ORIGIN = [-69.23, 5.98];     // Real OSM facade midpoint of w495057083 (22 Lungarno degli Acciaiuoli)
const CAFE_YAW = Math.atan2(-0.405, 0.914); // Local +z faces Arno River, local +x faces Ponte Vecchio!
const cafeCos = Math.cos(CAFE_YAW), cafeSin = Math.sin(CAFE_YAW);
const cafeWorld = (lx, lz) => [
  CAFE_ORIGIN[0] + lx * cafeCos + lz * cafeSin,
  CAFE_ORIGIN[1] - lx * cafeSin + lz * cafeCos,
];
const CAFE_SPOT = cafeWorld(0.6, 3.25);

// Continuous real-street scenic route: Ponte Vecchio North -> Via Por Santa Maria -> Via Vacchereccia -> Piazza della Signoria
const SCENIC_ROUTE = [
  PV_NORTH,
  [-41.5, 10.5],
  [-33.5, -4.5],
  [-23.5, -21.2],
  [-13.4, -38.0],
  [0.5, -33.8],
  [14.1, -29.8],
  SIGNORIA_SPOT,
];
// Continuous riverside dashed route: Ponte Vecchio North -> Lungarno degli Acciaiuoli -> Riverside Café
const CAFE_ROUTE = [
  PV_NORTH,
  [-49.5, 19.6],
  [-52.5, 17.6],
  [-57.5, 14.9],
  [-62.5, 12.2],
  CAFE_SPOT,
];

function distToPolyline(x, z, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}
const onScenicPromenade = (x, z, halfW = 1.45) =>
  distToPolyline(x, z, SCENIC_ROUTE) <= halfW || distToPolyline(x, z, CAFE_ROUTE) <= halfW;

const FLORENCE_MOODS = {
  ...MOODS,
  // Balanced Golden-Hour Florence Sunset: built on the clean Daylight base, slightly richer warm golden sunlight,
  // gentle directional long shadows, and flowing sunlit Arno River shimmer.
  sunset: {
    key: '#ffb868', ki: 3.75, dir: [-0.91, 0.36, 0.35],
    fill: '#dec6be', fi: 0.80,
    sky: '#ffdeba', skyG: '#a6856c', si: 0.48,
    leak: '#b46234', glow: 0.50, lamp: 1.9,
    post: {
      exposure: 1.00, tint: [1.04, 0.99, 0.94], saturation: 1.09,
      haze: '#e5c69e', hazeStart: 46, hazeEnd: 122, hazeAmount: 0.24,
      vignette: 0.06, vignetteColor: '#42291c', shadowTint: '#78626e',
    },
  },
  snow: {
    // Northern Heavy-Snow Florence Winter: crisp luminous silver-blue sky, soft periwinkle powder shadows,
    // cozy warm amber windows & glowing Florentine streetlamps against thick fallen snow!
    key: '#eef5ff', ki: 3.05, dir: [-0.72, 0.84, 0.56],
    fill: '#c2d6ec', fi: 1.06,
    sky: '#e8f1fb', skyG: '#b8c8da', si: 0.66,
    leak: '#7c96b8', glow: 0.65, lamp: 2.5,
    post: {
      exposure: 1.02, tint: [0.95, 0.99, 1.06], saturation: 0.92,
      haze: '#dbe6f2', hazeStart: 36, hazeEnd: 108, hazeAmount: 0.34,
      vignette: 0.06, vignetteColor: '#3a4f68', shadowTint: '#7a94b8',
    },
  },
  golden: {
    ...MOODS.golden,
    leak: '#8c4c28',
    post: { ...MOODS.golden.post, haze: '#e0c69c' },
  },
};

const isMobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) <= 720;
const H = createHarness({
  bounds: { x0: -120, x1: 120, z0: -120, z1: 120 },
  ground: PAL.groundLight,
  stock: PAL.page,
  heroHeight: 2.35,
  walk: { step: 0.75, radius: 0.25 },
  walkSpeed: 3.1,
  lockCenter: true,
  mobile: isMobile,
  view: { yaw: -165, pitch: 34, dist: isMobile ? 48 : 44, fov: 27, closer: 1.22, target: [SIGNORIA_SPOT[0], 1.22, SIGNORIA_SPOT[1]], follow: [0, 0] },
  walkArea: { x0: -102, x1: 102, z0: -102, z1: 102 },
  subject: SIGNORIA_SPOT,
  focus: [SIGNORIA_SPOT[0], 1.22, SIGNORIA_SPOT[1]],
  light: {
    key: '#ffe2be', keyIntensity: 3.1, keyDir: [-0.76, 0.96, 0.54],
    fill: '#efe0ca', fillIntensity: 0.95,
    sky: '#fff3e0', ground: '#baa280', leak: PAL.leak,
    shadowExtent: isMobile ? 40 : 46, distance: 105, mapSize: isMobile ? 1536 : 2048,
  },
  lens: {
    haze: '#e0d2b8', hazeStart: 44, hazeEnd: 112, hazeAmount: 0.22,
    focusBand: 0.44, ramp: 0.34, maxBlur: 10, greenDesat: 0.2,
  },
  moods: FLORENCE_MOODS,
  mood: 'snow',
  play: true,
  roam: true,
  autoOpen: false,
  crossTurn: 32,
});

const { walk, flags } = H;
const rnd = P2.rng(404);
const revealItems = [];
let bridgeHandle = null;
let foldBackEnabled = false;
let currentMood = 'snow', targetMood = 'snow', moodBlend = 1;
const arnoBoats = [];
const arnoPts = (DATA.water && DATA.water[0] && DATA.water[0][0]) ? DATA.water[0][0].map(toXZ) : [];
const distToArno = (x, z) => {
  if (!arnoPts.length) return 999;
  if (pointInPoly(x, z, arnoPts)) return 0;
  return distToPolyEdges(x, z, arnoPts);
};

// Skip raw OSM sub-parts of hand-built landmarks (Ponte Vecchio, Corridoio Vasariano, Palazzo Vecchio, Torre di Arnolfo, Loggia dei Lanzi, Uffizi)
function isHandBuiltOverride(b) {
  const id = String(b.id || '');
  const n = String(b.n || '');
  if (id === 'w1570365121' || id.startsWith('r2302812.')) return true;
  if (id.startsWith('r21744598') || id.startsWith('r21744599') || id.startsWith('r21744600') || id === 'r21744601') return true;
  if (id === 'w361442652' || id === 'w361442653' || id === 'r1461712' || id === 'w43284457' || id === 'w477279033') return true;
  if (/palazzo vecchio|torre di arnolfo|loggia dei lanzi|corridoio vasariano|galleria degli uffizi/i.test(n)) return true;
  if ((b.min || 0) > 2) return true;
  return false;
}

// ---- Geometry Helpers for Strict Street-Only Collision & Building Exclusion ----------------------------
function makePolyRecord(pts) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const [x, z] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return { pts, minX, maxX, minZ, maxZ };
}

function pointInPoly(x, z, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], zi = pts[i][1], xj = pts[j][0], zj = pts[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function distToPolyEdges(x, z, pts) {
  let best = Infinity;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const ax = pts[j][0], az = pts[j][1], bx = pts[i][0], bz = pts[i][1];
    const dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
    if (d < best) best = d;
  }
  return best;
}

function inPolyWithMargin(x, z, rec, margin) {
  if (x < rec.minX - margin || x > rec.maxX + margin || z < rec.minZ - margin || z > rec.maxZ + margin) return false;
  if (pointInPoly(x, z, rec.pts)) return true;
  return margin > 0 && distToPolyEdges(x, z, rec.pts) < margin;
}

// Building exclusion polygons (include ALL real buildings including Palazzo Vecchio & Loggia dei Lanzi, excluding only raw elevated/bridge parts)
const buildingPolys = [];
for (const b of DATA.buildings || []) {
  const id = String(b.id || '');
  if (id === 'w1570365121' || id.startsWith('r2302812.') || id.startsWith('r2174459') || id.startsWith('r2174460') || (b.min || 0) > 2) continue;
  if (!b.ring || b.ring.length < 3) continue;
  buildingPolys.push(makePolyRecord(b.ring.map(toXZ)));
}

const streetPolys = [];
for (const grp of ['roads', 'paths', 'walk']) {
  for (const item of DATA[grp] || []) {
    if (item && item[0] && item[0].length >= 3) streetPolys.push(makePolyRecord(item[0].map(toXZ)));
  }
}

const inAnyBuilding = (x, z, margin = 0.46) => buildingPolys.some((r) => inPolyWithMargin(x, z, r, margin));
const inAnyStreet = (x, z, margin = 0.36) => streetPolys.some((r) => inPolyWithMargin(x, z, r, margin));

let inRiver = () => false;
const pvDir = [PV_DX / PV_SPAN, PV_DZ / PV_SPAN];
const pvNorm = [-pvDir[1], pvDir[0]];

function onPonteVecchioCorridor(x, z, extraLen = 1.5, halfW = 3.8) {
  const rx = x - PV_CENTER[0], rz = z - PV_CENTER[1];
  const along = rx * pvDir[0] + rz * pvDir[1];
  const across = rx * pvNorm[0] + rz * pvNorm[1];
  return Math.abs(along) <= PV_SPAN / 2 + extraLen && Math.abs(across) <= halfW;
}

try {
// ---- 1. High-Res Printed Florence Map Ground (Ponte Vecchio + Arno + Piazza della Signoria) -----------
H.printGround(({ g, ppu, X, Z, rnd: grnd, washes, torn, water }) => {
  washes([PAL.groundLight, PAL.groundLight, PAL.groundDark, '#ebe2cb']);

  const tracePoly = (ring) => {
    g.beginPath();
    ring.forEach((pt, i) => {
      const [x, z] = toXZ(pt);
      if (i === 0) g.moveTo(X(x), Z(z)); else g.lineTo(X(x), Z(z));
    });
    g.closePath();
  };

  const drawPoly = (ring, fill, stroke = null, lw = 0.08) => {
    if (!ring || ring.length < 3) return;
    tracePoly(ring);
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw * ppu; g.stroke(); }
  };

  for (const lw of DATA.lawns || []) {
    if (lw.r && lw.r[0]) torn(lw.r[0].map(toXZ), '#b7c68b', 'rgba(246,238,218,0.6)');
  }

  // Real OSM Streets & Piazzas with clipped pietra forte limestone flagstone paving
  const drawPavedArea = (ring, baseCol, jointAlpha = 0.3, stepX = 1.8, stepZ = 1.2) => {
    if (!ring || ring.length < 3) return;
    g.save();
    tracePoly(ring);
    g.fillStyle = baseCol;
    g.fill();
    g.clip();
    g.strokeStyle = P2.rgba(PAL.pavingJoint, jointAlpha);
    g.lineWidth = 0.045 * ppu;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const pt of ring) {
      const [x, z] = toXZ(pt);
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (z < z0) z0 = z; if (z > z1) z1 = z;
    }
    let row = 0;
    for (let gz = Math.floor(z0 / stepZ) * stepZ; gz <= z1; gz += stepZ, row++) {
      g.beginPath(); g.moveTo(X(x0), Z(gz)); g.lineTo(X(x1), Z(gz)); g.stroke();
      const off = (row % 2) * stepX * 0.5;
      for (let gx = Math.floor(x0 / stepX) * stepX + off; gx <= x1; gx += stepX) {
        g.beginPath(); g.moveTo(X(gx), Z(gz)); g.lineTo(X(gx), Z(gz + stepZ)); g.stroke();
      }
    }
    g.restore();
    tracePoly(ring);
    g.strokeStyle = P2.rgba('#8f8168', 0.42);
    g.lineWidth = 0.07 * ppu;
    g.stroke();
  };

  for (const w of DATA.walk || []) if (w[0]) drawPavedArea(w[0], PAL.pavingWarm, 0.32, 1.7, 1.15);
  for (const p of DATA.paths || []) if (p[0]) drawPavedArea(p[0], PAL.paving, 0.26, 1.5, 1.05);
  for (const r of DATA.roads || []) if (r[0]) drawPavedArea(r[0], PAL.road, 0.24, 2.0, 1.35);

  // Golden pietra-forte scenic walkway highlights: Ponte Vecchio <-> Piazza della Signoria & Ponte Vecchio <-> Riverside Café
  const drawGuidedRoute = (pts) => {
    g.save();
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.strokeStyle = P2.rgba('#e9dcc2', 0.82);
    g.lineWidth = 2.6 * ppu;
    g.stroke();
    g.strokeStyle = P2.rgba('#92622e', 0.68);
    g.lineWidth = 0.34 * ppu;
    g.setLineDash([0.85 * ppu, 0.65 * ppu]);
    g.stroke();
    g.setLineDash([]);
    g.restore();
  };
  drawGuidedRoute(SCENIC_ROUTE);
  drawGuidedRoute(CAFE_ROUTE);

  // Arno River
  if (DATA.water && DATA.water[0] && DATA.water[0][0]) {
    const riverPts = DATA.water[0][0].map(toXZ);
    inRiver = water(riverPts, {
      colors: [PAL.water, PAL.waterDeep],
      rim: '#e5dac3',
      edge: 'cut',
      flow: -0.46,
      markColor: 'rgba(244,238,220,0.58)',
      density: 0.55,
    });
  }

  for (const q of DATA.quay || []) if (q[0]) drawPoly(q[0], '#dcd0b7', '#7f7058', 0.12);

  // Architectural Blueprint "Printed Twin" footprints under every building
  for (const b of DATA.buildings || []) {
    const id = String(b.id || '');
    if (id === 'w1570365121' || id.startsWith('r2302812.') || id.startsWith('r2174459') || id.startsWith('r2174460') || (b.min || 0) > 2) continue;
    if (!b.ring || b.ring.length < 3) continue;
    const pts = b.ring.map(toXZ);
    g.save();
    g.beginPath();
    pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
    g.closePath();
    g.fillStyle = P2.rgba('#d7c5a4', 0.62);
    g.fill();
    g.strokeStyle = P2.rgba(PAL.ink, 0.3);
    g.lineWidth = 0.08 * ppu;
    g.stroke();
    if (b.obb) {
      const [cx, cz] = toXZ(b.obb.c);
      const axX = b.obb.ax[0], axZ = -b.obb.ax[1];
      const hl = b.obb.L * S * 0.38;
      g.strokeStyle = P2.rgba(PAL.ink, 0.15);
      g.lineWidth = 0.05 * ppu;
      g.beginPath();
      g.moveTo(X(cx - axX * hl), Z(cz - axZ * hl));
      g.lineTo(X(cx + axX * hl), Z(cz + axZ * hl));
      g.stroke();
    }
    g.restore();
  }

  // Printed Twin blueprint for Ponte Vecchio across the Arno
  const [sx, sz] = PV_SOUTH, [nx, nz] = PV_NORTH;
  const hw = 4.2, px = pvNorm[0] * hw, pz = pvNorm[1] * hw;
  const pvPlan = [[sx - px, sz - pz], [sx + px, sz + pz], [nx + px, nz + pz], [nx - px, nz - pz]];
  g.beginPath();
  pvPlan.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
  g.closePath();
  g.fillStyle = P2.rgba('#e6d9bf', 0.85);
  g.fill();
  g.strokeStyle = P2.rgba(PAL.ink, 0.34);
  g.lineWidth = 0.08 * ppu;
  g.stroke();
}, { ppu: isMobile ? 10 : 14, seed: 31 });

// ---- 1b. Flowing Sunlit-Gold Arno River Layer (receives real shadows, fades in cleanly in Sunset mood) -
let arnoGoldMat = null;
let arnoGoldTex = null;
if (DATA.water && DATA.water[0] && DATA.water[0][0]) {
  const riverXZ = DATA.water[0][0].map(toXZ);
  const shape = new H.THREE.Shape();
  riverXZ.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)));
  shape.closePath();

  // Seamless-X flowing golden shimmer: warm olive-bronze banks -> luminous honey-gold central sun channel
  const rc = document.createElement('canvas');
  rc.width = 512; rc.height = 512;
  const rg = rc.getContext('2d');
  const gr = rg.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0.0, '#444232');
  gr.addColorStop(0.20, '#7c6238');
  gr.addColorStop(0.38, '#c6923c');
  gr.addColorStop(0.50, '#f5cc68');
  gr.addColorStop(0.62, '#c6923c');
  gr.addColorStop(0.80, '#7c6238');
  gr.addColorStop(1.0, '#444232');
  rg.fillStyle = gr;
  rg.fillRect(0, 0, 512, 512);
  // Seamless horizontal sunlit water ripples flowing along the Arno
  const sRnd = P2.rng(777);
  for (let i = 0; i < 460; i++) {
    const sx = sRnd() * 512;
    const band = (sRnd() + sRnd()) * 0.5;
    const sy = 56 + band * 400;
    const centerBias = 1 - Math.min(1, Math.abs(band - 0.5) * 2.2);
    const sw = 12 + sRnd() * (34 + 30 * centerBias);
    const sh = 1.4 + sRnd() * 2.6;
    const col = i % 4 === 0
      ? `rgba(255, 246, 198, ${(0.22 + 0.50 * centerBias).toFixed(2)})`
      : (i % 4 === 1
        ? `rgba(248, 206, 108, ${(0.18 + 0.40 * centerBias).toFixed(2)})`
        : `rgba(74, 56, 30, ${(0.18 + 0.22 * (1 - centerBias)).toFixed(2)})`);
    rg.fillStyle = col;
    rg.fillRect(sx, sy, sw, sh);
    if (sx + sw > 512) rg.fillRect(sx - 512, sy, sw, sh);
  }
  arnoGoldTex = new H.THREE.CanvasTexture(rc);
  arnoGoldTex.colorSpace = H.THREE.SRGBColorSpace;
  arnoGoldTex.wrapS = H.THREE.RepeatWrapping;
  arnoGoldTex.wrapT = H.THREE.ClampToEdgeWrapping;

  const geo = new H.THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i), wz = pos.getZ(i);
    const rx = wx - PV_CENTER[0], rz = wz - PV_CENTER[1];
    const along = (rx * pvNorm[0] + rz * pvNorm[1]) / 42;
    const across = 0.5 + (rx * pvDir[0] + rz * pvDir[1]) / 48;
    uv.setXY(i, along, Math.max(0.01, Math.min(0.99, across)));
  }
  uv.needsUpdate = true;

  arnoGoldMat = new H.THREE.MeshStandardMaterial({
    map: arnoGoldTex,
    emissiveMap: arnoGoldTex,
    emissive: new H.THREE.Color('#d89f3c'),
    emissiveIntensity: 0.28,
    roughness: 0.30,
    metalness: 0.14,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const arnoGoldMesh = new H.THREE.Mesh(geo, arnoGoldMat);
  arnoGoldMesh.position.y = 0.035;
  arnoGoldMesh.receiveShadow = true;
  arnoGoldMesh.renderOrder = 2;
  H.scene.add(arnoGoldMesh);
}

// ---- 1c. Northern Heavy Snowfall System (Snow Ground Blanket w/ Arno Cutout + 1,600 Falling Snowflakes!)
let snowGroundMat = null;
let snowGroundMesh = null;
let snowPoints = null;
let snowPointsMat = null;
let snowVel = null;
{
  // Full 240x240 ground snow blanket with the Arno River polygon cleanly punched out as a hole!
  const gShape = new H.THREE.Shape();
  gShape.moveTo(-120, -120); gShape.lineTo(120, -120); gShape.lineTo(120, 120); gShape.lineTo(-120, 120); gShape.closePath();
  if (DATA.water && DATA.water[0] && DATA.water[0][0]) {
    const hole = new H.THREE.Path();
    const rPts = DATA.water[0][0].map(toXZ);
    rPts.forEach(([x, z], i) => (i === 0 ? hole.moveTo(x, -z) : hole.lineTo(x, -z)));
    hole.closePath();
    gShape.holes.push(hole);
  }
  const sc = document.createElement('canvas');
  sc.width = 512; sc.height = 512;
  const sg = sc.getContext('2d');
  sg.fillStyle = '#f3f7fc';
  sg.fillRect(0, 0, 512, 512);
  // Soft northern snowdrift ripples & gentle powder sparkles
  const snRnd = P2.rng(2026);
  for (let i = 0; i < 360; i++) {
    const x = snRnd() * 512, y = snRnd() * 512;
    const rx = 10 + snRnd() * 44, ry = 5 + snRnd() * 18;
    sg.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.72)' : 'rgba(208, 224, 242, 0.34)';
    sg.beginPath(); sg.ellipse(x, y, rx, ry, snRnd() * Math.PI, 0, Math.PI * 2); sg.fill();
  }
  const snowTex = new H.THREE.CanvasTexture(sc);
  snowTex.colorSpace = H.THREE.SRGBColorSpace;
  snowTex.wrapS = snowTex.wrapT = H.THREE.RepeatWrapping;
  snowTex.repeat.set(6, 6);

  const sGeo = new H.THREE.ShapeGeometry(gShape);
  sGeo.rotateX(-Math.PI / 2);
  snowGroundMat = new H.THREE.MeshStandardMaterial({
    map: snowTex, roughness: 0.88, metalness: 0.02,
    transparent: true, opacity: 0, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  snowGroundMesh = new H.THREE.Mesh(sGeo, snowGroundMat);
  snowGroundMesh.position.y = 0.015;
  snowGroundMesh.receiveShadow = true;
  snowGroundMesh.visible = false;
  snowGroundMesh.renderOrder = 2;
  H.scene.add(snowGroundMesh);

  // Soft circular glowing snowflake sprite + 1,600 gently swirling 3D snowflakes around the camera target!
  const fc = document.createElement('canvas');
  fc.width = 32; fc.height = 32;
  const fg = fc.getContext('2d');
  const fgr = fg.createRadialGradient(16, 16, 1, 16, 16, 15);
  fgr.addColorStop(0, 'rgba(255,255,255,1)');
  fgr.addColorStop(0.45, 'rgba(244,250,255,0.85)');
  fgr.addColorStop(1, 'rgba(230,242,255,0)');
  fg.fillStyle = fgr; fg.fillRect(0, 0, 32, 32);
  const flakeTex = new H.THREE.CanvasTexture(fc);

  const N_FLAKES = isMobile ? 550 : 900;
  const posArr = new Float32Array(N_FLAKES * 3);
  snowVel = new Float32Array(N_FLAKES * 3);
  for (let i = 0; i < N_FLAKES; i++) {
    posArr[i * 3]     = (snRnd() - 0.5) * 110;
    posArr[i * 3 + 1] = snRnd() * 34;
    posArr[i * 3 + 2] = (snRnd() - 0.5) * 110;
    snowVel[i * 3]     = (snRnd() - 0.5) * 1.1;  // gentle wind drift X
    snowVel[i * 3 + 1] = 2.2 + snRnd() * 2.1;    // peaceful falling speed
    snowVel[i * 3 + 2] = (snRnd() - 0.5) * 1.1;  // gentle wind drift Z
  }
  const pGeo = new H.THREE.BufferGeometry();
  pGeo.setAttribute('position', new H.THREE.BufferAttribute(posArr, 3));
  snowPointsMat = new H.THREE.PointsMaterial({
    map: flakeTex, color: '#ffffff', size: isMobile ? 0.50 : 0.46,
    transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true,
  });
  snowPoints = new H.THREE.Points(pGeo, snowPointsMat);
  snowPoints.frustumCulled = false;
  snowPoints.visible = false;
  snowPoints.renderOrder = 6;
  H.scene.add(snowPoints);

  // Organic scattered pillowy 3D ground snowdrifts / snow mounds (fewer in Piazza della Signoria, varied sizes!)
  const moundGeo = new H.THREE.SphereGeometry(1, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const moundMat = new H.THREE.MeshStandardMaterial({ color: '#f5f9fe', roughness: 0.9, metalness: 0.0 });
  const moundPos = [];
  const mRnd = P2.rng(2028);
  for (let gx = -92; gx <= 88; gx += 7.6) {
    for (let gz = -72; gz <= 82; gz += 7.6) {
      const mx = gx + (mRnd() - 0.5) * 5.6;
      const mz = gz + (mRnd() - 0.5) * 5.6;
      if (inRiver(mx, mz) || inAnyBuilding(mx, mz, 0.55)) continue;
      if (onPonteVecchioCorridor(mx, mz, 2.5, 4.0)) continue;
      // Keep Piazza della Signoria cleaner & more spacious (~58% sparser than streets)
      const inPlaza = mx > 12 && mx < 64 && mz > -62 && mz < -8;
      if (inPlaza && mRnd() < 0.58) continue;
      // Distinct size tiers: tiny snow puffs, medium drifts, and occasional wide snowbanks
      const tier = mRnd();
      const baseR = tier < 0.42 ? (0.42 + mRnd() * 0.36) : (tier < 0.82 ? (0.85 + mRnd() * 0.55) : (1.55 + mRnd() * 0.72));
      const aspect = 0.62 + mRnd() * 0.72;
      const h = Math.min(0.46, 0.14 + baseR * (0.14 + mRnd() * 0.10));
      moundPos.push([mx, mz, baseR, h, baseR * aspect, mRnd() * Math.PI]);
    }
  }
  const snowMounds = new H.THREE.InstancedMesh(moundGeo, moundMat, moundPos.length);
  const dummy = new H.THREE.Object3D();
  moundPos.forEach(([mx, mz, sx, sy, sz, ry], idx) => {
    dummy.position.set(mx, 0.02, mz);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    snowMounds.setMatrixAt(idx, dummy.matrix);
  });
  snowMounds.instanceMatrix.needsUpdate = true;
  snowMounds.castShadow = false;
  snowMounds.receiveShadow = true;
  snowMounds.visible = false;
  snowMounds.userData.isSnowCap = true;
  H.scene.add(snowMounds);
}

// ---- 2. Strict Street-Only Walkability Rule (Connected Ponte Vecchio <-> Piazza della Signoria!) ------
walk.block((x, z) => {
  if (inRiver(x, z)) return true;
  if (inAnyBuilding(x, z, 0.22)) return true;
  if (!inAnyStreet(x, z, 0.45) && !onScenicPromenade(x, z, 1.45)) return true;
  return false;
});

// Shared pre-printed material pool & Florentine wrought-iron streetlamp library
const pool = createMaterialPool(H);
const lamps = createStreetLampLibrary(H);

// ---- 3. Hand-Built Walkable Ponte Vecchio (Clip-Free Segmented Wave!) ---------------------------------
{
  const { bridgeNode, modules } = buildPonteVecchio({
    H, pool, center: PV_CENTER, yaw: PV_YAW, span: PV_SPAN, deckY: 2.0, seed: 700,
  });
  bridgeHandle = H.popup(null, null, {
    node: bridgeNode, height: 4.0, x: PV_CENTER[0], z: PV_CENTER[1], yaw: PV_YAW, self: true, sight: false,
  });
  bridgeNode.name = 'Ponte Vecchio';
  walk.add(bridgeNode);

  const sideOff = 1.82;
  const trim = 1.4; // keep ramp entrances wide open onto Oltrarno & Via Por Santa Maria
  const sX = PV_SOUTH[0] + pvDir[0] * trim, sZ = PV_SOUTH[1] + pvDir[1] * trim;
  const nX = PV_NORTH[0] - pvDir[0] * trim, nZ = PV_NORTH[1] - pvDir[1] * trim;
  for (const s of [-1, 1]) {
    const ox = pvNorm[0] * sideOff * s, oz = pvNorm[1] * sideOff * s;
    walk.wall(
      sX + ox, sZ + oz,
      nX + ox, nZ + oz,
      { r: 0.28, base: 0.35, top: 6.0, name: 'Ponte Vecchio parapet' },
    );
  }
  revealItems.push({ h: bridgeHandle, x: PV_CENTER[0], z: PV_CENTER[1], isBridgeDeck: true, target: 0, flipT: -9, jit: 0 });
  for (const mod of modules) {
    revealItems.push({ h: mod.h, x: mod.x, z: mod.z, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.06 });
  }
}

// ---- 4. Hand-Built Piazza della Signoria & Uffizi Landmarks (Exact OSM Blueprint Alignment!) ----------
{
  // Palazzo Vecchio & 94m Torre di Arnolfo — aligned to exact OSM w361442652 OBB (50.19, -22.10, 22.80 x 13.03)
  const pvX = 50.19, pvZ = -22.10, pvYaw = 1.3688 - Math.PI;
  const palazzoNode = buildPalazzoVecchio({ paper: H.paper, w: 22.8, d: 13.0, seed: 900 });
  const hPalazzo = H.popup(null, null, {
    node: palazzoNode, height: 22.0, x: pvX, z: pvZ, yaw: pvYaw, self: true, sight: true,
  });
  H.glowing(hPalazzo.group);
  revealItems.push({ h: hPalazzo, x: pvX, z: pvZ, isBridgeDeck: false, target: 0, flipT: -9, jit: 0 });

  // Loggia dei Lanzi — aligned to exact OSM w43284457 OBB (29.11, -17.05, 17.64 x 6.23, arches facing Piazza della Signoria)
  const lgX = 29.11, lgZ = -17.05, lgYaw = Math.PI - 0.3971;
  const loggiaNode = buildLoggiaDeiLanzi({ paper: H.paper, w: 17.64, d: 6.23, h: 6.2, seed: 950 });
  const hLoggia = H.popup(null, null, {
    node: loggiaNode, height: 6.5, x: lgX, z: lgZ, yaw: lgYaw, self: true, sight: true,
  });
  revealItems.push({ h: hLoggia, x: lgX, z: lgZ, isBridgeDeck: false, target: 0, flipT: -9, jit: 0.02 });

  // Galleria degli Uffizi (U-shaped Renaissance gallery wings around open Piazzale degli Uffizi courtyard!)
  const uCx = 28.74, uCz = 21.15, uAxX = -0.4675, uAxZ = 0.8840, uVx = -uAxZ, uVz = uAxX;
  const uYawLong = Math.atan2(-uAxZ, uAxX) + Math.PI; // parallel to long wings, cos(yaw) > 0
  const uYawSouth = uYawLong - Math.PI / 2;           // perpendicular south Arno loggia
  const addUffiziWing = (u, v, w, d, yaw, idx) => {
    const cx = uCx + u * uAxX + v * uVx;
    const cz = uCz + u * uAxZ + v * uVz;
    const node = buildOrigamiHouse({
      w, d, wallH: 6.8, roofH: 1.4,
      wallMat: pool.walls[idx % pool.walls.length],
      roofMat: pool.roofs[idx % pool.roofs.length],
      overhang: 0.16,
    });
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const h = H.popup(null, null, {
      node, height: 8.4, x: cx + nx * (d * 0.5), z: cz + nz * (d * 0.5), yaw, level: true, sight: true,
    });
    H.glowing(h.group);
    revealItems.push({ h, x: cx, z: cz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.05 });
  };
  // West Wing (3 segments), East Wing (3 segments), and South Arno Loggia
  for (let i = 0; i < 3; i++) addUffiziWing(-20.5 + i * 20.5, 12.5, 20.0, 8.0, uYawLong, i);
  for (let i = 0; i < 3; i++) addUffiziWing(-21.5 + i * 21.0, -13.0, 20.5, 8.8, uYawLong, i + 3);
  addUffiziWing(31.5, 0.0, 21.5, 6.6, uYawSouth, 1);

  // Fountain of Neptune (Fontana del Nettuno) on Piazza della Signoria
  const nfX = 41.0, nfZ = -36.0;
  const neptuneNode = buildNeptuneFountain({ paper: H.paper, seed: 980 });
  const hNeptune = H.popup(null, null, {
    node: neptuneNode, height: 4.5, x: nfX, z: nfZ, yaw: -0.3, self: true, solid: 3.1,
  });
  revealItems.push({ h: hNeptune, x: nfX, z: nfZ, isBridgeDeck: false, target: 0, flipT: -9, jit: -0.02 });

  // Equestrian Statue of Cosimo I de' Medici — exact OSM POI coordinate (46.97, -47.87)
  const cosX = 46.97, cosZ = -47.87;
  const cosimoNode = buildCosimoStatue({ paper: H.paper, seed: 995 });
  const hCosimo = H.popup(null, null, {
    node: cosimoNode, height: 4.0, x: cosX, z: cosZ, yaw: -0.35, self: true, solid: 1.35,
  });
  revealItems.push({ h: hCosimo, x: cosX, z: cosZ, isBridgeDeck: false, target: 0, flipT: -9, jit: 0.01 });
}

// ---- 5. Surrounding Florence Buildings (Exact Blueprint-Inscribed Pop-Up Houses!) ---------------------
if (!flags.TEST) {
  // Slice-intersect any concave / L-shaped / irregular building ring into sub-boxes strictly INSIDE its blueprint
  const sliceIntervalsUV = (polyUV, uVal) => {
    const vs = [];
    for (let i = 0, n = polyUV.length; i < n; i++) {
      const [u1, v1] = polyUV[i];
      const [u2, v2] = polyUV[(i + 1) % n];
      if ((u1 <= uVal && uVal < u2) || (u2 <= uVal && uVal < u1)) {
        vs.push(v1 + ((uVal - u1) / (u2 - u1)) * (v2 - v1));
      }
    }
    vs.sort((a, b) => a - b);
    const ivs = [];
    for (let i = 0; i + 1 < vs.length; i += 2) ivs.push([vs[i], vs[i + 1]]);
    return ivs;
  };

  const decomposeBuildingOBB = (b, cx, cz, L, W, axX, axZ) => {
    const vx = -axZ, vz = axX;
    const ring = (b.ring || []).map(toXZ);
    if (ring.length < 3) return [[0, 0, L * 0.96, W * 0.96]];
    const polyUV = ring.map(([px, pz]) => [
      (px - cx) * axX + (pz - cz) * axZ,
      (px - cx) * vx + (pz - cz) * vz,
    ]);
    const fill = b.obb?.fill ?? 1.0;
    if (
      fill >= 0.84 &&
      pointInPoly(-L * 0.42, -W * 0.42, polyUV) &&
      pointInPoly(L * 0.42, -W * 0.42, polyUV) &&
      pointInPoly(L * 0.42, W * 0.42, polyUV) &&
      pointInPoly(-L * 0.42, W * 0.42, polyUV)
    ) {
      return [[0, 0, L * 0.96, W * 0.96]];
    }

    const nStrips = Math.max(2, Math.min(6, Math.round(L / 4.6)));
    const du = L / nStrips;
    const raw = [];
    for (let i = 0; i < nStrips; i++) {
      const u0 = -L / 2 + i * du, u1 = u0 + du;
      let cur = sliceIntervalsUV(polyUV, u0 + du * 0.2);
      for (const f of [0.5, 0.8]) {
        const nxt = sliceIntervalsUV(polyUV, u0 + du * f);
        const inter = [];
        for (const [a0, a1] of cur) {
          for (const [b0, b1] of nxt) {
            const lo = Math.max(a0, b0), hi = Math.min(a1, b1);
            if (hi - lo >= 1.35) inter.push([lo, hi]);
          }
        }
        cur = inter;
      }
      for (const [v0, v1] of cur) raw.push([u0, u1, v0, v1]);
    }

    const merged = [];
    for (const bx of raw) {
      const prev = merged[merged.length - 1];
      if (
        prev &&
        Math.abs(prev[1] - bx[0]) < 1e-4 &&
        Math.abs(prev[2] - bx[2]) < 0.95 &&
        Math.abs(prev[3] - bx[3]) < 0.95
      ) {
        prev[1] = bx[1];
        prev[2] = Math.max(prev[2], bx[2]);
        prev[3] = Math.min(prev[3], bx[3]);
      } else {
        merged.push(bx);
      }
    }

    const out = [];
    for (const [u0, u1, v0, v1] of merged) {
      const bw = (u1 - u0) * 0.96, bd = (v1 - v0) * 0.96;
      if (bw >= 1.35 && bd >= 1.35) out.push([(u0 + u1) / 2, (v0 + v1) / 2, bw, bd]);
    }
    return out;
  };

  let bSeed = 100;
  for (const b of DATA.buildings || []) {
    // Register CLOSED perimeter collision walls for smooth sliding along EVERY real building facade
    const id = String(b.id || '');
    const skipCollision = id === 'w1570365121' || id.startsWith('r2302812.') || id.startsWith('r2174459') || id.startsWith('r2174460') || (b.min || 0) > 2;
    if (!skipCollision && b.ring && b.ring.length >= 3) {
      const pts = b.ring.map(toXZ);
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], nxt = pts[(i + 1) % pts.length];
        walk.wall(a[0], a[1], nxt[0], nxt[1], { r: 0.22, base: -0.5, top: 22, name: b.n || 'palazzo' });
      }
    }

    if (isHandBuiltOverride(b)) continue;
    const obb = b.obb;
    if (!obb) continue;
    const [cx, cz] = toXZ(obb.c);
    if (Math.abs(cx) > 102 || Math.abs(cz) > 102) continue;

    const L = obb.L * S, W = obb.W * S;
    if (L < 1.8 || W < 1.5) continue;

    const name = b.n || '';
    const isTower = /torre/i.test(name) || ((b.lv || 0) >= 6 && Math.max(L, W) / Math.min(L, W) < 1.65 && L < 7.5);
    const isChurch = /chiesa/i.test(name) || b.type === 'church';

    const levels = b.lv ? Math.max(2, Math.min(7, b.lv)) : (isTower ? 6.0 : 3.5);
    const wallH = levels * (isTower ? 1.38 : 1.25);

    const axX = obb.ax[0], axZ = -obb.ax[1];
    const vx = -axZ, vz = axX;
    let yaw = Math.atan2(-axZ, axX);
    if (Math.cos(yaw) < 0) yaw += Math.PI;

    const wallMat = isTower ? pool.towerMat : (isChurch ? pool.churchMat : pool.walls[bSeed % pool.walls.length]);
    const roofMat = pool.roofs[(bSeed + 1) % pool.roofs.length];
    const nx = Math.sin(yaw), nz = Math.cos(yaw);

    const subBoxes = decomposeBuildingOBB(b, cx, cz, L, W, axX, axZ);
    for (const [um, vm, w, d] of subBoxes) {
      const subCx = cx + um * axX + vm * vx;
      const subCz = cz + um * axZ + vm * vz;
      const roofH = isTower ? 1.25 : Math.min(1.85, Math.max(0.78, Math.min(w, d) * 0.24));
      // Mount wrought-iron Florentine wall sconce lanterns on selected street-facing facades!
      const nearWalkway = onScenicPromenade(subCx, subCz, 10.5) || (subCx > 10 && subCx < 76 && subCz > -66 && subCz < 4);
      const wantWallLamp = nearWalkway && w >= 4.0 && (bSeed % 3 === 0);
      const isTrattoriaHost = id === 'w464134783' && w >= 6.0;
      const node = buildOrigamiHouse({
        w, d, wallH, roofH, wallMat, roofMat, overhang: 0.14,
        wallLamp: (wantWallLamp && !isTrattoriaHost) ? lamps.wall : null,
      });
      // Mount "Trattoria Dall'oste" storefront DIRECTLY on w464134783's front wall (100% flush, folds with building!)
      const fx = subCx + nx * (d * 0.5), fz = subCz + nz * (d * 0.5);
      if (isTrattoriaHost) {
        const tratNode = buildTrattoriaStorefront({ paper: H.paper, seed: 1520 });
        tratNode.userData.follow(1);
        node.add(tratNode);
        const origFollow = node.userData.follow;
        node.userData.follow = (p) => {
          origFollow(p);
          tratNode.visible = p > 0.12;
        };
        const tCos = Math.cos(yaw), tSin = Math.sin(yaw);
        const tratWorld = (lx, lz) => [fx + lx * tCos + lz * tSin, fz - lx * tSin + lz * tCos];
        window.__tratWorld = tratWorld;
        const [tLx, tLz] = tratWorld(0, 0.9);
        H.lamp(tLx, 2.3, tLz, 0.85, 10);
      }
      // Authentic papercraft boxFold: front facade hinged along ground crease at footprint front edge (self: false!)
      const h = H.popup(null, null, {
        node, height: wallH + roofH, x: fx, z: fz, yaw, level: true, sight: true,
      });
      if (isTrattoriaHost || wantWallLamp || (!isTower && !isChurch && bSeed % 2 === 0)) H.glowing(h.group);
      revealItems.push({ h, x: subCx, z: subCz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.08 });
    }
    bSeed++;
  }

  // ---- 6. Florentine Marble Street-Name Signs on EVERY Real Street ------------------------------------
  const placedSigns = [];
  const tryPlaceSign = (name, x, z, yaw = 0) => {
    if (Math.abs(x) > 95 || Math.abs(z) > 95) return false;
    if (inRiver(x, z) || inAnyBuilding(x, z, 0.3)) return false;
    if (placedSigns.some(([sx, sz]) => Math.hypot(x - sx, z - sz) < 8.5)) return false;
    const signNode = buildStreetSign({ paper: H.paper, name, seed: 2000 + placedSigns.length * 7 });
    const h = H.popup(null, null, {
      node: signNode, height: 3.4, x, z, yaw, self: true,
    });
    revealItems.push({ h, x, z, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.05 });
    placedSigns.push([x, z]);
    return true;
  };

  const placeDirectionSign = (x, z, yaw, blades, seed) => {
    if (Math.abs(x) > 95 || Math.abs(z) > 95) return false;
    if (inRiver(x, z) || inAnyBuilding(x, z, 0.3)) return false;
    const node = buildDirectionSign({ paper: H.paper, blades, seed });
    const h = H.popup(null, null, {
      node, height: 3.6, x, z, yaw, self: true,
    });
    revealItems.push({ h, x, z, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.05 });
    placedSigns.push([x, z]);
    return true;
  };

  // Key landmark piazza & bridge signs first (guaranteed visible!)
  tryPlaceSign('Ponte Vecchio', PV_SOUTH[0] - 2.6, PV_SOUTH[1] + 2.8, PV_YAW);
  tryPlaceSign('Piazza della Signoria', 26.5, -31.5, -0.35);
  tryPlaceSign('Piazzale degli Uffizi', 26.0, 14.0, 0.25);
  tryPlaceSign('Via Por Santa Maria', -36.5, 4.5, 0.3);
  tryPlaceSign("Via de' Guicciardini", -74.5, 71.0, 0.45);
  tryPlaceSign('Lungarno degli Acciaioli', -78.5, 4.5, -0.45);
  tryPlaceSign('Lungarno degli Archibusieri', -10.5, 41.0, -0.45);

  // Bidirectional Florentine arrow signposts:
  // 1) Ponte Vecchio north turnoff (Ponte Vecchio <-> Riverside Café) — single clean post!
  const LUNGARNO_YAW = Math.atan2(-(PV_NORTH[1] - CAFE_SPOT[1]), PV_NORTH[0] - CAFE_SPOT[0]);
  placeDirectionSign(-48.6, 19.2, LUNGARNO_YAW, [
    { label: '河边咖啡厅', sub: 'Café Lungarno', dir: -1 },
    { label: '老桥', sub: 'Ponte Vecchio', dir: 1 },
  ], 2201);

  // 2) Corner bend between Via Por Santa Maria & Via Vacchereccia (L-corner pointing along both streets!)
  const CORNER_TO_SIG = Math.atan2(-(-33.8 - -37.8), 0.5 - -13.0);
  const CORNER_TO_PV = Math.atan2(-(-21.2 - -37.8), -23.5 - -13.0);
  placeDirectionSign(-13.0, -37.8, CORNER_TO_SIG, [
    { label: '领主广场', sub: 'Piazza della Signoria', yawOff: 0 },
    { label: '老桥', sub: 'Ponte Vecchio', yawOff: CORNER_TO_PV - CORNER_TO_SIG },
  ], 2221);

  // 3) Piazza della Signoria entrance into Via Vacchereccia (Piazza della Signoria <-> Ponte Vecchio)
  const ALLEY_TO_SIG = Math.atan2(-(-29.8 - -33.8), 14.1 - 0.5);
  placeDirectionSign(16.5, -32.0, ALLEY_TO_SIG, [
    { label: '老桥', sub: 'Ponte Vecchio', dir: -1 },
    { label: '领主广场', sub: 'Piazza della Signoria', dir: 1 },
  ], 2241);

  // Automatically place a marble signpost on EVERY other named OSM street inside the 480m map
  const seenStreets = new Set([
    'Ponte Vecchio', 'Piazza della Signoria', 'Piazzale degli Uffizi',
    'Via Por Santa Maria', 'Via Vacchereccia', 'Via dei Guicciardini',
    'Lungarno degli Acciaioli', 'Lungarno degli Archibusieri',
  ]);
  for (const r of DATA.routes || []) {
    const nm = (r.name || '').trim();
    if (!nm || seenStreets.has(nm) || !r.p || r.p.length < 2) continue;
    const midIdx = Math.floor(r.p.length / 2);
    const pA = toXZ(r.p[Math.max(0, midIdx - 1)]);
    const pB = toXZ(r.p[Math.min(r.p.length - 1, midIdx)]);
    const mx = (pA[0] + pB[0]) * 0.5, mz = (pA[1] + pB[1]) * 0.5;
    const dx = pB[0] - pA[0], dz = pB[1] - pA[1], len = Math.hypot(dx, dz) || 1;
    // Offset slightly toward the sidewalk edge so signs stand neatly beside the street
    const nx = -dz / len, nz = dx / len;
    const yaw = Math.atan2(dx, dz);
    if (tryPlaceSign(nm, mx + nx * 1.1, mz + nz * 1.1, yaw) || tryPlaceSign(nm, mx, mz, yaw)) {
      seenStreets.add(nm);
    }
  }

  // ---- 6b. Standing Florentine Wrought-Iron Streetlamps (Photo 1!) along Arno, Bridges, Streets & Signoria
  const standingLampSpots = [
    // Ponte Vecchio south & north riverbanks (Lungarno parapet carries its own coping-mounted lamps!)
    [-73.2, 62.2], [-64.5, 63.5], [-51.8, 19.6], [-42.6, 22.8],
    [-16.0, 38.0],
    // Scenic route: Via Por Santa Maria -> Via Vacchereccia -> Piazza della Signoria
    [-38.5, 7.5], [-29.0, -10.0], [-18.5, -28.0], [-8.0, -35.5], [6.5, -31.8], [18.5, -29.0],
    // Piazza della Signoria perimeter & Piazzale degli Uffizi
    [22.5, -22.5], [35.5, -22.0], [36.5, -44.5], [52.5, -46.5], [27.5, -46.0],
    [25.5, 5.0], [28.0, 22.0],
  ];
  for (const [lx, lz] of standingLampSpots) {
    if (inRiver(lx, lz) || inAnyBuilding(lx, lz, 0.35)) continue;
    const h = H.popup(lamps.post.pts, null, {
      x: lx, z: lz, cross: true, scale: 1.05, materials: lamps.post.materials,
    });
    // Cute fluffy snow cap perched right on top of every standing Florentine streetlamp!
    addSnowCap(h.group, 0.44, 0.16, 0.44, 0, 2.74, 0);
    H.glowing(h.group);
    H.lamp(lx, 2.8, lz, 0.72, 11);
    revealItems.push({ h, x: lx, z: lz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.05 });
  }

  // ---- 7. Tuscan Trees (off streets & bridge entrances) & Arno Boats ----------------------------------
  const trees = createTreeLibrary(H);
  window.__florenceTrees = trees;
  const treeKinds = [trees.cypress, trees.pine, trees.olive];
  (DATA.trees || []).forEach((t, idx) => {
    const [tx, tz] = toXZ([t[0], t[1]]);
    if (Math.abs(tx) > 98 || Math.abs(tz) > 98 || inRiver(tx, tz)) return;
    if (onPonteVecchioCorridor(tx, tz, 4.5, 5.5)) return;
    if (Math.hypot(tx - (-69.23), tz - 5.98) < 9.5) return; // keep Lungarno riverside café terrace completely unobstructed!
    if (inAnyStreet(tx, tz, 0.25) || inAnyBuilding(tx, tz, 0.4)) return;
    const tk = treeKinds[idx % treeKinds.length];
    const sc = 0.6 + (idx % 5) * 0.07;
    const h = H.popup(tk.pts, null, {
      x: tx, z: tz, cross: true, sway: 0.65, scale: sc, solid: 0.4, materials: tk.materials,
    });
    revealItems.push({ h, x: tx, z: tz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.06 });
  });

  // ---- 7b. Animated Traditional Florentine Renaioli Wooden Boats gliding on the Arno River! -----------
  // (Replaces the old flat empty cutout boats with living boats carrying a punting boatman + 1–2 passengers!)
  arnoBoats.length = 0;
  const riverUx = 0.8868, riverUz = 0.4622; // exact Arno channel axis
  const boatConfigs = [
    // Boat 1: Gliding gracefully right past the Lungarno café & toward Ponte Vecchio's central arch!
    { cx: -70.5, cz: 24.5, span: 18.0, speed: 0.14, phase: 0.2, passengers: 2, seed: 1620 },
    // Boat 2: Gliding gently near Ponte Vecchio's south-west sunlit arch!
    { cx: -48.0, cz: 46.5, span: 14.0, speed: 0.11, phase: 2.3, passengers: 1, seed: 1660 },
    // Boat 3: Gliding east of Ponte Vecchio along the golden Arno channel!
    { cx: -26.0, cz: 57.5, span: 16.0, speed: 0.12, phase: 4.1, passengers: 2, seed: 1700 },
  ];
  for (const bc of boatConfigs) {
    const bMesh = buildArnoBoat({ paper: H.paper, seed: bc.seed, passengers: bc.passengers });
    bMesh.scale.setScalar(1.08);
    H.scene.add(bMesh);
    arnoBoats.push({ mesh: bMesh, ...bc });
  }
  H.onStep((time) => {
    for (const b of arnoBoats) {
      const s = Math.sin(time * b.speed + b.phase);
      const dir = Math.cos(time * b.speed + b.phase) >= 0 ? 1 : -1;
      b.mesh.position.x = b.cx + riverUx * s * b.span;
      b.mesh.position.z = b.cz + riverUz * s * b.span;
      b.mesh.rotation.y = Math.atan2(-riverUz * dir, riverUx * dir);
      b.mesh.userData.animateBoat?.(time);
    }
  });
}

// ---- 8. Switchable 3D Florentine Character Hero -------------------------------------------------------
const heroContainer = new H.THREE.Group();
const dollCache = new Map();
let activeCharId = 'traveler';
let activeDoll = null;
let charPopTimer = 0;

function selectCharacter(id, { bounce = true } = {}) {
  const valid = CHARACTER_ROSTER.some((c) => c.id === id) ? id : 'traveler';
  activeCharId = valid;
  let nextDoll = dollCache.get(valid);
  if (!nextDoll) {
    nextDoll = buildCharacterDoll(H, valid);
    dollCache.set(valid, nextDoll);
  }
  if (activeDoll && activeDoll !== nextDoll) heroContainer.remove(activeDoll);
  if (!heroContainer.children.includes(nextDoll)) heroContainer.add(nextDoll);
  activeDoll = nextDoll;
  H.setHeroStride?.(nextDoll.userData.stride);
  if (bounce) {
    charPopTimer = 0.28;
    H.unlockSound?.();
  }
  try { localStorage.setItem('florence_char', valid); } catch {}
  document.querySelectorAll('.char-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.char === valid);
  });
}

const savedChar = (() => { try { return localStorage.getItem('florence_char'); } catch { return null; } })();
selectCharacter(savedChar || 'traveler', { bounce: false });

const hero = H.popup(null, null, {
  node: heroContainer, height: 2.35, x: SIGNORIA_SPOT[0], z: SIGNORIA_SPOT[1],
  yaw: -2.88, sway: 0.14, scale: 0.82,
});
H.setHero(hero, {
  stride: (w, g) => activeDoll?.userData.stride?.(w, g),
  turn: 'yaw',
  step: 1.12,
  surface: () => {
    const surf = targetMood === 'snow' ? 'snow' : 'stone';
    window.__florenceLastSurface = surf;
    return surf;
  },
});
H.onStep((_, dt) => {
  if (charPopTimer > 0) {
    charPopTimer = Math.max(0, charPopTimer - dt);
    const u = 1 - charPopTimer / 0.28;
    const s = 1 + Math.sin(u * Math.PI) * 0.16;
    heroContainer.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  } else if (heroContainer.scale.y !== 1) {
    heroContainer.scale.set(1, 1, 1);
  }
});

// ---- 9. Living World: Swallows over the Arno & Gentle Falling Leaves ----------------------------------
if (!flags.TEST) {
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 88, wind: [0.85, 0.52] });
  life.flock({ size: 6, height: 4.5, colors: ['#f6efe0', '#e3d6be'] });
  life.fallers({ count: isMobile ? 14 : 24, cut: 'leaf', colors: ['#c88246', '#9fb07c', '#b55538'], size: [0.14, 0.2], land: 8 });
  life.cloudShadows({ count: 3 });
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 10. Papercraft Pop-Up Book Reveal Wave & Behind-Hero Fold-Back (Compact Street Bubble + Full Signoria Square!) -
const R = 13.5;          // compact street pop-up bubble ahead of the traveler
const BIAS = 0.34 * R;   // bubble centered slightly ahead of walking direction
const NEAR = 9.0;        // immediate flanking facades rise around the traveler
const BEHIND = 7.2;      // folds neatly back right behind the traveler
const OUT = 15.5;        // fold flat once outside the compact street bubble
const ROPE = 1.0;
const REFLIP = 6.5;

// Landmark panoramic unfold zones: entering Signoria, Ponte Vecchio, or Riverside Café
// automatically unfolds the surrounding landmark neighborhood; walking along regular streets tightens to the compact bubble!
const inSignoriaPlaza = (x, z) => x > 8 && x < 68 && z < -4 && z > -66;
const isSignoriaRim = (x, z) => x > 0 && x < 88 && z < 8 && z > -74;
const inBridgeZone = (x, z) => onPonteVecchioCorridor(x, z, 11, 10);
const isBridgeRim = (x, z, fx, fz) =>
  Math.hypot(x - PV_CENTER[0], z - PV_CENTER[1]) < 36 || Math.hypot(x - fx, z - fz) < 25;
const inCafeZone = (x, z) => Math.hypot(x - CAFE_SPOT[0], z - CAFE_SPOT[1]) < 11.5;
const isCafeRim = (x, z) => Math.hypot(x - CAFE_SPOT[0], z - CAFE_SPOT[1]) < 26;

const anchor = { x: SIGNORIA_SPOT[0], z: SIGNORIA_SPOT[1] };
const head = { x: 0.85, z: 0.5 };
let hasMovedOnce = true;
let firstReveal = false;

let lastSpotText = '';
function updateSpotLabel(hx, hz) {
  const el = document.getElementById('spotLabel');
  if (!el) return;
  let txt;
  if (hx > 14 && hx < 62 && hz < -10 && hz > -60) {
    txt = '领主广场 (Piazza della Signoria) · 旧宫、佣兵凉廊与海神喷泉';
  } else if (hx > 18 && hx < 46 && hz >= -10 && hz < 36) {
    txt = '乌菲兹广场 (Piazzale degli Uffizi) · 美术馆长廊';
  } else if (onPonteVecchioCorridor(hx, hz, 0, 3.2)) {
    const distMid = Math.hypot(hx - PV_CENTER[0], hz - PV_CENTER[1]);
    txt = distMid < 7
      ? '老桥中央观景拱廊 (Ponte Vecchio) · 切利尼半身像'
      : '正在跨过老桥 (Ponte Vecchio) · 金匠铺与瓦萨里走廊';
  } else if (Math.hypot(hx - (-69.23), hz - 5.98) < 13) {
    txt = '阿奇亚奥里滨河路 (Lungarno degli Acciaiuoli) · 阿诺河畔露天咖啡厅';
  } else if (hz < 22 && hx < 14) {
    txt = '波尔圣玛丽亚街 / 瓦凯雷恰街 · 通往领主广场';
  } else {
    txt = '奥尔特拉诺南岸 · 按方向键行走，前方建筑将从纸面翻起';
  }
  if (txt !== lastSpotText) { lastSpotText = txt; el.textContent = txt; }
}

function stepReveal(time, dt) {
  const fx = hero.group.position.x;
  const fz = hero.group.position.z;
  updateSpotLabel(fx, fz);

  if (!foldBackEnabled) {
    for (const it of revealItems) {
      if (it.target !== 1) {
        it.target = 1;
        const dT = Math.hypot(it.x - fx, it.z - fz);
        H.fold(it.h, true, Math.min(1.2, (dT / 18) * 0.055 + Math.abs(it.jit)));
      }
    }
    return;
  }

  // Keep ALL buildings closed/folded flat on startup until the traveler actually starts walking!
  const distFromAnchor = Math.hypot(fx - anchor.x, fz - anchor.z);
  if (!hasMovedOnce && distFromAnchor > 0.35) {
    hasMovedOnce = true;
  }
  if (!hasMovedOnce) {
    // Only keep Ponte Vecchio's walkable deck ready when standing right at the bridge entrance
    return;
  }

  const gx = fx - anchor.x, gz = fz - anchor.z, gl = Math.hypot(gx, gz);
  if (gl > ROPE) {
    const k = 1 - Math.exp(-dt / 0.22);
    head.x += (gx / gl - head.x) * k;
    head.z += (gz / gl - head.z) * k;
    anchor.x = fx - (gx / gl) * ROPE;
    anchor.z = fz - (gz / gl) * ROPE;
  }
  const hl = Math.hypot(head.x, head.z) || 1;
  const ux = head.x / hl, uz = head.z / hl;
  const ax = anchor.x + ux * BIAS, az = anchor.z + uz * BIAS;
  const nearBridgeDeck = onPonteVecchioCorridor(fx, fz, 11, 10);
  const atSignoria = inSignoriaPlaza(fx, fz);
  const atBridge = inBridgeZone(fx, fz);
  const atCafe = inCafeZone(fx, fz);

  for (const it of revealItems) {
    const dT = Math.hypot(it.x - fx, it.z - fz);
    const dF = Math.hypot(it.x - ax, it.z - az);
    const back = -((it.x - fx) * ux + (it.z - fz) * uz);

    let want = it.target;
    if (it.isBridgeDeck && (nearBridgeDeck || atBridge)) {
      want = 1;
    } else if (atSignoria && isSignoriaRim(it.x, it.z)) {
      want = 1;
    } else if (atBridge && isBridgeRim(it.x, it.z, fx, fz)) {
      want = 1;
    } else if (atCafe && isCafeRim(it.x, it.z)) {
      want = 1;
    } else if ((dF < R || dT < NEAR) && back < BEHIND) {
      want = 1;
    } else if (back > BEHIND + 1.8 || (dT > OUT && dF >= R + 2.5)) {
      want = 0;
    }

    if (want === it.target) continue;
    if (!firstReveal && time - it.flipT < 1.1 && !(want === 1 && dT < REFLIP)) continue;

    it.target = want;
    it.flipT = time;
    const delay = want === 1
      ? Math.max(0, (dT / 14) * 0.065 + it.jit)
      : Math.max(0, 0.06 + Math.max(0, back - BEHIND) * 0.018 + Math.abs(it.jit));
    H.fold(it.h, want === 1, delay);
  }
  firstReveal = false;
}

H.onStep((time, dt) => stepReveal(time, dt));
H.onRestart(() => {
  anchor.x = SIGNORIA_SPOT[0]; anchor.z = SIGNORIA_SPOT[1];
  head.x = 0.85; head.z = 0.5;
  hasMovedOnce = !foldBackEnabled;
  firstReveal = foldBackEnabled;
  for (const it of revealItems) { it.target = foldBackEnabled ? 0 : 1; it.flipT = -9; it.h.reset(foldBackEnabled ? 0 : 1); }
  hero.reset(1);
});

// ---- 11. UI Controls Wiring ---------------------------------------------------------------------------
const btnGoBridge = document.getElementById('goBridge');
const btnGoCafe = document.getElementById('goCafe');
const btnGoSignoria = document.getElementById('goSignoria');
const btnFold = document.getElementById('modeFold');
const btnFull = document.getElementById('modeFull');

const teleportTo = (x, z, headingVec) => {
  window.__papercraft?.place(x, z);
  anchor.x = x; anchor.z = z;
  if (headingVec) { head.x = headingVec[0]; head.z = headingVec[1]; }
  if (foldBackEnabled) {
    hasMovedOnce = false; // Buildings start closed/folded until you start walking!
    firstReveal = true;
    for (const it of revealItems) {
      it.target = 0; it.flipT = -9;
      H.fold(it.h, false, 0);
    }
  }
};

// ---- 12. Left Character Picker & Mobile/iPad Touch Joystick -------------------------------------------
const CHAR_SVGS = {
  traveler: `<svg viewBox="0 0 32 32" width="24" height="24"><ellipse cx="16" cy="9" rx="9" ry="4.5" fill="#8d3b2b"/><path d="M20 7 L27 2 L25 9 Z" fill="#f2d68a"/><circle cx="16" cy="14" r="5" fill="#f2caa8"/><path d="M9 29 L11 19 L21 19 L23 29 Z" fill="#b44834"/><rect x="11" y="23" width="10" height="2" fill="#e5be68"/></svg>`,
  painter: `<svg viewBox="0 0 32 32" width="24" height="24"><ellipse cx="15" cy="8.5" rx="9.5" ry="4.8" fill="#c98e32"/><rect x="14.5" y="2.5" width="2.2" height="3.5" rx="1" fill="#8f601d"/><circle cx="16" cy="14" r="5" fill="#f4cfb0"/><path d="M9 29 L11 19 L21 19 L23 29 Z" fill="#2f5d8c"/><path d="M12 19 L20 19 L17.5 23 L14.5 23 Z" fill="#c96242"/></svg>`,
  lady: `<svg viewBox="0 0 32 32" width="24" height="24"><circle cx="11.5" cy="15" r="3.2" fill="#5c3620"/><circle cx="20.5" cy="15" r="3.2" fill="#5c3620"/><path d="M9 10 L16 4 L23 10 Z" fill="#e6c26b"/><circle cx="16" cy="8.5" r="1.4" fill="#fff8ea"/><circle cx="16" cy="14" r="5" fill="#f7d6bc"/><path d="M7 29 L11 19 L21 19 L25 29 Z" fill="#2e6b54"/><path d="M14 19 L18 19 L19 29 L13 29 Z" fill="#fbf2dc"/></svg>`,
  poet: `<svg viewBox="0 0 32 32" width="24" height="24"><path d="M8 15 Q8 5 16 5 Q24 5 24 15 Z" fill="#8f2424"/><path d="M7 10 L12 6 L13 8 L9 12 Z M25 10 L20 6 L19 8 L23 12 Z" fill="#d9b652"/><circle cx="16" cy="14.5" r="4.8" fill="#f0c6a2"/><path d="M8.5 29 L10.5 19 L21.5 19 L23.5 29 Z" fill="#9c2929"/><rect x="10.5" y="23.5" width="11" height="2" fill="#c9a145"/></svg>`,
};

const charListEl = document.getElementById('charList');
const charPickerEl = document.getElementById('charPicker');
const charToggleEl = document.getElementById('charToggle');
if (charListEl) {
  for (const c of CHARACTER_ROSTER) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'char-item' + (c.id === activeCharId ? ' active' : '');
    btn.dataset.char = c.id;
    btn.title = `${c.name} (${c.italian}) — ${c.desc}`;
    btn.innerHTML = `<span class="char-avatar">${CHAR_SVGS[c.id] || ''}</span><span class="char-meta"><div class="char-name">${c.name}</div><div class="char-sub">${c.italian}</div></span>`;
    btn.addEventListener('click', () => {
      selectCharacter(c.id, { bounce: true });
      if (window.innerWidth <= 680) charPickerEl?.classList.remove('expanded');
    });
    charListEl.appendChild(btn);
  }
}
if (charToggleEl && charPickerEl) {
  charToggleEl.addEventListener('click', () => {
    if (window.innerWidth <= 680) charPickerEl.classList.toggle('expanded');
    else charPickerEl.classList.toggle('collapsed');
  });
}
const ctrlDockEl = document.getElementById('controls');
const ctrlToggleEl = document.getElementById('ctrlToggle');
const audioPanelEl = document.getElementById('audioPanel');
if (ctrlToggleEl && ctrlDockEl) {
  ctrlToggleEl.addEventListener('click', () => {
    if (window.innerWidth <= 680) {
      const opening = !ctrlDockEl.classList.contains('expanded');
      ctrlDockEl.classList.toggle('expanded', opening);
      if (opening) {
        audioPanelEl?.classList.remove('open');
        document.getElementById('btnAudio')?.setAttribute('aria-expanded', 'false');
      }
    } else {
      ctrlDockEl.classList.toggle('collapsed');
    }
  });
}

// Virtual touch joystick (bottom-left) + adaptive touch/desktop hint
const isTouchUI = () => ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || window.innerWidth <= 1024;
const joyPadEl = document.getElementById('joyPad');
const joyBaseEl = document.getElementById('joyBase');
const joyKnobEl = document.getElementById('joyKnob');
const hintEl = document.getElementById('hint');

function syncResponsiveUI() {
  const touch = isTouchUI();
  joyPadEl?.classList.toggle('visible', touch);
  if (hintEl) {
    hintEl.textContent = touch
      ? '左下摇杆控制行走（沿街道转向）· 单指拖动360°旋转视角 · 双指缩放'
      : '方向键 (↑↓←→) 沿街道行走（转身转向，不穿建筑）· WASD 360°旋转视角与俯仰 · 滚轮缩放';
  }
}
syncResponsiveUI();
window.addEventListener('resize', syncResponsiveUI);

if (joyPadEl && joyBaseEl && joyKnobEl) {
  let joyPid = null;
  let joyCenter = { x: 0, y: 0 };
  const maxR = 34;

  const updateJoy = (clientX, clientY) => {
    const dx = clientX - joyCenter.x;
    const dy = clientY - joyCenter.y;
    const dist = Math.hypot(dx, dy);
    const cl = Math.min(dist, maxR);
    const ang = Math.atan2(dy, dx);
    const kx = Math.cos(ang) * cl;
    const ky = Math.sin(ang) * cl;
    joyKnobEl.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
    const norm = cl / maxR;
    if (norm < 0.1) H.setJoyInput?.(0, 0);
    else H.setJoyInput?.(Math.cos(ang) * norm, Math.sin(ang) * norm);
  };

  const resetJoy = () => {
    joyPid = null;
    joyPadEl.classList.remove('dragging');
    joyKnobEl.style.transform = 'translate3d(0, 0, 0)';
    H.setJoyInput?.(0, 0);
  };

  joyPadEl.addEventListener('pointerdown', (e) => {
    if (joyPid !== null) return;
    e.stopPropagation();
    e.preventDefault();
    H.unlockSound?.();
    joyPid = e.pointerId;
    try { joyPadEl.setPointerCapture(e.pointerId); } catch {}
    const rect = joyBaseEl.getBoundingClientRect();
    joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    joyPadEl.classList.add('dragging');
    hintEl?.classList.add('fade');
    updateJoy(e.clientX, e.clientY);
  });

  joyPadEl.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPid) return;
    e.stopPropagation();
    e.preventDefault();
    updateJoy(e.clientX, e.clientY);
  });

  joyPadEl.addEventListener('pointerup', (e) => { if (e.pointerId === joyPid) resetJoy(); });
  joyPadEl.addEventListener('pointercancel', (e) => { if (e.pointerId === joyPid) resetJoy(); });
  window.addEventListener('blur', resetJoy);
}

// ---- 12b. Riverside Café Terrace (22 Lungarno degli Acciaiuoli) & Living Fixed-Route Florentine NPCs ---
// (CAFE_ORIGIN, CAFE_YAW, cafeCos, cafeSin, cafeWorld & CAFE_SPOT are defined near the top for CAFE_ROUTE)

// 1. Riverside Café Terrace + Trattoria Menu Stand (pop up smoothly with the surrounding buildings!)
{
  const cafeNode = buildRiversideCafe({ paper: H.paper, seed: 1420 });
  const cafeHandle = H.popup(null, null, {
    node: cafeNode, height: 3.4, x: CAFE_ORIGIN[0], z: CAFE_ORIGIN[1], yaw: CAFE_YAW, self: true, sight: true,
  });
  revealItems.push({ h: cafeHandle, x: CAFE_ORIGIN[0], z: CAFE_ORIGIN[1], isBridgeDeck: false, target: 0, flipT: -9, jit: 0.02 });
  // Warm evening glow under the two café awnings!
  const [cL1x, cL1z] = cafeWorld(-1.85, 1.2);
  const [cL2x, cL2z] = cafeWorld(2.35, 1.2);
  H.lamp(cL1x, 2.2, cL1z, 0.85, 10);
  H.lamp(cL2x, 2.2, cL2z, 0.75, 9);

  // Continuous dead-straight Florentine brick-and-stone riverside parapet aligned to exact OSM Arno north bank!
  // Runs all the way from the western edge of Lungarno degli Acciaiuoli straight to Ponte Vecchio (and continues east!)
  const addBankParapet = (ax, az, bx, bz, segSeed, sitterIdx = -1) => {
    const dx = bx - ax, dz = bz - az;
    const total = Math.hypot(dx, dz);
    const ux = dx / total, uz = dz / total;
    // Inset slightly inland (north-east, toward the sidewalk) so wall sits flush on the stone quay edge
    const inX = uz * 0.34, inZ = -ux * 0.34;
    const yaw = Math.atan2(-dz, dx);
    const nSeg = Math.max(1, Math.round(total / 12.5));
    const segLen = total / nSeg;
    for (let i = 0; i < nSeg; i++) {
      const m = (i + 0.5) * segLen;
      const mx = ax + ux * m + inX;
      const mz = az + uz * m + inZ;
      const pNode = buildRiversideParapet({
        paper: H.paper, length: segLen + 0.08, seed: segSeed + i * 3,
        lampPost: lamps.post, addSitter: i === sitterIdx,
      });
      const ph = H.popup(null, null, {
        node: pNode, height: 3.4, x: mx, z: mz, yaw, self: true, sight: true,
      });
      H.glowing(ph.group);
      H.lamp(mx, 3.05, mz, 0.72, 11);
      revealItems.push({ h: ph, x: mx, z: mz, isBridgeDeck: false, target: 0, flipT: -9, jit: 0.01 });
    }
  };
  // Exact OSM water north-bank segments: (-104, -5.89) -> (-89.82, 0.81) -> (-51.6, 20.73) [Ponte Vecchio west]
  // Segment 1 of the main Lungarno stretch sits right across from the café terrace with a relaxed wall-sitter!
  addBankParapet(-104.0, -5.89, -89.82, 0.81, 1480);
  addBankParapet(-89.82, 0.81, -51.60, 20.73, 1490, 1);
  addBankParapet(-43.20, 25.10, -18.44, 38.01, 1510);
}

// 2. Five Living Florentine NPCs with Fixed Waypoint Routes & Animated Gestures!
const pvHeightAt = (wx, wz) => {
  const dx = wx - PV_CENTER[0], dz = wz - PV_CENTER[1];
  const along = dx * pvDir[0] + dz * pvDir[1];
  const hs = PV_SPAN / 2, rampL = 6.8, flatZ = hs - rampL;
  const az = Math.abs(along);
  if (az >= hs) return 0;
  if (az <= flatZ) return 2.0;
  return 2.0 * (hs - az) / rampL;
};

const npcActors = [];
function addFlorentineNpc({ role, seedOff, speed = 1.65, waypoints, onBridge = false }) {
  const mesh = buildNpcDoll(H, role, seedOff);
  const p0 = waypoints[0];
  mesh.position.set(p0.x, onBridge ? pvHeightAt(p0.x, p0.z) : 0.02, p0.z);
  H.scene.add(mesh);
  npcActors.push({
    mesh, speed, waypoints, onBridge,
    idx: 0, pauseLeft: p0.pause || 0.8, walked: 0, yaw: 0,
  });
}

// NPC 1: Café Waiter serving espresso across the 4 outdoor Lungarno riverside bistro tables!
addFlorentineNpc({
  role: 'waiter', seedOff: 10, speed: 1.55,
  waypoints: [
    { x: cafeWorld(0.65, 1.35)[0], z: cafeWorld(0.65, 1.35)[1], pause: 1.4, face: cafeWorld(0.65, 2.5) },
    { x: cafeWorld(-0.6, 2.10)[0], z: cafeWorld(-0.6, 2.10)[1], pause: 2.3, face: cafeWorld(-0.6, 1.18) },
    { x: cafeWorld(-1.85, 2.10)[0], z: cafeWorld(-1.85, 2.10)[1], pause: 2.4, face: cafeWorld(-1.85, 1.18) },
    { x: cafeWorld(-3.1, 2.10)[0], z: cafeWorld(-3.1, 2.10)[1], pause: 2.2, face: cafeWorld(-3.1, 1.18) },
    { x: cafeWorld(2.35, 2.10)[0], z: cafeWorld(2.35, 2.10)[1], pause: 2.3, face: cafeWorld(2.35, 1.18) },
  ],
});

// NPC 2: Trattoria Dall'oste Barker pacing & waving cheerfully right in front of the red-signed arched doorway!
{
  const tw = window.__tratWorld;
  addFlorentineNpc({
    role: 'barker', seedOff: 40, speed: 1.35,
    waypoints: [
      { x: tw(-1.35, 1.35)[0], z: tw(-1.35, 1.35)[1], pause: 3.2, face: tw(-1.35, 5.2) },
      { x: tw(1.55, 1.35)[0],  z: tw(1.55, 1.35)[1],  pause: 3.0, face: tw(1.55, 5.2) },
    ],
  });
}

// NPC 3: Florentine Riverside Stroller walking along Lungarno degli Acciaiuoli overlooking Ponte Vecchio!
addFlorentineNpc({
  role: 'stroller', seedOff: 70, speed: 1.45,
  waypoints: [
    { x: cafeWorld(-6.6, 3.35)[0], z: cafeWorld(-6.6, 3.35)[1], pause: 1.2 },
    { x: cafeWorld(0.4, 3.55)[0],  z: cafeWorld(0.4, 3.55)[1],  pause: 2.6, face: PV_CENTER },
    { x: cafeWorld(7.8, 3.40)[0],  z: cafeWorld(7.8, 3.40)[1],  pause: 2.2, face: PV_CENTER },
    { x: cafeWorld(0.4, 3.55)[0],  z: cafeWorld(0.4, 3.55)[1],  pause: 1.4 },
  ],
});

// NPC 4: Ponte Vecchio Tourist strolling across the bridge deck & admiring the Arno from the central 3-arch loggia!
addFlorentineNpc({
  role: 'bridgeGuest', seedOff: 100, speed: 1.35, onBridge: true,
  waypoints: [
    { x: PV_CENTER[0] - pvDir[0] * 11.5 - pvNorm[0] * 0.75, z: PV_CENTER[1] - pvDir[1] * 11.5 - pvNorm[1] * 0.75, pause: 1.2 },
    { x: PV_CENTER[0] + pvNorm[0] * 0.85,                   z: PV_CENTER[1] + pvNorm[1] * 0.85,                   pause: 3.2, face: [PV_CENTER[0] + pvNorm[0] * 8, PV_CENTER[1] + pvNorm[1] * 8] },
    { x: PV_CENTER[0] + pvDir[0] * 11.5 - pvNorm[0] * 0.75, z: PV_CENTER[1] + pvDir[1] * 11.5 - pvNorm[1] * 0.75, pause: 1.4 },
    { x: PV_CENTER[0] - pvNorm[0] * 0.85,                   z: PV_CENTER[1] - pvNorm[1] * 0.85,                   pause: 2.8, face: [PV_CENTER[0] - pvNorm[0] * 8, PV_CENTER[1] - pvNorm[1] * 8] },
  ],
});

// NPC 5: Piazza della Signoria Tour Guide leading a steady loop between David, Neptune & Perseus!
addFlorentineNpc({
  role: 'guide', seedOff: 130, speed: 1.55,
  waypoints: [
    { x: 42.4, z: -25.4, pause: 2.8, face: [47.5, -23.0] }, // Palazzo Vecchio / David
    { x: 37.0, z: -33.6, pause: 2.5, face: [41.0, -35.8] }, // Fountain of Neptune
    { x: 31.2, z: -23.2, pause: 2.8, face: [29.1, -17.1] }, // Loggia dei Lanzi / Perseus
  ],
});

H.onStep((time, dt) => {
  const [hx, hz] = [hero.group.position.x, hero.group.position.z];
  for (const npc of npcActors) {
    // Keep NPCs smoothly visible in full-preview mode or whenever near the player
    const dist = Math.hypot(npc.mesh.position.x - hx, npc.mesh.position.z - hz);
    npc.mesh.visible = !foldBackEnabled || hasMovedOnce || dist < 38;
    if (!npc.mesh.visible) continue;

    const cur = npc.waypoints[npc.idx];
    let gait = 0, paused = false;
    if (npc.pauseLeft > 0) {
      npc.pauseLeft -= dt;
      paused = true;
      if (cur.face) {
        const ty = Math.atan2(cur.face[0] - npc.mesh.position.x, cur.face[1] - npc.mesh.position.z);
        let diff = ty - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, dt * 6);
      }
      if (npc.pauseLeft <= 0) npc.idx = (npc.idx + 1) % npc.waypoints.length;
    } else {
      const dx = cur.x - npc.mesh.position.x;
      const dz = cur.z - npc.mesh.position.z;
      const d = Math.hypot(dx, dz);
      const step = npc.speed * dt;
      if (d <= step + 0.04) {
        npc.mesh.position.x = cur.x;
        npc.mesh.position.z = cur.z;
        npc.pauseLeft = cur.pause || 1.2;
        paused = true;
      } else {
        npc.mesh.position.x += (dx / d) * step;
        npc.mesh.position.z += (dz / d) * step;
        npc.walked += step;
        gait = 1;
        const ty = Math.atan2(dx, dz);
        let diff = ty - npc.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        npc.yaw += diff * Math.min(1, dt * 8);
      }
    }
    npc.mesh.position.y = npc.onBridge ? pvHeightAt(npc.mesh.position.x, npc.mesh.position.z) : 0.02;
    npc.mesh.rotation.y = npc.yaw;
    npc.mesh.userData.animate?.(npc.walked, gait, time, paused);
  }
});

// ---- 12c. Procedural Canon in D (Violin & Guitar), Dry Origami Foley, Footsteps & Spatial Ambience ----------
const canonPlayer = new CanonViolinGuitarPlayer();
const ambience = new FlorenceAmbience();

const loadSavedVol = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const n = Math.round(Number(raw));
    return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : fallback;
  } catch {
    return fallback;
  }
};
const saveVol = (key, val) => {
  try { localStorage.setItem(key, String(val)); } catch {}
};

let audioStarted = false;
let bgmVol = loadSavedVol('florence_bgm_vol', 32);
let sfxVol = loadSavedVol('florence_sfx_vol', 85);
let bgmMuted = false;
let sfxMuted = false;

const btnAudio = document.getElementById('btnAudio');
const audioLabel = document.getElementById('audioLabel');
const audioAllToggle = document.getElementById('audioAllToggle');
const bgmVolEl = document.getElementById('bgmVol');
const sfxVolEl = document.getElementById('sfxVol');
const bgmPctEl = document.getElementById('bgmPct');
const sfxPctEl = document.getElementById('sfxPct');
const bgmMuteBtn = document.getElementById('bgmMuteBtn');
const sfxMuteBtn = document.getElementById('sfxMuteBtn');

function ensureAudioStarted() {
  try {
    const ctx = H.getSoundCtx?.();
    canonPlayer.unlock(ctx);
    ambience.unlock(ctx);
    if (!canonPlayer.running) canonPlayer.start();
    ambience.start();
    audioStarted = true;
  } catch {}
}

function applyAudioState() {
  const effectiveBgmOn = audioStarted && !bgmMuted && bgmVol > 0;
  const effectiveSfxOn = audioStarted && !sfxMuted && sfxVol > 0;
  const anyOn = effectiveBgmOn || effectiveSfxOn;

  canonPlayer.setVolume(bgmVol / 100);
  canonPlayer.setMuted(!effectiveBgmOn);

  H.setSfxVolume?.(sfxVol / 100);
  H.setSoundMuted?.(!effectiveSfxOn);

  ambience.setVolume(sfxVol / 100);
  ambience.setMuted(!effectiveSfxOn);

  if (bgmVolEl) bgmVolEl.value = String(bgmVol);
  if (bgmPctEl) bgmPctEl.textContent = `${bgmVol}%`;
  if (bgmMuteBtn) bgmMuteBtn.classList.toggle('muted', !effectiveBgmOn);

  if (sfxVolEl) sfxVolEl.value = String(sfxVol);
  if (sfxPctEl) sfxPctEl.textContent = `${sfxVol}%`;
  if (sfxMuteBtn) sfxMuteBtn.classList.toggle('muted', !effectiveSfxOn);

  if (btnAudio) {
    btnAudio.classList.toggle('active', anyOn);
    btnAudio.setAttribute('aria-pressed', String(anyOn));
  }
  if (audioLabel) audioLabel.textContent = anyOn ? '声音' : '静音';
  if (audioAllToggle) audioAllToggle.textContent = anyOn ? '全部静音' : '全部开启';
}

const setAudioPanelOpen = (open) => {
  if (!audioPanelEl) return;
  audioPanelEl.classList.toggle('open', open);
  btnAudio?.setAttribute('aria-expanded', String(open));
  if (open && window.innerWidth <= 680) {
    ctrlDockEl?.classList.remove('expanded');
  }
};

applyAudioState();

if (btnAudio) {
  btnAudio.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!audioStarted) {
      ensureAudioStarted();
      bgmMuted = false;
      sfxMuted = false;
      applyAudioState();
      setAudioPanelOpen(true);
    } else {
      const opening = !audioPanelEl?.classList.contains('open');
      setAudioPanelOpen(opening);
    }
  });
}

document.addEventListener('pointerdown', (e) => {
  if (!audioPanelEl?.classList.contains('open')) return;
  if (audioPanelEl.contains(e.target) || btnAudio?.contains(e.target)) return;
  setAudioPanelOpen(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && audioPanelEl?.classList.contains('open')) setAudioPanelOpen(false);
});

if (bgmVolEl) {
  bgmVolEl.addEventListener('input', () => {
    bgmVol = Math.max(0, Math.min(100, Math.round(Number(bgmVolEl.value) || 0)));
    saveVol('florence_bgm_vol', bgmVol);
    if (bgmVol > 0) {
      ensureAudioStarted();
      bgmMuted = false;
    }
    applyAudioState();
  });
}
if (sfxVolEl) {
  sfxVolEl.addEventListener('input', () => {
    sfxVol = Math.max(0, Math.min(100, Math.round(Number(sfxVolEl.value) || 0)));
    saveVol('florence_sfx_vol', sfxVol);
    if (sfxVol > 0) {
      ensureAudioStarted();
      sfxMuted = false;
    }
    applyAudioState();
  });
}
if (bgmMuteBtn) {
  bgmMuteBtn.addEventListener('click', () => {
    if (!audioStarted) {
      ensureAudioStarted();
      bgmMuted = false;
      if (bgmVol === 0) { bgmVol = 32; saveVol('florence_bgm_vol', bgmVol); }
    } else {
      bgmMuted = !bgmMuted;
      if (!bgmMuted && bgmVol === 0) { bgmVol = 32; saveVol('florence_bgm_vol', bgmVol); }
    }
    applyAudioState();
  });
}
if (sfxMuteBtn) {
  sfxMuteBtn.addEventListener('click', () => {
    if (!audioStarted) {
      ensureAudioStarted();
      sfxMuted = false;
      if (sfxVol === 0) { sfxVol = 85; saveVol('florence_sfx_vol', sfxVol); }
    } else {
      sfxMuted = !sfxMuted;
      if (!sfxMuted && sfxVol === 0) { sfxVol = 85; saveVol('florence_sfx_vol', sfxVol); }
    }
    applyAudioState();
  });
}
if (audioAllToggle) {
  audioAllToggle.addEventListener('click', () => {
    const anyOn = audioStarted && ((!bgmMuted && bgmVol > 0) || (!sfxMuted && sfxVol > 0));
    if (anyOn) {
      bgmMuted = true;
      sfxMuted = true;
    } else {
      ensureAudioStarted();
      bgmMuted = false;
      sfxMuted = false;
      if (bgmVol === 0) { bgmVol = 32; saveVol('florence_bgm_vol', bgmVol); }
      if (sfxVol === 0) { sfxVol = 85; saveVol('florence_sfx_vol', sfxVol); }
    }
    applyAudioState();
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    canonPlayer.setMuted(true);
    ambience.setMuted(true);
    H.setSoundMuted?.(true);
  } else {
    if (audioStarted) H.unlockSound?.();
    applyAudioState();
  }
});

H.onStep((_, dt) => {
  if (!audioStarted) return;
  const hx = hero.group.position.x, hz = hero.group.position.z;
  ambience.update(dt, {
    hx, hz,
    camYaw: H.view.yaw,
    mood: targetMood,
    arnoDist: distToArno(hx, hz),
    boats: arnoBoats,
  });
});

window.__florenceAudio = {
  getState: () => ({
    audioStarted,
    bgmVol,
    sfxVol,
    bgmMuted,
    sfxMuted,
    lastSurface: window.__florenceLastSurface || null,
    ambience: ambience.getDebugState(),
    musicRunning: canonPlayer.running,
    track: 'canon-violin-guitar',
    liveVoices: canonPlayer._live.size,
    barsScheduled: canonPlayer.barsScheduled,
  }),
};

const playChime = (notes) => {
  if (audioStarted && !bgmMuted && bgmVol > 0) canonPlayer.chime(notes, { vel: 0.08, step: 0.06 });
};

for (const panel of [audioPanelEl, ctrlDockEl, charPickerEl]) {
  panel?.addEventListener('pointerdown', (e) => e.stopPropagation());
}

if (btnGoBridge) btnGoBridge.addEventListener('click', () => {
  teleportTo(HERO_START[0], HERO_START[1], pvDir);
  hasMovedOnce = true;
  playChime([60, 64, 67, 72]);
});
if (btnGoCafe) btnGoCafe.addEventListener('click', () => {
  teleportTo(CAFE_SPOT[0], CAFE_SPOT[1], [-cafeSin, cafeCos]);
  hasMovedOnce = true;
  playChime([62, 65, 69, 74]);
});
if (btnGoSignoria) btnGoSignoria.addEventListener('click', () => {
  teleportTo(SIGNORIA_SPOT[0], SIGNORIA_SPOT[1], [0.85, 0.5]);
  hasMovedOnce = true;
  playChime([65, 69, 72, 77]);
});

// Animated Opening How-To-Play Walkthrough Overlay
const introOverlay = document.getElementById('introOverlay');
const introStartBtn = document.getElementById('introStartBtn');
const introMuteBtn = document.getElementById('introMuteBtn');
const introCloseBtn = document.getElementById('introCloseBtn');
const btnHelp = document.getElementById('btnHelp');
const introSlides = document.querySelectorAll('.intro-slide');
const introDots = document.querySelectorAll('.intro-dot');
const introWalkText = document.getElementById('introWalkText');
const introCamText = document.getElementById('introCamText');
if (isTouchUI()) {
  if (introWalkText) introWalkText.textContent = '拖动左下角摇杆沿街道行走，自动避开建筑与河道，遇见咖啡店、餐厅与导游。';
  if (introCamText) introCamText.textContent = '单指拖动 360° 旋转俯仰，双指捏合缩放远近，尽览老桥与领主广场。';
}
let introIdx = 0, introTimer = null;
const showIntroSlide = (i) => {
  introIdx = (i + introSlides.length) % introSlides.length;
  introSlides.forEach((s, idx) => s.classList.toggle('active', idx === introIdx));
  introDots.forEach((d, idx) => d.classList.toggle('active', idx === introIdx));
};
const startIntroAuto = () => {
  if (introTimer) clearInterval(introTimer);
  introTimer = setInterval(() => showIntroSlide(introIdx + 1), 3000);
};
const stopIntroAuto = () => {
  if (introTimer) { clearInterval(introTimer); introTimer = null; }
};
const closeIntro = (mode) => {
  if (!introOverlay) return;
  introOverlay.classList.add('hidden');
  stopIntroAuto();
  if (mode === 'start' || mode === true) {
    ensureAudioStarted();
    bgmMuted = false;
    sfxMuted = false;
    applyAudioState();
    canonPlayer.chime([62, 66, 69, 74], { vel: 0.08, step: 0.065 });
  } else if (mode === 'mute' || mode === false) {
    audioStarted = false;
    applyAudioState();
  }
  // mode === 'dismiss' closes the modal WITHOUT changing current audio state!
};
const openIntro = () => {
  if (!introOverlay) return;
  showIntroSlide(0);
  introOverlay.classList.remove('hidden');
  startIntroAuto();
};
introDots.forEach((d) => {
  d.addEventListener('click', () => {
    showIntroSlide(Number(d.dataset.dot) || 0);
    startIntroAuto();
  });
});
if (introStartBtn) introStartBtn.addEventListener('click', () => closeIntro('start'));
if (introMuteBtn) introMuteBtn.addEventListener('click', () => closeIntro('mute'));
if (introCloseBtn) introCloseBtn.addEventListener('click', () => closeIntro('dismiss'));
if (btnHelp) btnHelp.addEventListener('click', openIntro);
if (new URLSearchParams(location.search).has('shot')) {
  introOverlay?.classList.add('hidden');
} else {
  startIntroAuto();
}
if (btnFold && btnFull) {
  btnFold.addEventListener('click', () => {
    foldBackEnabled = true;
    btnFold.classList.add('active'); btnFull.classList.remove('active');
    anchor.x = hero.group.position.x;
    anchor.z = hero.group.position.z;
    hasMovedOnce = true;
    firstReveal = true;
    for (const it of revealItems) it.flipT = -9;
  });
  btnFull.addEventListener('click', () => {
    foldBackEnabled = false;
    btnFull.classList.add('active'); btnFold.classList.remove('active');
  });
}

// Warm golden sunset lanterns along Ponte Vecchio & Piazza della Signoria
H.lamp(PV_CENTER[0], 3.8, PV_CENTER[1], 1.1, 16);
H.lamp(PV_SOUTH[0], 3.2, PV_SOUTH[1], 0.8, 13);
H.lamp(PV_NORTH[0], 3.2, PV_NORTH[1], 0.8, 13);
H.lamp(41.0, 4.2, -36.0, 1.0, 18); // Fountain of Neptune warm pool
H.lamp(47.0, 5.0, -22.0, 1.1, 20); // Palazzo Vecchio entrance warm glow
H.lamp(29.1, 4.2, -17.1, 0.9, 16); // Loggia dei Lanzi arches warm glow

// Smooth real-time lighting mood transition (日光 / 夕阳 / 暮夜 / 雪景) + liquid-gold Arno & northern snowfall!
const sunsetGlowEl = document.getElementById('sunsetGlow');
const snowFrostEl = document.getElementById('snowFrost');
const moodSunsetAmt = (m) => (m === 'sunset' ? 1 : 0);
const moodSnowAmt = (m) => (m === 'snow' ? 1 : 0);
let snowCapsActive = false;
let snowCapMeshes = null;
const setSnowCapsVisible = (on) => {
  if (snowCapsActive === on) return;
  snowCapsActive = on;
  pool.setSnow?.(on);
  window.__florenceTrees?.setSnow?.(on);
  if (!snowCapMeshes) {
    snowCapMeshes = [];
    H.scene.traverse((obj) => {
      if (obj.userData && obj.userData.isSnowCap) snowCapMeshes.push(obj);
    });
  }
  for (const obj of snowCapMeshes) obj.visible = on;
};
const applyMoodFX = (sunsetAmt, snowAmt) => {
  if (arnoGoldMat) {
    arnoGoldMat.opacity = 0.68 * sunsetAmt;
    arnoGoldMat.visible = sunsetAmt > 0.01;
  }
  if (sunsetGlowEl) sunsetGlowEl.style.opacity = String((sunsetAmt * 0.68).toFixed(3));
  if (snowGroundMat) {
    snowGroundMat.opacity = 0.72 * snowAmt;
    snowGroundMat.visible = snowAmt > 0.01;
  }
  if (snowGroundMesh) snowGroundMesh.visible = snowAmt > 0.01;
  if (snowPoints && snowPointsMat) {
    snowPointsMat.opacity = 0.92 * snowAmt;
    snowPoints.visible = snowAmt > 0.01;
  }
  if (snowFrostEl) snowFrostEl.style.opacity = String((snowAmt * 0.65).toFixed(3));
  setSnowCapsVisible(snowAmt > 0.35);
};
applyMoodFX(0, 1);

const moodBtns = document.querySelectorAll('[data-mood]');
moodBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const m = btn.dataset.mood;
    if (!m || m === targetMood) return;
    currentMood = targetMood;
    targetMood = m;
    moodBlend = 0;
    moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === m));
  });
});
H.onStep((time, dt) => {
  if (arnoGoldTex && arnoGoldMat?.visible) {
    // Gentle liquid-gold ripple shimmer flowing smoothly along the Arno River (U axis only!)
    arnoGoldTex.offset.x = (arnoGoldTex.offset.x + dt * 0.022) % 1;
  }
  if (snowPoints && snowPoints.visible && snowVel) {
    // Gently falling & swirling northern snow continuously centered around the camera target!
    const pos = snowPoints.geometry.attributes.position;
    const arr = pos.array;
    const tx = H.target.x, tz = H.target.z;
    const swX = Math.sin(time * 0.85) * 0.38;
    const swZ = Math.cos(time * 0.65) * 0.38;
    for (let i = 0; i < arr.length; i += 3) {
      arr[i]     += (snowVel[i] + swX) * dt;
      arr[i + 1] -= snowVel[i + 1] * dt;
      arr[i + 2] += (snowVel[i + 2] + swZ) * dt;
      if (arr[i + 1] < 0) arr[i + 1] += 34;
      if (arr[i] - tx > 55) arr[i] -= 110; else if (arr[i] - tx < -55) arr[i] += 110;
      if (arr[i + 2] - tz > 55) arr[i + 2] -= 110; else if (arr[i + 2] - tz < -55) arr[i + 2] += 110;
    }
    pos.needsUpdate = true;
  }
  if (moodBlend < 1) {
    moodBlend = Math.min(1, moodBlend + dt / 1.1);
    const e = moodBlend * moodBlend * (3 - 2 * moodBlend);
    H.mixMood(currentMood, targetMood, e);
    applyMoodFX(
      moodSunsetAmt(currentMood) * (1 - e) + moodSunsetAmt(targetMood) * e,
      moodSnowAmt(currentMood) * (1 - e) + moodSnowAmt(targetMood) * e,
    );
  }
});

H.start();
hero.reset(1);
// Default startup: FULL-UNFOLDED Snowy Piazza della Signoria with hero at square center!
{
  const qp = new URLSearchParams(location.search);
  const startFolded = qp.get('open') === '0';
  if (startFolded) {
    foldBackEnabled = true;
    hasMovedOnce = false;
    btnFold?.classList.add('active');
    btnFull?.classList.remove('active');
    for (const it of revealItems) { it.target = 0; it.h.reset(0); }
  } else {
    foldBackEnabled = false;
    hasMovedOnce = true;
    btnFull?.classList.add('active');
    btnFold?.classList.remove('active');
    for (const it of revealItems) { it.target = 1; it.h.reset(1); }
  }
  const sp = qp.get('spot');
  if (sp === 'bridge') window.__papercraft?.place(PV_CENTER[0], PV_CENTER[1]);
  else if (sp === 'cafe') window.__papercraft?.place(CAFE_SPOT[0], CAFE_SPOT[1]);
  else if (sp === 'signoria') window.__papercraft?.place(SIGNORIA_SPOT[0], SIGNORIA_SPOT[1]);
  else if (sp === 'trattoria' && window.__tratWorld) {
    const [tx, tz] = window.__tratWorld(0, 3.8);
    window.__papercraft?.place(tx, tz);
  }
  const md = qp.get('mood');
  const startMood = (md && (md === 'day' || md === 'sunset' || md === 'night' || md === 'snow')) ? md : 'snow';
  currentMood = targetMood = startMood; moodBlend = 1;
  H.mixMood(startMood, startMood, 1);
  applyMoodFX(moodSunsetAmt(startMood), moodSnowAmt(startMood));
  moodBtns.forEach((b) => b.classList.toggle('active', b.dataset.mood === startMood));
  if (qp.has('yaw')) H.view.yaw = H.view.tyaw = Number(qp.get('yaw'));
  if (qp.has('pitch')) H.view.pitch = H.view.tpitch = Number(qp.get('pitch'));
  if (qp.has('dist')) H.view.dist = Number(qp.get('dist'));
}
} catch (err) {
  console.error('SCENE_INIT_ERROR:', err);
  const el = document.getElementById('spotLabel');
  if (el) el.textContent = 'Init Error: ' + (err?.stack || err?.message || err);
}
