// florence-kit.js — Realistic Florentine papercraft builders:
// - Clip-free, natural inward-folding origami buildings (zero interpenetration with neighbors or ground)
// - Hand-built Ponte Vecchio (12 staggered botteghe + Cellini loggia + segmented Corridoio Vasariano)
// - Hand-built Piazza della Signoria landmarks: Palazzo Vecchio + Torre di Arnolfo, Loggia dei Lanzi, Fountain of Neptune
// - Authentic Florentine white-marble street signs (targhe stradali) for every street
// - 3D Florentine traveler doll
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

export const PAL = {
  page: '#f6efe0',
  groundLight: '#e4d8c0',
  groundDark: '#d1c3a7',
  paving: '#d7ccb6',
  pavingWarm: '#dfd5c0',
  pavingSignoria: '#d4c9b4',
  pavingJoint: '#9e9078',
  road: '#c9bea9',
  water: '#5d8a7e',
  waterDeep: '#3f685f',
  waterFoam: '#efe6d2',
  walls: ['#ebd5b0', '#e4c291', '#d99a6e', '#e7d2aa', '#d18762', '#ede0c6', '#dfc399'],
  roofs: ['#b55538', '#a3482f', '#bf6443', '#96422b', '#b85c3d'],
  shutters: ['#35583c', '#426646', '#2c4a35'],
  stone: '#c7b89c',
  stoneLight: '#d8ccb2',
  stoneDark: '#8f7f64',
  pietraForte: '#c2b08e',
  pietraSerena: '#8c8a82',
  marble: '#f2ece0',
  wood: '#7c4c2d',
  ink: '#2f1e12',
  leak: '#8f552b',
  glass: '#34444a',
  glassLit: '#5b6c72',
  glow: '#ffd68a',
  awnings: ['#994630', '#385d40', '#b8853e', '#ede2cb'],
  foliage: {
    cypress: ['#435f3b', '#547147'],
    pine: ['#537343', '#69864f'],
    olive: ['#7f9466', '#97a97a'],
  },
};

const sm5 = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

// ---- Shared Florentine Facade & Roof Printers ---------------------------------------------------------
function drawFlorentineWindows(P, { cols, rows, wallH, yStart, shutterCol, arched = false, pietraFrame = true, glow = true }) {
  const { box, g } = P;
  const ww = Math.min(box.w / (cols * 2.5), 0.65);
  const wh = Math.min((wallH - yStart) / (rows * 1.68), 1.05);
  if (ww < 0.14 || wh < 0.18) return;

  for (let r = 0; r < rows; r++) {
    const wy = box.y0 + yStart + ((r + 0.42) / rows) * (wallH - yStart - wh * 0.25);
    for (let c = 0; c < cols; c++) {
      const wx = box.x0 + ((c + 0.5) / cols) * box.w;
      const sx = wx - ww / 2;

      if (pietraFrame) {
        g.fillStyle = P2.shade(PAL.pietraSerena, 0.24);
        g.fillRect(sx - 0.07, wy - 0.09, ww + 0.14, 0.09);
        g.fillRect(sx - 0.05, wy + wh, ww + 0.1, 0.07);
      }

      if (shutterCol) {
        const sw = ww * 0.45;
        g.fillStyle = shutterCol;
        g.fillRect(sx - sw - 0.03, wy, sw, wh);
        g.fillRect(sx + ww + 0.03, wy, sw, wh);
        g.strokeStyle = P2.shade(shutterCol, -0.35);
        g.lineWidth = Math.max(0.024, ww * 0.05);
        for (let k = 1; k < 5; k++) {
          const ly = wy + (wh * k) / 5;
          g.beginPath();
          g.moveTo(sx - sw - 0.02, ly); g.lineTo(sx - 0.04, ly);
          g.moveTo(sx + ww + 0.04, ly); g.lineTo(sx + ww + sw + 0.02, ly);
          g.stroke();
        }
      }

      g.fillStyle = PAL.glass;
      if (arched) {
        g.beginPath();
        g.moveTo(sx, wy);
        g.lineTo(sx, wy + wh * 0.62);
        g.arc(wx, wy + wh * 0.62, ww / 2, Math.PI, 0, true);
        g.lineTo(sx + ww, wy);
        g.closePath();
        g.fill();
      } else {
        g.fillRect(sx, wy, ww, wh);
        g.fillStyle = P2.rgba(PAL.glassLit, 0.35);
        g.fillRect(sx + 0.03, wy + wh * 0.55, ww - 0.06, wh * 0.4);
        g.strokeStyle = '#efe5cf';
        g.lineWidth = Math.max(0.022, ww * 0.045);
        g.beginPath();
        g.moveTo(wx, wy); g.lineTo(wx, wy + wh);
        g.moveTo(sx, wy + wh * 0.52); g.lineTo(sx + ww, wy + wh * 0.52);
        g.stroke();
      }

      if (glow && ((r + c) % 4 === 0)) {
        P.glow((gg) => {
          gg.fillStyle = PAL.glow;
          gg.fillRect(sx + 0.05, wy + 0.05, ww - 0.1, wh * 0.78);
        });
      }
    }
  }
}

export function paintTuscanWall({
  wall, shutter, levels = 3, wallH = 6, shop = false, tower = false, church = false,
  awningCol = '#994630',
} = {}) {
  return (P) => {
    const { box, g } = P;
    const base = tower ? PAL.stone : (church ? '#eae0c8' : wall);
    P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.13), 0.55);

    if (tower) {
      P.marks('brick', { color: P2.shade(base, -0.36), alpha: 0.46, size: 0.14 });
      P.layer((gg) => {
        gg.fillStyle = P2.shade(base, -0.18);
        gg.fillRect(box.x0 - 0.1, box.y1 - 0.52, box.w + 0.2, 0.22);
        gg.fillStyle = P2.shade(base, -0.32);
        const nC = Math.max(3, Math.round(box.w / 0.75));
        for (let i = 0; i < nC; i++) {
          const cx = box.x0 + ((i + 0.5) / nC) * box.w;
          gg.fillRect(cx - 0.1, box.y1 - 0.74, 0.2, 0.24);
        }
      }, base, { lip: 0.6, depth: 0.7 });
      drawFlorentineWindows(P, {
        cols: Math.max(1, Math.min(3, Math.round(box.w / 2.2))),
        rows: Math.max(2, Math.min(5, Math.round(levels))),
        wallH, yStart: 1.4, shutterCol: null, arched: true, pietraFrame: false, glow: false,
      });
      P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 8 });
      return;
    }

    if (church) {
      P.marks('brick', { color: P2.shade(base, -0.2), alpha: 0.22, size: 0.15 });
      const cx = (box.x0 + box.x1) / 2;
      P.layer((gg) => {
        gg.fillStyle = P2.shade('#d9ccb2', -0.08);
        gg.fillRect(box.x0 - 0.1, box.y0 + wallH * 0.48, box.w + 0.2, 0.22);
        gg.fillRect(box.x0 - 0.1, box.y1 - 0.28, box.w + 0.2, 0.28);
        for (const f of [0.14, 0.36, 0.64, 0.86]) gg.fillRect(box.x0 + box.w * f - 0.14, box.y0, 0.28, wallH * 0.92);
      }, '#d9ccb2', { lip: 0.6, depth: 0.6 });
      P.draw((gg) => {
        const dw = Math.min(box.w * 0.22, 1.4);
        gg.fillStyle = PAL.wood;
        gg.beginPath();
        gg.moveTo(cx - dw / 2, box.y0);
        gg.lineTo(cx - dw / 2, box.y0 + 1.45);
        gg.arc(cx, box.y0 + 1.45, dw / 2, Math.PI, 0, true);
        gg.lineTo(cx + dw / 2, box.y0);
        gg.closePath();
        gg.fill();
        gg.fillStyle = PAL.stoneDark;
        gg.beginPath(); gg.arc(cx, box.y0 + wallH * 0.72, Math.min(box.w * 0.11, 0.75), 0, Math.PI * 2); gg.fill();
        gg.fillStyle = PAL.glass;
        gg.beginPath(); gg.arc(cx, box.y0 + wallH * 0.72, Math.min(box.w * 0.08, 0.56), 0, Math.PI * 2); gg.fill();
      });
      P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 8 });
      return;
    }

    const gfH = Math.min(wallH * 0.33, 1.85);
    P.layer((gg) => {
      gg.fillStyle = P2.shade(PAL.stoneLight, -0.06);
      gg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, gfH);
      gg.fillStyle = P2.shade(PAL.stone, -0.04);
      gg.fillRect(box.x0 - 0.1, box.y0 + gfH - 0.12, box.w + 0.2, 0.14);
      if (levels >= 4) gg.fillRect(box.x0 - 0.1, box.y0 + gfH + (wallH - gfH) * 0.48, box.w + 0.2, 0.09);
      gg.fillStyle = P2.shade(PAL.wood, 0.1);
      gg.fillRect(box.x0 - 0.1, box.y1 - 0.2, box.w + 0.2, 0.2);
    }, base, { lip: 0.6, depth: 0.6 });

    P.marks('brick', {
      color: P2.shade(PAL.stoneDark, -0.2), alpha: 0.26, size: 0.12,
      region: { x0: box.x0, y0: box.y0, x1: box.x1, y1: box.y0 + gfH },
    });

    const cols = Math.max(1, Math.min(5, Math.round(box.w / 2.2)));
    const rows = Math.max(1, Math.min(5, Math.round(levels) - 1));

    if (shop) {
      const nS = Math.max(1, Math.min(3, Math.floor(box.w / 2.4)));
      for (let i = 0; i < nS; i++) {
        const sx = box.x0 + ((i + 0.5) / nS) * box.w;
        const sw = Math.min(box.w / (nS * 1.48), 1.45);
        P.draw((gg) => {
          gg.fillStyle = '#473022';
          gg.beginPath();
          gg.moveTo(sx - sw / 2, box.y0);
          gg.lineTo(sx - sw / 2, box.y0 + gfH * 0.54);
          gg.arc(sx, box.y0 + gfH * 0.54, sw / 2, Math.PI, 0, true);
          gg.lineTo(sx + sw / 2, box.y0);
          gg.closePath();
          gg.fill();
          gg.fillStyle = '#6f5c48';
          gg.fillRect(sx - sw * 0.36, box.y0 + 0.2, sw * 0.72, gfH * 0.42);
        });
        P.layer((gg) => {
          gg.fillStyle = awningCol;
          gg.fillRect(sx - sw * 0.56, box.y0 + gfH * 0.68, sw * 1.12, 0.24);
          gg.fillStyle = '#f5ecd8';
          for (let s = 0; s < 4; s += 2) {
            const stw = (sw * 1.12) / 4;
            gg.fillRect(sx - sw * 0.56 + s * stw, box.y0 + gfH * 0.68, stw * 0.48, 0.24);
          }
        }, awningCol, { lip: 0.55, depth: 0.6 });
      }
    } else {
      P.draw((gg) => {
        const cx = (box.x0 + box.x1) / 2;
        const dw = Math.min(box.w * 0.24, 0.9);
        gg.fillStyle = PAL.wood;
        gg.beginPath();
        gg.moveTo(cx - dw / 2, box.y0);
        gg.lineTo(cx - dw / 2, box.y0 + gfH * 0.56);
        gg.arc(cx, box.y0 + gfH * 0.56, dw / 2, Math.PI, 0, true);
        gg.lineTo(cx + dw / 2, box.y0);
        gg.closePath();
        gg.fill();
      });
    }

    drawFlorentineWindows(P, {
      cols, rows, wallH, yStart: gfH + 0.2, shutterCol: shutter, arched: false, pietraFrame: true, glow: true,
    });
    P.innerShade(PAL.ink, { alpha: 0.22, blurPx: 8 });
  };
}

export const SNOW_MAT = new THREE.MeshLambertMaterial({ color: '#f4f8fd' });
const UNIT_SNOW_BOX = new THREE.BoxGeometry(1, 1, 1);
export function addSnowCap(parent, w, h, d, x = 0, y = 0, z = 0, { rx = 0, ry = 0, rz = 0 } = {}) {
  const m = new THREE.Mesh(UNIT_SNOW_BOX, SNOW_MAT);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = false;
  m.receiveShadow = true;
  m.visible = false;
  m.userData.isSnowCap = true;
  parent.add(m);
  return m;
}

export function paintTerracottaRoof(roofCol) {
  return (P) => {
    const { box } = P;
    P.gradient(P2.shade(roofCol, 0.14), P2.shade(roofCol, -0.18), 0.5);
    const rows = Math.max(3, Math.min(9, Math.round(box.h / 0.55)));
    P.layer((gg) => {
      for (let i = 0; i < rows; i++) {
        gg.fillStyle = i % 2 ? P2.shade(roofCol, -0.08) : P2.shade(roofCol, 0.06);
        const y = box.y0 + (i / rows) * box.h;
        gg.fillRect(box.x0 - 0.05, y, box.w + 0.1, box.h / rows - 0.035);
      }
    }, roofCol, { lip: 0.6, depth: 0.72 });
    P.marks('scallop', { color: P2.shade(roofCol, -0.36), alpha: 0.34, size: 0.15 });
    P.innerShade(PAL.ink, { alpha: 0.2, blurPx: 6 });
  };
}

export function paintSnowyRoof(roofCol) {
  return (P) => {
    const { box, g: gg } = P;
    // Warm terracotta eaves peeking at the very bottom edge, with 86% thick northern snow blanket on top!
    P.gradient(P2.shade(roofCol, 0.06), P2.shade(roofCol, -0.18), 0.5);
    gg.fillStyle = '#f6faff';
    gg.fillRect(box.x0 - 0.05, box.y0 + box.h * 0.13, box.w + 0.1, box.h * 0.89);
    // Soft drifted cool-blue snow ridges & fluffy scalloped eave overhang
    gg.fillStyle = '#dce8f6';
    gg.fillRect(box.x0 - 0.05, box.y0 + box.h * 0.13, box.w + 0.1, box.h * 0.11);
    gg.fillRect(box.x0 - 0.05, box.y0 + box.h * 0.52, box.w + 0.1, box.h * 0.07);
    gg.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) {
      const cx = box.x0 + ((i + 0.5) / 6) * box.w;
      gg.beginPath();
      gg.ellipse(cx, box.y0 + box.h * 0.14, box.w * 0.11, box.h * 0.055, 0, 0, Math.PI * 2);
      gg.fill();
    }
    P.innerShade('#7e96b4', { alpha: 0.18, blurPx: 5 });
  };
}

// ---- Pre-Printed Material Pool for Fast 480m City Build (Zero Startup Lag!) ---------------------------
export function createMaterialPool(H) {
  const unitRect = P2.shape.rect(1, 1);
  const makeMat = (paint, res = 1.0) => makeCard(unitRect, {
    paint, paper: H.paper, seed: Math.floor(Math.random() * 9999) + 1,
    thickness: 0.08, edgeWidth: 0.02, back: 'kraft', pxPerUnit: Math.round(256 * res), effects: 1,
  }).material;

  const walls = [];
  for (let i = 0; i < 6; i++) {
    walls.push(makeMat(paintTuscanWall({
      wall: PAL.walls[i % PAL.walls.length],
      shutter: PAL.shutters[i % PAL.shutters.length],
      levels: 3 + (i % 3), wallH: 6, shop: i % 2 === 0,
      awningCol: PAL.awnings[i % PAL.awnings.length],
    }), 0.85));
  }
  const towerMat = makeMat(paintTuscanWall({ wall: PAL.stone, levels: 5, wallH: 8, tower: true }), 0.85);
  const churchMat = makeMat(paintTuscanWall({ wall: '#eae0c8', levels: 3, wallH: 7, church: true }), 0.85);
  const roofs = PAL.roofs.slice(0, 4).map((col) => makeMat(paintTerracottaRoof(col), 0.75));
  const snowRoofs = PAL.roofs.slice(0, 4).map((col) => makeMat(paintSnowyRoof(col), 0.75));
  const origRoofMaps = roofs.map((m) => (Array.isArray(m) ? m[0].map : m.map));
  const snowRoofMaps = snowRoofs.map((m) => (Array.isArray(m) ? m[0].map : m.map));
  const setSnow = (on) => {
    roofs.forEach((m, i) => {
      const target = Array.isArray(m) ? m[0] : m;
      const next = on ? snowRoofMaps[i] : origRoofMaps[i];
      if (target.map !== next) { target.map = next; target.needsUpdate = true; }
    });
  };
  return { walls, towerMat, churchMat, roofs, setSnow };
}

/**
 * Authentic Papercraft Skill Rigid-Card Box-Fold House (mounted on H.popup's 90° page hinge, self: false!):
 * - Pure rigid-card crease hinges ONLY (ZERO scale.y squashing, following papercraft motion.md Law #1!).
 * - NEVER vanishes at p = 0: the printed front facade lies flat face-up on the page with the gable walls
 *   and accordion-folded roof tucked cleanly behind it (compact w x wallH flat footprint!).
 * - Opening (p: 0 -> 1 via FlapSpring): the rigid facade snaps up 90° off the page with 4.5 Hz paper quiver,
 *   side gables swing out 90° on vertical corner creases (0.08 -> 0.58), back wall closes, and the two
 *   pitched terracotta roof flaps unfold up & over the top on their eave & ridge creases (0.34 -> 0.96)!
 */
export function buildOrigamiHouse({ w, d, wallH, roofH, wallMat, roofMat, overhang = 0.16 }) {
  const g = new THREE.Group();
  const unitRect = P2.shape.rect(1, 1);
  const T = 0.075;

  const makeScaledPanel = (pw, ph, mats) => {
    const m = makeCard(unitRect, { materials: mats, thickness: T });
    m.scale.set(pw, ph, 1);
    return m;
  };

  // Front facade standing on the page hinge line (z = 0)
  const front = makeScaledPanel(w, wallH, wallMat);

  // Side walls hinged to front facade's left & right vertical edges (staggered Z so zero coplanar Z-fighting folded!)
  const right = new THREE.Group(); right.position.set(w / 2, 0, -T * 1.15);
  const rWall = makeScaledPanel(d, wallH, wallMat); rWall.position.x = d / 2;
  right.add(rWall);

  const left = new THREE.Group(); left.position.set(-w / 2, 0, -T * 2.25);
  const lWall = makeScaledPanel(d, wallH, wallMat); lWall.position.x = -d / 2;
  left.add(lWall);

  // Rear wall hinged to right side wall's far edge so it folds flat with the net
  const backPiv = new THREE.Group(); backPiv.position.set(d, 0, 0);
  const bWall = makeScaledPanel(w, wallH, wallMat); bWall.position.x = w / 2;
  backPiv.add(bWall);
  right.add(backPiv);

  // Pitched terracotta roof slopes hinged at front top eave (roofF) & ridge (roofB):
  // Folded accordion-flat behind the facade at p = 0, then unfolding smoothly over the gable walls!
  const phi = Math.atan2(roofH, d / 2);
  const S = Math.hypot(d / 2, roofH);
  const L = S + overhang;

  const roofF = new THREE.Group(); roofF.position.set(0, wallH, -T * 0.45);
  const rfM = makeScaledPanel(w + 2 * overhang, L, roofMat); rfM.position.y = -overhang * 0.5;
  roofF.add(rfM);

  const roofB = new THREE.Group(); roofB.position.set(0, S, 0);
  const rbM = makeScaledPanel(w + 2 * overhang, L, roofMat);
  roofB.add(rbM);
  roofF.add(roofB);

  g.add(front, right, left, roofF);

  // Optional wrought-iron Florentine wall sconce lantern attached to unscaled `g` (flush against front wall at z = +0.02, projecting outward into street!)
  let lampCard = null;
  if (arguments[0].wallLamp) {
    lampCard = makeCard(arguments[0].wallLamp.pts, {
      materials: arguments[0].wallLamp.materials, thickness: 0.05,
    });
    lampCard.position.set(0, Math.min(wallH * 0.52, 2.2), 0.38);
    lampCard.rotation.y = -Math.PI / 2;
    g.add(lampCard);
  }

  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const k1 = sm5(0.08, 0.58, k);
    const k2 = sm5(0.32, 0.96, k);
    const over = k > 1 ? (k - 1) : 0;

    // Lift front facade slightly proud of ground/snow when lying flat; settle flush to z=0 when standing
    front.position.z = 0.05 * (1 - Math.min(1, k));

    // Gables swing out 90° from folded flat behind facade (±PI -> ±PI/2); hidden when flat to prevent Z-fighting
    right.rotation.y = Math.PI - (Math.PI / 2) * k1;
    left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
    backPiv.rotation.y = (Math.PI / 2) * k1;
    right.visible = left.visible = k1 > 0.015;
    backPiv.visible = k1 > 0.14;

    // Roof slopes slide cleanly behind facade as they close & hide when flat so zero sub-layers flicker
    roofF.position.z = -T * 0.45 * k2 - T * 1.35 * (1 - k2);
    roofB.position.z = -T * 1.15 * (1 - k2);
    roofF.visible = k2 > 0.015;
    const fTarget = -(Math.PI / 2 - phi);
    const bTarget = -2 * phi;
    roofF.rotation.x = -Math.PI + (fTarget + Math.PI) * k2 + over * 0.18;
    roofB.rotation.x = Math.PI + (bTarget - Math.PI) * k2 - over * 0.12;
    if (lampCard) lampCard.visible = k > 0.08;
  };
  g.userData.follow(0);
  return g;
}

// ---- Shared 3D Architectural Pedestal & Multi-Part Sculpted Papercraft Helper -------------------------
function buildMarblePlinth({ w = 1.15, d = 1.0, h = 1.25, panelCol = '#8a423e', nicheGold = false } = {}) {
  const g = new THREE.Group();
  const mBase = new THREE.MeshLambertMaterial({ color: '#e6dcc8' });
  const mTop = new THREE.MeshLambertMaterial({ color: '#f5efe2' });
  const mPanel = new THREE.MeshLambertMaterial({ color: panelCol });

  // Stepped bottom plinth base
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.24, 0.16, d + 0.24), mBase);
  base.position.y = 0.08; base.castShadow = base.receiveShadow = true;

  // Main marble shaft
  const shaftH = Math.max(0.24, h - 0.3);
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(w, shaftH, d), mTop);
  shaft.position.y = 0.16 + shaftH / 2; shaft.castShadow = shaft.receiveShadow = true;

  // Overhanging classical top cornice + winter snow pillow cap (visible in Snow mood!)
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.14, d + 0.2), mTop);
  cornice.position.y = h - 0.07; cornice.castShadow = cornice.receiveShadow = true;
  addSnowCap(g, w + 0.22, 0.11, d + 0.22, 0, h + 0.03, 0);

  g.add(base, shaft, cornice);

  // Recessed porphyry-red / bronze relief panels on all 4 sides
  if (panelCol) {
    const pH = shaftH * 0.68;
    const pY = 0.16 + shaftH / 2;
    const pFrontBack = new THREE.Mesh(new THREE.BoxGeometry(w * 0.62, pH, d + 0.04), mPanel);
    pFrontBack.position.y = pY;
    const pSides = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, pH, d * 0.62), mPanel);
    pSides.position.y = pY;
    g.add(pFrontBack, pSides);
    if (nicheGold) {
      const gMat = new THREE.MeshLambertMaterial({ color: '#d8b454' });
      const gem = new THREE.Mesh(new THREE.BoxGeometry(w * 0.22, pH * 0.56, d + 0.07), gMat);
      gem.position.y = pY;
      g.add(gem);
    }
  }
  return g;
}

function makeStatueCard(paper, piece, seed, { x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, parent, name = 'st', T = 0.072 } = {}) {
  const m = makeCard(piece[0], {
    paint: piece[1], paper, seed, thickness: T, edgeWidth: 0.042,
    back: 'mirror', contact: null, pxPerUnit: 72,
  });
  m.name = name;
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (parent) parent.add(m);
  return m;
}

// ---- Hand-Built Piazza della Signoria Landmarks -------------------------------------------------------

/**
 * Palazzo Vecchio & 94m Torre di Arnolfo (hand-built multi-stage inward origami landmark):
 * - Massive rusticated pietra forte fortress body with gothic bifore arched windows
 * - Overhanging crenellated gallery (ballatoio) supported on stone corbels
 * - Iconic off-center Torre di Arnolfo with square clock face, upper watch gallery, and bell-tower spire!
 */
export function buildPalazzoVecchio({ paper, w = 22, d = 16, seed = 900 }) {
  const g = new THREE.Group();
  const baseH = 9.2;
  const baseOpts = { paper, thickness: 0.1, edgeWidth: 0.06, back: 'kraft', pxPerUnit: 30, effects: 1 };

  const paintFortress = (P) => {
    const { box, g: gg } = P;
    P.gradient('#cbb996', '#b39e7a', 0.55);
    P.marks('brick', { color: '#786446', alpha: 0.45, size: 0.13 });
    // Overhanging stone corbel gallery & Guelph square crenellations at top
    P.layer((lg) => {
      lg.fillStyle = '#baa682';
      lg.fillRect(box.x0 - 0.1, box.y1 - 1.35, box.w + 0.2, 1.35);
      // Corbel arches under gallery
      lg.fillStyle = '#6f5c41';
      const nCorb = Math.max(8, Math.round(box.w / 0.85));
      for (let i = 0; i < nCorb; i++) {
        const cx = box.x0 + ((i + 0.5) / nCorb) * box.w;
        lg.beginPath(); lg.arc(cx, box.y1 - 1.35, 0.24, 0, Math.PI, false); lg.fill();
      }
      // Square merlons (crenellations)
      lg.fillStyle = '#cbb996';
      for (let i = 0; i < nCorb; i += 2) {
        const cx = box.x0 + (i / nCorb) * box.w;
        lg.fillRect(cx, box.y1 - 0.45, box.w / nCorb, 0.48);
      }
    }, '#baa682', { lip: 0.6, depth: 0.75 });
    // Two rows of Gothic bifore double-arched windows
    drawFlorentineWindows(P, {
      cols: Math.max(4, Math.round(box.w / 2.8)), rows: 2, wallH: baseH - 1.6,
      yStart: 2.8, shutterCol: null, arched: true, pietraFrame: true, glow: true,
    });
    // Monumental arched entrance portal + iconic cobalt-blue & gold Medici sunburst crest above door
    gg.fillStyle = '#5a3a22';
    const cx = (box.x0 + box.x1) / 2;
    gg.beginPath();
    gg.moveTo(cx - 1.0, box.y0); gg.lineTo(cx - 1.0, box.y0 + 1.85);
    gg.arc(cx, box.y0 + 1.85, 1.0, Math.PI, 0, true);
    gg.lineTo(cx + 1.0, box.y0); gg.closePath(); gg.fill();
    // Blue & gold IHS Medici sunburst lintel above the portal (as in real Palazzo Vecchio!)
    gg.fillStyle = '#ede5d2';
    gg.fillRect(cx - 1.75, box.y0 + 2.85, 3.5, 0.92);
    gg.fillStyle = '#2d4b7a';
    gg.fillRect(cx - 1.55, box.y0 + 2.98, 3.1, 0.66);
    gg.fillStyle = '#e6c25a';
    gg.beginPath(); gg.arc(cx, box.y0 + 3.31, 0.27, 0, Math.PI * 2); gg.fill();
    gg.fillRect(cx - 1.25, box.y0 + 3.04, 0.42, 0.22);
    gg.fillRect(cx + 0.83, box.y0 + 3.04, 0.42, 0.22);
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 8 });
  };

  const paintTower = (P) => {
    const { box, g: gg } = P;
    P.gradient('#d0be9b', '#b49f7b', 0.5);
    P.marks('brick', { color: '#786446', alpha: 0.45, size: 0.14 });
    // Famous Palazzo Vecchio clock face on the lower-mid shaft
    const cx = (box.x0 + box.x1) / 2;
    gg.fillStyle = '#f2ead8';
    gg.beginPath(); gg.arc(cx, box.y0 + box.h * 0.45, Math.min(box.w * 0.28, 0.9), 0, Math.PI * 2); gg.fill();
    gg.strokeStyle = PAL.ink; gg.lineWidth = 0.08; gg.stroke();
    gg.beginPath(); gg.moveTo(cx, box.y0 + box.h * 0.45); gg.lineTo(cx + 0.45, box.y0 + box.h * 0.48); gg.stroke();
    // Upper corbelled Ghibelline swallowtail gallery
    P.layer((lg) => {
      lg.fillStyle = '#baa682';
      lg.fillRect(box.x0 - 0.1, box.y1 - 2.1, box.w + 0.2, 2.1);
      lg.fillStyle = '#382a1e';
      lg.fillRect(box.x0 + box.w * 0.24, box.y1 - 1.4, box.w * 0.52, 0.9);
    }, '#baa682', { lip: 0.65, depth: 0.75 });
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 8 });
  };

  // Main fortress walls (inward-folding)
  const fW = makeCard(P2.shape.rect(w, baseH), { ...baseOpts, seed: seed + 1, paint: paintFortress, folds: ['bottom'] });
  const bW = makeCard(P2.shape.rect(w, baseH), { ...baseOpts, seed: seed + 2, paint: paintFortress, folds: ['bottom'] });
  const rW = makeCard(P2.shape.rect(d, baseH), { ...baseOpts, seed: seed + 3, paint: paintFortress, folds: ['bottom'] });
  const lW = makeCard(P2.shape.rect(d, baseH), { ...baseOpts, seed: seed + 4, paint: paintFortress, folds: ['bottom'] });

  const pF = new THREE.Group(); pF.position.set(0, 0, d / 2); pF.rotation.order = 'YXZ'; pF.add(fW);
  const pB = new THREE.Group(); pB.position.set(0, 0, -d / 2); pB.rotation.order = 'YXZ'; pB.rotation.y = Math.PI; pB.add(bW);
  const pR = new THREE.Group(); pR.position.set(w / 2, 0, 0); pR.rotation.order = 'YXZ'; pR.rotation.y = Math.PI / 2; pR.add(rW);
  const pL = new THREE.Group(); pL.position.set(-w / 2, 0, 0); pL.rotation.order = 'YXZ'; pL.rotation.y = -Math.PI / 2; pL.add(lW);

  // Terracotta hipped/flat courtyard roof lid
  const lid = makeCard(P2.shape.rect(w + 0.3, d + 0.3), {
    ...baseOpts, seed: seed + 5, paint: paintTerracottaRoof('#b55538'), folds: ['bottom'],
  });
  const lidPiv = new THREE.Group(); lidPiv.position.set(0, baseH, d / 2); lidPiv.add(lid);

  // Torre di Arnolfo (tall iconic tower rising off-center from the front gallery, aligned to OSM w361442653!)
  const tW = 3.6, tH = 12.8;
  const towerGrp = new THREE.Group();
  towerGrp.position.set(0.2, baseH - 0.5, d / 2 - tW * 0.45);
  const tWalls = [];
  for (let i = 0; i < 4; i++) {
    const tp = new THREE.Group();
    tp.rotation.order = 'YXZ';
    const ang = (i * Math.PI) / 2;
    tp.position.set(Math.sin(ang) * tW / 2, 0, Math.cos(ang) * tW / 2);
    tp.rotation.y = ang;
    tp.add(makeCard(P2.shape.rect(tW, tH), { ...baseOpts, seed: seed + 10 + i, paint: paintTower, folds: ['bottom'] }));
    towerGrp.add(tp);
    tWalls.push(tp);
  }
  // Tower pyramidal cap + spire
  const capH = 2.6;
  const capCard1 = makeCard([[-tW * 0.55, 0], [tW * 0.55, 0], [0, capH]], { ...baseOpts, seed: seed + 20, paint: paintTerracottaRoof('#a3482f'), back: 'mirror' });
  const capCard2 = makeCard([[-tW * 0.55, 0], [tW * 0.55, 0], [0, capH]], { ...baseOpts, seed: seed + 21, paint: paintTerracottaRoof('#a3482f'), back: 'mirror' });
  capCard2.rotation.y = Math.PI / 2;
  const capGrp = new THREE.Group(); capGrp.position.set(0, tH, 0); capGrp.add(capCard1, capCard2);
  // Thick northern snow cap on Torre di Arnolfo's spire & Palazzo Vecchio's roof terrace!
  addSnowCap(capGrp, tW * 0.92, 0.28, tW * 0.92, 0, 0.18, 0);
  const lidSnowWrap = new THREE.Group();
  lidPiv.add(lidSnowWrap);
  addSnowCap(lidSnowWrap, w + 0.2, d + 0.2, 0.26, 0, (d + 0.2) / 2, 0.16);
  towerGrp.add(capGrp);

  // Hero-grade multi-part 3D articulated sculptures on real 3D porphyry-red marble plinths + terracotta planters!
  const D = P2.draw2;
  const T = 0.072, GAP = 0.05, PROFILE = Math.PI / 2;
  const ext = (pc) => P2.bbox(pc[0]);
  const behind = (pc, z) => z - T / 2 - GAP - ext(pc).x1;

  // 1. Michelangelo's DAVID (Image 1 concept: cream pleated kilt, looped sling, kraft tree stump, curly hair, fluted round cap!)
  const buildDavidStatue = () => {
    const sg = new THREE.Group();
    const plH = 1.24;
    sg.add(buildMarblePlinth({ w: 1.08, d: 0.96, h: plH - 0.16, panelCol: '#8b4340' }));
    // Cream fluted round pedestal cap right under David's feet (matching Image 1!)
    const capMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.52, 0.18, 16),
      new THREE.MeshLambertMaterial({ color: '#f4ebda' }),
    );
    capMesh.position.y = plH - 0.08; capMesh.castShadow = capMesh.receiveShadow = true;
    sg.add(capMesh);

    const fig = new THREE.Group(); fig.position.y = plH + 0.01; sg.add(fig);
    const crHi = '#fbf5e6', crMid = '#efe3cb', crSh = '#d4c3a4', kraft = '#b49268', strap = '#a8845c', inkS = '#7a654a';

    // Kraft-brown paper tree stump behind right leg (Image 1 iconic detail!)
    const stumpPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(kraft); D.poly(gg, [[-0.24, 0], [0.22, 0], [0.16, 0.68], [-0.14, 0.68]]);
      gg.fillStyle = ink('#997750', 'print'); D.poly(gg, [[-0.16, 0.24], [-0.3, 0.34], [-0.24, 0.42], [-0.12, 0.32]]);
      gg.fillStyle = ink('#c8a87e', 'print'); D.ell(gg, -0.26, 0.38, 0.06, 0.05);
    }, { w: 0.68, h: 0.72, name: 'd-stump' });
    makeStatueCard(paper, stumpPc, seed + 29, { x: -0.24, y: 0, z: -0.06, parent: fig });

    // Bare contrapposto legs + pleated cream paper kilt/tunic + diagonal sash torso (tightly slotted at z = 0!)
    const bodyPc = (c, front) => P2.drawnPiece((gg, ink) => {
      // Legs in wide confident stance
      gg.fillStyle = ink(c); D.rect(gg, -0.25, 0, 0.19, 0.84, 0.06);
      gg.fillStyle = ink(c); D.poly(gg, [[0.08, 0], [0.27, 0], [0.2, 0.84], [0.02, 0.84]]);
      // Pleated cream classical paper kilt (Image 1 signature!)
      gg.fillStyle = ink(crHi); D.poly(gg, [[-0.34, 0.68], [0.34, 0.68], [0.28, 1.32], [-0.28, 1.32]]);
      gg.fillStyle = ink(crSh, 'print');
      D.rect(gg, -0.14, 0.7, 0.04, 0.6); D.rect(gg, 0.1, 0.7, 0.04, 0.6);
      gg.fillStyle = ink(crMid, 'print'); D.rect(gg, -0.28, 1.26, 0.56, 0.07);
      // Sculpted cream torso + diagonal kraft-tan sling strap
      gg.fillStyle = ink(c); D.poly(gg, [[-0.27, 1.3], [0.27, 1.3], [0.38, 2.02], [-0.38, 2.02]]);
      if (front) {
        gg.fillStyle = ink(crSh, 'print'); D.rect(gg, -0.22, 1.72, 0.44, 0.045);
        gg.fillStyle = ink(strap); D.poly(gg, [[0.14, 2.0], [0.26, 2.0], [-0.24, 1.36], [-0.3, 1.44]]);
      }
    }, { w: 0.84, h: 2.06, name: 'd-body' });
    makeStatueCard(paper, bodyPc(crHi, true), seed + 30, { y: 0, z: 0, parent: fig });
    makeStatueCard(paper, bodyPc(crMid, false), seed + 31, { y: 0, z: 0, ry: PROFILE, parent: fig });

    // Right arm relaxed at side
    const rArm = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crHi); D.rect(gg, -0.1, 0.14, 0.2, 0.86, 0.07);
      gg.fillStyle = ink(crMid); D.ell(gg, 0.02, 0.08, 0.1, 0.11);
    }, { w: 0.28, h: 1.04, name: 'd-rarm' });
    makeStatueCard(paper, rArm, seed + 32, { x: -0.4, y: 1.0, z: 0, rz: -0.06, parent: fig });

    // Left bent arm holding the dangling looped paper sling (Image 1 signature!)
    const lArmSling = P2.drawnPiece((gg, ink) => {
      // Dangling looped kraft-cream sling ribbon
      gg.fillStyle = ink(strap); D.poly(gg, [[0.02, 0.14], [0.16, 0.14], [0.12, 0.92], [0.02, 0.92]]);
      gg.fillStyle = ink(crMid); D.ell(gg, 0.09, 0.16, 0.11, 0.14);
      gg.fillStyle = ink(kraft, 'print'); D.ell(gg, 0.09, 0.16, 0.05, 0.07);
      // Bent arm raising hand to shoulder
      gg.fillStyle = ink(crHi); D.poly(gg, [[0.14, 0.56], [0.34, 0.56], [0.24, 0.96], [0.06, 0.96]]);
      gg.fillStyle = ink(crMid); D.ell(gg, 0.08, 0.96, 0.11, 0.09);
    }, { w: 0.58, h: 1.12, name: 'd-sling' });
    makeStatueCard(paper, lArmSling, seed + 33, { x: 0.34, y: 1.12, z: 0.03, parent: fig });

    // Curly cream-ivory head turned heroically to his left (Image 1!)
    const headPc = (front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crMid); D.ell(gg, 0, 0.38, 0.32, 0.34);
      // Fluffy sculpted curls
      gg.fillStyle = ink(crHi);
      D.ell(gg, -0.18, 0.56, 0.13, 0.12); D.ell(gg, 0, 0.64, 0.16, 0.12); D.ell(gg, 0.18, 0.56, 0.13, 0.12);
      D.ell(gg, -0.24, 0.4, 0.1, 0.12);
      if (front) {
        gg.fillStyle = ink(crHi); D.ell(gg, 0.02, 0.32, 0.22, 0.24);
        gg.fillStyle = ink(inkS, 'print'); D.ell(gg, -0.05, 0.35, 0.028, 0.03); D.ell(gg, 0.1, 0.35, 0.028, 0.03);
        gg.fillStyle = ink(crSh, 'print'); D.rect(gg, 0.02, 0.24, 0.035, 0.09);
      }
    }, { w: 0.74, h: 0.78, name: 'd-head' });
    const hGrp = new THREE.Group(); hGrp.position.set(0, 1.98, 0); hGrp.rotation.y = 0.32; fig.add(hGrp);
    makeStatueCard(paper, headPc(true), seed + 34, { z: 0, parent: hGrp });
    makeStatueCard(paper, headPc(false), seed + 35, { z: 0, ry: PROFILE, parent: hGrp });
    return sg;
  };

  // 2. Bandinelli's HERCULES & CACUS (right of Palazzo Vecchio portal — matching the faceted cream origami concept art:
  //    bearded Hercules gripping kneeling Cacus's curly hair, rocky base flanked by two snarling wolf heads + Greek-key scroll frieze!)
  const buildHerculesStatue = () => {
    const sg = new THREE.Group();
    const plH = 1.24;
    sg.add(buildMarblePlinth({ w: 1.24, d: 1.04, h: plH - 0.18, panelCol: '#8b4340' }));
    // Classical Greek-key / scroll frieze band + sculpted rocky paper base flanked by 2 snarling wolf heads!
    const frieze = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.2, 1.12),
      new THREE.MeshLambertMaterial({ color: '#f3ead9' }),
    );
    frieze.position.y = plH - 0.08; frieze.castShadow = frieze.receiveShadow = true;
    sg.add(frieze);

    const fig = new THREE.Group(); fig.position.y = plH + 0.01; sg.add(fig);
    const crHi = '#fcf7eb', crMid = '#efe4cf', crSh = '#d4c5aa', crDk = '#8f8068';

    // Rocky cream base with twin snarling wolf/dog heads on left & right corners (matching reference image!)
    const rockWolfPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crMid); D.poly(gg, [[-0.64, 0], [0.64, 0], [0.54, 0.26], [0, 0.34], [-0.54, 0.26]]);
      // Left snarling wolf head
      gg.fillStyle = ink(crHi); D.poly(gg, [[-0.68, 0.04], [-0.36, 0.04], [-0.38, 0.34], [-0.58, 0.32]]);
      gg.fillStyle = ink(crSh, 'print'); D.poly(gg, [[-0.62, 0.3], [-0.56, 0.42], [-0.48, 0.32]]); // ear
      gg.fillStyle = ink(crDk, 'print'); D.ell(gg, -0.56, 0.24, 0.03, 0.025); D.rect(gg, -0.66, 0.11, 0.14, 0.05);
      // Right snarling wolf head (jaws open!)
      gg.fillStyle = ink(crHi); D.poly(gg, [[0.36, 0.04], [0.7, 0.04], [0.62, 0.32], [0.38, 0.34]]);
      gg.fillStyle = ink(crSh, 'print'); D.poly(gg, [[0.48, 0.32], [0.56, 0.42], [0.62, 0.3]]); // ear
      gg.fillStyle = ink(crDk, 'print'); D.ell(gg, 0.54, 0.24, 0.03, 0.025); D.poly(gg, [[0.54, 0.16], [0.7, 0.14], [0.54, 0.08]]);
    }, { w: 1.48, h: 0.48, name: 'herc-wolves' });
    makeStatueCard(paper, rockWolfPc, seed + 39, { y: 0, z: 0.16, parent: fig });

    // Foreground kneeling bearded Cacus crouched on rocky outcrop, head tilted up left (tightly slotted at z = +0.14!)
    const cacusPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crMid); D.poly(gg, [[-0.36, 0.16], [0.38, 0.16], [0.3, 0.58], [-0.3, 0.54]]); // crouched legs
      gg.fillStyle = ink(crHi); D.poly(gg, [[-0.24, 0.48], [0.32, 0.48], [0.24, 0.98], [-0.28, 0.94]]); // faceted torso
      gg.fillStyle = ink(crSh, 'print'); D.rect(gg, -0.18, 0.72, 0.36, 0.04); // pectoral crease
      gg.fillStyle = ink(crHi); D.rect(gg, -0.28, 0.2, 0.14, 0.68, 0.05); D.rect(gg, 0.22, 0.24, 0.14, 0.64, 0.05); // bracing arms
      // Bearded Cacus head looking up left
      gg.fillStyle = ink(crMid); D.ell(gg, -0.06, 1.12, 0.22, 0.22);
      gg.fillStyle = ink(crHi); D.ell(gg, -0.1, 1.14, 0.16, 0.16);
      gg.fillStyle = ink(crSh, 'print'); D.ell(gg, -0.12, 1.02, 0.13, 0.1); // beard
      gg.fillStyle = ink(crDk, 'print'); D.ell(gg, -0.14, 1.16, 0.026, 0.026);
    }, { w: 0.9, h: 1.4, name: 'cacus' });
    makeStatueCard(paper, cacusPc, seed + 40, { x: 0.02, y: 0.06, z: 0.14, parent: fig });

    // Towering faceted cream-ivory Hercules straddling behind Cacus (tightly slotted at z = 0)
    const hTorso = (c, front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(c); D.rect(gg, -0.34, 0.12, 0.22, 1.04, 0.06);
      gg.fillStyle = ink(c); D.rect(gg, 0.12, 0.12, 0.22, 1.04, 0.06);
      gg.fillStyle = ink(c); D.poly(gg, [[-0.33, 1.06], [0.33, 1.06], [0.42, 2.08], [-0.42, 2.08]]);
      if (front) {
        // Faceted origami pectoral & abdominal plane creases (matching reference image!)
        gg.fillStyle = ink(crSh, 'print');
        D.rect(gg, -0.28, 1.72, 0.56, 0.055);
        D.rect(gg, -0.025, 1.24, 0.05, 0.68);
        D.rect(gg, -0.2, 1.48, 0.4, 0.04);
      }
    }, { w: 0.94, h: 2.14, name: 'herc-body' });
    makeStatueCard(paper, hTorso(crHi, true), seed + 41, { y: 0, z: 0, parent: fig });
    makeStatueCard(paper, hTorso(crMid, false), seed + 42, { y: 0, z: 0, ry: PROFILE, parent: fig });

    // Right arm holding short club handle; left arm reaching down to grip Cacus's hair!
    const rClubArm = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crHi); D.rect(gg, -0.1, 0.16, 0.2, 0.86, 0.06);
      gg.fillStyle = ink(crSh); D.rect(gg, -0.22, 0.1, 0.26, 0.12, 0.04); // club hilt
    }, { w: 0.46, h: 1.06, name: 'herc-rarm' });
    const lGripArm = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crHi); D.poly(gg, [[0.06, 0.88], [0.26, 0.88], [0.06, 0.14], [-0.14, 0.18]]);
    }, { w: 0.48, h: 0.94, name: 'herc-larm' });
    makeStatueCard(paper, rClubArm, seed + 43, { x: -0.42, y: 1.06, z: 0.02, parent: fig });
    makeStatueCard(paper, lGripArm, seed + 44, { x: 0.34, y: 1.14, z: 0.06, parent: fig });

    // Faceted curly-haired & bearded Hercules head turned heroically right (tightly slotted at z = 0)
    const hHead = (front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(crMid); D.ell(gg, 0, 0.36, 0.28, 0.31);
      gg.fillStyle = ink(crHi); D.ell(gg, -0.14, 0.56, 0.12, 0.1); D.ell(gg, 0.06, 0.6, 0.14, 0.1);
      if (front) {
        gg.fillStyle = ink(crHi); D.ell(gg, 0.02, 0.38, 0.21, 0.21);
        gg.fillStyle = ink(crSh); D.poly(gg, [[-0.18, 0.3], [0.2, 0.3], [0.14, 0.1], [0, 0.04], [-0.14, 0.1]]); // faceted beard
        gg.fillStyle = ink(crDk, 'print'); D.ell(gg, -0.05, 0.41, 0.028, 0.028); D.ell(gg, 0.09, 0.41, 0.028, 0.028);
      }
    }, { w: 0.66, h: 0.72, name: 'herc-head' });
    makeStatueCard(paper, hHead(true), seed + 45, { y: 2.02, z: 0, parent: fig });
    makeStatueCard(paper, hHead(false), seed + 46, { y: 2.02, z: 0, ry: PROFILE, parent: fig });
    return sg;
  };

  const portalStatues = new THREE.Group();
  const davidGrp = buildDavidStatue();
  davidGrp.position.set(-2.45, 0, d / 2 + 1.25);
  const hercGrp = buildHerculesStatue();
  hercGrp.position.set(2.45, 0, d / 2 + 1.25);
  portalStatues.add(davidGrp, hercGrp);

  // Terracotta boxwood planters along Palazzo Vecchio's steps (just like Photo 4!)
  const potMat = new THREE.MeshLambertMaterial({ color: '#b86240' });
  const bushMat = new THREE.MeshLambertMaterial({ color: '#3b5c34' });
  for (const px of [-4.1, -3.45, 3.45, 4.1]) {
    const pot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.48), potMat);
    pot.position.set(px, 0.17, d / 2 + 1.35); pot.castShadow = true;
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), bushMat);
    bush.position.set(px, 0.48, d / 2 + 1.35); bush.scale.set(1, 0.9, 0.9); bush.castShadow = true;
    portalStatues.add(pot, bush);
  }

  // Two classic Florentine wrought-iron wall sconce lanterns flanking Palazzo Vecchio's portal (backplate flush on wall, lantern projecting outward!)
  const pvWallLamp = createWallLampPiece(paper, seed + 55);
  for (const lx of [-1.75, 1.75]) {
    const lc = makeCard(pvWallLamp.pts, { materials: pvWallLamp.materials, thickness: 0.055 });
    lc.position.set(lx, 2.45, 0.38);
    lc.rotation.y = -Math.PI / 2;
    pF.add(lc);
  }

  g.add(pF, pB, pR, pL, lidPiv, towerGrp, portalStatues);

  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const eBase = sm5(0.0, 0.56, k);
    const eLid = sm5(0.32, 0.82, k);
    const eTower = sm5(0.48, 0.98, k);
    const eStat = sm5(0.42, 0.95, k);
    const over = Math.max(0, k - 1);

    const wTilt = -(1 - eBase) * (Math.PI / 2) + over * 0.03;
    const wSy = 0.02 + 0.98 * eBase;
    for (const [idx, pw] of [pF, pB, pR, pL].entries()) {
      pw.visible = eBase > 0.025;
      pw.position.y = idx * 0.012 * (1 - eBase);
      pw.rotation.x = wTilt;
      pw.scale.y = wSy;
    }

    // Terracotta roof lid stays visible lying cleanly above ground/snow at p = 0!
    lidPiv.position.y = 0.14 + (baseH - 0.14) * eBase;
    lidPiv.rotation.x = -Math.PI / 2 - over * 0.04;
    lidSnowWrap.visible = eBase > 0.55;

    towerGrp.visible = eTower > 0.01;
    towerGrp.position.y = (baseH - 0.5) * wSy;
    towerGrp.scale.y = 0.02 + 0.98 * eTower;
    for (const tp of tWalls) tp.rotation.x = -(1 - eTower) * 0.85;
    capGrp.scale.setScalar(Math.max(0.01, sm5(0.75, 1.0, k)));

    portalStatues.visible = eStat > 0.01;
    portalStatues.scale.y = 0.03 + 0.97 * eStat;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Loggia dei Lanzi (open 3-arch Renaissance sculpture gallery on Piazza della Signoria)
 */
export function buildLoggiaDeiLanzi({ paper, w = 16.8, d = 6.0, h = 6.2, seed = 950 }) {
  const g = new THREE.Group();
  const baseOpts = { paper, thickness: 0.1, edgeWidth: 0.06, back: 'mirror', pxPerUnit: 32, effects: 1 };

  // Build front facade with 3 grand open semicircular arches cut out!
  const archW = w / 3 - 0.95;
  const archH = h * 0.62;
  const holes = [];
  for (let i = -1; i <= 1; i++) {
    const cx = i * (w / 3);
    const hw = archW / 2;
    const hole = [[cx - hw, 0.05], [cx - hw, archH * 0.62]];
    for (let k = 1; k < 10; k++) {
      const a = Math.PI - (Math.PI * k) / 10;
      hole.push([cx + Math.cos(a) * hw, archH * 0.62 + Math.sin(a) * hw]);
    }
    hole.push([cx + hw, archH * 0.62], [cx + hw, 0.05]);
    holes.push(hole);
  }

  const stonePaint = (P) => {
    const { box } = P;
    P.gradient('#d9ccb2', '#bda988', 0.5);
    P.marks('brick', { color: '#8a775b', alpha: 0.35, size: 0.13 });
    P.layer((lg) => {
      lg.fillStyle = '#c9ba9c';
      lg.fillRect(box.x0 - 0.1, box.y1 - 0.85, box.w + 0.2, 0.85);
    }, '#c9ba9c', { lip: 0.65, depth: 0.7 });
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 8 });
  };

  const creamWallPaint = (P) => {
    const { box } = P;
    P.gradient('#f2ead8', '#dfd3bc', 0.5);
    P.layer((lg) => {
      lg.fillStyle = '#d3c5aa';
      lg.fillRect(box.x0 - 0.1, box.y0, box.w + 0.2, 1.05);
    }, '#d3c5aa', { lip: 0.5, depth: 0.5 });
    P.innerShade(PAL.ink, { alpha: 0.16, blurPx: 6 });
  };

  const frontPiv = new THREE.Group(); frontPiv.position.set(0, 0, d / 2); frontPiv.rotation.order = 'YXZ';
  frontPiv.add(makeCard(P2.shape.rect(w, h), { ...baseOpts, seed: seed + 1, paint: stonePaint, holes, folds: ['bottom'] }));

  const backPiv = new THREE.Group(); backPiv.position.set(0, 0, -d / 2); backPiv.rotation.order = 'YXZ'; backPiv.rotation.y = Math.PI;
  backPiv.add(makeCard(P2.shape.rect(w, h), { ...baseOpts, seed: seed + 2, paint: creamWallPaint, folds: ['bottom'] }));

  const sideR = new THREE.Group(); sideR.position.set(w / 2, 0, 0); sideR.rotation.order = 'YXZ'; sideR.rotation.y = Math.PI / 2;
  sideR.add(makeCard(P2.shape.rect(d, h), { ...baseOpts, seed: seed + 3, paint: creamWallPaint, folds: ['bottom'] }));

  const sideL = new THREE.Group(); sideL.position.set(-w / 2, 0, 0); sideL.rotation.order = 'YXZ'; sideL.rotation.y = -Math.PI / 2;
  sideL.add(makeCard(P2.shape.rect(d, h), { ...baseOpts, seed: seed + 4, paint: stonePaint, folds: ['bottom'] }));

  const roofLid = new THREE.Group(); roofLid.position.set(0, h, d / 2);
  roofLid.add(makeCard(P2.shape.rect(w + 0.4, d + 0.4), { ...baseOpts, seed: seed + 5, paint: paintTerracottaRoof('#b55538'), folds: ['bottom'] }));

  // Hero-grade multi-part 3D articulated sculptures on real 3D marble pedestals inside & fronting Loggia dei Lanzi!
  const D = P2.draw2;
  const scOpts = { paper, thickness: 0.064, edgeWidth: 0.04, back: 'mirror', contact: null, pxPerUnit: 72 };
  const T = 0.068, GAP = 0.045, PROFILE = Math.PI / 2;
  const ext = (pc) => P2.bbox(pc[0]);
  const behind = (pc, z) => z - T / 2 - GAP - ext(pc).x1;

  // 1. Left arch: Cellini's PERSEUS (Image 2 concept: slate-teal bronze pleated kilt, terracotta baldric, swept winged helmet,
  //    horizontal curved harpe sword, raised pale-ivory Medusa head with curling terracotta & sage paper snakes, serpent cushion!)
  const buildPerseus = () => {
    const sg = new THREE.Group();
    const plH = 1.32;
    sg.add(buildMarblePlinth({ w: 0.98, d: 0.98, h: plH, panelCol: '#38322b', nicheGold: true }));
    const fig = new THREE.Group(); fig.position.y = plH; sg.add(fig);
    const tlHi = '#51706b', tlMid = '#3c5753', tlDark = '#293e3b', terra = '#b86242', sage = '#9aa686', ivory = '#f3e3cc';

    // Coiled terracotta & sage-green serpent cushion + fallen Medusa draped on pedestal (Image 2 signature!)
    const cushionPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(terra); D.ell(gg, -0.1, 0.14, 0.56, 0.18);
      gg.fillStyle = ink(sage); D.ell(gg, 0.14, 0.22, 0.42, 0.16);
      gg.fillStyle = ink(terra, 'print'); D.poly(gg, [[-0.56, 0.12], [-0.46, 0.34], [-0.34, 0.28], [-0.44, 0.08]]);
      gg.fillStyle = ink(sage, 'print'); D.poly(gg, [[0.36, 0.14], [0.58, 0.02], [0.52, -0.06], [0.28, 0.08]]);
    }, { w: 1.24, h: 0.48, name: 'med-cushion' });
    makeStatueCard(paper, cushionPc, seed + 20, { y: 0, z: 0.02, parent: fig });
    makeStatueCard(paper, cushionPc, seed + 21, { y: 0, z: 0, ry: PROFILE, parent: fig });

    // Slate-teal Perseus body with pleated bronze kilt & terracotta diagonal baldric (tightly slotted at z = 0)
    const pBody = (c, front) => P2.drawnPiece((gg, ink) => {
      // Striding legs with sandals
      gg.fillStyle = ink(c); D.rect(gg, -0.22, 0.16, 0.17, 0.72, 0.06);
      gg.fillStyle = ink(tlDark); D.poly(gg, [[0.06, 0.22], [0.24, 0.22], [0.18, 0.88], [0.02, 0.88]]);
      // Pleated slate-teal battle kilt (Image 2 signature!)
      gg.fillStyle = ink(tlHi); D.poly(gg, [[-0.32, 0.76], [0.32, 0.76], [0.26, 1.32], [-0.26, 1.32]]);
      gg.fillStyle = ink(tlDark, 'print'); D.rect(gg, -0.12, 0.78, 0.04, 0.52); D.rect(gg, 0.08, 0.78, 0.04, 0.52);
      // Sculpted bronze torso + terracotta leather baldric strap
      gg.fillStyle = ink(c); D.poly(gg, [[-0.26, 1.3], [0.26, 1.3], [0.36, 1.98], [-0.36, 1.98]]);
      if (front) {
        gg.fillStyle = ink(tlDark, 'print'); D.rect(gg, -0.2, 1.72, 0.4, 0.04);
        gg.fillStyle = ink(terra); D.poly(gg, [[-0.24, 1.96], [-0.14, 1.96], [0.24, 1.34], [0.14, 1.34]]);
      }
    }, { w: 0.82, h: 2.04, name: 'p-body' });
    makeStatueCard(paper, pBody(tlHi, true), seed + 22, { y: 0.06, z: 0, parent: fig });
    makeStatueCard(paper, pBody(tlMid, false), seed + 23, { y: 0.06, z: 0, ry: PROFILE, parent: fig });

    // Right arm holding horizontal curved bronze harpe sword across his hip (Image 2 signature!)
    const swArm = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(tlMid); D.rect(gg, -0.52, 0.16, 0.16, 0.8, 0.06);
      // Horizontal curved bronze sword extending right across the kilt!
      gg.fillStyle = ink(tlDark); D.rect(gg, -0.62, 0.14, 0.14, 0.14, 0.04);
      gg.fillStyle = ink(tlHi); D.poly(gg, [[-0.48, 0.16], [0.34, 0.12], [0.46, 0.2], [0.3, 0.26], [-0.48, 0.26]]);
    }, { w: 1.18, h: 1.0, name: 'p-sword' });
    makeStatueCard(paper, swArm, seed + 24, { x: 0.06, y: 1.0, z: 0.06, parent: fig });

    // Left arm raised high holding Medusa's pale ivory face & curling terracotta/sage paper snakes! (Image 2 signature!)
    const medArm = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(tlHi); D.poly(gg, [[-0.1, 0.12], [0.54, 0.86], [0.4, 0.98], [-0.18, 0.24]]);
      // Curling terracotta & sage-green paper snakes radiating around Medusa's head!
      gg.fillStyle = ink(terra);
      D.ell(gg, 0.56, 0.68, 0.34, 0.28);
      D.poly(gg, [[0.44, 0.44], [0.36, 0.14], [0.48, 0.18], [0.56, 0.44]]);
      D.poly(gg, [[0.62, 0.42], [0.74, 0.18], [0.64, 0.14], [0.54, 0.4]]);
      gg.fillStyle = ink(sage);
      D.ell(gg, 0.34, 0.78, 0.14, 0.1); D.ell(gg, 0.82, 0.76, 0.14, 0.1); D.ell(gg, 0.56, 0.92, 0.16, 0.1);
      // Pale ivory sculpted Medusa face!
      gg.fillStyle = ink(ivory); D.ell(gg, 0.56, 0.64, 0.17, 0.21);
      gg.fillStyle = ink('#5e3b2c', 'print');
      D.ell(gg, 0.5, 0.68, 0.03, 0.025); D.ell(gg, 0.62, 0.68, 0.03, 0.025);
      D.rect(gg, 0.52, 0.54, 0.08, 0.03);
    }, { w: 1.24, h: 1.12, name: 'p-medusa' });
    makeStatueCard(paper, medArm, seed + 25, { x: 0.28, y: 1.72, z: 0.02, parent: fig });

    // Perseus head with swept-back slate-teal winged helmet (Image 2 signature!)
    const pHead = (front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(tlHi); D.ell(gg, 0, 0.24, 0.21, 0.23);
      gg.fillStyle = ink(tlMid); D.poly(gg, [[-0.24, 0.34], [0.24, 0.34], [0.18, 0.62], [-0.18, 0.62]]);
      gg.fillStyle = ink(tlDark); D.poly(gg, [[-0.08, 0.58], [0.12, 0.58], [0.06, 0.74], [-0.1, 0.7]]); // helmet crest
      // Swept-back feathered bronze wing!
      gg.fillStyle = ink(tlDark); D.poly(gg, [[-0.2, 0.42], [-0.56, 0.78], [-0.4, 0.56], [-0.5, 0.54], [-0.18, 0.34]]);
      if (front) { gg.fillStyle = ink('#192926', 'print'); D.ell(gg, -0.06, 0.25, 0.026, 0.028); D.ell(gg, 0.08, 0.25, 0.026, 0.028); }
    }, { w: 1.18, h: 0.82, name: 'p-head' });
    makeStatueCard(paper, pHead(true), seed + 26, { y: 1.98, z: 0, parent: fig });
    makeStatueCard(paper, pHead(false), seed + 27, { y: 1.98, z: 0, ry: PROFILE, parent: fig });
    return sg;
  };

  // 2. Right arch: Giambologna's Marble RAPE OF THE SABINE WOMEN (tightly interlocked 3D marble group!)
  const buildSabine = () => {
    const sg = new THREE.Group();
    const plH = 1.28;
    sg.add(buildMarblePlinth({ w: 1.14, d: 1.04, h: plH, panelCol: '#c4b8a0' }));
    const fig = new THREE.Group(); fig.position.y = plH; sg.add(fig);
    const mHi = '#fcf9f2', mMid = '#eae1d0', mSh = '#c4b79e';

    // Layer 1 (base): crouching elder tightly seated at base (z = +0.10)
    const elder = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(mSh); D.ell(gg, -0.08, 0.34, 0.44, 0.34);
      gg.fillStyle = ink(mMid); D.ell(gg, -0.26, 0.68, 0.19, 0.22);
    }, { w: 0.96, h: 0.96, name: 's-elder' });
    makeStatueCard(paper, elder, seed + 27, { y: 0, z: 0.1, parent: fig });

    // Layer 2 (center): striding Roman captor tightly slotted at z = 0
    const captor = (c) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(c); D.rect(gg, -0.32, 0, 0.22, 1.0, 0.06);
      gg.fillStyle = ink(c); D.rect(gg, 0.1, 0, 0.22, 1.0, 0.06);
      gg.fillStyle = ink(c); D.poly(gg, [[-0.32, 0.92], [0.34, 0.92], [0.38, 1.82], [-0.3, 1.82]]);
      gg.fillStyle = ink(mMid); D.ell(gg, 0.16, 1.98, 0.19, 0.21);
    }, { w: 0.84, h: 2.24, name: 's-captor' });
    const cSide = captor(mMid);
    makeStatueCard(paper, captor(mHi), seed + 28, { y: 0, z: 0, parent: fig });
    makeStatueCard(paper, cSide, seed + 29, { x: 0, y: 0, z: 0, ry: PROFILE, parent: fig });

    // Layer 3 (upper, tightly seated on captor's shoulders at z = +0.08)
    const woman = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(mHi); D.poly(gg, [[-0.34, 0.12], [0.36, 0.22], [0.22, 0.92], [-0.28, 0.82]]);
      gg.fillStyle = ink(mHi); D.poly(gg, [[-0.22, 0.72], [-0.56, 1.32], [-0.42, 1.38], [-0.08, 0.82]]);
      gg.fillStyle = ink(mHi); D.poly(gg, [[0.18, 0.76], [0.54, 1.18], [0.42, 1.26], [0.08, 0.84]]);
      gg.fillStyle = ink(mMid); D.ell(gg, -0.04, 1.06, 0.19, 0.21);
    }, { w: 1.2, h: 1.44, name: 's-woman' });
    makeStatueCard(paper, woman, seed + 30, { y: 1.34, z: 0.08, parent: fig });
    return sg;
  };

  // 3. Center stairs flanking: Sculpted 3D White Marble MEDICI LIONS with real 3D marble sphere under paw!
  const buildMediciLion = (sOff, flip = 1) => {
    const sg = new THREE.Group();
    const plH = 0.54;
    sg.add(buildMarblePlinth({ w: 1.05, d: 0.68, h: plH, panelCol: '#d4c8b0' }));
    const fig = new THREE.Group(); fig.position.y = plH; fig.scale.x = flip; sg.add(fig);
    const mHi = '#fcf9f2', mMid = '#e8dfd0', mSh = '#c2b49a';
    const lBody = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(mHi); D.ell(gg, 0.12, 0.34, 0.42, 0.3);
      gg.fillStyle = ink(mMid); D.rect(gg, -0.34, 0.04, 0.15, 0.52, 0.05);
      gg.fillStyle = ink(mSh); D.ell(gg, -0.2, 0.66, 0.29, 0.31);
      gg.fillStyle = ink(mHi); D.ell(gg, -0.25, 0.68, 0.18, 0.19);
      gg.fillStyle = ink('#7c705e', 'print'); D.ell(gg, -0.3, 0.7, 0.032, 0.032);
    }, { w: 1.12, h: 1.02, name: 'lion' });
    makeStatueCard(paper, lBody, seed + sOff, { z: 0.05, parent: fig });
    makeStatueCard(paper, lBody, seed + sOff + 1, { z: -0.05, parent: fig });
    // Real 3D Medici marble orb under the lion's raised paw!
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshLambertMaterial({ color: '#f5efe2' }));
    orb.position.set(-0.38, 0.14, 0); orb.castShadow = true;
    fig.add(orb);
    return sg;
  };

  // 4. Center rear bay: Menelaus supporting Patroclus + flanking Roman Matrons on 3D plinths
  const buildRearStatue = (kind, sOff) => {
    const sg = new THREE.Group();
    const isMen = kind === 'menelaus';
    const plH = isMen ? 0.96 : 0.84;
    sg.add(buildMarblePlinth({ w: isMen ? 0.98 : 0.72, d: isMen ? 0.86 : 0.66, h: plH, panelCol: '#c6ba9f' }));
    const mHi = '#faf6ee', mMid = '#e4dac6', mSh = '#c0b299';
    const pc = P2.drawnPiece((gg, ink) => {
      if (isMen) {
        gg.fillStyle = ink(mSh); D.poly(gg, [[-0.42, 0], [0.22, 0], [0.1, 1.1], [-0.34, 0.98]]);
        gg.fillStyle = ink(mHi); D.poly(gg, [[-0.18, 0], [0.38, 0], [0.28, 1.56], [-0.14, 1.52]]);
        gg.fillStyle = ink(mSh); D.ell(gg, 0.06, 1.76, 0.22, 0.26);
      } else {
        gg.fillStyle = ink(mHi); D.poly(gg, [[-0.25, 0], [0.25, 0], [0.2, 1.28], [-0.2, 1.28]]);
        gg.fillStyle = ink(mSh, 'print'); D.rect(gg, -0.09, 0.1, 0.05, 1.12); D.rect(gg, 0.05, 0.1, 0.05, 1.12);
        gg.fillStyle = ink(mHi); D.ell(gg, 0, 1.48, 0.17, 0.2);
      }
    }, { w: isMen ? 1.0 : 0.66, h: isMen ? 2.08 : 1.74, name: kind });
    const f = makeStatueCard(paper, pc, seed + sOff, { y: plH, z: 0.03, parent: sg });
    makeStatueCard(paper, pc, seed + sOff + 1, { y: plH, z: -0.06, ry: PROFILE, parent: sg });
    return sg;
  };

  const loggiaStatues = new THREE.Group();
  // Facing Loggia from Piazza della Signoria: Perseus stands in the LEFT arch (toward Palazzo Vecchio), Sabine Women in the RIGHT arch!
  const perseus = buildPerseus();
  perseus.position.set(-w / 3 + 0.15, 0.04, d / 2 - 1.15);
  const sabine = buildSabine();
  sabine.position.set(w / 3 - 0.15, 0.04, d / 2 - 1.15);
  const lionL = buildMediciLion(32, 1);
  lionL.position.set(2.15, 0.02, d / 2 + 0.48);
  const lionR = buildMediciLion(34, -1);
  lionR.position.set(-2.15, 0.02, d / 2 + 0.48);
  const menelaus = buildRearStatue('menelaus', 36);
  menelaus.position.set(0, 0.04, -d / 2 + 1.45);
  const matL = buildRearStatue('matron', 38);
  matL.position.set(2.2, 0.04, -d / 2 + 1.25);
  const matR = buildRearStatue('matron', 40);
  matR.position.set(-2.2, 0.04, -d / 2 + 1.25);
  loggiaStatues.add(perseus, sabine, lionL, lionR, menelaus, matL, matR);

  // Festive Florentine banners hanging on the two central piers
  const flagPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.poly(gg, [[0, 0], [0.85, 0.25], [0.75, 0.92], [0, 0.72]]);
  }, { w: 1.0, h: 1.0, name: 'banner' });
  const flagRed = makeCard(flagPts, {
    ...scOpts, seed: seed + 40,
    paint: (P) => { P.fill('#b8342a'); P.draw((gg) => { gg.fillStyle = '#f4ebd4'; gg.fillRect(P.box.x0, P.box.y0 + P.box.h * 0.48, P.box.w, P.box.h * 0.52); }); },
  });
  flagRed.position.set(w / 6 + 0.35, h * 0.52, d / 2 + 0.18);
  const flagBlue = makeCard(flagPts, {
    ...scOpts, seed: seed + 41,
    paint: (P) => { P.fill('#f4ebd4'); P.draw((gg) => { gg.fillStyle = '#3b6496'; gg.fillRect(P.box.x0, P.box.y0, P.box.w * 0.52, P.box.h); }); },
  });
  flagBlue.position.set(-w / 6 - 0.35, h * 0.52, d / 2 + 0.18);
  flagBlue.rotation.y = Math.PI;
  loggiaStatues.add(flagRed, flagBlue);

  // Classic Florentine wrought-iron wall sconce lanterns on Loggia dei Lanzi's central piers (backplate flush on wall, projecting outward!)
  const lgWallLamp = createWallLampPiece(paper, seed + 52);
  for (const lx of [-w / 6, w / 6]) {
    const lc = makeCard(lgWallLamp.pts, { materials: lgWallLamp.materials, thickness: 0.055 });
    lc.position.set(lx, 2.65, 0.38);
    lc.rotation.y = -Math.PI / 2;
    frontPiv.add(lc);
  }

  g.add(frontPiv, backPiv, sideR, sideL, roofLid, loggiaStatues);
  // Thick white winter snow blanket on Loggia dei Lanzi's wide cornice roof!
  const lgSnowWrap = new THREE.Group();
  roofLid.add(lgSnowWrap);
  addSnowCap(lgSnowWrap, w + 0.22, d + 0.22, 0.24, 0, (d + 0.22) / 2, 0.16);
  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const eW = sm5(0.0, 0.6, k);
    const eS = sm5(0.38, 0.96, k);
    const tilt = -(1 - eW) * (Math.PI / 2);
    const sy = 0.02 + 0.98 * eW;
    for (const [idx, pw] of [frontPiv, backPiv, sideR, sideL].entries()) {
      pw.visible = eW > 0.025;
      pw.position.y = idx * 0.012 * (1 - eW);
      pw.rotation.x = tilt;
      pw.scale.y = sy;
    }
    // Roof lid remains visibly flat cleanly above ground/snow at p = 0 and rises with the walls!
    roofLid.position.y = 0.14 + (h - 0.14) * eW;
    roofLid.rotation.x = -Math.PI / 2;
    lgSnowWrap.visible = eW > 0.55;
    loggiaStatues.visible = eS > 0.01;
    loggiaStatues.scale.y = 0.03 + 0.97 * eS;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Fountain of Neptune (Fontana del Nettuno) — flicker-free recessed turquoise basin with raised octagonal marble rim,
 * hero-grade hand-illustrated white marble Neptune (Il Biancone) on shell chariot with sea-horses,
 * and 4 richly detailed verdigris-bronze river gods & sea nymphs perched on the rim!
 */
export function buildNeptuneFountain({ paper, seed = 980 }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const baseOpts = { paper, thickness: 0.068, edgeWidth: 0.042, back: 'mirror', contact: null, pxPerUnit: 64 };

  // 1. Stepped octagonal marble base (top y = 0.24) + inner basin floor (top y = 0.72)
  //    Water surface sits cleanly at y = 0.80 (top y = 0.82) — 0.10 full units ABOVE basin floor (ZERO Z-fighting!)
  const stepMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.36, 0.24, 8),
    new THREE.MeshLambertMaterial({ color: '#ddd2bc' }),
  );
  stepMesh.position.y = 0.12; stepMesh.receiveShadow = true;

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.78, 2.94, 0.48, 8),
    new THREE.MeshLambertMaterial({ color: '#e6dcc8' }),
  );
  basin.position.y = 0.48; basin.castShadow = basin.receiveShadow = true;

  // Raised octagonal white Carrara marble rim collar surrounding the water (8 separate non-overlapping bevel bars)
  const rimMat = new THREE.MeshLambertMaterial({ color: '#f2ead9' });
  const rimGroup = new THREE.Group();
  const rimR = 2.66;
  const sideLen = 2 * rimR * Math.sin(Math.PI / 8) + 0.14;
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * (Math.PI / 4);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.2, 0.28), rimMat);
    bar.position.set(Math.sin(a) * (rimR * Math.cos(Math.PI / 8)), 0.82, Math.cos(a) * (rimR * Math.cos(Math.PI / 8)));
    bar.rotation.y = a;
    bar.castShadow = bar.receiveShadow = true;
    rimGroup.add(bar);
    // Thick winter snow pillow resting along each octagonal marble rim bar!
    addSnowCap(rimGroup, sideLen + 0.02, 0.14, 0.30, Math.sin(a) * (rimR * Math.cos(Math.PI / 8)), 0.96, Math.cos(a) * (rimR * Math.cos(Math.PI / 8)), { ry: a });
  }

  // Flicker-free turquoise water surface (sits cleanly inside rimGroup at y = 0.80, well above basin top y = 0.72!)
  const waterM = new THREE.Mesh(
    new THREE.CylinderGeometry(2.44, 2.44, 0.04, 8),
    new THREE.MeshLambertMaterial({ color: '#589b92', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  waterM.position.y = 0.80;

  const chariotBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.94, 1.16, 0.58, 8),
    new THREE.MeshLambertMaterial({ color: '#e6dcc8' }),
  );
  chariotBase.position.y = 1.06; chariotBase.castShadow = true;

  // 2. Image 3 Concept: Cream-Ivory NEPTUNE (terracotta crown, cascading curly beard, pleated kilt, terracotta scepter)
  //    riding a LARGE TERRACOTTA SCALLOP-SHELL CHARIOT with spoked wheels, pulled by 4 CREAM HORSES leaping out of layered teal waves!
  const statGrp = new THREE.Group(); statGrp.position.y = 0.84;
  const crHi = '#fbf4e4', crMid = '#ede0c7', crSh = '#d1bfa0', terra = '#be6d4b', terraDk = '#944d32', waveCol = '#4c8086';
  const PROFILE = Math.PI / 2;

  // Layered curved teal paper waves rising around the chariot & horses (Image 3 signature!)
  const wavePc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(waveCol);
    D.poly(gg, [[-1.7, 0], [1.7, 0], [1.55, 0.34], [1.1, 0.18], [0.55, 0.42], [0, 0.2], [-0.55, 0.42], [-1.1, 0.18], [-1.55, 0.34]]);
    gg.fillStyle = ink('#68a0a6', 'print');
    D.poly(gg, [[-1.5, 0.06], [1.5, 0.06], [1.1, 0.24], [0.55, 0.34], [0, 0.16], [-0.55, 0.34], [-1.1, 0.24]]);
  }, { w: 3.55, h: 0.48, name: 'nep-waves' });
  makeStatueCard(paper, wavePc, seed + 18, { y: -0.02, z: 1.05, parent: statGrp });
  makeStatueCard(paper, wavePc, seed + 19, { y: -0.02, z: -0.75, parent: statGrp });

  // Terracotta scallop-shell chariot back + side spoked wheels (Image 3 signature!)
  const shellPc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(terra);
    D.ell(gg, 0, 0.72, 0.96, 0.84);
    D.rect(gg, -0.82, 0, 1.64, 0.54, 0.12);
    // Scallop shell radiating ribs
    gg.fillStyle = ink(terraDk, 'print');
    for (const dx of [-0.52, -0.26, 0, 0.26, 0.52]) {
      D.poly(gg, [[dx * 0.25, 0.36], [dx * 0.25 + 0.04, 0.36], [dx * 1.45 + 0.04, 1.38], [dx * 1.45, 1.38]]);
    }
    gg.fillStyle = ink(terraDk); D.rect(gg, -0.76, 0.06, 1.52, 0.38, 0.08);
  }, { w: 2.04, h: 1.64, name: 'nep-shell' });
  makeStatueCard(paper, shellPc, seed + 20, { y: 0.02, z: -0.58, parent: statGrp });

  const wheelPc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(terraDk); D.ell(gg, 0, 0.42, 0.42, 0.42);
    gg.fillStyle = ink('#e8dbc2'); D.ell(gg, 0, 0.42, 0.3, 0.3);
    gg.fillStyle = ink(terraDk); D.rect(gg, -0.34, 0.39, 0.68, 0.06); D.rect(gg, -0.03, 0.08, 0.06, 0.68);
    D.ell(gg, 0, 0.42, 0.1, 0.1);
  }, { w: 0.9, h: 0.9, name: 'nep-wheel' });
  makeStatueCard(paper, wheelPc, seed + 21, { x: -0.88, y: 0.02, z: -0.28, ry: PROFILE, parent: statGrp });
  makeStatueCard(paper, wheelPc, seed + 22, { x: 0.88, y: 0.02, z: -0.28, ry: PROFILE, parent: statGrp });

  // 4 Cream-Ivory Rearing Sea-Horses abreast in front of the chariot with terracotta manes, bridles & hooves (Image 3!)
  const horsePc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(terra); D.poly(gg, [[0.14, 0.72], [0.44, 1.08], [0.3, 1.14], [0.02, 0.78]]); // terracotta mane
    gg.fillStyle = ink(crHi); D.ell(gg, -0.08, 0.48, 0.44, 0.28);                                   // horse chest/body
    gg.fillStyle = ink(crHi); D.poly(gg, [[0.1, 0.56], [0.56, 0.94], [0.46, 1.08], [0.04, 0.76]]);  // neck & head
    gg.fillStyle = ink(crMid); D.poly(gg, [[0.22, 0.44], [0.56, 0.18], [0.48, 0.08], [0.14, 0.36]]); // leaping foreleg
    gg.fillStyle = ink(crHi); D.rect(gg, 0.04, 0.04, 0.14, 0.46, 0.05);
    gg.fillStyle = ink(terra); D.rect(gg, 0.04, 0.02, 0.14, 0.1, 0.03); D.ell(gg, 0.52, 0.12, 0.07, 0.06); // hooves
    gg.fillStyle = ink(terra, 'print'); D.rect(gg, 0.06, 0.64, 0.38, 0.06);                         // terracotta bridle!
    gg.fillStyle = ink('#4a3828', 'print'); D.ell(gg, 0.42, 0.96, 0.032, 0.032);
  }, { w: 1.24, h: 1.2, name: 'nep-horse' });
  const horseXs = [-0.96, -0.32, 0.32, 0.96];
  const horseAngs = [-0.22, -0.07, 0.07, 0.22];
  horseXs.forEach((hx, i) => {
    makeStatueCard(paper, horsePc, seed + 23 + i, {
      x: hx, y: 0.04, z: 0.82 - Math.abs(hx) * 0.16, ry: -Math.PI / 2 + horseAngs[i], parent: statGrp,
    });
  });

  // Standing Cream-Ivory NEPTUNE inside the chariot (pleated kilt, terracotta scepter, cascading curly beard & 5-point terracotta crown!)
  const nepGrp = new THREE.Group(); nepGrp.position.set(0, 0.42, -0.22); statGrp.add(nepGrp);
  const nepBody = (c, front) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.26, 0, 0.19, 0.82, 0.06);
    gg.fillStyle = ink(c); D.rect(gg, 0.07, 0, 0.19, 0.82, 0.06);
    // Pleated cream classical kilt (Image 3 signature!)
    gg.fillStyle = ink(crHi); D.poly(gg, [[-0.36, 0.64], [0.36, 0.64], [0.3, 1.3], [-0.3, 1.3]]);
    gg.fillStyle = ink(crSh, 'print'); D.rect(gg, -0.14, 0.66, 0.04, 0.62); D.rect(gg, 0.1, 0.66, 0.04, 0.62);
    // Muscular torso + cream sash
    gg.fillStyle = ink(c); D.poly(gg, [[-0.3, 1.28], [0.3, 1.28], [0.4, 2.04], [-0.4, 2.04]]);
    if (front) {
      gg.fillStyle = ink(crSh, 'print'); D.rect(gg, -0.24, 1.72, 0.48, 0.05);
      gg.fillStyle = ink(crMid); D.poly(gg, [[-0.26, 1.4], [0.34, 1.76], [0.3, 1.86], [-0.28, 1.5]]);
    }
  }, { w: 0.88, h: 2.08, name: 'nep-body' });
  makeStatueCard(paper, nepBody(crHi, true), seed + 1, { y: 0, z: 0, parent: nepGrp });
  makeStatueCard(paper, nepBody(crMid, false), seed + 2, { y: 0, z: 0, ry: PROFILE, parent: nepGrp });

  // Arms + diagonal terracotta scepter (Image 3!)
  const nepArmL = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(crHi); D.rect(gg, -0.1, 0.24, 0.18, 0.82, 0.06);
    gg.fillStyle = ink(terra); D.poly(gg, [[-0.38, 0.46], [0.42, 0.04], [0.46, 0.12], [-0.34, 0.54]]);
    gg.fillStyle = ink(terraDk); D.ell(gg, 0.44, 0.08, 0.07, 0.07);
  }, { w: 0.96, h: 1.1, name: 'nep-scepter' });
  const nepArmR = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(crHi); D.rect(gg, -0.09, 0, 0.18, 0.84, 0.06);
  }, { w: 0.24, h: 0.88, name: 'nep-rarm' });
  makeStatueCard(paper, nepArmL, seed + 3, { x: -0.44, y: 0.94, z: 0.05, parent: nepGrp });
  makeStatueCard(paper, nepArmR, seed + 4, { x: 0.44, y: 1.12, z: 0, parent: nepGrp });

  // Iconic cascading curly cream beard + terracotta 5-point crown (Image 3 signature!)
  const nepHead = (front) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(crMid); D.ell(gg, 0, 0.56, 0.28, 0.3);
    if (front) {
      gg.fillStyle = ink(crHi); D.ell(gg, 0, 0.58, 0.22, 0.22);
      gg.fillStyle = ink('#786552', 'print'); D.ell(gg, -0.07, 0.6, 0.028, 0.03); D.ell(gg, 0.07, 0.6, 0.028, 0.03);
      // Lush layered curly cream paper beard cascading down chest!
      gg.fillStyle = ink(crHi); D.poly(gg, [[-0.24, 0.48], [0.24, 0.48], [0.3, 0.12], [0, -0.08], [-0.28, 0.14]]);
      gg.fillStyle = ink(crSh, 'print');
      D.ell(gg, -0.14, 0.28, 0.09, 0.09); D.ell(gg, 0.12, 0.26, 0.09, 0.09);
      D.ell(gg, 0, 0.12, 0.1, 0.09); D.ell(gg, -0.12, 0.06, 0.08, 0.07);
    }
    // Terracotta-copper 5-point spiked crown!
    gg.fillStyle = ink(terra); D.poly(gg, [[-0.26, 0.78], [-0.28, 0.98], [-0.14, 0.86], [0, 1.02], [0.14, 0.86], [0.28, 0.98], [0.26, 0.78]]);
  }, { w: 0.72, h: 1.16, name: 'nep-head' });
  makeStatueCard(paper, nepHead(true), seed + 5, { y: 1.72, z: 0.04, parent: nepGrp });
  makeStatueCard(paper, nepHead(false), seed + 6, { y: 1.72, z: 0, ry: PROFILE, parent: nepGrp });

  // 3. 4 Hand-illustrated Verdigris-Bronze River Gods & Sea Nymphs on the octagonal corners
  const nymphPiece = (side) => P2.drawnPiece((gg, ink) => {
    const brHi = '#62ad98', brMid = '#346b5d', brDark = '#1c3c33';
    gg.fillStyle = ink(brDark); D.rect(gg, -0.4, 0, 0.8, 0.42, 0.06);
    gg.fillStyle = ink('#ece3d0', 'print'); D.ell(gg, 0, 0.21, 0.18, 0.14);
    gg.fillStyle = ink(brHi); D.ell(gg, 0.04, 0.64, 0.42, 0.26);
    gg.fillStyle = ink(brMid); D.ell(gg, -0.2, 1.0, 0.18, 0.21);
    if (!side) { gg.fillStyle = ink('#142822', 'print'); D.ell(gg, -0.24, 1.02, 0.03, 0.03); }
    gg.fillStyle = ink(brHi); D.poly(gg, [[0.14, 0.72], [0.52, 1.18], [0.36, 1.26], [0.06, 0.8]]);
  }, { w: 1.18, h: 1.36, name: 'bronze-nymph' });
  const nyF = nymphPiece(false), nyS = nymphPiece(true);
  const rimBronzes = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const bg = new THREE.Group();
    bg.position.set(Math.cos(ang) * 2.58, 0.88, Math.sin(ang) * 2.58);
    bg.rotation.y = -ang + Math.PI / 2;
    makeStatueCard(paper, nyF, seed + 30 + i * 2, { z: 0, parent: bg });
    makeStatueCard(paper, nyS, seed + 31 + i * 2, { z: 0, ry: PROFILE, parent: bg });
    rimBronzes.add(bg);
  }

  const basinGrp = new THREE.Group();
  basinGrp.add(stepMesh, basin, rimGroup, waterM);
  g.add(basinGrp, statGrp, rimBronzes);
  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const eB = sm5(0.0, 0.52, k);
    const eS = sm5(0.32, 0.96, k);
    const over = k > 1 ? (k - 1) : 0;
    basinGrp.position.y = 0.045 * (1 - eB);
    basinGrp.scale.y = 0.04 + 0.96 * eB;
    basin.visible = eB > 0.08;
    rimGroup.visible = eB > 0.18;
    waterM.visible = eB > 0.35;
    statGrp.visible = eS > 0.02;
    statGrp.position.y = 0.84 * basinGrp.scale.y;
    statGrp.scale.y = 0.03 + 0.97 * eS;
    statGrp.rotation.x = -(1 - eS) * (Math.PI / 2) + over * 0.14;
    rimBronzes.visible = eS > 0.06;
    rimBronzes.scale.y = 0.03 + 0.97 * eS;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Equestrian Statue of Cosimo I de' Medici (Giambologna) — real 3D tall stepped Carrara marble pedestal
 * with bronze relief plaques + multi-layered 3D verdigris-bronze prancing warhorse & armored Renaissance duke!
 */
export function buildCosimoStatue({ paper, seed = 995 }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const plH = 1.56;
  const plinthGrp = buildMarblePlinth({ w: 1.52, d: 0.96, h: plH, panelCol: '#244038', nicheGold: true });
  g.add(plinthGrp);
  const fig = new THREE.Group(); fig.position.y = plH; g.add(fig);

  const brHi = '#5fa38f', brMid = '#36685b', brDark = '#1d3c34', gold = '#dfb95c';
  const horsePc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(brDark); D.rect(gg, -0.54, 0, 0.16, 0.78, 0.05);
    gg.fillStyle = ink(brMid); D.rect(gg, 0.36, 0, 0.16, 0.78, 0.05);
    gg.fillStyle = ink(brHi); D.poly(gg, [[0.42, 0.56], [0.82, 0.32], [0.74, 0.2], [0.36, 0.46]]);
    gg.fillStyle = ink(brMid); D.ell(gg, -0.04, 0.86, 0.68, 0.36);
    gg.fillStyle = ink(brHi); D.poly(gg, [[0.38, 0.96], [0.84, 1.48], [0.6, 1.58], [0.22, 1.06]]);
    gg.fillStyle = ink(brDark); D.poly(gg, [[-0.6, 0.92], [-0.88, 0.38], [-0.74, 0.32], [-0.48, 0.82]]);
    gg.fillStyle = ink(gold, 'print'); D.rect(gg, -0.24, 0.8, 0.48, 0.26, 0.04);
  }, { w: 1.9, h: 1.66, name: 'cos-horse' });
  const riderPc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(brHi); D.poly(gg, [[-0.24, 0], [0.26, 0], [0.32, 0.76], [-0.28, 0.76]]);
    gg.fillStyle = ink(gold, 'print'); D.rect(gg, -0.24, 0.28, 0.48, 0.09);
    gg.fillStyle = ink(brHi); D.ell(gg, 0.02, 1.0, 0.21, 0.24);
    gg.fillStyle = ink('#142822', 'print'); D.ell(gg, 0.09, 1.02, 0.032, 0.032);
  }, { w: 0.74, h: 1.3, name: 'cos-rider' });

  // Double-layered 3D horse flanks + armored Cosimo rider sitting in the saddle between them!
  makeStatueCard(paper, horsePc, seed + 1, { z: 0.14, parent: fig });
  makeStatueCard(paper, horsePc, seed + 2, { z: -0.14, parent: fig });
  makeStatueCard(paper, riderPc, seed + 3, { y: 1.02, z: 0, parent: fig });
  makeStatueCard(paper, riderPc, seed + 4, { y: 1.02, z: 0, ry: Math.PI / 2, parent: fig });
  // Snow dusting on Cosimo I's saddle & shoulders
  addSnowCap(fig, 0.72, 0.12, 0.42, -0.02, 1.18, 0);
  addSnowCap(fig, 0.46, 0.10, 0.34, 0.02, 2.28, 0);

  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const eP = sm5(0.0, 0.55, k);
    const eF = sm5(0.3, 0.96, k);
    const over = k > 1 ? (k - 1) : 0;
    // Plinth flattens cleanly to a marble ground tile at p = 0 (never sticks up as a tilted pillar or Z-fights!)
    plinthGrp.visible = eP > 0.04;
    plinthGrp.scale.y = 0.03 + 0.97 * eP;
    fig.visible = eF > 0.02;
    fig.position.y = plH * plinthGrp.scale.y;
    fig.scale.y = 0.04 + 0.96 * eF;
    fig.rotation.x = -(1 - eF) * (Math.PI / 2) + over * 0.14;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Authentic Florentine White-Marble Street Signpost (Targa Stradale):
 * Crisp, readable Italian street name printed on a double-sided classic bordered marble plaque
 * atop a slender dark-iron Florentine street post. Folds up cleanly in place!
 */
export function buildStreetSign({ paper, name, seed = 1 }) {
  const label = String(name || '').trim().toUpperCase();
  const display = label.length > 24 ? label.slice(0, 23) + '…' : label;
  const plaqueW = Math.min(5.2, Math.max(2.5, display.length * 0.23 + 0.95));
  const plaqueH = 0.94;
  const postH = 2.85;

  const g = new THREE.Group();

  // Slender dark iron post
  const postPts = P2.shape.rect(0.14, postH);
  const postCard = makeCard(postPts, {
    paper, seed, thickness: 0.07, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 24, effects: 0,
    paint: (P) => { P.fill('#3d3832'); },
    folds: ['bottom'],
  });
  const postCard2 = makeCard(postPts, {
    paper, seed: seed + 1, thickness: 0.07, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 24, effects: 0,
    paint: (P) => { P.fill('#3d3832'); },
    folds: ['bottom'],
  });
  postCard2.rotation.y = Math.PI / 2;

  // Classic Florentine marble plaque (white marble with dark slate border & serif lettering)
  const plaquePts = P2.shape.rect(plaqueW, plaqueH);
  const plaquePaint = (P) => {
    const { box, g: gg } = P;
    P.fill('#f7f1e3');
    // Dark charcoal outer & inner Florentine border
    gg.strokeStyle = '#382a20';
    gg.lineWidth = 0.07;
    gg.strokeRect(box.x0 + 0.08, box.y0 + 0.08, box.w - 0.16, box.h - 0.16);
    // Crisp dark serif street name (canvas Y is flipped in printCard -> flip text vertically!)
    gg.save();
    gg.translate((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
    gg.scale(1, -1);
    gg.fillStyle = '#2a1c12';
    gg.textAlign = 'center';
    gg.textBaseline = 'middle';
    const fontSize = Math.min(0.32, (plaqueW - 0.65) / (display.length * 0.64));
    gg.font = `700 ${fontSize}px Georgia, "Times New Roman", serif`;
    gg.fillText(display, 0, 0.02, plaqueW - 0.52);
    gg.restore();
  };

  const plaque = makeCard(plaquePts, {
    paper, seed: seed + 2, thickness: 0.09, edgeWidth: 0.03, back: 'mirror', pxPerUnit: 56, effects: 0,
    paint: plaquePaint,
  });
  plaque.position.set(0, postH - 0.15, 0);
  // Fluffy northern snow cap perched right on top of every marble street sign!
  const signSnowWrap = new THREE.Group();
  g.add(signSnowWrap);
  addSnowCap(signSnowWrap, plaqueW + 0.04, 0.16, 0.19, 0, postH - 0.15 + plaqueH + 0.06, 0);

  g.add(postCard, postCard2, plaque);
  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const e = sm5(0.0, 0.88, k);
    const over = k > 1 ? (k - 1) : 0;
    // True papercraft slot-and-hinge fold: cross post & snow cap tuck cleanly away at p = 0 so ZERO flicker!
    postCard2.visible = e > 0.03;
    postCard2.rotation.y = (Math.PI / 2) * e;
    signSnowWrap.visible = e > 0.55;
    g.position.y = 0.05 * (1 - e);
    g.rotation.x = -(Math.PI / 2) * (1 - e) + over * 0.16;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Florentine directional arrow signpost with 1 or 2 stacked chevron plaques.
 * Both front (+Z) and back (-Z) faces are printed upright left-to-right so Chinese/Italian labels
 * remain legible from every angle while arrows always point into the physical 3D chevron tip.
 */
export function buildDirectionSign({ paper, blades = [], seed = 1 }) {
  const w = 3.65, h = 0.80, tip = 0.44;
  const postH = 3.05;
  const g = new THREE.Group();

  // Slender crossed dark-iron Florentine post + decorative finial
  // Keep postCard2 slightly narrower (0.07m) than the blade thickness (0.13m) so it never pokes through the printed text!
  const postPts = P2.shape.rect(0.14, postH);
  const postCard = makeCard(postPts, {
    paper, seed, thickness: 0.06, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 24, effects: 0,
    paint: (P) => { P.fill('#3d3832'); },
    folds: ['bottom'],
  });
  const postPts2 = P2.shape.rect(0.07, postH);
  const postCard2 = makeCard(postPts2, {
    paper, seed: seed + 1, thickness: 0.06, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 24, effects: 0,
    paint: (P) => { P.fill('#3d3832'); },
    folds: ['bottom'],
  });
  postCard2.rotation.y = Math.PI / 2;
  const finialPts = P2.shape.rect(0.24, 0.16);
  const finial = makeCard(finialPts, {
    paper, seed: seed + 2, thickness: 0.10, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 24, effects: 0,
    paint: (P) => { P.fill('#5a4636'); },
  });
  finial.position.set(0, postH + 0.08, 0);

  // Pointed right-facing chevron polygon in local XY space (tip at +w/2)
  const pts = [[-w / 2, 0], [w / 2 - tip, 0], [w / 2, h / 2], [w / 2 - tip, h], [-w / 2, h]];
  const CJK_FONT = '"PingFang SC", "Noto Sans SC", "Hiragino Sans GB", "Microsoft YaHei", Georgia, sans-serif';

  const makeBladePainter = (label, sub, tipRight) => (P) => {
    const { box, g: gg } = P;
    const tx = tipRight ? (w / 2 - tip) : (-w / 2 + tip);
    const trace = (inset) => {
      gg.beginPath();
      if (tipRight) {
        gg.moveTo(box.x0 + inset, box.y0 + inset);
        gg.lineTo(tx - inset * 0.4, box.y0 + inset);
        gg.lineTo(box.x1 - inset * 1.15, (box.y0 + box.y1) / 2);
        gg.lineTo(tx - inset * 0.4, box.y1 - inset);
        gg.lineTo(box.x0 + inset, box.y1 - inset);
      } else {
        gg.moveTo(box.x1 - inset, box.y0 + inset);
        gg.lineTo(tx + inset * 0.4, box.y0 + inset);
        gg.lineTo(box.x0 + inset * 1.15, (box.y0 + box.y1) / 2);
        gg.lineTo(tx + inset * 0.4, box.y1 - inset);
        gg.lineTo(box.x1 - inset, box.y1 - inset);
      }
      gg.closePath();
    };
    P.fill('#faf2e1');
    // Terracotta-crimson outer border & warm gold inner hairline
    trace(0.055);
    gg.strokeStyle = '#8e3d28';
    gg.lineWidth = 0.065;
    gg.stroke();
    trace(0.115);
    gg.strokeStyle = '#c5964a';
    gg.lineWidth = 0.022;
    gg.stroke();

    // Upright text (canvas Y is flipped in printCard -> flip vertically!)
    gg.save();
    gg.translate((box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2);
    gg.scale(1, -1);
    gg.textBaseline = 'middle';

    const arrowX = tipRight ? (w / 2 - tip - 0.16) : (-w / 2 + tip + 0.16);
    gg.fillStyle = '#9c3e26';
    gg.textAlign = 'center';
    gg.font = `700 0.44px ${CJK_FONT}`;
    gg.fillText(tipRight ? '→' : '←', arrowX, 0.01);

    const textCx = tipRight ? -0.34 : 0.34;
    const maxTextW = w - tip - 0.96;
    gg.fillStyle = '#2a1c12';
    gg.textAlign = 'center';
    gg.font = `700 0.27px ${CJK_FONT}`;
    gg.fillText(String(label || ''), textCx, sub ? -0.105 : 0.0, maxTextW);
    if (sub) {
      gg.fillStyle = '#6c4f38';
      gg.font = 'italic 600 0.155px Georgia, "Times New Roman", serif';
      gg.fillText(String(sub), textCx, 0.165, maxTextW);
    }
    gg.restore();
  };

  const bladeList = blades.length ? blades.slice(0, 2) : [{ label: '老桥', sub: 'Ponte Vecchio', dir: 1 }];
  const ys = bladeList.length >= 2 ? [postH - 0.56, postH - 1.46] : [postH - 0.60];
  let topBladeY = ys[0];
  let topBladeYaw = 0;

  bladeList.forEach((b, i) => {
    const dir = b.dir === -1 ? -1 : 1;
    const bladeYaw = typeof b.yawOff === 'number' ? b.yawOff : (dir === -1 ? Math.PI : 0);
    const blade = makeCard(pts, {
      paper, seed: seed + 10 + i * 3, thickness: 0.13, edgeWidth: 0.03, pxPerUnit: 64, effects: 0,
      paint: makeBladePainter(b.label, b.sub || '', true),
      back: makeBladePainter(b.label, b.sub || '', false),
      backRes: 1,
    });
    blade.position.set(0, ys[i], 0);
    blade.rotation.y = bladeYaw;
    if (ys[i] >= topBladeY) {
      topBladeY = ys[i];
      topBladeYaw = bladeYaw;
    }
    g.add(blade);
  });

  // Fluffy snow cap perched on top of the uppermost blade (aligned to its yaw!)
  const signSnowWrap = new THREE.Group();
  signSnowWrap.rotation.y = topBladeYaw;
  g.add(signSnowWrap);
  addSnowCap(signSnowWrap, w - tip * 0.7, 0.15, 0.18, 0, topBladeY + h + 0.05, 0);

  g.add(postCard, postCard2, finial);
  g.userData.follow = (p) => {
    const k = Math.max(0, p);
    const e = sm5(0.0, 0.88, k);
    const over = k > 1 ? (k - 1) : 0;
    postCard2.visible = e > 0.03;
    postCard2.rotation.y = (Math.PI / 2) * e;
    signSnowWrap.visible = e > 0.55;
    g.position.y = 0.05 * (1 - e);
    g.rotation.x = -(Math.PI / 2) * (1 - e) + over * 0.16;
  };
  g.userData.follow(0);
  return g;
}

// ---- Authentic Florentine Wrought-Iron Streetlamps & Wall Sconce Lanterns (Photos 1-3!) ---------------
export function createWallLampPiece(paper, seed = 3100) {
  const D = P2.draw2;
  // Bracket extends from wall (x = -0.35) outward (+x) supporting tapered hexagonal iron lantern with glowing glass!
  const pc = P2.drawnPiece((gg, ink) => {
    const iron = '#26282b', ironHi = '#43484e';
    // Wall backplate + scrolled S-bracket
    gg.fillStyle = ink(iron); D.rect(gg, -0.36, 0.04, 0.07, 0.36, 0.02);
    gg.fillStyle = ink(iron); D.rect(gg, -0.32, 0.28, 0.54, 0.055, 0.02);
    gg.fillStyle = ink(ironHi); D.poly(gg, [[-0.3, 0.08], [-0.04, 0.3], [-0.1, 0.3], [-0.32, 0.14]]);
    gg.fillStyle = ink(iron); D.ell(gg, -0.2, 0.2, 0.07, 0.07);
    // Lantern finial bottom + tapered glowing glass lantern + pagoda iron cap
    gg.fillStyle = ink(iron); D.rect(gg, 0.15, 0.22, 0.07, 0.16, 0.02);
    gg.fillStyle = ink(iron); D.poly(gg, [[0.06, 0.36], [0.3, 0.36], [0.38, 0.72], [-0.02, 0.72]]);
    gg.fillStyle = ink('#ffe49e', 'print'); D.poly(gg, [[0.1, 0.39], [0.26, 0.39], [0.32, 0.69], [0.04, 0.69]]);
    gg.fillStyle = ink(iron); D.rect(gg, -0.06, 0.71, 0.48, 0.05, 0.01);
    gg.fillStyle = ink(iron); D.poly(gg, [[-0.02, 0.75], [0.38, 0.75], [0.28, 0.88], [0.08, 0.88]]);
    gg.fillStyle = ink(ironHi); D.ell(gg, 0.18, 0.92, 0.06, 0.06);
  }, { w: 0.92, h: 1.02, name: 'wall-lamp' });

  const paintWithGlow = (P) => {
    pc[1](P);
    P.glow((lg) => {
      lg.fillStyle = '#ffd478';
      lg.fillRect(0.05, 0.4, 0.26, 0.28);
    });
  };
  const materials = makeCard(pc[0], {
    paper, seed, thickness: 0.05, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 64, effects: 1, paint: paintWithGlow,
  }).material;
  return { pts: pc[0], materials };
}

export function createStreetLampLibrary(H) {
  const D = P2.draw2;
  // Photo 1: Classic Florentine standing cast-iron fluted post + tapered glass lantern + domed finial!
  const pc = P2.drawnPiece((gg, ink) => {
    const iron = '#25272b', ironHi = '#424850';
    // Molded pedestal base
    gg.fillStyle = ink(iron); D.rect(gg, -0.22, 0, 0.44, 0.16, 0.03);
    gg.fillStyle = ink(ironHi); D.poly(gg, [[-0.16, 0.14], [0.16, 0.14], [0.1, 0.48], [-0.1, 0.48]]);
    // Slender twisted/fluted column + decorative collar
    gg.fillStyle = ink(iron); D.rect(gg, -0.075, 0.46, 0.15, 1.56, 0.02);
    gg.fillStyle = ink(ironHi, 'print');
    for (let y = 0.6; y < 1.9; y += 0.22) D.rect(gg, -0.065, y, 0.13, 0.05);
    gg.fillStyle = ink(iron); D.rect(gg, -0.14, 1.98, 0.28, 0.08, 0.02);
    // Tapered hexagonal iron lantern + warm glowing glass panes
    gg.fillStyle = ink(iron); D.poly(gg, [[-0.13, 2.06], [0.13, 2.06], [0.24, 2.52], [-0.24, 2.52]]);
    gg.fillStyle = ink('#ffe7a8', 'print'); D.poly(gg, [[-0.09, 2.1], [0.09, 2.1], [0.18, 2.48], [-0.18, 2.48]]);
    gg.fillStyle = ink(iron); D.rect(gg, -0.015, 2.08, 0.03, 0.42);
    // Overhanging lantern roof & finial spike
    gg.fillStyle = ink(iron); D.rect(gg, -0.28, 2.51, 0.56, 0.05, 0.01);
    gg.fillStyle = ink(iron); D.poly(gg, [[-0.24, 2.55], [0.24, 2.55], [0.12, 2.74], [-0.12, 2.74]]);
    gg.fillStyle = ink(ironHi); D.ell(gg, 0, 2.78, 0.06, 0.07);
  }, { w: 0.64, h: 2.9, name: 'street-lamp' });

  const paintWithGlow = (P) => {
    pc[1](P);
    P.glow((lg) => {
      lg.fillStyle = '#ffd67a';
      lg.fillRect(-0.16, 2.12, 0.32, 0.35);
    });
  };
  return {
    post: {
      pts: pc[0],
      materials: H.printed(pc[0], paintWithGlow, { cross: true, res: 1.0 }),
    },
    wall: createWallLampPiece(H.paper, 3150),
  };
}

// ---- Shared Tuscan Trees ------------------------------------------------------------------------------
export function createTreeLibrary(H) {
  const make = (pts, paint) => ({
    pts,
    materials: H.printed(pts, paint, { cross: true, res: 0.8 }),
  });

  const cypressPts = P2.roughen([
    [-0.14, 0], [-0.14, 0.9], [-0.82, 1.3], [-1.02, 3.0], [-0.82, 5.2], [-0.42, 7.1],
    [0, 8.2], [0.42, 7.1], [0.82, 5.2], [1.02, 3.0], [0.82, 1.3], [0.14, 0.9], [0.14, 0],
  ], P2.rng(11));

  const pinePts = P2.roughen([
    [-0.22, 0], [-0.18, 3.6], [-2.5, 4.0], [-2.9, 5.1], [-2.1, 6.2], [0, 6.7],
    [2.1, 6.2], [2.9, 5.1], [2.5, 4.0], [0.18, 3.6], [0.22, 0],
  ], P2.rng(22));

  const olivePts = P2.roughen([
    [-0.2, 0], [-0.18, 2.0], [-2.1, 2.4], [-2.4, 3.6], [-1.7, 4.7], [0, 5.1],
    [1.7, 4.7], [2.4, 3.6], [2.1, 2.4], [0.18, 2.0], [0.2, 0],
  ], P2.rng(33));

  const paintFlora = (cols, trunkCol, { clusters = 14, trunkTop = 0.25 } = {}) => (P) => {
    const { box } = P;
    const r = P2.rng(cols[0].charCodeAt(1) * 97 + clusters);
    P.layer((gg) => {
      gg.fillStyle = trunkCol;
      gg.fillRect(-0.22, box.y0, 0.44, box.h * trunkTop + 0.5);
    }, trunkCol, { lip: 0.5, depth: 0.6 });
    P.layer((gg) => {
      gg.fillStyle = cols[0];
      gg.fillRect(box.x0 - 0.1, box.y0 + box.h * trunkTop, box.w + 0.2, box.h * (1 - trunkTop) + 0.2);
    }, cols[0], { lip: 0.6, depth: 0.7 });
    for (let i = 0; i < clusters; i++) {
      const col = i % 2 ? cols[1] : P2.shade(cols[0], 0.14);
      const cx = box.x0 + (0.18 + r() * 0.64) * box.w;
      const cy = box.y0 + box.h * (trunkTop + 0.08 + r() * (0.88 - trunkTop));
      const rx = box.w * (0.12 + r() * 0.08);
      const ry = rx * (0.72 + r() * 0.3);
      P.layer((gg) => {
        gg.fillStyle = col;
        gg.beginPath();
        gg.ellipse(cx, cy, rx, ry, (r() - 0.5) * 0.8, 0, Math.PI * 2);
        gg.fill();
      }, col, { lip: 0.65, depth: 0.55 });
    }
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 8 });
  };

  const paintSnowFlora = (cols, trunkCol, { clusters = 14, trunkTop = 0.25 } = {}) => (P) => {
    paintFlora(cols, trunkCol, { clusters, trunkTop })(P);
    const { box } = P;
    const r = P2.rng(cols[0].charCodeAt(1) * 131 + clusters);
    // Heavy northern white snow caps piled across boughs & crown tips!
    for (let i = 0; i < clusters + 4; i++) {
      const cx = box.x0 + (0.16 + r() * 0.68) * box.w;
      const cy = box.y0 + box.h * (trunkTop + 0.18 + r() * (0.80 - trunkTop));
      const rx = box.w * (0.14 + r() * 0.09);
      const ry = rx * (0.48 + r() * 0.22);
      P.layer((gg) => {
        gg.fillStyle = i % 3 === 0 ? '#ffffff' : '#ebf3fb';
        gg.beginPath();
        gg.ellipse(cx, cy, rx, ry, (r() - 0.5) * 0.35, 0, Math.PI * 2);
        gg.fill();
      }, '#f4f8fd', { lip: 0.5, depth: 0.4 });
    }
  };

  const lib = {
    cypress: make(cypressPts, paintFlora(PAL.foliage.cypress, '#5c3c24', { clusters: 14, trunkTop: 0.14 })),
    pine: make(pinePts, paintFlora(PAL.foliage.pine, '#7c4c2c', { clusters: 16, trunkTop: 0.52 })),
    olive: make(olivePts, paintFlora(PAL.foliage.olive, '#6b4d34', { clusters: 16, trunkTop: 0.36 })),
  };
  const snowLib = {
    cypress: make(cypressPts, paintSnowFlora(PAL.foliage.cypress, '#5c3c24', { clusters: 14, trunkTop: 0.14 })),
    pine: make(pinePts, paintSnowFlora(PAL.foliage.pine, '#7c4c2c', { clusters: 16, trunkTop: 0.52 })),
    olive: make(olivePts, paintSnowFlora(PAL.foliage.olive, '#6b4d34', { clusters: 16, trunkTop: 0.36 })),
  };
  const origTreeMaps = Object.fromEntries(Object.entries(lib).map(([k, v]) => [k, v.materials.map((m) => m.map)]));
  const snowTreeMaps = Object.fromEntries(Object.entries(snowLib).map(([k, v]) => [k, v.materials.map((m) => m.map)]));
  lib.setSnow = (on) => {
    for (const k of ['cypress', 'pine', 'olive']) {
      lib[k].materials.forEach((m, i) => {
        const next = on ? snowTreeMaps[k][i] : origTreeMaps[k][i];
        if (m.map !== next) { m.map = next; m.needsUpdate = true; }
      });
    }
  };
  return lib;
}

// ---- 3D Florentine Character Roster & Paper Doll Builder ----------------------------------------------
export const CHARACTER_ROSTER = [
  {
    id: 'traveler',
    name: '佛罗伦萨旅人',
    shortName: '旅人',
    italian: 'Viaggiatore',
    accent: '#b44834',
    accent2: '#f2d68a',
    desc: '赤陶披风 · 羽饰贝雷帽与地图卷轴',
  },
  {
    id: 'painter',
    name: '文艺复兴画师',
    shortName: '画师',
    italian: 'Pittore',
    accent: '#2f5d8c',
    accent2: '#d9a441',
    desc: '群青画衫 · 赭黄画家帽与调色盘',
  },
  {
    id: 'lady',
    name: '美第奇淑女',
    shortName: '淑女',
    italian: 'Dama',
    accent: '#2e6b54',
    accent2: '#f2d894',
    desc: '翡绿宫廷裙 · 珍珠发冠与花篮折扇',
  },
  {
    id: 'poet',
    name: '但丁诗人',
    shortName: '诗人',
    italian: 'Poeta',
    accent: '#8f2424',
    accent2: '#c5a044',
    desc: '绯红长袍 · 桂冠兜帽与《神曲》诗集',
  },
];

export function buildCharacterDoll(H, id = 'traveler') {
  const g = new THREE.Group();
  const D = P2.draw2;
  const T = 0.075, GAP = 0.055, SIDE = 0.015, PROFILE = Math.PI / 2;

  const PRESETS = {
    traveler: {
      skin: '#f2caa8', hair: '#4a3121', hat: '#8d3b2b', coat: '#b44834', coatSide: '#963b2b',
      collar: '#f6ecd6', belt: '#e5be68', pants: '#3d454c', boot: '#3d2618',
      bag: '#8a5832', seedOff: 0,
    },
    painter: {
      skin: '#f4cfb0', hair: '#694328', hat: '#c98e32', coat: '#2f5d8c', coatSide: '#244a70',
      collar: '#f5e7c6', belt: '#c96242', pants: '#4a433c', boot: '#4d321e',
      bag: '#b5844c', seedOff: 100,
    },
    lady: {
      skin: '#f7d6bc', hair: '#5c3620', hat: '#e6c26b', coat: '#2e6b54', coatSide: '#235442',
      collar: '#fbf2dc', belt: '#e8c468', pants: '#275946', boot: '#6e472d',
      bag: '#c79b5b', seedOff: 200,
    },
    poet: {
      skin: '#f0c6a2', hair: '#3b281c', hat: '#8f2424', coat: '#9c2929', coatSide: '#7d1f1f',
      collar: '#f3e7ce', belt: '#c9a145', pants: '#6e1f1f', boot: '#362116',
      bag: '#5e231c', seedOff: 300,
    },
  };
  const cfg = PRESETS[id] || PRESETS.traveler;
  const S0 = cfg.seedOff;

  const ext = (piece) => P2.bbox(piece[0]);
  const behind = (piece, z) => z - T / 2 - GAP - ext(piece).x1;
  const card = (piece, seed, { x = 0, y = 0, z = 0, ry = 0, t = T, parent = g, name = 'part' } = {}) => {
    const m = makeCard(piece[0], {
      paint: piece[1], paper: H.paper, seed: S0 + seed, thickness: t, edgeWidth: 0.05,
      back: 'mirror', contact: null, pxPerUnit: 56,
    });
    m.name = name; m.position.set(x, y, z); m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // Legs (all characters have stride-animated legs; lady & poet have matching robe/skirt accents)
  const legPiece = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.14, 0.24, 0.28, 0.72, 0.08);
    if (id === 'lady') {
      gg.fillStyle = ink('#f5ebd2', 'print'); D.rect(gg, -0.14, 0.24, 0.28, 0.12);
    }
    gg.fillStyle = ink(cfg.boot); D.rect(gg, -0.15, 0, 0.3, 0.28, 0.07);
  }, { w: 0.36, h: 1.0, name: 'leg' });

  // Micro-stepped thicknesses (zero coplanar faces = zero close-up Z-fighting while staying 100% flush!)
  const T_LEG = 0.064, T_ARM = 0.066, T_BAG = 0.068, T_COAT = T, T_HEAD = 0.084, T_HAT = 0.094;

  const legs = [-0.2, 0.2].map((x, i) => {
    const hip = new THREE.Group(); hip.position.set(x, 0.96, 0); g.add(hip);
    const side = legPiece(P2.shade(cfg.pants, -0.08));
    // True center-slotted interlocking papercraft: front + side cards lock at z = 0 with zero coplanar overlap!
    card(legPiece(cfg.pants), 10 + i, { y: -0.96, z: 0, t: T_LEG, parent: hip, name: `leg ${i}` });
    card(side, 20 + i, { y: -0.958, z: 0, ry: PROFILE, t: T_LEG, parent: hip, name: `leg ${i} side` });
    return hip;
  });

  const body = new THREE.Group(); g.add(body);

  // Torso / Coat / Gown / Robe
  const coatPiece = (c) => P2.drawnPiece((gg, ink) => {
    if (id === 'lady') {
      // Flared Medici Renaissance gown with cream stomacher & gold trim
      gg.fillStyle = ink(c); D.poly(gg, [[-0.48, -0.04], [0.48, -0.04], [0.36, 1.1], [-0.36, 1.1]]);
      gg.fillStyle = ink(cfg.collar, 'print'); D.poly(gg, [[-0.16, 0.06], [0.16, 0.06], [0.13, 1.06], [-0.13, 1.06]]);
      gg.fillStyle = ink(cfg.belt, 'print'); D.rect(gg, -0.38, 0.42, 0.76, 0.08);
      gg.fillStyle = ink('#f6e6b8', 'print'); D.rect(gg, -0.45, 0.04, 0.9, 0.07);
    } else if (id === 'poet') {
      // Dante's Florentine crimson lucco robe with vertical fold & golden clasp
      gg.fillStyle = ink(c); D.poly(gg, [[-0.42, -0.04], [0.42, -0.04], [0.41, 1.12], [-0.41, 1.12]]);
      gg.fillStyle = ink(P2.shade(c, -0.22), 'print'); D.rect(gg, -0.06, 0.02, 0.12, 1.06);
      gg.fillStyle = ink(cfg.collar, 'print'); D.poly(gg, [[-0.22, 1.12], [0.22, 1.12], [0.12, 0.92], [-0.12, 0.92]]);
      gg.fillStyle = ink(cfg.belt, 'print'); D.rect(gg, -0.4, 0.34, 0.8, 0.08);
    } else if (id === 'painter') {
      // Renaissance artist smock with terracotta neckerchief & pocket brushes
      gg.fillStyle = ink(c); D.poly(gg, [[-0.38, 0], [0.38, 0], [0.43, 1.1], [-0.43, 1.1]]);
      gg.fillStyle = ink(cfg.belt, 'print'); D.poly(gg, [[-0.26, 1.1], [0.26, 1.1], [0.18, 0.82], [-0.18, 0.82]]);
      gg.fillStyle = ink(cfg.collar, 'print'); D.rect(gg, -0.36, 0.14, 0.72, 0.16);
      gg.fillStyle = ink('#e8c468', 'print'); D.rect(gg, 0.14, 0.42, 0.16, 0.24);
    } else {
      // Florentine Traveler terracotta cloak
      gg.fillStyle = ink(c); D.poly(gg, [[-0.36, 0], [0.36, 0], [0.43, 1.1], [-0.43, 1.1]]);
      gg.fillStyle = ink(cfg.collar); D.poly(gg, [[-0.22, 1.1], [0.22, 1.1], [0.1, 0.88], [-0.1, 0.88]]);
      gg.fillStyle = ink(cfg.belt, 'print'); D.rect(gg, -0.37, 0.36, 0.74, 0.09);
    }
  }, { w: 1.02, h: 1.2, name: 'coat' });

  const coatFront = coatPiece(cfg.coat), cx = ext(coatFront);
  const coatSidePiece = coatPiece(cfg.coatSide);
  card(coatFront, 30, { y: 0.9, z: 0, t: T_COAT, parent: body, name: 'coat' });
  card(coatSidePiece, 31, { x: 0, y: 0.902, z: 0, ry: PROFILE, t: T_COAT, parent: body, name: 'coat side' });

  // Head & Face
  const headPiece = (front) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(id === 'poet' ? cfg.hat : cfg.hair);
    D.ell(gg, 0, 0.44, 0.44, 0.44);
    if (id === 'lady') {
      // Soft side curls for Renaissance lady
      gg.fillStyle = ink(cfg.hair);
      D.ell(gg, -0.36, 0.28, 0.14, 0.2);
      D.ell(gg, 0.36, 0.28, 0.14, 0.2);
    }
    if (front) {
      gg.fillStyle = ink(cfg.skin); D.ell(gg, 0, 0.41, 0.35, 0.35);
      gg.fillStyle = ink('#2c1d13', 'print'); D.ell(gg, -0.11, 0.44, 0.04, 0.05); D.ell(gg, 0.11, 0.44, 0.04, 0.05);
      gg.fillStyle = ink('#d98472', 'print'); D.ell(gg, -0.2, 0.35, 0.06, 0.04); D.ell(gg, 0.2, 0.35, 0.06, 0.04);
      gg.strokeStyle = ink('#6e3a28', 'print'); gg.lineWidth = 0.04; gg.beginPath(); gg.arc(0, 0.34, 0.09, 0.2, Math.PI - 0.2); gg.stroke();
    }
  }, { w: 1.04, h: 0.92, name: 'head' });

  const headFront = headPiece(true), headSide = headPiece(false);
  const headY = 1.94;
  card(headFront, 40, { y: headY, z: 0, t: T_HEAD, parent: body, name: 'head' });
  card(headSide, 41, { y: headY + 0.002, z: 0, ry: PROFILE, t: T_HEAD, parent: body, name: 'head side' });

  // Distinct Headwear per character
  const hatPiece = (c) => P2.drawnPiece((gg, ink) => {
    if (id === 'painter') {
      // Soft tilted ochre artist beret with top stem
      gg.fillStyle = ink(c); D.ell(gg, -0.04, 0.24, 0.5, 0.25);
      gg.fillStyle = ink(P2.shade(c, -0.24)); D.rect(gg, -0.36, 0.02, 0.72, 0.1, 0.04);
      gg.fillStyle = ink(P2.shade(c, -0.3)); D.rect(gg, -0.04, 0.45, 0.08, 0.14, 0.03);
    } else if (id === 'lady') {
      // Golden Renaissance pearl circlet & delicate veil bow
      gg.fillStyle = ink(c); D.poly(gg, [[-0.38, 0.04], [0.38, 0.04], [0.28, 0.28], [0, 0.42], [-0.28, 0.28]]);
      gg.fillStyle = ink('#fff8ea', 'print');
      D.ell(gg, 0, 0.24, 0.07, 0.07);
      D.ell(gg, -0.2, 0.16, 0.055, 0.055);
      D.ell(gg, 0.2, 0.16, 0.055, 0.055);
    } else if (id === 'poet') {
      // Dante's iconic scarlet cappuccio cap + golden laurel wreath
      gg.fillStyle = ink(c); D.poly(gg, [[-0.42, 0.02], [0.42, 0.02], [0.36, 0.34], [-0.36, 0.34]]);
      gg.fillStyle = ink('#d9b652', 'print');
      D.poly(gg, [[-0.46, 0.14], [-0.28, 0.44], [-0.14, 0.36], [-0.34, 0.1]]);
      D.poly(gg, [[0.46, 0.14], [0.28, 0.44], [0.14, 0.36], [0.34, 0.1]]);
      D.ell(gg, 0, 0.36, 0.14, 0.08);
    } else {
      // Traveler feathered beret
      gg.fillStyle = ink(c); D.ell(gg, 0, 0.22, 0.46, 0.24);
      gg.fillStyle = ink(P2.shade(c, -0.22)); D.rect(gg, -0.4, 0.02, 0.8, 0.1, 0.04);
      gg.fillStyle = ink('#f2d68a', 'print'); D.poly(gg, [[0.14, 0.24], [0.46, 0.56], [0.36, 0.6], [0.1, 0.3]]);
    }
  }, { w: 1.06, h: 0.66, name: 'hat' });

  const hatY = 2.6, hatSide = hatPiece(P2.shade(cfg.hat, -0.08));
  card(hatPiece(cfg.hat), 50, { y: hatY, z: 0, t: T_HAT, parent: body, name: 'hat' });
  card(hatSide, 51, { y: hatY + 0.002, z: 0, ry: PROFILE, t: T_HAT, parent: body, name: 'hat side' });

  // Arms tightly seated at shoulders (z = 0, thinner than coat so shoulders never Z-fight!)
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.08);
    gg.fillStyle = ink(cfg.collar); D.rect(gg, -0.1, 0.12, 0.2, 0.08, 0.03);
    gg.fillStyle = ink(cfg.skin); D.ell(gg, 0, 0.07, 0.085, 0.08);
  }, { w: 0.3, h: 0.85, name });
  const shoulderX = cx.x1 + 0.05;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.92, 0); body.add(sh);
    const side = armArt(cfg.coatSide, `arm ${i} side`);
    card(armArt(cfg.coat, `arm ${i}`), 60 + i, { y: -0.78, z: 0, t: T_ARM, parent: sh, name: `arm ${i}` });
    card(side, 70 + i, { y: -0.778, z: 0, ry: PROFILE, t: T_ARM, parent: sh, name: `arm ${i} side` });
    return sh;
  });

  // Character-specific Back Accessory (scroll satchel / painter palette / flower basket / Commedia book)
  const bagPiece = (side) => P2.drawnPiece((gg, ink) => {
    const w = side ? 0.24 : 0.64, x0 = -w / 2;
    if (id === 'painter') {
      // Wooden artist palette with paint dabs + brush handle
      gg.fillStyle = ink('#7c4c2d'); D.rect(gg, 0.04, 0.56, 0.1, 0.62, 0.03);
      gg.fillStyle = ink(cfg.bag); D.ell(gg, 0, 0.38, side ? 0.13 : 0.34, 0.36);
      if (!side) {
        gg.fillStyle = ink('#c84b36', 'print'); D.ell(gg, -0.16, 0.5, 0.07, 0.07);
        gg.fillStyle = ink('#e6b84c', 'print'); D.ell(gg, 0.02, 0.56, 0.07, 0.07);
        gg.fillStyle = ink('#3b73a8', 'print'); D.ell(gg, 0.16, 0.44, 0.07, 0.07);
        gg.fillStyle = ink('#4c8c5a', 'print'); D.ell(gg, 0.12, 0.26, 0.07, 0.07);
      }
    } else if (id === 'lady') {
      // Woven Florentine flower basket with terracotta & cream blossoms
      gg.fillStyle = ink('#c85a46'); D.ell(gg, side ? 0 : -0.14, 0.72, 0.12, 0.12);
      gg.fillStyle = ink('#f4d67a'); D.ell(gg, side ? 0 : 0.14, 0.74, 0.11, 0.11);
      gg.fillStyle = ink('#557d4d'); D.ell(gg, 0, 0.64, side ? 0.11 : 0.28, 0.12);
      gg.fillStyle = ink(cfg.bag); D.rect(gg, x0, 0.06, w, 0.58, 0.08);
      gg.fillStyle = ink(P2.shade(cfg.bag, -0.25), 'print'); D.rect(gg, x0, 0.34, w, 0.08);
    } else if (id === 'poet') {
      // Gilded leather-bound Divina Commedia book + white quill feather
      gg.fillStyle = ink('#f7efe0'); D.poly(gg, [[0.02, 0.68], [0.16, 1.16], [0.06, 1.18], [-0.04, 0.7]]);
      gg.fillStyle = ink(cfg.bag); D.rect(gg, x0, 0.04, w, 0.72, 0.06);
      gg.fillStyle = ink('#e8c468', 'print'); D.rect(gg, x0 + 0.05, 0.12, Math.max(0.08, w - 0.1), 0.56);
      gg.fillStyle = ink(cfg.bag, 'print'); D.rect(gg, x0 + 0.09, 0.18, Math.max(0.04, w - 0.18), 0.44);
    } else {
      // Traveler leather satchel + parchment scroll
      gg.fillStyle = ink('#f4e6c4'); D.rect(gg, -0.11, 0.62, 0.22, 0.56, 0.05);
      gg.fillStyle = ink('#c24e35', 'print'); D.rect(gg, -0.11, 0.84, 0.22, 0.06);
      gg.fillStyle = ink(cfg.bag); D.rect(gg, x0, 0, w, 0.72, 0.08);
      gg.fillStyle = ink(P2.shade(cfg.bag, -0.25), 'print'); D.rect(gg, x0, 0.42, w, 0.12);
      gg.fillStyle = ink('#e8c16c', 'print'); D.rect(gg, -0.06, 0.38, 0.12, 0.1);
    }
  }, { w: 0.74, h: 1.24, name: 'satchel' });

  // Seated snugly flush against the back of the coat (thinner than coat side = zero coplanar Z-fighting!)
  const bagSide = bagPiece(true), bagY = 1.0;
  card(bagSide, 81, { x: 0, y: bagY + 0.002, z: -0.32, ry: PROFILE, t: T_BAG, parent: body, name: 'satchel side' });
  card(bagPiece(false), 80, { y: bagY, z: -0.38, t: T_BAG, parent: body, name: 'satchel' });

  const legLen = 0.96, stepLen = 1.05, R = stepLen / (2 * legLen);
  const legAng = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = (walked / stepLen) * Math.PI, l0 = legAng(ph, gait), l1 = legAng(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.75; arms[1].rotation.x = l1 * 0.75;
    body.position.y = Math.abs(Math.sin(ph)) * 0.045 * gait;
  };
  return g;
}

export function buildTravelerDoll(H) {
  return buildCharacterDoll(H, 'traveler');
}

// ---- Hand-Built Clip-Free Segmented Ponte Vecchio -----------------------------------------------------
export function buildPonteVecchio({ H, pool, center, yaw, span = 45.7, deckY = 2.0, seed = 500 } = {}) {
  const paper = H.paper;
  const g = new THREE.Group();
  const hs = span / 2;
  const rampL = 6.8;
  const deckW = 3.9;
  const flatZ = hs - rampL;
  const deckH = (z) => {
    const az = Math.abs(z);
    if (az >= hs) return 0;
    if (az <= flatZ) return deckY;
    return deckY * (hs - az) / rampL;
  };

  const base = { paper, thickness: 0.09, edgeWidth: 0.05, back: 'kraft', pxPerUnit: 40, effects: 1 };
  const stonePaint = (P) => {
    const { box, g: gg } = P;
    P.gradient(P2.shade(PAL.stoneLight, 0.06), P2.shade(PAL.stoneDark, -0.08), 0.5);
    P.marks('brick', { color: P2.shade(PAL.stoneDark, -0.35), alpha: 0.45, size: 0.14 });
    gg.fillStyle = P2.shade(PAL.stoneLight, 0.12);
    gg.fillRect(box.x0 - 0.1, box.y1 - 0.36, box.w + 0.2, 0.14);
    gg.fillStyle = P2.shade(PAL.stoneDark, -0.2);
    gg.fillRect(box.x0 - 0.1, box.y1 - 0.2, box.w + 0.2, 0.2);
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 8 });
  };
  const cobblePaint = (P) => {
    const { box, g: gg } = P;
    P.gradient('#dcd0b8', '#c8ba9d', 0.5);
    P.marks('brick', { color: '#94846a', alpha: 0.42, size: 0.12 });
    gg.fillStyle = P2.rgba('#b3a387', 0.55);
    gg.fillRect(box.x0 + 0.08, box.y0, 0.26, box.h);
    gg.fillRect(box.x1 - 0.34, box.y0, 0.26, box.h);
    P.innerShade(PAL.ink, { alpha: 0.16, blurPx: 6 });
  };

  // 1. Walkable Deck (2 end ramps + central level deck)
  const deckGroup = new THREE.Group();
  g.add(deckGroup);
  const rampSlope = Math.hypot(rampL, deckY);
  const rampAng = Math.atan2(deckY, rampL);
  const ramps = [];
  for (const s of [1, -1]) {
    const piv = new THREE.Group();
    piv.position.set(0, 0.02, s * hs);
    piv.rotation.order = 'YXZ';
    piv.rotation.y = s > 0 ? 0 : Math.PI;
    piv.add(makeCard(P2.shape.rect(deckW, rampSlope), {
      ...base, seed: seed + (s > 0 ? 1 : 2), paint: cobblePaint, folds: ['bottom', 'top'],
    }));
    deckGroup.add(piv);
    ramps.push({ piv });
  }
  const flatCard = makeCard(P2.shape.rect(deckW, flatZ * 2 + 0.2), {
    ...base, seed: seed + 3, paint: cobblePaint, folds: ['bottom', 'top'],
  });
  const flatPiv = new THREE.Group();
  flatPiv.position.set(0, deckY, flatZ + 0.1);
  flatPiv.add(flatCard);
  deckGroup.add(flatPiv);

  // 2. Three wide segmental masonry arches + thick stone cutwater piers (matching real Ponte Vecchio photo!)
  const sidePts = [[-hs, 0]];
  const arches = [[-11.2, 4.7], [0, 5.2], [11.2, 4.7]];
  for (const [ac, ar] of arches) {
    sidePts.push([ac - ar, 0]);
    for (let i = 1; i < 14; i++) {
      const a = Math.PI - (Math.PI * i) / 14;
      sidePts.push([ac + Math.cos(a) * ar, Math.sin(a) * 1.58]);
    }
    sidePts.push([ac + ar, 0]);
  }
  sidePts.push([hs, 0]);
  for (let i = 20; i >= 0; i--) {
    const z = -hs + (2 * hs * i) / 20;
    sidePts.push([z, deckH(z) + 0.65]);
  }

  const sides = [];
  for (const sx of [-1, 1]) {
    const piv = new THREE.Group();
    piv.position.set(sx * (deckW / 2 + 0.05), 0.02, 0);
    const m = makeCard(sidePts, {
      ...base, seed: seed + (sx > 0 ? 10 : 11), paint: stonePaint, folds: ['bottom'], back: 'mirror',
    });
    m.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    piv.add(m);
    g.add(piv);
    sides.push({ piv, sx });
  }

  // Central 3-Arch Open Stone Viewing Loggia on the East & West bridge sides (iconic centerpiece of real Ponte Vecchio photo!)
  const loggiaW = 8.4, loggiaH = 2.45;
  const loggiaHoles = [];
  for (let i = -1; i <= 1; i++) {
    const cx = i * (loggiaW / 3);
    const hw = loggiaW / 6 - 0.36;
    const hBase = 0.06, springY = 1.18;
    const hole = [[cx - hw, hBase], [cx - hw, springY]];
    for (let k = 1; k < 10; k++) {
      const a = Math.PI - (Math.PI * k) / 10;
      hole.push([cx + Math.cos(a) * hw, springY + Math.sin(a) * hw]);
    }
    hole.push([cx + hw, springY], [cx + hw, hBase]);
    loggiaHoles.push(hole);
  }
  const loggiaStonePaint = (P) => {
    const { box } = P;
    P.gradient('#efe2c4', '#d8c59e', 0.5);
    P.marks('brick', { color: '#9c8866', alpha: 0.32, size: 0.12 });
    P.layer((lg) => {
      lg.fillStyle = '#e5d4b0';
      lg.fillRect(box.x0 - 0.05, box.y1 - 0.28, box.w + 0.1, 0.28);
    }, '#e5d4b0', { lip: 0.5, depth: 0.55 });
    P.innerShade(PAL.ink, { alpha: 0.2, blurPx: 6 });
  };
  const centralLoggiaGrp = new THREE.Group();
  const eastArcade = makeCard(P2.shape.rect(loggiaW, loggiaH), {
    ...base, seed: seed + 15, paint: loggiaStonePaint, holes: loggiaHoles, folds: ['bottom'], back: 'mirror',
  });
  eastArcade.position.set(deckW / 2 + 0.06, 0, 0);
  eastArcade.rotation.y = Math.PI / 2;
  const westArcade = makeCard(P2.shape.rect(loggiaW, 0.92), {
    ...base, seed: seed + 16, paint: stonePaint, folds: ['bottom'], back: 'mirror',
  });
  westArcade.position.set(-(deckW / 2 + 0.06), 0, 0);
  westArcade.rotation.y = -Math.PI / 2;
  centralLoggiaGrp.add(eastArcade, westArcade);
  g.add(centralLoggiaGrp);

  // Diagonal dark-timber support struts (sporti!) extending cleanly out under the cantilevered goldsmith shops!
  const strutMat = new THREE.MeshLambertMaterial({ color: '#4c2f1c' });
  const strutsGrp = new THREE.Group();
  for (const sx of [-1, 1]) {
    for (const sz of [-15.4, -13.6, -11.8, -10.0, -8.2, -6.4, 6.4, 8.2, 10.0, 11.8, 13.6, 15.4]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 0.16), strutMat);
      strut.position.set(sx * (deckW / 2 + 1.08), -0.68, sz);
      strut.rotation.z = -sx * 0.88;
      strut.castShadow = true;
      strutsGrp.add(strut);
    }
  }
  g.add(strutsGrp);

  g.userData.walk = {
    frame: g,
    heightAt: (x, z) => (Math.abs(x) <= deckW / 2 + 0.12 && Math.abs(z) <= hs + 0.18 ? deckH(z) : null),
  };

  g.userData.follow = (p) => {
    const eDeck = sm5(0.04, 0.55, p);
    const eSides = sm5(0.14, 0.72, p);
    for (const r of ramps) {
      r.piv.position.y = 0.02 + 0.055 * (1 - eDeck);
      r.piv.rotation.x = -(Math.PI / 2 - rampAng * eDeck);
    }
    flatPiv.position.y = deckY * eDeck + 0.08 * (1 - eDeck);
    flatPiv.rotation.x = -Math.PI / 2;
    for (const s of sides) {
      s.piv.visible = eSides > 0.04;
      s.piv.rotation.z = s.sx * (-Math.PI / 2 * (1 - eSides));
    }
    centralLoggiaGrp.position.y = deckY * eDeck;
    centralLoggiaGrp.visible = eSides > 0.25;
    strutsGrp.position.y = deckY * eDeck;
    strutsGrp.visible = eSides > 0.3;
  };
  g.userData.follow(1);

  // Convert bridge-local (lx, lz) -> world (wx, wz)
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const toWorld = (lx, lz) => [center[0] + lx * cy + lz * sy, center[1] - lx * sy + lz * cy];

  // 3. 12 Photo-Accurate Colorful Cantilevered Goldsmith Workshops (ochre-yellow, apricot-orange, honey-cream + green shutters on BOTH faces!)
  const pvShopColors = [
    { wall: '#f6cf52', shutter: '#346134' }, // sunlit Tuscan yellow + green shutters
    { wall: '#ee9a4a', shutter: '#5e3924' }, // warm apricot-orange + walnut shutters
    { wall: '#f2e0b4', shutter: '#3d6938' }, // sunlit cream-ochre + sage-green shutters
    { wall: '#f4be48', shutter: '#2f5732' }, // golden honey-ochre + dark green shutters
    { wall: '#e8a85e', shutter: '#4c3222' }, // warm amber plaster + brown shutters
    { wall: '#f7de86', shutter: '#366136' }, // bright lemon-ochre + Florentine green shutters
  ];
  const unitRect = P2.shape.rect(1, 1);
  const paintPonteVecchioShop = (wallCol, shutterCol) => (P) => {
    const { box, g: gg } = P;
    // Vivid sunlit Tuscan ochre / apricot / cream plaster across the full 1x1 card!
    P.gradient(P2.shade(wallCol, 0.08), P2.shade(wallCol, -0.1), 0.5);
    // Subtle dark timber bottom beam & top eave band
    gg.fillStyle = '#4e311d';
    gg.fillRect(box.x0, box.y0, box.w, 0.07);
    gg.fillStyle = P2.shade(wallCol, -0.22);
    gg.fillRect(box.x0, box.y1 - 0.07, box.w, 0.07);
    // 2 rows x 2 cols of crisp Florentine windows with green/walnut louvered shutters & warm sunset glow!
    const ww = 0.16, wh = 0.24, sw = 0.075;
    for (const wy of [0.2, 0.58]) {
      for (const cx of [0.28, 0.72]) {
        const wx = box.x0 + cx * box.w;
        // Stone sill & lintel
        gg.fillStyle = '#d8ccb2';
        gg.fillRect(wx - ww / 2 - 0.02, wy - 0.025, ww + 0.04, 0.025);
        gg.fillRect(wx - ww / 2 - 0.02, wy + wh, ww + 0.04, 0.025);
        // Shutters flanking each window
        gg.fillStyle = shutterCol;
        gg.fillRect(wx - ww / 2 - sw - 0.01, wy, sw, wh);
        gg.fillRect(wx + ww / 2 + 0.01, wy, sw, wh);
        // Dark glass + warm glowing pane
        gg.fillStyle = '#333d42';
        gg.fillRect(wx - ww / 2, wy, ww, wh);
        P.glow((lg) => {
          lg.fillStyle = '#ffd17a';
          lg.fillRect(wx - ww / 2 + 0.015, wy + 0.02, ww - 0.03, wh - 0.04);
        });
      }
    }
    P.innerShade(PAL.ink, { alpha: 0.18, blurPx: 5 });
  };

  const pvWallMats = pvShopColors.map((c, idx) => makeCard(unitRect, {
    paper, seed: seed + 60 + idx * 3, thickness: 0.08, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 220, effects: 1,
    paint: paintPonteVecchioShop(c.wall, c.shutter),
  }).material);

  const modules = [];
  const shopSpecs = [
    { sz: 14.4, len: 3.5, h: 2.15, d: 2.25, r: 0.78 },
    { sz: 10.6, len: 3.6, h: 2.48, d: 2.55, r: 0.92 },
    { sz: 6.7,  len: 3.6, h: 2.22, d: 2.35, r: 0.84 },
    { sz: -6.7,  len: 3.6, h: 2.36, d: 2.45, r: 0.88 },
    { sz: -10.6, len: 3.6, h: 2.08, d: 2.2,  r: 0.76 },
    { sz: -14.4, len: 3.5, h: 2.32, d: 2.38, r: 0.86 },
  ];

  let sc = 0;
  for (const sx of [-1, 1]) {
    for (const sp of shopSpecs) {
      const lx = sx * (deckW / 2 + 0.12);
      const [wx, wz] = toWorld(lx, sp.sz);
      const shopNode = buildOrigamiHouse({
        w: sp.len, d: sp.d, wallH: sp.h, roofH: sp.r,
        wallMat: pvWallMats[sc % pvWallMats.length],
        roofMat: pool.roofs[sc % pool.roofs.length],
        overhang: 0.15,
      });
      const wrap = new THREE.Group();
      shopNode.position.y = 0.04;
      wrap.add(shopNode);
      wrap.userData.follow = (p) => {
        shopNode.position.y = 0.04 + (deckY - 0.06) * sm5(0, 0.45, Math.max(0, p));
        shopNode.userData.follow(p);
      };
      const shopYaw = yaw + (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const h = H.popup(null, null, {
        node: wrap, height: sp.h + sp.r + deckY, x: wx, z: wz, yaw: shopYaw, level: true, sight: true,
      });
      H.glowing(h.group);
      modules.push({ h, x: wx, z: wz });
      sc++;
    }
  }

  // 4. Continuous Sunlit Cream-Ochre Corridoio Vasariano with Square Dark-Framed Windows (printed both faces!)
  const vasariMat = makeCard(unitRect, {
    paper, seed: seed + 140, thickness: 0.08, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 220, effects: 1,
    paint: (P) => {
      const { box, g: gg } = P;
      P.gradient('#f6e7c6', '#e4d0a6', 0.5);
      // Warm cornice band along top of Vasari Corridor
      gg.fillStyle = '#c4ab7e';
      gg.fillRect(box.x0, box.y1 - 0.12, box.w, 0.12);
      // Regularly spaced rectangular dark-framed Vasari windows (as in real photo!)
      for (let i = 0; i < 3; i++) {
        const wx = box.x0 + ((i + 0.5) / 3) * box.w;
        const wy = box.y0 + box.h * 0.42;
        gg.fillStyle = '#9e8c72';
        gg.fillRect(wx - 0.11, wy - 0.02, 0.22, 0.28);
        gg.fillStyle = '#3c3632';
        gg.fillRect(wx - 0.085, wy + 0.01, 0.17, 0.22);
        P.glow((lg) => {
          lg.fillStyle = '#ffcf78';
          lg.fillRect(wx - 0.07, wy + 0.025, 0.14, 0.18);
        });
      }
      P.innerShade(PAL.ink, { alpha: 0.18, blurPx: 5 });
    },
  }).material;

  const vasariZ = [13.5, 6.8, 0.0, -6.8, -13.5];
  vasariZ.forEach((vz, idx) => {
    const lx = deckW / 2 + 0.14;
    const [wx, wz] = toWorld(lx, vz);
    const vLen = idx === 2 ? 7.6 : 6.7;
    const vNode = buildOrigamiHouse({
      w: vLen, d: 1.95, wallH: 1.75, roofH: 0.62,
      wallMat: vasariMat, roofMat: pool.roofs[0], overhang: 0.16,
    });
    const wrap = new THREE.Group();
    vNode.position.y = 0.08;
    wrap.add(vNode);
    wrap.userData.follow = (p) => {
      vNode.position.y = 0.08 + (deckY + 2.38) * sm5(0.15, 0.65, Math.max(0, p));
      vNode.userData.follow(p);
    };
    const h = H.popup(null, null, {
      node: wrap, height: 6.2, x: wx, z: wz, yaw: yaw - Math.PI / 2, level: true, sight: true,
    });
    H.glowing(h.group);
    modules.push({ h, x: wx, z: wz });
  });

  return { bridgeNode: g, modules };
}

// ---- Riverside Café Terrace (22 Lungarno degli Acciaiuoli, overlooking Ponte Vecchio & Arno) ----------
/**
 * Builds the real-world Lungarno degli Acciaiuoli riverside café terrace (sand-beige slanted awnings with white
 * front bars, curved dark-iron arch frames, cream banquette cushions, walnut bistro tables with tiny glowing
 * table lamps, dark-iron chairs, terracotta potted cypresses, seated guests, and riverside brick parapet).
 * Local frame: origin at facade midpoint (z = 0 against wall, +z extends outward toward the Arno River).
 */
export function buildRiversideCafe({ paper, seed = 1420 }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const ironMat = new THREE.MeshLambertMaterial({ color: '#26282c' });
  const walnutMat = new THREE.MeshLambertMaterial({ color: '#6b3e24' });
  const chromeMat = new THREE.MeshLambertMaterial({ color: '#cfd3d8' });
  const cushionMat = new THREE.MeshLambertMaterial({ color: '#efe2c4' });
  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4d2', emissive: new THREE.Color('#ffbe58'), emissiveIntensity: 0.9, roughness: 0.3,
  });
  const terraMat = new THREE.MeshLambertMaterial({ color: '#b86242' });

  const awningGroup = new THREE.Group();
  const furnitureGroup = new THREE.Group();
  g.add(awningGroup, furnitureGroup);

  // 1. Two warm sand-beige slanted awnings with white front valance bars (matching Street View photos!)
  const awningSpecs = [
    { cx: -1.85, w: 4.5, d: 2.05 }, // larger left bay (3 tables)
    { cx: 2.35,  w: 2.9, d: 1.95 }, // right bay (1–2 tables)
  ];
  const paintAwning = (P) => {
    const { box, g: gg } = P;
    P.gradient('#e2cca4', '#cbb082', 0.5);
    // Subtle canvas seam stripes
    gg.fillStyle = 'rgba(130, 96, 56, 0.14)';
    for (let i = 1; i < 6; i++) {
      gg.fillRect(box.x0 + (box.w * i) / 6, box.y0, 0.03, box.h);
    }
    // Crisp white front valence bar along the leading edge
    gg.fillStyle = '#f8f4ea';
    gg.fillRect(box.x0, box.y0, box.w, 0.16);
    P.innerShade(PAL.ink, { alpha: 0.14, blurPx: 5 });
  };

  awningSpecs.forEach((aw, idx) => {
    // Slanted canopy hinged at facade wall (y = 3.05, z = 0.04) sloping forward to (y = 2.28, z = aw.d)
    const slopeLen = Math.hypot(aw.d, 0.78);
    const canopy = makeCard(P2.shape.rect(aw.w, slopeLen), {
      paper, seed: seed + idx * 5, thickness: 0.055, edgeWidth: 0.025, back: 'mirror', pxPerUnit: 48, paint: paintAwning,
    });
    const piv = new THREE.Group();
    piv.position.set(aw.cx, 3.05, 0.04);
    piv.rotation.x = Math.PI / 2 + Math.atan2(0.78, aw.d); // slopes downward & outward along +z
    canopy.position.set(0, 0, 0);
    piv.add(canopy);
    // Thick white northern snow blanket resting on top of each slanted café awning!
    addSnowCap(piv, aw.w + 0.04, slopeLen - 0.12, 0.16, 0, slopeLen * 0.52, -0.10);
    awningGroup.add(piv);

    // Front vertical sand-beige valance flap hanging below the white bar
    const valance = makeCard(P2.shape.rect(aw.w, 0.34), {
      paper, seed: seed + 10 + idx, thickness: 0.04, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 48,
      paint: (P) => { P.fill('#d4ba8c'); P.innerShade(PAL.ink, { alpha: 0.12, blurPx: 4 }); },
    });
    valance.position.set(aw.cx, 1.94, aw.d);
    awningGroup.add(valance);

    // Curved dark-iron patio frame posts on left & right of each awning bay (iconic detail in both photos!)
    for (const sx of [-1, 1]) {
      const px = aw.cx + sx * (aw.w / 2 - 0.12);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.28, 0.06), ironMat);
      post.position.set(px, 1.14, aw.d - 0.06);
      post.castShadow = true;
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, aw.d), ironMat);
      topBar.position.set(px, 2.28, aw.d / 2);
      awningGroup.add(post, topBar);
    }
  });

  // Warm café signboard plaque between the two awnings (white stone plaque like the Street View photo!)
  const plaque = makeCard(P2.shape.rect(0.72, 0.62), {
    paper, seed: seed + 25, thickness: 0.04, edgeWidth: 0.02, back: 'kraft', pxPerUnit: 64,
    paint: (P) => {
      const { box, g: gg } = P;
      P.fill('#f6f0e2');
      gg.fillStyle = '#a44332';
      gg.fillRect(box.x0 + 0.1, box.y1 - 0.16, box.w - 0.2, 0.05);
      gg.fillStyle = '#5c4636';
      for (let i = 0; i < 4; i++) gg.fillRect(box.x0 + 0.12, box.y0 + 0.12 + i * 0.09, box.w - 0.24, 0.03);
      P.innerShade(PAL.ink, { alpha: 0.15, blurPx: 3 });
    },
  });
  plaque.position.set(0.64, 1.85, 0.06);
  awningGroup.add(plaque);

  // 2. Cream cushioned banquette bench along the wall (left bay + right bay)
  const addBanquette = (cx, len) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.36, 0.56), walnutMat);
    base.position.set(cx, 0.18, 0.32); base.castShadow = base.receiveShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(len - 0.06, 0.11, 0.54), cushionMat);
    seat.position.set(cx, 0.42, 0.34); seat.castShadow = seat.receiveShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(len - 0.06, 0.46, 0.11), cushionMat);
    back.position.set(cx, 0.68, 0.11); back.rotation.x = -0.14; back.castShadow = true;
    furnitureGroup.add(base, seat, back);
  };
  addBanquette(-1.85, 3.9);
  addBanquette(2.35, 2.2);

  // 3. Walnut-wood square bistro tables + glowing table lamps + dark wrought-iron café chairs
  const tableXs = [-3.1, -1.85, -0.6, 2.35];
  tableXs.forEach((tx, idx) => {
    const tz = 1.18;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.36), chromeMat);
    foot.position.set(tx, 0.025, tz);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.62, 8), chromeMat);
    stem.position.set(tx, 0.34, tz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.72), walnutMat);
    top.position.set(tx, 0.66, tz); top.castShadow = top.receiveShadow = true;
    // Fluffy snow pillow resting on each outdoor bistro table!
    addSnowCap(furnitureGroup, 0.72, 0.08, 0.68, tx, 0.72, tz);
    // Tiny warm glowing Italian bistro table lamp!
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 0.14, 8), chromeMat);
    lBase.position.set(tx, 0.76, tz);
    const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.11, 8), lampGlowMat);
    lShade.position.set(tx, 0.86, tz);
    furnitureGroup.add(foot, stem, top, lBase, lShade);

    // Opposite dark-iron bistro chair (facing the banquette)
    const chZ = tz + 0.54;
    const cSeat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.045, 0.4), ironMat);
    cSeat.position.set(tx, 0.42, chZ); cSeat.castShadow = true;
    const cBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.045), ironMat);
    cBack.position.set(tx, 0.64, chZ + 0.18); cBack.castShadow = true;
    for (const lx of [-0.17, 0.17]) {
      for (const lz of [-0.16, 0.16]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.42, 0.035), ironMat);
        leg.position.set(tx + lx, 0.21, chZ + lz);
        furnitureGroup.add(leg);
      }
    }
    furnitureGroup.add(cSeat, cBack);

    // Seated paper-doll café guests at 2 of the tables (enjoying espresso by the Arno!)
    if (idx === 0 || idx === 3) {
      const coatCol = idx === 0 ? '#5c463c' : '#8c4e38';
      const hairCol = idx === 0 ? '#3a261a' : '#6a4428';
      const guestPc = P2.drawnPiece((gg, ink) => {
        gg.fillStyle = ink(coatCol); D.poly(gg, [[-0.28, 0], [0.28, 0], [0.24, 0.64], [-0.24, 0.64]]);
        gg.fillStyle = ink('#f4e8d0', 'print'); D.rect(gg, -0.09, 0.36, 0.18, 0.26);
        gg.fillStyle = ink(hairCol); D.ell(gg, 0, 0.88, 0.24, 0.24);
        gg.fillStyle = ink('#f2caa8'); D.ell(gg, 0, 0.86, 0.19, 0.19);
        gg.fillStyle = ink('#2c1d13', 'print'); D.ell(gg, -0.06, 0.88, 0.025, 0.03); D.ell(gg, 0.06, 0.88, 0.025, 0.03);
      }, { w: 0.66, h: 1.18, name: 'cafe-guest' });
      const gc = makeCard(guestPc[0], {
        paint: guestPc[1], paper, seed: seed + 40 + idx, thickness: 0.055, edgeWidth: 0.03, back: 'mirror', pxPerUnit: 56,
      });
      gc.position.set(tx, 0.45, 0.44);
      furnitureGroup.add(gc);
    }
  });

  // 4. Two terracotta potted conical cypress/laurel shrubs flanking the café terrace (exact Street View detail!)
  const potTreePc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#4c6b3c'); D.poly(gg, [[-0.36, 0], [0.36, 0], [0.22, 0.85], [0, 1.38], [-0.22, 0.85]]);
    gg.fillStyle = ink('#688a4f', 'print'); D.poly(gg, [[-0.22, 0.12], [0.18, 0.12], [0, 1.18]]);
  }, { w: 0.82, h: 1.46, name: 'cafe-shrub' });
  for (const [px, idx] of [[-4.35, 0], [4.05, 1]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.48, 8), terraMat);
    pot.position.set(px, 0.24, 0.92); pot.castShadow = true;
    const t1 = makeCard(potTreePc[0], {
      paint: potTreePc[1], paper, seed: seed + 60 + idx, thickness: 0.045, edgeWidth: 0.025, back: 'mirror', pxPerUnit: 52,
    });
    const t2 = makeCard(potTreePc[0], {
      paint: potTreePc[1], paper, seed: seed + 62 + idx, thickness: 0.045, edgeWidth: 0.025, back: 'mirror', pxPerUnit: 52,
    });
    t1.position.set(px, 0.44, 0.92);
    t2.position.set(px, 0.442, 0.92); t2.rotation.y = Math.PI / 2;
    furnitureGroup.add(pot, t1, t2);
  }

  g.userData.follow = (p) => {
    const e = sm5(0.05, 0.85, Math.max(0, p));
    g.visible = e > 0.01;
    awningGroup.scale.set(1, 0.05 + 0.95 * e, 0.05 + 0.95 * e);
    furnitureGroup.scale.set(1, 0.04 + 0.96 * e, 1);
  };
  g.userData.follow(0);
  return g;
}

// ---- Exact Shoreline-Aligned Florentine Brick & Stone Riverside Parapet Wall (+ Mounted Coping Lamps!) -
export function buildRiversideParapet({ paper, length = 12, seed = 1480, lampPost = null, addSitter = false }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const wall = makeCard(P2.shape.rect(length, 0.78), {
    paper, seed, thickness: 0.26, edgeWidth: 0.03, back: 'mirror', pxPerUnit: 36,
    paint: (P) => {
      const { box, g: gg } = P;
      P.gradient('#c47452', '#a65a3c', 0.5);
      P.marks('brick', { color: '#7a3e28', alpha: 0.42, size: 0.1 });
      gg.fillStyle = '#e8dcc4';
      gg.fillRect(box.x0, box.y1 - 0.13, box.w, 0.13);
      P.innerShade(PAL.ink, { alpha: 0.16, blurPx: 4 });
    },
  });
  g.add(wall);
  // Continuous pillowy white northern snow ridge piled along the cream coping of the red-brick parapet!
  addSnowCap(g, length + 0.04, 0.16, 0.34, 0, 0.84, 0);

  // Classic Florentine cast-iron streetlamp seated directly on top of the stone coping (matching Lungarno photo!)
  if (lampPost) {
    const lc1 = makeCard(lampPost.pts, { materials: lampPost.materials, thickness: 0.05 });
    const lc2 = makeCard(lampPost.pts, { materials: lampPost.materials, thickness: 0.05 });
    lc2.rotation.y = Math.PI / 2;
    const lampGrp = new THREE.Group();
    lampGrp.position.set(0, 0.76, 0);
    lampGrp.scale.setScalar(0.86);
    lampGrp.add(lc1, lc2);
    // Cute fluffy snow cap perched right on top of the hexagonal iron streetlamp roof!
    addSnowCap(lampGrp, 0.44, 0.16, 0.44, 0, 2.72, 0);
    g.add(lampGrp);
  }

  // Relaxed person sitting right on the red-brick parapet coping beside the streetlamp, legs dangling over the sidewalk!
  if (addSitter) {
    const sit = new THREE.Group();
    sit.position.set(1.55, 0.78, 0.0); // perched right on the stone coping beside the lamp
    sit.rotation.y = Math.PI; // facing inward (-z = sidewalk / café side) with legs dangling toward sidewalk!
    sit.scale.setScalar(0.84);
    const jacket = '#56524b', jacketSh = '#423f39', pants = '#242322', boot = '#543521', hair = '#a68558', skin = '#f2caa8';
    const mk = (pc, sOff, { x = 0, y = 0, z = 0, ry = 0, rx = 0, t = 0.068, parent = sit } = {}) => {
      const m = makeCard(pc[0], {
        paint: pc[1], paper, seed: seed + sOff, thickness: t, edgeWidth: 0.04, back: 'mirror', pxPerUnit: 56,
      });
      m.position.set(x, y, z); m.rotation.set(rx, ry, 0);
      parent.add(m);
      return m;
    };
    // Seated torso (charcoal-olive jacket + dark inner scarf)
    const torsoPc = (front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(front ? jacket : jacketSh);
      D.poly(gg, [[-0.32, 0], [0.32, 0], [0.36, 0.88], [-0.36, 0.88]]);
      if (front) {
        gg.fillStyle = ink('#262422', 'print'); D.poly(gg, [[-0.12, 0.88], [0.12, 0.88], [0, 0.56]]);
        gg.fillStyle = ink('#8d5b3a', 'print'); D.rect(gg, 0.06, 0.36, 0.06, 0.44);
      }
    }, { w: 0.84, h: 0.96, name: 'sitter-torso' });
    mk(torsoPc(true), 20, { y: 0, z: 0, t: 0.072 });
    mk(torsoPc(false), 21, { y: 0.002, z: 0, ry: Math.PI / 2, t: 0.072 });
    // Head
    const headPc = (front) => P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(hair); D.ell(gg, 0, 0.36, 0.36, 0.36);
      if (front) {
        gg.fillStyle = ink(skin); D.ell(gg, 0, 0.34, 0.29, 0.29);
        gg.fillStyle = ink('#2c1d13', 'print'); D.ell(gg, -0.09, 0.37, 0.032, 0.04); D.ell(gg, 0.09, 0.37, 0.032, 0.04);
      }
    }, { w: 0.82, h: 0.78, name: 'sitter-head' });
    mk(headPc(true), 22, { y: 0.84, z: 0, t: 0.080 });
    mk(headPc(false), 23, { y: 0.842, z: 0, ry: Math.PI / 2, t: 0.080 });
    // Two bent legs extending forward over the coping edge & dangling down the red-brick wall!
    const thighPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(pants); D.rect(gg, -0.11, 0, 0.22, 0.42, 0.06);
    }, { w: 0.28, h: 0.46, name: 'sitter-thigh' });
    const calfPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(pants); D.rect(gg, -0.10, 0.24, 0.20, 0.44, 0.05);
      gg.fillStyle = ink(boot); D.rect(gg, -0.12, 0, 0.26, 0.26, 0.06);
    }, { w: 0.32, h: 0.72, name: 'sitter-calf' });
    for (const [lx, idx] of [[-0.15, 0], [0.15, 1]]) {
      mk(thighPc, 30 + idx, { x: lx, y: 0.06, z: 0.04, rx: Math.PI / 2 - 0.1, t: 0.062 });
      mk(calfPc, 34 + idx, { x: lx, y: -0.62, z: 0.38, rx: 0.08, t: 0.060 });
    }
    // Relaxed arms resting forward on lap
    const armPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(jacket); D.rect(gg, -0.08, 0.1, 0.16, 0.56, 0.06);
      gg.fillStyle = ink(skin); D.ell(gg, 0, 0.05, 0.07, 0.065);
    }, { w: 0.24, h: 0.70, name: 'sitter-arm' });
    mk(armPc, 38, { x: -0.36, y: 0.20, z: 0.14, rx: -0.42, t: 0.060 });
    mk(armPc, 39, { x: 0.36, y: 0.20, z: 0.14, rx: -0.42, t: 0.060 });
    g.add(sit);
  }

  g.userData.follow = (p) => {
    const e = sm5(0.05, 0.82, Math.max(0, p));
    g.visible = e > 0.01;
    g.scale.y = 0.05 + 0.95 * e;
  };
  g.userData.follow(0);
  return g;
}

// ---- Traditional Florentine Renaioli Wooden Riverboat (Boatman with Punting Pole + 1–2 Passengers!) ---
export function buildArnoBoat({ paper, seed = 1620, passengers = 2 }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const hullMat = new THREE.MeshLambertMaterial({ color: '#2e241e' });
  const trimMat = new THREE.MeshLambertMaterial({ color: '#d8c29b' });
  const woodMat = new THREE.MeshLambertMaterial({ color: '#7a4e2c' });

  // 1. Sleek curved wooden Renaioli hull (dark walnut exterior + cream-oak gunwale trim + wooden benches)
  const hullPts = P2.fromDrawing((gg) => {
    D.poly(gg, [[-1.65, 0.44], [-1.35, 0.04], [1.35, 0.04], [1.65, 0.44], [1.42, 0.48], [-1.42, 0.48]]);
  }, { w: 3.5, h: 0.56, name: 'arno-hull' });
  const hullPaint = (P) => {
    const { box, g: gg } = P;
    P.gradient('#342922', '#221a16', 0.5);
    gg.fillStyle = '#d8c29b';
    gg.fillRect(box.x0, box.y1 - 0.08, box.w, 0.08);
    P.innerShade(PAL.ink, { alpha: 0.25, blurPx: 4 });
  };
  const sideL = makeCard(hullPts, { paper, seed, thickness: 0.05, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 48, paint: hullPaint });
  const sideR = makeCard(hullPts, { paper, seed: seed + 1, thickness: 0.05, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 48, paint: hullPaint });
  sideL.position.set(0, 0, 0.36);
  sideR.position.set(0, 0, -0.36);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.08, 0.68), woodMat);
  deck.position.set(0, 0.14, 0);
  const bench1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.66), trimMat);
  bench1.position.set(0.45, 0.30, 0);
  const bench2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.66), trimMat);
  bench2.position.set(-0.22, 0.30, 0);
  // Bow & stern pointed wooden prows
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.52, 4), hullMat);
  bow.rotation.set(0, Math.PI / 4, -Math.PI / 2); bow.scale.set(1, 1, 0.9); bow.position.set(1.52, 0.26, 0);
  const stern = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.52, 4), hullMat);
  stern.rotation.set(0, Math.PI / 4, Math.PI / 2); stern.scale.set(1, 1, 0.9); stern.position.set(-1.52, 0.26, 0);
  // Tiny red-and-white Florentine stern pennant!
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.52, 6), trimMat);
  flagPole.position.set(-1.46, 0.58, 0);
  const flagCloth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.02), new THREE.MeshLambertMaterial({ color: '#c43e2d' }));
  flagCloth.position.set(-1.60, 0.74, 0);
  g.add(sideL, sideR, deck, bench1, bench2, bow, stern, flagPole, flagCloth);

  // 2. Standing Renaiolo Boatman at the stern (crisp white shirt, dark trousers, animated long diagonal punting pole!)
  const boatman = new THREE.Group();
  boatman.position.set(-1.02, 0.18, 0);
  boatman.rotation.y = Math.PI / 2; // facing bow (+x)
  const bmPc = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink('#26282e'); D.rect(gg, -0.14, 0, 0.11, 0.44, 0.03); D.rect(gg, 0.03, 0, 0.11, 0.44, 0.03);
    gg.fillStyle = ink('#f8f4ec'); D.poly(gg, [[-0.19, 0.42], [0.19, 0.42], [0.22, 0.94], [-0.22, 0.94]]);
    gg.fillStyle = ink('#3b281c'); D.ell(gg, 0, 1.14, 0.18, 0.18);
    gg.fillStyle = ink('#f2caa8'); D.ell(gg, 0, 1.12, 0.14, 0.14);
  }, { w: 0.52, h: 1.38, name: 'boatman' });
  const bm1 = makeCard(bmPc[0], { paint: bmPc[1], paper, seed: seed + 10, thickness: 0.048, edgeWidth: 0.025, back: 'mirror', pxPerUnit: 56 });
  const bm2 = makeCard(bmPc[0], { paint: bmPc[1], paper, seed: seed + 11, thickness: 0.048, edgeWidth: 0.025, back: 'mirror', pxPerUnit: 56 });
  bm2.rotation.y = Math.PI / 2; bm2.position.y = 0.002;
  // Long diagonal wooden punting pole dipping gracefully into the Arno River!
  const polePivot = new THREE.Group();
  polePivot.position.set(0.18, 0.72, 0.08);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.35, 6), woodMat);
  pole.position.set(0, -0.18, 0.12);
  pole.rotation.set(0.45, 0, -0.32);
  polePivot.add(pole);
  boatman.add(bm1, bm2, polePivot);
  g.add(boatman);

  // 3. 1–2 Seated Passengers enjoying the golden-hour Arno cruise!
  const passDefs = [
    { x: 0.42, z: -0.10, coat: '#c4583c', hair: '#4a2e1c', hat: '#f2e4c4' },
    { x: -0.18, z: 0.10, coat: '#3c5e84', hair: '#5e3c24', hat: null },
  ];
  for (let i = 0; i < Math.min(2, passengers); i++) {
    const pd = passDefs[i];
    const pPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink(pd.coat); D.poly(gg, [[-0.19, 0], [0.19, 0], [0.17, 0.48], [-0.17, 0.48]]);
      gg.fillStyle = ink(pd.hair); D.ell(gg, 0, 0.66, 0.17, 0.17);
      gg.fillStyle = ink('#f4cfb0'); D.ell(gg, 0, 0.65, 0.13, 0.13);
      if (pd.hat) { gg.fillStyle = ink(pd.hat); D.rect(gg, -0.22, 0.74, 0.44, 0.06, 0.02); D.ell(gg, 0, 0.81, 0.13, 0.08); }
    }, { w: 0.50, h: 0.96, name: `boat-pass-${i}` });
    const pc1 = makeCard(pPc[0], { paint: pPc[1], paper, seed: seed + 20 + i * 2, thickness: 0.045, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 56 });
    const pc2 = makeCard(pPc[0], { paint: pPc[1], paper, seed: seed + 21 + i * 2, thickness: 0.045, edgeWidth: 0.02, back: 'mirror', pxPerUnit: 56 });
    pc2.rotation.y = Math.PI / 2; pc2.position.y = 0.002;
    const pg = new THREE.Group();
    pg.position.set(pd.x, 0.30, pd.z);
    pg.rotation.y = Math.PI / 2;
    pg.add(pc1, pc2);
    g.add(pg);
  }

  g.userData.animateBoat = (t) => {
    // Gentle river swell bobbing + smooth rhythmic punting-pole dip!
    g.position.y = 0.04 + Math.sin(t * 1.9 + seed) * 0.03;
    g.rotation.z = Math.sin(t * 1.5 + seed) * 0.022;
    polePivot.rotation.x = Math.sin(t * 1.4 + seed) * 0.24;
  };
  return g;
}

// ---- Authentic Florentine "Trattoria Dall'oste" Arched Storefront (for the Restaurant Barker NPC!) ----
export function buildTrattoriaStorefront({ paper, seed = 1520 }) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const woodMat = new THREE.MeshLambertMaterial({ color: '#c49b66' });
  const strawMat = new THREE.MeshLambertMaterial({ color: '#d8b46c' });
  const ironMat = new THREE.MeshLambertMaterial({ color: '#26282c' });

  // 1. Main ochre-sandstone storefront facade card (4.6w x 4.2h, flush against building wall at z = 0.08)
  const facade = makeCard(P2.shape.rect(4.6, 4.2), {
    paper, seed, thickness: 0.14, edgeWidth: 0.03, back: 'kraft', pxPerUnit: 72, effects: 1,
    paint: (P) => {
      const { box, g: gg } = P;
      // Warm Tuscan ochre-sandstone plaster
      P.gradient('#e6d0a2', '#d4ba88', 0.5);

      // Rusticated grey stone block dado (pietra forte) at bottom left & right piers
      const drawDado = (x0, w) => {
        gg.fillStyle = '#9a9488';
        gg.fillRect(x0, box.y0, w, 1.08);
        gg.strokeStyle = '#6e685e'; gg.lineWidth = 0.025;
        for (let row = 0; row < 4; row++) {
          const ry = box.y0 + row * 0.27;
          gg.strokeRect(x0 + 0.02, ry, w - 0.04, 0.27);
          const mid = x0 + w * (row % 2 ? 0.42 : 0.62);
          gg.beginPath(); gg.moveTo(mid, ry); gg.lineTo(mid, ry + 0.27); gg.stroke();
        }
      };
      drawDado(box.x0, 1.15);
      drawDado(box.x1 - 1.35, 1.35);

      // Recessed dark arched doorway + semicircular ornate wrought-iron fanlight grille!
      const dx0 = box.x0 + 1.15, dw = 2.1, dH = 2.55, cx = dx0 + dw / 2;
      // Dark interior doorway + warm vaulted glow
      gg.fillStyle = '#1f1612';
      gg.fillRect(dx0, box.y0, dw, dH);
      gg.beginPath(); gg.arc(cx, box.y0 + dH, dw / 2, 0, Math.PI, false); gg.fill();

      // Warm interior dry-aging glass cabinets on left + golden hanging pendant lights inside!
      gg.fillStyle = '#5e2c26';
      gg.fillRect(dx0 + 0.14, box.y0 + 0.18, 0.62, 1.48);
      gg.strokeStyle = '#b4a89a'; gg.lineWidth = 0.03;
      gg.strokeRect(dx0 + 0.14, box.y0 + 0.18, 0.62, 1.48);
      P.glow((lg) => {
        lg.fillStyle = '#ffbe70';
        lg.fillRect(dx0 + 0.22, box.y0 + 0.30, 0.46, 1.24);
        // Warm golden hanging pendant lights deep inside the trattoria
        for (const px of [cx + 0.15, cx + 0.42, cx + 0.68]) {
          lg.beginPath(); lg.arc(px, box.y0 + 1.65, 0.09, 0, Math.PI * 2); lg.fill();
        }
      });

      // Semicircular ornate wrought-iron fanlight grille above the red sign!
      gg.save();
      gg.strokeStyle = '#cfd4d8'; gg.lineWidth = 0.032;
      const archR = dw / 2 - 0.06;
      gg.beginPath(); gg.arc(cx, box.y0 + dH, archR, 0, Math.PI, false); gg.stroke();
      gg.beginPath(); gg.arc(cx, box.y0 + dH, archR * 0.56, 0, Math.PI, false); gg.stroke();
      for (let i = 1; i < 8; i++) {
        const a = (Math.PI * i) / 8;
        gg.beginPath();
        gg.moveTo(cx, box.y0 + dH);
        gg.lineTo(cx + Math.cos(a) * archR, box.y0 + dH + Math.sin(a) * archR);
        gg.stroke();
      }
      gg.restore();

      // Iconic bright crimson-red "Trattoria Dall'oste" signboard across doorway transom!
      const sy = box.y0 + dH - 0.42, sh = 0.46;
      gg.fillStyle = '#b92422';
      gg.fillRect(dx0 - 0.06, sy, dw + 0.12, sh);
      gg.strokeStyle = '#e8d8c0'; gg.lineWidth = 0.025;
      gg.strokeRect(dx0 - 0.06, sy, dw + 0.12, sh);
      // Crisp white serif text "Trattoria Dall'oste" (canvas Y is flipped in paperkit-2d, so flip locally!)
      gg.save();
      gg.translate(cx, sy + sh * 0.5);
      gg.scale(1, -1);
      gg.fillStyle = '#fff9f0';
      gg.font = 'bold 0.24px Georgia, serif';
      gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.fillText("Trattoria Dall'oste", 0, 0.01);
      gg.restore();

      // Framed "CHIANINERIA" white bull plaque on the right pier (exact photo detail!)
      const qx = box.x1 - 1.05, qy = box.y0 + 1.25, qw = 0.72, qh = 0.84;
      gg.fillStyle = '#2d2926'; gg.fillRect(qx - 0.05, qy - 0.05, qw + 0.10, qh + 0.10);
      gg.fillStyle = '#f2ede0'; gg.fillRect(qx, qy, qw, qh);
      gg.save();
      gg.translate(qx + qw / 2, qy + qh * 0.72);
      gg.scale(1, -1);
      gg.fillStyle = '#2b2623';
      gg.font = 'bold 0.095px Georgia, serif';
      gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.fillText('CHIANINERIA', 0, 0);
      gg.restore();
      // Little Chianina bull silhouette inside plaque
      gg.fillStyle = '#5c544c';
      gg.fillRect(qx + 0.20, qy + 0.24, 0.30, 0.16);
      gg.fillRect(qx + 0.18, qy + 0.14, 0.05, 0.12);
      gg.fillRect(qx + 0.44, qy + 0.14, 0.05, 0.12);

      // Small brown award plaque on left pier ("101 BEST")
      gg.fillStyle = '#7c5334'; gg.fillRect(box.x0 + 0.36, box.y0 + 1.24, 0.34, 0.32);
      gg.fillStyle = '#f6e4bc'; gg.fillRect(box.x0 + 0.42, box.y0 + 1.36, 0.22, 0.08);

      P.innerShade(PAL.ink, { alpha: 0.18, blurPx: 5 });
    },
  });
  facade.position.set(0, 0, 0.09);
  g.add(facade);

  // 2. Street-level props in front of the entrance (matching photo: menu lectern + 4 wooden stools!)
  const props = new THREE.Group();
  // Black pedestal menu lectern on the right side of the doorway
  const lecBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.34), ironMat);
  lecBase.position.set(1.25, 0.03, 0.56);
  const lecPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.98, 8), ironMat);
  lecPole.position.set(1.25, 0.52, 0.56);
  const lecBoard = makeCard(P2.shape.rect(0.56, 0.42), {
    paper, seed: seed + 5, thickness: 0.04, edgeWidth: 0.02, back: 'kraft', pxPerUnit: 64,
    paint: (P) => {
      const { box, g: gg } = P;
      P.fill('#26282c');
      gg.fillStyle = '#f6f2e8';
      gg.fillRect(box.x0 + 0.05, box.y0 + 0.05, box.w - 0.1, box.h - 0.1);
      gg.fillStyle = '#8c7e6c';
      for (let i = 0; i < 4; i++) gg.fillRect(box.x0 + 0.09, box.y0 + 0.09 + i * 0.075, box.w - 0.18, 0.03);
    },
  });
  lecBoard.position.set(1.25, 1.02, 0.56);
  lecBoard.rotation.x = -0.42;
  props.add(lecBase, lecPole, lecBoard);

  // 4 rustic Tuscan wooden stools flanking the doorway (2 pine crate-stools left, 2 straw-seat stools right)
  const addStool = (sx, sz, isStraw) => {
    const sg = new THREE.Group();
    sg.position.set(sx, 0, sz);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.07, 0.34), isStraw ? strawMat : woodMat);
    seat.position.y = 0.44; seat.castShadow = true;
    sg.add(seat);
    for (const lx of [-0.13, 0.13]) {
      for (const lz of [-0.13, 0.13]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.44, 0.045), woodMat);
        leg.position.set(lx, 0.22, lz);
        sg.add(leg);
      }
    }
    props.add(sg);
  };
  addStool(-1.85, 0.42, false);
  addStool(-1.32, 0.42, false);
  addStool(0.74, 0.46, true);
  addStool(1.68, 0.54, true);
  g.add(props);

  g.userData.follow = (p) => {
    const e = sm5(0.05, 0.85, Math.max(0, p));
    g.visible = e > 0.01;
    g.scale.y = 0.04 + 0.96 * e;
  };
  g.userData.follow(0);
  return g;
}

// ---- Living Florentine NPC Doll Builder (Flicker-Free Interlocked Papercraft with Action Props!) ------
/**
 * Roles:
 *  - 'waiter'      : Lungarno riverside café waiter (white shirt, charcoal vest/apron, silver espresso tray)
 *  - 'barker'      : Trattoria host/barker (burgundy apron, mustache, chalkboard menu + beckoning wave arm)
 *  - 'stroller'    : Florentine riverside stroller (camel coat, terracotta scarf)
 *  - 'bridgeGuest' : Ponte Vecchio tourist (sage jacket, cream sunhat)
 *  - 'guide'       : Piazza della Signoria tour guide (navy blazer, terracotta tour flag)
 */
export function buildNpcDoll(H, role = 'waiter', seedOff = 0) {
  const g = new THREE.Group();
  const D = P2.draw2;
  const PROFILE = Math.PI / 2;
  // Micro-stepped thicknesses (same flicker-free recipe as hero dolls!)
  const T_LEG = 0.060, T_ARM = 0.062, T_COAT = 0.072, T_HEAD = 0.080, T_HAT = 0.090;

  const PRESETS = {
    waiter:      { skin: '#f3cca9', hair: '#2f2118', hat: null,      coat: '#f7f3ea', coatSide: '#2c3036', vest: '#2b2e34', apron: '#26292e', pants: '#25282e', boot: '#1e1c1a', tie: '#8f2424' },
    barker:      { skin: '#f0c49e', hair: '#3b2416', hat: '#4a3426', coat: '#f4ead6', coatSide: '#7f2424', vest: '#8c2828', apron: '#7d2222', pants: '#3c3632', boot: '#342218', tie: '#d4a64a' },
    stroller:    { skin: '#f6d4b8', hair: '#6b4528', hat: '#b8764a', coat: '#d4b486', coatSide: '#b89668', vest: null,      apron: null,      pants: '#3a3e44', boot: '#4a2e1e', tie: '#c25238' },
    bridgeGuest: { skin: '#f4cfb0', hair: '#563622', hat: '#efe1bd', coat: '#5c7c58', coatSide: '#486646', vest: null,      apron: null,      pants: '#4a463e', boot: '#4d321e', tie: '#e6c478' },
    guide:       { skin: '#f2c8a4', hair: '#3e291c', hat: '#2c4466', coat: '#2f4b70', coatSide: '#233a58', vest: '#f2e8d0', apron: null,      pants: '#383d44', boot: '#2e2018', tie: '#c44b34' },
  };
  const cfg = PRESETS[role] || PRESETS.waiter;
  const S0 = 2400 + seedOff;

  const card = (piece, seed, { x = 0, y = 0, z = 0, ry = 0, t = T_COAT, parent = g, name = 'npc-part' } = {}) => {
    const m = makeCard(piece[0], {
      paint: piece[1], paper: H.paper, seed: S0 + seed, thickness: t, edgeWidth: 0.045,
      back: 'mirror', contact: null, pxPerUnit: 52,
    });
    m.name = name; m.position.set(x, y, z); m.rotation.y = ry;
    parent.add(m);
    return m;
  };

  // Legs
  const legPc = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.13, 0.22, 0.26, 0.68, 0.07);
    gg.fillStyle = ink(cfg.boot); D.rect(gg, -0.14, 0, 0.28, 0.25, 0.06);
  }, { w: 0.34, h: 0.94, name: 'npc-leg' });

  const legs = [-0.18, 0.18].map((x, i) => {
    const hip = new THREE.Group(); hip.position.set(x, 0.90, 0); g.add(hip);
    card(legPc(cfg.pants), 10 + i, { y: -0.90, z: 0, t: T_LEG, parent: hip });
    card(legPc(P2.shade(cfg.pants, -0.08)), 20 + i, { y: -0.898, z: 0, ry: PROFILE, t: T_LEG, parent: hip });
    return hip;
  });

  const body = new THREE.Group(); g.add(body);

  // Torso
  const coatPc = (front) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(front ? cfg.coat : cfg.coatSide);
    D.poly(gg, [[-0.34, 0], [0.34, 0], [0.40, 1.04], [-0.40, 1.04]]);
    if (front && cfg.vest) {
      gg.fillStyle = ink(cfg.vest, 'print'); D.poly(gg, [[-0.28, 0.38], [0.28, 0.38], [0.32, 0.96], [-0.32, 0.96]]);
      gg.fillStyle = ink('#f8f3e8', 'print'); D.poly(gg, [[-0.14, 1.02], [0.14, 1.02], [0, 0.72]]);
    }
    if (cfg.apron) {
      gg.fillStyle = ink(cfg.apron, 'print'); D.rect(gg, -0.32, -0.02, 0.64, 0.44);
      gg.fillStyle = ink('#e8dfc8', 'print'); D.rect(gg, -0.34, 0.38, 0.68, 0.05);
    }
    if (front && cfg.tie) {
      gg.fillStyle = ink(cfg.tie, 'print');
      if (role === 'stroller') D.poly(gg, [[-0.24, 1.02], [0.24, 1.02], [0.16, 0.64], [-0.08, 0.78]]);
      else D.rect(gg, -0.07, 0.88, 0.14, 0.08);
    }
  }, { w: 0.92, h: 1.12, name: 'npc-coat' });
  card(coatPc(true), 30, { y: 0.84, z: 0, t: T_COAT, parent: body });
  card(coatPc(false), 31, { y: 0.842, z: 0, ry: PROFILE, t: T_COAT, parent: body });

  // Head
  const headPc = (front) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(cfg.hair); D.ell(gg, 0, 0.40, 0.40, 0.40);
    if (front) {
      gg.fillStyle = ink(cfg.skin); D.ell(gg, 0, 0.38, 0.32, 0.32);
      gg.fillStyle = ink('#2c1d13', 'print'); D.ell(gg, -0.10, 0.41, 0.036, 0.044); D.ell(gg, 0.10, 0.41, 0.036, 0.044);
      if (role === 'barker') {
        gg.fillStyle = ink(cfg.hair, 'print'); D.rect(gg, -0.12, 0.29, 0.24, 0.05, 0.02); // cheerful Italian mustache!
      } else {
        gg.strokeStyle = ink('#6e3a28', 'print'); gg.lineWidth = 0.036; gg.beginPath(); gg.arc(0, 0.31, 0.08, 0.2, Math.PI - 0.2); gg.stroke();
      }
    }
  }, { w: 0.92, h: 0.84, name: 'npc-head' });
  card(headPc(true), 40, { y: 1.84, z: 0, t: T_HEAD, parent: body });
  card(headPc(false), 41, { y: 1.842, z: 0, ry: PROFILE, t: T_HEAD, parent: body });

  // Optional hat
  if (cfg.hat) {
    const hatPc = (c) => P2.drawnPiece((gg, ink) => {
      if (role === 'bridgeGuest') {
        gg.fillStyle = ink(c); D.rect(gg, -0.44, 0.04, 0.88, 0.09, 0.04); D.ell(gg, 0, 0.22, 0.30, 0.18);
        gg.fillStyle = ink('#b85238', 'print'); D.rect(gg, -0.28, 0.12, 0.56, 0.05);
      } else {
        gg.fillStyle = ink(c); D.ell(gg, 0, 0.18, 0.40, 0.20);
        gg.fillStyle = ink(P2.shade(c, -0.22)); D.rect(gg, -0.36, 0.02, 0.72, 0.09, 0.03);
      }
    }, { w: 0.96, h: 0.48, name: 'npc-hat' });
    card(hatPc(cfg.hat), 50, { y: 2.46, z: 0, t: T_HAT, parent: body });
    card(hatPc(P2.shade(cfg.hat, -0.08)), 51, { y: 2.462, z: 0, ry: PROFILE, t: T_HAT, parent: body });
  }

  // Arms + Role-Specific Props (Silver Espresso Tray / Chalkboard Menu / Tour Pennant Flag!)
  const armPc = (c) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.09, 0.12, 0.18, 0.62, 0.07);
    gg.fillStyle = ink(cfg.skin); D.ell(gg, 0, 0.06, 0.08, 0.075);
  }, { w: 0.26, h: 0.78, name: 'npc-arm' });
  const armCol = role === 'waiter' ? '#f7f3ea' : cfg.coat;
  const arms = [-0.44, 0.44].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.80, 0); body.add(sh);
    card(armPc(armCol), 60 + i, { y: -0.72, z: 0, t: T_ARM, parent: sh });
    card(armPc(P2.shade(armCol, -0.08)), 70 + i, { y: -0.718, z: 0, ry: PROFILE, t: T_ARM, parent: sh });
    return sh;
  });

  // Role props mounted cleanly on arms!
  if (role === 'waiter') {
    // Silver café serving tray with two espresso cups held proudly forward on right arm!
    const trayGrp = new THREE.Group();
    trayGrp.position.set(0, -0.66, 0.34);
    const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.25, 0.035, 12), new THREE.MeshLambertMaterial({ color: '#d8dce0' }));
    const cup1 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 8), new THREE.MeshLambertMaterial({ color: '#faf6ee' }));
    cup1.position.set(-0.08, 0.07, 0.02);
    const cup2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.11, 8), new THREE.MeshLambertMaterial({ color: '#faf6ee' }));
    cup2.position.set(0.09, 0.07, -0.03);
    trayGrp.add(tray, cup1, cup2);
    arms[1].add(trayGrp);
  } else if (role === 'barker') {
    // Mini wooden chalkboard menu held in left hand while right arm waves to beckon guests!
    const menuPc = P2.drawnPiece((gg, ink) => {
      gg.fillStyle = ink('#6d4428'); D.rect(gg, -0.22, 0, 0.44, 0.56, 0.03);
      gg.fillStyle = ink('#26282a'); D.rect(gg, -0.17, 0.06, 0.34, 0.44, 0.02);
      gg.fillStyle = ink('#f4e8ce', 'print'); D.rect(gg, -0.12, 0.36, 0.24, 0.05); D.rect(gg, -0.11, 0.24, 0.22, 0.04); D.rect(gg, -0.10, 0.14, 0.20, 0.04);
    }, { w: 0.52, h: 0.62, name: 'npc-menu' });
    card(menuPc, 82, { x: -0.04, y: -0.68, z: 0.22, t: 0.04, parent: arms[0] });
  } else if (role === 'guide') {
    // Raised Florentine terracotta tour pennant flag on right arm!
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.35, 6), new THREE.MeshLambertMaterial({ color: '#d8d2c6' }));
    pole.position.set(0, 0.02, 0.14);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.34, 0.48), new THREE.MeshLambertMaterial({ color: '#c44530' }));
    flag.position.set(0, 0.50, 0.36);
    arms[1].add(pole, flag);
  }

  g.scale.setScalar(0.84); // Match hero scale cleanly in Florence world units!
  const stepLen = 0.98;
  g.userData.animate = (walked, gait, t, paused) => {
    const ph = (walked / stepLen) * Math.PI;
    const sw = Math.sin(ph) * 0.55 * gait;
    legs[0].rotation.x = -sw;
    legs[1].rotation.x = sw;
    body.position.y = Math.abs(Math.sin(ph)) * 0.04 * gait;

    if (role === 'waiter') {
      // Right arm holds the espresso tray steady; bows gently when paused at a table!
      arms[0].rotation.x = sw * 0.65;
      arms[1].rotation.x = -0.82 + (paused ? Math.sin(t * 2.4) * 0.08 : Math.sin(ph) * 0.04 * gait);
      body.rotation.x = paused ? 0.10 * (0.5 + 0.5 * Math.sin(t * 1.8)) : 0;
    } else if (role === 'barker') {
      // Left arm displays menu; when paused, right arm waves cheerfully overhead to beckon passersby!
      arms[0].rotation.x = -0.52;
      if (paused) {
        arms[1].rotation.x = -2.35;
        arms[1].rotation.z = -0.35 + Math.sin(t * 7.5) * 0.38;
      } else {
        arms[1].rotation.x = -sw * 0.7;
        arms[1].rotation.z = 0;
      }
    } else if (role === 'guide') {
      arms[0].rotation.x = sw * 0.7;
      arms[1].rotation.x = -1.15 + (paused ? Math.sin(t * 3.2) * 0.16 : 0);
    } else {
      arms[0].rotation.x = sw * 0.72;
      arms[1].rotation.x = -sw * 0.72;
    }
  };
  return g;
}
