// shapes.js — 3D primitives drawn with the iso engine.
// ---------------------------------------------------------------------------
// Every node in a diagram is one of these primitives. They return SVG strings.
// The node builders (gpu(), vram(), die(), board(), thread(), ...) live here
// too, mirroring the d()/b()/y()/S() builders of the reference site but
// re-themed for GPU hardware and software.
// ---------------------------------------------------------------------------
import { j, topFace, leftFace, rightFace, color, A } from './iso.js';

// A cuboid (box). (x,y) is the ground-plane position, w/d are footprint,
// h is height, z is base elevation. Faces are painted back-to-front.
export function box(x, y, { w = 6, d = 6, h = 20, z = 0, c = 'blue', stroke = '#1d1b18' } = {}) {
  const col = color(c);
  const p = (dx, dy, dz) => j(x + dx, y + dy, z + dz);
  // top face corners
  const t0 = p(0, 0, h), t1 = p(w, 0, h), t2 = p(w, d, h), t3 = p(0, d, h);
  // bottom
  const b1 = p(w, 0, 0), b2 = p(w, d, 0), b3 = p(0, d, 0);
  const poly = (pts, fill) =>
    `<polygon points="${pts.map((q) => q.join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="1.5" stroke-linejoin="round"/>`;
  return [
    poly([t1, t2, b2, b1], col.right), // right face
    poly([t3, t2, b2, b3], col.left),  // left face
    poly([t0, t1, t2, t3], col.top),   // top face
  ].join('');
}

// A cylinder (VRAM stack / HBM / capacitor). Drawn as top ellipse + body.
export function cylinder(x, y, { r = 4, h = 24, z = 0, c = 'violet', stroke = '#1d1b18' } = {}) {
  const col = color(c);
  const [cx, cyTop] = j(x, y, z + h);
  const [cxb, cyBot] = j(x, y, z);
  const ry = r * 0.5; // ellipse minor radius for iso
  const rx = r;
  return [
    // body
    `<path d="M${A(cx - rx)} ${A(cyTop)} L${A(cxb - rx)} ${A(cyBot)} A${rx} ${ry} 0 0 0 ${A(cxb + rx)} ${A(cyBot)} L${A(cx + rx)} ${A(cyTop)} Z" fill="${col.left}" stroke="${stroke}" stroke-width="1.5"/>`,
    // top
    `<ellipse cx="${A(cx)}" cy="${A(cyTop)}" rx="${rx}" ry="${ry}" fill="${col.top}" stroke="${stroke}" stroke-width="1.5"/>`,
  ].join('');
}

// Text laid flat on the top face of a box.
export function topText(x, y, z, lines, { c = 'blue', size = 11 } = {}) {
  const col = color(c);
  const tspans = lines
    .map((ln, i) => `<tspan x="0" y="${i * (size + 2)}">${ln}</tspan>`)
    .join('');
  return `<g transform="${topFace(x, y, z)}"><text font-size="${size}" fill="${col.text}" font-family="ui-monospace,Menlo,monospace" font-weight="600">${tspans}</text></g>`;
}

// ---- Themed node builders ------------------------------------------------

// A GPU / CPU / accelerator die (a chip package).
export const gpu = (x, y, o = {}) =>
  box(x, y, { w: 7, d: 7, h: 16, c: 'green', ...o });

// A memory chip / VRAM module.
export const vram = (x, y, o = {}) =>
  cylinder(x, y, { r: 3.4, h: 22, c: 'violet', ...o });

// The full graphics card / PCB board (a wide flat slab).
export const board = (x, y, o = {}) =>
  box(x, y, { w: 22, d: 12, h: 3, c: 'blue', ...o });

// A compute block / SM (streaming multiprocessor) tile.
export const sm = (x, y, o = {}) =>
  box(x, y, { w: 4, d: 4, h: 8, c: 'orange', ...o });

// A person / thread / warp of threads (little standing figure).
export function thread(x, y, { c = 'yellow', label = '' } = {}) {
  const col = color(c);
  const [fx, fy] = j(x, y, 0);
  const head = `<circle cx="${A(fx)}" cy="${A(fy - 22)}" r="4.5" fill="${col.top}" stroke="#1d1b18" stroke-width="1.4"/>`;
  const body = `<path d="M${A(fx - 5)} ${A(fy - 16)} q5 -3 10 0 l1 12 h-12 Z" fill="${col.left}" stroke="#1d1b18" stroke-width="1.4" stroke-linejoin="round"/>`;
  const txt = label
    ? `<text x="${A(fx)}" y="${A(fy + 8)}" font-size="9" text-anchor="middle" fill="#6f6961" font-family="ui-monospace,monospace">${label}</text>`
    : '';
  return head + body + txt;
}

// A labelled panel / annotation card floating above the scene.
export function panel(x, y, { z = 0, dx = 90, dy = -150, title = '', lines = [], c = 'blue', w = 200 } = {}) {
  const [sx, sy] = j(x, y, z);
  const px = sx + dx, py = sy + dy;
  const col = color(c);
  const rows = lines
    .map((ln, i) => `<text x="14" y="${30 + i * 16}" font-size="12" fill="#3b3631" font-family="ui-monospace,monospace">${ln}</text>`)
    .join('');
  return `<g transform="translate(${A(px)} ${A(py)})">
    <rect x="0" y="0" width="${w}" height="${24 + lines.length * 16 + 10}" rx="8" fill="#f9f2e8" stroke="#1d1b18" stroke-width="1.5"/>
    <rect x="0" y="0" width="${w}" height="22" rx="8" fill="${col.top}" stroke="#1d1b18" stroke-width="1.5"/>
    <text x="14" y="16" font-size="12" font-weight="700" fill="${col.text}" font-family="ui-monospace,monospace">${title}</text>
    ${rows}
  </g>`;
}