import { initAnalyticsConsent } from "./analytics.ts";
import { Life } from "./life.ts";
import {
  StartingField,
  patterns,
  descriptions,
  type Pattern,
} from "./patterns.ts";

const life = new Life();
const el = <T extends HTMLElement = HTMLElement>(id: string) =>
  document.getElementById(id) as T;
const canvas = document.querySelector("canvas")!;
const ctx = canvas.getContext("2d", { alpha: false })!;
const field = new StartingField();
const board = canvas.parentElement!;
let fullBoard = false;
const zoom = el<HTMLSelectElement>("zoom");
const speed = el<HTMLInputElement>("speed");
let size = 64;
let rows = 40;
let origin = 96;
let top = 108;
let frame = ctx.createImageData(size, rows);
let playing = false;
let drawing = true;
let request = 0;
let previous = 0;
let elapsed = 0;
let cursor: [number, number] = [128, 128];
let showCursor = false;
let live: number[] = [];
let dead: number[] = [];
let cursorColor = "";
let rainbow = true;
let eraserSize = 1;
const spectrum = Array.from({ length: 256 }, (_, index) => {
  const angle = (index / 256) * 2 * Math.PI;
  return [0, 2, 4].map((offset) =>
    Math.round(133 + 112 * Math.cos(angle - (offset * Math.PI) / 3)),
  );
});

function applyTheme(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  const styles = getComputedStyle(document.documentElement);
  const rgb = (name: string) => {
    const hex = styles.getPropertyValue(name).trim().slice(1);
    return [0, 2, 4].map((offset) =>
      parseInt(hex.slice(offset, offset + 2), 16),
    );
  };
  live = rgb("--cell");
  dead = rgb("--field");
  cursorColor = styles.getPropertyValue("--cursor").trim();
  const action =
    theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  el("theme").setAttribute("aria-label", action);
  el("theme").title = action;
  for (const icon of document.querySelectorAll<HTMLCanvasElement>(
    "#patterns canvas",
  )) {
    const name = icon.parentElement!.dataset.pattern as Pattern;
    const context = icon.getContext("2d")!;
    context.clearRect(0, 0, 16, 16);
    context.fillStyle = styles.getPropertyValue("--accent").trim();
    const shape = patterns[name];
    const scale = Math.max(
      1,
      Math.floor(14 / Math.max(shape[0].length, shape.length)),
    );
    const left = Math.floor((16 - shape[0].length * scale) / 2);
    const top = Math.floor((16 - shape.length * scale) / 2);
    shape.forEach((row, y) =>
      Array.from(row).forEach((cell, x) => {
        if (cell === "x")
          context.fillRect(left + scale * x, top + scale * y, scale, scale);
      }),
    );
  }
  render();
}

function render() {
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let color = dead;
      if (life.cell(x + origin, y + top)) {
        color = rainbow
          ? spectrum[((x + origin) * 5 + (y + top) * 3 + life.generation) & 255]
          : live;
      }
      frame.data[i] = color[0];
      frame.data[i + 1] = color[1];
      frame.data[i + 2] = color[2];
      frame.data[i + 3] = 255;
    }
  }
  ctx.putImageData(frame, 0, 0);
  if (showCursor) {
    ctx.fillStyle = cursorColor;
    ctx.fillRect(cursor[0] - origin, cursor[1] - top, 1, 1);
  }
  el("gen").textContent = life.generation.toLocaleString();
  el("pop").textContent = life.population.toLocaleString();
}

function resize() {
  size = life.width / Number(zoom.value);
  rows = size === life.width ? size : Math.floor(size * 0.625);
  if (fullBoard) {
    const aspect = board.clientWidth / Math.max(1, board.clientHeight);
    rows = Math.max(1, Math.round(size / Math.max(1, aspect)));
    size = Math.max(1, Math.round(size * Math.min(1, aspect)));
  }
  origin = Math.floor((life.width - size) / 2);
  top = Math.floor((life.height - rows) / 2);
  canvas.width = size;
  canvas.height = rows;
  canvas.parentElement!.style.setProperty("--rows", String(rows));
  canvas.parentElement!.style.setProperty("--cells", String(size));
  frame = ctx.createImageData(size, rows);
  render();
}

function tick(now: number) {
  elapsed += Math.min(now - previous, 150);
  previous = now;
  const interval = 1000 / Number(speed.value);
  const steps = Math.min(5, Math.floor(elapsed / interval));
  elapsed %= interval;
  for (let i = 0; i < steps; i++) life.step();
  if (steps) render();
  request = requestAnimationFrame(tick);
}

function playback(on: boolean) {
  cancelAnimationFrame(request);
  playing = on;
  el("play").textContent = on ? "⏸ Pause" : "▶ Play";
  if (on) {
    previous = performance.now();
    elapsed = 0;
    request = requestAnimationFrame(tick);
  }
}

function loadField(autoplay: boolean) {
  field.reset(life);
  for (const tile of el("patterns").querySelectorAll("button")) {
    tile.setAttribute(
      "aria-pressed",
      String(tile.dataset.pattern === field.pattern),
    );
  }
  el("description").textContent = descriptions[field.pattern];
  el("seed-form").hidden = field.pattern !== "Seeded field";
  el<HTMLInputElement>("seed").value = String(field.customSeed);
  render();
  playback(autoplay);
}

function brush(alive: boolean) {
  drawing = alive;
  el("draw").setAttribute("aria-pressed", String(alive));
  el("erase").setAttribute("aria-pressed", String(!alive));
  el("eraser-controls").hidden = alive;
}

for (const name of Object.keys(patterns) as Pattern[]) {
  const tile = document.createElement("button");
  tile.dataset.pattern = name;
  const icon = document.createElement("canvas");
  icon.width = icon.height = 16;
  icon.setAttribute("aria-hidden", "true");
  tile.append(icon, name);
  tile.onclick = () => {
    field.select(name);
    loadField(true);
  };
  el("patterns").append(tile);
}

let last: [number, number] | undefined;

function applyBrush(x: number, y: number) {
  if (drawing) {
    life.set(x, y, true);
    return;
  }

  const radius = Math.floor(eraserSize / 2);
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      life.set(x + dx, y + dy, false);
    }
  }
}

function stroke(event: PointerEvent) {
  const rect = canvas.getBoundingClientRect();
  const clamp = (v: number, length: number) =>
    Math.max(0, Math.min(length - 1, Math.floor(v * length)));
  const x = origin + clamp((event.clientX - rect.left) / rect.width, size);
  const y = top + clamp((event.clientY - rect.top) / rect.height, rows);
  const [a, b] = last ?? [x, y];
  const length = Math.max(1, Math.abs(x - a), Math.abs(y - b));
  for (let i = 0; i <= length; i++) {
    applyBrush(
      a + Math.round(((x - a) * i) / length),
      b + Math.round(((y - b) * i) / length),
    );
  }
  last = cursor = [x, y];
  render();
}

canvas.onpointerdown = (e) => {
  if (!e.isPrimary || e.button !== 0) return;
  showCursor = false;
  canvas.setPointerCapture(e.pointerId);
  last = undefined;
  stroke(e);
};

canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) stroke(e);
};

canvas.onlostpointercapture = () => {
  last = undefined;
};

canvas.onkeydown = (e) => {
  const offsets: Record<string, number[]> = {
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
  };
  if (!(e.key in offsets || e.key === "Enter")) return;
  e.preventDefault();
  showCursor = true;
  const [dx, dy] = offsets[e.key] ?? [0, 0];
  const bound = (n: number) => Math.max(origin, Math.min(origin + size - 1, n));
  cursor = [
    bound(cursor[0] + dx),
    Math.max(top, Math.min(top + rows - 1, cursor[1] + dy)),
  ];
  if (e.key === "Enter") applyBrush(...cursor);
  render();
};
canvas.onblur = () => {
  showCursor = false;
  render();
};

el("play").onclick = () => playback(!playing);
el("step").onclick = () => {
  playback(false);
  life.step();
  render();
};
el("reset").onclick = () => loadField(false);
el<HTMLFormElement>("seed-form").onsubmit = (event) => {
  event.preventDefault();
  field.customSeed = el<HTMLInputElement>("seed").valueAsNumber;
  loadField(true);
};
el("shuffle").onclick = () => {
  field.select("Random field");
  loadField(true);
};
el("clear").onclick = () => {
  playback(false);
  life.clear();
  render();
};
el("draw").onclick = () => brush(true);
el("erase").onclick = () => brush(false);
el<HTMLInputElement>("eraser-size").oninput = () => {
  eraserSize = el<HTMLInputElement>("eraser-size").valueAsNumber;
  el("eraser-size-value").textContent = `${eraserSize} × ${eraserSize}`;
};
speed.oninput = () => {
  el("rate").textContent = speed.value + " gen/s";
};
zoom.onchange = resize;

let preference: string | null = null;
try {
  preference = localStorage.getItem("studio-theme");
} catch {
  /* Storage may be disabled. */
}
const preferredTheme = () =>
  preference === "light" || preference === "dark"
    ? preference
    : "dark";
el("theme").onclick = () => {
  const choice =
    document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  preference = choice;
  try {
    localStorage.setItem("studio-theme", choice);
  } catch {
    /* The theme still applies for this visit. */
  }
  applyTheme(choice);
};

el("rainbow").onclick = () => {
  rainbow = !rainbow;
  el("rainbow").setAttribute("aria-pressed", String(rainbow));
  document.documentElement.classList.toggle("rainbow", rainbow);
  applyTheme(preferredTheme());
};
el("rainbow").setAttribute("aria-pressed", String(rainbow));
document.documentElement.classList.toggle("rainbow", rainbow);

applyTheme(preferredTheme());
const options = el("options");
const toggle = el("options-toggle");
const stage = board.parentElement!;
const bar = stage.querySelector<HTMLElement>(".bar")!;
const playbackControls = stage.querySelector<HTMLElement>(".playback")!;
const stats = stage.querySelector<HTMLElement>(".stats")!;

function showOptions(open: boolean) {
  options.inert = fullBoard && !open;
  toggle.setAttribute("aria-expanded", String(open));
  toggle.title = open ? "Close options" : "Open options";
  toggle.setAttribute("aria-label", toggle.title);
}

function navigate() {
  fullBoard = location.hash !== "#workspace";
  document.body.classList.toggle("full-board", fullBoard);
  document.title = fullBoard
    ? "Cellular automata"
    : "Workspace · Cellular automata";
  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    ".view-links a",
  )) {
    if (link.hash === (fullBoard ? "#full-board" : "#workspace"))
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (fullBoard) options.prepend(bar, playbackControls, stats);
  else {
    stage.prepend(bar);
    stage.append(playbackControls, stats);
  }
  toggle.hidden = !fullBoard;
  showOptions(fullBoard);
  resize();
}
toggle.onclick = () => showOptions(options.inert);
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    fullBoard &&
    !options.inert &&
    !document.querySelector("dialog[open]")
  ) {
    showOptions(false);
    toggle.focus();
  }
});
new ResizeObserver(() => {
  if (fullBoard) resize();
}).observe(board);
window.addEventListener("hashchange", navigate);
navigate();
loadField(true);
el("guide-open").onclick = () => el<HTMLDialogElement>("guide").showModal();
initAnalyticsConsent();
