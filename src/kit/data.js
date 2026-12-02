// data.js — the GPU board, described as an ordered build.
// ---------------------------------------------------------------------------
// Modelled after RoverKit's approach: the whole object is a list of parts, and
// each build step reveals a few more parts IN ORDER. Coordinates are in a
// right-handed space where the PCB lies on the X/Z plane and +Y is up.
//
// Part kinds: 'box' (w,h,d) · 'cyl' (r,h) · 'fan' (r,h) · 'die' (w,h,d)
// ---------------------------------------------------------------------------

// palette (hex ints for three.js)
const C = {
  pcb: 0x2f5b4f,
  pcbEdge: 0x24463c,
  die: 0x8d939c,
  dieTop: 0xb9bec6,
  vram: 0x1c1f26,
  vrm: 0x3a3d44,
  choke: 0x4b525c,
  pcie: 0x2a2a2a,
  gold: 0xd9b75a,
  copper: 0xbf7c58,
  shroud: 0x17181b,
  fan: 0x22272f,
  fanBlade: 0x2c3038,
  back: 0x1a1c20,
  power: 0x17181b,
};

// Each step: { id, label, kicker, title, intro, code?, parts: [...] }
export const buildSteps = [
  {
    id: 'pcb',
    label: 'PCB',
    kicker: 'Start here',
    title: 'The printed circuit board',
    intro:
      'Everything is soldered to a multi-layer PCB — usually 8 to 14 copper layers. ' +
      'The board carries 12 V power, PCIe data lanes and thousands of high-speed ' +
      'traces between the GPU, memory and power stages. It is the foundation every ' +
      'other part mounts to.',
    parts: [
      { kind: 'box', x: 0, y: 0, z: 0, w: 26, h: 0.6, d: 13, color: C.pcb },
      // gold PCIe edge fingers (front edge)
      ...Array.from({ length: 22 }, (_, i) => ({
        kind: 'box', x: -9 + i * 0.8, y: 0.05, z: 6.2, w: 0.5, h: 0.5, d: 1.4, color: C.gold,
      })),
    ],
  },
  {
    id: 'die',
    label: 'GPU die',
    kicker: 'The processor',
    title: 'Mount the GPU die',
    intro:
      'The GPU die is the processor itself: billions of transistors organised into ' +
      'Streaming Multiprocessors (SMs), each full of CUDA cores, warp schedulers, ' +
      'register files and shared memory. It sits in the centre of the board, flipped ' +
      'face-down so its solder bumps connect directly to the PCB.',
    code: [
      { t: '// host code runs on the CPU', hw: 'host' },
      { t: 'myKernel<<<grid, block>>>(d);', hw: 'die' },
      { t: '// each block runs on one SM inside the die', hw: 'die' },
    ],
    parts: [
      { kind: 'die', x: 0, y: 0.6, z: -1, w: 9, h: 1.6, d: 9, color: C.die, top: C.dieTop },
      // a grid of SM tiles on top to hint at internal structure
      ...Array.from({ length: 16 }, (_, i) => ({
        kind: 'box', x: -3.4 + (i % 4) * 2.2, y: 2.2, z: -4.4 + Math.floor(i / 4) * 2.2,
        w: 1.6, h: 0.3, d: 1.6, color: C.choke,
      })),
    ],
  },
  {
    id: 'vram',
    label: 'VRAM',
    kicker: 'Memory',
    title: 'Add the memory chips',
    intro:
      'GDDR6/GDDR6X or HBM chips hold the framebuffer, textures and tensors. GDDR ' +
      'chips ring the die; HBM stacks sit beside it on an interposer. This memory is ' +
      'off-chip, so it is far slower than registers or shared memory — hundreds of ' +
      'cycles of latency, which is why occupancy and coalescing matter.',
    code: [
      { t: '__shared__ float tile[256]; // on-chip, fast', hw: 'die' },
      { t: 'tile[t] = g[i];            // g lives in VRAM', hw: 'vram' },
      { t: 'g[i] = tile[t] * k;        // write back to VRAM', hw: 'vram' },
    ],
    parts: [
      ...[[-7, -4], [7, -4], [-7, 3], [7, 3], [-7, -0.5], [7, -0.5]].map(([x, z]) => ({
        kind: 'box', x, y: 0.6, z, w: 3.2, h: 1.1, d: 2.2, color: C.vram,
      })),
    ],
  },
  {
    id: 'vrm',
    label: 'Power',
    kicker: 'Power delivery',
    title: 'Fit the VRM power stages',
    intro:
      'The Voltage Regulator Module steps 12 V down to roughly 1 V at hundreds of ' +
      'amps. Each phase is a choke (inductor), MOSFETs and capacitors. More phases ' +
      'spread the heat and ripple, giving the die cleaner power for high clocks.',
    code: [
      { t: '// board power tree', hw: 'vrm' },
      { t: 'PCIE_12V / EPS_12V -> VRM -> VCORE', hw: 'vrm' },
      { t: 'VCORE (~1.0 V, ~300 A) -> GPU die', hw: 'die' },
    ],
    parts: [
      ...Array.from({ length: 6 }, (_, i) => ({
        kind: 'box', x: -11 + i * 1.6, y: 0.6, z: -5.4, w: 1.1, h: 1.4, d: 1.6, color: C.choke,
      })),
      ...Array.from({ length: 6 }, (_, i) => ({
        kind: 'cyl', x: -11 + i * 1.6, y: 1.2, z: 5.0, r: 0.7, h: 1.2, color: C.vrm,
      })),
    ],
  },
  {
    id: 'power',
    label: 'Power in',
    kicker: 'Connectors',
    title: 'Add the PCIe power sockets',
    intro:
      'A x16 slot delivers up to 75 W; anything above that comes from 6- or 8-pin ' +
      'PCIe power cables (150 W each) or a 12VHPWR connector (up to 600 W). These ' +
      'feed the VRM, so the whole board’s power budget enters here.',
    parts: [
      { kind: 'box', x: 11.5, y: 0.6, z: -3, w: 2.4, h: 2.2, d: 4, color: C.power },
      { kind: 'box', x: 11.5, y: 0.6, z: 2, w: 2.4, h: 2.2, d: 3, color: C.power },
    ],
  },
  {
    id: 'cooler',
    label: 'Cooler',
    kicker: 'Cooling',
    title: 'Mount the cooler and fans',
    intro:
      'A vapour chamber or heat-pipe base pulls heat off the die into a fin stack; ' +
      'axial fans push air through. The cooler is often the biggest, heaviest part — ' +
      'and the thermal design, not the silicon, frequently sets the sustained clock.',
    code: [
      { t: '// heat flows die -> cold plate -> fins -> air', hw: 'die' },
    ],
    parts: [
      // cold plate over the die
      { kind: 'box', x: 0, y: 2.6, z: -1, w: 11, h: 0.6, d: 11, color: C.copper },
      // fin stack
      ...Array.from({ length: 12 }, (_, i) => ({
        kind: 'box', x: 0, y: 3.2, z: -6 + i * 1.0, w: 22, h: 2.4, d: 0.35, color: C.choke,
      })),
      // shroud
      { kind: 'box', x: 0, y: 5.4, z: 0, w: 24, h: 0.6, d: 12.4, color: C.shroud },
      // two fans
      { kind: 'fan', x: -6, y: 5.0, z: 0, r: 4.2, h: 1.2, color: C.fan },
      { kind: 'fan', x: 6, y: 5.0, z: 0, r: 4.2, h: 1.2, color: C.fan },
    ],
  },
  {
    id: 'backplate',
    label: 'Backplate',
    kicker: 'Finish',
    title: 'Bolt on the backplate',
    intro:
      'The backplate stiffens the PCB against sag, shields the memory on the rear, ' +
      'and often acts as a secondary heatsink. With it the card is mechanically ' +
      'complete — a full graphics card you could drop into a PCIe slot.',
    parts: [
      { kind: 'box', x: 0, y: -1.2, z: 0, w: 26, h: 0.5, d: 13, color: C.back },
    ],
  },
];

// Code → hardware map used by the final "how code maps to hardware" step.
export const codeMap = [
  { line: 'int main() { ... }', hw: 'CPU (host)', note: 'Application code runs on the CPU.' },
  { line: 'cudaMalloc(&d, n);', hw: 'VRAM', note: 'Allocates device memory in GPU VRAM.' },
  { line: 'kernel<<<g,b>>>(d);', hw: 'GPU die', note: 'Launches a grid of blocks on the SMs.' },
  { line: '__shared__ float s[256];', hw: 'SM shared mem', note: 'Fast on-chip memory per block.' },
  { line: 's[t] = g[i];', hw: 'VRAM → SM', note: 'Coalesced global load into shared.' },
  { line: 'g[i] = s[t]*k;', hw: 'SM → VRAM', note: 'Compute in registers, write back.' },
  { line: 'cudaMemcpy(h, d, ...);', hw: 'PCIe', note: 'Copies results over PCIe to the host.' },
];