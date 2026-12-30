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
import { createHarness, MOODS } from './harness.js?v=15';
import {
  PAL, CHARACTER_ROSTER, createMaterialPool, buildOrigamiHouse, createTreeLibrary,
  buildCharacterDoll, buildPonteVecchio, buildPalazzoVecchio,
  buildLoggiaDeiLanzi, buildNeptuneFountain, buildCosimoStatue, buildStreetSign,
} from './florence-kit.js?v=19';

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
const onScenicPromenade = (x, z, halfW = 1.45) => distToPolyline(x, z, SCENIC_ROUTE) <= halfW;

const FLORENCE_MOODS = {
  ...MOODS,
  golden: {
    ...MOODS.golden,
    leak: '#8c4c28',
    post: { ...MOODS.golden.post, haze: '#e0c69c' },
  },
};

const H = createHarness({
  bounds: { x0: -120, x1: 120, z0: -120, z1: 120 },
  ground: PAL.groundLight,
  stock: PAL.page,
  heroHeight: 2.35,
  walk: { step: 0.75, radius: 0.25 },
  view: { pitch: 46, dist: 48, fov: 27, target: [HERO_START[0], 1.5, HERO_START[1]], follow: [0, 0] },
  walkArea: { x0: -102, x1: 102, z0: -102, z1: 102 },
  subject: HERO_START,
  focus: [HERO_START[0], 1.8, HERO_START[1]],
  light: {
    key: '#ffe2be', keyIntensity: 3.1, keyDir: [-0.76, 0.96, 0.54],
    fill: '#efe0ca', fillIntensity: 0.95,
    sky: '#fff3e0', ground: '#baa280', leak: PAL.leak,
    shadowExtent: 64, distance: 120, mapSize: 4096,
  },
  lens: {
    haze: '#e0d2b8', hazeStart: 44, hazeEnd: 112, hazeAmount: 0.22,
    focusBand: 0.44, ramp: 0.34, maxBlur: 10, greenDesat: 0.2,
  },
  moods: FLORENCE_MOODS,
  play: true,
  roam: true,
  autoOpen: false,
  crossTurn: 32,
});

const { walk, flags } = H;
const rnd = P2.rng(404);
const revealItems = [];
let bridgeHandle = null;
let foldBackEnabled = true;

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

  // Subtle golden pietra-forte scenic walkway highlight connecting Ponte Vecchio -> Via Por Santa Maria -> Via Vacchereccia -> Piazza della Signoria
  g.save();
  g.lineCap = 'round'; g.lineJoin = 'round';
  g.beginPath();
  SCENIC_ROUTE.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z))));
  g.strokeStyle = P2.rgba('#e9dcc2', 0.82);
  g.lineWidth = 2.6 * ppu;
  g.stroke();
  g.strokeStyle = P2.rgba('#b58952', 0.45);
  g.lineWidth = 0.28 * ppu;
  g.setLineDash([0.75 * ppu, 0.65 * ppu]);
  g.stroke();
  g.setLineDash([]);
  g.restore();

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
}, { ppu: 15, seed: 31 });

// ---- 2. Strict Street-Only Walkability Rule (Connected Ponte Vecchio <-> Piazza della Signoria!) ------
walk.block((x, z) => {
  if (inRiver(x, z)) return true;
  if (inAnyBuilding(x, z, 0.22)) return true;
  if (!inAnyStreet(x, z, 0.45) && !onScenicPromenade(x, z, 1.45)) return true;
  return false;
});

// Shared pre-printed material pool for fast build across 480m city
const pool = createMaterialPool(H);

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
      overhang: 0.18,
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
      const node = buildOrigamiHouse({ w, d, wallH, roofH, wallMat, roofMat, overhang: 0.16 });
      const placeX = subCx + nx * (d * 0.5);
      const placeZ = subCz + nz * (d * 0.5);
      const h = H.popup(null, null, {
        node, height: wallH + roofH, x: placeX, z: placeZ, yaw, level: true, sight: true,
      });
      if (!isTower && !isChurch && bSeed % 2 === 0) H.glowing(h.group);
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

  // Key landmark piazza & bridge signs first (guaranteed visible!)
  tryPlaceSign('Ponte Vecchio', PV_SOUTH[0] - 2.6, PV_SOUTH[1] + 2.8, PV_YAW);
  tryPlaceSign('Piazza della Signoria', 26.5, -31.5, -0.35);
  tryPlaceSign('Piazzale degli Uffizi', 26.0, 14.0, 0.25);
  tryPlaceSign('Via Por Santa Maria', -36.5, 4.5, 0.3);
  tryPlaceSign('Via Vacchereccia -> Signoria', -11.5, -36.5, -0.2);
  tryPlaceSign("Via de' Guicciardini", -74.5, 71.0, 0.45);
  tryPlaceSign('Lungarno degli Acciaioli', -62.0, 14.0, -0.45);
  tryPlaceSign('Lungarno degli Archibusieri', -10.5, 41.0, -0.45);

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

  // ---- 7. Tuscan Trees (off streets & bridge entrances) & Arno Boats ----------------------------------
  const trees = createTreeLibrary(H);
  const treeKinds = [trees.cypress, trees.pine, trees.olive];
  (DATA.trees || []).forEach((t, idx) => {
    const [tx, tz] = toXZ([t[0], t[1]]);
    if (Math.abs(tx) > 98 || Math.abs(tz) > 98 || inRiver(tx, tz)) return;
    if (onPonteVecchioCorridor(tx, tz, 4.5, 5.5)) return;
    if (inAnyStreet(tx, tz, 0.25) || inAnyBuilding(tx, tz, 0.4)) return;
    const tk = treeKinds[idx % treeKinds.length];
    const sc = 0.6 + (idx % 5) * 0.07;
    const h = H.popup(tk.pts, null, {
      x: tx, z: tz, cross: true, sway: 0.65, scale: sc, solid: 0.4, materials: tk.materials,
    });
    revealItems.push({ h, x: tx, z: tz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.06 });
  });

  const boatPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.poly(gg, [[-1.15, 0.34], [1.15, 0.34], [0.76, 0], [-0.76, 0]]);
    D.rect(gg, -0.42, 0.32, 0.84, 0.14, 0.04);
  }, { w: 2.4, h: 0.56, name: 'arno-boat' });
  const boatMats = H.printed(boatPts, (P) => {
    const { box, g } = P;
    P.fill('#9e6038');
    P.marks('stripe', { color: '#583118', alpha: 0.45, size: 0.1 });
    P.draw(() => { g.fillStyle = '#f2e6cc'; g.fillRect(box.x0, box.y0 + box.h * 0.42, box.w, box.h * 0.14); });
    P.innerShade(PAL.ink, { alpha: 0.3, blurPx: 6 });
  }, { res: 0.8 });

  (DATA.boats || []).filter((_, i) => i % 5 === 0).forEach((bt) => {
    const [bx, bz] = toXZ([bt.x, bt.y]);
    if (Math.abs(bx) > 95 || Math.abs(bz) > 95 || !inRiver(bx, bz) || onPonteVecchioCorridor(bx, bz, 3.0, 5.5)) return;
    // Keep boats inset from riverbanks so none sit awkwardly on the rim
    if (!inRiver(bx + 1.4, bz) || !inRiver(bx - 1.4, bz) || !inRiver(bx, bz + 1.4) || !inRiver(bx, bz - 1.4)) return;
    const h = H.popup(boatPts, null, {
      x: bx, z: bz, yaw: -0.46 + (rnd() - 0.5) * 0.3, scale: 0.85, sway: 0.35, materials: boatMats,
    });
    revealItems.push({ h, x: bx, z: bz, isBridgeDeck: false, target: 0, flipT: -9, jit: (rnd() - 0.5) * 0.05 });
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
  node: heroContainer, height: 2.35, x: HERO_START[0], z: HERO_START[1],
  yaw: Math.atan2(pvDir[0], pvDir[1]), sway: 0.14, scale: 0.82,
});
H.setHero(hero, { stride: (w, g) => activeDoll?.userData.stride?.(w, g), turn: 'yaw', step: 0.88 });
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
  life.fallers({ count: 30, cut: 'leaf', colors: ['#c88246', '#9fb07c', '#b55538'], size: [0.14, 0.2], land: 8 });
  life.cloudShadows({ count: 3 });
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));
}

// ---- 10. Tight Pop-Up Book Reveal & Behind-Hero Fold-Back (Starts All Closed!) ------------------------
const R = 16;
const BIAS = 0.42 * R;   // pop-up bubble centered ahead of walking direction
const NEAR = 9.0;        // only immediate buildings right beside the traveler stand up
const BEHIND = 7.0;      // fold back flat behind the traveler
const OUT = 18.5;        // fold back once outside the tight bubble
const ROPE = 1.2;
const REFLIP = 8.5;

const anchor = { x: HERO_START[0], z: HERO_START[1] };
const head = { x: pvDir[0], z: pvDir[1] };
let hasMovedOnce = false;
let firstReveal = true;

function updateSpotLabel(hx, hz) {
  const el = document.getElementById('spotLabel');
  if (!el) return;
  if (hx > 14 && hx < 62 && hz < -10 && hz > -60) {
    el.textContent = '领主广场 (Piazza della Signoria) · 旧宫、佣兵凉廊与海神喷泉';
  } else if (hx > 18 && hx < 46 && hz >= -10 && hz < 36) {
    el.textContent = '乌菲兹广场 (Piazzale degli Uffizi) · 美术馆长廊';
  } else if (onPonteVecchioCorridor(hx, hz, 0, 3.2)) {
    const distMid = Math.hypot(hx - PV_CENTER[0], hz - PV_CENTER[1]);
    el.textContent = distMid < 7
      ? '老桥中央观景拱廊 (Ponte Vecchio) · 切利尼半身像'
      : '正在跨过老桥 (Ponte Vecchio) · 金匠铺与瓦萨里走廊';
  } else if (hz < 22 && hx < 14) {
    el.textContent = '波尔圣玛丽亚街 / 瓦凯雷恰街 · 通往领主广场';
  } else {
    el.textContent = '奥尔特拉诺南岸 · 按方向键行走，前方建筑将从纸面翻起';
  }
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
  const nearBridgeDeck = onPonteVecchioCorridor(fx, fz, 8, 10) || Math.hypot(fx - PV_CENTER[0], fz - PV_CENTER[1]) < 26;

  for (const it of revealItems) {
    const dT = Math.hypot(it.x - fx, it.z - fz);
    const dF = Math.hypot(it.x - ax, it.z - az);
    const back = -((it.x - fx) * ux + (it.z - fz) * uz);

    let want = it.target;
    if (it.isBridgeDeck && nearBridgeDeck) {
      want = 1;
    } else if ((dF < R || dT < NEAR) && back < BEHIND) {
      want = 1;
    } else if (back > BEHIND + 1.2 || (dT > OUT && dF >= R + 2.5)) {
      want = 0;
    }

    if (want === it.target) continue;
    if (!firstReveal && time - it.flipT < 1.1 && !(want === 1 && dT < REFLIP)) continue;

    it.target = want;
    it.flipT = time;
    const delay = want === 1
      ? Math.max(0, (dT / 10) * 0.055 + it.jit)
      : Math.max(0, 0.05 + Math.max(0, back - BEHIND) * 0.015 + Math.abs(it.jit));
    H.fold(it.h, want === 1, delay);
  }
  firstReveal = false;
}

H.onStep((time, dt) => stepReveal(time, dt));
H.onRestart(() => {
  anchor.x = HERO_START[0]; anchor.z = HERO_START[1];
  head.x = pvDir[0]; head.z = pvDir[1];
  hasMovedOnce = false;
  firstReveal = true;
  for (const it of revealItems) { it.target = 0; it.flipT = -9; }
  hero.reset(1);
});

// ---- 11. UI Controls Wiring ---------------------------------------------------------------------------
const btnGoBridge = document.getElementById('goBridge');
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

if (btnGoBridge) btnGoBridge.addEventListener('click', () => teleportTo(HERO_START[0], HERO_START[1], pvDir));
if (btnGoSignoria) btnGoSignoria.addEventListener('click', () => teleportTo(SIGNORIA_SPOT[0], SIGNORIA_SPOT[1], [0.85, 0.5]));
if (btnFold && btnFull) {
  btnFold.addEventListener('click', () => {
    foldBackEnabled = true;
    btnFold.classList.add('active'); btnFull.classList.remove('active');
    hasMovedOnce = false;
    for (const it of revealItems) {
      it.target = 0; it.flipT = -9;
      H.fold(it.h, false, 0);
    }
  });
  btnFull.addEventListener('click', () => {
    foldBackEnabled = false;
    btnFull.classList.add('active'); btnFold.classList.remove('active');
  });
}

H.start();
hero.reset(1);
// All buildings remain CLOSED (p = 0) at startup until the user walks with Arrow keys!
} catch (err) {
  console.error('SCENE_INIT_ERROR:', err);
  const el = document.getElementById('spotLabel');
  if (el) el.textContent = 'Init Error: ' + (err?.stack || err?.message || err);
}
