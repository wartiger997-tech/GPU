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
        <button class="btn" id="viewBtn">Top view</button>
        <button class="btn" id="resetBtn">Reset view</button>
        <a class="btn" href="./index.html">← Course</a>
      </div>
    </header>

    <div class="kit__body">
      <aside class="kit__steps" id="steps"></aside>
      <main class="kit__stage">
        <div class="kit__canvas" id="canvas"></div>
        <div class="kit__hud">
          <div class="kit__kicker" id="kicker"></div>
          <h2 class="kit__title" id="title"></h2>
          <p class="kit__intro" id="intro"></p>
          <div class="kit__code" id="code"></div>
        </div>
        <div class="kit__nav">
          <button class="btn" id="prev">← Back</button>
          <span class="kit__count" id="count"></span>
          <button class="btn btn--primary" id="next">Next →</button>
        </div>
      </main>
    </div>
  </div>`;

const view = createScene(document.getElementById('canvas'));

function renderSteps() {
  document.getElementById('steps').innerHTML = buildSteps
    .map((s, i) => `
      <button class="kit__step${i === step ? ' is-active' : ''}${i < step ? ' is-done' : ''}" data-i="${i}">
        <span class="kit__step-n">${i + 1}</span>
        <span class="kit__step-label">${s.label}<small>${s.kicker}</small></span>
      </button>`)
    .join('');
}

function renderStage() {
  const s = buildSteps[step];
  document.getElementById('kicker').textContent = s.kicker;
  document.getElementById('title').textContent = s.title;
  document.getElementById('intro').textContent = s.intro;
  document.getElementById('code').innerHTML = (s.code || [])
    .map((c) => `<div class="kit__codeline"><span class="dot"></span><code>${c.t}</code><em>${c.hw}</em></div>`)
    .join('');
  document.getElementById('count').textContent = `${step + 1} / ${buildSteps.length}`;
  document.getElementById('prev').disabled = step === 0;
  document.getElementById('next').textContent = step === buildSteps.length - 1 ? 'Code map →' : 'Next →';
  view.reveal(step, buildSteps);
  renderSteps();
}

function go(i) {
  if (i < 0) return;
  onMap = false;
  if (i >= buildSteps.length) return showCodeMap();
  step = i;
  renderStage();
}

function showCodeMap() {
  onMap = true;
  document.getElementById('kicker').textContent = 'How it all connects';
  document.getElementById('title').textContent = 'From code to hardware';
  document.getElementById('intro').textContent =
    'Every line of GPU code runs on a specific piece of the board you just built. ' +
    'The host code drives the CPU; the kernel and its threads run across the SMs in the die.';
  document.getElementById('code').innerHTML = codeMap
    .map((m) => `<div class="kit__codeline kit__codeline--map"><code>${m.line}</code><em>${m.hw}</em><span class="note">${m.note}</span></div>`)
    .join('');
  document.getElementById('count').textContent = 'Code map';
  document.getElementById('prev').disabled = false;
  document.getElementById('next').textContent = '↻ Rebuild';
  view.reveal(buildSteps.length - 1, buildSteps); // show the finished card
  renderSteps();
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
document.getElementById('resetBtn').onclick = () => view.resetView();
document.getElementById('viewBtn').onclick = () => view.topView();

addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') document.getElementById('next').click();
  if (e.key === 'ArrowLeft') document.getElementById('prev').click();
});

function resize() {
  const c = document.getElementById('canvas');
  view.setSize(c.clientWidth, c.clientHeight);
}
addEventListener('resize', resize);

function loop() { view.render(); requestAnimationFrame(loop); }

resize();
renderStage();
loop();