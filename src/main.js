// main.js — wiring: sidebar + search, step-through, keyboard nav, progress
// persistence, animation speed/pause, node hover, legend, theme + fullscreen.
import './style.css';
import { course, resources } from './course.js';
import { renderScene, animate, connectHighlight, clearHighlight, KIND_COLOR, KIND_LABEL } from './render.js';

const app = document.getElementById('app');

// ---- flat lesson list -----------------------------------------------------
const lessons = [];
course.forEach((chapter) => chapter.lessons.forEach((lesson) => lessons.push({ chapter, lesson })));

let cur = { li: 0, si: 0 };
let stopAnim = () => {};
const anim = { speed: 1, paused: false };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduceMotion) anim.paused = true;

// ---- persistence ----------------------------------------------------------
const store = {
  get(k, d) { try { const v = localStorage.getItem('gpu:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('gpu:' + k, JSON.stringify(v)); } catch (e) {} },
};
function persistPos() { store.set('pos', cur); }

function buildShell() {
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand">
        <img src="./favicon.svg" alt="" />
        <div><h1>GPU Development</h1><p>an interactive course</p></div>
      </div>
      <div class="search"><input id="search" type="search" placeholder="Search lessons  ( / )" autocomplete="off" /><span class="kbd">/</span></div>
      <div class="sidebar__section">Course Contents</div>
      <nav id="nav"></nav>
    </aside>
    <div class="main">
      <div class="topbar">
        <span class="chip" id="crumb">Foundations</span>
        <span class="spacer"></span>
        <button class="iconbtn" id="themeBtn" title="Toggle theme">◐ Theme</button>
        <button class="iconbtn" id="resBtn">Resources</button>
      </div>
      <div class="stage"><div class="wrap" id="content"></div></div>
    </div>`;

  renderNav('');

  app.querySelector('#nav').addEventListener('click', (e) => {
    const b = e.target.closest('.lesson');
    if (!b) return;
    cur = { li: +b.dataset.li, si: 0 };
    persistPos();
    render();
  });

  const search = app.querySelector('#search');
  search.addEventListener('input', () => renderNav(search.value));
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = app.querySelector('#nav .lesson'); if (first) first.click(); }
    if (e.key === 'Escape') { search.value = ''; renderNav(''); search.blur(); }
  });

  app.querySelector('#themeBtn').onclick = () => {
    const d = document.documentElement;
    d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', d.dataset.theme);
  };
  app.querySelector('#resBtn').onclick = showResources;
}

function renderNav(q) {
  q = (q || '').trim().toLowerCase();
  const nav = app.querySelector('#nav');
  let any = false;
  nav.innerHTML = course
    .map((ch) => {
      const matches = ch.lessons
        .map((ln) => ({ ln, gi: lessons.findIndex((x) => x.lesson === ln) }))
        .filter(({ ln }) => !q || (ln.title + ' ' + ln.summary + ' ' + ch.title).toLowerCase().includes(q));
      if (!matches.length) return '';
      any = true;
      return `<div class="chapter">
        <div class="chapter__title">${ch.title}</div>
        ${matches.map(({ ln, gi }) => `<button class="lesson ${gi === cur.li ? 'active' : ''}" data-li="${gi}">${ln.title}<small>${ln.summary}</small></button>`).join('')}
      </div>`;
    })
    .join('');
  if (!any) nav.innerHTML = `<p class="noresults">No lessons match “${q}”.</p>`;
}

function renderSidebarActive() {
  app.querySelectorAll('.lesson').forEach((b) => b.classList.toggle('active', +b.dataset.li === cur.li));
}

function legendHtml(flows) {
  const kinds = [...new Set(flows.map((f) => f.kind || 'msg'))];
  if (!kinds.length) return '';
  return `<div class="legend">${kinds
    .map((k) => `<span><i style="background:${KIND_COLOR[k] || '#2b3a52'}"></i>${KIND_LABEL[k] || k}</span>`)
    .join('')}</div>`;
}

function render() {
  stopAnim();
  renderSidebarActive();
  const { chapter, lesson } = lessons[cur.li];
  app.querySelector('#crumb').textContent = chapter.title;

  const step = lesson.steps[cur.si];
  const total = lesson.steps.length;
  const scene = step.scene();
  const rendered = renderScene(scene);

  const content = app.querySelector('#content');
  content.innerHTML = `
    <div class="lesson-head">
      <div class="chapter-tag">${chapter.title}</div>
      <h2>${lesson.title}</h2>
      <p>${lesson.summary}</p>
    </div>

    <div class="diagram" id="diagram">${rendered.svg}</div>
    ${legendHtml(scene.flows || [])}

    <div class="step">
      <div class="step__title">${step.title}</div>
      <div class="step__body">${step.body}</div>
      ${
        step.goals
          ? `<ul class="goals">${step.goals
              .map((g) => `<li class="${g.step <= cur.si ? 'done' : ''}"><span class="dot"></span>${g.text}</li>`)
              .join('')}</ul>`
          : ''
      }
    </div>

    <div class="controls">
      <button class="navbtn" id="prev" ${cur.si === 0 && cur.li === 0 ? 'disabled' : ''}>← Back</button>
      <div class="progress">
        <div class="bar"><i style="width:${((cur.si + 1) / total) * 100}%"></i></div>
        <div class="stepcount">Step ${cur.si + 1} of ${total}</div>
      </div>
      <button class="navbtn" id="pause" title="Pause / resume animation">${anim.paused ? '▶ Play' : '❙❙ Pause'}</button>
      <button class="navbtn" id="speed" title="Animation speed">${anim.speed}×</button>
      <button class="navbtn" id="replay">↻ Replay</button>
      <button class="navbtn primary" id="next">${cur.si === total - 1 ? (cur.li === lessons.length - 1 ? 'Finish' : 'Next lesson →') : 'Next →'}</button>
    </div>`;

  const diagram = content.querySelector('#diagram');
  const start = () => (stopAnim = animate(diagram, rendered, anim));
  start();

  // node hover highlight
  const svg = diagram.querySelector('svg');
  svg.addEventListener('mouseover', (e) => { const g = e.target.closest('.node'); if (g) connectHighlight(svg, g.dataset.id, scene.flows || []); });
  svg.addEventListener('mouseleave', () => clearHighlight(svg));

  const go = (dl, ds) => {
    if (dl < 0) return;
    if (dl >= lessons.length) return showFinish();
    cur = { li: dl, si: ds };
    persistPos();
    render();
  };

  content.querySelector('#prev').onclick = () => {
    if (cur.si > 0) go(cur.li, cur.si - 1);
    else if (cur.li > 0) { const p = lessons[cur.li - 1].lesson; go(cur.li - 1, p.steps.length - 1); }
  };
  content.querySelector('#next').onclick = () => {
    if (cur.si < total - 1) go(cur.li, cur.si + 1);
    else go(cur.li + 1, 0);
  };
  content.querySelector('#replay').onclick = start;
  content.querySelector('#pause').onclick = (e) => { anim.paused = !anim.paused; e.target.textContent = anim.paused ? '▶ Play' : '❙❙ Pause'; };
  content.querySelector('#speed').onclick = (e) => {
    const opts = [0.5, 1, 2];
    anim.speed = opts[(opts.indexOf(anim.speed) + 1) % opts.length];
    e.target.textContent = anim.speed + '×';
  };
  diagram.ondblclick = () => (document.fullscreenElement ? document.exitFullscreen() : diagram.requestFullscreen());
}

function showResources() {
  stopAnim();
  renderSidebarActive();
  const content = app.querySelector('#content');
  app.querySelector('#crumb').textContent = 'Resources';
  content.innerHTML = `
    <div class="lesson-head">
      <div class="chapter-tag">Go deeper</div>
      <h2>Resources & source repos</h2>
      <p>Real tutorials and codebases to continue learning GPU development and board design.</p>
    </div>
    <div class="resources">
      ${resources.map((r) => `<a href="${r.url}" target="_blank" rel="noopener"><b>${r.name}</b><span>${r.note}</span></a>`).join('')}
    </div>`;
}

function showFinish() {
  store.set('pos', { li: 0, si: 0 });
  const content = app.querySelector('#content');
  content.innerHTML = `
    <div class="lesson-head">
      <div class="chapter-tag">Course complete</div>
      <h2>You’ve reached the end 🎉</h2>
      <p>Open Resources to keep going with real CUDA code and board-design material.</p>
    </div>
    <button class="navbtn primary" id="restart">Back to start</button>`;
  content.querySelector('#restart').onclick = () => { cur = { li: 0, si: 0 }; render(); };
}

// ---- keyboard shortcuts ---------------------------------------------------
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const { li, si } = cur;
  const total = lessons[li].lesson.steps.length;
  if (e.key === 'ArrowRight') { e.preventDefault(); app.querySelector('#next')?.click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); app.querySelector('#prev')?.click(); }
  else if (e.key.toLowerCase() === 'r') { app.querySelector('#replay')?.click(); }
  else if (e.key.toLowerCase() === 'f') { app.querySelector('#diagram')?.requestFullscreen?.(); }
  else if (e.key === '/') { e.preventDefault(); app.querySelector('#search')?.focus(); }
});

// ---- boot -----------------------------------------------------------------
const savedTheme = store.get('theme', null);
if (savedTheme) document.documentElement.dataset.theme = savedTheme;
const savedPos = store.get('pos', null);
if (savedPos && savedPos.li >= 0 && savedPos.li < lessons.length) cur = savedPos;
buildShell();
render();