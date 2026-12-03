// Ugly sweater generator UI: generate, level slider, ugliness meter, download.

import { CANVAS_H, CANVAS_W, MAX_LEVEL, generateSweater, renderSweater, type SweaterState } from './sweater.js';

const app = document.querySelector<HTMLElement>('#app');
if (app === null) throw new Error('Missing #app in index.html');

app.innerHTML = `
  <style>
    .sweater-app {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1rem;
      padding: 3.5rem 1rem 2rem;
      background: radial-gradient(circle at 50% 20%, #17352a, #0b1a14 70%);
      color: #f6ecd6;
      font-family: "Comic Sans MS", "Comic Neue", system-ui, cursive;
    }
    h1 { margin: 0; font-size: 1.6rem; text-align: center; }
    h1 small { display: block; font-size: 0.9rem; color: #e2ab2f; }
    .stage {
      background: rgba(255, 255, 255, 0.06);
      border: 4px dashed rgba(230, 200, 150, 0.35);
      border-radius: 16px;
      padding: 0.75rem;
      line-height: 0;
    }
    canvas { width: min(640px, 92vw); height: auto; border-radius: 8px; }
    .controls { display: flex; flex-wrap: wrap; gap: 0.75rem 1.25rem; align-items: center; justify-content: center; }
    button {
      font: inherit;
      padding: 0.5rem 1.1rem;
      border-radius: 10px;
      border: 2px solid #b8232f;
      background: #b8232f;
      color: #f6ecd6;
      cursor: pointer;
    }
    button:hover { background: #d02f3c; }
    button.ghost { background: transparent; }
    button.ghost:hover { background: rgba(184, 35, 47, 0.35); }
    .level { display: flex; align-items: center; gap: 0.5rem; }
    input[type="range"] { width: 140px; accent-color: #b8232f; }
    .meter-wrap { width: min(640px, 92vw); }
    .meter-label { display: flex; justify-content: space-between; font-size: 0.9rem; margin-bottom: 0.25rem; }
    .meter {
      height: 1.25rem;
      border-radius: 0.6rem;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.12);
      border: 2px solid rgba(230, 200, 150, 0.4);
    }
    .meter-fill {
      height: 100%;
      width: 0%;
      background: linear-gradient(90deg, #3fa34d, #e2ab2f 55%, #b8232f);
      transition: width 0.45s ease;
    }
    .verdict { font-size: 1.1rem; color: #e2ab2f; min-height: 1.4rem; text-align: center; }
    .seed-note { font-size: 0.75rem; opacity: 0.6; }
  </style>
  <h1>Ugly Sweater Generator<small>uglier is better — always</small></h1>
  <div class="stage"><canvas id="sweater" width="${CANVAS_W}" height="${CANVAS_H}"></canvas></div>
  <div class="verdict" id="verdict">Press the button. Trust the process.</div>
  <div class="meter-wrap">
    <div class="meter-label"><span>Ugliness</span><span id="ugliness-value">—</span></div>
    <div class="meter"><div class="meter-fill" id="meter-fill"></div></div>
  </div>
  <div class="controls">
    <button id="generate">Generate a sweater</button>
    <div class="level">
      <label for="level">Ugliness level</label>
      <input type="range" id="level" min="1" max="${MAX_LEVEL}" value="3" step="1" />
      <span id="level-value">3</span>
    </div>
    <button id="download" class="ghost">Download PNG</button>
  </div>
  <div class="seed-note" id="seed-note"></div>
`;

const canvas = app.querySelector<HTMLCanvasElement>('#sweater')!;
const maybeCtx = canvas.getContext('2d');
if (maybeCtx === null) throw new Error('No 2D context');
const ctx = maybeCtx;

const verdict = app.querySelector<HTMLElement>('#verdict')!;
const meterFill = app.querySelector<HTMLElement>('#meter-fill')!;
const uglinessValue = app.querySelector<HTMLElement>('#ugliness-value')!;
const seedNote = app.querySelector<HTMLElement>('#seed-note')!;
const levelInput = app.querySelector<HTMLInputElement>('#level')!;
const levelValue = app.querySelector<HTMLElement>('#level-value')!;

let state: SweaterState | null = null;

function draw(): void {
  if (state === null) return;
  renderSweater(ctx, state);
  meterFill.style.width = `${state.ugliness}%`;
  uglinessValue.textContent = `${state.ugliness}/100`;
  verdict.textContent = `${state.label} — ${state.ugliness}/100 ugly`;
  seedNote.textContent = `seed ${state.seed}`;
}

function generate(): void {
  state = generateSweater(Math.floor(Math.random() * 1e9), Number(levelInput.value));
  draw();
}

app.querySelector<HTMLButtonElement>('#generate')!.addEventListener('click', generate);
levelInput.addEventListener('input', () => {
  levelValue.textContent = levelInput.value;
  if (state !== null) {
    state = generateSweater(state.seed, Number(levelInput.value));
    draw();
  }
});
app.querySelector<HTMLButtonElement>('#download')!.addEventListener('click', () => {
  if (state === null) return;
  const link = document.createElement('a');
  link.download = `ugly-sweater-${state.seed}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});

generate();
