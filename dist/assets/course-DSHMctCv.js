import"./modulepreload-polyfill-B5Qt9EMX.js";const _=e=>Math.round(e*100)/100;function V(e,t,s=0){return[_(14*(e+t)),_(7*(e-t)-s)]}const te=(e,t,s=0)=>{const[n,o]=V(e,t,s);return`matrix(1 -0.5 0 1 ${n} ${o})`},Y={colors:{yellow:{top:"#F6CD82",left:"#E4B25E",right:"#C9963F",text:"#5a4123"},blue:{top:"#A9C5E8",left:"#8AA9D0",right:"#6E8CB4",text:"#2b3a52"},green:{top:"#B3D79F",left:"#95BC80",right:"#789E63",text:"#2f4526"},violet:{top:"#CBBAE6",left:"#AE9BCB",right:"#9080AE",text:"#3f3350"},orange:{top:"#F3B47F",left:"#DB9A63",right:"#C07F49",text:"#5a3a1f"},red:{top:"#F0A6A0",left:"#D98A84",right:"#BE6F69",text:"#5a2622"}}};function O(e){return Y.colors[e]||Y.colors.blue}function b(e,t,{w:s=6,d:n=6,h:o=20,z:d=0,c:g="blue",stroke:m="#1d1b18"}={}){const p=O(g),u=(f,$,w)=>V(e+f,t+$,d+w),l=u(0,0,o),k=u(s,0,o),v=u(s,n,o),x=u(0,n,o),M=u(s,0,0),S=u(s,n,0),L=u(0,n,0),h=(f,$)=>`<polygon points="${f.map(w=>w.join(",")).join(" ")}" fill="${$}" stroke="${m}" stroke-width="1.5" stroke-linejoin="round"/>`;return[h([k,v,S,M],p.right),h([x,v,S,L],p.left),h([l,k,v,x],p.top)].join("")}function z(e,t,{r:s=4,h:n=24,z:o=0,c:d="violet",stroke:g="#1d1b18"}={}){const m=O(d),[p,u]=V(e,t,o+n),[l,k]=V(e,t,o),v=s*.5,x=s;return[`<path d="M${_(p-x)} ${_(u)} L${_(l-x)} ${_(k)} A${x} ${v} 0 0 0 ${_(l+x)} ${_(k)} L${_(p+x)} ${_(u)} Z" fill="${m.left}" stroke="${g}" stroke-width="1.5"/>`,`<ellipse cx="${_(p)}" cy="${_(u)}" rx="${x}" ry="${v}" fill="${m.top}" stroke="${g}" stroke-width="1.5"/>`].join("")}function i(e,t,s,n,{c:o="blue",size:d=11}={}){const g=O(o),m=n.map((p,u)=>`<tspan x="0" y="${u*(d+2)}">${p}</tspan>`).join("");return`<g transform="${te(e,t,s)}"><text font-size="${d}" fill="${g.text}" font-family="ui-monospace,Menlo,monospace" font-weight="600">${m}</text></g>`}const C=(e,t,s={})=>b(e,t,{w:7,d:7,h:16,c:"green",...s}),U=(e,t,s={})=>z(e,t,{r:3.4,h:22,c:"violet",...s}),Z=(e,t,s={})=>b(e,t,{w:22,d:12,h:3,c:"blue",...s}),D=(e,t,s={})=>b(e,t,{w:4,d:4,h:8,c:"orange",...s});function R(e,t,{c:s="yellow",label:n=""}={}){const o=O(s),[d,g]=V(e,t,0),m=`<circle cx="${_(d)}" cy="${_(g-22)}" r="4.5" fill="${o.top}" stroke="#1d1b18" stroke-width="1.4"/>`,p=`<path d="M${_(d-5)} ${_(g-16)} q5 -3 10 0 l1 12 h-12 Z" fill="${o.left}" stroke="#1d1b18" stroke-width="1.4" stroke-linejoin="round"/>`,u=n?`<text x="${_(d)}" y="${_(g+8)}" font-size="9" text-anchor="middle" fill="#6f6961" font-family="ui-monospace,monospace">${n}</text>`:"";return m+p+u}const a=(e,t,s,n)=>({id:e,x:t,y:s,svg:n}),se={id:"foundations",title:"Foundations",blurb:"What a GPU actually is, and why it is built the opposite way to a CPU.",lessons:[{id:"cpu-vs-gpu",title:"CPU vs GPU",summary:"A few fast cores versus thousands of simple ones.",steps:[{short:"The two designs",title:"Two ways to spend a transistor budget",body:`A <span class="term">CPU</span> has a handful of powerful cores with big caches and
                branch predictors — it is <em>latency</em>-optimised. A <span class="term">GPU</span>
                has thousands of tiny cores and very little cache — it is <em>throughput</em>-optimised.
                Same silicon, opposite trade-off.`,goals:[{text:"CPU = few strong cores",step:0},{text:"GPU = many weak cores",step:1}],scene:()=>({nodes:[a("cpu",-8,0,C(-8,0,{c:"blue"})+i(-8,0,16,["CPU","4 cores"])),a("gpu",8,0,C(8,0,{c:"green",w:9,d:9})+i(8,0,16,["GPU","4096 cores"]))],flows:[]})},{short:"SIMT",title:"One instruction, thousands of threads",body:`GPUs run <span class="term">SIMT</span> — Single Instruction, Multiple Threads.
                Threads are grouped into <span class="term">warps</span> (32 on NVIDIA) that all
                execute the same instruction in lock-step, each on its own data.`,goals:[{text:"Threads share one instruction",step:0}],scene:()=>{const e=[];for(let t=0;t<8;t++)e.push(a("t"+t,-10+t*3,0,R(-10+t*3,0,{c:"yellow"})));return e.push(a("ctl",0,10,C(0,10,{c:"orange",w:8,d:4,h:10})+i(0,10,10,["WARP","add"]))),{nodes:e,flows:[{route:["ctl","t0","t1","t2","t3"],kind:"msg",rate:1.2}]}}}]}]},oe={id:"memory",title:"Memory Hierarchy",blurb:"Registers, shared memory, L2 and HBM — fast and small at the top, big and slow at the bottom.",lessons:[{id:"mem-tiers",title:"The memory pyramid",summary:"Every level is bigger and slower than the one above it.",steps:[{short:"The pyramid",title:"Four tiers of GPU memory",body:`From fastest to slowest: <b>registers</b> (per-thread), <b>shared / L1</b> (per-block),
                <b>L2</b> (whole die), and <b>HBM / GDDR</b> (off-chip). Bandwidth drops and latency
                rises as you go down. Hover a line to jump to the memory level it touches.`,code:[{t:"__global__ void scale(float* g, float k) {",hw:null},{t:"  __shared__ float tile[256];   // shared / L1",hw:"s1"},{t:"  float r = g[i] * k;          // register r",hw:"reg"},{t:"  tile[tid] = r;               // on-chip",hw:"s1"},{t:"  g[i] = tile[tid];            // global / HBM",hw:"hbm"}],goals:[{text:"Registers: ~0 cycles",step:0},{text:"HBM: hundreds of cycles",step:1}],scene:()=>({nodes:[a("reg",0,-12,b(0,-12,{w:5,d:5,h:8,c:"green"})+i(0,-12,8,["REG"])),a("s1",-9,-2,b(-9,-2,{w:5,d:5,h:12,c:"yellow"})+i(-9,-2,12,["SMEM"])),a("l2",9,-2,b(9,-2,{w:6,d:6,h:16,c:"orange"})+i(9,-2,16,["L2"])),a("hbm",0,10,U(0,10,{c:"violet",h:26}))],flows:[{route:["hbm","l2"],kind:"write",rate:.7},{route:["l2","s1"],kind:"write",rate:.9},{route:["s1","reg"],kind:"write",rate:1.3}]})}]}]},ae={id:"cuda",title:"CUDA Model",blurb:"Grids, blocks and threads — how you map a problem onto the hardware.",lessons:[{id:"grid-block-thread",title:"Grid · Block · Thread",summary:"A three-level launch hierarchy.",steps:[{short:"The hierarchy",title:"Threads live in blocks, blocks live in a grid",body:`You launch a <span class="term">kernel</span> as a <b>grid</b> of <b>blocks</b>, each block
                holding many <b>threads</b>. Blocks are the unit the scheduler hands to an SM, so a
                block never spans two SMs. Hover a code line to see which hardware part runs it.`,code:[{t:"__global__ void add(int n, float* out) {",hw:null},{t:"  int i = blockIdx.x * blockDim.x + threadIdx.x;",hw:"grid"},{t:"  if (i < n) out[i] = a[i] + b[i];",hw:"blk0"},{t:"}",hw:null},{t:"add<<<blocksPerGrid, threadsPerBlock>>>(n, out);",hw:"grid"}],goals:[{text:"Thread → Block → Grid",step:0},{text:"One block runs on one SM",step:1}],scene:()=>{const e=[a("grid",0,12,Z(0,12,{w:20,d:10})+i(0,12,3,["GRID"]))];let t=0;for(let s=0;s<4;s++){const n=-9+s%2*10,o=-4+Math.floor(s/2)*8;e.push(a("blk"+s,n,o,D(n,o)+i(n,o,8,["block"])));for(let d=0;d<3;d++)e.push(a("th"+t,n-2+d*2,o-2,R(n-2+d*2,o-2,{c:"yellow"}))),t++}return{nodes:e,flows:[{route:["grid","blk0"],kind:"msg",rate:1},{route:["grid","blk3"],kind:"msg",rate:1}]}}},{short:"Coalescing",title:"Adjacent threads, adjacent memory",body:`A warp reads best when its 32 threads touch <b>contiguous</b> addresses — one memory
                transaction. Scattered access is <span class="term">uncoalesced</span> and gets split
                into many transactions. Hover a thread to see the address it fetches.`,code:[{t:"// coalesced: threads read a[i], a[i+1], a[i+2]...",hw:"m0"},{t:"  out[i] = a[i];            // 1 transaction / warp",hw:"t0"},{t:"// strided: threads read a[i], a[i+32]...",hw:"m3"},{t:"  out[i] = a[i * 32];       // 32 transactions",hw:"t1"}],goals:[{text:"Coalesced = 1 transaction",step:0},{text:"Strided = many",step:1}],scene:()=>{const e=[];for(let t=0;t<6;t++)e.push(a("m"+t,-12+t*4,8,U(-12+t*4,8,{r:2,h:14,c:t<3?"violet":"blue"})));for(let t=0;t<3;t++)e.push(a("t"+t,-12+t*4,-4,R(-12+t*4,-4,{c:"yellow"})));return{nodes:e,flows:[{route:["t0","m0"],kind:"write",rate:1.4},{route:["t1","m1"],kind:"write",rate:1.4},{route:["t2","m2"],kind:"write",rate:1.4}]}}}]},{id:"occupancy",title:"Occupancy",summary:"How many warps can hide memory latency on each SM.",steps:[{short:"Latency hiding",title:"More resident warps = less waiting",body:`An SM keeps several warps “resident” and swaps to a ready one when another stalls on
                memory. <span class="term">Occupancy</span> is the fraction of that capacity you use.
                Too few registers or too much shared memory per block lowers it.`,code:[{t:"__global__ void k(float* o) {",hw:null},{t:"  __shared__ float s[1024];   // big shared → fewer blocks",hw:"s1"},{t:"  float acc = 0;              // registers limit warps",hw:"reg"},{t:"  for (int j=0;j<8;j++) acc += o[i+j];",hw:"sm"}],goals:[{text:"Registers & shared limit occupancy",step:0}],scene:()=>{const e=[a("sm",0,0,D(0,0,{w:12,d:12,h:10})+i(0,0,10,["SM","warps"]))];for(let t=0;t<6;t++)e.push(a("w"+t,-8+t*3.2,-10,R(-8+t*3.2,-10,{c:t<4?"green":"blue"})));return e.push(a("s1",12,6,b(12,6,{w:4,d:4,h:8,c:"yellow"}))),e.push(a("reg",-12,6,b(-12,6,{w:4,d:4,h:8,c:"green"}))),{nodes:e,flows:[{route:["reg","sm"],kind:"write",rate:1},{route:["s1","sm"],kind:"write",rate:.8}]}}}]},{id:"tiling",title:"Shared-memory tiling",summary:"Stage a tile in fast memory, reuse it, then write once.",steps:[{short:"Tiles",title:"Load once, reuse many times",body:`A naive multiply rereads global memory for every reuse. <span class="term">Tiling</span>
                loads a block-sized tile into <b>shared memory</b>, reuses it from there, and writes
                the result once — cutting HBM traffic dramatically.`,code:[{t:"__shared__ float As[32], Bs[32];",hw:"s1"},{t:"As[t] = A[row*K + t];  // 1 global load",hw:"hbm"},{t:"Bs[t] = B[t*N + col];",hw:"hbm"},{t:"__syncthreads();",hw:"sm"},{t:"for (k) acc += As[k]*Bs[k]; // from shared",hw:"s1"}],goals:[{text:"Shared tile cuts global traffic",step:0}],scene:()=>({nodes:[a("hbm",0,12,U(0,12,{c:"violet",h:24})),a("s1",0,0,b(0,0,{w:10,d:10,h:8,c:"yellow"})+i(0,0,8,["SMEM TILE"])),a("sm",0,-12,D(0,-12,{w:10,d:10,h:8})+i(0,-12,8,["SM"]))],flows:[{route:["hbm","s1"],kind:"write",rate:.6},{route:["s1","sm"],kind:"write",rate:1.4}]})}]}]},ne={id:"board",title:"Board Development",blurb:"The physical card: PCB, PCIe, power stages, VRAM and cooling.",lessons:[{id:"card-anatomy",title:"Anatomy of a graphics card",summary:"Every component on the PCB and what it does.",steps:[{short:"The board",title:"What is on the PCB",body:`A graphics card is a <b>PCB</b> carrying the <b>GPU die</b>, a ring of <b>VRAM</b> chips,
                a <b>power stage (VRM)</b>, a <b>PCIe connector</b>, and a <b>cooler</b> on top.`,goals:[{text:"GPU + VRAM + VRM + PCIe",step:0},{text:"Cooler sits above the die",step:1}],scene:()=>{const e=[a("pcb",0,0,Z(0,0)+i(0,0,3,["PCB"]))];return e.push(a("die",0,0,C(0,0,{c:"green",w:8,d:8,h:6,z:3})+i(0,0,9,["GPU DIE"]))),[[-8,-4],[8,-4],[-8,4],[8,4]].forEach((s,n)=>e.push(a("v"+n,s[0],s[1],U(s[0],s[1],{r:2.4,h:8,z:3,c:"violet"})))),e.push(a("vrm",-10,0,b(-10,0,{w:3,d:6,h:5,z:3,c:"orange"})+i(-10,0,8,["VRM"]))),e.push(a("pcie",11,0,b(11,0,{w:3,d:9,h:2,z:3,c:"yellow"}))),{nodes:e,flows:[{route:["pcie","vrm","die"],kind:"write",rate:.8},{route:["die","v0"],kind:"write",rate:1.1},{route:["die","v3"],kind:"write",rate:1.1}]}}},{short:"Power delivery",title:"The VRM turns 12 V into ~1 V",body:`The <span class="term">VRM</span> (voltage regulator module) steps the 12 V from the
                PCIe slot and power cables down to the ~1 V the die needs, at hundreds of amps.
                More phases = cleaner, cooler power.`,code:[{t:"// board power tree (schematic view)",hw:null},{t:"PCIE_12V  ──▶ VRM phases ──▶ VCORE",hw:"vrm"},{t:"EPS_12V   ──▶ VRM phases ──▶ VCORE",hw:"src"},{t:"VCORE (~1.0 V, ~300 A) ──▶ GPU die",hw:"die"}],goals:[{text:"12 V → ~1 V at high current",step:0}],scene:()=>({nodes:[a("src",-12,0,z(-12,0,{r:3,h:10,c:"red"})+i(-12,0,10,["12V"])),a("vrm",0,0,b(0,0,{w:8,d:6,h:8,c:"orange"})+i(0,0,8,["VRM","phases"])),a("die",12,0,C(12,0,{c:"green"})+i(12,0,16,["1.0V"]))],flows:[{route:["src","vrm"],kind:"write",rate:.9},{route:["vrm","die"],kind:"write",rate:1.2}]})},{short:"Cooling",title:"Heat is the limit",body:`A 350 W card dumps heat into a <b>vapour chamber</b> and fin stack; fans push air through.
                The <span class="term">thermal</span> design, not the silicon, often sets the clock speed.`,goals:[{text:"Die → cold plate → fins → air",step:0}],scene:()=>({nodes:[a("die",0,0,C(0,0,{c:"red"})+i(0,0,16,["DIE"])),a("plate",0,0,b(0,0,{w:10,d:10,h:2,z:18,c:"blue"})),a("fin",0,0,b(0,0,{w:10,d:10,h:8,z:20,c:"violet"})+i(0,0,28,["FINS"]))],flows:[{route:["die","plate"],kind:"mine",rate:.8},{route:["plate","fin"],kind:"mine",rate:1}]})},{short:"PCIe lanes",title:"The PCIe link is a bundle of lanes",body:`The card talks to the CPU over <span class="term">PCIe</span>: a x16 slot is 16 lanes,
                each a differential pair. Generation 4 runs ~2 GB/s per lane per direction — a x16
                Gen4 link is ~32 GB/s. Fewer lanes (x8, x4) bottleneck transfers.`,code:[{t:"// host <-> device over PCIe",hw:null},{t:"cudaMemcpy(d, h, n, cudaMemcpyHostToDevice);",hw:"pcie"},{t:"// 16 lanes * ~2 GB/s (Gen4) ≈ 32 GB/s",hw:"pcie"},{t:"kernel<<<g, b>>>(d);   // compute on die",hw:"die"}],goals:[{text:"x16 Gen4 ≈ 32 GB/s",step:0}],scene:()=>{const e=[a("cpu",-14,0,C(-14,0,{c:"blue"})+i(-14,0,16,["CPU"])),a("die",14,0,C(14,0,{c:"green"})+i(14,0,16,["GPU"]))];for(let t=0;t<8;t++)e.push(a("pcie",-10+t*2.8,0,b(-10+t*2.8,0,{w:1.4,d:6,h:2,c:"yellow"})));return{nodes:e,flows:[{route:["cpu","pcie","die"],kind:"msg",rate:1.2}]}}}]}]},re={id:"advanced",title:"Advanced",blurb:"Tensor cores, ray tracing and scaling across many GPUs.",lessons:[{id:"tensor-cores",title:"Tensor cores",summary:"Hardware that does a whole matrix multiply in one cycle.",steps:[{short:"Matrix units",title:"A 4×4 multiply as one instruction",body:`A <span class="term">tensor core</span> performs a small matrix-multiply-accumulate
                (D = A·B + C) in a single clock. This is why GPUs dominate deep-learning training
                and inference.`,code:[{t:"wmma::fragment a, b, c;      // register tiles",hw:"tc"},{t:"load_matrix_sync(a, A);      // from shared",hw:"a"},{t:"load_matrix_sync(b, B);",hw:"b"},{t:"mma_sync(c, a, b, c);        // ONE tensor-core op",hw:"tc"},{t:"store_matrix_sync(C, c);     // write back",hw:"c"}],goals:[{text:"One instruction = one matmul",step:0}],scene:()=>({nodes:[a("a",-12,-4,b(-12,-4,{w:5,d:5,h:6,c:"blue"})+i(-12,-4,6,["A"])),a("b",-12,4,b(-12,4,{w:5,d:5,h:6,c:"violet"})+i(-12,4,6,["B"])),a("tc",2,0,C(2,0,{c:"green",w:8,d:8})+i(2,0,16,["TENSOR CORE"])),a("c",14,0,b(14,0,{w:5,d:5,h:6,c:"orange"})+i(14,0,6,["C"]))],flows:[{route:["a","tc"],kind:"write",rate:1},{route:["b","tc"],kind:"write",rate:1},{route:["tc","c"],kind:"write",rate:1.2}]})}]},{id:"multi-gpu",title:"Scaling to many GPUs",summary:"NVLink and PCIe tie cards together.",steps:[{short:"NVLink",title:"Cards talk over a fast interconnect",body:`Multiple GPUs are joined by <span class="term">NVLink</span> (up to ~900 GB/s) so they
                can exchange tensors without going through the CPU. PCIe is the slower fallback.`,goals:[{text:"NVLink ≫ PCIe for GPU-to-GPU",step:0}],scene:()=>({nodes:[a("g0",-10,0,C(-10,0,{c:"green"})+i(-10,0,16,["GPU 0"])),a("g1",10,0,C(10,0,{c:"green"})+i(10,0,16,["GPU 1"])),a("g2",0,10,C(0,10,{c:"green"})+i(0,10,16,["GPU 2"]))],flows:[{route:["g0","g1"],kind:"msg",rate:1.3},{route:["g1","g2"],kind:"msg",rate:1.3},{route:["g2","g0"],kind:"msg",rate:1.3}]})}]}]},ie={id:"performance",title:"Performance",blurb:"Reductions, atomics and the memory-access patterns that decide speed.",lessons:[{id:"reduction",title:"Parallel reduction",summary:"Sum a million numbers in log₂(n) steps, not n.",steps:[{short:"Tree reduction",title:"Halve the work every step",body:`A <span class="term">reduction</span> (sum, max, min) is inherently serial if done by one
                thread. In parallel, adjacent threads combine in a tree: after <b>log₂(n)</b> steps the
                whole array collapses to one value. Each step uses shared memory to exchange partials.`,code:[{t:"for (int s = blockDim.x/2; s; s >>= 1) {",hw:"s1"},{t:"  if (tid < s) tdata[tid] += tdata[tid+s];",hw:"s1"},{t:"  __syncthreads();",hw:"s1"},{t:"}",hw:null}],goals:[{text:"log₂(n) steps, not n",step:0}],scene:()=>{const e=[a("s1",0,0,b(0,0,{w:12,d:10,h:6,c:"yellow"})+i(0,0,6,["SHARED"]))];for(let t=0;t<8;t++)e.push(a("t"+t,-10+t*2.8,-10,R(-10+t*2.8,-10,{c:"green"})));return{nodes:e,flows:[{route:["t0","s1"],kind:"write",rate:1.2},{route:["t1","s1"],kind:"write",rate:1.2},{route:["s1","t7"],kind:"msg",rate:.8}]}}}]},{id:"atomics",title:"Atomics & contention",summary:"When many threads update one counter, they serialise.",steps:[{short:"Contention",title:"One address, many writers",body:`<span class="term">Atomic</span> operations (add, min, max) are indivisible, so a hot counter
                becomes a serial bottleneck. Contention scales badly: prefer per-thread partial sums and
                reduce, or shard the counter, to avoid hammering one address.`,code:[{t:"atomicAdd(&counter, 1);   // serialised",hw:"counter"},{t:"// better: local sum, then one atomicAdd",hw:"t0"}],goals:[{text:"Hot atomics serialise",step:0}],scene:()=>{const e=[a("counter",0,0,z(0,0,{r:3,h:14,c:"red"})+i(0,0,14,["CTR"]))];for(let t=0;t<6;t++)e.push(a("t"+t,-12+t*4.8,-8,R(-12+t*4.8,-8,{c:"yellow"})));return{nodes:e,flows:Array.from({length:6},(t,s)=>({route:["t"+s,"counter"],kind:"poison",rate:.9}))}}}]}]},ce={id:"precision",title:"Precision & Cores",blurb:"Specialised units for AI and graphics, and the formats they eat.",lessons:[{id:"formats",title:"Number formats",summary:"FP32, TF32, FP16, BF16, FP8 — speed vs range vs precision.",steps:[{short:"Formats",title:"Fewer bits, more throughput",body:`Lower-precision formats move and compute faster. <b>FP32</b> is full precision;
                <b>TF32/FP16/BF16</b> trade bits for speed on tensor cores; <b>FP8</b> doubles
                throughput again for inference. Choose based on the accuracy your model tolerates.`,code:[{t:"wmma::precision::bfloat16 a;   // 16-bit",hw:"tc"},{t:"mma_sync(c, a, b, c);          // tensor core",hw:"tc"}],goals:[{text:"Lower precision = higher throughput",step:0}],scene:()=>({nodes:[a("fp32",-12,0,b(-12,0,{w:4,d:4,h:10,c:"blue"})+i(-12,0,10,["FP32"])),a("fp16",0,0,b(0,0,{w:4,d:4,h:7,c:"green"})+i(0,0,7,["FP16"])),a("fp8",12,0,b(12,0,{w:4,d:4,h:4,c:"yellow"})+i(12,0,4,["FP8"])),a("tc",0,12,C(0,12,{c:"violet",w:10,d:6,h:8})+i(0,12,8,["TENSOR CORE"]))],flows:[{route:["fp16","tc"],kind:"write",rate:1.2},{route:["fp8","tc"],kind:"write",rate:1.4}]})}]},{id:"rt-cores",title:"Ray tracing cores",summary:"Dedicated hardware to walk the BVH and test rays.",steps:[{short:"RT cores",title:"A ray per pixel, a tree to walk",body:`<span class="term">RT cores</span> accelerate ray–scene intersection by traversing a
                <b>BVH</b> (bounding-volume hierarchy). They free the general SMs to shade while the
                RT unit reports which triangles a ray hits — the basis of real-time ray tracing.`,code:[{t:"rayQueryEXT q; q.trace(ray, accel);",hw:"rt"},{t:"// RT core walks the BVH, SM shades hits",hw:"sm"}],goals:[{text:"RT cores traverse the BVH",step:0}],scene:()=>({nodes:[a("rt",0,0,C(0,0,{c:"orange",w:8,d:8})+i(0,0,16,["RT CORE"])),a("bvh",0,12,b(0,12,{w:10,d:8,h:8,c:"violet"})+i(0,12,8,["BVH"])),a("sm",12,0,D(12,0,{w:6,d:6,h:8})+i(12,0,8,["SM"]))],flows:[{route:["rt","bvh"],kind:"msg",rate:1},{route:["bvh","rt"],kind:"write",rate:1},{route:["rt","sm"],kind:"write",rate:1.2}]})}]}]},W=[se,oe,ae,ne,re,ie,ce],le=[{id:"p-coalesce",title:"Fix the strided read",topic:"Memory coalescing",hw:"global memory (HBM)",prompt:"This kernel reads with a stride of 32, so each warp issues 32 transactions. Rewrite the index so the warp reads contiguous addresses.",starter:`__global__ void stride(float* out, const float* in, int n) {
  int i = threadIdx.x + blockIdx.x * blockDim.x;
  out[i] = in[i * 32];   // strided
}`,solution:`__global__ void coalesced(float* out, const float* in, int n) {
  int i = threadIdx.x + blockIdx.x * blockDim.x;
  out[i] = in[i];        // contiguous → 1 transaction
}`,hint:"Adjacent threads (0,1,2,3…) should touch adjacent addresses."},{id:"p-tile",title:"Stage a shared-memory tile",topic:"Shared memory",hw:"shared memory / L1",prompt:"Add a shared-memory tile so each input element is loaded from global memory once and reused from shared memory.",starter:`__global__ void scale(float* g, float k, int n) {
  int i = threadIdx.x + blockIdx.x * blockDim.x;
  g[i] = g[i] * k;       // rereads global
}`,solution:`__global__ void scale(float* g, float k, int n) {
  __shared__ float tile[256];
  int i = threadIdx.x + blockIdx.x * blockDim.x;
  tile[threadIdx.x] = g[i];
  __syncthreads();
  g[i] = tile[threadIdx.x] * k;
}`,hint:"Declare __shared__, load into it, __syncthreads(), then compute."},{id:"p-occupancy",title:"Raise occupancy",topic:"Occupancy",hw:"SM (streaming multiprocessor)",prompt:"This block uses 4 KB of shared memory and many registers, limiting resident warps. Reduce shared usage so more blocks fit on each SM.",starter:`__global__ void k(float* o) {
  __shared__ float s[4096];   // 16 KB, too big
  float acc[64] = {0};        // many registers
  for (int j=0;j<64;j++) acc[j] = o[i+j];
}`,solution:`__global__ void k(float* o) {
  __shared__ float s[512];    // 2 KB → more blocks/SM
  float acc = 0;              // one register
  for (int j=0;j<64;j++) acc += o[i+j];
}`,hint:"Smaller shared footprint + fewer registers → higher occupancy."},{id:"p-vrm",title:"Trace the power tree",topic:"Board power delivery",hw:"VRM / PCB",prompt:"Fill in the blanks so 12 V from the slot and cable reaches the die at ~1 V through the VRM.",starter:`PCIE_12V ──▶ ( ____ ) ──▶ VCORE
EPS_12V  ──▶ ( ____ ) ──▶ VCORE
VCORE (~1.0 V) ──▶ ( ____ )`,solution:`PCIE_12V ──▶ ( VRM phases ) ──▶ VCORE
EPS_12V  ──▶ ( VRM phases ) ──▶ VCORE
VCORE (~1.0 V) ──▶ ( GPU die )`,hint:"The voltage regulator module sits between 12 V and the die."}],de=[{name:"CUDA C++ Programming Guide (NVIDIA)",url:"https://docs.nvidia.com/cuda/cuda-c-programming-guide/",note:"The authoritative model: grids, blocks, memory."},{name:"cuda-samples (NVIDIA)",url:"https://github.com/NVIDIA/cuda-samples",note:"Runnable kernels for every concept here."},{name:"tinygrad",url:"https://github.com/tinygrad/tinygrad",note:"A tiny, readable GPU/accelerator framework."},{name:"WebGPU Fundamentals",url:"https://webgpufundamentals.org/",note:"Learn GPU pipelines from JS in the browser."},{name:"The CUDA Handbook",url:"https://github.com/ArchaicSoftware/cuda-handbook",note:"Deep dives + code on the CUDA runtime."},{name:"How to build a GPU (course notes)",url:"https://github.com/ GPUs-for-systems",note:"Board + architecture study material."},{name:"designed-to-scale (interaction reference)",url:"https://designed-to-scale.vercel.app/",note:"The site whose isometric step-through model inspired this project."}],Q={write:"#3f4c2b",msg:"#2b3a52",mine:"#8f2a22",poison:"#8f2a22",req:"#5a4123"},he={write:"data / write",msg:"control / message",mine:"heat / loss",poison:"fault",req:"request"};function pe(e){const{nodes:t=[],flows:s=[]}=e,n=new Map;let o=1e9,d=1e9,g=-1e9,m=-1e9;const p=t.map(v=>{const[x,M]=V(v.x,v.y,0);n.set(v.id,[x,M]),o=Math.min(o,x-160),g=Math.max(g,x+160),d=Math.min(d,M-220),m=Math.max(m,M+120);const S=v.label||v.id;return`<g class="node" data-id="${v.id}" tabindex="0"><title>${S}</title>${v.svg}</g>`}).join(""),u=40,l=`${o-u} ${d-u} ${g-o+u*2} ${m-d+u*2}`;return{svg:`<svg class="scene" viewBox="${l}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <g class="nodes">${p}</g>
    <g class="packets"></g>
  </svg>`,anchor:n,flows:s,viewBox:l}}function ue(e,t,s={}){const n=e.querySelector("svg.scene");if(!n)return()=>{};const o=n.querySelector(".packets"),{anchor:d,flows:g}=t,m="http://www.w3.org/2000/svg",p={speed:s.speed??1,paused:!!s.paused},u=g.map(h=>{const f=h.route.map($=>d.get($)).filter(Boolean);return f.length<2?null:{pts:f,kind:h.kind||"msg",rate:h.rate??1}}).filter(Boolean),l=[],k=h=>{const f=document.createElementNS(m,"circle");f.setAttribute("r","5"),f.setAttribute("fill",Q[h.kind]||"#2b3a52"),f.setAttribute("stroke","#1d1b18"),f.setAttribute("stroke-width","1.4"),o.appendChild(f),l.push({el:f,tr:h,t:0})};let v,x=performance.now();const M=(h,f)=>Math.hypot(f[0]-h[0],f[1]-h[1]),S=(h,f)=>{const $=[];let w=0;for(let y=0;y<h.length-1;y++){const E=M(h[y],h[y+1]);$.push(E),w+=E}let P=f*w;for(let y=0;y<$.length;y++){if(P<=$[y]){const E=$[y]?P/$[y]:0;return[h[y][0]+(h[y+1][0]-h[y][0])*E,h[y][1]+(h[y+1][1]-h[y][1])*E]}P-=$[y]}return h[h.length-1]},L=h=>{const f=(h-x)/1e3;x=h;const $=p.paused?0:Math.min(f,.1)*p.speed;for(const w of u){for(w._acc=(w._acc||0)+$*w.rate;w._acc>=1&&l.length<400;)w._acc-=1,k(w);w._acc>2&&(w._acc=0)}for(let w=l.length-1;w>=0;w--){const P=l[w];if(P.t+=$*.6,P.t>=1){P.el.remove(),l.splice(w,1);continue}const[y,E]=S(P.tr.pts,P.t);P.el.setAttribute("cx",y),P.el.setAttribute("cy",E)}v=requestAnimationFrame(L)};return v=requestAnimationFrame(L),()=>{cancelAnimationFrame(v),l.forEach(h=>h.el.remove()),l.length=0}}function J(e,t,s=[]){if(!e)return;const n=new Set([t]);for(const o of s)o.route.includes(t)&&o.route.forEach(d=>n.add(d));e.querySelectorAll(".node").forEach(o=>{o.classList.toggle("hl",o.dataset.id===t),o.classList.toggle("dim",!n.has(o.dataset.id))})}function X(e){e&&e.querySelectorAll(".node").forEach(t=>t.classList.remove("hl","dim"))}const F=document.getElementById("app"),r=(e,t=F)=>t.querySelector(e),A=[];W.forEach(e=>e.lessons.forEach(t=>A.push({chapter:e,lesson:t})));const q=A.reduce((e,t)=>e+t.lesson.steps.length,0),c={li:0,si:0},B={speed:1,paused:!1};let H=()=>{};const T={get(e,t){try{const s=localStorage.getItem("gpu:"+e);return s==null?t:JSON.parse(s)}catch{return t}},set(e,t){try{localStorage.setItem("gpu:"+e,JSON.stringify(t))}catch{}}},ee=()=>T.set("pos",c);function me(){return`
    <aside class="sidebar" id="sidebar">
      <header class="sidebar__head">
        <img class="brand__logo" src="./favicon.svg" alt="" />
        <div class="brand__text">
          <h1 class="brand__title">GPU Development</h1>
          <p class="brand__tag">an interactive course</p>
        </div>
      </header>

      <div class="sidebar__tools">
        <a class="kitlink" href="./kit.html">
          <span class="kitlink__badge">3D</span>
          <span class="kitlink__text">GPU Kit — build a card<small>step-by-step in 3D</small></span>
          <span class="kitlink__go">→</span>
        </a>
      </div>

      <label class="search">
        <span class="sr-only">Search lessons</span>
        <input id="search" type="search" placeholder="Search lessons" autocomplete="off" />
        <span class="search__kbd" aria-hidden="true">/</span>
      </label>

      <nav class="course" id="nav" aria-label="Course contents"></nav>

      <footer class="sidebar__foot">
        <div class="sidebar__progress">
          <div class="bar"><i id="totalBar" style="width:0"></i></div>
          <span id="totalLabel">0 / ${q} steps</span>
        </div>
      </footer>
    </aside>

    <div class="main">
      <header class="topbar">
        <button class="iconbtn topbar__menu" id="menuBtn" aria-label="Toggle contents">☰</button>
        <span class="chip" id="crumb">Foundations</span>
        <span class="topbar__spacer"></span>
        <button class="iconbtn" id="themeBtn" title="Toggle theme">◐ Theme</button>
        <a class="iconbtn" href="./kit.html" title="3D build">3D Kit</a>
        <button class="iconbtn" id="practiceBtn">Practice</button>
        <button class="iconbtn" id="resBtn">Resources</button>
      </header>
      <div class="stage-wrap">
        <div class="scroll"><div class="wrap" id="content"></div></div>
      </div>
    </div>

    <div class="scrim" id="scrim" hidden></div>`}function ge(){F.innerHTML=me(),G(""),r("#nav").addEventListener("click",t=>{const s=t.target.closest(".chapter__title");if(s){const o=s.dataset.ch;I.has(o)?I.delete(o):I.add(o),T.set("collapsed",[...I]),G(r("#search").value);return}const n=t.target.closest(".lesson");n&&(c.li=+n.dataset.li,c.si=0,ee(),j(),N())});const e=r("#search");e.addEventListener("input",()=>G(e.value)),e.addEventListener("keydown",t=>{if(t.key==="Enter"){const s=r("#nav .lesson");s&&s.click()}t.key==="Escape"&&(e.value="",G(""),e.blur())}),r("#themeBtn").onclick=()=>{const t=document.documentElement;t.dataset.theme=t.dataset.theme==="dark"?"light":"dark",T.set("theme",t.dataset.theme)},r("#resBtn").onclick=xe,r("#practiceBtn").onclick=ke,r("#menuBtn").onclick=()=>F.classList.toggle("nav-open"),r("#scrim").onclick=j}const j=()=>F.classList.remove("nav-open"),be=W.map(e=>e.id),fe=A[c.li].chapter.id,we=be.filter(e=>e!==fe),I=new Set(T.get("collapsed",we));function G(e){e=(e||"").trim().toLowerCase();const t=e.length>0,s=r("#nav");let n=!1;s.innerHTML=W.map(o=>{const d=o.lessons.map(m=>({ln:m,gi:A.findIndex(p=>p.lesson===m)})).filter(({ln:m})=>!t||(m.title+" "+m.summary+" "+o.title).toLowerCase().includes(e));if(!d.length)return"";n=!0;const g=!t&&I.has(o.id);return`<section class="chapter${g?" is-collapsed":""}">
      <button class="chapter__title" data-ch="${o.id}" aria-expanded="${!g}">
        <span>${o.title}</span><span class="chapter__caret" aria-hidden="true">▾</span>
      </button>
      <div class="chapter__list">${d.map(({ln:m,gi:p})=>`
        <button class="lesson${p===c.li?" is-active":""}" data-li="${p}"${p===c.li?' aria-current="true"':""}>
          <span class="lesson__name">${m.title}</span>
          <span class="lesson__sum">${m.summary}</span>
        </button>`).join("")}</div>
    </section>`}).join(""),n||(s.innerHTML=`<p class="noresults">No lessons match “${e}”.</p>`)}function ye(){const e=A.slice(0,c.li).reduce((n,o)=>n+o.lesson.steps.length,0)+c.si+1,t=r("#totalBar");t&&(t.style.width=e/q*100+"%");const s=r("#totalLabel");s&&(s.textContent=`${e} / ${q} steps`)}function ve(e){const t=[...new Set((e||[]).map(s=>s.kind||"msg"))];return t.length?`<div class="legend">${t.map(s=>`<span><i style="background:${Q[s]||"#2b3a52"}"></i>${he[s]||s}</span>`).join("")}</div>`:""}function _e(e){return!e||!e.length?"":`<div class="codecard"><div class="codecard__head">Code → hardware</div><div class="code">${e.map((s,n)=>{const o=s.hw?`<span class="code__hw" data-hw="${s.hw}">${s.hw}</span>`:'<span class="code__hw code__hw--none"></span>';return`<div class="code__line${s.hw?" is-mapped":""}" data-hw="${s.hw||""}"><span class="code__no">${n+1}</span><code>${K(s.t)}</code>${o}</div>`}).join("")}</div></div>`}function K(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function N(){H(),G(r("#search").value);const{chapter:e,lesson:t}=A[c.li];r("#crumb").textContent=e.title;const s=t.steps[c.si],n=t.steps.length,o=s.scene(),d=pe(o);r("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">${e.title}</p>
      <h2 class="lesson-head__title">${t.title}</h2>
      <p class="lesson-head__sum">${t.summary}</p>
    </article>

    <figure class="diagram" id="diagram" title="Double-click for fullscreen">${d.svg}</figure>
    ${ve(o.flows)}
    ${_e(s.code)}

    <section class="step">
      <h3 class="step__title">${s.title}</h3>
      <div class="step__body">${s.body}</div>
      ${s.goals?`<ul class="goals">${s.goals.map(l=>`<li class="${l.step<=c.si?"is-done":""}"><span class="dot"></span>${l.text}</li>`).join("")}</ul>`:""}
    </section>

    <nav class="controls" aria-label="Step controls">
      <button class="navbtn" id="prev"${c.si===0&&c.li===0?" disabled":""}>← Back</button>
      <div class="progress">
        <div class="bar"><i style="width:${(c.si+1)/n*100}%"></i></div>
        <div class="stepcount">Step ${c.si+1} of ${n}</div>
      </div>
      <button class="navbtn navbtn--icon" id="pause" title="Pause / resume">${B.paused?"▶":"❙❙"}</button>
      <button class="navbtn navbtn--icon" id="speed" title="Animation speed">${B.speed}×</button>
      <button class="navbtn navbtn--icon" id="replay" title="Replay (R)">↻</button>
      <button class="navbtn primary" id="next">${c.si===n-1?c.li===A.length-1?"Finish":"Next lesson →":"Next →"}</button>
    </nav>`,ye();const g=r("#diagram"),m=()=>H=ue(g,d,B);m();const p=r("svg",g);p.addEventListener("mouseover",l=>{const k=l.target.closest(".node");k&&J(p,k.dataset.id,o.flows||[])}),p.addEventListener("mouseleave",()=>X(p)),s.code&&r("#content").querySelectorAll(".code__line.is-mapped").forEach(l=>{l.addEventListener("mouseenter",()=>J(p,l.dataset.hw,o.flows||[])),l.addEventListener("mouseleave",()=>X(p))});const u=(l,k)=>{if(!(l<0)){if(l>=A.length)return $e();c.li=l,c.si=k,ee(),N()}};r("#prev").onclick=()=>{c.si>0?u(c.li,c.si-1):c.li>0&&u(c.li-1,A[c.li-1].lesson.steps.length-1)},r("#next").onclick=()=>c.si<n-1?u(c.li,c.si+1):u(c.li+1,0),r("#replay").onclick=m,r("#pause").onclick=l=>{B.paused=!B.paused,l.currentTarget.textContent=B.paused?"▶":"❙❙"},r("#speed").onclick=l=>{const k=[.5,1,2];B.speed=k[(k.indexOf(B.speed)+1)%k.length],l.currentTarget.textContent=B.speed+"×"},g.ondblclick=()=>document.fullscreenElement?document.exitFullscreen():g.requestFullscreen()}function ke(){H(),j(),r("#crumb").textContent="Practice",r("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Hands-on</p>
      <h2 class="lesson-head__title">Practice</h2>
      <p class="lesson-head__sum">Read the task, reason about the hardware, then reveal a reference solution.</p>
    </article>
    <div class="practice">
      ${le.map((e,t)=>`
        <section class="exercise" data-i="${t}">
          <div class="exercise__top">
            <span class="exercise__topic">${e.topic}</span>
            <span class="exercise__hw">runs on: ${e.hw}</span>
          </div>
          <h3 class="exercise__title">${e.title}</h3>
          <p class="exercise__prompt">${e.prompt}</p>
          <pre class="snippet"><code>${K(e.starter)}</code></pre>
          <p class="exercise__hint">Hint: ${e.hint}</p>
          <button class="navbtn" data-reveal="${t}">Reveal solution</button>
          <pre class="snippet snippet--solution" data-sol="${t}" hidden><code>${K(e.solution)}</code></pre>
        </section>`).join("")}
    </div>`,r("#content").querySelectorAll("[data-reveal]").forEach(e=>{e.onclick=()=>{const t=r(`[data-sol="${e.dataset.reveal}"]`);t.hidden=!t.hidden,e.textContent=t.hidden?"Reveal solution":"Hide solution"}})}function xe(){H(),j(),r("#crumb").textContent="Resources",r("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Go deeper</p>
      <h2 class="lesson-head__title">Resources &amp; source repos</h2>
      <p class="lesson-head__sum">Real tutorials and codebases to continue learning GPU development and board design.</p>
    </article>
    <div class="resources">
      ${de.map(e=>`<a href="${e.url}" target="_blank" rel="noopener"><b>${e.name}</b><span>${e.note}</span></a>`).join("")}
    </div>`}function $e(){T.set("pos",{li:0,si:0}),r("#crumb").textContent="Complete",r("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Course complete</p>
      <h2 class="lesson-head__title">You’ve reached the end 🎉</h2>
      <p class="lesson-head__sum">Open Resources to keep going with real CUDA code and board-design material.</p>
    </article>
    <button class="navbtn primary" id="restart">Back to start</button>`,r("#restart").onclick=()=>{c.li=0,c.si=0,N()}}document.addEventListener("keydown",e=>{if(e.target.tagName==="INPUT")return;const t=e.key.toLowerCase();e.key==="ArrowRight"?(e.preventDefault(),r("#next")?.click()):e.key==="ArrowLeft"?(e.preventDefault(),r("#prev")?.click()):t==="r"?r("#replay")?.click():t==="f"?r("#diagram")?.requestFullscreen?.():e.key==="/"&&(e.preventDefault(),r("#search")?.focus())});function Ce(){const e=T.get("theme",null);e&&(document.documentElement.dataset.theme=e);const t=T.get("pos",null);t&&t.li>=0&&t.li<A.length&&t.si>=0&&t.si<A[t.li].lesson.steps.length&&(c.li=t.li,c.si=t.si),ge(),N()}Ce();
