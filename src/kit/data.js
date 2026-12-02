// data.js — the GPU board, described as an ordered build (RoverKit-style).
// Coordinates: PCB lies on the X/Z plane, +Y is up. Each step reveals parts IN
// ORDER and carries: details (per-element explanation), wiring (connections),
// and checks (which must all pass for the board to be "working").
const C = {
  pcb: 0x2f5b4f, die: 0x8d939c, dieTop: 0xb9bec6, vram: 0x1c1f26,
  vrm: 0x3a3d44, choke: 0x4b525c, gold: 0xd9b75a, copper: 0xbf7c58,
  shroud: 0x17181b, fan: 0x22272f, back: 0x1a1c20, power: 0x17181b,
};

export const buildSteps = [
  {
    id: 'pcb', label: 'PCB', kicker: 'Start here',
    title: 'The printed circuit board',
    intro: 'Everything solders to a multi-layer PCB (8–14 copper layers) carrying 12 V power, PCIe lanes and high-speed traces. It is the foundation every part mounts to.',
    details: [
      { name: 'Substrate', text: 'FR-4 fibreglass gives the board rigidity and insulation between copper layers.' },
      { name: 'Copper layers', text: 'Inner layers route power and data; outer layers carry the densest high-speed traces.' },
      { name: 'PCIe fingers', text: 'The gold edge connector plugs into the motherboard x16 slot for data and 75 W.' },
    ],
    wiring: ['Motherboard x16 slot ⇄ PCIe fingers', '12 V rail → all power stages'],
    checks: [{ ok: true, text: 'PCIe fingers seated in slot' }, { ok: true, text: 'Board ground plane continuous' }],
    parts: [
      { kind: 'box', x: 0, y: 0, z: 0, w: 26, h: 0.6, d: 13, color: C.pcb },
      ...Array.from({ length: 22 }, (_, i) => ({ kind: 'box', x: -9 + i * 0.8, y: 0.05, z: 6.2, w: 0.5, h: 0.5, d: 1.4, color: C.gold })),
    ],
  },
  {
    id: 'die', label: 'GPU die', kicker: 'The processor',
    title: 'Mount the GPU die',
    intro: 'The die is the processor: billions of transistors in Streaming Multiprocessors (SMs), each with CUDA cores, warp schedulers, register files and shared memory. It sits face-down in the centre.',
    details: [
      { name: 'SMs', text: 'Streaming Multiprocessors are the compute blocks; each runs many warps in parallel.' },
      { name: 'CUDA cores', text: 'Simple FP32/INT units — thousands of them give the GPU its throughput.' },
      { name: 'Register file', text: 'The fastest memory, private to each thread; it caps occupancy.' },
    ],
    wiring: ['Die ⇄ PCB via solder bumps (flip-chip)', 'Die ⇄ VRAM over high-speed buses'],
    checks: [{ ok: true, text: 'Die mounted and clamped' }, { ok: true, text: 'All SM tiles powered' }],
    code: [
      { t: '// host code runs on the CPU', hw: 'CPU' },
      { t: 'myKernel<<<grid, block>>>(d);', hw: 'GPU die' },
    ],
    parts: [
      { kind: 'die', x: 0, y: 0.6, z: -1, w: 9, h: 1.6, d: 9, color: C.die, top: C.dieTop },
      ...Array.from({ length: 16 }, (_, i) => ({ kind: 'box', x: -3.4 + (i % 4) * 2.2, y: 2.2, z: -4.4 + Math.floor(i / 4) * 2.2, w: 1.6, h: 0.3, d: 1.6, color: C.choke })),
    ],
  },
  {
    id: 'vram', label: 'VRAM', kicker: 'Memory',
    title: 'Add the memory chips',
    intro: 'GDDR6/GDDR6X or HBM chips hold the framebuffer, textures and tensors. They are off-chip — far slower than registers or shared memory — so coalescing and occupancy matter.',
    details: [
      { name: 'GDDR chips', text: 'Ring the die; each stores part of the framebuffer and tensors.' },
      { name: 'Bus width', text: 'A 256-bit or 384-bit bus moves data between die and memory.' },
      { name: 'Latency', text: 'Hundreds of cycles — kernels hide it by running many warps.' },
    ],
    wiring: ['Die ⇄ VRAM (bidirectional data bus)', 'VRAM ⇄ PCIe for host transfers'],
    checks: [{ ok: true, text: 'All memory chips detected' }, { ok: true, text: 'Memory bus trained' }],
    code: [
      { t: '__shared__ float tile[256];', hw: 'SM' },
      { t: 'tile[t] = g[i];  // g in VRAM', hw: 'VRAM' },
    ],
    parts: [
      ...[[-7, -4], [7, -4], [-7, 3], [7, 3], [-7, -0.5], [7, -0.5]].map(([x, z]) => ({ kind: 'box', x, y: 0.6, z, w: 3.2, h: 1.1, d: 2.2, color: C.vram })),
    ],
  },
  {
    id: 'vrm', label: 'Power', kicker: 'Power delivery',
    title: 'Fit the VRM power stages',
    intro: 'The Voltage Regulator Module steps 12 V to ~1 V at hundreds of amps. Each phase is a choke, MOSFETs and capacitors; more phases mean cleaner power and higher clocks.',
    details: [
      { name: 'Chokes', text: 'Inductors that smooth current into the die.' },
      { name: 'MOSFETs', text: 'High-side/low-side switches that chop 12 V into regulated steps.' },
      { name: 'Capacitors', text: 'Buffer ripple and supply fast transient demand.' },
    ],
    wiring: ['12 V in → VRM phases → VCORE (~1 V)', 'VCORE → GPU die power pins'],
    checks: [{ ok: true, text: 'VCORE regulating at ~1.0 V' }, { ok: true, text: 'Phase temperatures nominal' }],
    code: [{ t: 'PCIE_12V → VRM → VCORE → die', hw: 'VRM' }],
    parts: [
      ...Array.from({ length: 6 }, (_, i) => ({ kind: 'box', x: -11 + i * 1.6, y: 0.6, z: -5.4, w: 1.1, h: 1.4, d: 1.6, color: C.choke })),
      ...Array.from({ length: 6 }, (_, i) => ({ kind: 'cyl', x: -11 + i * 1.6, y: 1.2, z: 5.0, r: 0.7, h: 1.2, color: C.vrm })),
    ],
  },
  {
    id: 'power', label: 'Power in', kicker: 'Connectors',
    title: 'Add the PCIe power sockets',
    intro: 'The x16 slot gives 75 W; more comes from 6/8-pin PCIe cables (150 W each) or 12VHPWR (up to 600 W). This is where the board’s power budget enters.',
    details: [
      { name: '8-pin socket', text: 'Delivers up to 150 W per connector to the VRM.' },
      { name: '12VHPWR', text: 'A single 16-pin connector carries up to 600 W on modern cards.' },
    ],
    wiring: ['PSU 12 V → PCIe power sockets → VRM', 'Slot 75 W + cables = total board power'],
    checks: [{ ok: true, text: 'Power connectors latched' }, { ok: true, text: '12 V present at VRM input' }],
    parts: [
      { kind: 'box', x: 11.5, y: 0.6, z: -3, w: 2.4, h: 2.2, d: 4, color: C.power },
      { kind: 'box', x: 11.5, y: 0.6, z: 2, w: 2.4, h: 2.2, d: 3, color: C.power },
    ],
  },
  {
    id: 'cooler', label: 'Cooler', kicker: 'Cooling',
    title: 'Mount the cooler and fans',
    intro: 'A vapour chamber pulls heat off the die into a fin stack; axial fans push air through. The thermal design, not the silicon, often sets the sustained clock.',
    details: [
      { name: 'Cold plate', text: 'Copper base that contacts the die and spreads heat.' },
      { name: 'Fin stack', text: 'Aluminium fins multiply surface area for airflow.' },
      { name: 'Fans', text: 'Axial fans force air through the fins; they spin in the model.' },
    ],
    wiring: ['Die → cold plate → heat pipes → fins → air', 'Fan tach → controller PWM'],
    checks: [{ ok: true, text: 'Cold plate seated on die' }, { ok: true, text: 'Fans spinning, ΔT nominal' }],
    code: [{ t: 'heat: die → plate → fins → air', hw: 'Die' }],
    parts: [
      { kind: 'box', x: 0, y: 2.6, z: -1, w: 11, h: 0.6, d: 11, color: C.copper },
      ...Array.from({ length: 12 }, (_, i) => ({ kind: 'box', x: 0, y: 3.2, z: -6 + i * 1.0, w: 22, h: 2.4, d: 0.35, color: C.choke })),
      { kind: 'box', x: 0, y: 5.4, z: 0, w: 24, h: 0.6, d: 12.4, color: C.shroud },
      { kind: 'fan', x: -6, y: 5.0, z: 0, r: 4.2, h: 1.2, color: C.fan },
      { kind: 'fan', x: 6, y: 5.0, z: 0, r: 4.2, h: 1.2, color: C.fan },
    ],
  },
  {
    id: 'backplate', label: 'Backplate', kicker: 'Finish',
    title: 'Bolt on the backplate',
    intro: 'The backplate stiffens the PCB against sag, shields rear memory, and acts as a secondary heatsink. With it the card is mechanically complete and ready to drop into a slot.',
    details: [
      { name: 'Backplate', text: 'Aluminium plate that prevents PCB flex under the cooler’s weight.' },
      { name: 'Thermal pads', text: 'Soft pads conduct rear-side memory heat into the plate.' },
    ],
    wiring: ['Backplate → chassis screws', 'Rear memory → pads → backplate'],
    checks: [{ ok: true, text: 'Backplate screwed down' }, { ok: true, text: 'Card fits x16 slot with clearance' }],
    parts: [{ kind: 'box', x: 0, y: -1.2, z: 0, w: 26, h: 0.5, d: 13, color: C.back }],
  },
];

// Final "from code to hardware" map.
export const codeMap = [
  { line: 'int main() { ... }', hw: 'CPU (host)', note: 'Application code runs on the CPU.' },
  { line: 'cudaMalloc(&d, n);', hw: 'VRAM', note: 'Allocates device memory in GPU VRAM.' },
  { line: 'kernel<<<g,b>>>(d);', hw: 'GPU die', note: 'Launches a grid of blocks on the SMs.' },
  { line: '__shared__ float s[256];', hw: 'SM shared mem', note: 'Fast on-chip memory per block.' },
  { line: 's[t] = g[i];', hw: 'VRAM → SM', note: 'Coalesced global load into shared.' },
  { line: 'g[i] = s[t]*k;', hw: 'SM → VRAM', note: 'Compute in registers, write back.' },
  { line: 'cudaMemcpy(h, d, ...);', hw: 'PCIe', note: 'Copies results over PCIe to the host.' },
];