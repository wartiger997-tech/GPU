(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))a(o);new MutationObserver(o=>{for(const n of o)if(n.type==="childList")for(const l of n.addedNodes)l.tagName==="LINK"&&l.rel==="modulepreload"&&a(l)}).observe(document,{childList:!0,subtree:!0});function s(o){const n={};return o.integrity&&(n.integrity=o.integrity),o.referrerPolicy&&(n.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?n.credentials="include":o.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function a(o){if(o.ep)return;o.ep=!0;const n=s(o);fetch(o.href,n)}})();const y=e=>Math.round(e*100)/100;function T(e,t,s=0){return[y(14*(e+t)),y(7*(e-t)-s)]}const ee=(e,t,s=0)=>{const[a,o]=T(e,t,s);return`matrix(1 -0.5 0 1 ${a} ${o})`},z={colors:{yellow:{top:"#F6CD82",left:"#E4B25E",right:"#C9963F",text:"#5a4123"},blue:{top:"#A9C5E8",left:"#8AA9D0",right:"#6E8CB4",text:"#2b3a52"},green:{top:"#B3D79F",left:"#95BC80",right:"#789E63",text:"#2f4526"},violet:{top:"#CBBAE6",left:"#AE9BCB",right:"#9080AE",text:"#3f3350"},orange:{top:"#F3B47F",left:"#DB9A63",right:"#C07F49",text:"#5a3a1f"},red:{top:"#F0A6A0",left:"#D98A84",right:"#BE6F69",text:"#5a2622"}}};function H(e){return z.colors[e]||z.colors.blue}function v(e,t,{w:s=6,d:a=6,h:o=20,z:n=0,c:l="blue",stroke:_="#1d1b18"}={}){const m=H(l),p=(g,$,w)=>T(e+g,t+$,n+w),d=p(0,0,o),k=p(s,0,o),f=p(s,a,o),x=p(0,a,o),B=p(s,0,0),S=p(s,a,0),V=p(0,a,0),h=(g,$)=>`<polygon points="${g.map(w=>w.join(",")).join(" ")}" fill="${$}" stroke="${_}" stroke-width="1.5" stroke-linejoin="round"/>`;return[h([k,f,S,B],m.right),h([x,f,S,V],m.left),h([d,k,f,x],m.top)].join("")}function Y(e,t,{r:s=4,h:a=24,z:o=0,c:n="violet",stroke:l="#1d1b18"}={}){const _=H(n),[m,p]=T(e,t,o+a),[d,k]=T(e,t,o),f=s*.5,x=s;return[`<path d="M${y(m-x)} ${y(p)} L${y(d-x)} ${y(k)} A${x} ${f} 0 0 0 ${y(d+x)} ${y(k)} L${y(m+x)} ${y(p)} Z" fill="${_.left}" stroke="${l}" stroke-width="1.5"/>`,`<ellipse cx="${y(m)}" cy="${y(p)}" rx="${x}" ry="${f}" fill="${_.top}" stroke="${l}" stroke-width="1.5"/>`].join("")}function u(e,t,s,a,{c:o="blue",size:n=11}={}){const l=H(o),_=a.map((m,p)=>`<tspan x="0" y="${p*(n+2)}">${m}</tspan>`).join("");return`<g transform="${ee(e,t,s)}"><text font-size="${n}" fill="${l.text}" font-family="ui-monospace,Menlo,monospace" font-weight="600">${_}</text></g>`}const C=(e,t,s={})=>v(e,t,{w:7,d:7,h:16,c:"green",...s}),G=(e,t,s={})=>Y(e,t,{r:3.4,h:22,c:"violet",...s}),J=(e,t,s={})=>v(e,t,{w:22,d:12,h:3,c:"blue",...s}),N=(e,t,s={})=>v(e,t,{w:4,d:4,h:8,c:"orange",...s});function R(e,t,{c:s="yellow",label:a=""}={}){const o=H(s),[n,l]=T(e,t,0),_=`<circle cx="${y(n)}" cy="${y(l-22)}" r="4.5" fill="${o.top}" stroke="#1d1b18" stroke-width="1.4"/>`,m=`<path d="M${y(n-5)} ${y(l-16)} q5 -3 10 0 l1 12 h-12 Z" fill="${o.left}" stroke="#1d1b18" stroke-width="1.4" stroke-linejoin="round"/>`,p=a?`<text x="${y(n)}" y="${y(l+8)}" font-size="9" text-anchor="middle" fill="#6f6961" font-family="ui-monospace,monospace">${a}</text>`:"";return _+m+p}const r=(e,t,s,a)=>({id:e,x:t,y:s,svg:a}),te={id:"foundations",title:"Foundations",blurb:"What a GPU actually is, and why it is built the opposite way to a CPU.",lessons:[{id:"cpu-vs-gpu",title:"CPU vs GPU",summary:"A few fast cores versus thousands of simple ones.",steps:[{short:"The two designs",title:"Two ways to spend a transistor budget",body:`A <span class="term">CPU</span> has a handful of powerful cores with big caches and
                branch predictors — it is <em>latency</em>-optimised. A <span class="term">GPU</span>
                has thousands of tiny cores and very little cache — it is <em>throughput</em>-optimised.
                Same silicon, opposite trade-off.`,goals:[{text:"CPU = few strong cores",step:0},{text:"GPU = many weak cores",step:1}],scene:()=>({nodes:[r("cpu",-8,0,C(-8,0,{c:"blue"})+u(-8,0,16,["CPU","4 cores"])),r("gpu",8,0,C(8,0,{c:"green",w:9,d:9})+u(8,0,16,["GPU","4096 cores"]))],flows:[]})},{short:"SIMT",title:"One instruction, thousands of threads",body:`GPUs run <span class="term">SIMT</span> — Single Instruction, Multiple Threads.
                Threads are grouped into <span class="term">warps</span> (32 on NVIDIA) that all
                execute the same instruction in lock-step, each on its own data.`,goals:[{text:"Threads share one instruction",step:0}],scene:()=>{const e=[];for(let t=0;t<8;t++)e.push(r("t"+t,-10+t*3,0,R(-10+t*3,0,{c:"yellow"})));return e.push(r("ctl",0,10,C(0,10,{c:"orange",w:8,d:4,h:10})+u(0,10,10,["WARP","add"]))),{nodes:e,flows:[{route:["ctl","t0","t1","t2","t3"],kind:"msg",rate:1.2}]}}}]}]},se={id:"memory",title:"Memory Hierarchy",blurb:"Registers, shared memory, L2 and HBM — fast and small at the top, big and slow at the bottom.",lessons:[{id:"mem-tiers",title:"The memory pyramid",summary:"Every level is bigger and slower than the one above it.",steps:[{short:"The pyramid",title:"Four tiers of GPU memory",body:`From fastest to slowest: <b>registers</b> (per-thread), <b>shared / L1</b> (per-block),
                <b>L2</b> (whole die), and <b>HBM / GDDR</b> (off-chip). Bandwidth drops and latency
                rises as you go down. Hover a line to jump to the memory level it touches.`,code:[{t:"__global__ void scale(float* g, float k) {",hw:null},{t:"  __shared__ float tile[256];   // shared / L1",hw:"s1"},{t:"  float r = g[i] * k;          // register r",hw:"reg"},{t:"  tile[tid] = r;               // on-chip",hw:"s1"},{t:"  g[i] = tile[tid];            // global / HBM",hw:"hbm"}],goals:[{text:"Registers: ~0 cycles",step:0},{text:"HBM: hundreds of cycles",step:1}],scene:()=>({nodes:[r("reg",0,-12,v(0,-12,{w:5,d:5,h:8,c:"green"})+u(0,-12,8,["REG"])),r("s1",-9,-2,v(-9,-2,{w:5,d:5,h:12,c:"yellow"})+u(-9,-2,12,["SMEM"])),r("l2",9,-2,v(9,-2,{w:6,d:6,h:16,c:"orange"})+u(9,-2,16,["L2"])),r("hbm",0,10,G(0,10,{c:"violet",h:26}))],flows:[{route:["hbm","l2"],kind:"write",rate:.7},{route:["l2","s1"],kind:"write",rate:.9},{route:["s1","reg"],kind:"write",rate:1.3}]})}]}]},oe={id:"cuda",title:"CUDA Model",blurb:"Grids, blocks and threads — how you map a problem onto the hardware.",lessons:[{id:"grid-block-thread",title:"Grid · Block · Thread",summary:"A three-level launch hierarchy.",steps:[{short:"The hierarchy",title:"Threads live in blocks, blocks live in a grid",body:`You launch a <span class="term">kernel</span> as a <b>grid</b> of <b>blocks</b>, each block
                holding many <b>threads</b>. Blocks are the unit the scheduler hands to an SM, so a
                block never spans two SMs. Hover a code line to see which hardware part runs it.`,code:[{t:"__global__ void add(int n, float* out) {",hw:null},{t:"  int i = blockIdx.x * blockDim.x + threadIdx.x;",hw:"grid"},{t:"  if (i < n) out[i] = a[i] + b[i];",hw:"blk0"},{t:"}",hw:null},{t:"add<<<blocksPerGrid, threadsPerBlock>>>(n, out);",hw:"grid"}],goals:[{text:"Thread → Block → Grid",step:0},{text:"One block runs on one SM",step:1}],scene:()=>{const e=[r("grid",0,12,J(0,12,{w:20,d:10})+u(0,12,3,["GRID"]))];let t=0;for(let s=0;s<4;s++){const a=-9+s%2*10,o=-4+Math.floor(s/2)*8;e.push(r("blk"+s,a,o,N(a,o)+u(a,o,8,["block"])));for(let n=0;n<3;n++)e.push(r("th"+t,a-2+n*2,o-2,R(a-2+n*2,o-2,{c:"yellow"}))),t++}return{nodes:e,flows:[{route:["grid","blk0"],kind:"msg",rate:1},{route:["grid","blk3"],kind:"msg",rate:1}]}}},{short:"Coalescing",title:"Adjacent threads, adjacent memory",body:`A warp reads best when its 32 threads touch <b>contiguous</b> addresses — one memory
                transaction. Scattered access is <span class="term">uncoalesced</span> and gets split
                into many transactions. Hover a thread to see the address it fetches.`,code:[{t:"// coalesced: threads read a[i], a[i+1], a[i+2]...",hw:"m0"},{t:"  out[i] = a[i];            // 1 transaction / warp",hw:"t0"},{t:"// strided: threads read a[i], a[i+32]...",hw:"m3"},{t:"  out[i] = a[i * 32];       // 32 transactions",hw:"t1"}],goals:[{text:"Coalesced = 1 transaction",step:0},{text:"Strided = many",step:1}],scene:()=>{const e=[];for(let t=0;t<6;t++)e.push(r("m"+t,-12+t*4,8,G(-12+t*4,8,{r:2,h:14,c:t<3?"violet":"blue"})));for(let t=0;t<3;t++)e.push(r("t"+t,-12+t*4,-4,R(-12+t*4,-4,{c:"yellow"})));return{nodes:e,flows:[{route:["t0","m0"],kind:"write",rate:1.4},{route:["t1","m1"],kind:"write",rate:1.4},{route:["t2","m2"],kind:"write",rate:1.4}]}}}]},{id:"occupancy",title:"Occupancy",summary:"How many warps can hide memory latency on each SM.",steps:[{short:"Latency hiding",title:"More resident warps = less waiting",body:`An SM keeps several warps “resident” and swaps to a ready one when another stalls on
                memory. <span class="term">Occupancy</span> is the fraction of that capacity you use.
                Too few registers or too much shared memory per block lowers it.`,code:[{t:"__global__ void k(float* o) {",hw:null},{t:"  __shared__ float s[1024];   // big shared → fewer blocks",hw:"s1"},{t:"  float acc = 0;              // registers limit warps",hw:"reg"},{t:"  for (int j=0;j<8;j++) acc += o[i+j];",hw:"sm"}],goals:[{text:"Registers & shared limit occupancy",step:0}],scene:()=>{const e=[r("sm",0,0,N(0,0,{w:12,d:12,h:10})+u(0,0,10,["SM","warps"]))];for(let t=0;t<6;t++)e.push(r("w"+t,-8+t*3.2,-10,R(-8+t*3.2,-10,{c:t<4?"green":"blue"})));return e.push(r("s1",12,6,v(12,6,{w:4,d:4,h:8,c:"yellow"}))),e.push(r("reg",-12,6,v(-12,6,{w:4,d:4,h:8,c:"green"}))),{nodes:e,flows:[{route:["reg","sm"],kind:"write",rate:1},{route:["s1","sm"],kind:"write",rate:.8}]}}}]},{id:"tiling",title:"Shared-memory tiling",summary:"Stage a tile in fast memory, reuse it, then write once.",steps:[{short:"Tiles",title:"Load once, reuse many times",body:`A naive multiply rereads global memory for every reuse. <span class="term">Tiling</span>
                loads a block-sized tile into <b>shared memory</b>, reuses it from there, and writes
                the result once — cutting HBM traffic dramatically.`,code:[{t:"__shared__ float As[32], Bs[32];",hw:"s1"},{t:"As[t] = A[row*K + t];  // 1 global load",hw:"hbm"},{t:"Bs[t] = B[t*N + col];",hw:"hbm"},{t:"__syncthreads();",hw:"sm"},{t:"for (k) acc += As[k]*Bs[k]; // from shared",hw:"s1"}],goals:[{text:"Shared tile cuts global traffic",step:0}],scene:()=>({nodes:[r("hbm",0,12,G(0,12,{c:"violet",h:24})),r("s1",0,0,v(0,0,{w:10,d:10,h:8,c:"yellow"})+u(0,0,8,["SMEM TILE"])),r("sm",0,-12,N(0,-12,{w:10,d:10,h:8})+u(0,-12,8,["SM"]))],flows:[{route:["hbm","s1"],kind:"write",rate:.6},{route:["s1","sm"],kind:"write",rate:1.4}]})}]}]},ae={id:"board",title:"Board Development",blurb:"The physical card: PCB, PCIe, power stages, VRAM and cooling.",lessons:[{id:"card-anatomy",title:"Anatomy of a graphics card",summary:"Every component on the PCB and what it does.",steps:[{short:"The board",title:"What is on the PCB",body:`A graphics card is a <b>PCB</b> carrying the <b>GPU die</b>, a ring of <b>VRAM</b> chips,
                a <b>power stage (VRM)</b>, a <b>PCIe connector</b>, and a <b>cooler</b> on top.`,goals:[{text:"GPU + VRAM + VRM + PCIe",step:0},{text:"Cooler sits above the die",step:1}],scene:()=>{const e=[r("pcb",0,0,J(0,0)+u(0,0,3,["PCB"]))];return e.push(r("die",0,0,C(0,0,{c:"green",w:8,d:8,h:6,z:3})+u(0,0,9,["GPU DIE"]))),[[-8,-4],[8,-4],[-8,4],[8,4]].forEach((s,a)=>e.push(r("v"+a,s[0],s[1],G(s[0],s[1],{r:2.4,h:8,z:3,c:"violet"})))),e.push(r("vrm",-10,0,v(-10,0,{w:3,d:6,h:5,z:3,c:"orange"})+u(-10,0,8,["VRM"]))),e.push(r("pcie",11,0,v(11,0,{w:3,d:9,h:2,z:3,c:"yellow"}))),{nodes:e,flows:[{route:["pcie","vrm","die"],kind:"write",rate:.8},{route:["die","v0"],kind:"write",rate:1.1},{route:["die","v3"],kind:"write",rate:1.1}]}}},{short:"Power delivery",title:"The VRM turns 12 V into ~1 V",body:`The <span class="term">VRM</span> (voltage regulator module) steps the 12 V from the
                PCIe slot and power cables down to the ~1 V the die needs, at hundreds of amps.
                More phases = cleaner, cooler power.`,code:[{t:"// board power tree (schematic view)",hw:null},{t:"PCIE_12V  ──▶ VRM phases ──▶ VCORE",hw:"vrm"},{t:"EPS_12V   ──▶ VRM phases ──▶ VCORE",hw:"src"},{t:"VCORE (~1.0 V, ~300 A) ──▶ GPU die",hw:"die"}],goals:[{text:"12 V → ~1 V at high current",step:0}],scene:()=>({nodes:[r("src",-12,0,Y(-12,0,{r:3,h:10,c:"red"})+u(-12,0,10,["12V"])),r("vrm",0,0,v(0,0,{w:8,d:6,h:8,c:"orange"})+u(0,0,8,["VRM","phases"])),r("die",12,0,C(12,0,{c:"green"})+u(12,0,16,["1.0V"]))],flows:[{route:["src","vrm"],kind:"write",rate:.9},{route:["vrm","die"],kind:"write",rate:1.2}]})},{short:"Cooling",title:"Heat is the limit",body:`A 350 W card dumps heat into a <b>vapour chamber</b> and fin stack; fans push air through.
                The <span class="term">thermal</span> design, not the silicon, often sets the clock speed.`,goals:[{text:"Die → cold plate → fins → air",step:0}],scene:()=>({nodes:[r("die",0,0,C(0,0,{c:"red"})+u(0,0,16,["DIE"])),r("plate",0,0,v(0,0,{w:10,d:10,h:2,z:18,c:"blue"})),r("fin",0,0,v(0,0,{w:10,d:10,h:8,z:20,c:"violet"})+u(0,0,28,["FINS"]))],flows:[{route:["die","plate"],kind:"mine",rate:.8},{route:["plate","fin"],kind:"mine",rate:1}]})},{short:"PCIe lanes",title:"The PCIe link is a bundle of lanes",body:`The card talks to the CPU over <span class="term">PCIe</span>: a x16 slot is 16 lanes,
                each a differential pair. Generation 4 runs ~2 GB/s per lane per direction — a x16
                Gen4 link is ~32 GB/s. Fewer lanes (x8, x4) bottleneck transfers.`,code:[{t:"// host <-> device over PCIe",hw:null},{t:"cudaMemcpy(d, h, n, cudaMemcpyHostToDevice);",hw:"pcie"},{t:"// 16 lanes * ~2 GB/s (Gen4) ≈ 32 GB/s",hw:"pcie"},{t:"kernel<<<g, b>>>(d);   // compute on die",hw:"die"}],goals:[{text:"x16 Gen4 ≈ 32 GB/s",step:0}],scene:()=>{const e=[r("cpu",-14,0,C(-14,0,{c:"blue"})+u(-14,0,16,["CPU"])),r("die",14,0,C(14,0,{c:"green"})+u(14,0,16,["GPU"]))];for(let t=0;t<8;t++)e.push(r("pcie",-10+t*2.8,0,v(-10+t*2.8,0,{w:1.4,d:6,h:2,c:"yellow"})));return{nodes:e,flows:[{route:["cpu","pcie","die"],kind:"msg",rate:1.2}]}}}]}]},ne={id:"advanced",title:"Advanced",blurb:"Tensor cores, ray tracing and scaling across many GPUs.",lessons:[{id:"tensor-cores",title:"Tensor cores",summary:"Hardware that does a whole matrix multiply in one cycle.",steps:[{short:"Matrix units",title:"A 4×4 multiply as one instruction",body:`A <span class="term">tensor core</span> performs a small matrix-multiply-accumulate
                (D = A·B + C) in a single clock. This is why GPUs dominate deep-learning training
                and inference.`,code:[{t:"wmma::fragment a, b, c;      // register tiles",hw:"tc"},{t:"load_matrix_sync(a, A);      // from shared",hw:"a"},{t:"load_matrix_sync(b, B);",hw:"b"},{t:"mma_sync(c, a, b, c);        // ONE tensor-core op",hw:"tc"},{t:"store_matrix_sync(C, c);     // write back",hw:"c"}],goals:[{text:"One instruction = one matmul",step:0}],scene:()=>({nodes:[r("a",-12,-4,v(-12,-4,{w:5,d:5,h:6,c:"blue"})+u(-12,-4,6,["A"])),r("b",-12,4,v(-12,4,{w:5,d:5,h:6,c:"violet"})+u(-12,4,6,["B"])),r("tc",2,0,C(2,0,{c:"green",w:8,d:8})+u(2,0,16,["TENSOR CORE"])),r("c",14,0,v(14,0,{w:5,d:5,h:6,c:"orange"})+u(14,0,6,["C"]))],flows:[{route:["a","tc"],kind:"write",rate:1},{route:["b","tc"],kind:"write",rate:1},{route:["tc","c"],kind:"write",rate:1.2}]})}]},{id:"multi-gpu",title:"Scaling to many GPUs",summary:"NVLink and PCIe tie cards together.",steps:[{short:"NVLink",title:"Cards talk over a fast interconnect",body:`Multiple GPUs are joined by <span class="term">NVLink</span> (up to ~900 GB/s) so they
                can exchange tensors without going through the CPU. PCIe is the slower fallback.`,goals:[{text:"NVLink ≫ PCIe for GPU-to-GPU",step:0}],scene:()=>({nodes:[r("g0",-10,0,C(-10,0,{c:"green"})+u(-10,0,16,["GPU 0"])),r("g1",10,0,C(10,0,{c:"green"})+u(10,0,16,["GPU 1"])),r("g2",0,10,C(0,10,{c:"green"})+u(0,10,16,["GPU 2"]))],flows:[{route:["g0","g1"],kind:"msg",rate:1.3},{route:["g1","g2"],kind:"msg",rate:1.3},{route:["g2","g0"],kind:"msg",rate:1.3}]})}]}]},X=[te,se,oe,ae,ne],re=[{id:"p-coalesce",title:"Fix the strided read",topic:"Memory coalescing",hw:"global memory (HBM)",prompt:"This kernel reads with a stride of 32, so each warp issues 32 transactions. Rewrite the index so the warp reads contiguous addresses.",starter:`__global__ void stride(float* out, const float* in, int n) {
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
VCORE (~1.0 V) ──▶ ( GPU die )`,hint:"The voltage regulator module sits between 12 V and the die."}],ie=[{name:"CUDA C++ Programming Guide (NVIDIA)",url:"https://docs.nvidia.com/cuda/cuda-c-programming-guide/",note:"The authoritative model: grids, blocks, memory."},{name:"cuda-samples (NVIDIA)",url:"https://github.com/NVIDIA/cuda-samples",note:"Runnable kernels for every concept here."},{name:"tinygrad",url:"https://github.com/tinygrad/tinygrad",note:"A tiny, readable GPU/accelerator framework."},{name:"WebGPU Fundamentals",url:"https://webgpufundamentals.org/",note:"Learn GPU pipelines from JS in the browser."},{name:"The CUDA Handbook",url:"https://github.com/ArchaicSoftware/cuda-handbook",note:"Deep dives + code on the CUDA runtime."},{name:"How to build a GPU (course notes)",url:"https://github.com/ GPUs-for-systems",note:"Board + architecture study material."},{name:"designed-to-scale (interaction reference)",url:"https://designed-to-scale.vercel.app/",note:"The site whose isometric step-through model inspired this project."}],Z={write:"#3f4c2b",msg:"#2b3a52",mine:"#8f2a22",poison:"#8f2a22",req:"#5a4123"},ce={write:"data / write",msg:"control / message",mine:"heat / loss",poison:"fault",req:"request"};function le(e){const{nodes:t=[],flows:s=[]}=e,a=new Map;let o=1e9,n=1e9,l=-1e9,_=-1e9;const m=t.map(f=>{const[x,B]=T(f.x,f.y,0);a.set(f.id,[x,B]),o=Math.min(o,x-160),l=Math.max(l,x+160),n=Math.min(n,B-220),_=Math.max(_,B+120);const S=f.label||f.id;return`<g class="node" data-id="${f.id}" tabindex="0"><title>${S}</title>${f.svg}</g>`}).join(""),p=40,d=`${o-p} ${n-p} ${l-o+p*2} ${_-n+p*2}`;return{svg:`<svg class="scene" viewBox="${d}" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
    <g class="nodes">${m}</g>
    <g class="packets"></g>
  </svg>`,anchor:a,flows:s,viewBox:d}}function de(e,t,s={}){const a=e.querySelector("svg.scene");if(!a)return()=>{};const o=a.querySelector(".packets"),{anchor:n,flows:l}=t,_="http://www.w3.org/2000/svg",m={speed:s.speed??1,paused:!!s.paused},p=l.map(h=>{const g=h.route.map($=>n.get($)).filter(Boolean);return g.length<2?null:{pts:g,kind:h.kind||"msg",rate:h.rate??1}}).filter(Boolean),d=[],k=h=>{const g=document.createElementNS(_,"circle");g.setAttribute("r","4"),g.setAttribute("fill",Z[h.kind]||"#2b3a52"),g.setAttribute("stroke","#1d1b18"),g.setAttribute("stroke-width","1"),o.appendChild(g),d.push({el:g,tr:h,t:0})};let f,x=performance.now();const B=(h,g)=>Math.hypot(g[0]-h[0],g[1]-h[1]),S=(h,g)=>{const $=[];let w=0;for(let b=0;b<h.length-1;b++){const E=B(h[b],h[b+1]);$.push(E),w+=E}let P=g*w;for(let b=0;b<$.length;b++){if(P<=$[b]){const E=$[b]?P/$[b]:0;return[h[b][0]+(h[b+1][0]-h[b][0])*E,h[b][1]+(h[b+1][1]-h[b][1])*E]}P-=$[b]}return h[h.length-1]},V=h=>{const g=(h-x)/1e3;x=h;const $=m.paused?0:g*m.speed;for(const w of p)for(w._acc=(w._acc||0)+$*w.rate;w._acc>=1;)w._acc-=1,k(w);for(let w=d.length-1;w>=0;w--){const P=d[w];if(P.t+=$*.6,P.t>=1){P.el.remove(),d.splice(w,1);continue}const[b,E]=S(P.tr.pts,P.t);P.el.setAttribute("cx",b),P.el.setAttribute("cy",E)}f=requestAnimationFrame(V)};return f=requestAnimationFrame(V),()=>{cancelAnimationFrame(f),d.forEach(h=>h.el.remove()),d.length=0}}function K(e,t,s=[]){if(!e)return;const a=new Set([t]);for(const o of s)o.route.includes(t)&&o.route.forEach(n=>a.add(n));e.querySelectorAll(".node").forEach(o=>{o.classList.toggle("hl",o.dataset.id===t),o.classList.toggle("dim",!a.has(o.dataset.id))})}function W(e){e&&e.querySelectorAll(".node").forEach(t=>t.classList.remove("hl","dim"))}const U=document.getElementById("app"),i=(e,t=U)=>t.querySelector(e),M=[];X.forEach(e=>e.lessons.forEach(t=>M.push({chapter:e,lesson:t})));const F=M.reduce((e,t)=>e+t.lesson.steps.length,0),c={li:0,si:0},A={speed:1,paused:!1};matchMedia("(prefers-reduced-motion: reduce)").matches&&(A.paused=!0);let D=()=>{};const L={get(e,t){try{const s=localStorage.getItem("gpu:"+e);return s==null?t:JSON.parse(s)}catch{return t}},set(e,t){try{localStorage.setItem("gpu:"+e,JSON.stringify(t))}catch{}}},Q=()=>L.set("pos",c);function he(){return`
    <aside class="sidebar" id="sidebar">
      <header class="sidebar__head">
        <img class="brand__logo" src="./favicon.svg" alt="" />
        <div class="brand__text">
          <h1 class="brand__title">GPU Development</h1>
          <p class="brand__tag">an interactive course</p>
        </div>
      </header>

      <div class="sidebar__tools">
        <label class="search">
          <span class="sr-only">Search lessons</span>
          <input id="search" type="search" placeholder="Search lessons" autocomplete="off" />
          <span class="search__kbd" aria-hidden="true">/</span>
        </label>
      </div>

      <h2 class="sidebar__section-title">Course Contents</h2>
      <nav class="sidebar__nav" id="nav" aria-label="Course contents"></nav>

      <footer class="sidebar__foot">
        <div class="sidebar__progress">
          <div class="bar"><i id="totalBar" style="width:0"></i></div>
          <span id="totalLabel">0 / ${F} steps</span>
        </div>
      </footer>
    </aside>

    <div class="main">
      <header class="topbar">
        <button class="iconbtn topbar__menu" id="menuBtn" aria-label="Toggle contents">☰</button>
        <span class="chip" id="crumb">Foundations</span>
        <span class="topbar__spacer"></span>
        <button class="iconbtn" id="themeBtn" title="Toggle theme">◐ Theme</button>
        <button class="iconbtn" id="practiceBtn">Practice</button>
        <button class="iconbtn" id="resBtn">Resources</button>
      </header>
      <main class="stage" id="stage"><div class="wrap" id="content"></div></main>
    </div>

    <div class="scrim" id="scrim" hidden></div>`}function ue(){U.innerHTML=he(),I(""),i("#nav").addEventListener("click",t=>{const s=t.target.closest(".lesson");s&&(c.li=+s.dataset.li,c.si=0,Q(),j(),O())});const e=i("#search");e.addEventListener("input",()=>I(e.value)),e.addEventListener("keydown",t=>{if(t.key==="Enter"){const s=i("#nav .lesson");s&&s.click()}t.key==="Escape"&&(e.value="",I(""),e.blur())}),i("#themeBtn").onclick=()=>{const t=document.documentElement;t.dataset.theme=t.dataset.theme==="dark"?"light":"dark",L.set("theme",t.dataset.theme)},i("#resBtn").onclick=fe,i("#practiceBtn").onclick=be,i("#menuBtn").onclick=()=>U.classList.toggle("nav-open"),i("#scrim").onclick=j}const j=()=>U.classList.remove("nav-open");function I(e){e=(e||"").trim().toLowerCase();const t=i("#nav");let s=!1;t.innerHTML=X.map(a=>{const o=a.lessons.map(n=>({ln:n,gi:M.findIndex(l=>l.lesson===n)})).filter(({ln:n})=>!e||(n.title+" "+n.summary+" "+a.title).toLowerCase().includes(e));return o.length?(s=!0,`<section class="chapter">
      <h3 class="chapter__title">${a.title}</h3>
      ${o.map(({ln:n,gi:l})=>`
        <button class="lesson${l===c.li?" is-active":""}" data-li="${l}"${l===c.li?' aria-current="true"':""}>
          <span class="lesson__name">${n.title}</span>
          <span class="lesson__sum">${n.summary}</span>
        </button>`).join("")}
    </section>`):""}).join(""),s||(t.innerHTML=`<p class="noresults">No lessons match “${e}”.</p>`)}function pe(){const e=M.slice(0,c.li).reduce((a,o)=>a+o.lesson.steps.length,0)+c.si+1,t=i("#totalBar");t&&(t.style.width=e/F*100+"%");const s=i("#totalLabel");s&&(s.textContent=`${e} / ${F} steps`)}function me(e){const t=[...new Set((e||[]).map(s=>s.kind||"msg"))];return t.length?`<div class="legend">${t.map(s=>`<span><i style="background:${Z[s]||"#2b3a52"}"></i>${ce[s]||s}</span>`).join("")}</div>`:""}function ge(e){return!e||!e.length?"":`<div class="codecard"><div class="codecard__head">Code → hardware</div><div class="code">${e.map((s,a)=>{const o=s.hw?`<span class="code__hw" data-hw="${s.hw}">${s.hw}</span>`:'<span class="code__hw code__hw--none"></span>';return`<div class="code__line${s.hw?" is-mapped":""}" data-hw="${s.hw||""}"><span class="code__no">${a+1}</span><code>${q(s.t)}</code>${o}</div>`}).join("")}</div></div>`}function q(e){return String(e).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")}function O(){D(),I(i("#search").value);const{chapter:e,lesson:t}=M[c.li];i("#crumb").textContent=e.title;const s=t.steps[c.si],a=t.steps.length,o=s.scene(),n=le(o);i("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">${e.title}</p>
      <h2 class="lesson-head__title">${t.title}</h2>
      <p class="lesson-head__sum">${t.summary}</p>
    </article>

    <figure class="diagram" id="diagram" title="Double-click for fullscreen">${n.svg}</figure>
    ${me(o.flows)}
    ${ge(s.code)}

    <section class="step">
      <h3 class="step__title">${s.title}</h3>
      <div class="step__body">${s.body}</div>
      ${s.goals?`<ul class="goals">${s.goals.map(d=>`<li class="${d.step<=c.si?"is-done":""}"><span class="dot"></span>${d.text}</li>`).join("")}</ul>`:""}
    </section>

    <nav class="controls" aria-label="Step controls">
      <button class="navbtn" id="prev"${c.si===0&&c.li===0?" disabled":""}>← Back</button>
      <div class="progress">
        <div class="bar"><i style="width:${(c.si+1)/a*100}%"></i></div>
        <div class="stepcount">Step ${c.si+1} of ${a}</div>
      </div>
      <button class="navbtn navbtn--icon" id="pause" title="Pause / resume">${A.paused?"▶":"❙❙"}</button>
      <button class="navbtn navbtn--icon" id="speed" title="Animation speed">${A.speed}×</button>
      <button class="navbtn navbtn--icon" id="replay" title="Replay (R)">↻</button>
      <button class="navbtn primary" id="next">${c.si===a-1?c.li===M.length-1?"Finish":"Next lesson →":"Next →"}</button>
    </nav>`,pe();const l=i("#diagram"),_=()=>D=de(l,n,A);_();const m=i("svg",l);m.addEventListener("mouseover",d=>{const k=d.target.closest(".node");k&&K(m,k.dataset.id,o.flows||[])}),m.addEventListener("mouseleave",()=>W(m)),s.code&&i("#content").querySelectorAll(".code__line.is-mapped").forEach(d=>{d.addEventListener("mouseenter",()=>K(m,d.dataset.hw,o.flows||[])),d.addEventListener("mouseleave",()=>W(m))});const p=(d,k)=>{if(!(d<0)){if(d>=M.length)return we();c.li=d,c.si=k,Q(),O()}};i("#prev").onclick=()=>{c.si>0?p(c.li,c.si-1):c.li>0&&p(c.li-1,M[c.li-1].lesson.steps.length-1)},i("#next").onclick=()=>c.si<a-1?p(c.li,c.si+1):p(c.li+1,0),i("#replay").onclick=_,i("#pause").onclick=d=>{A.paused=!A.paused,d.currentTarget.textContent=A.paused?"▶":"❙❙"},i("#speed").onclick=d=>{const k=[.5,1,2];A.speed=k[(k.indexOf(A.speed)+1)%k.length],d.currentTarget.textContent=A.speed+"×"},l.ondblclick=()=>document.fullscreenElement?document.exitFullscreen():l.requestFullscreen()}function be(){D(),j(),i("#crumb").textContent="Practice",i("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Hands-on</p>
      <h2 class="lesson-head__title">Practice</h2>
      <p class="lesson-head__sum">Read the task, reason about the hardware, then reveal a reference solution.</p>
    </article>
    <div class="practice">
      ${re.map((e,t)=>`
        <section class="exercise" data-i="${t}">
          <div class="exercise__top">
            <span class="exercise__topic">${e.topic}</span>
            <span class="exercise__hw">runs on: ${e.hw}</span>
          </div>
          <h3 class="exercise__title">${e.title}</h3>
          <p class="exercise__prompt">${e.prompt}</p>
          <pre class="snippet"><code>${q(e.starter)}</code></pre>
          <p class="exercise__hint">Hint: ${e.hint}</p>
          <button class="navbtn" data-reveal="${t}">Reveal solution</button>
          <pre class="snippet snippet--solution" data-sol="${t}" hidden><code>${q(e.solution)}</code></pre>
        </section>`).join("")}
    </div>`,i("#content").querySelectorAll("[data-reveal]").forEach(e=>{e.onclick=()=>{const t=i(`[data-sol="${e.dataset.reveal}"]`);t.hidden=!t.hidden,e.textContent=t.hidden?"Reveal solution":"Hide solution"}})}function fe(){D(),j(),i("#crumb").textContent="Resources",i("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Go deeper</p>
      <h2 class="lesson-head__title">Resources &amp; source repos</h2>
      <p class="lesson-head__sum">Real tutorials and codebases to continue learning GPU development and board design.</p>
    </article>
    <div class="resources">
      ${ie.map(e=>`<a href="${e.url}" target="_blank" rel="noopener"><b>${e.name}</b><span>${e.note}</span></a>`).join("")}
    </div>`}function we(){L.set("pos",{li:0,si:0}),i("#crumb").textContent="Complete",i("#content").innerHTML=`
    <article class="lesson-head">
      <p class="chapter-tag">Course complete</p>
      <h2 class="lesson-head__title">You’ve reached the end 🎉</h2>
      <p class="lesson-head__sum">Open Resources to keep going with real CUDA code and board-design material.</p>
    </article>
    <button class="navbtn primary" id="restart">Back to start</button>`,i("#restart").onclick=()=>{c.li=0,c.si=0,O()}}document.addEventListener("keydown",e=>{if(e.target.tagName==="INPUT")return;const t=e.key.toLowerCase();e.key==="ArrowRight"?(e.preventDefault(),i("#next")?.click()):e.key==="ArrowLeft"?(e.preventDefault(),i("#prev")?.click()):t==="r"?i("#replay")?.click():t==="f"?i("#diagram")?.requestFullscreen?.():e.key==="/"&&(e.preventDefault(),i("#search")?.focus())});function ye(){const e=L.get("theme",null);e&&(document.documentElement.dataset.theme=e);const t=L.get("pos",null);t&&t.li>=0&&t.li<M.length&&t.si>=0&&t.si<M[t.li].lesson.steps.length&&(c.li=t.li,c.si=t.si),ue(),O()}ye();
