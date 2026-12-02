// data.js — the GPU board, described as an ordered build (RoverKit-style).
// Coordinates: PCB lies on the X/Z plane, +Y is up. Each step reveals parts IN
// ORDER and carries: details (per-element explanation with real-world specs),
// wiring (connections), and checks (which must all pass for the board to be
// "working"). Specs are representative of a modern high-end graphics card.
const C = {
  pcb: 0x2f5b4f, die: 0x8d939c, dieTop: 0xb9bec6, vram: 0x1c1f26,
  vrm: 0x3a3d44, choke: 0x4b525c, gold: 0xd9b75a, copper: 0xbf7c58,
  shroud: 0x17181b, fan: 0x22272f, back: 0x1a1c20, power: 0x17181b,
};

export const buildSteps = [
  {
    id: 'pcb', label: 'PCB', kicker: 'Start here',
    title: 'The printed circuit board',
    intro: 'Everything solders to a multi-layer PCB carrying 12 V power, PCIe lanes and high-speed traces. It is the foundation every part mounts to.',
    details: [
      { name: 'Substrate', spec: 'FR-4 · 10 layers · 1.6 mm · 2 oz copper', text: 'Fibreglass-epoxy laminate; inner layers are power/ground planes, outer layers route signals.' },
      { name: 'PCIe fingers', spec: 'x16 · PCIe 4.0 · 32 GB/s · 75 W', text: 'Gold-plated edge connector; plugs into the motherboard slot for data and baseline power.' },
      { name: 'Mounting holes', spec: '4× screw + 1× I/O bracket', text: 'Threaded standoffs hold the cooler; the bracket secures the card to the case and shields ports.' },
    ],
    wiring: ['Motherboard x16 slot ⇄ PCIe fingers', '12 V rail → all power stages', 'Ground planes → chassis'],
    checks: [{ ok: true, text: 'PCIe fingers seated in slot (32 GB/s link up)' }, { ok: true, text: 'Board ground plane continuous (< 10 mΩ)' }],
    parts: [
      { kind: 'box', x: 0, y: 0, z: 0, w: 26, h: 0.6, d: 13, color: C.pcb },
      ...Array.from({ length: 22 }, (_, i) => ({ kind: 'box', x: -9 + i * 0.8, y: 0.05, z: 6.2, w: 0.5, h: 0.5, d: 1.4, color: C.gold })),
    ],
  },
  {
    id: 'die', label: 'GPU die', kicker: 'The processor',
    title: 'Mount the GPU die',
    intro: 'The die is the processor: billions of transistors in Streaming Multiprocessors (SMs). It sits flip-chip (face-down) in the centre so solder bumps connect directly to the PCB.',
    details: [
      { name: 'GPU die', spec: 'e.g. 76 B transistors · 5 nm · ~600 mm²', text: 'The compute silicon; organised into SMs full of cores, schedulers and caches.' },
      { name: 'SMs', spec: 'e.g. 84 SMs · 128 CUDA cores each', text: 'Streaming Multiprocessors — the blocks that run thread blocks (CTAs).' },
      { name: 'Register file + L1', spec: '256 KB regs/SM · 128 KB L1/shared', text: 'Fastest memory; per-thread registers cap occupancy, shared/L1 is per block.' },
    ],
    wiring: ['Die ⇄ PCB via flip-chip solder bumps', 'Die ⇄ VRAM (memory controllers)', 'Die ⇄ PCIe root complex'],
    checks: [{ ok: true, text: 'Die mounted, clamped, bumps seated' }, { ok: true, text: 'All SM tiles powered & clocking' }],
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
      { name: 'Memory chips', spec: 'e.g. 12× GDDR6X 2 GB · 384-bit · ~1 TB/s', text: 'Ring the die (GDDR) or stack beside it (HBM); each stores part of the data.' },
      { name: 'Bus width', spec: '256-bit (mid) / 384-bit (high-end)', text: 'Wider bus + faster memory = more bandwidth for textures and tensors.' },
      { name: 'Latency', spec: '~300–800 cycles', text: 'Off-chip access is slow; kernels hide it by keeping many warps resident.' },
    ],
    wiring: ['Die ⇄ VRAM (bidirectional data bus)', 'VRAM ⇄ PCIe for host transfers'],
    checks: [{ ok: true, text: 'All 12 memory chips detected' }, { ok: true, text: 'Memory bus trained at rated speed' }],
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
      { name: 'Power phases', spec: 'e.g. 16–20 phases · DrMOS 70 A each', text: 'Each phase is an inductor + high/low-side MOSFETs sharing the load.' },
      { name: 'Chokes', spec: '0.15 µH · shielded', text: 'Inductors that smooth current into the die.' },
      { name: 'Capacitors', spec: 'MLCC arrays + polymer caps', text: 'Buffer ripple and supply fast transient demand from the die.' },
    ],
    wiring: ['12 V in → VRM phases → VCORE (~1 V)', 'VCORE → GPU die power pins', 'PWM controller → each phase'],
    checks: [{ ok: true, text: 'VCORE regulating at ~1.0 V, ripple < 10 mV' }, { ok: true, text: 'Phase temps nominal (< 90 °C)' }],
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
      { name: '8-pin PCIe', spec: '2× 8-pin · up to 150 W each', text: 'Latching sockets fed from the PSU; three 12 V pins + three grounds each.' },
      { name: '12VHPWR', spec: '16-pin · up to 600 W', text: 'Single compact connector on modern cards; sense pins detect cable seating.' },
    ],
    wiring: ['PSU 12 V → PCIe power sockets → VRM', 'Slot 75 W + cables = total board power (~450 W)'],
    checks: [{ ok: true, text: 'Power connectors fully latched' }, { ok: true, text: '12 V present at VRM input' }],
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
      { name: 'Cold plate', spec: 'Copper / nickel-plated · vapour chamber', text: 'Contacts the die and spreads heat to the pipes and fins.' },
      { name: 'Fin stack', spec: 'Aluminium · ~2.5-slot', text: 'Multiplies surface area so airflow can carry heat away.' },
      { name: 'Fans', spec: '2–3× axial · 0 RPM mode · PWM', text: 'Force air through the fins; the model spins them.' },
    ],
    wiring: ['Die → cold plate → heat pipes → fins → air', 'Fan tach → controller PWM'],
    checks: [{ ok: true, text: 'Cold plate seated, mount torque even' }, { ok: true, text: 'Fans spinning, ΔT over ambient nominal' }],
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
    id: 'io', label: 'I/O', kicker: 'Ports',
    title: 'Fit the I/O bracket and ports',
    intro: 'The bracket bolts to the case and holds the display outputs — HDMI and DisplayPort — that drive your monitor. It also shields the rear of the card and completes the mechanical fit into the chassis.',
    details: [
      { name: 'Display outputs', spec: 'e.g. 3× DisplayPort 1.4a + 1× HDMI 2.1', text: 'The ports that send the frame to your monitor; each supports high refresh and 4K/8K.' },
      { name: 'Bracket', spec: 'Stainless steel · 2-slot', text: 'Secures the card to the case and grounds the I/O shield.' },
    ],
    wiring: ['GPU display engine → HDMI / DisplayPort', 'Bracket → chassis screw + ground'],
    checks: [{ ok: true, text: 'Bracket screwed to chassis' }, { ok: true, text: 'Display outputs detected at full rate' }],
    parts: [
      { kind: 'box', x: 13.5, y: 0.6, z: 0, w: 1.2, h: 5, d: 12, color: C.choke },
      { kind: 'box', x: 13.5, y: 1.2, z: -3, w: 1.4, h: 2, d: 3, color: C.power },
      { kind: 'box', x: 13.5, y: 1.2, z: 3, w: 1.4, h: 2, d: 3, color: C.power },
    ],
  },
  {
    id: 'backplate', label: 'Backplate', kicker: 'Finish',
    title: 'Bolt on the backplate',
    intro: 'The backplate stiffens the PCB against sag, shields rear memory, and acts as a secondary heatsink. With it the card is mechanically complete and ready to drop into a slot.',
    details: [
      { name: 'Backplate', spec: 'Aluminium · 1.5–2 mm', text: 'Prevents PCB flex under the cooler’s weight and looks finished.' },
      { name: 'Thermal pads', spec: '6–12 W/m·K · 1 mm', text: 'Soft pads conduct rear-side memory and VRM heat into the plate.' },
    ],
    wiring: ['Backplate → chassis screws', 'Rear memory/VRM → pads → backplate'],
    checks: [{ ok: true, text: 'Backplate screwed down, no PCB bow' }, { ok: true, text: 'Card fits x16 slot with cooler clearance' }],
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