import test from "node:test";
import assert from "node:assert/strict";
import {
  countElements,
  createWorld,
  EL,
  getTempAt,
  setCell,
  stepWorld,
} from "../src/sand.js";
import { loadPreset } from "../src/presets.js";

test("沙子受重力下落并沉入水中（密度置换）", () => {
  const w = createWorld(16, 16, 1);
  setCell(w, 8, 2, EL.SAND);
  for (let i = 0; i < 20; i += 1) stepWorld(w);
  assert.equal(w.cells[15 * 16 + 8], EL.SAND);

  // 沙子在水上方应沉到水底
  const w2 = createWorld(12, 12, 2);
  setCell(w2, 6, 10, EL.WATER);
  setCell(w2, 6, 9, EL.SAND);
  for (let i = 0; i < 20; i += 1) stepWorld(w2);
  assert.equal(w2.cells[11 * 12 + 6], EL.SAND);
});

test("液体水平流动且原油浮在水面上", () => {
  const w = createWorld(20, 10, 3);
  for (let y = 7; y <= 9; y += 1) {
    setCell(w, 10, y, EL.WATER);
  }
  for (let i = 0; i < 20; i += 1) stepWorld(w);
  const { counts } = countElements(w);
  assert.equal(counts[EL.WATER], 3);
  assert.equal(w.cells[7 * 20 + 10], EL.EMPTY);

  // 原油密度 < 水密度，应交换到水上方
  const w2 = createWorld(8, 8, 4);
  for (let x = 0; x < 8; x += 1) setCell(w2, x, 7, EL.STONE);
  setCell(w2, 4, 6, EL.OIL);
  setCell(w2, 4, 5, EL.WATER);
  for (let i = 0; i < 12; i += 1) stepWorld(w2);
  const oilY = [];
  const waterY = [];
  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      if (w2.cells[y * 8 + x] === EL.OIL) oilY.push(y);
      if (w2.cells[y * 8 + x] === EL.WATER) waterY.push(y);
    }
  }
  assert.ok(oilY.length === 1 && waterY.length === 1);
  assert.ok(oilY[0] <= waterY[0]);
});

test("化学与相变：水+岩浆凝固成石并产蒸汽，强酸腐蚀木塞，冰块高温融化", () => {
  const w = createWorld(10, 10, 5);
  setCell(w, 5, 5, EL.WATER);
  setCell(w, 5, 6, EL.LAVA);
  stepWorld(w);
  const { counts } = countElements(w);
  assert.ok(counts[EL.STONE] >= 1 && counts[EL.STEAM] >= 1);

  const wAcid = createWorld(10, 10, 6);
  for (let x = 0; x < 10; x += 1) setCell(wAcid, x, 8, EL.WOOD);
  setCell(wAcid, 5, 7, EL.ACID);
  for (let i = 0; i < 80; i += 1) stepWorld(wAcid);
  const cAcid = countElements(wAcid).counts;
  assert.ok(cAcid[EL.WOOD] < 10, "acid should corrode wood");

  const wIce = createWorld(10, 10, 7);
  setCell(wIce, 5, 5, EL.ICE, 120);
  stepWorld(wIce);
  assert.equal(wIce.cells[5 * 10 + 5], EL.WATER);
});

test("热传导与预设加载稳定性（无 NaN、无越界）", () => {
  const w = createWorld(180, 120, 42);
  loadPreset(w, "alchemy");
  const initial = countElements(w);
  assert.ok(initial.active > 1000);
  for (let i = 0; i < 20; i += 1) stepWorld(w);
  assert.ok(Number.isFinite(getTempAt(w, 35, 68)));
  assert.ok(getTempAt(w, 35, 68) > 100);
  assert.equal(getTempAt(w, -1, -1), 22);
});
