// iso.js — the isometric 3D engine.
// ---------------------------------------------------------------------------
// This is a clean re-implementation of the projection maths used by the
// reference site (designed-to-scale). The original minified code contains:
//
//   A  = e => Math.round(e*100)/100                       // round to 2dp
//   j  = (e,t,n=0) => [A(14*(e+t)), A(7*(e-t)-n)]        // 3D -> 2D project
//   yr = (e,t,n) => `matrix(1 -0.5 0 1 ${r} ${i})`        // top   face basis
//   br = (e,t,n) => `matrix(1 0.5 -1 0.5 ${r} ${i})`      // left  face basis
//   xr = (e,t,n) => `matrix(1 -0.5 1 0.5 ${r} ${i})`      // right face basis
//
// The trick: a box is drawn as three parallelograms. Each face gets an SVG
// `matrix()` transform so that a unit square in "face space" maps onto the
// correct slanted parallelogram in screen space. Text drawn inside that
// transform is automatically sheared to lie flat on the 3D face.
// ---------------------------------------------------------------------------

export const A = (e) => Math.round(e * 100) / 100;

// Project a 3D point (x, y, z) into 2D screen coordinates.
// 14 and 7 give the classic 2:1 isometric ratio (30° axonometric).
export function j(x, y, z = 0) {
  return [A(14 * (x + y)), A(7 * (x - y) - z)];
}

// Transform matrices that lay a flat <g> onto each face of a box whose
// projected origin is (x, y, z).
export const topFace = (x, y, z = 0) => {
  const [r, i] = j(x, y, z);
  return `matrix(1 -0.5 0 1 ${r} ${i})`;
};
export const leftFace = (x, y, z = 0) => {
  const [r, i] = j(x, y, z);
  return `matrix(1 0.5 -1 0.5 ${r} ${i})`;
};
export const rightFace = (x, y, z = 0) => {
  const [r, i] = j(x, y, z);
  return `matrix(1 -0.5 1 0.5 ${r} ${i})`;
};

// Rounded "corner" path helper (used for panels / callouts).
export function roundedPath(pts, radius = 8) {
  const n = pts.length;
  const clamp = (s, o, e) => {
    const dx = e[0] - s[0], dy = e[1] - s[1];
    const len = Math.hypot(dx, dy) || 1;
    const k = Math.min(radius, len / 2) / len;
    return [s[0] + dx * k, s[1] + dy * k];
  };
  let d = '';
  for (let t = 0; t < n; t++) {
    const s = pts[t];
    const a = clamp(s, pts[(t - 1 + n) % n], s);
    const b = clamp(s, pts[(t + 1) % n], s);
    d += `${t === 0 ? 'M' : 'L'}${A(a[0])},${A(a[1])} Q${A(s[0])},${A(s[1])} ${A(b[0])},${A(b[1])} `;
  }
  return d + 'Z';
}

// The warm, paper-like palette (light theme) shared with the reference site.
export const PALETTE = {
  ink: '#1d1b18',
  paper: '#f4ebe0',
  sheet: '#f9f2e8',
  card: '#f8f0e6',
  line: '#ddd3c5',
  muted: '#6f6961',
  colors: {
    yellow: { top: '#F6CD82', left: '#E4B25E', right: '#C9963F', text: '#5a4123' },
    blue:   { top: '#A9C5E8', left: '#8AA9D0', right: '#6E8CB4', text: '#2b3a52' },
    green:  { top: '#B3D79F', left: '#95BC80', right: '#789E63', text: '#2f4526' },
    violet: { top: '#CBBAE6', left: '#AE9BCB', right: '#9080AE', text: '#3f3350' },
    orange: { top: '#F3B47F', left: '#DB9A63', right: '#C07F49', text: '#5a3a1f' },
    red:    { top: '#F0A6A0', left: '#D98A84', right: '#BE6F69', text: '#5a2622' },
  },
};

export function color(name) {
  return PALETTE.colors[name] || PALETTE.colors.blue;
}