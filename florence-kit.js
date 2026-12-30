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
  return { walls, towerMat, churchMat, roofs };
}

/**
 * Classic Pop-Up Book Box-Fold House (mounted on a real 90° ground hinge, self: false):
 * - Starts folded flat (p = 0, cleanly hidden into the printed blueprint at p <= 0.015)
 * - Flips up 90° on its front ground crease via FlapSpring while gables swing open and
 *   the pitched terracotta roof folds into place — the authentic pop-up storybook effect!
 */
export function buildOrigamiHouse({ w, d, wallH, roofH, wallMat, roofMat, overhang = 0.2 }) {
  const g = new THREE.Group();
  const unitRect = P2.shape.rect(1, 1);
  const T = 0.08;

  const makeScaledPanel = (pw, ph, mats) => {
    const m = makeCard(unitRect, { materials: mats, thickness: T });
    m.scale.set(pw, ph, 1);
    return m;
  };

  // Front wall on the hinge crease (z = 0)
  const front = makeScaledPanel(w, wallH, wallMat);

  // Side walls hinged to front wall's left & right vertical edges (fold flat behind front at p = 0)
  const right = new THREE.Group(); right.position.set(w / 2, 0, -T);
  const rWall = makeScaledPanel(d, wallH, wallMat); rWall.position.x = d / 2;
  right.add(rWall);

  const left = new THREE.Group(); left.position.set(-w / 2, 0, -T);
  const lWall = makeScaledPanel(d, wallH, wallMat); lWall.position.x = -d / 2;
  left.add(lWall);

  // Rear wall attached to right side wall's far edge so it folds flat with the box
  const backPiv = new THREE.Group(); backPiv.position.set(d, 0, 0);
  const bWall = makeScaledPanel(w, wallH, wallMat); bWall.position.x = w / 2;
  backPiv.add(bWall);
  right.add(backPiv);

  // Pitched terracotta roof slopes hinged along the front wall top edge (exact boxFold kinematics!)
  const phi = Math.atan2(roofH, d / 2);
  const S = Math.hypot(d / 2, roofH);
  const L = S + overhang;

  const roofF = new THREE.Group(); roofF.position.set(0, wallH, T * 1.1);
  const rfM = makeScaledPanel(w + 2 * overhang, L, roofMat); rfM.position.y = -overhang;
  roofF.add(rfM);

  const roofB = new THREE.Group(); roofB.position.set(0, S, 0);
  const rbM = makeScaledPanel(w + 2 * overhang, L, roofMat);
  roofB.add(rbM);
  roofF.add(roofB);

  g.add(front, right, left, roofF);

  g.userData.follow = (p) => {
    const vis = p > 0.015;
    g.visible = vis;
    if (!vis) return;
    const k1 = sm5(0.08, 0.62, p);
    const k2 = sm5(0.42, 0.96, p);
    right.rotation.y = Math.PI - (Math.PI / 2) * k1;
    left.rotation.y = -Math.PI + (Math.PI / 2) * k1;
    backPiv.rotation.y = Math.PI / 2 * k1;
    backPiv.visible = k1 > 0.25;
    roofF.rotation.x = -(Math.PI / 2 - phi) * k2;
    roofB.rotation.x = -2 * phi * k2;
  };
  g.userData.follow(0);
  return g;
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

  const pF = new THREE.Group(); pF.position.set(0, 0, d / 2); pF.add(fW);
  const pB = new THREE.Group(); pB.position.set(0, 0, -d / 2); pB.rotation.y = Math.PI; pB.add(bW);
  const pR = new THREE.Group(); pR.position.set(w / 2, 0, 0); pR.rotation.y = Math.PI / 2; pR.add(rW);
  const pL = new THREE.Group(); pL.position.set(-w / 2, 0, 0); pL.rotation.y = -Math.PI / 2; pL.add(lW);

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
  towerGrp.add(capGrp);

  // Sculptural portal flanking statues: Michelangelo's David (left) & Bandinelli's Hercules & Cacus (right)
  const scOpts = { paper, thickness: 0.065, edgeWidth: 0.04, back: 'mirror', pxPerUnit: 56, effects: 1 };
  const makePlinthPaint = (isBronze = false) => (P) => {
    const { box, g: gg } = P;
    P.gradient(isBronze ? '#4b8070' : '#f7f2e6', isBronze ? '#284a40' : '#d5c9b2', 0.5);
    // White marble plinth with Florentine porphyry-red inset panel at bottom 36%
    const ph = box.h * 0.36;
    gg.fillStyle = '#eae0cc';
    gg.fillRect(box.x0, box.y0, box.w, ph);
    gg.fillStyle = '#8b4642';
    gg.fillRect(box.x0 + box.w * 0.24, box.y0 + ph * 0.2, box.w * 0.52, ph * 0.56);
    gg.fillStyle = '#f5eee0';
    gg.fillRect(box.x0, box.y0 + ph - 0.12, box.w, 0.12);
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 5 });
  };

  // David (contrapposto white marble hero, left hand at shoulder with sling)
  const davidPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.52, 0, 1.04, 1.25, 0.04);        // marble & porphyry plinth
    D.rect(gg, -0.26, 1.22, 0.18, 0.96, 0.05);     // left leg
    D.rect(gg, 0.06, 1.22, 0.18, 0.96, 0.05);      // right leg
    D.poly(gg, [[-0.26, 2.12], [0.26, 2.12], [0.34, 2.94], [-0.34, 2.94]]); // torso
    D.rect(gg, -0.44, 2.02, 0.15, 0.86, 0.05);     // relaxed right arm
    D.poly(gg, [[0.24, 2.86], [0.46, 2.55], [0.32, 2.48], [0.16, 2.8]]);    // raised left arm holding sling
    D.ell(gg, -0.02, 3.16, 0.22, 0.25);            // curly head turned left
  }, { w: 1.2, h: 3.55, name: 'david' });

  // Hercules & Cacus (towering standing Hercules over kneeling Cacus)
  const hercPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.58, 0, 1.16, 1.25, 0.04);        // marble & porphyry plinth
    D.ell(gg, 0.12, 1.62, 0.34, 0.42);             // kneeling Cacus below
    D.rect(gg, -0.34, 1.22, 0.2, 0.98, 0.05);      // Hercules left leg
    D.rect(gg, 0.12, 1.22, 0.2, 0.98, 0.05);       // Hercules right leg
    D.poly(gg, [[-0.32, 2.14], [0.32, 2.14], [0.4, 3.0], [-0.4, 3.0]]); // broad torso
    D.rect(gg, -0.5, 2.18, 0.16, 0.78, 0.05);      // club arm
    D.rect(gg, 0.34, 2.22, 0.16, 0.74, 0.05);
    D.ell(gg, 0, 3.22, 0.23, 0.25);                // bearded head
  }, { w: 1.32, h: 3.6, name: 'hercules' });

  const makeCrossStatue = (pts, paint, seedOff) => {
    const sg = new THREE.Group();
    const c1 = makeCard(pts, { ...scOpts, seed: seed + seedOff, paint });
    const c2 = makeCard(pts, { ...scOpts, seed: seed + seedOff + 1, paint });
    c2.rotation.y = Math.PI / 2;
    sg.add(c1, c2);
    return sg;
  };

  const portalStatues = new THREE.Group();
  const davidGrp = makeCrossStatue(davidPts, makePlinthPaint(false), 30);
  davidGrp.position.set(-2.35, 0, d / 2 + 1.15);
  const hercGrp = makeCrossStatue(hercPts, makePlinthPaint(false), 34);
  hercGrp.position.set(2.35, 0, d / 2 + 1.15);
  portalStatues.add(davidGrp, hercGrp);

  g.add(pF, pB, pR, pL, lidPiv, towerGrp, portalStatues);

  g.userData.follow = (p) => {
    const vis = p > 0.02;
    g.visible = vis;
    if (!vis) return;
    const eBase = sm5(0.02, 0.52, p);
    const eLid = sm5(0.4, 0.78, p);
    const eTower = sm5(0.52, 0.98, p);
    const eStat = sm5(0.45, 0.95, p);
    const over = Math.max(0, p - 1);

    const wTilt = -(1 - eBase) * 1.2 + over * 0.03;
    const wSy = 0.05 + 0.95 * eBase;
    for (const pw of [pF, pB, pR, pL]) { pw.rotation.x = wTilt; pw.scale.y = wSy; }

    lidPiv.visible = eLid > 0.02;
    lidPiv.position.y = baseH * wSy;
    lidPiv.rotation.x = -(Math.PI / 2) * eLid - over * 0.06;

    towerGrp.visible = eTower > 0.02;
    towerGrp.position.y = (baseH - 0.5) * wSy;
    towerGrp.scale.y = 0.04 + 0.96 * eTower;
    for (const tp of tWalls) tp.rotation.x = -(1 - eTower) * 0.85;
    capGrp.scale.setScalar(Math.max(0.01, sm5(0.75, 1.0, p)));

    portalStatues.visible = eStat > 0.02;
    portalStatues.scale.y = 0.05 + 0.95 * eStat;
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

  const frontPiv = new THREE.Group(); frontPiv.position.set(0, 0, d / 2);
  frontPiv.add(makeCard(P2.shape.rect(w, h), { ...baseOpts, seed: seed + 1, paint: stonePaint, holes, folds: ['bottom'] }));

  const backPiv = new THREE.Group(); backPiv.position.set(0, 0, -d / 2); backPiv.rotation.y = Math.PI;
  backPiv.add(makeCard(P2.shape.rect(w, h), { ...baseOpts, seed: seed + 2, paint: stonePaint, folds: ['bottom'] }));

  const sideR = new THREE.Group(); sideR.position.set(w / 2, 0, 0); sideR.rotation.y = Math.PI / 2;
  sideR.add(makeCard(P2.shape.rect(d, h), { ...baseOpts, seed: seed + 3, paint: stonePaint, folds: ['bottom'] }));

  const sideL = new THREE.Group(); sideL.position.set(-w / 2, 0, 0); sideL.rotation.y = -Math.PI / 2;
  sideL.add(makeCard(P2.shape.rect(d, h), { ...baseOpts, seed: seed + 4, paint: stonePaint, folds: ['bottom'] }));

  const roofLid = new THREE.Group(); roofLid.position.set(0, h, d / 2);
  roofLid.add(makeCard(P2.shape.rect(w + 0.4, d + 0.4), { ...baseOpts, seed: seed + 5, paint: paintTerracottaRoof('#b55538'), folds: ['bottom'] }));

  // Sculptures inside & fronting Loggia dei Lanzi (Perseus, Rape of the Sabine Women, Medici Lions, Menelaus & Roman Matrons)
  const scOpts = { paper, thickness: 0.06, edgeWidth: 0.04, back: 'mirror', pxPerUnit: 56, effects: 1 };
  const paintBronzeStatue = (P) => {
    const { box, g: gg } = P;
    P.gradient('#497b6d', '#243f38', 0.5);
    const ph = box.h * 0.38;
    gg.fillStyle = '#f2ead8';
    gg.fillRect(box.x0, box.y0, box.w, ph);
    gg.fillStyle = '#3f3830';
    gg.fillRect(box.x0 + box.w * 0.25, box.y0 + ph * 0.16, box.w * 0.5, ph * 0.62);
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 5 });
  };
  const paintMarbleStatue = (P) => {
    const { box, g: gg } = P;
    P.gradient('#f8f3e8', '#d7cbb4', 0.5);
    const ph = box.h * 0.35;
    gg.fillStyle = '#e8dec8';
    gg.fillRect(box.x0, box.y0, box.w, ph);
    gg.fillStyle = '#b9aa8e';
    gg.fillRect(box.x0 + box.w * 0.2, box.y0 + ph * 0.22, box.w * 0.6, ph * 0.5);
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 5 });
  };
  const makeCross = (pts, paint, sOff) => {
    const sg = new THREE.Group();
    const c1 = makeCard(pts, { ...scOpts, seed: seed + sOff, paint });
    const c2 = makeCard(pts, { ...scOpts, seed: seed + sOff + 1, paint });
    c2.rotation.y = Math.PI / 2;
    sg.add(c1, c2);
    return sg;
  };

  // Left arch: Cellini's Bronze Perseus holding Medusa's head aloft!
  const perseusPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.45, 0, 0.9, 1.35, 0.04);        // ornate marble pedestal
    D.rect(gg, -0.22, 1.32, 0.15, 0.85, 0.04);     // legs
    D.rect(gg, 0.07, 1.32, 0.15, 0.85, 0.04);
    D.poly(gg, [[-0.24, 2.12], [0.24, 2.12], [0.3, 2.86], [-0.3, 2.86]]); // bronze torso
    D.ell(gg, 0, 3.06, 0.2, 0.24);                 // winged helmet head
    D.poly(gg, [[0.24, 2.78], [0.64, 3.28], [0.5, 3.38], [0.16, 2.86]]);  // raised arm holding Medusa head
    D.ell(gg, 0.64, 3.16, 0.17, 0.2);              // Medusa's head
    D.rect(gg, -0.52, 2.02, 0.12, 0.72, 0.03);     // sword hand
  }, { w: 1.5, h: 3.55, name: 'perseus' });

  // Right arch: Giambologna's Marble Rape of the Sabine Women (spiraling 3-figure pyramid)
  const sabinePts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.52, 0, 1.04, 1.25, 0.04);        // marble plinth
    D.ell(gg, 0, 1.55, 0.44, 0.36);                // crouching figure at base
    D.poly(gg, [[-0.36, 1.72], [0.36, 1.72], [0.32, 2.72], [-0.32, 2.72]]); // standing captor
    D.poly(gg, [[-0.24, 2.55], [0.36, 2.55], [0.18, 3.22], [-0.32, 3.1]]);  // lifted Sabine woman
    D.poly(gg, [[-0.22, 3.08], [-0.48, 3.56], [-0.34, 3.62], [-0.1, 3.16]]); // outstretched skyward arm
    D.ell(gg, 0.06, 3.3, 0.17, 0.19);
  }, { w: 1.3, h: 3.72, name: 'sabine' });

  // Center stairs flanking: Medici Marble Lions
  const lionPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.44, 0, 0.88, 0.52, 0.04);        // low plinth
    D.ell(gg, 0.04, 0.84, 0.38, 0.32);             // lion body
    D.ell(gg, -0.22, 1.15, 0.24, 0.26);            // mane & head
    D.ell(gg, -0.34, 0.62, 0.12, 0.12);            // marble sphere under paw
  }, { w: 1.05, h: 1.52, name: 'medici-lion' });

  // Center rear bay: Menelaus supporting Patroclus + flanking Roman matrons
  const centerGrpPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.48, 0, 0.96, 0.96, 0.04);
    D.poly(gg, [[-0.38, 0.94], [0.38, 0.94], [0.22, 2.38], [-0.26, 2.28]]);
    D.ell(gg, 0.02, 2.55, 0.2, 0.22);
  }, { w: 1.1, h: 2.88, name: 'menelaus' });

  const matronPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.34, 0, 0.68, 0.86, 0.04);
    D.poly(gg, [[-0.24, 0.84], [0.24, 0.84], [0.18, 2.02], [-0.18, 2.02]]);
    D.ell(gg, 0, 2.18, 0.15, 0.18);
  }, { w: 0.82, h: 2.45, name: 'matron' });

  const loggiaStatues = new THREE.Group();
  // Facing Loggia from Piazza della Signoria: Perseus stands in the LEFT arch (toward Palazzo Vecchio), Sabine Women in the RIGHT arch!
  const perseus = makeCross(perseusPts, paintBronzeStatue, 20);
  perseus.position.set(-w / 3 + 0.1, 0.1, d / 2 - 1.35);
  const sabine = makeCross(sabinePts, paintMarbleStatue, 24);
  sabine.position.set(w / 3 - 0.1, 0.1, d / 2 - 1.35);
  const lionL = makeCross(lionPts, paintMarbleStatue, 28);
  lionL.position.set(2.15, 0.04, d / 2 + 0.42);
  const lionR = makeCross(lionPts, paintMarbleStatue, 30);
  lionR.position.set(-2.15, 0.04, d / 2 + 0.42);
  const menelaus = makeCross(centerGrpPts, paintMarbleStatue, 32);
  menelaus.position.set(0, 0.1, -d / 2 + 1.45);
  const matL = makeCross(matronPts, paintMarbleStatue, 34);
  matL.position.set(2.2, 0.1, -d / 2 + 1.25);
  const matR = makeCross(matronPts, paintMarbleStatue, 36);
  matR.position.set(-2.2, 0.1, -d / 2 + 1.25);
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

  g.add(frontPiv, backPiv, sideR, sideL, roofLid, loggiaStatues);
  g.userData.follow = (p) => {
    const vis = p > 0.02;
    g.visible = vis;
    if (!vis) return;
    const eW = sm5(0.02, 0.58, p);
    const eR = sm5(0.45, 0.94, p);
    const eS = sm5(0.42, 0.96, p);
    const tilt = -(1 - eW) * 1.2;
    const sy = 0.05 + 0.95 * eW;
    for (const pw of [frontPiv, backPiv, sideR, sideL]) { pw.rotation.x = tilt; pw.scale.y = sy; }
    roofLid.visible = eR > 0.02;
    roofLid.position.y = h * sy;
    roofLid.rotation.x = -(Math.PI / 2) * eR;
    loggiaStatues.visible = eS > 0.02;
    loggiaStatues.scale.y = 0.05 + 0.95 * eS;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Fountain of Neptune (Fontana del Nettuno) — upgraded with stepped octagonal Carrara marble basin,
 * central giant white marble Neptune on shell chariot with sea-horses, and 4 verdigris-bronze river gods & nymphs around the rim!
 */
export function buildNeptuneFountain({ paper, seed = 980 }) {
  const g = new THREE.Group();
  const baseOpts = { paper, thickness: 0.07, edgeWidth: 0.045, back: 'mirror', pxPerUnit: 52, effects: 1 };

  // Stepped octagonal Carrara marble basin + turquoise water surface + central rocky pedestal
  const stepMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.15, 3.3, 0.24, 8),
    new THREE.MeshLambertMaterial({ color: '#ddd2bc' }),
  );
  stepMesh.position.y = 0.12; stepMesh.receiveShadow = true;

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 2.9, 0.72, 8),
    new THREE.MeshLambertMaterial({ color: '#ece3d0' }),
  );
  basin.position.y = 0.48; basin.castShadow = basin.receiveShadow = true;

  const waterM = new THREE.Mesh(
    new THREE.CylinderGeometry(2.42, 2.42, 0.08, 8),
    new THREE.MeshLambertMaterial({ color: '#5f9e95' }),
  );
  waterM.position.y = 0.8;

  const chariotBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 1.15, 0.62, 8),
    new THREE.MeshLambertMaterial({ color: '#e2d7c2' }),
  );
  chariotBase.position.y = 1.04; chariotBase.castShadow = true;

  // Central giant white marble Neptune (Il Biancone) flanked by sea-horses & tritons
  const neptunePts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.ell(gg, -0.78, 0.56, 0.34, 0.42);            // left rearing marble sea-horse
    D.ell(gg, 0.78, 0.56, 0.34, 0.42);             // right rearing marble sea-horse
    D.rect(gg, -0.56, 0, 1.12, 0.55, 0.08);        // shell chariot rim
    D.rect(gg, -0.26, 0.5, 0.19, 0.92, 0.05);      // Neptune legs
    D.rect(gg, 0.07, 0.5, 0.19, 0.92, 0.05);
    D.poly(gg, [[-0.32, 1.38], [0.32, 1.38], [0.42, 2.28], [-0.42, 2.28]]); // heroic torso
    D.rect(gg, -0.52, 1.48, 0.16, 0.74, 0.05);
    D.rect(gg, 0.36, 1.46, 0.16, 0.76, 0.05);
    D.ell(gg, 0, 2.52, 0.25, 0.28);                // bearded head
    D.poly(gg, [[-0.22, 2.74], [-0.12, 2.9], [0, 2.76], [0.12, 2.9], [0.22, 2.74]]); // crown
  }, { w: 2.35, h: 3.05, name: 'neptune' });

  const marblePaint = (P) => {
    P.gradient('#faf5ea', '#d6cab4', 0.5);
    P.innerShade(PAL.ink, { alpha: 0.24, blurPx: 5 });
  };
  const s1 = makeCard(neptunePts, { ...baseOpts, seed: seed + 1, paint: marblePaint });
  const s2 = makeCard(neptunePts, { ...baseOpts, seed: seed + 2, paint: marblePaint });
  s2.rotation.y = Math.PI / 2;
  const statGrp = new THREE.Group(); statGrp.position.y = 1.26; statGrp.add(s1, s2);

  // 4 Verdigris-Bronze reclining Sea Nymphs / River Gods perched on the octagonal rim (iconic Photo 3 detail!)
  const bronzePts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.34, 0, 0.68, 0.38, 0.06);        // bronze cartouche base
    D.ell(gg, 0.04, 0.58, 0.36, 0.24);             // reclining figure torso
    D.ell(gg, -0.18, 0.92, 0.16, 0.18);            // head
    D.poly(gg, [[0.14, 0.66], [0.46, 1.05], [0.34, 1.12], [0.06, 0.72]]); // raised arm with shell/horn
  }, { w: 1.05, h: 1.22, name: 'bronze-nymph' });
  const bronzePaint = (P) => {
    P.gradient('#4f917f', '#254a40', 0.5);
    P.innerShade(PAL.ink, { alpha: 0.28, blurPx: 5 });
  };
  const rimBronzes = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = (i * Math.PI) / 2 + Math.PI / 4;
    const bg = new THREE.Group();
    bg.position.set(Math.cos(ang) * 2.55, 0.78, Math.sin(ang) * 2.55);
    bg.rotation.y = -ang + Math.PI / 2;
    const b1 = makeCard(bronzePts, { ...baseOpts, seed: seed + 10 + i * 2, paint: bronzePaint });
    const b2 = makeCard(bronzePts, { ...baseOpts, seed: seed + 11 + i * 2, paint: bronzePaint });
    b2.rotation.y = Math.PI / 2;
    bg.add(b1, b2);
    rimBronzes.add(bg);
  }

  g.add(stepMesh, basin, waterM, chariotBase, statGrp, rimBronzes);
  g.userData.follow = (p) => {
    const vis = p > 0.02;
    g.visible = vis;
    if (!vis) return;
    const eB = sm5(0.02, 0.5, p);
    const eS = sm5(0.38, 0.96, p);
    stepMesh.scale.y = 0.05 + 0.95 * eB;
    basin.scale.y = 0.05 + 0.95 * eB;
    chariotBase.scale.y = 0.05 + 0.95 * eB;
    waterM.visible = eB > 0.4;
    statGrp.visible = eS > 0.02;
    statGrp.scale.y = 0.05 + 0.95 * eS;
    statGrp.rotation.x = -(1 - eS) * 0.85;
    rimBronzes.visible = eS > 0.08;
    rimBronzes.scale.y = 0.05 + 0.95 * eS;
  };
  g.userData.follow(0);
  return g;
}

/**
 * Equestrian Statue of Cosimo I de' Medici (Giambologna, verdigris bronze on tall white marble pedestal)
 */
export function buildCosimoStatue({ paper, seed = 995 }) {
  const g = new THREE.Group();
  const baseOpts = { paper, thickness: 0.065, edgeWidth: 0.04, back: 'mirror', pxPerUnit: 56, effects: 1 };

  const horsePts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.78, 0, 1.56, 1.48, 0.05);        // tall marble pedestal
    // Prancing bronze horse
    D.rect(gg, -0.52, 1.44, 0.14, 0.72, 0.04);     // rear leg
    D.rect(gg, 0.36, 1.44, 0.14, 0.72, 0.04);      // front standing leg
    D.poly(gg, [[0.42, 1.98], [0.76, 1.76], [0.68, 1.66], [0.36, 1.88]]); // raised foreleg
    D.ell(gg, -0.04, 2.26, 0.62, 0.32);            // horse barrel
    D.poly(gg, [[0.38, 2.38], [0.78, 2.86], [0.56, 2.94], [0.22, 2.48]]); // arched neck & head
    D.poly(gg, [[-0.58, 2.32], [-0.82, 1.82], [-0.68, 1.78], [-0.46, 2.22]]); // tail
    // Armored Cosimo I rider on horseback
    D.poly(gg, [[-0.22, 2.48], [0.24, 2.48], [0.28, 3.16], [-0.24, 3.16]]);
    D.ell(gg, 0.02, 3.36, 0.18, 0.2);
  }, { w: 1.82, h: 3.68, name: 'cosimo' });

  const paintCosimo = (P) => {
    const { box, g: gg } = P;
    P.gradient('#498070', '#234239', 0.5);
    const ph = box.h * 0.4;
    gg.fillStyle = '#f2ead9';
    gg.fillRect(box.x0, box.y0, box.w, ph);
    gg.fillStyle = '#c4b69a';
    gg.fillRect(box.x0 + box.w * 0.18, box.y0 + ph * 0.24, box.w * 0.64, ph * 0.48);
    P.innerShade(PAL.ink, { alpha: 0.26, blurPx: 5 });
  };

  const c1 = makeCard(horsePts, { ...baseOpts, seed: seed + 1, paint: paintCosimo });
  const c2 = makeCard(horsePts, { ...baseOpts, seed: seed + 2, paint: paintCosimo });
  c2.rotation.y = Math.PI / 2;
  g.add(c1, c2);

  g.userData.follow = (p) => {
    const vis = p > 0.02;
    g.visible = vis;
    if (!vis) return;
    const e = sm5(0.04, 0.92, p);
    g.scale.y = 0.05 + 0.95 * e;
    g.rotation.x = -(1 - e) * 0.85;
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

  g.add(postCard, postCard2, plaque);
  g.userData.follow = (p) => {
    const vis = p > 0.03;
    g.visible = vis;
    if (!vis) return;
    const e = sm5(0.03, 0.85, p);
    const over = Math.max(0, p - 1);
    g.scale.y = 0.05 + 0.95 * e;
    g.rotation.x = -(1 - e) * 0.7 + over * 0.05;
  };
  g.userData.follow(0);
  return g;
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

  return {
    cypress: make(cypressPts, paintFlora(PAL.foliage.cypress, '#5c3c24', { clusters: 14, trunkTop: 0.14 })),
    pine: make(pinePts, paintFlora(PAL.foliage.pine, '#7c4c2c', { clusters: 16, trunkTop: 0.52 })),
    olive: make(olivePts, paintFlora(PAL.foliage.olive, '#6b4d34', { clusters: 16, trunkTop: 0.36 })),
  };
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
  const card = (piece, seed, { x = 0, y = 0, z = 0, ry = 0, parent = g, name = 'part' } = {}) => {
    const m = makeCard(piece[0], {
      paint: piece[1], paper: H.paper, seed: S0 + seed, thickness: T, edgeWidth: 0.05,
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

  const legs = [-0.21, 0.21].map((x, i) => {
    const hip = new THREE.Group(); hip.position.set(x, 0.96, 0); g.add(hip);
    const side = legPiece(P2.shade(cfg.pants, -0.08));
    card(legPiece(cfg.pants), 10 + i, { y: -0.96, parent: hip, name: `leg ${i}` });
    card(side, 20 + i, { y: -0.96, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });

  const body = new THREE.Group(); g.add(body);
  const Z = { face: 0.14, coat: 0.05, hat: 0.24 };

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
  const coatSideZ = behind(coatSidePiece, Z.coat);
  card(coatFront, 30, { y: 0.9, z: Z.coat, parent: body, name: 'coat' });
  card(coatSidePiece, 31, { x: T + SIDE, y: 0.9, z: coatSideZ, ry: PROFILE, parent: body, name: 'coat side' });
  const coatBack = coatSideZ - ext(coatSidePiece).x1;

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
  const headY = 1.96, headSideZ = behind(headSide, Z.face);
  card(headFront, 40, { y: headY, z: Z.face, parent: body, name: 'head' });
  card(headSide, 41, { y: headY, z: headSideZ, ry: PROFILE, parent: body, name: 'head side' });
  const headBack = headSideZ - ext(headSide).x1;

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

  const hatY = 2.66, hatSide = hatPiece(P2.shade(cfg.hat, -0.08));
  card(hatPiece(cfg.hat), 50, { y: hatY, z: Z.hat, parent: body, name: 'hat' });
  card(hatSide, 51, { y: hatY, z: behind(hatSide, Z.face), ry: PROFILE, parent: body, name: 'hat side' });

  // Arms
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(c); D.rect(gg, -0.1, 0.14, 0.2, 0.66, 0.08);
    gg.fillStyle = ink(cfg.collar); D.rect(gg, -0.1, 0.12, 0.2, 0.08, 0.03);
    gg.fillStyle = ink(cfg.skin); D.ell(gg, 0, 0.07, 0.085, 0.08);
  }, { w: 0.3, h: 0.85, name });
  const shoulderX = cx.x1 + ext(armArt(cfg.coat, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.94, Z.coat); body.add(sh);
    const side = armArt(cfg.coatSide, `arm ${i} side`);
    card(armArt(cfg.coat, `arm ${i}`), 60 + i, { y: -0.78, parent: sh, name: `arm ${i}` });
    card(side, 70 + i, { y: -0.78, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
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

  const bagSide = bagPiece(true), bs = ext(bagSide), bagY = 1.0;
  const bagSideZ = coatBack - GAP - bs.x1, bagZ = bagSideZ - bs.x1 - GAP - T / 2;
  card(bagSide, 81, { x: T + SIDE, y: bagY, z: bagSideZ, ry: PROFILE, parent: body, name: 'satchel side' });
  card(bagPiece(false), 80, { y: bagY, z: Math.min(bagZ, headBack - T / 2 - GAP), parent: body, name: 'satchel' });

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

  // 2. Three-arch masonry bridge side walls
  const sidePts = [[-hs, 0]];
  const arches = [[-10.4, 4.1], [0, 4.7], [10.4, 4.1]];
  for (const [ac, ar] of arches) {
    sidePts.push([ac - ar, 0]);
    for (let i = 1; i < 12; i++) {
      const a = Math.PI - (Math.PI * i) / 12;
      sidePts.push([ac + Math.cos(a) * ar, Math.sin(a) * 1.65]);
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

  // Benvenuto Cellini Bust Pedestal in the central open loggia
  const bustPts = P2.fromDrawing((gg) => {
    const D = P2.draw2;
    D.rect(gg, -0.3, 0, 0.6, 0.78, 0.05);
    D.rect(gg, -0.36, 0.76, 0.72, 0.12, 0.03);
    D.ell(gg, 0, 1.14, 0.22, 0.26);
  }, { w: 0.9, h: 1.5, name: 'cellini' });
  const bustCard = makeCard(bustPts, {
    ...base, seed: seed + 19, back: 'mirror',
    paint: (P) => {
      const { box, g: gg } = P;
      P.fill(PAL.stoneLight);
      gg.fillStyle = '#5f4936';
      gg.fillRect(box.x0 + box.w * 0.22, box.y0 + box.h * 0.62, box.w * 0.56, box.h * 0.36);
      P.innerShade(PAL.ink, { alpha: 0.25, blurPx: 5 });
    },
  });
  const bustGroup = new THREE.Group();
  bustGroup.position.set(deckW / 2 - 0.45, deckY, 0);
  bustGroup.rotation.y = -Math.PI / 2;
  bustGroup.add(bustCard);
  g.add(bustGroup);

  g.userData.walk = {
    frame: g,
    heightAt: (x, z) => (Math.abs(x) <= deckW / 2 + 0.12 && Math.abs(z) <= hs + 0.18 ? deckH(z) : null),
  };

  g.userData.follow = (p) => {
    const eDeck = sm5(0.04, 0.55, p);
    const eSides = sm5(0.14, 0.72, p);
    for (const r of ramps) r.piv.rotation.x = -(Math.PI / 2 - rampAng * eDeck);
    flatPiv.position.y = deckY * eDeck + 0.02 * (1 - eDeck);
    flatPiv.rotation.x = -Math.PI / 2;
    for (const s of sides) s.piv.rotation.z = s.sx * (-Math.PI / 2 * (1 - eSides));
    bustGroup.position.y = deckY * eDeck;
    bustGroup.visible = eSides > 0.35;
  };
  g.userData.follow(1);

  // Convert bridge-local (lx, lz) -> world (wx, wz)
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const toWorld = (lx, lz) => [center[0] + lx * cy + lz * sy, center[1] - lx * sy + lz * cy];

  // 3. 12 Individual Clip-Free Inward-Folding Goldsmith Workshops (self: true — ZERO clipping with bridge deck!)
  const modules = [];
  const shopSpecs = [
    { sz: 14.2, len: 3.5, h: 2.05, d: 2.1, r: 0.85 },
    { sz: 10.4, len: 3.6, h: 2.28, d: 2.3, r: 0.96 },
    { sz: 6.5,  len: 3.5, h: 2.12, d: 2.15, r: 0.88 },
    { sz: -6.5,  len: 3.5, h: 2.18, d: 2.2, r: 0.92 },
    { sz: -10.4, len: 3.6, h: 2.06, d: 2.1, r: 0.86 },
    { sz: -14.2, len: 3.5, h: 2.26, d: 2.28, r: 0.94 },
  ];

  let sc = 0;
  for (const sx of [-1, 1]) {
    for (const sp of shopSpecs) {
      const lx = sx * (deckW / 2 + 0.12);
      const [wx, wz] = toWorld(lx, sp.sz);
      const shopNode = buildOrigamiHouse({
        w: sp.len, d: sp.d, wallH: sp.h, roofH: sp.r,
        wallMat: pool.walls[sc % pool.walls.length],
        roofMat: pool.roofs[sc % pool.roofs.length],
        overhang: 0.16,
      });
      const wrap = new THREE.Group();
      shopNode.position.y = deckY - 0.02;
      wrap.add(shopNode);
      wrap.userData.follow = (p) => shopNode.userData.follow(p);
      const shopYaw = yaw + (sx > 0 ? -Math.PI / 2 : Math.PI / 2);
      const h = H.popup(null, null, {
        node: wrap, height: sp.h + sp.r + deckY, x: wx, z: wz, yaw: shopYaw, level: true, sight: true,
      });
      H.glowing(h.group);
      modules.push({ h, x: wx, z: wz });
      sc++;
    }
  }

  // 4. Segmented Corridoio Vasariano gallery above East shops (self: true — clip-free!)
  const vasariMat = makeCard(P2.shape.rect(1, 1), {
    paper, seed: seed + 140, thickness: 0.08, edgeWidth: 0.02, back: 'kraft', pxPerUnit: 200, effects: 1,
    paint: (P) => {
      const { box, g: gg } = P;
      P.gradient('#f0dfc0', '#dfcaa4', 0.5);
      for (let i = 0; i < 3; i++) {
        const wx = box.x0 + ((i + 0.5) / 3) * box.w;
        const wy = box.y0 + box.h * 0.52;
        gg.fillStyle = P2.shade(PAL.stone, -0.15);
        gg.beginPath(); gg.arc(wx, wy, 0.11, 0, Math.PI * 2); gg.fill();
        gg.fillStyle = PAL.glass;
        gg.beginPath(); gg.arc(wx, wy, 0.075, 0, Math.PI * 2); gg.fill();
      }
      P.innerShade(PAL.ink, { alpha: 0.2, blurPx: 5 });
    },
  }).material;

  const vasariZ = [13.6, 7.1, 0.0, -7.1, -13.6];
  vasariZ.forEach((vz, idx) => {
    const lx = deckW / 2 + 0.18;
    const [wx, wz] = toWorld(lx, vz);
    const vLen = idx === 2 ? 7.4 : 6.1;
    const vNode = buildOrigamiHouse({
      w: vLen, d: 1.85, wallH: 1.5, roofH: 0.65,
      wallMat: vasariMat, roofMat: pool.roofs[0], overhang: 0.16,
    });
    const wrap = new THREE.Group();
    vNode.position.y = deckY + 2.25;
    wrap.add(vNode);
    wrap.userData.follow = (p) => vNode.userData.follow(p);
    const h = H.popup(null, null, {
      node: wrap, height: 5.8, x: wx, z: wz, yaw: yaw - Math.PI / 2, level: true, sight: true,
    });
    modules.push({ h, x: wx, z: wz });
  });

  return { bridgeNode: g, modules };
}
