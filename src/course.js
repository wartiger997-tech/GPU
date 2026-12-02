// course.js — all course content, as data.
// ---------------------------------------------------------------------------
// Structure mirrors the reference site:
//   course  = [ chapter, ... ]
//   chapter = { id, title, blurb, lessons: [ lesson, ... ] }
//   lesson  = { id, title, summary, steps: [ step, ... ] }
//   step    = { short, title, body, goals?, scene() }
//
// scene() returns { nodes:[{id,x,y,svg}], flows:[{route,kind,rate?}] }.
// The renderer projects (x,y) with the iso engine and animates `flows` as
// little packets travelling along the route (node-to-node).
// ---------------------------------------------------------------------------
import { j } from './iso.js';
import { gpu, vram, board, sm, thread, box, cylinder, panel, topText } from './shapes.js';

// small helper: build a node record
const N = (id, x, y, svg) => ({ id, x, y, svg });

// ==========================================================================
// CHAPTER 1 — Foundations
// ==========================================================================
const foundations = {
  id: 'foundations',
  title: 'Foundations',
  blurb: 'What a GPU actually is, and why it is built the opposite way to a CPU.',
  lessons: [
    {
      id: 'cpu-vs-gpu',
      title: 'CPU vs GPU',
      summary: 'A few fast cores versus thousands of simple ones.',
      steps: [
        {
          short: 'The two designs',
          title: 'Two ways to spend a transistor budget',
          body: `A <span class="term">CPU</span> has a handful of powerful cores with big caches and
                branch predictors — it is <em>latency</em>-optimised. A <span class="term">GPU</span>
                has thousands of tiny cores and very little cache — it is <em>throughput</em>-optimised.
                Same silicon, opposite trade-off.`,
          goals: [
            { text: 'CPU = few strong cores', step: 0 },
            { text: 'GPU = many weak cores', step: 1 },
          ],
          scene: () => ({
            nodes: [
              N('cpu', -8, 0, gpu(-8, 0, { c: 'blue' }) + topText(-8, 0, 16, ['CPU', '4 cores'])),
              N('gpu', 8, 0, gpu(8, 0, { c: 'green', w: 9, d: 9 }) + topText(8, 0, 16, ['GPU', '4096 cores'])),
            ],
            flows: [],
          }),
        },
        {
          short: 'SIMT',
          title: 'One instruction, thousands of threads',
          body: `GPUs run <span class="term">SIMT</span> — Single Instruction, Multiple Threads.
                Threads are grouped into <span class="term">warps</span> (32 on NVIDIA) that all
                execute the same instruction in lock-step, each on its own data.`,
          goals: [{ text: 'Threads share one instruction', step: 0 }],
          scene: () => {
            const nodes = [];
            for (let i = 0; i < 8; i++) nodes.push(N('t' + i, -10 + i * 3, 0, thread(-10 + i * 3, 0, { c: 'yellow' })));
            nodes.push(N('ctl', 0, 10, gpu(0, 10, { c: 'orange', w: 8, d: 4, h: 10 }) + topText(0, 10, 10, ['WARP', 'add'])));
            return { nodes, flows: [{ route: ['ctl', 't0', 't1', 't2', 't3'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 2 — Memory hierarchy
// ==========================================================================
const memory = {
  id: 'memory',
  title: 'Memory Hierarchy',
  blurb: 'Registers, shared memory, L2 and HBM — fast and small at the top, big and slow at the bottom.',
  lessons: [
    {
      id: 'mem-tiers',
      title: 'The memory pyramid',
      summary: 'Every level is bigger and slower than the one above it.',
      steps: [
        {
          short: 'The pyramid',
          title: 'Four tiers of GPU memory',
          body: `From fastest to slowest: <b>registers</b> (per-thread), <b>shared / L1</b> (per-block),
                <b>L2</b> (whole die), and <b>HBM / GDDR</b> (off-chip). Bandwidth drops and latency
                rises as you go down. Hover a line to jump to the memory level it touches.`,
          code: [
            { t: '__global__ void scale(float* g, float k) {', hw: null },
            { t: '  __shared__ float tile[256];   // shared / L1', hw: 's1' },
            { t: '  float r = g[i] * k;          // register r', hw: 'reg' },
            { t: '  tile[tid] = r;               // on-chip', hw: 's1' },
            { t: '  g[i] = tile[tid];            // global / HBM', hw: 'hbm' },
          ],
          goals: [
            { text: 'Registers: ~0 cycles', step: 0 },
            { text: 'HBM: hundreds of cycles', step: 1 },
          ],
          scene: () => ({
            nodes: [
              N('reg', 0, -12, box(0, -12, { w: 5, d: 5, h: 8, c: 'green' }) + topText(0, -12, 8, ['REG'])),
              N('s1', -9, -2, box(-9, -2, { w: 5, d: 5, h: 12, c: 'yellow' }) + topText(-9, -2, 12, ['SMEM'])),
              N('l2', 9, -2, box(9, -2, { w: 6, d: 6, h: 16, c: 'orange' }) + topText(9, -2, 16, ['L2'])),
              N('hbm', 0, 10, vram(0, 10, { c: 'violet', h: 26 })),
            ],
            flows: [
              { route: ['hbm', 'l2'], kind: 'write', rate: 0.7 },
              { route: ['l2', 's1'], kind: 'write', rate: 0.9 },
              { route: ['s1', 'reg'], kind: 'write', rate: 1.3 },
            ],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 3 — CUDA programming model
// ==========================================================================
const cuda = {
  id: 'cuda',
  title: 'CUDA Model',
  blurb: 'Grids, blocks and threads — how you map a problem onto the hardware.',
  lessons: [
    {
      id: 'grid-block-thread',
      title: 'Grid · Block · Thread',
      summary: 'A three-level launch hierarchy.',
      steps: [
        {
          short: 'The hierarchy',
          title: 'Threads live in blocks, blocks live in a grid',
          body: `You launch a <span class="term">kernel</span> as a <b>grid</b> of <b>blocks</b>, each block
                holding many <b>threads</b>. Blocks are the unit the scheduler hands to an SM, so a
                block never spans two SMs. Hover a code line to see which hardware part runs it.`,
          code: [
            { t: '__global__ void add(int n, float* out) {', hw: null },
            { t: '  int i = blockIdx.x * blockDim.x + threadIdx.x;', hw: 'grid' },
            { t: '  if (i < n) out[i] = a[i] + b[i];', hw: 'blk0' },
            { t: '}', hw: null },
            { t: 'add<<<blocksPerGrid, threadsPerBlock>>>(n, out);', hw: 'grid' },
          ],
          goals: [
            { text: 'Thread → Block → Grid', step: 0 },
            { text: 'One block runs on one SM', step: 1 },
          ],
          scene: () => {
            const nodes = [N('grid', 0, 12, board(0, 12, { w: 20, d: 10 }) + topText(0, 12, 3, ['GRID']))];
            let k = 0;
            for (let b = 0; b < 4; b++) {
              const bx = -9 + (b % 2) * 10, by = -4 + Math.floor(b / 2) * 8;
              nodes.push(N('blk' + b, bx, by, sm(bx, by) + topText(bx, by, 8, ['block'])));
              for (let t = 0; t < 3; t++) {
                nodes.push(N('th' + k, bx - 2 + t * 2, by - 2, thread(bx - 2 + t * 2, by - 2, { c: 'yellow' })));
                k++;
              }
            }
            return { nodes, flows: [{ route: ['grid', 'blk0'], kind: 'msg', rate: 1 }, { route: ['grid', 'blk3'], kind: 'msg', rate: 1 }] };
          },
        },
        {
          short: 'Coalescing',
          title: 'Adjacent threads, adjacent memory',
          body: `A warp reads best when its 32 threads touch <b>contiguous</b> addresses — one memory
                transaction. Scattered access is <span class="term">uncoalesced</span> and gets split
                into many transactions. Hover a thread to see the address it fetches.`,
          code: [
            { t: '// coalesced: threads read a[i], a[i+1], a[i+2]...', hw: 'm0' },
            { t: '  out[i] = a[i];            // 1 transaction / warp', hw: 't0' },
            { t: '// strided: threads read a[i], a[i+32]...', hw: 'm3' },
            { t: '  out[i] = a[i * 32];       // 32 transactions', hw: 't1' },
          ],
          goals: [{ text: 'Coalesced = 1 transaction', step: 0 }, { text: 'Strided = many', step: 1 }],
          scene: () => {
            const nodes = [];
            for (let i = 0; i < 6; i++) nodes.push(N('m' + i, -12 + i * 4, 8, vram(-12 + i * 4, 8, { r: 2, h: 14, c: i < 3 ? 'violet' : 'blue' })));
            for (let i = 0; i < 3; i++) nodes.push(N('t' + i, -12 + i * 4, -4, thread(-12 + i * 4, -4, { c: 'yellow' })));
            return { nodes, flows: [{ route: ['t0', 'm0'], kind: 'write', rate: 1.4 }, { route: ['t1', 'm1'], kind: 'write', rate: 1.4 }, { route: ['t2', 'm2'], kind: 'write', rate: 1.4 }] };
          },
        },
      ],
    },
    {
      id: 'occupancy',
      title: 'Occupancy',
      summary: 'How many warps can hide memory latency on each SM.',
      steps: [
        {
          short: 'Latency hiding',
          title: 'More resident warps = less waiting',
          body: `An SM keeps several warps “resident” and swaps to a ready one when another stalls on
                memory. <span class="term">Occupancy</span> is the fraction of that capacity you use.
                Too few registers or too much shared memory per block lowers it.`,
          code: [
            { t: '__global__ void k(float* o) {', hw: null },
            { t: '  __shared__ float s[1024];   // big shared → fewer blocks', hw: 's1' },
            { t: '  float acc = 0;              // registers limit warps', hw: 'reg' },
            { t: '  for (int j=0;j<8;j++) acc += o[i+j];', hw: 'sm' },
          ],
          goals: [{ text: 'Registers & shared limit occupancy', step: 0 }],
          scene: () => {
            const nodes = [N('sm', 0, 0, sm(0, 0, { w: 12, d: 12, h: 10 }) + topText(0, 0, 10, ['SM', 'warps']))];
            for (let w = 0; w < 6; w++) nodes.push(N('w' + w, -8 + w * 3.2, -10, thread(-8 + w * 3.2, -10, { c: w < 4 ? 'green' : 'blue' })));
            nodes.push(N('s1', 12, 6, box(12, 6, { w: 4, d: 4, h: 8, c: 'yellow' })));
            nodes.push(N('reg', -12, 6, box(-12, 6, { w: 4, d: 4, h: 8, c: 'green' })));
            return { nodes, flows: [{ route: ['reg', 'sm'], kind: 'write', rate: 1 }, { route: ['s1', 'sm'], kind: 'write', rate: 0.8 }] };
          },
        },
      ],
    },
    {
      id: 'tiling',
      title: 'Shared-memory tiling',
      summary: 'Stage a tile in fast memory, reuse it, then write once.',
      steps: [
        {
          short: 'Tiles',
          title: 'Load once, reuse many times',
          body: `A naive multiply rereads global memory for every reuse. <span class="term">Tiling</span>
                loads a block-sized tile into <b>shared memory</b>, reuses it from there, and writes
                the result once — cutting HBM traffic dramatically.`,
          code: [
            { t: '__shared__ float As[32], Bs[32];', hw: 's1' },
            { t: 'As[t] = A[row*K + t];  // 1 global load', hw: 'hbm' },
            { t: 'Bs[t] = B[t*N + col];', hw: 'hbm' },
            { t: '__syncthreads();', hw: 'sm' },
            { t: 'for (k) acc += As[k]*Bs[k]; // from shared', hw: 's1' },
          ],
          goals: [{ text: 'Shared tile cuts global traffic', step: 0 }],
          scene: () => ({
            nodes: [
              N('hbm', 0, 12, vram(0, 12, { c: 'violet', h: 24 })),
              N('s1', 0, 0, box(0, 0, { w: 10, d: 10, h: 8, c: 'yellow' }) + topText(0, 0, 8, ['SMEM TILE'])),
              N('sm', 0, -12, sm(0, -12, { w: 10, d: 10, h: 8 }) + topText(0, -12, 8, ['SM'])),
            ],
            flows: [{ route: ['hbm', 's1'], kind: 'write', rate: 0.6 }, { route: ['s1', 'sm'], kind: 'write', rate: 1.4 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 4 — GPU board / hardware development
// ==========================================================================
const boardDev = {
  id: 'board',
  title: 'Board Development',
  blurb: 'The physical card: PCB, PCIe, power stages, VRAM and cooling.',
  lessons: [
    {
      id: 'card-anatomy',
      title: 'Anatomy of a graphics card',
      summary: 'Every component on the PCB and what it does.',
      steps: [
        {
          short: 'The board',
          title: 'What is on the PCB',
          body: `A graphics card is a <b>PCB</b> carrying the <b>GPU die</b>, a ring of <b>VRAM</b> chips,
                a <b>power stage (VRM)</b>, a <b>PCIe connector</b>, and a <b>cooler</b> on top.`,
          goals: [
            { text: 'GPU + VRAM + VRM + PCIe', step: 0 },
            { text: 'Cooler sits above the die', step: 1 },
          ],
          scene: () => {
            const nodes = [N('pcb', 0, 0, board(0, 0) + topText(0, 0, 3, ['PCB']))];
            nodes.push(N('die', 0, 0, gpu(0, 0, { c: 'green', w: 8, d: 8, h: 6, z: 3 }) + topText(0, 0, 9, ['GPU DIE'])));
            const pos = [[-8, -4], [8, -4], [-8, 4], [8, 4]];
            pos.forEach((p, i) => nodes.push(N('v' + i, p[0], p[1], vram(p[0], p[1], { r: 2.4, h: 8, z: 3, c: 'violet' }))));
            nodes.push(N('vrm', -10, 0, box(-10, 0, { w: 3, d: 6, h: 5, z: 3, c: 'orange' }) + topText(-10, 0, 8, ['VRM'])));
            nodes.push(N('pcie', 11, 0, box(11, 0, { w: 3, d: 9, h: 2, z: 3, c: 'yellow' })));
            return { nodes, flows: [{ route: ['pcie', 'vrm', 'die'], kind: 'write', rate: 0.8 }, { route: ['die', 'v0'], kind: 'write', rate: 1.1 }, { route: ['die', 'v3'], kind: 'write', rate: 1.1 }] };
          },
        },
        {
          short: 'Power delivery',
          title: 'The VRM turns 12 V into ~1 V',
          body: `The <span class="term">VRM</span> (voltage regulator module) steps the 12 V from the
                PCIe slot and power cables down to the ~1 V the die needs, at hundreds of amps.
                More phases = cleaner, cooler power.`,
          code: [
            { t: '// board power tree (schematic view)', hw: null },
            { t: 'PCIE_12V  ──▶ VRM phases ──▶ VCORE', hw: 'vrm' },
            { t: 'EPS_12V   ──▶ VRM phases ──▶ VCORE', hw: 'src' },
            { t: 'VCORE (~1.0 V, ~300 A) ──▶ GPU die', hw: 'die' },
          ],
          goals: [{ text: '12 V → ~1 V at high current', step: 0 }],
          scene: () => ({
            nodes: [
              N('src', -12, 0, cylinder(-12, 0, { r: 3, h: 10, c: 'red' }) + topText(-12, 0, 10, ['12V'])),
              N('vrm', 0, 0, box(0, 0, { w: 8, d: 6, h: 8, c: 'orange' }) + topText(0, 0, 8, ['VRM', 'phases'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['1.0V'])),
            ],
            flows: [{ route: ['src', 'vrm'], kind: 'write', rate: 0.9 }, { route: ['vrm', 'die'], kind: 'write', rate: 1.2 }],
          }),
        },
        {
          short: 'Cooling',
          title: 'Heat is the limit',
          body: `A 350 W card dumps heat into a <b>vapour chamber</b> and fin stack; fans push air through.
                The <span class="term">thermal</span> design, not the silicon, often sets the clock speed.`,
          goals: [{ text: 'Die → cold plate → fins → air', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'red' }) + topText(0, 0, 16, ['DIE'])),
              N('plate', 0, 0, box(0, 0, { w: 10, d: 10, h: 2, z: 18, c: 'blue' })),
              N('fin', 0, 0, box(0, 0, { w: 10, d: 10, h: 8, z: 20, c: 'violet' }) + topText(0, 0, 28, ['FINS'])),
            ],
            flows: [{ route: ['die', 'plate'], kind: 'mine', rate: 0.8 }, { route: ['plate', 'fin'], kind: 'mine', rate: 1 }],
          }),
        },
        {
          short: 'PCIe lanes',
          title: 'The PCIe link is a bundle of lanes',
          body: `The card talks to the CPU over <span class="term">PCIe</span>: a x16 slot is 16 lanes,
                each a differential pair. Generation 4 runs ~2 GB/s per lane per direction — a x16
                Gen4 link is ~32 GB/s. Fewer lanes (x8, x4) bottleneck transfers.`,
          code: [
            { t: '// host <-> device over PCIe', hw: null },
            { t: 'cudaMemcpy(d, h, n, cudaMemcpyHostToDevice);', hw: 'pcie' },
            { t: '// 16 lanes * ~2 GB/s (Gen4) ≈ 32 GB/s', hw: 'pcie' },
            { t: 'kernel<<<g, b>>>(d);   // compute on die', hw: 'die' },
          ],
          goals: [{ text: 'x16 Gen4 ≈ 32 GB/s', step: 0 }],
          scene: () => {
            const nodes = [N('cpu', -14, 0, gpu(-14, 0, { c: 'blue' }) + topText(-14, 0, 16, ['CPU'])), N('die', 14, 0, gpu(14, 0, { c: 'green' }) + topText(14, 0, 16, ['GPU']))];
            for (let l = 0; l < 8; l++) nodes.push(N('pcie', -10 + l * 2.8, 0, box(-10 + l * 2.8, 0, { w: 1.4, d: 6, h: 2, c: 'yellow' })));
            return { nodes, flows: [{ route: ['cpu', 'pcie', 'die'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 5 — Advanced
// ==========================================================================
const advanced = {
  id: 'advanced',
  title: 'Advanced',
  blurb: 'Tensor cores, ray tracing and scaling across many GPUs.',
  lessons: [
    {
      id: 'tensor-cores',
      title: 'Tensor cores',
      summary: 'Hardware that does a whole matrix multiply in one cycle.',
      steps: [
        {
          short: 'Matrix units',
          title: 'A 4×4 multiply as one instruction',
          body: `A <span class="term">tensor core</span> performs a small matrix-multiply-accumulate
                (D = A·B + C) in a single clock. This is why GPUs dominate deep-learning training
                and inference.`,
          code: [
            { t: 'wmma::fragment a, b, c;      // register tiles', hw: 'tc' },
            { t: 'load_matrix_sync(a, A);      // from shared', hw: 'a' },
            { t: 'load_matrix_sync(b, B);', hw: 'b' },
            { t: 'mma_sync(c, a, b, c);        // ONE tensor-core op', hw: 'tc' },
            { t: 'store_matrix_sync(C, c);     // write back', hw: 'c' },
          ],
          goals: [{ text: 'One instruction = one matmul', step: 0 }],
          scene: () => ({
            nodes: [
              N('a', -12, -4, box(-12, -4, { w: 5, d: 5, h: 6, c: 'blue' }) + topText(-12, -4, 6, ['A'])),
              N('b', -12, 4, box(-12, 4, { w: 5, d: 5, h: 6, c: 'violet' }) + topText(-12, 4, 6, ['B'])),
              N('tc', 2, 0, gpu(2, 0, { c: 'green', w: 8, d: 8 }) + topText(2, 0, 16, ['TENSOR CORE'])),
              N('c', 14, 0, box(14, 0, { w: 5, d: 5, h: 6, c: 'orange' }) + topText(14, 0, 6, ['C'])),
            ],
            flows: [{ route: ['a', 'tc'], kind: 'write', rate: 1 }, { route: ['b', 'tc'], kind: 'write', rate: 1 }, { route: ['tc', 'c'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'multi-gpu',
      title: 'Scaling to many GPUs',
      summary: 'NVLink and PCIe tie cards together.',
      steps: [
        {
          short: 'NVLink',
          title: 'Cards talk over a fast interconnect',
          body: `Multiple GPUs are joined by <span class="term">NVLink</span> (up to ~900 GB/s) so they
                can exchange tensors without going through the CPU. PCIe is the slower fallback.`,
          goals: [{ text: 'NVLink ≫ PCIe for GPU-to-GPU', step: 0 }],
          scene: () => ({
            nodes: [
              N('g0', -10, 0, gpu(-10, 0, { c: 'green' }) + topText(-10, 0, 16, ['GPU 0'])),
              N('g1', 10, 0, gpu(10, 0, { c: 'green' }) + topText(10, 0, 16, ['GPU 1'])),
              N('g2', 0, 10, gpu(0, 10, { c: 'green' }) + topText(0, 10, 16, ['GPU 2'])),
            ],
            flows: [
              { route: ['g0', 'g1'], kind: 'msg', rate: 1.3 },
              { route: ['g1', 'g2'], kind: 'msg', rate: 1.3 },
              { route: ['g2', 'g0'], kind: 'msg', rate: 1.3 },
            ],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 6 — Performance engineering
// ==========================================================================
const performance = {
  id: 'performance',
  title: 'Performance',
  blurb: 'Reductions, atomics and the memory-access patterns that decide speed.',
  lessons: [
    {
      id: 'reduction',
      title: 'Parallel reduction',
      summary: 'Sum a million numbers in log₂(n) steps, not n.',
      steps: [
        {
          short: 'Tree reduction',
          title: 'Halve the work every step',
          body: `A <span class="term">reduction</span> (sum, max, min) is inherently serial if done by one
                thread. In parallel, adjacent threads combine in a tree: after <b>log₂(n)</b> steps the
                whole array collapses to one value. Each step uses shared memory to exchange partials.`,
          code: [
            { t: 'for (int s = blockDim.x/2; s; s >>= 1) {', hw: 's1' },
            { t: '  if (tid < s) tdata[tid] += tdata[tid+s];', hw: 's1' },
            { t: '  __syncthreads();', hw: 's1' },
            { t: '}', hw: null },
          ],
          goals: [{ text: 'log₂(n) steps, not n', step: 0 }],
          scene: () => {
            const nodes = [N('s1', 0, 0, box(0, 0, { w: 12, d: 10, h: 6, c: 'yellow' }) + topText(0, 0, 6, ['SHARED']))];
            for (let i = 0; i < 8; i++) nodes.push(N('t' + i, -10 + i * 2.8, -10, thread(-10 + i * 2.8, -10, { c: 'green' })));
            return { nodes, flows: [{ route: ['t0', 's1'], kind: 'write', rate: 1.2 }, { route: ['t1', 's1'], kind: 'write', rate: 1.2 }, { route: ['s1', 't7'], kind: 'msg', rate: 0.8 }] };
          },
        },
      ],
    },
    {
      id: 'atomics',
      title: 'Atomics & contention',
      summary: 'When many threads update one counter, they serialise.',
      steps: [
        {
          short: 'Contention',
          title: 'One address, many writers',
          body: `<span class="term">Atomic</span> operations (add, min, max) are indivisible, so a hot counter
                becomes a serial bottleneck. Contention scales badly: prefer per-thread partial sums and
                reduce, or shard the counter, to avoid hammering one address.`,
          code: [
            { t: 'atomicAdd(&counter, 1);   // serialised', hw: 'counter' },
            { t: '// better: local sum, then one atomicAdd', hw: 't0' },
          ],
          goals: [{ text: 'Hot atomics serialise', step: 0 }],
          scene: () => {
            const nodes = [N('counter', 0, 0, cylinder(0, 0, { r: 3, h: 14, c: 'red' }) + topText(0, 0, 14, ['CTR']))];
            for (let i = 0; i < 6; i++) nodes.push(N('t' + i, -12 + i * 4.8, -8, thread(-12 + i * 4.8, -8, { c: 'yellow' })));
            return { nodes, flows: Array.from({ length: 6 }, (_, i) => ({ route: ['t' + i, 'counter'], kind: 'poison', rate: 0.9 })) };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 7 — Precision & specialised cores
// ==========================================================================
const precision = {
  id: 'precision',
  title: 'Precision & Cores',
  blurb: 'Specialised units for AI and graphics, and the formats they eat.',
  lessons: [
    {
      id: 'formats',
      title: 'Number formats',
      summary: 'FP32, TF32, FP16, BF16, FP8 — speed vs range vs precision.',
      steps: [
        {
          short: 'Formats',
          title: 'Fewer bits, more throughput',
          body: `Lower-precision formats move and compute faster. <b>FP32</b> is full precision;
                <b>TF32/FP16/BF16</b> trade bits for speed on tensor cores; <b>FP8</b> doubles
                throughput again for inference. Choose based on the accuracy your model tolerates.`,
          code: [
            { t: 'wmma::precision::bfloat16 a;   // 16-bit', hw: 'tc' },
            { t: 'mma_sync(c, a, b, c);          // tensor core', hw: 'tc' },
          ],
          goals: [{ text: 'Lower precision = higher throughput', step: 0 }],
          scene: () => ({
            nodes: [
              N('fp32', -12, 0, box(-12, 0, { w: 4, d: 4, h: 10, c: 'blue' }) + topText(-12, 0, 10, ['FP32'])),
              N('fp16', 0, 0, box(0, 0, { w: 4, d: 4, h: 7, c: 'green' }) + topText(0, 0, 7, ['FP16'])),
              N('fp8', 12, 0, box(12, 0, { w: 4, d: 4, h: 4, c: 'yellow' }) + topText(12, 0, 4, ['FP8'])),
              N('tc', 0, 12, gpu(0, 12, { c: 'violet', w: 10, d: 6, h: 8 }) + topText(0, 12, 8, ['TENSOR CORE'])),
            ],
            flows: [{ route: ['fp16', 'tc'], kind: 'write', rate: 1.2 }, { route: ['fp8', 'tc'], kind: 'write', rate: 1.4 }],
          }),
        },
      ],
    },
    {
      id: 'rt-cores',
      title: 'Ray tracing cores',
      summary: 'Dedicated hardware to walk the BVH and test rays.',
      steps: [
        {
          short: 'RT cores',
          title: 'A ray per pixel, a tree to walk',
          body: `<span class="term">RT cores</span> accelerate ray–scene intersection by traversing a
                <b>BVH</b> (bounding-volume hierarchy). They free the general SMs to shade while the
                RT unit reports which triangles a ray hits — the basis of real-time ray tracing.`,
          code: [
            { t: 'rayQueryEXT q; q.trace(ray, accel);', hw: 'rt' },
            { t: '// RT core walks the BVH, SM shades hits', hw: 'sm' },
          ],
          goals: [{ text: 'RT cores traverse the BVH', step: 0 }],
          scene: () => ({
            nodes: [
              N('rt', 0, 0, gpu(0, 0, { c: 'orange', w: 8, d: 8 }) + topText(0, 0, 16, ['RT CORE'])),
              N('bvh', 0, 12, box(0, 12, { w: 10, d: 8, h: 8, c: 'violet' }) + topText(0, 12, 8, ['BVH'])),
              N('sm', 12, 0, sm(12, 0, { w: 6, d: 6, h: 8 }) + topText(12, 0, 8, ['SM'])),
            ],
            flows: [{ route: ['rt', 'bvh'], kind: 'msg', rate: 1 }, { route: ['bvh', 'rt'], kind: 'write', rate: 1 }, { route: ['rt', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 8 — Advanced CUDA
// ==========================================================================
const advancedCuda = {
  id: 'advanced-cuda',
  title: 'Advanced CUDA',
  blurb: 'Bank conflicts, streams and unified memory — the next performance tier.',
  lessons: [
    {
      id: 'bank-conflicts',
      title: 'Shared-memory banks',
      summary: '32 banks, one access each per cycle — or they serialise.',
      steps: [
        {
          short: 'Banks',
          title: 'Stride 32 hits one bank',
          body: `Shared memory splits into <b>32 banks</b>. A warp accesses one word per bank per cycle;
                if two threads hit the same bank it is a <span class="term">bank conflict</span> and the
                access serialises. Padding the array (e.g. <b>+1</b>) shifts columns apart and removes
                the conflict for power-of-two strides.`,
          code: [
            { t: '__shared__ float s[32][33];   // +1 pad', hw: 's1' },
            { t: 'float v = s[tid][k];        // no conflict', hw: 's1' },
            { t: '// s[32][32] would conflict on column', hw: 'sm' },
          ],
          goals: [{ text: 'Pad to avoid bank conflicts', step: 0 }],
          scene: () => {
            const nodes = [N('sm', 0, 0, sm(0, 0, { w: 12, d: 12, h: 8 }) + topText(0, 0, 8, ['SM'])), N('s1', 0, 12, box(0, 12, { w: 12, d: 6, h: 5, c: 'yellow' }) + topText(0, 12, 5, ['SMEM 32 banks']))];
            return { nodes, flows: [{ route: ['s1', 'sm'], kind: 'write', rate: 1.3 }] };
          },
        },
      ],
    },
    {
      id: 'streams',
      title: 'Streams & overlap',
      summary: 'Copy and compute at the same time on different streams.',
      steps: [
        {
          short: 'Streams',
          title: 'Overlap transfer and kernel',
          body: `A <span class="term">CUDA stream</span> is an ordered queue of work. Using two streams lets a
                memory copy on one overlap a kernel on another, hiding transfer latency. Events measure
                the overlap; the default stream serialises everything unless you ask for concurrency.`,
          code: [
            { t: 'cudaMemcpyAsync(d, h, n, ..., s1);', hw: 'pcie' },
            { t: 'kernel<<<g, b, 0, s2>>>(d);', hw: 'die' },
            { t: '// s1 copy ‖ s2 compute', hw: 'sm' },
          ],
          goals: [{ text: 'Overlap copy with compute', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', -12, 0, box(-12, 0, { w: 5, d: 8, h: 4, c: 'yellow' }) + topText(-12, 0, 4, ['COPY'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['KERNEL'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1 }, { route: ['die', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 9 — Board in depth
// ==========================================================================
const boardInDepth = {
  id: 'board-depth',
  title: 'Board In Depth',
  blurb: 'Layer stackup, boost clocks and display outputs on a real card.',
  lessons: [
    {
      id: 'stackup',
      title: 'PCB layer stackup',
      summary: 'Signal / ground / power layers laminated together.',
      steps: [
        {
          short: 'Stackup',
          title: '10–14 copper layers',
          body: `A high-end card PCB is a sandwich: outer <b>signal</b> layers, inner <b>ground</b> and
                <b>power</b> planes, and prepreg/FR-4 between. Solid reference planes give controlled
                impedance for PCIe and memory traces; more layers ease routing and improve signal integrity.`,
          code: [
            { t: 'L1 signal  →  L2 ground', hw: 'pcb' },
            { t: 'L3 power   →  L4 signal ...', hw: 'pcb' },
          ],
          goals: [{ text: 'Planes give controlled impedance', step: 0 }],
          scene: () => {
            const nodes = [];
            const cols = ['green', 'blue', 'orange', 'violet'];
            for (let i = 0; i < 4; i++) nodes.push(N('pcb', 0, 0, box(0, 0, { w: 16, d: 10, h: 1, z: i * 2.2, c: cols[i] })));
            return { nodes, flows: [] };
          },
        },
      ],
    },
    {
      id: 'boost',
      title: 'Clock & boost',
      summary: 'Base, game and boost clocks move with power and heat.',
      steps: [
        {
          short: 'Boost',
          title: 'Clocks float on a power budget',
          body: `A card runs at <b>base</b>, <b>game</b> and <b>boost</b> clocks; the boost bin holds only
                while the power limit, voltage and temperature allow. NVIDIA's <span class="term">GPU
                Boost</span> ticks the clock up or down every few milliseconds to stay inside the board's
                power and thermal envelope.`,
          code: [
            { t: '// clock capped by power, temp, voltage', hw: 'die' },
            { t: 'nvidia-smi -lgc 210   // lock graphics clock', hw: 'die' },
          ],
          goals: [{ text: 'Boost floats on power + heat', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green' }) + topText(0, 0, 16, ['DIE'])),
              N('vrm', -12, 8, box(-12, 8, { w: 4, d: 4, h: 6, c: 'orange' }) + topText(-12, 8, 6, ['POWER'])),
              N('cooler', 12, 8, box(12, 8, { w: 4, d: 4, h: 6, c: 'blue' }) + topText(12, 8, 6, ['TEMP'])),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'write', rate: 1 }, { route: ['cooler', 'die'], kind: 'msg', rate: 0.8 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 10 — Debugging & profiling
// ==========================================================================
const debugging = {
  id: 'debugging',
  title: 'Debugging',
  blurb: 'Sanitisers, Nsight and the roofline — find and fix the bottleneck.',
  lessons: [
    {
      id: 'sanitizer',
      title: 'compute-sanitizer',
      summary: 'Catch out-of-bounds and race conditions before they bite.',
      steps: [
        {
          short: 'Sanitiser',
          title: 'Memory errors, caught',
          body: `The <span class="term">compute-sanitizer</span> tool instruments your kernel to catch
                out-of-bounds reads/writes, misaligned access and data races — the GPU equivalent of
                AddressSanitizer. Run it whenever a kernel reads garbage or crashes.`,
          code: [
            { t: 'compute-sanitizer --tool memcheck ./app', hw: 'die' },
            { t: '// reports the exact thread + address', hw: 'sm' },
          ],
          goals: [{ text: 'memcheck finds OOB + races', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green' }) + topText(0, 0, 16, ['KERNEL'])),
              N('sm', 12, 0, sm(12, 0, { w: 6, d: 6, h: 8 })),
              N('vram', -12, 0, vram(-12, 0, { c: 'red' })),
            ],
            flows: [{ route: ['sm', 'vram'], kind: 'poison', rate: 1 }, { route: ['vram', 'die'], kind: 'msg', rate: 0.8 }],
          }),
        },
      ],
    },
    {
      id: 'roofline',
      title: 'The roofline',
      summary: 'Are you compute-bound or memory-bound?',
      steps: [
        {
          short: 'Roofline',
          title: 'Two ceilings: FLOPs and bandwidth',
          body: `The <span class="term">roofline</span> plots achievable FLOP/s against arithmetic intensity
                (FLOPs per byte). Below the knee you are <b>memory-bound</b> (add cache/tiling); above it
                you are <b>compute-bound</b> (use faster math or lower precision). Nsight reports where you sit.`,
          code: [
            { t: '// intensity = FLOPs / bytes', hw: 'die' },
            { t: 'ncu --set full ./app   # Nsight Compute', hw: 'sm' },
          ],
          goals: [{ text: 'Find the memory vs compute ceiling', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -10, 0, gpu(-10, 0, { c: 'green' }) + topText(-10, 0, 16, ['COMPUTE'])),
              N('vram', 10, 0, vram(10, 0, { c: 'blue' })),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }, { route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 11 — Memory deep dive
// ==========================================================================
const memoryDeep = {
  id: 'memory-deep',
  title: 'Memory Deep Dive',
  blurb: 'Caches, pinned and unified memory — moving data efficiently.',
  lessons: [
    {
      id: 'caches',
      title: 'L1 & L2 caches',
      summary: 'Two automatic caches sit between SMs and HBM.',
      steps: [
        {
          short: 'Caches',
          title: 'Reuse without moving data yourself',
          body: `Each SM has an <b>L1</b> cache; all SMs share an <b>L2</b>. Repeated reads of the same
                address hit cache instead of HBM, so cache-friendly access is “free” reuse. Unlike
                shared memory, caches are managed by hardware, not by you.`,
          code: [
            { t: 'g[i] = a[x];   // a[x] cached in L1/L2', hw: 'l2' },
            { t: 'g[i+1] = a[x]; // L1 hit, no HBM', hw: 's1' },
          ],
          goals: [{ text: 'L1 per SM, L2 shared', step: 0 }],
          scene: () => ({
            nodes: [
              N('hbm', 0, 14, vram(0, 14, { c: 'violet', h: 24 })),
              N('l2', 0, 0, box(0, 0, { w: 10, d: 8, h: 6, c: 'orange' }) + topText(0, 0, 6, ['L2'])),
              N('s1', 0, -12, box(0, -12, { w: 8, d: 6, h: 5, c: 'yellow' }) + topText(0, -12, 5, ['L1'])),
            ],
            flows: [{ route: ['hbm', 'l2'], kind: 'write', rate: 0.8 }, { route: ['l2', 's1'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'pinned',
      title: 'Pinned & unified',
      summary: 'Page-locked host memory and a single address space.',
      steps: [
        {
          short: 'Pinned',
          title: 'Faster transfers, simpler code',
          body: `<b>Pinned</b> (page-locked) host memory enables the fastest DMA transfers and true
                async overlap. <b>Unified</b> memory gives host and device one address space, so you
                can use ordinary pointers — the driver migrates pages on demand (with a cost on first touch).`,
          code: [
            { t: 'cudaMallocHost(&h, n);   // pinned', hw: 'pcie' },
            { t: 'cudaMallocManaged(&u, n);// unified', hw: 'die' },
          ],
          goals: [{ text: 'Pinned = fast DMA; unified = simple', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, box(0, 0, { w: 10, d: 6, h: 4, c: 'yellow' }) + topText(0, 0, 4, ['PINNED'])),
              N('die', 0, 12, gpu(0, 12, { c: 'green', w: 10, d: 6, h: 8 }) + topText(0, 12, 8, ['UNIFIED'])),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 12 — Multi-GPU
// ==========================================================================
const multiGpu = {
  id: 'multi-gpu',
  title: 'Multi-GPU',
  blurb: 'NVLink, NVSwitch and how to split a model across cards.',
  lessons: [
    {
      id: 'nvlink',
      title: 'NVLink & NVSwitch',
      summary: '900 GB/s between GPUs, far above PCIe.',
      steps: [
        {
          short: 'NVLink',
          title: 'A fast mesh between cards',
          body: `<span class="term">NVLink</span> joins GPUs directly (up to ~900 GB/s); <b>NVSwitch</b> makes
                it all-to-all so any GPU reaches any other at full rate. This is why multi-GPU training
                can exchange tensors without bottlenecking on the PCIe bus to the CPU.`,
          code: [
            { t: 'cudaMemcpyPeerAsync(d1, g1, d2, g2, s);', hw: 'g0' },
            { t: '// g0 <── NVLink ──> g1', hw: 'g1' },
          ],
          goals: [{ text: 'NVLink ≫ PCIe between GPUs', step: 0 }],
          scene: () => ({
            nodes: [
              N('g0', -10, 0, gpu(-10, 0, { c: 'green' }) + topText(-10, 0, 16, ['GPU 0'])),
              N('g1', 10, 0, gpu(10, 0, { c: 'green' }) + topText(10, 0, 16, ['GPU 1'])),
              N('sw', 0, 12, box(0, 12, { w: 8, d: 6, h: 5, c: 'violet' }) + topText(0, 12, 5, ['NVSWITCH'])),
            ],
            flows: [{ route: ['g0', 'sw'], kind: 'msg', rate: 1.3 }, { route: ['sw', 'g1'], kind: 'msg', rate: 1.3 }, { route: ['g1', 'g0'], kind: 'msg', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'model-parallel',
      title: 'Model parallelism',
      summary: 'Split layers across GPUs when one card can’t hold the model.',
      steps: [
        {
          short: 'Split',
          title: 'Different layers, different cards',
          body: `When a model is too big for one GPU, <span class="term">model (pipeline) parallelism</span>
                puts different layers on different cards and streams activations between them. The
                trade-off is pipeline bubbles and communication; tensor parallelism splits each layer instead.`,
          code: [
            { t: '// GPU0: layers 0..15', hw: 'g0' },
            { t: '// GPU1: layers 16..31', hw: 'g1' },
            { t: 'x = layer(x);  // hand off across link', hw: 'g0' },
          ],
          goals: [{ text: 'Layers split across cards', step: 0 }],
          scene: () => ({
            nodes: [
              N('g0', -12, 0, gpu(-12, 0, { c: 'blue' }) + topText(-12, 0, 16, ['LAYERS 0-15'])),
              N('g1', 0, 0, gpu(0, 0, { c: 'green' }) + topText(0, 0, 16, ['16-31'])),
              N('g2', 12, 0, gpu(12, 0, { c: 'yellow' }) + topText(12, 0, 16, ['32-47'])),
            ],
            flows: [{ route: ['g0', 'g1'], kind: 'msg', rate: 1 }, { route: ['g1', 'g2'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 13 — Tensor cores
// ==========================================================================
const tensorCores = {
  id: 'tensor-cores',
  title: 'Tensor Cores',
  blurb: 'The WMMA API and structured sparsity that drive AI.',
  lessons: [
    {
      id: 'wmma',
      title: 'The WMMA API',
      summary: 'Matrix-multiply-accumulate as a warp instruction.',
      steps: [
        {
          short: 'WMMA',
          title: 'Fragments, load, mma, store',
          body: `The <span class="term">WMMA</span> (Warp-level Matrix Multiply-Accumulate) API exposes
                tensor cores: declare <b>fragments</b>, load tiles, call <b>mma_sync</b>, store the
                accumulator. A whole 16×16×16 matmul happens in one warp instruction — the engine of
                modern deep-learning performance.`,
          code: [
            { t: 'wmma::fragment<matrix_a,16,16,16,half> a;', hw: 'tc' },
            { t: 'wmma::load_matrix_sync(a, A, 16);', hw: 's1' },
            { t: 'wmma::mma_sync(c, a, b, c);', hw: 'tc' },
            { t: 'wmma::store_matrix_sync(C, c, 16);', hw: 'vram' },
          ],
          goals: [{ text: 'One warp op = one matmul tile', step: 0 }],
          scene: () => ({
            nodes: [
              N('tc', 0, 0, gpu(0, 0, { c: 'green', w: 10, d: 10 }) + topText(0, 0, 16, ['TENSOR CORE'])),
              N('s1', -12, 8, box(-12, 8, { w: 4, d: 4, h: 5, c: 'yellow' })),
              N('vram', 12, 8, vram(12, 8, { c: 'violet' })),
            ],
            flows: [{ route: ['s1', 'tc'], kind: 'write', rate: 1.2 }, { route: ['tc', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'sparsity',
      title: 'Structured sparsity',
      summary: 'Skip zeros to double tensor-core throughput.',
      steps: [
        {
          short: 'Sparsity',
          title: '2:4 zeros, twice as fast',
          body: `Ampere+ tensor cores support <span class="term">structured sparsity</span>: in every group of
                four weights, two are zero. The hardware compresses and skips them, roughly doubling
                effective throughput — provided the model is pruned to the 2:4 pattern.`,
          code: [
            { t: '// 2:4 pattern: two zeros per four', hw: 'tc' },
            { t: 'w[0..3] = {a, 0, b, 0};  // compressed', hw: 'tc' },
          ],
          goals: [{ text: '2:4 sparsity ≈ 2× throughput', step: 0 }],
          scene: () => ({
            nodes: [
              N('tc', 0, 0, gpu(0, 0, { c: 'orange', w: 10, d: 10 }) + topText(0, 0, 16, ['SPARSE TC'])),
              N('vram', 0, 12, vram(0, 12, { c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'tc'], kind: 'write', rate: 1.4 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 14 — Drivers & OS
// ==========================================================================
const drivers = {
  id: 'drivers',
  title: 'Drivers & OS',
  blurb: 'The kernel driver, the runtime and the MMU that tie it together.',
  lessons: [
    {
      id: 'driver-stack',
      title: 'Driver stack',
      summary: 'App → CUDA runtime → driver → kernel module → hardware.',
      steps: [
        {
          short: 'The stack',
          title: 'From your code to the silicon',
          body: `A CUDA call flows through layers: your app → <b>CUDA runtime</b> (libcudart) →
                <b>CUDA driver</b> (libcuda) → the OS <b>kernel-mode driver</b> → the GPU. Each layer
                validates and translates; the kernel module is the only part that touches hardware
                registers directly and shares the device safely between processes.`,
          code: [
            { t: 'kernel<<<g,b>>>(d);   // app', hw: 'die' },
            { t: 'libcudart → libcuda → nvidia.ko', hw: 'pcie' },
          ],
          goals: [{ text: 'App → runtime → driver → kernel → HW', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 14, gpu(0, 14, { c: 'green' }) + topText(0, 14, 16, ['GPU'])),
              N('pcie', 0, 0, box(0, 0, { w: 12, d: 6, h: 5, c: 'orange' }) + topText(0, 0, 5, ['KERNEL DRIVER'])),
              N('cpu', 0, -12, gpu(0, -12, { c: 'blue' }) + topText(0, -12, 16, ['APP + RUNTIME'])),
            ],
            flows: [{ route: ['cpu', 'pcie'], kind: 'msg', rate: 1 }, { route: ['pcie', 'die'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'mmu',
      title: 'MMU & protection',
      summary: 'Virtual addresses and per-process isolation.',
      steps: [
        {
          short: 'MMU',
          title: 'Every process gets its own view',
          body: `The GPU <span class="term">MMU</span> translates virtual to physical addresses, so each
                process/context is isolated and cannot read another’s memory. Unified memory relies on
                the MMU + page faults to migrate pages between host and device on demand.`,
          code: [
            { t: 'uintptr_t v = (uintptr_t)d; // virtual', hw: 'die' },
            { t: '// MMU: v -> physical, per context', hw: 'mmu' },
          ],
          goals: [{ text: 'MMU isolates contexts', step: 0 }],
          scene: () => ({
            nodes: [
              N('mmu', 0, 0, box(0, 0, { w: 10, d: 8, h: 6, c: 'violet' }) + topText(0, 0, 6, ['MMU'])),
              N('die', -12, 10, gpu(-12, 10, { c: 'green' })),
              N('vram', 12, 10, vram(12, 10, { c: 'blue' })),
            ],
            flows: [{ route: ['die', 'mmu'], kind: 'msg', rate: 1 }, { route: ['mmu', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 15 — Graphics pipeline
// ==========================================================================
const graphics = {
  id: 'graphics',
  title: 'Graphics Pipeline',
  blurb: 'From vertices to pixels — the raster pipeline and shaders.',
  lessons: [
    {
      id: 'raster',
      title: 'The raster pipeline',
      summary: 'Vertex → rasterise → fragment → output.',
      steps: [
        {
          short: 'Pipeline',
          title: 'Fixed + programmable stages',
          body: `A draw call runs the <b>vertex</b> stage (transform), <b>rasterisation</b> (triangles to
                fragments), the <b>fragment</b> shader (colour), then depth/blend into the framebuffer.
                Some stages are fixed-function, others are shaders you write — the graphics cousin of a
                compute kernel.`,
          code: [
            { t: 'vs: gl_Position = mvp * pos;', hw: 'sm' },
            { t: 'fs: outColor = shade(uv);', hw: 'sm' },
          ],
          goals: [{ text: 'Vertex → raster → fragment → FB', step: 0 }],
          scene: () => ({
            nodes: [
              N('vtx', -14, 0, box(-14, 0, { w: 5, d: 6, h: 6, c: 'blue' }) + topText(-14, 0, 6, ['VERTEX'])),
              N('sm', 0, 0, sm(0, 0, { w: 8, d: 8, h: 8 }) + topText(0, 0, 8, ['RASTER'])),
              N('vram', 14, 0, box(14, 0, { w: 5, d: 6, h: 6, c: 'green' }) + topText(14, 0, 6, ['FRAMEBUFFER'])),
            ],
            flows: [{ route: ['vtx', 'sm'], kind: 'msg', rate: 1.2 }, { route: ['sm', 'vram'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'compute-vs-graphics',
      title: 'Compute vs graphics',
      summary: 'Same hardware, two APIs and two mindsets.',
      steps: [
        {
          short: 'Two modes',
          title: 'One GPU, two ways to program it',
          body: `The <b>graphics</b> API (Vulkan/DX/GL) renders through the pipeline; <b>compute</b> (CUDA/
                OpenCL/compute shaders) runs general kernels over data. They share the same SMs and
                memory — a modern card does both, often at the same time.`,
          code: [
            { t: '// graphics: draw calls', hw: 'vram' },
            { t: '// compute: kernel launches', hw: 'die' },
          ],
          goals: [{ text: 'Same SMs, graphics + compute', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 12 }) + topText(0, 0, 16, ['SMs'])),
              N('vram', -14, 10, vram(-14, 10, { c: 'blue' })),
              N('sm', 14, 10, sm(14, 10, { w: 6, d: 6, h: 8 })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1 }, { route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 16 — Optimization
// ==========================================================================
const optimization = {
  id: 'optimization',
  title: 'Optimization',
  blurb: 'Instruction-level parallelism and warp shuffles that squeeze out speed.',
  lessons: [
    {
      id: 'ilp',
      title: 'ILP & unrolling',
      summary: 'Many independent ops hide arithmetic latency.',
      steps: [
        {
          short: 'ILP',
          title: 'Keep the ALUs busy',
          body: `A single dependent chain stalls the <b>ALU</b> waiting on each result. Running several
                <span class="term">independent</span> accumulators (loop unrolling) gives the scheduler
                work to interleave, hiding instruction latency and raising throughput — as long as
                occupancy leaves enough warps to swap in.`,
          code: [
            { t: 'for (int j=0;j<n;j+=4) {', hw: 'sm' },
            { t: '  a0+=x[j]; a1+=x[j+1];', hw: 'die' },
            { t: '  a2+=x[j+2]; a3+=x[j+3];', hw: 'die' },
          ],
          goals: [{ text: 'Independent chains hide latency', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 10, d: 10 }) + topText(0, 0, 16, ['ALUs'])), N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 }))];
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.3 }] };
          },
        },
      ],
    },
    {
      id: 'shfl',
      title: 'Warp shuffles',
      summary: 'Exchange registers directly between lanes, no shared memory.',
      steps: [
        {
          short: 'Shfl',
          title: 'Talk across a warp for free',
          body: `<b>Warp shuffle</b> (<span class="term">__shfl</span>) lets a thread read another lane’s
                register directly — perfect for reductions without shared memory or __syncthreads(),
                cutting latency and register pressure.`,
          code: [
            { t: 'for (int o=16;o;o>>=1)', hw: 't0' },
            { t: '  v += __shfl_down_sync(0xffffffff, v, o);', hw: 't1' },
          ],
          goals: [{ text: 'Shuffle avoids shared memory', step: 0 }],
          scene: () => {
            const nodes = [];
            for (let i = 0; i < 8; i++) nodes.push(N('t' + i, -10 + i * 2.8, 0, thread(-10 + i * 2.8, 0, { c: 'green' })));
            return { nodes, flows: [{ route: ['t0', 't1', 't2', 't3'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 17 — Interconnects
// ==========================================================================
const interconnects = {
  id: 'interconnects',
  title: 'Interconnects',
  blurb: 'PCIe generations and how the GPU talks to the rest of the system.',
  lessons: [
    {
      id: 'pcie-gens',
      title: 'PCIe generations',
      summary: 'Each generation doubles per-lane bandwidth.',
      steps: [
        {
          short: 'PCIe gens',
          title: 'Gen3 → Gen4 → Gen5 → Gen6',
          body: `PCIe bandwidth doubles each generation: <b>Gen3</b> ~1 GB/s per lane, <b>Gen4</b> ~2,
                <b>Gen5</b> ~4, <b>Gen6</b> ~8 (with PAM4). A x16 Gen5 link is ~64 GB/s each way. The
                card negotiates the highest common generation with the slot.`,
          code: [
            { t: '// x16 Gen5 ≈ 64 GB/s / direction', hw: 'pcie' },
            { t: 'cudaMemcpyAsync over PCIe', hw: 'die' },
          ],
          goals: [{ text: 'Bandwidth doubles per gen', step: 0 }],
          scene: () => {
            const nodes = [N('die', 14, 0, gpu(14, 0, { c: 'green' }) + topText(14, 0, 16, ['GPU']))];
            ['Gen3', 'Gen4', 'Gen5', 'Gen6'].forEach((g, i) => nodes.push(N('pcie', -14 + i * 6, 0, box(-14 + i * 6, 0, { w: 4, d: 6, h: 3 + i, c: ['blue', 'green', 'orange', 'violet'][i] }) + topText(-14 + i * 6, 0, 3 + i, [g]))));
            return { nodes, flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
    {
      id: 'resizable-bar',
      title: 'Resizable BAR',
      summary: 'Expose the whole VRAM to the CPU in one window.',
      steps: [
        {
          short: 'ReBAR',
          title: 'One big memory window',
          body: `Normally the CPU sees VRAM through a 256 MB <b>aperture</b>. <span class="term">Resizable
                BAR</span> (part of PCIe) exposes the entire VRAM at once, so the CPU can schedule
                resources more efficiently — a small but real boost in some games and transfers.`,
          code: [
            { t: '// ReBAR: full VRAM mapped to host', hw: 'vram' },
            { t: 'host <── PCIe ──> device', hw: 'pcie' },
          ],
          goals: [{ text: 'Full VRAM visible to CPU', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, box(0, 0, { w: 10, d: 6, h: 4, c: 'yellow' }) + topText(0, 0, 4, ['PCIe'])),
              N('vram', 0, 12, vram(0, 12, { c: 'violet', h: 26 })),
              N('die', -12, 0, gpu(-12, 0, { c: 'green' })),
            ],
            flows: [{ route: ['die', 'pcie'], kind: 'msg', rate: 1 }, { route: ['pcie', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 18 — Concurrency
// ==========================================================================
const concurrency = {
  id: 'concurrency',
  title: 'Concurrency',
  blurb: 'Events, cooperative groups and grid-wide sync.',
  lessons: [
    {
      id: 'events',
      title: 'Events & timing',
      summary: 'Measure kernels precisely with CUDA events.',
      steps: [
        {
          short: 'Events',
          title: 'A GPU-side stopwatch',
          body: `<b>CUDA events</b> are markers recorded in a stream; the gap between two gives precise
                GPU time (not wall-clock, which includes launch overhead). Use them to time kernels
                and measure stream overlap instead of guessing with CPU timers.`,
          code: [
            { t: 'cudaEventRecord(start, s);', hw: 'die' },
            { t: 'kernel<<<g,b,0,s>>>(d);', hw: 'die' },
            { t: 'cudaEventRecord(stop, s);', hw: 'die' },
          ],
          goals: [{ text: 'Events time GPU work exactly', step: 0 }],
          scene: () => ({
            nodes: [N('die', 0, 0, gpu(0, 0, { c: 'green' }) + topText(0, 0, 16, ['KERNEL'])), N('sm', 12, 8, sm(12, 8, { w: 6, d: 6, h: 8 }))],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'cooperative',
      title: 'Cooperative groups',
      summary: 'Grid-wide sync when blocks must agree.',
      steps: [
        {
          short: 'Grid sync',
          title: 'Sync the whole grid, not just a block',
          body: `Normal <b>__syncthreads()</b> syncs one block. <span class="term">Cooperative groups</span>
                + <b>grid.sync()</b> let every block rendezvous — needed for algorithms that cooperate
                across the entire grid. The launch must reserve a whole SM per block (`,
          code: [
            { t: 'cg::grid_group grid = cg::this_grid();', hw: 'sm' },
            { t: 'grid.sync();   // whole-grid barrier', hw: 'die' },
          ],
          goals: [{ text: 'grid.sync() barriers all blocks', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['GRID']))];
            for (let i = 0; i < 4; i++) nodes.push(N('sm', -9 + i * 6, 12, sm(-9 + i * 6, 12, { w: 5, d: 5, h: 6 })));
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }, { route: ['die', 'sm'], kind: 'msg', rate: 1 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 19 — Deployment
// ==========================================================================
const deployment = {
  id: 'deployment',
  title: 'Deployment',
  blurb: 'MIG partitions, MPS and running many workloads on one card.',
  lessons: [
    {
      id: 'mig',
      title: 'MIG partitions',
      summary: 'Slice one A100/H100 into isolated instances.',
      steps: [
        {
          short: 'MIG',
          title: 'Hardware-level isolation',
          body: `<b>MIG</b> (Multi-Instance GPU) splits a data-centre GPU into up to 7 isolated
                instances, each with its own SMs, memory and caches — no noisy neighbours. It is
                ideal for multi-tenant inference where strong isolation matters more than peak
                utilisation.`,
          code: [
            { t: 'nvidia-smi mig -cgi 1g.5gb,2g.10gb -C', hw: 'die' },
            { t: '// each instance looks like a small GPU', hw: 'vram' },
          ],
          goals: [{ text: 'Up to 7 isolated instances', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, board(0, 0, { w: 20, d: 12 }) + topText(0, 0, 3, ['A100 / H100']))];
            for (let i = 0; i < 4; i++) nodes.push(N('vram', -9 + i * 6, 0, box(-9 + i * 6, 0, { w: 4, d: 6, h: 6, z: 3, c: ['green', 'blue', 'orange', 'violet'][i] })));
            return { nodes, flows: [] };
          },
        },
      ],
    },
    {
      id: 'mps',
      title: 'MPS',
      summary: 'Share one context with spatial concurrency.',
      steps: [
        {
          short: 'MPS',
          title: 'Concurrent kernels from many processes',
          body: `The <b>Multi-Process Service</b> (MPS) lets multiple processes share one GPU context
                with spatial concurrency — kernels from different processes run together, unlike the
                default time-sliced context switch. It raises utilisation for small kernels.`,
          code: [
            { t: 'export CUDA_MPS_PIPE_DIRECTORY=/tmp/mps', hw: 'die' },
            { t: 'nvidia-cuda-mps-control -d', hw: 'die' },
          ],
          goals: [{ text: 'MPS overlaps processes', step: 0 }],
          scene: () => ({
            nodes: [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 12 }) + topText(0, 0, 16, ['GPU'])), N('sm', -12, 10, sm(-12, 10, { w: 5, d: 5, h: 6 })), N('vram', 12, 10, sm(12, 10, { w: 5, d: 5, h: 6 }))],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }, { route: ['vram', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 20 — Data movement
// ==========================================================================
const dataMovement = {
  id: 'data-movement',
  title: 'Data Movement',
  blurb: 'GPUDirect, zero-copy and RDMA — avoid the CPU round-trip.',
  lessons: [
    {
      id: 'gpudirect',
      title: 'GPUDirect',
      summary: 'NIC/storage DMA straight to VRAM, skipping the CPU.',
      steps: [
        {
          short: 'GPUDirect',
          title: 'Peer-to-peer, no host bounce',
          body: `<b>GPUDirect</b> (P2P, Storage, RDMA) lets a NIC or SSD write directly into GPU
                memory over PCIe/NVLink, bypassing a copy through host RAM. This slashes latency for
                multi-GPU and storage-heavy workloads like checkpointing and distributed training.`,
          code: [
            { t: '// NIC -> VRAM directly (GPUDirect RDMA)', hw: 'vram' },
            { t: 'cudaMemcpyPeerAsync between GPUs', hw: 'die' },
          ],
          goals: [{ text: 'Skip the host bounce', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'violet' })),
              N('pcie', -12, 0, box(-12, 0, { w: 5, d: 6, h: 4, c: 'yellow' }) + topText(-12, 0, 4, ['NIC'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' })),
            ],
            flows: [{ route: ['pcie', 'vram'], kind: 'write', rate: 1.2 }, { route: ['vram', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'zero-copy',
      title: 'Zero-copy',
      summary: 'Mapped host memory the GPU reads in place.',
      steps: [
        {
          short: 'Zero-copy',
          title: 'No explicit copy at all',
          body: `With <b>zero-copy</b> (mapped pinned host memory), the GPU reads host RAM directly over
                PCIe — no cudaMemcpy. It is great for tiny, one-shot transfers but slow for bulk data
                because every access pays PCIe latency; use it sparingly.`,
          code: [
            { t: 'cudaHostAlloc(&h, n, cudaHostAllocMapped);', hw: 'pcie' },
            { t: 'kernel reads h directly  // zero-copy', hw: 'die' },
          ],
          goals: [{ text: 'Mapped host memory, no copy', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, box(0, 0, { w: 10, d: 6, h: 4, c: 'yellow' }) + topText(0, 0, 4, ['HOST MEM'])),
              N('die', 0, 12, gpu(0, 12, { c: 'green' }) + topText(0, 12, 16, ['KERNEL'])),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 21 — Power & thermals
// ==========================================================================
const powerThermal = {
  id: 'power-thermal',
  title: 'Power & Thermals',
  blurb: 'Power limits, transient spikes and the thermal envelope.',
  lessons: [
    {
      id: 'power-limit',
      title: 'Power limit',
      summary: 'The board caps clocks to stay inside a wattage budget.',
      steps: [
        {
          short: 'Power cap',
          title: 'A hard ceiling on watts',
          body: `Every card has a <b>power limit</b> (e.g. 320 W). When draw hits it, <b>GPU Boost</b>
                trims clocks to stay under. Raising the limit (if the cooler allows) raises sustained
                clocks; lowering it trades performance for efficiency and quieter fans.`,
          code: [
            { t: 'nvidia-smi -pl 300   # set 300 W limit', hw: 'die' },
            { t: '// clocks adapt to stay under the cap', hw: 'vrm' },
          ],
          goals: [{ text: 'Clocks capped by wattage', step: 0 }],
          scene: () => ({
            nodes: [
              N('vrm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 6, c: 'orange' }) + topText(-12, 0, 6, ['POWER'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['DIE'])),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'transients',
      title: 'Transient spikes',
      summary: 'Microsecond power spikes can trip PSU protection.',
      steps: [
        {
          short: 'Spikes',
          title: 'Fast, brief, and dangerous',
          body: `Modern GPUs draw <span class="term">transient</span> spikes far above the average for
                microseconds. A weak or ageing PSU can trip its over-current protection and shut down.
                Quality PSUs and 12VHPWR with sense pins handle these spikes safely.`,
          code: [
            { t: '// avg 320 W, transient up to ~1.8x', hw: 'die' },
            { t: '// 12VHPWR sense pins detect seating', hw: 'pcie' },
          ],
          goals: [{ text: 'Spikes ≫ average draw', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'red' }) + topText(0, 0, 16, ['DIE'])),
              N('pcie', 0, 12, box(0, 12, { w: 10, d: 6, h: 4, c: 'yellow' }) + topText(0, 12, 4, ['12VHPWR'])),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'poison', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 22 — Testing & verification
// ==========================================================================
const testing = {
  id: 'testing',
  title: 'Testing',
  blurb: 'Correctness checks, determinism and stress tests for kernels.',
  lessons: [
    {
      id: 'correctness',
      title: 'Correctness checks',
      summary: 'Compare GPU output against a CPU reference.',
      steps: [
        {
          short: 'Reference',
          title: 'Trust, but verify',
          body: `The simplest test: compute the same result on the <b>CPU</b> and the <b>GPU</b> and
                compare within a tolerance. Because floating-point add order differs, compare with a
                relative epsilon, not exact equality — a classic source of false failures.`,
          code: [
            { t: 'cpu_ref(...); kernel<<<g,b>>>(d);', hw: 'die' },
            { t: 'assert(fabs(gpu-cpu) < eps*max);', hw: 'vram' },
          ],
          goals: [{ text: 'Compare with a tolerance', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, gpu(-12, 0, { c: 'green' }) + topText(-12, 0, 16, ['GPU'])),
              N('vram', 12, 0, gpu(12, 0, { c: 'blue' }) + topText(12, 0, 16, ['CPU REF'])),
            ],
            flows: [{ route: ['die', 'vram'], kind: 'msg', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'stress',
      title: 'Stress & soak',
      summary: 'Run under load to catch thermal and memory errors.',
      steps: [
        {
          short: 'Soak',
          title: 'Hours under full load',
          body: `A <b>soak test</b> runs the card at full tilt for hours while logging temperature,
                clock and error counters. It surfaces memory faults, unstable overclocks and cooler
                problems that a quick run never shows.`,
          code: [
            { t: 'gpu-burn 3600   # 1 h full-load soak', hw: 'die' },
            { t: 'nvidia-smi -q -d TEMPERATURE,ECC', hw: 'vram' },
          ],
          goals: [{ text: 'Log temp + ECC over hours', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'red' }) + topText(0, 0, 16, ['LOAD'])),
              N('vram', 12, 10, vram(12, 10, { c: 'orange' })),
              N('sm', -12, 10, sm(-12, 10, { w: 6, d: 6, h: 8 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1.3 }, { route: ['die', 'vram'], kind: 'mine', rate: 0.9 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 23 — Emerging hardware
// ==========================================================================
const emerging = {
  id: 'emerging',
  title: 'Emerging HW',
  blurb: 'Chiplets, HBM3e and the road beyond monolithic dies.',
  lessons: [
    {
      id: 'chiplets',
      title: 'Chiplets',
      summary: 'Many small dies beat one giant reticle-limited die.',
      steps: [
        {
          short: 'Chiplets',
          title: 'Break the reticle limit',
          body: `Lithography caps a die at ~<b>858 mm²</b> (the reticle limit). <span class="term">Chiplets</span>
                split a big GPU into smaller dies joined by a fast <b>interposer</b> (e.g. Infinity
                Fabric), improving yield and scaling — the direction AMD and Intel are taking.`,
          code: [
            { t: '// two compute chiplets + I/O die', hw: 'die' },
            { t: '// linked by an interposer', hw: 'pcie' },
          ],
          goals: [{ text: 'Small dies, high yield', step: 0 }],
          scene: () => {
            const nodes = [N('pcie', 0, 0, board(0, 0, { w: 22, d: 12 }) + topText(0, 0, 3, ['INTERPOSER']))];
            nodes.push(N('die', -7, 0, gpu(-7, 0, { c: 'green', w: 6, d: 8, h: 5, z: 3 })));
            nodes.push(N('die', 7, 0, gpu(7, 0, { c: 'blue', w: 6, d: 8, h: 5, z: 3 })));
            return { nodes, flows: [{ route: ['die', 'pcie'], kind: 'msg', rate: 1 }, { route: ['pcie', 'die'], kind: 'msg', rate: 1 }] };
          },
        },
      ],
    },
    {
      id: 'hbm3e',
      title: 'HBM3e & stacks',
      summary: 'Stacked DRAM with a silicon interposer for huge bandwidth.',
      steps: [
        {
          short: 'HBM',
          title: 'Stack DRAM, widen the bus',
          body: `<b>HBM</b> stacks DRAM dies vertically with through-silicon vias and sits beside the
                GPU on an interposer, giving a 1024-bit+ bus at low power. <b>HBM3e</b> pushes ~1.2 TB/s
                per stack — why AI accelerators pair big GPUs with HBM rather than GDDR.`,
          code: [
            { t: '// HBM3e: ~1.2 TB/s per stack', hw: 'vram' },
            { t: 'wide, low-power bus to the die', hw: 'die' },
          ],
          goals: [{ text: 'Stacked DRAM, 1024-bit bus', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 10, d: 8 }) + topText(0, 0, 16, ['GPU']))];
            for (let i = 0; i < 3; i++) nodes.push(N('vram', 14, -6 + i * 6, cylinder(14, -6 + i * 6, { r: 2.6, h: 10 + i * 2, c: 'violet' })));
            return { nodes, flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1.2 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 24 — Portable APIs
// ==========================================================================
const portable = {
  id: 'portable',
  title: 'Portable APIs',
  blurb: 'OpenCL, SYCL and WebGPU — one kernel, many vendors.',
  lessons: [
    {
      id: 'opencl',
      title: 'OpenCL',
      summary: 'The vendor-neutral compute standard.',
      steps: [
        {
          short: 'OpenCL',
          title: 'Write once, run on any GPU',
          body: `<b>OpenCL</b> is an open standard for heterogeneous compute: the same C-like kernel
                runs on NVIDIA, AMD, Intel or even a CPU. It exposes the same ideas as CUDA —
                work-items (threads), work-groups (blocks), and memory spaces — under neutral names.`,
          code: [
            { t: '__kernel void add(__global float* c)', hw: 'die' },
            { t: '  { c[i] = a[i] + b[i]; }', hw: 'sm' },
          ],
          goals: [{ text: 'Neutral: any vendor GPU', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['OPENCL'])),
              N('sm', -12, 10, sm(-12, 10, { w: 5, d: 5, h: 6 })),
              N('vram', 12, 10, vram(12, 10, { c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1 }, { route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'webgpu',
      title: 'WebGPU',
      summary: 'GPU compute and graphics in the browser.',
      steps: [
        {
          short: 'WebGPU',
          title: 'The GPU, from JavaScript',
          body: `<b>WebGPU</b> brings modern GPU access to the browser with compute and render
                pipelines in WGSL. It is the web cousin of Vulkan — the same hardware you have been
                studying, programmable from a web page, and the tech behind this very course's 3D kit.`,
          code: [
            { t: '// WGSL compute shader', hw: 'die' },
            { t: '@compute @workgroup_size(64)', hw: 'sm' },
          ],
          goals: [{ text: 'GPU from the browser', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'blue', w: 12, d: 10 }) + topText(0, 0, 16, ['WEBGPU'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 25 — Observability
// ==========================================================================
const observability = {
  id: 'observability',
  title: 'Observability',
  blurb: 'DCGM, utilization and the metrics that reveal a struggling GPU.',
  lessons: [
    {
      id: 'dcgm',
      title: 'DCGM & metrics',
      summary: 'Monitor utilization, memory, temp and power in real time.',
      steps: [
        {
          short: 'DCGM',
          title: 'The dashboard for your GPU',
          body: `<b>DCGM</b> (Data Center GPU Manager) exports metrics — SM utilization, memory
                bandwidth, temperature, power, ECC errors — to Prometheus/Grafana. Watch for
                <b>low utilization + high memory</b> (memory-bound) or <b>thermal throttling</b>
                (clock drops) to diagnose a slow card.`,
          code: [
            { t: 'dcgmi dmon -e 1001,1002,1004', hw: 'die' },
            { t: 'nvidia-smi dmon   # quick view', hw: 'vram' },
          ],
          goals: [{ text: 'Utilization, temp, power, ECC', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green' }) + topText(0, 0, 16, ['GPU'])),
              N('vram', 12, 8, vram(12, 8, { c: 'orange' })),
              N('sm', -12, 8, sm(-12, 8, { w: 5, d: 5, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }, { route: ['vram', 'die'], kind: 'write', rate: 0.9 }],
          }),
        },
      ],
    },
    {
      id: 'throttle',
      title: 'Throttling',
      summary: 'Why a hot card quietly slows itself down.',
      steps: [
        {
          short: 'Throttle',
          title: 'Protecting itself',
          body: `When the die nears its <b>thermal limit</b> (~83–90 °C) or power/voltage limit, the card
                <span class="term">throttles</span> — cutting clocks to protect itself. nvidia-smi -q
                -d PERFORMANCE lists the active throttle reasons; fixing cooling or power lifts them.`,
          code: [
            { t: 'nvidia-smi -q -d PERFORMANCE | grep -i throttle', hw: 'die' },
            { t: '// SW Power Cap / HW Thermal Slowdown', hw: 'vrm' },
          ],
          goals: [{ text: 'Throttle reasons explain slow clocks', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'red' }) + topText(0, 0, 16, ['HOT'])),
              N('vrm', -12, 10, box(-12, 10, { w: 4, d: 4, h: 6, c: 'orange' })),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'poison', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 26 — Real-time & latency
// ==========================================================================
const realtime = {
  id: 'realtime',
  title: 'Real-time',
  blurb: 'Frame budgets, latency pipelines and deterministic work.',
  lessons: [
    {
      id: 'frame-budget',
      title: 'Frame budget',
      summary: '16.6 ms at 60 Hz, 6.9 ms at 144 Hz — spend it wisely.',
      steps: [
        {
          short: 'Budget',
          title: 'Every millisecond counts',
          body: `A real-time frame has a hard <b>budget</b>: 16.6 ms at 60 fps, 6.9 ms at 144 fps. All
                GPU work — geometry, shading, post — must fit. Exceed it and you drop frames; the
                fix is to profile per-pass and cut or downscale the costliest stage.`,
          code: [
            { t: '// 60 fps -> 16.6 ms total GPU time', hw: 'die' },
            { t: 'pass: shadow | gbuffer | shade', hw: 'sm' },
          ],
          goals: [{ text: 'Fit all passes in the budget', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['FRAME'])),
              N('sm', -12, 10, sm(-12, 10, { w: 5, d: 5, h: 6 })),
              N('vram', 12, 10, vram(12, 10, { c: 'blue' })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.3 }, { route: ['vram', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'latency',
      title: 'Latency pipeline',
      summary: 'Click-to-photon: input, CPU, GPU, display.',
      steps: [
        {
          short: 'Latency',
          title: 'From click to photon',
          body: `<b>Click-to-photon</b> latency spans input → CPU simulation → GPU render → scanout. Each
                stage adds delay; buffering (double/triple) smooths throughput but adds latency. Low-latency
                modes reduce queued frames at the cost of occasional stutter.`,
          code: [
            { t: 'input -> cpu -> gpu -> scanout', hw: 'pcie' },
            { t: '// fewer buffers = lower latency', hw: 'die' },
          ],
          goals: [{ text: 'Cut queued frames', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', -14, 0, box(-14, 0, { w: 4, d: 5, h: 5, c: 'yellow' }) + topText(-14, 0, 5, ['CPU'])),
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 6, d: 6 }) + topText(0, 0, 14, ['GPU'])),
              N('vram', 14, 0, box(14, 0, { w: 4, d: 5, h: 5, c: 'blue' }) + topText(14, 0, 5, ['DISPLAY'])),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1.2 }, { route: ['die', 'vram'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 27 — Security & isolation
// ==========================================================================
const security = {
  id: 'security',
  title: 'Security',
  blurb: 'Confidential computing, context isolation and secure DMA.',
  lessons: [
    {
      id: 'confidential',
      title: 'Confidential computing',
      summary: 'Encrypt GPU memory so even the host can’t read it.',
      steps: [
        {
          short: 'Confidential',
          title: 'Encrypted, in use',
          body: `<b>Confidential</b> modes (e.g. H100 CC) encrypt VRAM and isolate the GPU from the
                host CPU, so a compromised host cannot read your model or data. Keys live in the
                GPU’s secure enclave; the CPU only sees ciphertext crossing PCIe.`,
          code: [
            { t: '// VRAM encrypted, host sees ciphertext', hw: 'vram' },
            { t: 'GPU attests its confidential mode', hw: 'die' },
          ],
          goals: [{ text: 'Host cannot read VRAM', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'violet' })),
              N('die', 0, 12, gpu(0, 12, { c: 'green' }) + topText(0, 12, 16, ['SECURE'])),
              N('pcie', -14, 6, box(-14, 6, { w: 4, d: 4, h: 4, c: 'red' })),
            ],
            flows: [{ route: ['die', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'context-iso',
      title: 'Context isolation',
      summary: 'Processes and MIG instances can’t snoop each other.',
      steps: [
        {
          short: 'Isolation',
          title: 'No cross-talk',
          body: `The GPU <b>MMU</b> and <b>MIG</b> partitions give each process or instance its own
                isolated address space and resources. One workload cannot read another’s memory or
                steal its SMs — the hardware enforces the boundary, not just the driver.`,
          code: [
            { t: '// per-context page tables', hw: 'die' },
            { t: '// MIG: separate SMs + memory', hw: 'vram' },
          ],
          goals: [{ text: 'Hardware-enforced boundaries', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, board(0, 0, { w: 20, d: 12 }) + topText(0, 0, 3, ['GPU'])),
              N('vram', -8, 0, box(-8, 0, { w: 6, d: 6, h: 6, z: 3, c: 'blue' })),
              N('sm', 8, 0, box(8, 0, { w: 6, d: 6, h: 6, z: 3, c: 'green' })),
            ],
            flows: [],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 28 — Compilation & toolchain
// ==========================================================================
const toolchain = {
  id: 'toolchain',
  title: 'Toolchain',
  blurb: 'nvcc, PTX, SASS and how source becomes GPU machine code.',
  lessons: [
    {
      id: 'ptx-sass',
      title: 'PTX & SASS',
      summary: 'Virtual assembly, then real machine code.',
      steps: [
        {
          short: 'PTX/SASS',
          title: 'Two layers of assembly',
          body: `nvcc compiles C++ to <b>PTX</b> (a stable virtual ISA) and <b>SASS</b> (the real
                machine code for a specific SM). The driver JIT-compiles PTX to SASS at load if no
                matching binary exists. Reading SASS (cuobjdump) shows what the hardware actually runs.`,
          code: [
            { t: 'nvcc -arch=sm_90 app.cu', hw: 'die' },
            { t: 'cuobjdump -sass app   # real ISA', hw: 'sm' },
          ],
          goals: [{ text: 'PTX → JIT → SASS', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['SASS'])),
              N('sm', -12, 10, sm(-12, 10, { w: 5, d: 5, h: 6 })),
              N('vram', 12, 10, box(12, 10, { w: 4, d: 4, h: 5, c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'msg', rate: 1 }, { route: ['die', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'nvcc',
      title: 'nvcc & CMake',
      summary: 'Building and linking CUDA into a normal project.',
      steps: [
        {
          short: 'Build',
          title: 'Integrating CUDA builds',
          body: `nvcc drives the host compiler and the device compiler. In CMake, enable the CUDA
                language, set CMAKE_CUDA_ARCHITECTURES to your target SM, and link cudart. The
                separable compilation model lets device code call across files.`,
          code: [
            { t: 'cmake: enable_language(CUDA)', hw: 'die' },
            { t: 'set(CMAKE_CUDA_ARCHITECTURES 90)', hw: 'sm' },
          ],
          goals: [{ text: 'CMake + nvcc + cudart', step: 0 }],
          scene: () => ({
            nodes: [N('die', 0, 0, gpu(0, 0, { c: 'blue', w: 12, d: 10 }) + topText(0, 0, 16, ['BUILD'])), N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 }))],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 29 — Performance modeling
// ==========================================================================
const modeling = {
  id: 'modeling',
  title: 'Modeling',
  blurb: 'Estimate a kernel’s time before you run it.',
  lessons: [
    {
      id: 'time-model',
      title: 'Time model',
      summary: 'max(compute, memory) plus launch overhead.',
      steps: [
        {
          short: 'Estimate',
          title: 'Back-of-envelope timing',
          body: `Estimate a kernel as <b>time ≈ max(FLOPs/peak-FLOPS, bytes/bandwidth)</b> + overhead.
                Whichever term is larger is your bottleneck; if they are close you are balanced. This
                predicts whether an optimization can even help before you write it.`,
          code: [
            { t: 't = max(flops/PF, bytes/BW) + launch', hw: 'die' },
            { t: '// larger term = the bottleneck', hw: 'vram' },
          ],
          goals: [{ text: 'Predict the bottleneck', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -10, 0, gpu(-10, 0, { c: 'green' }) + topText(-10, 0, 16, ['FLOPs'])),
              N('vram', 10, 0, vram(10, 0, { c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'occupancy-model',
      title: 'Occupancy math',
      summary: 'Warps per SM from registers and shared memory.',
      steps: [
        {
          short: 'Occupancy',
          title: 'Do the limits divide?',
          body: `Occupancy = resident warps / max warps per SM. The limit is the <b>minimum</b> of the
                register, shared-memory, block-count and thread limits. Compute each, take the
                smallest — that is the resource capping you, and the one to reduce.`,
          code: [
            { t: 'occ = min(regs, smem, blocks, threads)', hw: 'sm' },
            { t: '// reduce the smallest to raise it', hw: 'die' },
          ],
          goals: [{ text: 'Smallest limit caps occupancy', step: 0 }],
          scene: () => ({
            nodes: [N('sm', 0, 0, sm(0, 0, { w: 12, d: 12, h: 8 }) + topText(0, 0, 8, ['SM'])), N('die', 0, 12, box(0, 12, { w: 8, d: 6, h: 5, c: 'green' }))],
            flows: [{ route: ['die', 'sm'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 30 — Distributed training
// ==========================================================================
const distributed = {
  id: 'distributed',
  title: 'Distributed',
  blurb: 'Data/tensor/pipeline parallel and the collectives that sync them.',
  lessons: [
    {
      id: 'data-parallel',
      title: 'Data parallel',
      summary: 'Replicate the model, split the batch, average gradients.',
      steps: [
        {
          short: 'Data parallel',
          title: 'Same model, many shards of data',
          body: `In <b>data parallelism</b> every GPU holds a full copy of the model and processes a
                slice of the batch. Gradients are <b>all-reduced</b> (averaged) across GPUs each step.
                It scales throughput almost linearly until the model no longer fits one card.`,
          code: [
            { t: 'all_reduce(grads) / world_size', hw: 'g0' },
            { t: '// every GPU applies the same averaged grad', hw: 'g1' },
          ],
          goals: [{ text: 'All-reduce averages gradients', step: 0 }],
          scene: () => ({
            nodes: [
              N('g0', -12, 0, gpu(-12, 0, { c: 'green' }) + topText(-12, 0, 16, ['GPU 0'])),
              N('g1', 0, 0, gpu(0, 0, { c: 'blue' }) + topText(0, 0, 16, ['GPU 1'])),
              N('g2', 12, 0, gpu(12, 0, { c: 'yellow' }) + topText(12, 0, 16, ['GPU 2'])),
            ],
            flows: [{ route: ['g0', 'g1'], kind: 'msg', rate: 1.2 }, { route: ['g1', 'g2'], kind: 'msg', rate: 1.2 }, { route: ['g2', 'g0'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'tensor-parallel',
      title: 'Tensor parallel',
      summary: 'Split each layer’s matrices across GPUs.',
      steps: [
        {
          short: 'Tensor parallel',
          title: 'One layer, many cards',
          body: `<b>Tensor parallelism</b> splits individual weight matrices across GPUs, so each card
                computes part of every layer and they <b>all-reduce</b> partial results. It is essential
                when even one layer is too big for a single card’s memory.`,
          code: [
            { t: '// column-split A, row-split B', hw: 'g0' },
            { t: 'partial = A_i * B_i; all_reduce(sum)', hw: 'g1' },
          ],
          goals: [{ text: 'Split matrices, reduce partials', step: 0 }],
          scene: () => ({
            nodes: [
              N('g0', -10, 0, gpu(-10, 0, { c: 'green', w: 6, d: 8 }) + topText(-10, 0, 16, ['A_i'])),
              N('g1', 10, 0, gpu(10, 0, { c: 'blue', w: 6, d: 8 }) + topText(10, 0, 16, ['B_i'])),
              N('vram', 0, 12, box(0, 12, { w: 10, d: 6, h: 5, c: 'violet' }) + topText(0, 12, 5, ['ALL-REDUCE'])),
            ],
            flows: [{ route: ['g0', 'vram'], kind: 'msg', rate: 1 }, { route: ['g1', 'vram'], kind: 'msg', rate: 1 }, { route: ['vram', 'g0'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 31 — Inference serving
// ==========================================================================
const serving = {
  id: 'serving',
  title: 'Inference',
  blurb: 'Batching, KV cache and the latency/throughput trade-off.',
  lessons: [
    {
      id: 'batching',
      title: 'Batching',
      summary: 'Group requests to fill the GPU and raise throughput.',
      steps: [
        {
          short: 'Batching',
          title: 'Utilise the whole GPU',
          body: `A single inference barely uses the GPU. <b>Batching</b> stacks many requests into one
                kernel launch, amortising overhead and raising throughput — at the cost of a little
                latency while the batch fills. Dynamic batching adapts the group size to load.`,
          code: [
            { t: '// stack N prompts into one tensor', hw: 'die' },
            { t: 'kernel runs batch of N in parallel', hw: 'sm' },
          ],
          goals: [{ text: 'Bigger batch = higher throughput', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['BATCH'])), ];
            for (let i = 0; i < 4; i++) nodes.push(N('sm', -9 + i * 6, 12, sm(-9 + i * 6, 12, { w: 4, d: 4, h: 5 })));
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
    {
      id: 'kv-cache',
      title: 'KV cache',
      summary: 'Reuse attention keys/values across generated tokens.',
      steps: [
        {
          short: 'KV cache',
          title: 'Don’t recompute the past',
          body: `Autoregressive generation recomputes attention over the whole prefix each token. The
                <span class="term">KV cache</span> stores keys/values so each new token only computes
                against cached history — trading VRAM for a huge speed-up. It is the single most
                important optimisation in LLM serving.`,
          code: [
            { t: 'k, v = cache.get(past_len)', hw: 'vram' },
            { t: 'cache.append(new_k, new_v)', hw: 'vram' },
          ],
          goals: [{ text: 'Cache keys/values in VRAM', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'violet', h: 28 })),
              N('die', 0, 12, gpu(0, 12, { c: 'green' }) + topText(0, 12, 16, ['ATTENTION'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 32 — Quantization
// ==========================================================================
const quantization = {
  id: 'quantization',
  title: 'Quantization',
  blurb: 'Store and compute in fewer bits to shrink models and speed them up.',
  lessons: [
    {
      id: 'int8',
      title: 'INT8 inference',
      summary: '8-bit weights/activations with per-tensor scales.',
      steps: [
        {
          short: 'INT8',
          title: 'A quarter of the memory',
          body: `Quantizing weights and activations to <b>INT8</b> cuts memory 4× vs FP32 and uses
                fast integer tensor cores. A per-tensor <b>scale</b> maps the float range to [-127,127];
                accuracy holds if you calibrate the scale on representative data.`,
          code: [
            { t: 'q = round(x / scale);  // int8', hw: 'vram' },
            { t: 'dp4a / imma on tensor cores', hw: 'tc' },
          ],
          goals: [{ text: '4× smaller, integer math', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'violet' })),
              N('tc', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['IMMA'])),
            ],
            flows: [{ route: ['vram', 'tc'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
    {
      id: 'fp8',
      title: 'FP8 training',
      summary: '8-bit floats with wide range for gradients.',
      steps: [
        {
          short: 'FP8',
          title: 'Range where it matters',
          body: `FP8 (E4M3/E5M2) keeps a floating exponent, so it handles the wide dynamic range of
                gradients better than INT8. Hopper+ tensor cores run FP8 at ~2× FP16, making FP8 the
                default for large-model training on modern hardware.`,
          code: [
            { t: 'x_fp8 = to_fp8(x);  // E4M3', hw: 'vram' },
            { t: 'mma_fp8 on Hopper tensor cores', hw: 'tc' },
          ],
          goals: [{ text: 'FP8 ≈ 2× FP16 on Hopper', step: 0 }],
          scene: () => ({
            nodes: [
              N('tc', 0, 0, gpu(0, 0, { c: 'orange', w: 12, d: 10 }) + topText(0, 0, 16, ['FP8 TC'])),
              N('vram', 0, 12, vram(0, 12, { c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'tc'], kind: 'write', rate: 1.4 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 33 — Memory pools
// ==========================================================================
const pools = {
  id: 'pools',
  title: 'Memory Pools',
  blurb: 'Reuse allocations and avoid the cudaMalloc bottleneck.',
  lessons: [
    {
      id: 'pool',
      title: 'Memory pools',
      summary: 'Allocate once, reuse forever.',
      steps: [
        {
          short: 'Pool',
          title: 'Stop calling cudaMalloc',
          body: `cudaMalloc/cudaFree synchronise the device and are slow. A <b>memory pool</b> grabs a
                big block once and hands out sub-allocations, so per-iteration allocation is nearly
                free — critical in tight loops and inference servers.`,
          code: [
            { t: 'cudaMallocAsync(&p, n, stream);', hw: 'vram' },
            { t: '// reuse p across iterations', hw: 'die' },
          ],
          goals: [{ text: 'Allocate once, reuse', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'violet', h: 28 })),
              N('die', 0, 12, gpu(0, 12, { c: 'green' }) + topText(0, 12, 16, ['KERNEL'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'fragmentation',
      title: 'Fragmentation',
      summary: 'Why “free” memory can still fail to allocate.',
      steps: [
        {
          short: 'Fragmentation',
          title: 'Free but not contiguous',
          body: `Even with free bytes, VRAM can be <span class="term">fragmented</span> so no single
                block is large enough. Pools and stream-ordered allocation reduce fragmentation;
                reserving a big arena up front avoids the problem entirely.`,
          code: [
            { t: '// free total > request, but no block', hw: 'vram' },
            { t: 'pool avoids fragmentation', hw: 'die' },
          ],
          goals: [{ text: 'Free ≠ allocatable', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, box(0, 0, { w: 14, d: 8, h: 6, c: 'red' }) + topText(0, 0, 6, ['FRAGMENTED'])),
              N('die', 12, 10, gpu(12, 10, { c: 'green' })),
            ],
            flows: [{ route: ['die', 'vram'], kind: 'poison', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 34 — Render techniques
// ==========================================================================
const renderTech = {
  id: 'render-tech',
  title: 'Render Tech',
  blurb: 'Deferred shading, bindless and the modern frame.',
  lessons: [
    {
      id: 'deferred',
      title: 'Deferred shading',
      summary: 'Write G-buffer first, light once per pixel.',
      steps: [
        {
          short: 'Deferred',
          title: 'Decouple geometry from lighting',
          body: `In <b>deferred</b> rendering, a geometry pass writes a <b>G-buffer</b> (normal,
                depth, albedo); a lighting pass then shades each pixel once, however many lights
                there are. It scales to thousands of lights but uses more VRAM bandwidth.`,
          code: [
            { t: 'pass1: gbuf = {normal, albedo, depth}', hw: 'vram' },
            { t: 'pass2: shade(gbuf, lights)', hw: 'sm' },
          ],
          goals: [{ text: 'Shade once per pixel', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, box(0, 0, { w: 14, d: 8, h: 6, c: 'violet' }) + topText(0, 0, 6, ['G-BUFFER'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 }) + topText(0, 12, 6, ['LIGHT'])),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.1 }, { route: ['sm', 'vram'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'bindless',
      title: 'Bindless resources',
      summary: 'Index textures/buffers by id, no rebinding.',
      steps: [
        {
          short: 'Bindless',
          title: 'One descriptor heap',
          body: `Traditional APIs rebind a texture per draw. <b>Bindless</b> puts all resources in a big
                descriptor heap and shaders index them by integer id — fewer driver calls, CPU
                overhead drops, and the GPU stays fed.`,
          code: [
            { t: 'tex = heap[id];  // bindless index', hw: 'vram' },
            { t: 'sample(tex, uv)', hw: 'sm' },
          ],
          goals: [{ text: 'Index resources, skip rebinding', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'blue' })),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 35 — Color & output
// ==========================================================================
const colorOutput = {
  id: 'color-output',
  title: 'Color & Output',
  blurb: 'Gamma, HDR, tone mapping and getting pixels to the display.',
  lessons: [
    {
      id: 'gamma',
      title: 'Gamma & linear',
      summary: 'Light adds in linear space, displays in sRGB.',
      steps: [
        {
          short: 'Gamma',
          title: 'Do the math in the right space',
          body: `Lighting is physically correct in <b>linear</b> space, but monitors are <b>sRGB</b>
                (gamma ~2.2). Convert textures to linear on read, light, then encode back to sRGB —
                skipping this makes lighting look wrong and washed out.`,
          code: [
            { t: 'lin = srgb_to_linear(tex);', hw: 'vram' },
            { t: 'out = linear_to_srgb(lin);', hw: 'sm' },
          ],
          goals: [{ text: 'Linear light, sRGB display', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 5, d: 5, h: 6, c: 'blue' }) + topText(-12, 0, 6, ['sRGB'])),
              N('sm', 12, 0, box(12, 0, { w: 5, d: 5, h: 6, c: 'green' }) + topText(12, 0, 6, ['LINEAR'])),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'tonemap',
      title: 'HDR & tone mapping',
      summary: 'Compress a huge range into 8-bit output.',
      steps: [
        {
          short: 'Tone map',
          title: 'Fit HDR into a screen',
          body: `An <b>HDR</b> pipeline keeps colour in a wide range (values > 1). <b>Tone mapping</b>
                compresses that into the display’s 0–1 range with a curve (ACES, Reinhard), preserving
                highlight detail that plain clipping would lose.`,
          code: [
            { t: 'hdr = render();  // values > 1', hw: 'vram' },
            { t: 'ldr = aces(hdr);   // tone map', hw: 'sm' },
          ],
          goals: [{ text: 'Compress HDR to LDR', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 5, d: 5, h: 6, c: 'orange' }) + topText(-12, 0, 6, ['HDR'])),
              N('sm', 12, 0, box(12, 0, { w: 5, d: 5, h: 6, c: 'green' }) + topText(12, 0, 6, ['LDR'])),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 36 — Async & copy engines
// ==========================================================================
const asyncCopy = {
  id: 'async-copy',
  title: 'Async Copy',
  blurb: 'DMA engines, double buffering and cp.async.',
  lessons: [
    {
      id: 'copy-engine',
      title: 'Copy engines',
      summary: 'A dedicated DMA engine moves data off the SMs.',
      steps: [
        {
          short: 'DMA',
          title: 'Transfers without stealing SM time',
          body: `Modern GPUs have dedicated <b>copy engines</b> that move data over PCIe/NVLink
                independently of the SMs, so a memcpy and a kernel can run at full speed at once.
                Async APIs let you queue the copy and overlap it with compute.`,
          code: [
            { t: 'cudaMemcpyAsync(d, h, n, H2D, s);', hw: 'pcie' },
            { t: 'kernel<<<g,b,0,s2>>>(d);  // overlap', hw: 'die' },
          ],
          goals: [{ text: 'Copy engine ≠ SM work', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', -12, 0, box(-12, 0, { w: 6, d: 6, h: 4, c: 'yellow' }) + topText(-12, 0, 4, ['DMA'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['SM'])),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'cp-async',
      title: 'cp.async',
      summary: 'Load the next tile while computing the current one.',
      steps: [
        {
          short: 'Double buffer',
          title: 'Prefetch with two buffers',
          body: `Ampere’s <span class="term">cp.async</span> copies global to shared memory without
                occupying registers. With <b>double buffering</b>, the kernel computes tile N from
                shared while cp.async prefetches tile N+1 — hiding memory latency entirely.`,
          code: [
            { t: 'cp.async: gbuf[N+1] -> sbuf[next]', hw: 's1' },
            { t: 'compute(sbuf[cur]);  // overlap', hw: 'sm' },
          ],
          goals: [{ text: 'Prefetch the next tile', step: 0 }],
          scene: () => ({
            nodes: [
              N('s1', 0, 0, box(0, 0, { w: 12, d: 8, h: 5, c: 'yellow' }) + topText(0, 0, 5, ['SMEM x2'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
              N('vram', -14, 0, vram(-14, 0, { c: 'violet' })),
            ],
            flows: [{ route: ['vram', 's1'], kind: 'write', rate: 1 }, { route: ['s1', 'sm'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 37 — Error handling
// ==========================================================================
const errors = {
  id: 'errors',
  title: 'Errors',
  blurb: 'cudaGetLastError, sticky errors and recovery.',
  lessons: [
    {
      id: 'last-error',
      title: 'Error codes',
      summary: 'Always check the return of every CUDA call.',
      steps: [
        {
          short: 'Check',
          title: 'Silent failures are the worst',
          body: `CUDA calls return an error <b>code</b>; kernels are asynchronous, so a launch “succeeds”
                and the fault surfaces later. Wrap calls in a macro that checks the code and prints
                cudaGetErrorString — an unchecked error becomes a sticky, confusing failure.`,
          code: [
            { t: 'CK(cudaMalloc(&d, n));', hw: 'die' },
            { t: 'CK(cudaGetLastError());', hw: 'sm' },
          ],
          goals: [{ text: 'Check every call', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -10, 0, gpu(-10, 0, { c: 'red' }) + topText(-10, 0, 16, ['ERR'])),
              N('sm', 10, 0, sm(10, 0, { w: 6, d: 6, h: 8 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'poison', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'sticky',
      title: 'Sticky errors',
      summary: 'One fault poisons the whole context until reset.',
      steps: [
        {
          short: 'Sticky',
          title: 'A context-wide poison',
          body: `Some errors (illegal memory access, assert) are <span class="term">sticky</span>: the
                CUDA context is corrupted and every later call fails until the process restarts. That
                is why the first error is the real one — fix it, don’t chase the cascade.`,
          code: [
            { t: '// illegal address -> sticky', hw: 'vram' },
            { t: '// all later calls fail; restart', hw: 'die' },
          ],
          goals: [{ text: 'First error is the root cause', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'red' })),
              N('die', 12, 0, gpu(12, 0, { c: 'blue' }) + topText(12, 0, 16, ['DEAD'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'poison', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 38 — SM internals
// ==========================================================================
const smInternals = {
  id: 'sm-internals',
  title: 'SM Internals',
  blurb: 'Warp schedulers, dispatch ports and the register file up close.',
  lessons: [
    {
      id: 'scheduler',
      title: 'Warp schedulers',
      summary: 'Four schedulers keep the cores fed every cycle.',
      steps: [
        {
          short: 'Schedulers',
          title: 'Pick a ready warp, issue, repeat',
          body: `Each SM has several <b>warp schedulers</b>; every cycle each picks a ready warp and
                issues one instruction to its <b>dispatch ports</b>. With enough resident warps there
                is almost always one ready — that is how the SM hides latency and stays busy.`,
          code: [
            { t: '// scheduler picks a ready warp each cycle', hw: 'sm' },
            { t: 'issue -> cores / tensor cores', hw: 'sch' },
          ],
          goals: [{ text: 'Scheduler hides latency', step: 0 }],
          scene: () => {
            const nodes = [N('sm', 0, 0, sm(0, 0, { w: 14, d: 12, h: 8 }) + topText(0, 0, 8, ['SM']))];
            for (let i = 0; i < 4; i++) nodes.push(N('sch', -9 + i * 6, -10, box(-9 + i * 6, -10, { w: 4, d: 4, h: 5, c: 'orange' })));
            return { nodes, flows: [{ route: ['sch', 'sm'], kind: 'msg', rate: 1.3 }] };
          },
        },
      ],
    },
    {
      id: 'ports',
      title: 'Dispatch ports',
      summary: 'FP32, INT, load/store and SFU pipes run in parallel.',
      steps: [
        {
          short: 'Pipes',
          title: 'Different units, same cycle',
          body: `An SM splits its cores into <b>pipes</b>: FP32, INT, load/store, and special-function
                units (sin, exp). Independent instructions on different pipes issue in the same cycle —
                the source of much of the SM’s throughput.`,
          code: [
            { t: 'y = a*b + sin(x);  // FP + SFU', hw: 'die' },
            { t: '// pipes run in parallel', hw: 'sm' },
          ],
          goals: [{ text: 'Pipes issue together', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['PIPES'])),
              N('sm', -12, 10, box(-12, 10, { w: 4, d: 4, h: 5, c: 'blue' })),
              N('vram', 12, 10, box(12, 10, { w: 4, d: 4, h: 5, c: 'orange' })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }, { route: ['vram', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 39 — Overclocking
// ==========================================================================
const overclocking = {
  id: 'overclocking',
  title: 'Overclocking',
  blurb: 'Clock offsets, undervolting and the stability test.',
  lessons: [
    {
      id: 'offset',
      title: 'Clock offset',
      summary: 'Nudge the curve up without maxing voltage.',
      steps: [
        {
          short: 'Offset',
          title: 'Shift the frequency curve',
          body: `Tools like MSI Afterburner apply a <b>clock offset</b> that shifts the GPU’s voltage/
                frequency curve up, raising boost at the same voltage. Memory offsets push VRAM
                bandwidth; both must pass a stability test to be safe.`,
          code: [
            { t: '--lock-gpu-clocks=210,300', hw: 'die' },
            { t: '// nvidia-smi -lgc to lock clocks', hw: 'vram' },
          ],
          goals: [{ text: 'Offset the curve, test stability', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'orange' }) + topText(0, 0, 16, ['OC'])),
              N('vram', 12, 10, vram(12, 10, { c: 'violet' })),
            ],
            flows: [{ route: ['die', 'vram'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'undervolt',
      title: 'Undervolting',
      summary: 'Same clock, less voltage, cooler and quieter.',
      steps: [
        {
          short: 'Undervolt',
          title: 'Efficiency, not just speed',
          body: `Because power scales with <b>voltage squared</b>, a small undervolt at the same clock
                cuts heat and noise with no performance loss — often the best “optimisation” of all.
                Find the lowest stable voltage for your target clock with a stress test.`,
          code: [
            { t: '// lower V at same clock -> less heat', hw: 'vrm' },
            { t: 'P ~ V^2 * f * activity', hw: 'die' },
          ],
          goals: [{ text: 'Lower V, same clock', step: 0 }],
          scene: () => ({
            nodes: [
              N('vrm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 6, c: 'green' }) + topText(-12, 0, 6, ['LOW V'])),
              N('die', 12, 0, gpu(12, 0, { c: 'blue' }) + topText(12, 0, 16, ['COOL'])),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 40 — Numerics
// ==========================================================================
const numerics = {
  id: 'numerics',
  title: 'Numerics',
  blurb: 'Floating point, denormals and reproducible reductions.',
  lessons: [
    {
      id: 'float',
      title: 'Floating point',
      summary: 'Sign, exponent, mantissa — and why order matters.',
      steps: [
        {
          short: 'FP',
          title: 'Not the reals you learned',
          body: `A float is <b>sign · exponent · mantissa</b>. Addition is not associative in floating
                point, so a parallel reduction gives slightly different results than a serial one —
                expected, not a bug. Compare with a tolerance and fix the order when you need determinism.`,
          code: [
            { t: 'float f = 1e20f + 1.0f - 1e20f; // != 0', hw: 'die' },
            { t: '// order changes the result', hw: 'sm' },
          ],
          goals: [{ text: 'FP add is not associative', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -10, 0, gpu(-10, 0, { c: 'green' }) + topText(-10, 0, 16, ['FP'])),
              N('sm', 10, 0, sm(10, 0, { w: 6, d: 6, h: 8 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'denormal',
      title: 'Denormals',
      summary: 'Tiny numbers that are extremely slow to compute.',
      steps: [
        {
          short: 'Denormals',
          title: 'A hidden performance cliff',
          body: `<b>Denormal</b> (subnormal) numbers near zero are handled by a slow microcode path,
                tanking throughput. Flush-to-zero (<b>FTZ</b>) mode treats them as zero to keep speed —
                a common, safe optimisation for graphics and many simulations.`,
          code: [
            { t: '// FTZ: denormals -> 0, fast', hw: 'die' },
            { t: 'set FTZ / DAZ flags', hw: 'sm' },
          ],
          goals: [{ text: 'FTZ avoids the slow path', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'orange', w: 10, d: 10 }) + topText(0, 0, 16, ['FTZ'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 41 — Bandwidth
// ==========================================================================
const bandwidth = {
  id: 'bandwidth',
  title: 'Bandwidth',
  blurb: 'Compression and the raw limits of moving bytes.',
  lessons: [
    {
      id: 'compression',
      title: 'Memory compression',
      summary: 'Lossless in-cache compression buys effective bandwidth.',
      steps: [
        {
          short: 'Compress',
          title: 'More bytes per second, for free',
          body: `Modern GPUs <b>losslessly compress</b> data in the framebuffer and caches, so more
                useful bytes cross the bus per second. It is transparent to you but raises effective
                bandwidth — a big reason tiled and deferred renderers stay fast.`,
          code: [
            { t: '// framebuffer compressed in VRAM', hw: 'vram' },
            { t: 'read: decompress on the fly', hw: 'sm' },
          ],
          goals: [{ text: 'Lossless = free bandwidth', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'violet', h: 28 })),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.4 }],
          }),
        },
      ],
    },
    {
      id: 'roofline-bw',
      title: 'Bandwidth wall',
      summary: 'When you are limited by bytes, not math.',
      steps: [
        {
          short: 'BW wall',
          title: 'Memory-bound by design',
          body: `If arithmetic intensity is low, you hit the <b>bandwidth wall</b>: the SMs starve
                waiting on VRAM. Fixes are to raise intensity (tiling, reuse, fusion) or cut bytes
                (lower precision, compression) — throwing more FLOPs at it does nothing.`,
          code: [
            { t: '// low FLOPs/byte -> memory-bound', hw: 'vram' },
            { t: 'tile + fuse to raise intensity', hw: 's1' },
          ],
          goals: [{ text: 'Raise intensity or cut bytes', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'red' })),
              N('s1', 12, 0, box(12, 0, { w: 6, d: 6, h: 6, c: 'yellow' })),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 's1'], kind: 'write', rate: 1.3 }, { route: ['s1', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 42 — Textures & samplers
// ==========================================================================
const textures = {
  id: 'textures',
  title: 'Textures',
  blurb: 'Filtering, mipmaps and the texture units that feed shaders.',
  lessons: [
    {
      id: 'filtering',
      title: 'Filtering',
      summary: 'Nearest, bilinear, trilinear and anisotropic.',
      steps: [
        {
          short: 'Filter',
          title: 'From blocky to smooth',
          body: `<b>Nearest</b> picks one texel (blocky); <b>bilinear</b> blends 2×2; <b>trilinear</b> also
                blends between mip levels; <b>anisotropic</b> sharpens at grazing angles. Dedicated
                <b>texture units</b> do this in hardware, freeing the SMs.`,
          code: [
            { t: 'c = texture(tex, uv);  // filtered', hw: 'tex' },
            { t: '// texture unit does the work', hw: 'sm' },
          ],
          goals: [{ text: 'Texture units filter for free', step: 0 }],
          scene: () => ({
            nodes: [
              N('tex', -12, 0, vram(-12, 0, { c: 'violet' })),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['tex', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'mipmaps',
      title: 'Mipmaps',
      summary: 'Pre-filtered pyramids kill shimmer and boost cache.',
      steps: [
        {
          short: 'Mips',
          title: 'A pyramid of smaller copies',
          body: `A <b>mipmap</b> is a chain of half-resolution copies. The GPU picks the level matching
                on-screen size, which removes shimmering (aliasing) and improves cache locality —
                minified textures without mips look noisy and flicker.`,
          code: [
            { t: '// level chosen by screen-space size', hw: 'tex' },
            { t: 'textureLod(tex, uv, lod)', hw: 'sm' },
          ],
          goals: [{ text: 'Mips remove shimmer', step: 0 }],
          scene: () => ({
            nodes: [
              N('tex', 0, 0, box(0, 0, { w: 12, d: 10, h: 4, c: 'violet' }) + topText(0, 0, 4, ['MIP PYRAMID'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['tex', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 43 — Geometry
// ==========================================================================
const geometry = {
  id: 'geometry',
  title: 'Geometry',
  blurb: 'Tessellation, vertex fetch and turning primitives into pixels.',
  lessons: [
    {
      id: 'tessellation',
      title: 'Tessellation',
      summary: 'Subdivide a coarse mesh into a fine one on the GPU.',
      steps: [
        {
          short: 'Tessellate',
          title: 'Detail where the camera looks',
          body: `The <b>tessellator</b> (fixed-function) subdivides patches into triangles; <b>hull</b> and
                <b>domain</b> shaders decide how much and where. It adds geometric detail adaptively —
                dense near the camera, sparse far away — without huge source meshes.`,
          code: [
            { t: 'hull: tessFactor = f(distance)', hw: 'sm' },
            { t: 'domain: displace along normal', hw: 'die' },
          ],
          goals: [{ text: 'Adaptive detail by distance', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['PATCH'])),
              N('sm', 12, 0, box(12, 0, { w: 8, d: 8, h: 4, c: 'green' }) + topText(12, 0, 4, ['TESSELLATED'])),
            ],
            flows: [{ route: ['die', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'vertex-fetch',
      title: 'Vertex fetch',
      summary: 'Pull vertex attributes from buffers each draw.',
      steps: [
        {
          short: 'Attribs',
          title: 'Feeding the vertex stage',
          body: `Before shading, the input assembler <b>fetches</b> vertex attributes (position, normal,
                uv) from buffers described by a vertex layout. Good layout (interleaved, aligned)
                keeps the fetch path fed and avoids cache misses.`,
          code: [
            { t: 'layout: pos(3f) normal(3f) uv(2f)', hw: 'vram' },
            { t: 'vs reads attributes', hw: 'sm' },
          ],
          goals: [{ text: 'Interleave + align attributes', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'orange' })),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 44 — Anti-aliasing
// ==========================================================================
const aa = {
  id: 'antialiasing',
  title: 'Anti-aliasing',
  blurb: 'MSAA, FXAA and TAA — removing jagged edges.',
  lessons: [
    {
      id: 'msaa',
      title: 'MSAA',
      summary: 'More samples per pixel, resolve once.',
      steps: [
        {
          short: 'MSAA',
          title: 'Coverage, sampled',
          body: `Multisample AA runs the fragment shader once per pixel but tracks <b>coverage</b> at
                multiple sample points, smoothing triangle edges. It is cheap and high quality for
                geometry edges, but does nothing for shader aliasing.`,
          code: [
            { t: 'fb = multisample(4)', hw: 'vram' },
            { t: 'resolve(fb) -> color', hw: 'sm' },
          ],
          goals: [{ text: 'Coverage samples smooth edges', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, box(0, 0, { w: 12, d: 8, h: 5, c: 'violet' }) + topText(0, 0, 5, ['MSAA 4x'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'taa',
      title: 'TAA',
      summary: 'Blend across frames with motion vectors.',
      steps: [
        {
          short: 'TAA',
          title: 'Accumulate over time',
          body: `Temporal AA <b>accumulates</b> colour across frames, using <b>motion vectors</b> to
                reproject history. It removes shimmer cheaply but can ghost or blur; good TAA is a
                delicate balance of history weight and clamping.`,
          code: [
            { t: 'hist = reproject(prev, motion)', hw: 'vram' },
            { t: 'out = mix(hist, cur, 0.1)', hw: 'sm' },
          ],
          goals: [{ text: 'Reproject + blend history', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'blue' })),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 45 — Compute shaders
// ==========================================================================
const computeShaders = {
  id: 'compute-shaders',
  title: 'Compute Shaders',
  blurb: 'General GPU work inside a graphics API.',
  lessons: [
    {
      id: 'cs-basics',
      title: 'Compute shaders',
      summary: 'Dispatch work groups from the render API.',
      steps: [
        {
          short: 'Dispatch',
          title: 'A kernel without CUDA',
          body: `A <b>compute shader</b> (WGSL/HLSL/GLSL) runs general code in a graphics API. You
                <b>dispatch</b> work groups; invocations get a global id and share group memory — the
                same model as a CUDA kernel, portable across vendors and the browser.`,
          code: [
            { t: 'dispatchWorkgroups(gx, gy, gz)', hw: 'die' },
            { t: 'invocation = gid (global id)', hw: 'sm' },
          ],
          goals: [{ text: 'Dispatch groups, gid = thread', step: 0 }],
          scene: () => ({
            nodes: [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['DISPATCH'])), N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 }))],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'cs-barriers',
      title: 'Barriers',
      summary: 'Group sync and memory barriers between passes.',
      steps: [
        {
          short: 'Barrier',
          title: 'Sync within a work group',
          body: `Compute shaders use <b>barriers</b> (workgroupBarrier + memoryBarrier) to synchronise
                a group and order its memory. Unlike CUDA there is no grid-wide barrier, so cross-group
                cooperation needs multiple dispatches.`,
          code: [
            { t: 'workgroupBarrier()', hw: 'sm' },
            { t: 'memoryBarrierShared()', hw: 's1' },
          ],
          goals: [{ text: 'Barriers order group memory', step: 0 }],
          scene: () => ({
            nodes: [N('s1', 0, 0, box(0, 0, { w: 12, d: 8, h: 5, c: 'yellow' }) + topText(0, 0, 5, ['GROUPMEM'])), N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 }))],
            flows: [{ route: ['s1', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 46 — Tile-based rendering
// ==========================================================================
const tiled = {
  id: 'tiled',
  title: 'Tile-Based',
  blurb: 'How mobile GPUs save bandwidth with on-chip tiles.',
  lessons: [
    {
      id: 'tbr',
      title: 'Tile-based deferred',
      summary: 'Render a tile at a time into fast on-chip memory.',
      steps: [
        {
          short: 'TBR',
          title: 'Keep the framebuffer on-chip',
          body: `Mobile GPUs use <b>tile-based deferred rendering</b> (TBDR): the frame is split into
                small tiles, each rendered entirely in fast on-chip memory and only then written to
                main memory once. This slashes the bandwidth that would otherwise drain a phone’s
                battery.`,
          code: [
            { t: '// bin triangles into tiles', hw: 'sm' },
            { t: 'render tile in on-chip RAM', hw: 's1' },
            { t: 'flush tile -> main memory once', hw: 'vram' },
          ],
          goals: [{ text: 'One tile in memory at a time', step: 0 }],
          scene: () => ({
            nodes: [
              N('s1', 0, 0, box(0, 0, { w: 10, d: 10, h: 4, c: 'yellow' }) + topText(0, 0, 4, ['TILE'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
              N('vram', -14, 0, vram(-14, 0, { c: 'violet' })),
            ],
            flows: [{ route: ['vram', 's1'], kind: 'write', rate: 0.8 }, { route: ['s1', 'sm'], kind: 'write', rate: 1.2 }, { route: ['sm', 'vram'], kind: 'write', rate: 0.8 }],
          }),
        },
      ],
    },
    {
      id: 'hiz',
      title: 'Hierarchical Z',
      summary: 'Reject hidden fragments before shading.',
      steps: [
        {
          short: 'Hi-Z',
          title: 'Skip work that is hidden',
          body: `A <b>hierarchical Z</b> pyramid lets the GPU test whole blocks of pixels against the
                depth buffer at once, discarding occluded fragments <b>before</b> the fragment shader —
                a huge saving when overdraw is high.`,
          code: [
            { t: 'if (occluded(tile)) discard;', hw: 's1' },
            { t: '// shade only visible fragments', hw: 'sm' },
          ],
          goals: [{ text: 'Early-Z rejects hidden work', step: 0 }],
          scene: () => ({
            nodes: [
              N('s1', 0, 0, box(0, 0, { w: 10, d: 8, h: 5, c: 'blue' }) + topText(0, 0, 5, ['Hi-Z'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['s1', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 47 — VR & stereo
// ==========================================================================
const vr = {
  id: 'vr',
  title: 'VR & Stereo',
  blurb: 'Two views, low latency and foveated rendering.',
  lessons: [
    {
      id: 'stereo',
      title: 'Stereo rendering',
      summary: 'Render once per eye with a shared pass.',
      steps: [
        {
          short: 'Stereo',
          title: 'Two cameras, one scene',
          body: `VR draws the scene <b>twice</b> — once per eye — with a small horizontal offset. Multiview
                and instancing let one draw feed both views, halving driver overhead. The frame must
                stay under ~11 ms to avoid motion sickness.`,
          code: [
            { t: 'for eye in [left, right]: render(eye)', hw: 'die' },
            { t: '// multiview: one pass, two views', hw: 'sm' },
          ],
          goals: [{ text: 'Two views, < 11 ms', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['STEREO'])),
              N('sm', -12, 10, box(-12, 10, { w: 4, d: 4, h: 5, c: 'blue' }) + topText(-12, 10, 5, ['L'])),
              N('vram', 12, 10, box(12, 10, { w: 4, d: 4, h: 5, c: 'orange' }) + topText(12, 10, 5, ['R'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }, { route: ['die', 'vram'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'foveated',
      title: 'Foveated rendering',
      summary: 'Full detail where you look, less in the periphery.',
      steps: [
        {
          short: 'Foveated',
          title: 'Spend pixels on the fovea',
          body: `Eye-tracking lets <span class="term">foveated</span> rendering use full resolution only
                where the eye is focused, dropping detail in the periphery the eye barely notices. It
                cuts shaded pixels dramatically — essential for high-res VR on mobile GPUs.`,
          code: [
            { t: '// high-res centre, low-res periphery', hw: 'vram' },
            { t: 'shade fewer peripheral pixels', hw: 'sm' },
          ],
          goals: [{ text: 'Detail follows the eye', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, cylinder(0, 0, { r: 6, h: 6, c: 'violet' }) + topText(0, 0, 6, ['FOVEA'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 48 — Path tracing
// ==========================================================================
const pathTracing = {
  id: 'path-tracing',
  title: 'Path Tracing',
  blurb: 'Simulate light transport, then denoise the result.',
  lessons: [
    {
      id: 'path-trace',
      title: 'Path tracing',
      summary: 'Follow rays of light from the camera into the scene.',
      steps: [
        {
          short: 'Paths',
          title: 'Light, one bounce at a time',
          body: `A <b>path tracer</b> shoots a ray per pixel, bounces it through the scene, and
                accumulates radiance. Many samples per pixel average out noise into a photoreal
                image — the offline gold standard, now real-time with RT cores and denoising.`,
          code: [
            { t: 'for s in samples:', hw: 'vram' },
            { t: '  L += trace(bounce(ray))', hw: 'rt' },
          ],
          goals: [{ text: 'Average many light paths', step: 0 }],
          scene: () => ({
            nodes: [
              N('rt', 0, 0, gpu(0, 0, { c: 'green', w: 10, d: 10 }) + topText(0, 0, 16, ['PATH TRACER'])),
              N('vram', 0, 12, box(0, 12, { w: 10, d: 6, h: 5, c: 'violet' }) + topText(0, 12, 5, ['SCENE'])),
            ],
            flows: [{ route: ['rt', 'vram'], kind: 'msg', rate: 1.2 }, { route: ['vram', 'rt'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'denoise',
      title: 'Denoising',
      summary: 'Reconstruct a clean image from few noisy samples.',
      steps: [
        {
          short: 'Denoise',
          title: 'AI cleans up the noise',
          body: `Real-time path tracing uses few samples, so the image is noisy. A <b>denoiser</b>
                (often a small neural network) reconstructs a clean frame from the noisy buffer plus
                auxiliary data (normals, depth) — the trick that makes noisy 1-sample tracing usable.`,
          code: [
            { t: 'noisy = trace(1 spp)', hw: 'rt' },
            { t: 'clean = denoise(noisy, aux)', hw: 'tc' },
          ],
          goals: [{ text: 'Few samples + denoise', step: 0 }],
          scene: () => ({
            nodes: [
              N('rt', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'red' }) + topText(-12, 0, 5, ['NOISY'])),
              N('tc', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['DENOISE'])),
            ],
            flows: [{ route: ['rt', 'tc'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 49 — Upscaling
// ==========================================================================
const upscaling = {
  id: 'upscaling',
  title: 'Upscaling',
  blurb: 'Render fewer pixels, reconstruct a sharp image.',
  lessons: [
    {
      id: 'tsr',
      title: 'Temporal upscaling',
      summary: 'DLSS/FSR render low-res and reconstruct high-res.',
      steps: [
        {
          short: 'TSR',
          title: 'Reconstruct the missing pixels',
          body: `Technologies like <b>DLSS</b> and <b>FSR</b> render at a lower resolution, then use motion
                vectors and history to <b>reconstruct</b> a sharp high-res frame. You get near-native
                quality at a fraction of the pixel cost — the biggest FPS win in modern games.`,
          code: [
            { t: 'low = render(scale=0.67)', hw: 'die' },
            { t: 'full = upscale(low, motion)', hw: 'tc' },
          ],
          goals: [{ text: 'Low-res render, high-res out', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['LOW-RES'])),
              N('tc', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['UPSCALE'])),
            ],
            flows: [{ route: ['die', 'tc'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'frame-gen',
      title: 'Frame generation',
      summary: 'Synthesise an entire in-between frame.',
      steps: [
        {
          short: 'Frame gen',
          title: 'Invent the frame in the middle',
          body: `Beyond upscaling, <b>frame generation</b> synthesises a whole new frame between two
                rendered ones, using optical flow and the game’s motion data. It can double apparent
                FPS, though it adds a touch of latency and can smear fast motion.`,
          code: [
            { t: 'mid = generate(frameN, frameN+1)', hw: 'tc' },
            { t: '// display N, mid, N+1 ...', hw: 'vram' },
          ],
          goals: [{ text: 'Synthesise in-between frames', step: 0 }],
          scene: () => ({
            nodes: [
              N('tc', 0, 0, gpu(0, 0, { c: 'orange', w: 12, d: 10 }) + topText(0, 0, 16, ['FRAME GEN'])),
              N('vram', 0, 12, vram(0, 12, { c: 'violet' })),
            ],
            flows: [{ route: ['vram', 'tc'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 50 — Memory ordering
// ==========================================================================
const memOrder = {
  id: 'memory-order',
  title: 'Memory Order',
  blurb: 'Fences, acquire/release and why reordering bites.',
  lessons: [
    {
      id: 'fences',
      title: 'Memory fences',
      summary: 'Stop the compiler and hardware reordering memory.',
      steps: [
        {
          short: 'Fence',
          title: 'Order matters across threads',
          body: `Without a <b>fence</b>, the compiler and GPU may reorder loads/stores, so one thread
                sees another’s writes out of order. <b>__threadfence()</b> (and acquire/release
                semantics) enforce a happens-before relationship — essential for lock-free code.`,
          code: [
            { t: 'buf = data; __threadfence();', hw: 'sm' },
            { t: 'ready = 1;  // visible after fence', hw: 'vram' },
          ],
          goals: [{ text: 'Fence enforces order', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, sm(-12, 0, { w: 6, d: 6, h: 8 })),
              N('vram', 12, 0, vram(12, 0, { c: 'violet' })),
            ],
            flows: [{ route: ['sm', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'acquire-release',
      title: 'Acquire & release',
      summary: 'Pair a release store with an acquire load.',
      steps: [
        {
          short: 'Acq/Rel',
          title: 'A one-way synchronisation',
          body: `<b>Release</b> on a store and <b>acquire</b> on the matching load create a synchronises-
                with edge: everything before the release is visible after the acquire. It is the
                cheapest correct primitive for producer/consumer queues on the GPU.`,
          code: [
            { t: 'producer: buf=v; rel_store(flag);', hw: 'sm' },
            { t: 'consumer: acq_load(flag); use(buf)', hw: 'vram' },
          ],
          goals: [{ text: 'Release ↔ acquire pairs', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 6, c: 'green' }) + topText(-12, 0, 6, ['PROD'])),
              N('vram', 12, 0, box(12, 0, { w: 5, d: 5, h: 6, c: 'blue' }) + topText(12, 0, 6, ['CONS'])),
            ],
            flows: [{ route: ['sm', 'vram'], kind: 'msg', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 51 — Frame debugging
// ==========================================================================
const frameDebug = {
  id: 'frame-debug',
  title: 'Frame Debug',
  blurb: 'Capture a frame and inspect every draw call.',
  lessons: [
    {
      id: 'capture',
      title: 'Frame capture',
      summary: 'PIX, RenderDoc and Nsight trace one frame.',
      steps: [
        {
          short: 'Capture',
          title: 'Freeze the frame',
          body: `Tools like <b>RenderDoc</b>, <b>PIX</b> and <b>Nsight Graphics</b> capture a single frame
                and list every draw, its resources, shaders and GPU timings. You step through the
                frame event by event to find the expensive or wrong draw.`,
          code: [
            { t: '// capture frame N', hw: 'die' },
            { t: 'inspect draw calls + timings', hw: 'sm' },
          ],
          goals: [{ text: 'Inspect every draw', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'blue', w: 12, d: 10 }) + topText(0, 0, 16, ['FRAME'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'gpu-markers',
      title: 'GPU markers',
      summary: 'Label passes to read the timeline.',
      steps: [
        {
          short: 'Markers',
          title: 'Name your passes',
          body: `Wrap passes in <b>GPU markers</b> (e.g. timestamp queries) so the profiler shows named
                spans — “shadow”, “gbuffer”, “post” — instead of anonymous blocks. It turns a
                timeline of noise into a readable per-pass breakdown.`,
          code: [
            { t: 'marker("shadow"); ... pass', hw: 'sm' },
            { t: 'marker("gbuffer"); ... pass', hw: 'vram' },
          ],
          goals: [{ text: 'Name passes in the timeline', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'green' }) + topText(-12, 0, 5, ['SHADOW'])),
              N('vram', 12, 0, box(12, 0, { w: 5, d: 5, h: 5, c: 'orange' }) + topText(12, 0, 5, ['GBUFFER'])),
            ],
            flows: [{ route: ['sm', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 52 — Clocking
// ==========================================================================
const clocking = {
  id: 'clocking',
  title: 'Clocking',
  blurb: 'Clock domains, PLLs and the timing that governs everything.',
  lessons: [
    {
      id: 'clock-domains',
      title: 'Clock domains',
      summary: 'Core, memory and shader clocks run independently.',
      steps: [
        {
          short: 'Domains',
          title: 'Different clocks, one card',
          body: `A GPU has several <b>clock domains</b>: the core/SM clock, the memory (VRAM) clock,
                and fixed-function blocks. They scale independently with load — which is why memory
                and core clocks overclock separately and report separately.`,
          code: [
            { t: 'nvidia-smi -q -d CLOCK', hw: 'die' },
            { t: '// core vs memory clocks', hw: 'vram' },
          ],
          goals: [{ text: 'Independent clock domains', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, gpu(-12, 0, { c: 'green' }) + topText(-12, 0, 16, ['CORE'])),
              N('vram', 12, 0, vram(12, 0, { c: 'violet' })),
            ],
            flows: [{ route: ['die', 'vram'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'pll',
      title: 'PLLs',
      summary: 'Multiply a reference clock up to GHz.',
      steps: [
        {
          short: 'PLL',
          title: 'Phase-locked loops',
          body: `A <b>PLL</b> multiplies a low-frequency crystal reference up to the multi-GHz clocks
                the die needs, and can adjust frequency in fine steps. <b>GPU Boost</b> drives the PLL
                to change clocks every few milliseconds as power and temperature allow.`,
          code: [
            { t: '// 100 MHz ref * 21 = 2.1 GHz', hw: 'die' },
            { t: 'PLL adjusts under GPU Boost', hw: 'vrm' },
          ],
          goals: [{ text: 'PLL multiplies the reference', step: 0 }],
          scene: () => ({
            nodes: [
              N('vrm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'orange' }) + topText(-12, 0, 5, ['PLL'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['DIE'])),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 53 — PCB design
// ==========================================================================
const pcbDesign = {
  id: 'pcb-design',
  title: 'PCB Design',
  blurb: 'Controlled impedance, vias and routing high-speed traces.',
  lessons: [
    {
      id: 'impedance',
      title: 'Controlled impedance',
      summary: 'Match trace geometry to the target ohms.',
      steps: [
        {
          short: 'Impedance',
          title: 'Why 50 ohms matters',
          body: `High-speed traces (PCIe, GDDR) need a <b>controlled impedance</b> (~50 Ω single-ended,
                85–100 Ω differential) set by trace width, spacing and the dielectric. Mismatch causes
                reflections that corrupt signals — so PCB houses tune geometry precisely.`,
          code: [
            { t: '// 50 ohm single-ended trace', hw: 'pcb' },
            { t: '// 85 ohm differential pair', hw: 'pcie' },
          ],
          goals: [{ text: 'Geometry sets impedance', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcb', 0, 0, board(0, 0, { w: 22, d: 12 }) + topText(0, 0, 3, ['IMPEDANCE'])),
              N('pcie', 0, 12, box(0, 12, { w: 12, d: 4, h: 2, c: 'yellow' })),
            ],
            flows: [{ route: ['pcie', 'pcb'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'vias',
      title: 'Vias',
      summary: 'Vertical connections between copper layers.',
      steps: [
        {
          short: 'Vias',
          title: 'Through, blind and buried',
          body: `A <b>via</b> is a plated hole connecting layers. <b>Through</b> vias span the board,
                <b>blind/buried</b> connect only some layers to save space. Vias add capacitance and
                inductance, so high-speed routing minimises and staggers them.`,
          code: [
            { t: '// via: layer 1 <-> layer 8', hw: 'pcb' },
            { t: '// keep stubs short for SI', hw: 'pcie' },
          ],
          goals: [{ text: 'Vias connect layers', step: 0 }],
          scene: () => {
            const nodes = [];
            for (let i = 0; i < 5; i++) nodes.push(N('pcb', 0, 0, box(0, 0, { w: 16, d: 10, h: 0.8, z: i * 2.4, c: i % 2 ? 'blue' : 'green' })));
            for (let i = 0; i < 4; i++) nodes.push(N('pcie', -6 + i * 4, 0, cylinder(-6 + i * 4, 0, { r: 0.6, h: 12, c: 'gold' })));
            return { nodes, flows: [] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 54 — Graphics APIs
// ==========================================================================
const apis = {
  id: 'apis',
  title: 'APIs',
  blurb: 'Vulkan, DirectX 12 and the explicit API model.',
  lessons: [
    {
      id: 'vulkan',
      title: 'Vulkan',
      summary: 'Explicit, low-overhead, multi-threaded command buffers.',
      steps: [
        {
          short: 'Vulkan',
          title: 'You manage the memory',
          body: `Vulkan is an <b>explicit</b> API: you allocate memory, synchronise, and record command
                buffers yourself. That is more code but far less driver overhead and better
                multi-threading — the low-level foundation many engines target.`,
          code: [
            { t: 'vkCmdDraw(buf, v, i, 1, 0, 0)', hw: 'die' },
            { t: '// you own sync + memory', hw: 'vram' },
          ],
          goals: [{ text: 'Explicit = low overhead', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'red', w: 12, d: 10 }) + topText(0, 0, 16, ['VULKAN'])),
              N('vram', 0, 12, vram(0, 12, { c: 'violet' })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'dx12',
      title: 'DirectX 12',
      summary: 'Microsoft’s explicit API, the Windows sibling of Vulkan.',
      steps: [
        {
          short: 'DX12',
          title: 'Same ideas, Windows-first',
          body: `DirectX 12 mirrors Vulkan’s explicit model — command lists, descriptor heaps,
                root signatures — on Windows and Xbox. Engines often abstract both behind one RHI
                (render hardware interface) so the same game runs on either.`,
          code: [
            { t: 'cmdList->DrawInstanced(...)', hw: 'die' },
            { t: '// descriptor heaps + root sig', hw: 'vram' },
          ],
          goals: [{ text: 'DX12 ≈ Vulkan on Windows', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'blue', w: 12, d: 10 }) + topText(0, 0, 16, ['DX12'])),
              N('vram', 0, 12, box(0, 12, { w: 10, d: 6, h: 5, c: 'green' })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 55 — Storage & IO
// ==========================================================================
const storage = {
  id: 'storage',
  title: 'Storage & IO',
  blurb: 'NVMe, GPUDirect Storage and streaming assets.',
  lessons: [
    {
      id: 'nvme',
      title: 'NVMe SSDs',
      summary: 'PCIe-attached flash with huge parallel bandwidth.',
      steps: [
        {
          short: 'NVMe',
          title: 'Storage that keeps up',
          body: `An <b>NVMe</b> SSD talks PCIe directly, delivering many GB/s and millions of IOPS —
                enough to stream textures and level data in real time. Multiple queues map well to
                the GPU’s parallel appetite.`,
          code: [
            { t: '// stream assets from NVMe', hw: 'pcie' },
            { t: 'decode + upload to VRAM', hw: 'vram' },
          ],
          goals: [{ text: 'Many GB/s, high IOPS', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', -12, 0, box(-12, 0, { w: 6, d: 6, h: 4, c: 'yellow' }) + topText(-12, 0, 4, ['NVMe'])),
              N('vram', 12, 0, vram(12, 0, { c: 'violet' })),
            ],
            flows: [{ route: ['pcie', 'vram'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'gds',
      title: 'GPUDirect Storage',
      summary: 'SSD to VRAM with no CPU bounce buffer.',
      steps: [
        {
          short: 'GDS',
          title: 'Skip the host copy',
          body: `With <b>GPUDirect Storage</b>, an NVMe drive DMAs data straight into GPU memory,
                bypassing the CPU and a bounce buffer. It slashes load times for large datasets and
                checkpointing in AI pipelines.`,
          code: [
            { t: 'cuFileRead -> VRAM directly', hw: 'vram' },
            { t: '// no host bounce buffer', hw: 'pcie' },
          ],
          goals: [{ text: 'SSD → VRAM, no CPU', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, box(0, 0, { w: 10, d: 6, h: 4, c: 'orange' }) + topText(0, 0, 4, ['GDS'])),
              N('vram', 0, 12, vram(0, 12, { c: 'green' })),
            ],
            flows: [{ route: ['pcie', 'vram'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 56 — Virtualization
// ==========================================================================
const virtualization = {
  id: 'virtualization',
  title: 'Virtualization',
  blurb: 'vGPU, SR-IOV and sharing one card across VMs.',
  lessons: [
    {
      id: 'vgpu',
      title: 'vGPU',
      summary: 'Time-slice a physical GPU across virtual machines.',
      steps: [
        {
          short: 'vGPU',
          title: 'A GPU per VM',
          body: `A <b>vGPU</b> (mediated device) lets a hypervisor share one physical GPU across VMs
                by time-slicing it, giving each VM a virtual GPU with its own driver and framebuffer.
                It is the backbone of cloud graphics and virtual desktops.`,
          code: [
            { t: '// hypervisor mediates the GPU', hw: 'die' },
            { t: 'VM0 | VM1 | VM2 time-sliced', hw: 'vram' },
          ],
          goals: [{ text: 'Time-sliced across VMs', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['vGPU'])),
              N('vram', -12, 12, box(-12, 12, { w: 4, d: 4, h: 4, c: 'blue' })),
              N('sm', 12, 12, box(12, 12, { w: 4, d: 4, h: 4, c: 'orange' })),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'msg', rate: 1 }, { route: ['die', 'sm'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'sr-iov',
      title: 'SR-IOV',
      summary: 'Hardware virtual functions bypass the hypervisor.',
      steps: [
        {
          short: 'SR-IOV',
          title: 'Near-native, per VM',
          body: `With <b>SR-IOV</b>, the device exposes virtual functions (VFs) assigned directly to
                VMs, so they talk to the hardware with near-native performance and a real hardware
                boundary — stronger isolation than pure time-slicing.`,
          code: [
            { t: '// VF assigned to a VM', hw: 'pcie' },
            { t: 'near-native, isolated', hw: 'die' },
          ],
          goals: [{ text: 'VFs bypass the host', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, board(0, 0, { w: 20, d: 10 }) + topText(0, 0, 3, ['SR-IOV'])),
              N('die', -8, 0, box(-8, 0, { w: 5, d: 5, h: 5, z: 3, c: 'green' })),
              N('vram', 8, 0, box(8, 0, { w: 5, d: 5, h: 5, z: 3, c: 'blue' })),
            ],
            flows: [],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 57 — Benchmarking
// ==========================================================================
const benchmarking = {
  id: 'benchmarking',
  title: 'Benchmarking',
  blurb: 'Measure peak vs sustained, and read results honestly.',
  lessons: [
    {
      id: 'peak',
      title: 'Peak vs sustained',
      summary: 'The spec sheet is a ceiling, not a promise.',
      steps: [
        {
          short: 'Sustained',
          title: 'What you actually get',
          body: `The <b>peak</b> FLOPS on the box assumes perfect utilisation at boost. Real workloads
                hit <b>sustained</b> numbers far lower once power, thermals and memory limits bite.
                Always benchmark your own kernel, not the spec sheet.`,
          code: [
            { t: '// measure sustained, not peak', hw: 'die' },
            { t: 'time kernel over many iters', hw: 'sm' },
          ],
          goals: [{ text: 'Sustained < peak', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -10, 0, gpu(-10, 0, { c: 'red' }) + topText(-10, 0, 16, ['PEAK'])),
              N('sm', 10, 0, sm(10, 0, { w: 8, d: 8, h: 6 }) + topText(10, 0, 6, ['SUSTAINED'])),
            ],
            flows: [{ route: ['die', 'sm'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'warmup',
      title: 'Warm-up & clocks',
      summary: 'Cold clocks and boost make the first run misleading.',
      steps: [
        {
          short: 'Warm-up',
          title: 'Let the card settle',
          body: `The first iterations run at low clocks while the card ramps boost, so timing them
                understates performance. <b>Warm up</b> for a second, then time a steady-state loop —
                and log clocks to be sure they did not throttle.`,
          code: [
            { t: 'warmup(); // ramp clocks', hw: 'die' },
            { t: 'time(steady loop); log clocks', hw: 'vrm' },
          ],
          goals: [{ text: 'Warm up, then measure', step: 0 }],
          scene: () => ({
            nodes: [
              N('vrm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'orange' }) + topText(-12, 0, 5, ['CLOCK'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['BENCH'])),
            ],
            flows: [{ route: ['vrm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 58 — Networking
// ==========================================================================
const networking = {
  id: 'networking',
  title: 'Networking',
  blurb: 'InfiniBand, RDMA and NCCL for multi-node jobs.',
  lessons: [
    {
      id: 'infiniband',
      title: 'InfiniBand',
      summary: 'Low-latency, high-bandwidth interconnect for clusters.',
      steps: [
        {
          short: 'IB',
          title: 'Built for scale-out',
          body: `<b>InfiniBand</b> is a switched fabric with RDMA and very low latency, the backbone of
                GPU clusters. Unlike TCP/IP it offloads transport to the NIC, so message passing
                between nodes barely touches the CPU.`,
          code: [
            { t: '// RDMA write across nodes', hw: 'pcie' },
            { t: 'GPU0(nodeA) <-> GPU1(nodeB)', hw: 'die' },
          ],
          goals: [{ text: 'RDMA, CPU-free transport', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, gpu(-12, 0, { c: 'green' }) + topText(-12, 0, 16, ['NODE A'])),
              N('pcie', 0, 0, box(0, 0, { w: 8, d: 4, h: 3, c: 'yellow' }) + topText(0, 0, 3, ['IB FABRIC'])),
              N('vram', 12, 0, gpu(12, 0, { c: 'blue' }) + topText(12, 0, 16, ['NODE B'])),
            ],
            flows: [{ route: ['die', 'pcie'], kind: 'msg', rate: 1.2 }, { route: ['pcie', 'vram'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'nccl',
      title: 'NCCL',
      summary: 'Collectives that use NVLink and IB automatically.',
      steps: [
        {
          short: 'NCCL',
          title: 'All-reduce, done right',
          body: `<b>NCCL</b> (NVIDIA Collective Communications Library) implements all-reduce,
                all-gather and friends, automatically picking NVLink within a node and InfiniBand
                across nodes. Frameworks call it so you rarely write the transport yourself.`,
          code: [
            { t: 'ncclAllReduce(send, recv, n, SUM, comm)', hw: 'die' },
            { t: '// uses NVLink + IB under the hood', hw: 'pcie' },
          ],
          goals: [{ text: 'Collectives over NVLink + IB', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['NCCL'])),
              N('pcie', -14, 10, box(-14, 10, { w: 4, d: 4, h: 4, c: 'yellow' })),
              N('vram', 14, 10, box(14, 10, { w: 4, d: 4, h: 4, c: 'blue' })),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1.1 }, { route: ['die', 'vram'], kind: 'msg', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 59 — Containers
// ==========================================================================
const containers = {
  id: 'containers',
  title: 'Containers',
  blurb: 'Docker GPU support and Kubernetes device plugins.',
  lessons: [
    {
      id: 'nvidia-container',
      title: 'NVIDIA Container Toolkit',
      summary: 'Expose the GPU to Docker with the runtime.',
      steps: [
        {
          short: 'Docker GPU',
          title: 'GPU inside a container',
          body: `The <b>NVIDIA Container Toolkit</b> wires the driver into Docker so a container sees
                the GPU: set the runtime and --gpus all, and the toolkit mounts the driver libraries
                and device nodes. The host driver still owns the hardware.`,
          code: [
            { t: 'docker run --gpus all nvidia/cuda', hw: 'die' },
            { t: '// host driver + device nodes', hw: 'pcie' },
          ],
          goals: [{ text: '--gpus all mounts the GPU', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['CONTAINER'])),
              N('pcie', 0, 12, box(0, 12, { w: 10, d: 5, h: 3, c: 'blue' })),
            ],
            flows: [{ route: ['pcie', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'k8s-device',
      title: 'K8s device plugin',
      summary: 'Schedule GPU pods with the device plugin.',
      steps: [
        {
          short: 'K8s GPU',
          title: 'GPUs as a schedulable resource',
          body: `The <b>Kubernetes device plugin</b> advertises GPUs as a resource (nvidia.com/gpu).
                Pods request them like CPU/memory, and the scheduler places them on a node with a
                free GPU — the standard way to run GPU workloads on a cluster.`,
          code: [
            { t: 'resources: nvidia.com/gpu: 1', hw: 'die' },
            { t: '// scheduler picks a GPU node', hw: 'pcie' },
          ],
          goals: [{ text: 'Request nvidia.com/gpu', step: 0 }],
          scene: () => ({
            nodes: [
              N('pcie', 0, 0, board(0, 0, { w: 20, d: 10 }) + topText(0, 0, 3, ['K8S NODE'])),
              N('die', -8, 0, gpu(-8, 0, { c: 'green', w: 5, d: 5, h: 5, z: 3 })),
              N('vram', 8, 0, gpu(8, 0, { c: 'blue', w: 5, d: 5, h: 5, z: 3 })),
            ],
            flows: [],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 60 — Shader caches
// ==========================================================================
const shaderCaches = {
  id: 'shader-caches',
  title: 'Shader Caches',
  blurb: 'Pipeline caches, JIT stalls and shader warm-up.',
  lessons: [
    {
      id: 'pipeline-cache',
      title: 'Pipeline cache',
      summary: 'Save compiled shaders to skip recompilation.',
      steps: [
        {
          short: 'Cache',
          title: 'Don’t recompile every launch',
          body: `Compiling shaders is slow. A <b>pipeline cache</b> stores the compiled binaries so the
                next run loads them instantly. Without it, the first frame hitches for seconds while
                the driver JITs every pipeline — the classic “shader stutter”.`,
          code: [
            { t: '// load cached pipeline binaries', hw: 'vram' },
            { t: 'skip JIT on next launch', hw: 'die' },
          ],
          goals: [{ text: 'Cache avoids JIT hitches', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'violet' })),
              N('die', 12, 0, gpu(12, 0, { c: 'green' }) + topText(12, 0, 16, ['PIPELINE'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'warmup',
      title: 'Shader warm-up',
      summary: 'Pre-compile during loading, not gameplay.',
      steps: [
        {
          short: 'Warm-up',
          title: 'Pay the cost up front',
          body: `A <b>warm-up</b> pass renders hidden or offscreen objects with each pipeline during
                loading, forcing compilation before play. It trades a longer load screen for
                stutter-free gameplay — the standard trick in modern engines.`,
          code: [
            { t: '// render each pipeline once at load', hw: 'die' },
            { t: 'no compile during gameplay', hw: 'sm' },
          ],
          goals: [{ text: 'Compile at load, not play', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'orange', w: 12, d: 10 }) + topText(0, 0, 16, ['WARM-UP'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 61 — GPU physics
// ==========================================================================
const gpuPhysics = {
  id: 'gpu-physics',
  title: 'GPU Physics',
  blurb: 'Particles, collision and simulation running on the GPU.',
  lessons: [
    {
      id: 'particles',
      title: 'Particle systems',
      summary: 'A compute shader updates millions of particles.',
      steps: [
        {
          short: 'Particles',
          title: 'One thread per particle',
          body: `A <b>particle</b> system runs a compute shader where each thread integrates one
                particle’s position and velocity. Millions update in parallel each frame — sparks,
                smoke and rain that would be impossible on the CPU.`,
          code: [
            { t: 'p.pos += p.vel * dt;', hw: 'sm' },
            { t: 'p.vel += gravity * dt;', hw: 'die' },
          ],
          goals: [{ text: 'One thread per particle', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['SIM'])), ];
            for (let i = 0; i < 6; i++) nodes.push(N('sm', -12 + i * 4.5, 12, thread(-12 + i * 4.5, 12, { c: 'yellow' })));
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1.2 }] };
          },
        },
      ],
    },
    {
      id: 'collision',
      title: 'Collision & cloth',
      summary: 'Broad-phase then narrow-phase, in compute.',
      steps: [
        {
          short: 'Collision',
          title: 'Find overlaps, resolve them',
          body: `GPU collision does a <b>broad-phase</b> (spatial hashing to find candidate pairs) then
                a <b>narrow-phase</b> (exact test), both in compute shaders. Cloth and fluids use the
                same pattern with constraints solved iteratively each frame.`,
          code: [
            { t: '// broad phase: hash cells', hw: 'sm' },
            { t: '// narrow phase: resolve pairs', hw: 'die' },
          ],
          goals: [{ text: 'Broad then narrow phase', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 6, d: 6, h: 6, c: 'blue' }) + topText(-12, 0, 6, ['BROAD'])),
              N('die', 12, 0, box(12, 0, { w: 6, d: 6, h: 6, c: 'orange' }) + topText(12, 0, 6, ['NARROW'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 62 — Volumetrics
// ==========================================================================
const volumetrics = {
  id: 'volumetrics',
  title: 'Volumetrics',
  blurb: 'Ray marching through fog, smoke and participating media.',
  lessons: [
    {
      id: 'ray-march',
      title: 'Ray marching',
      summary: 'Step along a ray, accumulate density.',
      steps: [
        {
          short: 'March',
          title: 'Walk the ray in steps',
          body: `A volumetric effect <b>marches</b> a ray through the volume in fixed steps, sampling
                density and accumulating colour/opacity. More steps = smoother but costlier; empty
                space can be skipped with a coarse density grid to save work.`,
          code: [
            { t: 'for (t=0; t<len; t+=step)', hw: 'sm' },
            { t: '  acc += density(p)*color;', hw: 'die' },
          ],
          goals: [{ text: 'Integrate along the ray', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['RAY'])),
              N('sm', 12, 0, box(12, 0, { w: 8, d: 8, h: 8, c: 'violet' }) + topText(12, 0, 8, ['VOLUME'])),
            ],
            flows: [{ route: ['die', 'sm'], kind: 'msg', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'fog',
      title: 'Fog & atmosphere',
      summary: 'Cheap analytic fog for depth and mood.',
      steps: [
        {
          short: 'Fog',
          title: 'Depth cue for free',
          body: `Analytic <b>fog</b> blends distant pixels toward a colour by an exponential of depth —
                far cheaper than ray marching and a powerful depth cue. Atmospheric scattering adds
                sun shafts and sky colour on top of the same idea.`,
          code: [
            { t: 'f = 1 - exp(-density*depth)', hw: 'sm' },
            { t: 'color = mix(color, fog, f)', hw: 'die' },
          ],
          goals: [{ text: 'Exp fog by depth', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'green', w: 10, d: 8 }) + topText(0, 0, 16, ['FOG'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 63 — Procedural
// ==========================================================================
const procedural = {
  id: 'procedural',
  title: 'Procedural',
  blurb: 'Noise, SDFs and generating content on the GPU.',
  lessons: [
    {
      id: 'noise',
      title: 'Noise functions',
      summary: 'Perlin, value and simplex noise for texture.',
      steps: [
        {
          short: 'Noise',
          title: 'Random, but smooth',
          body: `A <b>noise</b> function returns smooth pseudo-random values, the basis of procedural
                terrain, clouds and textures. Layers of noise at increasing frequency (octaves) build
                rich detail — all computed per pixel in a fragment shader.`,
          code: [
            { t: 'n = fbm(uv * freq);  // octaves', hw: 'sm' },
            { t: 'color = ramp(n)', hw: 'die' },
          ],
          goals: [{ text: 'Octaves of smooth noise', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, sm(-12, 0, { w: 6, d: 6, h: 8 })),
              N('die', 12, 0, gpu(12, 0, { c: 'green', w: 8, d: 8 }) + topText(12, 0, 16, ['SHADER'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'sdf',
      title: 'Signed distance fields',
      summary: 'Describe shapes by distance, ray-march them.',
      steps: [
        {
          short: 'SDF',
          title: 'A world made of maths',
          body: `An <b>SDF</b> returns the distance from a point to a surface (negative inside). Ray
                marching an SDF renders complex 3D shapes with simple maths — no meshes — and lets
                you blend and repeat objects procedurally in the shader.`,
          code: [
            { t: 'd = sdSphere(p) - r;', hw: 'die' },
            { t: 'march until |d| < eps', hw: 'sm' },
          ],
          goals: [{ text: 'Distance describes the shape', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'orange', w: 10, d: 10 }) + topText(0, 0, 16, ['SDF'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 64 — Asset formats
// ==========================================================================
const assetFormats = {
  id: 'asset-formats',
  title: 'Asset Formats',
  blurb: 'glTF, KTX2 and shipping textures the GPU can eat.',
  lessons: [
    {
      id: 'gltf',
      title: 'glTF',
      summary: 'The JPEG of 3D — a compact, PBR scene format.',
      steps: [
        {
          short: 'glTF',
          title: 'One file, whole scene',
          body: `<b>glTF</b> (“the JPEG of 3D”) packs meshes, materials, textures and animation into a
                compact, PBR-based format. Engines import it directly, avoiding brittle custom
                pipelines — the de-facto interchange standard for real-time 3D.`,
          code: [
            { t: '// load a .gltf scene', hw: 'vram' },
            { t: 'upload meshes + textures', hw: 'die' },
          ],
          goals: [{ text: 'Compact PBR interchange', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 6, d: 6, h: 5, c: 'violet' }) + topText(-12, 0, 5, ['glTF'])),
              N('die', 12, 0, gpu(12, 0, { c: 'green', w: 8, d: 8 }) + topText(12, 0, 16, ['GPU'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'ktx2',
      title: 'KTX2 / Basis',
      summary: 'GPU-compressed textures that transcode on load.',
      steps: [
        {
          short: 'KTX2',
          title: 'Compressed, and stays compressed',
          body: `<b>KTX2</b> with <b>Basis</b> stores textures in a universal compressed form that
                transcodes to the GPU’s native format (BCn/ASTC/ETC) at load. It stays compressed in
                VRAM, saving memory and bandwidth vs raw RGBA.`,
          code: [
            { t: '// transcode to BC7/ASTC', hw: 'vram' },
            { t: 'sample compressed in shader', hw: 'sm' },
          ],
          goals: [{ text: 'Stay compressed in VRAM', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, vram(0, 0, { c: 'blue' })),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 65 — Golden tests
// ==========================================================================
const goldenTests = {
  id: 'golden-tests',
  title: 'Golden Tests',
  blurb: 'Compare rendered frames against reference images.',
  lessons: [
    {
      id: 'image-compare',
      title: 'Image comparison',
      summary: 'Diff a frame against a reference within a threshold.',
      steps: [
        {
          short: 'Diff',
          title: 'Pixels, compared',
          body: `A <b>golden test</b> renders a known scene and compares it to a stored reference image.
                Because GPUs differ slightly, compare with a <b>per-pixel threshold</b> and a maximum
                allowed error count — exact equality would fail on every other driver.`,
          code: [
            { t: 'diff = abs(render - golden)', hw: 'vram' },
            { t: 'fail if pixels over threshold > N', hw: 'die' },
          ],
          goals: [{ text: 'Threshold, not exact', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 6, d: 6, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['RENDER'])),
              N('die', 12, 0, box(12, 0, { w: 6, d: 6, h: 5, c: 'green' }) + topText(12, 0, 5, ['GOLDEN'])),
            ],
            flows: [{ route: ['vram', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'determinism',
      title: 'Determinism',
      summary: 'Pin seeds and order so tests reproduce.',
      steps: [
        {
          short: 'Determinism',
          title: 'Same input, same output',
          body: `For reproducible golden tests, <b>pin</b> random seeds, atomics order and driver versions.
                A test that flakes because an atomic reduction ran in a different order is worse than
                no test — make the pipeline deterministic before you snapshot it.`,
          code: [
            { t: '// fixed seed, sorted atomics', hw: 'sm' },
            { t: 'pin driver + GPU model in CI', hw: 'die' },
          ],
          goals: [{ text: 'Pin everything', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', 0, 0, sm(0, 0, { w: 10, d: 10, h: 6 }) + topText(0, 0, 6, ['DETERMINISTIC'])),
              N('die', 0, 12, gpu(0, 12, { c: 'blue' })),
            ],
            flows: [{ route: ['die', 'sm'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 66 — Alignment
// ==========================================================================
const alignment = {
  id: 'alignment',
  title: 'Alignment',
  blurb: 'Structure padding and the 128-byte transaction rule.',
  lessons: [
    {
      id: 'struct-pad',
      title: 'Structure padding',
      summary: 'Compilers pad structs to satisfy alignment.',
      steps: [
        {
          short: 'Padding',
          title: 'Order your members',
          body: `A struct’s size is padded so each member is <b>aligned</b> to its size. Put the largest
                members first to minimise padding — a badly ordered struct can be half wasted space,
                inflating every array of it and the memory bandwidth to read it.`,
          code: [
            { t: 'struct { float a; double b; } // padded', hw: 'vram' },
            { t: 'struct { double b; float a; } // tight', hw: 'sm' },
          ],
          goals: [{ text: 'Largest members first', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 6, d: 6, h: 6, c: 'red' }) + topText(-12, 0, 6, ['PADDED'])),
              N('sm', 12, 0, box(12, 0, { w: 6, d: 6, h: 4, c: 'green' }) + topText(12, 0, 4, ['TIGHT'])),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: '128b',
      title: '128-byte lines',
      summary: 'Memory is fetched in 32×4-byte sectors.',
      steps: [
        {
          short: '128B',
          title: 'One transaction, 128 bytes',
          body: `The GPU moves memory in <b>128-byte cache lines</b> (four 32-byte sectors). Align data
                to 128 bytes and access it contiguously so a warp’s reads coalesce into the fewest
                transactions — the single biggest memory optimisation.`,
          code: [
            { t: 'alignas(128) float buf[N];', hw: 'vram' },
            { t: '// warp reads 128B in one go', hw: 'sm' },
          ],
          goals: [{ text: 'Align to 128 bytes', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', 0, 0, box(0, 0, { w: 14, d: 6, h: 4, c: 'violet' }) + topText(0, 0, 4, ['128B LINE'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.3 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 67 — Divergence
// ==========================================================================
const divergence = {
  id: 'divergence',
  title: 'Divergence',
  blurb: 'When a warp takes different branches, it serialises.',
  lessons: [
    {
      id: 'branch-div',
      title: 'Branch divergence',
      summary: 'A warp runs both sides of an if, one at a time.',
      steps: [
        {
          short: 'Divergence',
          title: 'One path at a time',
          body: `If threads in a warp take different <b>branches</b>, the warp executes each path with
                the others masked off — <span class="term">divergence</span>. Keep branches
                warp-uniform (all threads agree) or move the branch to warp granularity to avoid it.`,
          code: [
            { t: 'if (tid % 2) a(); else b(); // diverges', hw: 'sm' },
            { t: 'if (warp_id % 2) a(); else b(); // uniform', hw: 'die' },
          ],
          goals: [{ text: 'Keep branches warp-uniform', step: 0 }],
          scene: () => {
            const nodes = [N('die', 0, 0, gpu(0, 0, { c: 'red', w: 10, d: 10 }) + topText(0, 0, 16, ['DIVERGE']))];
            for (let i = 0; i < 8; i++) nodes.push(N('sm', -10 + i * 2.8, 12, thread(-10 + i * 2.8, 12, { c: i % 2 ? 'green' : 'yellow' })));
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'poison', rate: 1.1 }] };
          },
        },
      ],
    },
    {
      id: 'reconverge',
      title: 'Reconvergence',
      summary: 'The warp waits at the merge point.',
      steps: [
        {
          short: 'Merge',
          title: 'Meet again after the branch',
          body: `After a divergent branch the warp <b>reconverges</b> at the merge point, waiting for the
                slowest lane. Deeply nested divergence delays that merge, so flatten branches and keep
                the “fat” path short to limit the wait.`,
          code: [
            { t: 'if (c) { ... } // reconverge here', hw: 'die' },
            { t: '// warp waits for slowest lane', hw: 'sm' },
          ],
          goals: [{ text: 'Flatten to reconverge fast', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, box(0, 0, { w: 10, d: 10, h: 6, c: 'orange' }) + topText(0, 0, 6, ['MERGE'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 68 — Raster rules
// ==========================================================================
const rasterRules = {
  id: 'raster-rules',
  title: 'Raster Rules',
  blurb: 'Fill rules, scissor and how triangles become fragments.',
  lessons: [
    {
      id: 'fill-rule',
      title: 'Fill rule',
      summary: 'Top-left rule avoids double-drawn shared edges.',
      steps: [
        {
          short: 'Fill',
          title: 'Who owns the edge?',
          body: `Two triangles sharing an edge must not both draw the pixels on it. The <b>top-left
                fill rule</b> assigns each shared pixel to exactly one triangle, so no double shading
                and no cracks — a small rule that keeps meshes watertight.`,
          code: [
            { t: '// top-left edge -> this pixel', hw: 'sm' },
            { t: '// shared edge drawn once', hw: 'die' },
          ],
          goals: [{ text: 'Each pixel owned once', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 6, d: 6, h: 4, c: 'blue' }) + topText(-12, 0, 4, ['TRI A'])),
              N('die', 12, 0, box(12, 0, { w: 6, d: 6, h: 4, c: 'green' }) + topText(12, 0, 4, ['TRI B'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'msg', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'scissor',
      title: 'Scissor & viewport',
      summary: 'Clip rendering to a rectangle.',
      steps: [
        {
          short: 'Scissor',
          title: 'Draw only inside the box',
          body: `A <b>scissor</b> rectangle clips fragments outside a region — used for split-screen,
                minimaps and UI panels. The <b>viewport</b> maps NDC to window pixels; together they
                control exactly where the GPU is allowed to write.`,
          code: [
            { t: 'vkCmdSetScissor(rect)', hw: 'sm' },
            { t: '// fragments outside clipped', hw: 'die' },
          ],
          goals: [{ text: 'Clip to a rectangle', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, box(0, 0, { w: 14, d: 10, h: 4, c: 'violet' }) + topText(0, 0, 4, ['VIEWPORT'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 69 — Blending
// ==========================================================================
const blending = {
  id: 'blending',
  title: 'Blending',
  blurb: 'Alpha compositing and order-independent transparency.',
  lessons: [
    {
      id: 'alpha',
      title: 'Alpha blending',
      summary: 'src over dst, the classic composite.',
      steps: [
        {
          short: 'Alpha',
          title: 'Mix by coverage',
          body: `Standard <b>alpha</b> blending computes <b>src·α + dst·(1−α)</b>, compositing a
                translucent fragment over what is behind. It is order-sensitive: draw back-to-front,
                or the blend is wrong.`,
          code: [
            { t: 'out = src.rgb*src.a + dst*(1-src.a)', hw: 'sm' },
            { t: '// draw back to front', hw: 'die' },
          ],
          goals: [{ text: 'src over dst', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['SRC'])),
              N('die', 12, 0, box(12, 0, { w: 5, d: 5, h: 5, c: 'green' }) + topText(12, 0, 5, ['DST'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'oit',
      title: 'Order-independent',
      summary: 'Weighted-blended OIT sorts transparency for you.',
      steps: [
        {
          short: 'OIT',
          title: 'Skip the sort',
          body: `Weighted <b>order-independent transparency</b> (WBOIT) accumulates colour and weight
                in one pass, approximating correct blending without sorting — a huge win for scenes
                with lots of transparent surfaces like smoke and glass.`,
          code: [
            { t: 'acc.rgb += c*a; acc.a += a;', hw: 'sm' },
            { t: 'resolve: acc.rgb / acc.a', hw: 'die' },
          ],
          goals: [{ text: 'Blend without sorting', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', 0, 0, gpu(0, 0, { c: 'orange', w: 12, d: 10 }) + topText(0, 0, 16, ['WBOIT'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 70 — Texture compression
// ==========================================================================
const texComp = {
  id: 'tex-compression',
  title: 'Tex Compression',
  blurb: 'BCn and ASTC — 4–8× less memory, same bandwidth budget.',
  lessons: [
    {
      id: 'bcn',
      title: 'BCn formats',
      summary: 'Block-compressed desktop formats (BC1–BC7).',
      steps: [
        {
          short: 'BCn',
          title: '4×4 blocks, one palette',
          body: `Desktop GPUs use <b>BCn</b> formats: each 4×4 block becomes 4–16 bytes, so BC1 is 4-bit
                per pixel and BC7 is 8-bit with high quality. They stay compressed in VRAM and are
                decoded by fixed-function texture units for free.`,
          code: [
            { t: '// BC7: 8 bpp, high quality', hw: 'vram' },
            { t: 'texture unit decodes', hw: 'tex' },
          ],
          goals: [{ text: '4–8× smaller in VRAM', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, vram(-12, 0, { c: 'violet' })),
              N('tex', 12, 0, box(12, 0, { w: 6, d: 6, h: 6, c: 'blue' }) + topText(12, 0, 6, ['BCn'])),
            ],
            flows: [{ route: ['vram', 'tex'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'astc',
      title: 'ASTC',
      summary: 'Mobile-friendly block compression with many sizes.',
      steps: [
        {
          short: 'ASTC',
          title: 'Pick your block size',
          body: `<b>ASTC</b> (Adaptive Scalable Texture Compression) is the mobile standard: choose a
                block size from 4×4 (high quality) to 12×12 (tiny), trading quality for memory. It
                is supported across modern mobile and desktop GPUs.`,
          code: [
            { t: '// ASTC 6x6 ~ 3.56 bpp', hw: 'vram' },
            { t: 'transcode at load', hw: 'tex' },
          ],
          goals: [{ text: 'Flexible block sizes', step: 0 }],
          scene: () => ({
            nodes: [
              N('tex', 0, 0, box(0, 0, { w: 12, d: 10, h: 5, c: 'green' }) + topText(0, 0, 5, ['ASTC'])),
              N('vram', 0, 12, vram(0, 12, { c: 'blue' })),
            ],
            flows: [{ route: ['vram', 'tex'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 71 — Mesh compression
// ==========================================================================
const meshComp = {
  id: 'mesh-compression',
  title: 'Mesh Compression',
  blurb: 'meshopt and quantization — smaller, faster meshes.',
  lessons: [
    {
      id: 'meshopt',
      title: 'meshoptimizer',
      summary: 'Compress and reorder meshes for the GPU.',
      steps: [
        {
          short: 'meshopt',
          title: 'Smaller and cache-friendly',
          body: `The <b>meshoptimizer</b> library compresses vertex/index buffers and <b>reorders</b>
                vertices for better post-transform cache reuse. It also strips and simplifies meshes —
                smaller downloads and faster draws with no visible loss.`,
          code: [
            { t: 'meshopt_encodeVertexBuffer(...)', hw: 'vram' },
            { t: 'reorder for vertex cache', hw: 'sm' },
          ],
          goals: [{ text: 'Compress + reorder', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 6, d: 6, h: 5, c: 'violet' }) + topText(-12, 0, 5, ['MESH'])),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'quantize',
      title: 'Attribute quantization',
      summary: 'Store positions/normals in fewer bits.',
      steps: [
        {
          short: 'Quantize',
          title: '16-bit is usually enough',
          body: `Quantizing vertex attributes (e.g. positions to 16-bit, normals to 10-10-10) shrinks
                meshes substantially. The GPU dequantizes in the vertex shader — a tiny cost for a
                large memory and bandwidth saving.`,
          code: [
            { t: '// 16-bit positions + 10-10-10 normals', hw: 'vram' },
            { t: 'vs dequantizes', hw: 'sm' },
          ],
          goals: [{ text: 'Fewer bits per attribute', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', 0, 0, sm(0, 0, { w: 10, d: 10, h: 6 }) + topText(0, 0, 6, ['DEQUANT'])),
              N('vram', 0, 12, vram(0, 12, { c: 'orange' })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 72 — Text rendering
// ==========================================================================
const textRendering = {
  id: 'text-rendering',
  title: 'Text',
  blurb: 'Glyph atlases and SDF fonts that stay sharp at any size.',
  lessons: [
    {
      id: 'glyph-atlas',
      title: 'Glyph atlas',
      summary: 'Pack characters into one texture, draw quads.',
      steps: [
        {
          short: 'Atlas',
          title: 'One texture, many letters',
          body: `A <b>glyph atlas</b> packs rendered characters into a single texture; text is drawn as
                textured quads sampling it. One texture bind for a whole string keeps draw calls low
                and is the classic real-time text approach.`,
          code: [
            { t: '// sample glyph by uv from atlas', hw: 'tex' },
            { t: 'draw quad per character', hw: 'sm' },
          ],
          goals: [{ text: 'One texture for all glyphs', step: 0 }],
          scene: () => ({
            nodes: [
              N('tex', -12, 0, vram(-12, 0, { c: 'violet' })),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['tex', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'sdf-text',
      title: 'SDF text',
      summary: 'Signed-distance fonts scale without blur.',
      steps: [
        {
          short: 'SDF text',
          title: 'Sharp at any size',
          body: `An <b>SDF font</b> stores each glyph as a signed-distance field, so it stays crisp at any
                scale and can add outlines and shadows in the shader. It is the standard for crisp
                UI text and 3D labels.`,
          code: [
            { t: 'd = texture(sdf, uv).r;', hw: 'tex' },
            { t: 'alpha = smoothstep(0.5-.., d)', hw: 'sm' },
          ],
          goals: [{ text: 'Crisp at any scale', step: 0 }],
          scene: () => ({
            nodes: [
              N('tex', 0, 0, box(0, 0, { w: 12, d: 8, h: 4, c: 'blue' }) + topText(0, 0, 4, ['SDF FONT'])),
              N('sm', 0, 12, sm(0, 12, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['tex', 'sm'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 73 — UI rendering
// ==========================================================================
const uiRender = {
  id: 'ui-render',
  title: 'UI',
  blurb: 'Batching, overdraw and rendering a 2D interface on the GPU.',
  lessons: [
    {
      id: 'ui-batch',
      title: 'UI batching',
      summary: 'Merge many widgets into one draw call.',
      steps: [
        {
          short: 'Batch',
          title: 'One call for the whole panel',
          body: `A UI is thousands of rectangles and glyphs. <b>Batching</b> merges them into a few draw
                calls sharing one texture and pipeline, so the CPU is not the bottleneck — the key
                to smooth 2D on the GPU.`,
          code: [
            { t: '// append quads to a shared buffer', hw: 'vram' },
            { t: 'one draw for the batch', hw: 'sm' },
          ],
          goals: [{ text: 'Few draws for many widgets', step: 0 }],
          scene: () => ({
            nodes: [
              N('vram', -12, 0, box(-12, 0, { w: 6, d: 6, h: 4, c: 'violet' }) + topText(-12, 0, 4, ['QUADS'])),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['vram', 'sm'], kind: 'write', rate: 1.2 }],
          }),
        },
      ],
    },
    {
      id: 'overdraw',
      title: 'Overdraw',
      summary: 'Layered UI shades the same pixel many times.',
      steps: [
        {
          short: 'Overdraw',
          title: 'Too many transparent layers',
          body: `Stacked translucent panels cause <b>overdraw</b> — the same pixel shaded again and
                again. On mobile that is a battery killer. Trim invisible layers, clip with scissor,
                and avoid needless transparency to cut it.`,
          code: [
            { t: '// each layer shades the pixel', hw: 'sm' },
            { t: 'reduce layers / use scissor', hw: 'die' },
          ],
          goals: [{ text: 'Minimise overdraw', step: 0 }],
          scene: () => {
            const nodes = [];
            for (let i = 0; i < 4; i++) nodes.push(N('die', 0, 0, box(0, 0, { w: 12, d: 10, h: 1, z: i * 2, c: ['blue','green','orange','violet'][i] })));
            nodes.push(N('sm', 14, 10, sm(14, 10, { w: 5, d: 5, h: 6 })));
            return { nodes, flows: [{ route: ['sm', 'die'], kind: 'poison', rate: 1 }] };
          },
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 74 — Image processing
// ==========================================================================
const imageProc = {
  id: 'image-processing',
  title: 'Image Proc',
  blurb: 'Convolution and separable filters on the GPU.',
  lessons: [
    {
      id: 'convolution',
      title: 'Convolution',
      summary: 'A kernel slides over every pixel in parallel.',
      steps: [
        {
          short: 'Convolve',
          title: 'One thread per output pixel',
          body: `A <b>convolution</b> applies a small kernel (blur, sharpen, edge) to every pixel. Each
                thread computes one output from its neighbours — embarrassingly parallel, the bread
                and butter of image filters and the first layer of a CNN.`,
          code: [
            { t: 'sum = Σ kernel[k]*img[i+k]', hw: 'sm' },
            { t: 'out[i] = sum', hw: 'die' },
          ],
          goals: [{ text: 'One thread per pixel', step: 0 }],
          scene: () => ({
            nodes: [
              N('die', -12, 0, box(-12, 0, { w: 6, d: 6, h: 5, c: 'blue' }) + topText(-12, 0, 5, ['IMG'])),
              N('sm', 12, 0, sm(12, 0, { w: 8, d: 8, h: 6 })),
            ],
            flows: [{ route: ['die', 'sm'], kind: 'write', rate: 1.1 }],
          }),
        },
      ],
    },
    {
      id: 'separable',
      title: 'Separable filters',
      summary: 'Split a 2D kernel into two 1D passes.',
      steps: [
        {
          short: 'Separable',
          title: 'O(n) instead of O(n²)',
          body: `A separable kernel (Gaussian, box) factors into horizontal + vertical 1D passes. A
                13×13 blur becomes two 13-tap passes — far fewer reads and math, a classic GPU
                optimisation for blurs and bloom.`,
          code: [
            { t: 'tmp = blurH(img);  // horizontal', hw: 'sm' },
            { t: 'out = blurV(tmp);  // vertical', hw: 'die' },
          ],
          goals: [{ text: 'Two 1D passes', step: 0 }],
          scene: () => ({
            nodes: [
              N('sm', -12, 0, box(-12, 0, { w: 5, d: 5, h: 5, c: 'green' }) + topText(-12, 0, 5, ['H'])),
              N('die', 12, 0, box(12, 0, { w: 5, d: 5, h: 5, c: 'orange' }) + topText(12, 0, 5, ['V'])),
            ],
            flows: [{ route: ['sm', 'die'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
  ],
};

// ==========================================================================
// CHAPTER 75 — ML operations
// ==========================================================================
const mlOps = {
  id: 'ml-ops',
  title: 'ML Ops',
  blurb: 'GEMM and batched math — the core of deep learning.',
  lessons: [
    {
      id: 'gemm',
      title: 'GEMM',
      summary: 'General matrix multiply: C = A·B.',
      steps: [
        {
          short: 'GEMM',
          title: 'The one op that matters',
          body: `<b>GEMM</b> (general matrix multiply) dominates deep learning — every dense layer is
                one. Highly tuned, tiled, tensor-core GEMM is why GPUs train networks; libraries
                like cuBLAS squeeze out most of the peak FLOPS here.`,
          code: [
            { t: 'cublasSgemm(C, A, B, M, N, K)', hw: 'tc' },
            { t: '// tiled + tensor cores', hw: 'die' },
          ],
          goals: [{ text: 'One GEMM per layer', step: 0 }],
          scene: () => ({
            nodes: [
              N('tc', 0, 0, gpu(0, 0, { c: 'green', w: 12, d: 10 }) + topText(0, 0, 16, ['GEMM'])),
              N('die', -14, 10, box(-14, 10, { w: 4, d: 4, h: 4, c: 'blue' })),
              N('vram', 14, 10, box(14, 10, { w: 4, d: 4, h: 4, c: 'violet' })),
            ],
            flows: [{ route: ['die', 'tc'], kind: 'write', rate: 1 }, { route: ['tc', 'vram'], kind: 'write', rate: 1 }],
          }),
        },
      ],
    },
    {
      id: 'batched',
      title: 'Batched GEMM',
      summary: 'Many small matmuls at once keep the GPU full.',
      steps: [
        {
          short: 'Batched',
          title: 'Small ops, grouped',
          body: `A <b>batched</b> GEMM runs many independent matmuls in one call, filling the GPU when
                each is too small alone — common in attention heads and small-batch inference where
                a single GEMM would underutilise the SMs.`,
          code: [
            { t: 'cublasSgemmBatched(C[], A[], B[], n)', hw: 'tc' },
            { t: '// many heads at once', hw: 'die' },
          ],
          goals: [{ text: 'Group small matmuls', step: 0 }],
          scene: () => {
            const nodes = [N('tc', 0, 0, gpu(0, 0, { c: 'orange', w: 12, d: 10 }) + topText(0, 0, 16, ['BATCHED'])), ];
            for (let i = 0; i < 4; i++) nodes.push(N('vram', -12 + i * 8, 12, box(-12 + i * 8, 12, { w: 4, d: 4, h: 4, c: 'violet' })));
            return { nodes, flows: [{ route: ['vram', 'tc'], kind: 'write', rate: 1.2 }] };
          },
        },
      ],
    },
  ],
};

export const course = [foundations, memory, cuda, boardDev, advanced, performance, precision, advancedCuda, boardInDepth, debugging, memoryDeep, multiGpu, tensorCores, drivers, graphics, optimization, interconnects, concurrency, deployment, dataMovement, powerThermal, testing, emerging, portable, observability, realtime, security, toolchain, modeling, distributed, serving, quantization, pools, renderTech, colorOutput, asyncCopy, errors, smInternals, overclocking, numerics, bandwidth, textures, geometry, aa, computeShaders, tiled, vr, pathTracing, upscaling, memOrder, frameDebug, clocking, pcbDesign, apis, storage, virtualization, benchmarking, networking, containers, shaderCaches, gpuPhysics, volumetrics, procedural, assetFormats, goldenTests, alignment, divergence, rasterRules, blending, texComp, meshComp, textRendering, uiRender, imageProc, mlOps];

// ---- Practice exercises ---------------------------------------------------
// Each exercise: a prompt, a starter (buggy/naive) snippet, the task, and a
// reference solution + which hardware part it targets. Rendered on the
// Practice page with a reveal-answer toggle.
export const practice = [
  {
    id: 'p-coalesce',
    title: 'Fix the strided read',
    topic: 'Memory coalescing',
    hw: 'global memory (HBM)',
    prompt: `This kernel reads with a stride of 32, so each warp issues 32 transactions. Rewrite the index so the warp reads contiguous addresses.`,
    starter: `__global__ void stride(float* out, const float* in, int n) {\n  int i = threadIdx.x + blockIdx.x * blockDim.x;\n  out[i] = in[i * 32];   // strided\n}`,
    solution: `__global__ void coalesced(float* out, const float* in, int n) {\n  int i = threadIdx.x + blockIdx.x * blockDim.x;\n  out[i] = in[i];        // contiguous → 1 transaction\n}`,
    hint: 'Adjacent threads (0,1,2,3…) should touch adjacent addresses.',
  },
  {
    id: 'p-tile',
    title: 'Stage a shared-memory tile',
    topic: 'Shared memory',
    hw: 'shared memory / L1',
    prompt: `Add a shared-memory tile so each input element is loaded from global memory once and reused from shared memory.`,
    starter: `__global__ void scale(float* g, float k, int n) {\n  int i = threadIdx.x + blockIdx.x * blockDim.x;\n  g[i] = g[i] * k;       // rereads global\n}`,
    solution: `__global__ void scale(float* g, float k, int n) {\n  __shared__ float tile[256];\n  int i = threadIdx.x + blockIdx.x * blockDim.x;\n  tile[threadIdx.x] = g[i];\n  __syncthreads();\n  g[i] = tile[threadIdx.x] * k;\n}`,
    hint: 'Declare __shared__, load into it, __syncthreads(), then compute.',
  },
  {
    id: 'p-occupancy',
    title: 'Raise occupancy',
    topic: 'Occupancy',
    hw: 'SM (streaming multiprocessor)',
    prompt: `This block uses 4 KB of shared memory and many registers, limiting resident warps. Reduce shared usage so more blocks fit on each SM.`,
    starter: `__global__ void k(float* o) {\n  __shared__ float s[4096];   // 16 KB, too big\n  float acc[64] = {0};        // many registers\n  for (int j=0;j<64;j++) acc[j] = o[i+j];\n}`,
    solution: `__global__ void k(float* o) {\n  __shared__ float s[512];    // 2 KB → more blocks/SM\n  float acc = 0;              // one register\n  for (int j=0;j<64;j++) acc += o[i+j];\n}`,
    hint: 'Smaller shared footprint + fewer registers → higher occupancy.',
  },
  {
    id: 'p-vrm',
    title: 'Trace the power tree',
    topic: 'Board power delivery',
    hw: 'VRM / PCB',
    prompt: `Fill in the blanks so 12 V from the slot and cable reaches the die at ~1 V through the VRM.`,
    starter: `PCIE_12V ──▶ ( ____ ) ──▶ VCORE\nEPS_12V  ──▶ ( ____ ) ──▶ VCORE\nVCORE (~1.0 V) ──▶ ( ____ )`,
    solution: `PCIE_12V ──▶ ( VRM phases ) ──▶ VCORE\nEPS_12V  ──▶ ( VRM phases ) ──▶ VCORE\nVCORE (~1.0 V) ──▶ ( GPU die )`,
    hint: 'The voltage regulator module sits between 12 V and the die.',
  },
];

// Learning resources — real repos/tutorials to go deeper (the "use the codes
// from the repo" ask). Surfaced in the UI's Resources panel.
export const resources = [
  { name: 'CUDA C++ Programming Guide (NVIDIA)', url: 'https://docs.nvidia.com/cuda/cuda-c-programming-guide/', note: 'The authoritative model: grids, blocks, memory.' },
  { name: 'cuda-samples (NVIDIA)', url: 'https://github.com/NVIDIA/cuda-samples', note: 'Runnable kernels for every concept here.' },
  { name: 'tinygrad', url: 'https://github.com/tinygrad/tinygrad', note: 'A tiny, readable GPU/accelerator framework.' },
  { name: 'WebGPU Fundamentals', url: 'https://webgpufundamentals.org/', note: 'Learn GPU pipelines from JS in the browser.' },
  { name: 'The CUDA Handbook', url: 'https://github.com/ArchaicSoftware/cuda-handbook', note: 'Deep dives + code on the CUDA runtime.' },
  { name: 'How to build a GPU (course notes)', url: 'https://github.com/ GPUs-for-systems', note: 'Board + architecture study material.' },
  { name: 'designed-to-scale (interaction reference)', url: 'https://designed-to-scale.vercel.app/', note: 'The site whose isometric step-through model inspired this project.' },
];