import "./style.css";
import {
  ariaCountdownLabel,
  formatPart,
  getCountdownView,
  splitRemainingMs,
} from "./countdown";

const INTENTION_KEY = "new-year-intention";
const TICK_MS = 1000;
const CONFETTI_COLORS = [
  "rgba(232, 200, 114, 0.95)",
  "rgba(250, 248, 242, 0.9)",
  "rgba(140, 170, 220, 0.85)",
  "rgba(232, 200, 114, 0.55)",
];

function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatTargetDate(d: Date): string {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "long" }).format(d);
}

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  rot: number;
  vr: number;
  color: string;
  life: number;
};

function resizeCanvas(canvas: HTMLCanvasElement): void {
  const dpr = Math.min(window.devicePixelRatio ?? 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = Math.floor(w * dpr);
  canvas.height = Math.floor(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  const ctx = canvas.getContext("2d");
  if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function burstConfetti(canvas: HTMLCanvasElement): void {
  if (prefersReducedMotion()) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const c2d = ctx;

  resizeCanvas(canvas);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const particles: Particle[] = [];
  const count = Math.min(96, Math.floor((w * h) / 18_000));

  for (let i = 0; i < count; i++) {
    particles.push({
      x: w * (0.35 + Math.random() * 0.3),
      y: h * (0.15 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 7,
      vy: -Math.random() * 10 - 4,
      w: 4 + Math.random() * 5,
      h: 3 + Math.random() * 6,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.35,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length] ?? CONFETTI_COLORS[0],
      life: 1,
    });
  }

  const started = performance.now();
  const duration = 2800;

  function frame(now: number): void {
    const t = now - started;
    c2d.clearRect(0, 0, w, h);
    const dt = 0.016;
    for (const p of particles) {
      p.vy += 0.22;
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.rot += p.vr;
      p.life = Math.max(0, 1 - t / duration);

      c2d.save();
      c2d.translate(p.x, p.y);
      c2d.rotate(p.rot);
      c2d.globalAlpha = p.life;
      c2d.fillStyle = p.color;
      c2d.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c2d.restore();
    }

    if (t < duration) {
      requestAnimationFrame(frame);
    } else {
      c2d.clearRect(0, 0, w, h);
    }
  }

  requestAnimationFrame(frame);
}

const mount = document.querySelector<HTMLDivElement>("#app");
if (!mount) {
  throw new Error("Missing #app root");
}

mount.innerHTML = `
  <div class="page">
    <div class="bg-layer" aria-hidden="true"></div>
    <div class="stars" aria-hidden="true"></div>
    <canvas id="confetti" aria-hidden="true" width="0" height="0"></canvas>
    <main class="hero">
      <div class="hero-inner">
        <p class="eyebrow">Your time</p>
        <h1 class="brand">New Year</h1>

        <div id="counting-block">
          <div
            class="countdown"
            id="countdown-root"
            role="timer"
            aria-live="polite"
            aria-atomic="true"
          ></div>
          <p class="subtle" id="target-label"></p>
        </div>

        <div id="arrived-block" hidden>
          <p class="celebrate">Happy <span id="celebration-year"></span></p>
          <p class="subtle">The next countdown begins tomorrow.</p>
        </div>

        <section class="intention" aria-label="Intention for the year">
          <label for="intention-input">One line for the year ahead</label>
          <input
            id="intention-input"
            type="text"
            maxlength="120"
            name="intention"
            autocomplete="off"
            placeholder="Whisper something only you need to remember"
          />
        </section>
      </div>
    </main>
  </div>
`;

const countingBlock = document.getElementById("counting-block");
const arrivedBlock = document.getElementById("arrived-block");
const countdownRoot = document.getElementById("countdown-root");
const targetLabel = document.getElementById("target-label");
const celebrationYear = document.getElementById("celebration-year");
const intentionInput = document.getElementById("intention-input") as HTMLInputElement | null;
const confettiCanvas = document.getElementById("confetti") as HTMLCanvasElement | null;
const heroEl = document.querySelector(".hero");

if (
  !countingBlock ||
  !arrivedBlock ||
  !countdownRoot ||
  !targetLabel ||
  !celebrationYear ||
  !intentionInput ||
  !confettiCanvas ||
  !heroEl
) {
  throw new Error("DOM mount failed");
}

const rootCountdown = countdownRoot;
const blockCounting = countingBlock;
const blockArrived = arrivedBlock;
const labelTarget = targetLabel;
const elCelebrationYear = celebrationYear;
const inputIntention = intentionInput;
const canvasConfetti = confettiCanvas;
const mainHero = heroEl;

function ensureCountdownCells(root: HTMLElement): {
  d: HTMLElement;
  h: HTMLElement;
  m: HTMLElement;
  s: HTMLElement;
} {
  if (!root.querySelector(".unit")) {
    root.innerHTML = `
      <div class="unit"><span class="value" id="cd-d">00</span><span class="label">Days</span></div>
      <div class="unit"><span class="value" id="cd-h">00</span><span class="label">Hours</span></div>
      <div class="unit"><span class="value" id="cd-m">00</span><span class="label">Minutes</span></div>
      <div class="unit"><span class="value" id="cd-s">00</span><span class="label">Seconds</span></div>
    `;
  }
  const d = document.getElementById("cd-d");
  const h = document.getElementById("cd-h");
  const m = document.getElementById("cd-m");
  const s = document.getElementById("cd-s");
  if (!d || !h || !m || !s) throw new Error("Countdown cells missing");
  return { d, h, m, s };
}

const cells = ensureCountdownCells(rootCountdown);

let lastPhase: "counting" | "arrived" | null = null;
let isFirstRender = true;

function flashTick(): void {
  if (prefersReducedMotion()) return;
  const nodes = rootCountdown.querySelectorAll<HTMLElement>(".value");
  nodes.forEach((el) => el.classList.add("tick"));
  window.setTimeout(() => {
    nodes.forEach((el) => el.classList.remove("tick"));
  }, 320);
}

function triggerArrivalEffects(): void {
  mainHero.classList.add("arrived-glow");
  burstConfetti(canvasConfetti);
  window.setTimeout(() => {
    mainHero.classList.remove("arrived-glow");
  }, 3200);
}

function render(): void {
  const now = new Date();
  const view = getCountdownView(now);

  if (lastPhase === "counting" && view.phase === "arrived") {
    triggerArrivalEffects();
  }

  if (view.phase === "counting") {
    blockArrived.hidden = true;
    blockCounting.hidden = false;

    const parts = splitRemainingMs(view.remainingMs);
    rootCountdown.setAttribute("aria-label", ariaCountdownLabel(parts));

    cells.d.textContent =
      parts.days > 99 ? String(parts.days) : formatPart(parts.days);
    cells.h.textContent = formatPart(parts.hours);
    cells.m.textContent = formatPart(parts.minutes);
    cells.s.textContent = formatPart(parts.seconds);

    labelTarget.textContent = `Counting to ${formatTargetDate(view.target)} at local midnight.`;
    if (!isFirstRender) flashTick();
  } else {
    blockCounting.hidden = true;
    blockArrived.hidden = false;
    elCelebrationYear.textContent = String(view.celebrationYear);
  }

  lastPhase = view.phase;
  isFirstRender = false;
}

try {
  inputIntention.value = localStorage.getItem(INTENTION_KEY) ?? "";
} catch {
  /* private mode */
}

let intentionSaveTimer: number | undefined;
inputIntention.addEventListener("input", () => {
  window.clearTimeout(intentionSaveTimer);
  intentionSaveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(INTENTION_KEY, inputIntention.value);
    } catch {
      /* ignore */
    }
  }, 400);
});

window.addEventListener("resize", () => {
  if (prefersReducedMotion()) return;
  resizeCanvas(canvasConfetti);
});

render();
window.setInterval(render, TICK_MS);
