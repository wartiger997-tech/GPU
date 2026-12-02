// kit.js — "GPU Kit": build a graphics card step by step in 3D (RoverKit-style).
import './kit/kit.css';
import { createScene } from './kit/scene.js';
import { buildSteps, codeMap } from './kit/data.js';

const app = document.getElementById('app');
let step = 0;
let onMap = false;

app.innerHTML = `
  <div class="kit">
    <header class="kit__top">
      <div class="kit__brand">
        <img src="./favicon.svg" alt="" />
        <div><h1>GPU Kit</h1><p>build &amp; explore a graphics card in 3D</p></div>
      </div>
      <div class="kit__top-actions">
        <span class="btn kit__count-badge" id="partCount">0 parts</span>
        <button class="btn" id="nightBtn">☾ Night</button>
        <button class="btn" id="runBtn">▶ Run</button>
        <button class="btn" id="wireBtn">Wireframe</button>
        <button class="btn" id="spinBtn">Spin</button>
        <button class="btn" id="snapBtn">Snapshot</button>
        <button class="btn" id="explodeBtn">Explode</button>
        <button class="btn" id="viewBtn">Top view</button>
        <button class="btn" id="resetBtn">Reset view</button>
        <button class="btn" id="fitBtn">Fit</button>
        <button class="btn" id="viewCycleBtn">Iso</button>
        <button class="btn" id="zoomOutBtn">−</button>
        <button class="btn" id="zoomInBtn">+</button>
        <a class="btn" href="./index.html">← Course</a>
      </div>
    </header>

    <div class="kit__body">
      <aside class="kit__steps">
        <div id="steps"></div>
        <div class="kit__hints">←/→ step · E explode · R run · W wire · S spin</div>
      </aside>
      <main class="kit__stage">
        <div class="kit__canvas" id="canvas"></div>
        <section class="kit__info" id="info"></section>
        <div class="kit__nav">
          <button class="btn" id="prev">← Back</button>
          <input class="kit__scrub" id="scrub" type="range" min="0" max="${buildSteps.length - 1}" value="0" aria-label="Build step" />
          <span class="kit__count" id="count"></span>
          <button class="btn btn--primary" id="next">Next →</button>
        </div>
      </main>
    </div>
  </div>`;

const view = createScene(document.getElementById('canvas'), { onPick: (i) => { if (i != null && !onMap) go(i); } });

function renderSteps() {
  const doneParts = buildSteps.slice(0, onMap ? buildSteps.length : step + 1).reduce((a, s) => a + s.parts.length, 0);
  const totalParts = buildSteps.reduce((a, s) => a + s.parts.length, 0);
  document.getElementById('steps').innerHTML =
    `<div class="kit__buildbar"><i style="width:${(doneParts / totalParts) * 100}%"></i></div>` +
    buildSteps
      .map((s, i) => `
      <button class="kit__step${i === step && !onMap ? ' is-active' : ''}${i < step || onMap ? ' is-done' : ''}" data-i="${i}">
        <span class="kit__step-n">${i + 1}</span>
        <span class="kit__step-label">${s.label}<small>${s.kicker}</small></span>
        <span class="kit__step-parts">${s.parts.length}</span>
      </button>`)
      .join('');
}

function checksHtml(checks) {
  const allOk = checks.every((c) => c.ok);
  return `<div class="kit__status${allOk ? ' is-ok' : ''}">
    <span class="kit__status-dot"></span>
    <b>${allOk ? 'Working' : 'Check'}</b>
    <ul>${checks.map((c) => `<li>${c.ok ? '✓' : '✗'} ${c.text}</li>`).join('')}</ul>
  </div>`;
}

function renderStage() {
  onMap = false;
  const s = buildSteps[step];
  history.replaceState(null, '', '#' + s.id);
  const code = (s.code || []).map((c) => `<div class="kit__codeline"><code>${c.t}</code><em>${c.hw}</em></div>`).join('');
  document.getElementById('info').innerHTML = `
    <div class="kit__kicker">${s.kicker}</div>
    <h2 class="kit__title">${s.title}</h2>
    <p class="kit__intro">${s.intro}</p>
    ${s.details ? `<div class="kit__block"><h3>Parts added</h3>${s.details.map((d) => `<div class="kit__detail"><b>${d.name}</b>${d.spec ? `<span class="kit__spec">${d.spec}</span>` : ''}<span>${d.text}</span></div>`).join('')}</div>` : ''}
    ${s.wiring ? `<div class="kit__block"><h3>Wiring</h3><ul class="kit__wiring">${s.wiring.map((w) => `<li>${w}</li>`).join('')}</ul></div>` : ''}
    ${code ? `<div class="kit__block"><h3>Code → hardware</h3><div class="kit__code">${code}</div></div>` : ''}
    ${s.checks ? checksHtml(s.checks) : ''}`;
  document.getElementById('count').textContent = `${step + 1} / ${buildSteps.length}`;
  const scrub = document.getElementById('scrub'); if (scrub) scrub.value = step;
  document.getElementById('prev').disabled = step === 0;
  document.getElementById('next').textContent = step === buildSteps.length - 1 ? 'Code map →' : 'Next →';
  view.reveal(step, buildSteps);
  updatePartCount();
  renderSteps();
  document.getElementById('info').scrollTop = 0;
}

function showCodeMap() {
  onMap = true;
  history.replaceState(null, '', '#code-map');
  document.getElementById('info').innerHTML = `
    <div class="kit__kicker">How it all connects</div>
    <h2 class="kit__title">From code to hardware</h2>
    <p class="kit__intro">Every line of GPU code runs on a specific piece of the board you just built.</p>
    <div class="kit__block kit__map">${codeMap.map((m) => `<div class="kit__maprow"><code>${m.line}</code><em>${m.hw}</em><span>${m.note}</span></div>`).join('')}</div>
    ${checksHtml([{ ok: true, text: 'Full card assembled' }, { ok: true, text: 'Code path verified end-to-end' }])}`;
  document.getElementById('count').textContent = 'Code map';
  document.getElementById('prev').disabled = false;
  document.getElementById('next').textContent = '↻ Rebuild';
  view.reveal(buildSteps.length - 1, buildSteps);
  updatePartCount();
  renderSteps();
  document.getElementById('info').scrollTop = 0;
}

function go(i) {
  if (i < 0) return;
  if (i >= buildSteps.length) return showCodeMap();
  step = i;
  renderStage();
}

document.getElementById('steps').addEventListener('click', (e) => {
  const b = e.target.closest('.kit__step');
  if (b) go(+b.dataset.i);
});
document.getElementById('prev').onclick = () => go(step - 1);
document.getElementById('next').onclick = () => {
  if (onMap) { step = 0; onMap = false; renderStage(); }
  else go(step + 1);
};
document.getElementById('scrub').addEventListener('input', (e) => go(+e.target.value));
document.getElementById('resetBtn').onclick = () => view.resetView();
document.getElementById('fitBtn').onclick = () => view.fit();
const VIEWS = ['iso', 'front', 'side', 'top'];
let viewIx = 0;
document.getElementById('viewCycleBtn').onclick = (e) => {
  viewIx = (viewIx + 1) % VIEWS.length;
  const v = VIEWS[viewIx];
  view.setView(v);
  e.currentTarget.textContent = v[0].toUpperCase() + v.slice(1);
};
document.getElementById('zoomInBtn').onclick = () => view.zoom(0.85);
document.getElementById('zoomOutBtn').onclick = () => view.zoom(1.18);
document.getElementById('nightBtn').onclick = (e) => {
  const on = !document.body.classList.contains('night');
  document.body.classList.toggle('night', on);
  view.setNight(on);
  e.currentTarget.textContent = on ? '☀ Day' : '☾ Night';
};
document.getElementById('viewBtn').onclick = () => view.topView();
document.getElementById('explodeBtn').onclick = (e) => {
  const on = !view.isExploded();
  view.setExploded(on);
  e.currentTarget.textContent = on ? 'Assemble' : 'Explode';
};
document.getElementById('runBtn').onclick = (e) => {
  const on = !view.isRunning();
  view.setRunning(on);
  e.currentTarget.textContent = on ? '❙❙ Stop' : '▶ Run';
};
document.getElementById('wireBtn').onclick = (e) => {
  const on = !view.isWireframe();
  view.setWireframe(on);
  e.currentTarget.textContent = on ? 'Solid' : 'Wireframe';
};
document.getElementById('spinBtn').onclick = (e) => {
  const on = !view.isAutoRotate();
  view.setAutoRotate(on);
  e.currentTarget.textContent = on ? 'Stop spin' : 'Spin';
};
document.getElementById('snapBtn').onclick = () => {
  const url = view.snapshot();
  const a = document.createElement('a');
  a.href = url; a.download = 'gpu-kit-' + (buildSteps[step]?.id || 'map') + '.png';
  a.click();
};

function updatePartCount() {
  const n = buildSteps.slice(0, step + 1).reduce((a, s) => a + s.parts.length, 0);
  const el = document.getElementById('partCount');
  if (el) el.textContent = n + ' parts';
}

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') document.getElementById('next').click();
  if (e.key === 'ArrowLeft') document.getElementById('prev').click();
  const k = e.key.toLowerCase();
  if (k === 'e') document.getElementById('explodeBtn').click();
  if (k === 'r') document.getElementById('runBtn').click();
  if (k === 'w') document.getElementById('wireBtn').click();
  if (k === 's') document.getElementById('spinBtn').click();
});

function resize() {
  const c = document.getElementById('canvas');
  view.setSize(c.clientWidth, c.clientHeight);
}
addEventListener('resize', resize);

function loop() { view.render(); requestAnimationFrame(loop); }

resize();
// deep-link: open at the step named in the URL hash, if any
const startId = decodeURIComponent(location.hash.slice(1));
const startIdx = buildSteps.findIndex((s) => s.id === startId);
if (startIdx >= 0) step = startIdx;
else if (startId === 'code-map') { step = buildSteps.length - 1; }
renderStage();
if (startId === 'code-map') showCodeMap();
loop();