import {
  clearWorld,
  countElements,
  createWorld,
  EL,
  ELEMENT_META,
  getTempAt,
  inBounds,
  paintDisc,
  stepWorld,
} from "./sand.js";
import { loadPreset, PRESETS } from "./presets.js";

const GRID_W = 180;
const GRID_H = 120;

const world = createWorld(GRID_W, GRID_H, 2026);
loadPreset(world, "alchemy");

const canvas = document.getElementById("sand-canvas");
const ctx = canvas.getContext("2d");
const imgData = ctx.createImageData(GRID_W, GRID_H);
const pixels = imgData.data;

const presetWrap = document.getElementById("preset-buttons");
const paletteGrid = document.getElementById("palette-grid");
const elementInfo = document.getElementById("element-info");
const btnToggle = document.getElementById("btn-toggle");
const btnStep = document.getElementById("btn-step");
const btnHeat = document.getElementById("btn-heat");
const btnClear = document.getElementById("btn-clear");
const brushInput = document.getElementById("brush-size");
const brushVal = document.getElementById("brush-val");
const hudProbe = document.getElementById("hud-probe");
const hudStats = document.getElementById("hud-stats");

let running = true;
let heatView = false;
let selectedType = EL.LAVA;
let brushSize = Number(brushInput.value);
let activePreset = "alchemy";

let isDrawing = false;
let drawRightErase = false;
let lastPt = null;
let hoverPt = null;

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : v | 0;
}

function heatToRgb(temp) {
  // -30°C (亮冰蓝) -> 22°C (深暗夜蓝) -> 180°C (品红/紫红) -> 550°C (炽橙) -> 940°C (白黄)
  if (temp < 16) {
    const t = Math.max(0, Math.min(1, (16 - temp) / 44));
    return [18 + 38 * t, 28 + 165 * t, 56 + 195 * t];
  }
  if (temp <= 40) {
    const t = (temp - 16) / 24;
    return [16 + 16 * t, 22 + 4 * t, 36 + 12 * t];
  }
  if (temp < 220) {
    const t = (temp - 40) / 180;
    return [32 + 160 * t, 26 + 18 * t, 48 + 52 * (1 - t)];
  }
  if (temp < 620) {
    const t = (temp - 220) / 400;
    return [192 + 63 * t, 44 + 88 * t, 24 * (1 - t)];
  }
  const t = Math.min(1, (temp - 620) / 320);
  return [255, 132 + 118 * t, 18 + 185 * t];
}

function renderWorld() {
  const { cells, temp, shade, life } = world;
  const total = cells.length;
  for (let i = 0; i < total; i += 1) {
    const p = i * 4;
    const t = cells[i];
    if (heatView) {
      const [r, g, b] = heatToRgb(temp[i]);
      pixels[p] = clampByte(r);
      pixels[p + 1] = clampByte(g);
      pixels[p + 2] = clampByte(b);
      pixels[p + 3] = 255;
      continue;
    }

    if (t === EL.EMPTY) {
      const ambientGlow = Math.max(0, temp[i] - 40) * 0.14;
      pixels[p] = clampByte(13 + ambientGlow * 1.4);
      pixels[p + 1] = clampByte(17 + ambientGlow * 0.45);
      pixels[p + 2] = clampByte(25);
      pixels[p + 3] = 255;
      continue;
    }

    const meta = ELEMENT_META[t];
    const jitter = shade[i] - 16;
    let r = meta.color[0] + jitter;
    let g = meta.color[1] + jitter;
    let b = meta.color[2] + jitter;

    if (t === EL.FIRE) {
      const heatBoost = Math.min(1, life[i] / 36);
      r = 255;
      g = 85 + heatBoost * 150 + jitter * 0.6;
      b = 20 + heatBoost * 65;
    } else if (t === EL.LAVA) {
      const pulse = ((world.tick + shade[i] * 3) % 40) / 40;
      const wave = Math.sin(pulse * Math.PI * 2) * 18;
      r = 255;
      g = 72 + wave + (shade[i] % 12) * 3;
      b = 18;
    } else if (t === EL.ACID) {
      const glow = Math.sin((world.tick + shade[i]) * 0.18) * 16;
      r = 108 + glow * 0.4;
      g = 235 + glow * 0.8;
      b = 62;
    } else if (t === EL.WATER && temp[i] > 65) {
      const boil = Math.min(1, (temp[i] - 65) / 35);
      r += boil * 65;
      g += boil * 45;
      b += boil * 15;
    }

    pixels[p] = clampByte(r);
    pixels[p + 1] = clampByte(g);
    pixels[p + 2] = clampByte(b);
    pixels[p + 3] = 255;
  }
  ctx.putImageData(imgData, 0, 0);
}

function updateInfo() {
  const m = ELEMENT_META[selectedType];
  elementInfo.innerHTML = `<strong>${m.name} (${m.en})</strong> · 初温 <code>${m.baseTemp}°C</code> · 密度 <code>${m.density}</code><br/>${m.desc}`;
}

function buildControls() {
  presetWrap.innerHTML = PRESETS.map(
    (p) => `<button class="btn ${p.id === activePreset ? "is-active" : ""}" data-preset="${p.id}" type="button">${p.label}</button>`
  ).join("");

  paletteGrid.innerHTML = ELEMENT_META.map((m) => {
    const rgb = `rgb(${m.color[0]}, ${m.color[1]}, ${m.color[2]})`;
    return `
      <button class="el-btn ${m.id === selectedType ? "is-selected" : ""}" data-el="${m.id}" type="button">
        <span class="el-swatch" style="background:${rgb};"></span>
        <span>
          <span class="el-name">${m.name}</span>
          <span class="el-en">${m.en}</span>
        </span>
      </button>
    `;
  }).join("");
  updateInfo();
}

function pointerToGrid(ev) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - rect.left) / rect.width) * GRID_W);
  const y = Math.floor(((ev.clientY - rect.top) / rect.height) * GRID_H);
  return { x: Math.max(0, Math.min(GRID_W - 1, x)), y: Math.max(0, Math.min(GRID_H - 1, y)) };
}

function paintLine(a, b, type) {
  const steps = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
  const scatter = ELEMENT_META[type].state === "powder" || ELEMENT_META[type].state === "gas";
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const cx = Math.round(a.x + (b.x - a.x) * t);
    const cy = Math.round(a.y + (b.y - a.y) * t);
    paintDisc(world, cx, cy, brushSize, type, scatter);
  }
}

presetWrap.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-preset]");
  if (!btn) return;
  activePreset = btn.dataset.preset;
  loadPreset(world, activePreset);
  presetWrap.querySelectorAll("[data-preset]").forEach((b) => b.classList.toggle("is-active", b === btn));
  renderWorld();
});

paletteGrid.addEventListener("click", (ev) => {
  const btn = ev.target.closest("[data-el]");
  if (!btn) return;
  selectedType = Number(btn.dataset.el);
  paletteGrid.querySelectorAll("[data-el]").forEach((b) => b.classList.toggle("is-selected", b === btn));
  updateInfo();
});

btnToggle.addEventListener("click", () => {
  running = !running;
  btnToggle.textContent = running ? "暂停" : "继续";
});

btnStep.addEventListener("click", () => {
  stepWorld(world);
  renderWorld();
});

btnHeat.addEventListener("click", () => {
  heatView = !heatView;
  btnHeat.setAttribute("aria-pressed", heatView ? "true" : "false");
  btnHeat.classList.toggle("is-active", heatView);
  renderWorld();
});

btnClear.addEventListener("click", () => {
  clearWorld(world);
  renderWorld();
});

brushInput.addEventListener("input", () => {
  brushSize = Number(brushInput.value);
  brushVal.textContent = `${brushSize}px`;
});

canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());
canvas.addEventListener("pointerdown", (ev) => {
  isDrawing = true;
  drawRightErase = ev.button === 2;
  canvas.setPointerCapture(ev.pointerId);
  const pt = pointerToGrid(ev);
  lastPt = pt;
  hoverPt = pt;
  paintLine(pt, pt, drawRightErase ? EL.EMPTY : selectedType);
});

canvas.addEventListener("pointermove", (ev) => {
  const pt = pointerToGrid(ev);
  hoverPt = pt;
  if (!isDrawing) return;
  paintLine(lastPt || pt, pt, drawRightErase ? EL.EMPTY : selectedType);
  lastPt = pt;
});

function stopDraw() {
  isDrawing = false;
  lastPt = null;
}
canvas.addEventListener("pointerup", stopDraw);
canvas.addEventListener("pointercancel", stopDraw);
canvas.addEventListener("pointerleave", () => {
  hoverPt = null;
});

let frames = 0;
let fps = 0;
let lastFpsAt = performance.now();

function loop(now) {
  if (running) {
    stepWorld(world);
  }
  renderWorld();

  frames += 1;
  if (now - lastFpsAt >= 500) {
    fps = Math.round((frames * 1000) / (now - lastFpsAt));
    frames = 0;
    lastFpsAt = now;
    const { active } = countElements(world);
    hudStats.textContent = `粒子 ${active.toLocaleString()} · ${fps} FPS`;
  }

  if (hoverPt && inBounds(world, hoverPt.x, hoverPt.y)) {
    const t = world.cells[hoverPt.y * GRID_W + hoverPt.x];
    const tmp = getTempAt(world, hoverPt.x, hoverPt.y);
    hudProbe.textContent = `(${hoverPt.x}, ${hoverPt.y}) · ${tmp.toFixed(0)}°C · ${ELEMENT_META[t].name}`;
  } else {
    hudProbe.textContent = "坐标 — · —°C · —";
  }

  requestAnimationFrame(loop);
}

buildControls();
renderWorld();
requestAnimationFrame(loop);
