// render.js — turn a scene() into an animated SVG diagram.
// ---------------------------------------------------------------------------
// The renderer:
//   1. builds the static SVG from every node (already-projected strings),
//   2. computes each node's projected anchor for flow routing,
//   3. spawns animated "packets" that travel along each flow's route.
// Packets are plain <circle>s moved with requestAnimationFrame.
// ---------------------------------------------------------------------------
import { j } from './iso.js';

export const KIND_COLOR = {
  write: '#3f4c2b', // green
  msg: '#2b3a52', // blue
  mine: '#8f2a22', // red (heat / loss)
  poison: '#8f2a22',
  req: '#5a4123',
};

export const KIND_LABEL = {
  write: 'data / write',
  msg: 'control / message',
  mine: 'heat / loss',
  poison: 'fault',
  req: 'request',
};

export function renderScene(scene) {
  const { nodes = [], flows = [] } = scene;
  const anchor = new Map();
  let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;

  const nodeSvg = nodes
    .map((n) => {
      const [sx, sy] = j(n.x, n.y, 0);
      anchor.set(n.id, [sx, sy]);
      minX = Math.min(minX, sx - 160); maxX = Math.max(maxX, sx + 160);
      minY = Math.min(minY, sy - 220); maxY = Math.max(maxY, sy + 120);
      const label = n.label || n.id;
      return `<g class="node" data-id="${n.id}" tabindex="0"><title>${label}</title>${n.svg}</g>`;
    })
    .join('');

  const pad = 40;
  const vb = `${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`;

  const svg = `<svg class="scene" viewBox="${vb}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <g class="nodes">${nodeSvg}</g>
    <g class="packets"></g>
  </svg>`;

  return { svg, anchor, flows, viewBox: vb };
}

// Animate packets for a rendered scene inside a container element.
// opts: { speed=1, paused=false } — speed scales time; paused freezes motion.
export function animate(container, rendered, opts = {}) {
  const svg = container.querySelector('svg.scene');
  if (!svg) return () => {};
  const layer = svg.querySelector('.packets');
  const { anchor, flows } = rendered;
  const NS = 'http://www.w3.org/2000/svg';
  const state = { speed: opts.speed ?? 1, paused: !!opts.paused };

  // Pre-resolve each flow's polyline points.
  const tracks = flows
    .map((f) => {
      const pts = f.route.map((id) => anchor.get(id)).filter(Boolean);
      if (pts.length < 2) return null;
      return { pts, kind: f.kind || 'msg', rate: f.rate ?? 1 };
    })
    .filter(Boolean);

  const dots = [];
  const spawn = (tr) => {
    const c = document.createElementNS(NS, 'circle');
    c.setAttribute('r', '5');
    c.setAttribute('fill', KIND_COLOR[tr.kind] || '#2b3a52');
    c.setAttribute('stroke', '#1d1b18');
    c.setAttribute('stroke-width', '1.4');
    layer.appendChild(c);
    dots.push({ el: c, tr, t: 0 });
  };

  let raf, last = performance.now();
  const segLen = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const pointAt = (pts, t) => {
    // t in [0,1] over the whole polyline
    const lens = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) { const l = segLen(pts[i], pts[i + 1]); lens.push(l); total += l; }
    let d = t * total;
    for (let i = 0; i < lens.length; i++) {
      if (d <= lens[i]) {
        const k = lens[i] ? d / lens[i] : 0;
        return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
      }
      d -= lens[i];
    }
    return pts[pts.length - 1];
  };

  const frame = (now) => {
    const raw = (now - last) / 1000; last = now;
    // clamp dt so a backgrounded tab or first frame can't flood the scene
    const dt = state.paused ? 0 : Math.min(raw, 0.1) * state.speed;
    // spawn
    for (const tr of tracks) {
      tr._acc = (tr._acc || 0) + dt * tr.rate;
      while (tr._acc >= 1 && dots.length < 400) { tr._acc -= 1; spawn(tr); }
      if (tr._acc > 2) tr._acc = 0; // drop backlog if we hit the cap
    }
    // move
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i];
      d.t += dt * 0.6;
      if (d.t >= 1) { d.el.remove(); dots.splice(i, 1); continue; }
      const [x, y] = pointAt(d.tr.pts, d.t);
      d.el.setAttribute('cx', x);
      d.el.setAttribute('cy', y);
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); dots.forEach((d) => d.el.remove()); dots.length = 0; };
}

// Highlight a node and everything connected to it by a flow; dim the rest.
export function connectHighlight(svg, id, flows = []) {
  if (!svg) return;
  const connected = new Set([id]);
  for (const f of flows) {
    if (f.route.includes(id)) f.route.forEach((r) => connected.add(r));
  }
  svg.querySelectorAll('.node').forEach((g) => {
    g.classList.toggle('hl', g.dataset.id === id);
    g.classList.toggle('dim', !connected.has(g.dataset.id));
  });
}

// Clear any highlight/dim state.
export function clearHighlight(svg) {
  if (!svg) return;
  svg.querySelectorAll('.node').forEach((g) => g.classList.remove('hl', 'dim'));
}