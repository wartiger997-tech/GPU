# GPU Development — an interactive course

An interactive course about **GPU development** and **GPU board (hardware) development**.
Every idea is an **animated isometric 3D diagram** you step through — in the same
interaction model as [designed-to-scale.vercel.app](https://designed-to-scale.vercel.app/)
(which was reverse-engineered to reproduce its look and feel).

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in dist/
npm run preview  # serve the build
```

## Deploy to Vercel

This is a static Vite multi-page build, ready for Vercel out of the box
(`vercel.json` is included: framework `vite`, build `npm run build`, output `dist`).

1. Push this repo to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project → Import** the repo.
3. Vercel auto-detects the settings from `vercel.json` — no changes needed. Click **Deploy**.

Or from the CLI:

```bash
npm i -g vercel
vercel        # preview deploy
vercel --prod # production deploy
```

Pages:
- `/` — the interactive course
- `/kit` — the 3D GPU Kit (also reachable at `/kit.html`)

## What's inside

Two apps (multi-page Vite build):

- **`index.html` — the Course**: isometric step-through diagrams (foundations, memory, CUDA, board, advanced) with search, practice, and code→hardware hover mapping.
- **`kit.html` — GPU Kit**: a RoverKit-style **step-by-step 3D build** of a graphics card (Three.js). Parts appear in order — PCB → GPU die → VRAM → VRM → power → cooler → backplate → code map — with an in-depth explanation at each step and a final "from code to hardware" map. Orbit/zoom, top view, keyboard ←/→.

| Course chapter | Lessons |
|---|---|
| **Foundations** | CPU vs GPU · SIMT (warps) |
| **Memory Hierarchy** | Registers → shared → L2 → HBM pyramid |
| **CUDA Model** | Grid · Block · Thread · memory coalescing |
| **Board Development** | Card anatomy (PCB/die/VRAM/VRM/PCIe) · VRM power delivery · cooling |
| **Advanced** | Tensor cores · scaling to many GPUs (NVLink) |

## How it works (the reverse-engineering)

The reference site is a Vite + vanilla-JS app. Its minified bundle revealed a tiny
isometric engine that this project re-implements cleanly in `src/iso.js`:

```js
// 3D -> 2D isometric projection (2:1 ratio)
j    = (x,y,z=0) => [14*(x+y), 7*(x-y) - z]
// per-face SVG matrix() transforms so text lies flat on each 3D face
top  = matrix(1 -0.5 0 1  r i)
left = matrix(1  0.5 -1 0.5 r i)
right= matrix(1 -0.5  1 0.5 r i)
```

A box is three parallelograms (`src/shapes.js`); each face gets one of those matrices.
Nodes are placed on a ground plane `(x,y)`; **flows** are little packets animated
along a route of node ids with `requestAnimationFrame` (`src/render.js`).

### Files
- `src/iso.js` — projection maths + warm palette (light/dark).
- `src/shapes.js` — 3D primitives + themed builders: `gpu()`, `vram()`, `board()`, `sm()`, `thread()`, `panel()`.
- `src/course.js` — all course content as data + `practice` exercises + `resources`.
- `src/render.js` — scene → SVG, packet animation, node highlight.
- `src/main.js` — course shell: sidebar + search, step-through, keyboard, persistence, speed/pause, code→hardware hover, practice.
- `src/kit.js` + `src/kit/` — the 3D GPU Kit (Three.js): `data.js` (ordered build steps), `scene.js` (renderer + part factory), `kit.css`.

## Adding a lesson
Append to a chapter in `src/course.js`. A step is:

```js
{
  short: 'Label', title: 'Step title',
  body: `HTML with <span class="term">terms</span>.`,
  goals: [{ text: 'Goal', step: 0 }],
  scene: () => ({
    nodes: [ N('gpu', 0, 0, gpu(0,0) + topText(0,0,16,['GPU'])) ],
    flows: [ { route: ['gpu'], kind: 'msg', rate: 1 } ],
  }),
}
```

## Learn more (real repos & tutorials)
See the in-app **Resources** panel — NVIDIA cuda-samples, tinygrad, the CUDA
Programming Guide, WebGPU Fundamentals, and more.

## Credits
Interaction/visual model inspired by and re-implemented from
[designed-to-scale](https://designed-to-scale.vercel.app/) by Dilum Sanjaya.
This is an independent educational project.