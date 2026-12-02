// main.js — application shell + controller.
// Sections: state · persistence · shell · navigation · rendering · overlays · boot
import './style.css';
import { course, resources, practice } from './course.js';
import {
  renderScene, animate, connectHighlight, clearHighlight, KIND_COLOR, KIND_LABEL,
} from './render.js';

const app = document.getElementById('app');
const $ = (sel, root = app) => root.querySelector(sel);

// ---- flat lesson index ----------------------------------------------------
const lessons = [];
course.forEach((chapter) => chapter.lessons.forEach((lesson) => lessons.push({ chapter, lesson })));
const totalSteps = lessons.reduce((n, l) => n + l.lesson.steps.length, 0);

// ---- state ----------------------------------------------------------------
const state = { li: 0, si: 0 };
const anim = { speed: 1, paused: false };
let stopAnim = () => {};

// ---- persistence ----------------------------------------------------------
const store = {
  get(k, d) { try { const v = localStorage.getItem('gpu:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('gpu:' + k, JSON.stringify(v)); } catch { /* ignore */ } },
};
const persistPos = () => store.set('pos', state);

// ---- shell ----------------------------------------------------------------
function shellTemplate() {
  return `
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
          <span id="totalLabel">0 / ${totalSteps} steps</span>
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
      <main class="stage" id="stage"><div class="wrap" id="content"></div></main>
    </div>

    <div class="scrim" id="scrim" hidden></div>`;
}

function buildShell() {
  app.innerHTML = shellTemplate();
  renderNav('');

  $('#nav').addEventListener('click', (e) => {
    const ch = e.target.closest('.chapter__title');
    if (ch) {
      const id = ch.dataset.ch;
      if (collapsed.has(id)) collapsed.delete(id); else collapsed.add(id);
      store.set('collapsed', [...collapsed]);
      renderNav($('#search').value);
      return;
    }
    const b = e.target.closest('.lesson');
    if (!b) return;
    state.li = +b.dataset.li; state.si = 0;
    persistPos(); closeSidebar(); render();
  });

  const search = $('#search');
  search.addEventListener('input', () => renderNav(search.value));
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { const first = $('#nav .lesson'); if (first) first.click(); }
    if (e.key === 'Escape') { search.value = ''; renderNav(''); search.blur(); }
  });

  $('#themeBtn').onclick = () => {
    const d = document.documentElement;
    d.dataset.theme = d.dataset.theme === 'dark' ? 'light' : 'dark';
    store.set('theme', d.dataset.theme);
  };
  $('#resBtn').onclick = showResources;
  $('#practiceBtn').onclick = showPractice;

  // mobile drawer
  $('#menuBtn').onclick = () => app.classList.toggle('nav-open');
  $('#scrim').onclick = closeSidebar;
}

const closeSidebar = () => app.classList.remove('nav-open');

// collapsed chapter ids (accordion state), persisted.
// Default: all sections collapsed EXCEPT the one holding the current lesson,
// so the sidebar always shows a populated, clearly-implemented list.
const allChapterIds = course.map((c) => c.id);
const activeChapterId = lessons[state.li].chapter.id;
const defaultCollapsed = allChapterIds.filter((id) => id !== activeChapterId);
const collapsed = new Set(store.get('collapsed', defaultCollapsed));

// ---- navigation -----------------------------------------------------------
function renderNav(q) {
  q = (q || '').trim().toLowerCase();
  const searching = q.length > 0;
  const nav = $('#nav');
  let any = false;
  nav.innerHTML = course.map((ch) => {
    const matches = ch.lessons
      .map((ln) => ({ ln, gi: lessons.findIndex((x) => x.lesson === ln) }))
      .filter(({ ln }) => !searching || (ln.title + ' ' + ln.summary + ' ' + ch.title).toLowerCase().includes(q));
    if (!matches.length) return '';
    any = true;
    const isCollapsed = !searching && collapsed.has(ch.id);
    return `<section class="chapter${isCollapsed ? ' is-collapsed' : ''}">
      <button class="chapter__title" data-ch="${ch.id}" aria-expanded="${!isCollapsed}">
        <span>${ch.title}</span><span class="chapter__caret" aria-hidden="true">▾</span>
      </button>
      <div class="chapter__list">${matches.map(({ ln, gi }) => `
        <button class="lesson${gi === state.li ? ' is-active' : ''}" data-li="${gi}"${gi === state.li ? ' aria-current="true"' : ''}>
          <span class="lesson__name">${ln.title}</span>
          <span class="lesson__sum">${ln.summary}</span>
        </button>`).join('')}</div>
    </section>`;
  }).join('');
  if (!any) nav.innerHTML = `<p class="noresults">No lessons match “${q}”.</p>`;
}

function updateProgress() {
  const done = lessons.slice(0, state.li).reduce((n, l) => n + l.lesson.steps.length, 0) + state.si + 1;
  const bar = $('#totalBar'); if (bar) bar.style.width = (done / totalSteps) * 100 + '%';
  const lbl = $('#totalLabel'); if (lbl) lbl.textContent = `${done} / ${totalSteps} steps`;
}

// ---- rendering ------------------------------------------------------------
function legendHtml(flows) {
  const kinds = [...new Set((flows || []).map((f) => f.kind || 'msg'))];
  if (!kinds.length) return '';
  return `<div class="legend">${kinds.map((k) =>
    `<span><i style="background:${KIND_COLOR[k] || '#2b3a52'}"></i>${KIND_LABEL[k] || k}</span>`).join('')}</div>`;
}

// Code listing where each line is tagged with the hardware part that runs it.
// Hovering a line highlights the matching node in the diagram above.
function codeHtml(code) {
  if (!code || !code.length) return '';
  const rows = code.map((ln, i) => {
    const badge = ln.hw
      ? `<span class="code__hw" data-hw="${ln.hw}">${ln.hw}</span>`
      : '<span class="code__hw code__hw--none"></span>';
    return `<div class="code__line${ln.hw ? ' is-mapped' : ''}" data-hw="${ln.hw || ''}">`
      + `<span class="code__no">${i + 1}</span>`
      + `<code>${escapeHtml(ln.t)}</code>${badge}</div>`;
  }).join('');
  return `<div class="codecard"><div class="codecard__head">Code → hardware</div><div class="code">${rows}</div></div>`;
}

function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function render() {
  stopAnim();
  renderNav($('#search').value);
  const { chapter, lesson } = lessons[state.li];
  $('#crumb').textContent = chapter.title;

  const step = lesson.steps[state.si];
  const total = lesson.steps.length;
  const scene = step.scene();
  const rendered = renderScene(scene);

  $('#content').innerHTML = `
    <article class="lesson-head">
      <p class="chapter-tag">${chapter.title}</p>
      <h2 class="lesson-head__title">${lesson.title}</h2>
      <p class="lesson-head__sum">${lesson.summary}</p>
    </article>

    <figure class="diagram" id="diagram" title="Double-click for fullscreen">${rendered.svg}</figure>
    ${legendHtml(scene.flows)}
    ${codeHtml(step.code)}

    <section class="step">
      <h3 class="step__title">${step.title}</h3>
      <div class="step__body">${step.body}</div>
      ${step.goals ? `<ul class="goals">${step.goals.map((g) =>
        `<li class="${g.step <= state.si ? 'is-done' : ''}"><span class="dot"></span>${g.text}</li>`).join('')}</ul>` : ''}
    </section>

    <nav class="controls" aria-label="Step controls">
      <button class="navbtn" id="prev"${state.si === 0 && state.li === 0 ? ' disabled' : ''}>← Back</button>
      <div class="progress">
        <div class="bar"><i style="width:${((state.si + 1) / total) * 100}%"></i></div>
        <div class="stepcount">Step ${state.si + 1} of ${total}</div>
      </div>
      <button class="navbtn navbtn--icon" id="pause" title="Pause / resume">${anim.paused ? '▶' : '❙❙'}</button>
      <button class="navbtn navbtn--icon" id="speed" title="Animation speed">${anim.speed}×</button>
      <button class="navbtn navbtn--icon" id="replay" title="Replay (R)">↻</button>
      <button class="navbtn primary" id="next">${state.si === total - 1 ? (state.li === lessons.length - 1 ? 'Finish' : 'Next lesson →') : 'Next →'}</button>
    </nav>`;

  updateProgress();

  const diagram = $('#diagram');
  const start = () => (stopAnim = animate(diagram, rendered, anim));
  start();

  const svg = $('svg', diagram);
  svg.addEventListener('mouseover', (e) => { const g = e.target.closest('.node'); if (g) connectHighlight(svg, g.dataset.id, scene.flows || []); });
  svg.addEventListener('mouseleave', () => clearHighlight(svg));

  // code → hardware hover linking
  if (step.code) {
    $('#content').querySelectorAll('.code__line.is-mapped').forEach((line) => {
      line.addEventListener('mouseenter', () => connectHighlight(svg, line.dataset.hw, scene.flows || []));
      line.addEventListener('mouseleave', () => clearHighlight(svg));
    });
  }

  const go = (dl, ds) => {
    if (dl < 0) return;
    if (dl >= lessons.length) return showFinish();
    state.li = dl; state.si = ds; persistPos(); render();
  };

  $('#prev').onclick = () => {
    if (state.si > 0) go(state.li, state.si - 1);
    else if (state.li > 0) go(state.li - 1, lessons[state.li - 1].lesson.steps.length - 1);
  };
  $('#next').onclick = () => (state.si < total - 1 ? go(state.li, state.si + 1) : go(state.li + 1, 0));
  $('#replay').onclick = start;
  $('#pause').onclick = (e) => { anim.paused = !anim.paused; e.currentTarget.textContent = anim.paused ? '▶' : '❙❙'; };
  $('#speed').onclick = (e) => {
    const opts = [0.5, 1, 2];
    anim.speed = opts[(opts.indexOf(anim.speed) + 1) % opts.length];
    e.currentTarget.textContent = anim.speed + '×';
  };
  diagram.ondblclick = () => (document.fullscreenElement ? document.exitFullscreen() : diagram.requestFullscreen());
}

// ---- overlays -------------------------------------------------------------
function showPractice() {
  stopAnim(); closeSidebar();
  $('#crumb').textContent = 'Practice';
  $('#content').innerHTML = `
    <article class="lesson-head">
      <p class="chapter-tag">Hands-on</p>
      <h2 class="lesson-head__title">Practice</h2>
      <p class="lesson-head__sum">Read the task, reason about the hardware, then reveal a reference solution.</p>
    </article>
    <div class="practice">
      ${practice.map((p, i) => `
        <section class="exercise" data-i="${i}">
          <div class="exercise__top">
            <span class="exercise__topic">${p.topic}</span>
            <span class="exercise__hw">runs on: ${p.hw}</span>
          </div>
          <h3 class="exercise__title">${p.title}</h3>
          <p class="exercise__prompt">${p.prompt}</p>
          <pre class="snippet"><code>${escapeHtml(p.starter)}</code></pre>
          <p class="exercise__hint">Hint: ${p.hint}</p>
          <button class="navbtn" data-reveal="${i}">Reveal solution</button>
          <pre class="snippet snippet--solution" data-sol="${i}" hidden><code>${escapeHtml(p.solution)}</code></pre>
        </section>`).join('')}
    </div>`;
  $('#content').querySelectorAll('[data-reveal]').forEach((b) => {
    b.onclick = () => {
      const sol = $(`[data-sol="${b.dataset.reveal}"]`);
      sol.hidden = !sol.hidden;
      b.textContent = sol.hidden ? 'Reveal solution' : 'Hide solution';
    };
  });
}

function showResources() {
  stopAnim(); closeSidebar();
  $('#crumb').textContent = 'Resources';
  $('#content').innerHTML = `
    <article class="lesson-head">
      <p class="chapter-tag">Go deeper</p>
      <h2 class="lesson-head__title">Resources &amp; source repos</h2>
      <p class="lesson-head__sum">Real tutorials and codebases to continue learning GPU development and board design.</p>
    </article>
    <div class="resources">
      ${resources.map((r) => `<a href="${r.url}" target="_blank" rel="noopener"><b>${r.name}</b><span>${r.note}</span></a>`).join('')}
    </div>`;
}

function showFinish() {
  store.set('pos', { li: 0, si: 0 });
  $('#crumb').textContent = 'Complete';
  $('#content').innerHTML = `
    <article class="lesson-head">
      <p class="chapter-tag">Course complete</p>
      <h2 class="lesson-head__title">You’ve reached the end 🎉</h2>
      <p class="lesson-head__sum">Open Resources to keep going with real CUDA code and board-design material.</p>
    </article>
    <button class="navbtn primary" id="restart">Back to start</button>`;
  $('#restart').onclick = () => { state.li = 0; state.si = 0; render(); };
}

// ---- keyboard shortcuts ---------------------------------------------------
document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (e.key === 'ArrowRight') { e.preventDefault(); $('#next')?.click(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); $('#prev')?.click(); }
  else if (k === 'r') $('#replay')?.click();
  else if (k === 'f') $('#diagram')?.requestFullscreen?.();
  else if (e.key === '/') { e.preventDefault(); $('#search')?.focus(); }
});

// ---- boot -----------------------------------------------------------------
function boot() {
  const theme = store.get('theme', null);
  if (theme) document.documentElement.dataset.theme = theme;
  const pos = store.get('pos', null);
  if (pos && pos.li >= 0 && pos.li < lessons.length && pos.si >= 0 && pos.si < lessons[pos.li].lesson.steps.length) {
    state.li = pos.li; state.si = pos.si;
  }
  buildShell();
  render();
}
boot();