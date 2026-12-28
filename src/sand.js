// 纯函数物理化学落沙元胞机核心（TypedArray，零依赖，浏览器与 Node --test 共用）

export const EL = {
  EMPTY: 0,
  SAND: 1,
  WATER: 2,
  STONE: 3,
  WOOD: 4,
  FIRE: 5,
  SMOKE: 6,
  STEAM: 7,
  OIL: 8,
  ACID: 9,
  ICE: 10,
  LAVA: 11,
};

export const ELEMENT_META = [
  { id: EL.EMPTY, key: "empty", name: "橡皮", en: "ERASE", color: [16, 20, 29], baseTemp: 22, density: 0, state: "void", desc: "清除网格粒子" },
  { id: EL.SAND, key: "sand", name: "沙子", en: "SAND", color: [228, 193, 118], baseTemp: 22, density: 160, state: "powder", desc: "颗粒堆积，会沉入水中与油中" },
  { id: EL.WATER, key: "water", name: "水", en: "WATER", color: [62, 148, 232], baseTemp: 20, density: 100, state: "liquid", desc: "≥100°C 沸腾成蒸汽，≤0°C 结冰，遇火灭火" },
  { id: EL.STONE, key: "stone", name: "岩石", en: "STONE", color: [122, 132, 148], baseTemp: 22, density: 255, state: "solid", desc: "稳固容器，可缓慢导热" },
  { id: EL.WOOD, key: "wood", name: "木材", en: "WOOD", color: [134, 88, 52], baseTemp: 22, density: 255, state: "solid", desc: "易燃固体，高温或遇火燃烧产生烟" },
  { id: EL.FIRE, key: "fire", name: "火焰", en: "FIRE", color: [255, 112, 42], baseTemp: 620, density: -10, state: "gas", desc: "高温上升，点燃木材与原油" },
  { id: EL.SMOKE, key: "smoke", name: "烟雾", en: "SMOKE", color: [96, 102, 112], baseTemp: 130, density: -5, state: "gas", desc: "轻质气体，上升扩散并消散" },
  { id: EL.STEAM, key: "steam", name: "蒸汽", en: "STEAM", color: [204, 224, 240], baseTemp: 118, density: -8, state: "gas", desc: "上升后冷却(<72°C)冷凝回水滴" },
  { id: EL.OIL, key: "oil", name: "原油", en: "OIL", color: [66, 52, 46], baseTemp: 22, density: 75, state: "liquid", desc: "比水轻会浮在水面，遇火剧烈爆燃" },
  { id: EL.ACID, key: "acid", name: "强酸", en: "ACID", color: [124, 242, 74], baseTemp: 26, density: 112, state: "liquid", desc: "腐蚀木/石/沙/冰，反应后消耗" },
  { id: EL.ICE, key: "ice", name: "寒冰", en: "ICE", color: [145, 222, 248], baseTemp: -28, density: 255, state: "solid", desc: "强冷源，≥2°C 融化为水，冷凝蒸汽" },
  { id: EL.LAVA, key: "lava", name: "岩浆", en: "LAVA", color: [255, 78, 22], baseTemp: 940, density: 190, state: "liquid", desc: "灼热流体，遇水凝固成石并爆出蒸汽" },
];

export const AMBIENT_TEMP = 22;

export function createRng(seed = 1337) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(width = 180, height = 120, seed = 2026) {
  const size = width * height;
  const cells = new Uint8Array(size);
  const temp = new Float32Array(size);
  const nextTemp = new Float32Array(size);
  const shade = new Uint8Array(size);
  const life = new Uint8Array(size);
  const stamp = new Uint32Array(size);
  temp.fill(AMBIENT_TEMP);
  nextTemp.fill(AMBIENT_TEMP);

  return {
    width,
    height,
    cells,
    temp,
    nextTemp,
    shade,
    life,
    stamp,
    tick: 0,
    rng: createRng(seed),
  };
}

export function clearWorld(world) {
  world.cells.fill(EL.EMPTY);
  world.temp.fill(AMBIENT_TEMP);
  world.nextTemp.fill(AMBIENT_TEMP);
  world.shade.fill(0);
  world.life.fill(0);
  world.stamp.fill(0);
  world.tick = 0;
}

export function inBounds(world, x, y) {
  return x >= 0 && y >= 0 && x < world.width && y < world.height;
}

export function idx(world, x, y) {
  return y * world.width + x;
}

export function setCell(world, x, y, type, customTemp = null) {
  if (!inBounds(world, x, y)) return;
  const i = idx(world, x, y);
  const meta = ELEMENT_META[type] || ELEMENT_META[EL.EMPTY];
  world.cells[i] = type;
  world.temp[i] = customTemp !== null ? customTemp : meta.baseTemp;
  world.shade[i] = Math.floor(world.rng() * 32);
  if (type === EL.FIRE) world.life[i] = 18 + Math.floor(world.rng() * 28);
  else if (type === EL.SMOKE) world.life[i] = 70 + Math.floor(world.rng() * 75);
  else if (type === EL.STEAM) world.life[i] = 130 + Math.floor(world.rng() * 90);
  else world.life[i] = 0;
}

export function paintDisc(world, cx, cy, radius, type, scatter = false) {
  const r = Math.max(0, Math.round(radius));
  const r2 = r * r;
  for (let dy = -r; dy <= r; dy += 1) {
    for (let dx = -r; dx <= r; dx += 1) {
      if (dx * dx + dy * dy > r2) continue;
      if (scatter && world.rng() < 0.35) continue;
      const x = cx + dx;
      const y = cy + dy;
      if (!inBounds(world, x, y)) continue;
      if (type === EL.EMPTY || world.cells[idx(world, x, y)] === EL.EMPTY || ELEMENT_META[type].state === "solid") {
        setCell(world, x, y, type);
      }
    }
  }
}

export function getTempAt(world, x, y) {
  if (!inBounds(world, x, y)) return AMBIENT_TEMP;
  return world.temp[idx(world, x, y)];
}

export function countElements(world) {
  const counts = new Int32Array(ELEMENT_META.length);
  let active = 0;
  for (let i = 0; i < world.cells.length; i += 1) {
    const t = world.cells[i];
    counts[t] += 1;
    if (t !== EL.EMPTY) active += 1;
  }
  return { counts, active };
}

function swap(world, i1, i2, markTick) {
  const c = world.cells[i1];
  world.cells[i1] = world.cells[i2];
  world.cells[i2] = c;

  const t = world.temp[i1];
  world.temp[i1] = world.temp[i2];
  world.temp[i2] = t;

  const s = world.shade[i1];
  world.shade[i1] = world.shade[i2];
  world.shade[i2] = s;

  const l = world.life[i1];
  world.life[i1] = world.life[i2];
  world.life[i2] = l;

  world.stamp[i1] = markTick;
  world.stamp[i2] = markTick;
}

function canDisplace(mover, target) {
  if (target === EL.EMPTY) return true;
  const dm = ELEMENT_META[mover].density;
  const dt = ELEMENT_META[target].density;
  const ms = ELEMENT_META[mover].state;
  const ts = ELEMENT_META[target].state;
  if (ms === "powder" && ts === "liquid") return dm > dt;
  if (ms === "liquid" && ts === "liquid") return dm > dt;
  if (ms === "powder" && ts === "gas") return true;
  if (ms === "liquid" && ts === "gas") return true;
  return false;
}

function tryReactNeighbor(world, x, y, type, markTick) {
  const i = idx(world, x, y);
  const dirs = [
    [0, -1], [0, 1], [-1, 0], [1, 0],
  ];
  for (let d = 0; d < 4; d += 1) {
    const nx = x + dirs[d][0];
    const ny = y + dirs[d][1];
    if (!inBounds(world, nx, ny)) continue;
    const ni = idx(world, nx, ny);
    const other = world.cells[ni];

    // 水 + 火 -> 蒸汽；水 + 岩浆 -> 岩石 + 蒸汽
    if (type === EL.WATER && other === EL.FIRE) {
      setCell(world, x, y, EL.STEAM, 112);
      setCell(world, nx, ny, EL.SMOKE, 100);
      world.stamp[i] = markTick;
      world.stamp[ni] = markTick;
      return true;
    }
    if ((type === EL.WATER && other === EL.LAVA) || (type === EL.LAVA && other === EL.WATER)) {
      const li = type === EL.LAVA ? i : ni;
      const wi = type === EL.WATER ? i : ni;
      const lx = type === EL.LAVA ? x : nx;
      const ly = type === EL.LAVA ? y : ny;
      const wx = type === EL.WATER ? x : nx;
      const wy = type === EL.WATER ? y : ny;
      setCell(world, lx, ly, EL.STONE, 260);
      setCell(world, wx, wy, EL.STEAM, 130);
      world.stamp[li] = markTick;
      world.stamp[wi] = markTick;
      return true;
    }

    // 火焰 / 岩浆点燃木材与原油
    if ((type === EL.FIRE || type === EL.LAVA) && other === EL.OIL) {
      setCell(world, nx, ny, EL.FIRE, 760);
      world.stamp[ni] = markTick;
      if (type === EL.FIRE && inBounds(world, nx, ny - 1) && world.cells[idx(world, nx, ny - 1)] === EL.EMPTY) {
        setCell(world, nx, ny - 1, EL.FIRE, 690);
      }
      return false;
    }
    if ((type === EL.FIRE || type === EL.LAVA) && other === EL.WOOD && world.rng() < (type === EL.LAVA ? 0.25 : 0.12)) {
      setCell(world, nx, ny, EL.FIRE, 580);
      world.stamp[ni] = markTick;
      return false;
    }

    // 寒冰被火/岩浆直接接触加速融化
    if (type === EL.ICE && (other === EL.FIRE || other === EL.LAVA)) {
      setCell(world, x, y, EL.WATER, 48);
      if (other === EL.LAVA && world.rng() < 0.35) {
        setCell(world, nx, ny, EL.STONE, 220);
      } else if (other === EL.FIRE) {
        setCell(world, nx, ny, EL.STEAM, 108);
      }
      world.stamp[i] = markTick;
      world.stamp[ni] = markTick;
      return true;
    }

    // 强酸腐蚀木材 / 岩石 / 沙子 / 寒冰
    if (
      type === EL.ACID &&
      (other === EL.WOOD || other === EL.STONE || other === EL.SAND || other === EL.ICE)
    ) {
      const rate = other === EL.STONE ? 0.08 : 0.22;
      if (world.rng() < rate) {
        setCell(world, nx, ny, EL.SMOKE, 75);
        world.stamp[ni] = markTick;
        if (world.rng() < 0.55) {
          setCell(world, x, y, EL.EMPTY, 35);
          world.stamp[i] = markTick;
          return true;
        }
      }
    }
  }
  return false;
}

function diffuseTemperature(world) {
  const { width, height, temp, nextTemp, cells } = world;
  for (let y = 0; y < height; y += 1) {
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const i = row + x;
      const t = cells[i];
      let sum = temp[i] * 4;
      let weight = 4;
      if (x > 0) { sum += temp[i - 1]; weight += 1; }
      if (x < width - 1) { sum += temp[i + 1]; weight += 1; }
      if (y > 0) { sum += temp[i - width]; weight += 1; }
      if (y < height - 1) { sum += temp[i + width]; weight += 1; }

      let updated = sum / weight;
      // 持续热源与冷源锚定，同时空气缓慢散热回室温
      if (t === EL.LAVA) updated = updated * 0.65 + 940 * 0.35;
      else if (t === EL.ICE) updated = updated * 0.88 + (-26) * 0.12;
      else if (t === EL.FIRE) updated = updated * 0.72 + 620 * 0.28;
      else if (t === EL.EMPTY) updated = updated * 0.96 + AMBIENT_TEMP * 0.04;
      else updated = updated * 0.996 + AMBIENT_TEMP * 0.004;

      nextTemp[i] = updated;
    }
  }
  world.temp = nextTemp;
  world.nextTemp = temp;
}

export function stepWorld(world) {
  world.tick += 1;
  const mark = world.tick;
  const { width, height, cells, stamp } = world;
  const leftToRight = (mark & 1) === 0;

  // 自底向上扫描固体/粉末/液体，使重力坠落顺滑无闪烁
  for (let y = height - 1; y >= 0; y -= 1) {
    for (let xi = 0; xi < width; xi += 1) {
      const x = leftToRight ? xi : width - 1 - xi;
      const i = y * width + x;
      if (stamp[i] === mark) continue;
      const t = cells[i];
      if (t === EL.EMPTY) continue;

      // 相变检查
      const tempVal = world.temp[i];
      if (t === EL.WATER && tempVal >= 100) {
        setCell(world, x, y, EL.STEAM, tempVal);
        stamp[i] = mark;
        continue;
      }
      if (t === EL.WATER && tempVal <= -2) {
        setCell(world, x, y, EL.ICE, tempVal);
        stamp[i] = mark;
        continue;
      }
      if (t === EL.ICE && tempVal >= 2) {
        setCell(world, x, y, EL.WATER, Math.max(4, tempVal));
        stamp[i] = mark;
        continue;
      }
      if (t === EL.STEAM && tempVal <= 72 && world.rng() < 0.08) {
        setCell(world, x, y, EL.WATER, 55);
        stamp[i] = mark;
        continue;
      }
      if (t === EL.WOOD && tempVal >= 260 && world.rng() < 0.08) {
        setCell(world, x, y, EL.FIRE, 540);
        stamp[i] = mark;
        continue;
      }

      // 化学反应
      if (
        (t === EL.WATER || t === EL.FIRE || t === EL.LAVA || t === EL.ACID || t === EL.ICE) &&
        tryReactNeighbor(world, x, y, t, mark)
      ) {
        continue;
      }

      // 气体寿命衰减
      if (t === EL.FIRE) {
        if (world.life[i] <= 1) {
          if (world.rng() < 0.45) setCell(world, x, y, EL.SMOKE, 140);
          else setCell(world, x, y, EL.EMPTY, 80);
          stamp[i] = mark;
          continue;
        }
        world.life[i] -= 1;
      } else if (t === EL.SMOKE || t === EL.STEAM) {
        if (world.life[i] <= 1) {
          if (t === EL.STEAM && world.rng() < 0.25) setCell(world, x, y, EL.WATER, 40);
          else setCell(world, x, y, EL.EMPTY, AMBIENT_TEMP + 12);
          stamp[i] = mark;
          continue;
        }
        world.life[i] -= 1;
      }

      const meta = ELEMENT_META[t];
      if (meta.state === "powder") {
        const dir = world.rng() < 0.5 ? -1 : 1;
        if (y + 1 < height && canDisplace(t, cells[i + width])) {
          swap(world, i, i + width, mark);
        } else if (y + 1 < height && inBounds(world, x + dir, y + 1) && canDisplace(t, cells[i + width + dir])) {
          swap(world, i, i + width + dir, mark);
        } else if (y + 1 < height && inBounds(world, x - dir, y + 1) && canDisplace(t, cells[i + width - dir])) {
          swap(world, i, i + width - dir, mark);
        }
      } else if (meta.state === "liquid") {
        const dir = world.rng() < 0.5 ? -1 : 1;
        const spread = t === EL.LAVA ? 2 : t === EL.WATER ? 4 : 3;
        if (y + 1 < height && canDisplace(t, cells[i + width])) {
          swap(world, i, i + width, mark);
        } else if (y + 1 < height && inBounds(world, x + dir, y + 1) && canDisplace(t, cells[i + width + dir])) {
          swap(world, i, i + width + dir, mark);
        } else if (y + 1 < height && inBounds(world, x - dir, y + 1) && canDisplace(t, cells[i + width - dir])) {
          swap(world, i, i + width - dir, mark);
        } else {
          let moved = false;
          for (let s = 1; s <= spread; s += 1) {
            const nx = x + dir * s;
            if (!inBounds(world, nx, y)) break;
            const ni = y * width + nx;
            if (canDisplace(t, cells[ni])) {
              swap(world, i, ni, mark);
              moved = true;
              break;
            }
            if (cells[ni] !== EL.EMPTY) break;
          }
          if (!moved) {
            for (let s = 1; s <= spread; s += 1) {
              const nx = x - dir * s;
              if (!inBounds(world, nx, y)) break;
              const ni = y * width + nx;
              if (canDisplace(t, cells[ni])) {
                swap(world, i, ni, mark);
                break;
              }
              if (cells[ni] !== EL.EMPTY) break;
            }
          }
        }
      } else if (meta.state === "gas") {
        const dir = world.rng() < 0.5 ? -1 : 1;
        if (y - 1 >= 0 && cells[i - width] === EL.EMPTY && world.rng() < 0.78) {
          swap(world, i, i - width, mark);
        } else if (y - 1 >= 0 && inBounds(world, x + dir, y - 1) && cells[i - width + dir] === EL.EMPTY) {
          swap(world, i, i - width + dir, mark);
        } else if (inBounds(world, x + dir, y) && cells[i + dir] === EL.EMPTY) {
          swap(world, i, i + dir, mark);
        } else if (inBounds(world, x - dir, y) && cells[i - dir] === EL.EMPTY) {
          swap(world, i, i - dir, mark);
        }
      }
    }
  }

  diffuseTemperature(world);
}
