// main.js — wiring: build the sidebar, drive the step-through, theme + fullscreen.
import './style.css';
import { course, resources } from './course.js';
import { renderScene, animate } from './render.js';

const app = document.getElementById('app');

// ---- build a flat list of {chapter, lesson, stepIndex} --------------------
const lessons = [];
course.forEach((chapter) => {
  chapter.lessons.forEach((lesson) => {
    lessons.push({ chapter, lesson });
  });
});

let cur = { li: 0, si: 0 }; // lesson index, step index
let stopAnim = () => {};

function persistTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  try { localStorage.setItem('gpu:theme', JSON.stringify(dark ? 'dark' : 'light')); } catch (e) {}
}

function buildShell() {
  app.innerHTML = `
    <aside class="sidebar">
      <div class="brand">
        <img src="./favicon.svg" alt="" />
        <div><h1>GPU Development</h1><p>an interactive course</p></div>
      </div>
      <nav id="nav"></nav>
    </aside>
    <div class="main">
      <div class="topbar">
        <span class="chip" id="crumb">Foundations</span>
        <span class="spacer"></span>
        <button class="iconbtn" id="themeBtn">◐ Theme</button>
        <button class="iconbtn" id="resBtn">Resources</button>
      </div>
      <div class="stage"><div class="wrap" id="content"></div></div>
    </div>`;

  // sidebar
  const nav = app.querySelector('#nav');
  nav.innerHTML = course
    .map(
      (ch) => `<div class="chapter">
        <div class="chapter__title">${ch.title}</div>
        ${ch.lessons
          .map((ln) => {
            const gi = lessons.findIndex((x) => x.lesson === ln);
            return `<button class="lesson" data-li="${gi}">${ln.title}<small>${ln.summary}</small></button>`;
          })
          .join('')}
      </div>`
    )
    .join('');

  nav.addEventListener('click', (e) => {
    const b = e.target.closest('.lesson');
    if (!b) return;
    cur = { li: +b.dataset.li, si: 0 };
    render();
  });

  app.querySelector('#themeBtn').onclick = () => {
    const d = document.documentElement;
    d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark';
    persistTheme();
  };
  app.querySelector('#resBtn').onclick = showResources;
}

function renderSidebarActive() {
  app.querySelectorAll('.lesson').forEach((b) => {
    b.classList.toggle('active', +b.dataset.li === cur.li);
  });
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
      <button class="navbtn" id="replay">↻ Replay</button>
      <button class="navbtn primary" id="next">${cur.si === total - 1 ? (cur.li === lessons.length - 1 ? 'Finish' : 'Next lesson →') : 'Next →'}</button>
    </div>`;

  const diagram = content.querySelector('#diagram');
  stopAnim = animate(diagram, rendered);

  const go = (dl, ds) => {
    if (dl < 0) return;
    if (dl >= lessons.length) return showFinish();
    cur = { li: dl, si: ds };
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
  content.querySelector('#replay').onclick = () => { stopAnim(); stopAnim = animate(diagram, rendered); };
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

// ---- boot -----------------------------------------------------------------
try {
  const saved = JSON.parse(localStorage.getItem('gpu:theme'));
  if (saved) document.documentElement.dataset.theme = saved;
} catch (e) {}
buildShell();
render();