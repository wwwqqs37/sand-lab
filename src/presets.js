import { clearWorld, EL, setCell } from "./sand.js";

function fillRect(world, x0, y0, x1, y1, type, density = 1) {
  const ax = Math.max(0, Math.min(x0, x1));
  const bx = Math.min(world.width - 1, Math.max(x0, x1));
  const ay = Math.max(0, Math.min(y0, y1));
  const by = Math.min(world.height - 1, Math.max(y0, y1));
  for (let y = ay; y <= by; y += 1) {
    for (let x = ax; x <= bx; x += 1) {
      if (density >= 1 || world.rng() < density) setCell(world, x, y, type);
    }
  }
}

export const PRESETS = [
  { id: "alchemy", label: "炼金工坊" },
  { id: "garden", label: "油水砂庭" },
  { id: "volcano", label: "火山冰窟" },
];

export function loadPreset(world, name = "alchemy") {
  clearWorld(world);
  const w = world.width;
  const h = world.height;

  // 底部岩床边界
  fillRect(world, 0, h - 3, w - 1, h - 1, EL.STONE);

  if (name === "alchemy") {
    // 左侧：寒冰漏斗 + 下方岩浆池
    fillRect(world, 18, 26, 48, 30, EL.ICE);
    fillRect(world, 22, 22, 44, 25, EL.ICE);
    fillRect(world, 14, 72, 56, 75, EL.STONE);
    fillRect(world, 14, 58, 17, 75, EL.STONE);
    fillRect(world, 53, 58, 56, 75, EL.STONE);
    fillRect(world, 18, 63, 52, 71, EL.LAVA);

    // 中央：木桥托起沙丘与原油池
    fillRect(world, 66, 56, 118, 59, EL.WOOD);
    fillRect(world, 72, 34, 108, 55, EL.SAND, 0.72);
    fillRect(world, 68, 92, 116, h - 4, EL.WATER);
    fillRect(world, 70, 82, 114, 91, EL.OIL);
    fillRect(world, 65, 76, 67, h - 4, EL.STONE);
    fillRect(world, 117, 76, 119, h - 4, EL.STONE);

    // 右侧：强酸滴漏反应器
    fillRect(world, 130, 38, 162, 40, EL.STONE);
    fillRect(world, 130, 20, 132, 40, EL.STONE);
    fillRect(world, 160, 20, 162, 40, EL.STONE);
    fillRect(world, 145, 38, 147, 40, EL.WOOD); // 可被强酸腐蚀的木塞！
    fillRect(world, 133, 24, 159, 37, EL.ACID);
    fillRect(world, 128, 70, 164, 74, EL.WOOD);
    fillRect(world, 128, 90, 164, 94, EL.SAND, 0.85);
    return;
  }

  if (name === "garden") {
    // 阶梯水池 + 浮油 + 沙滩与篝火
    fillRect(world, 10, 40, 62, 43, EL.STONE);
    fillRect(world, 10, 20, 13, 43, EL.STONE);
    fillRect(world, 14, 22, 58, 39, EL.WATER);

    fillRect(world, 52, 66, 108, 69, EL.STONE);
    fillRect(world, 56, 56, 104, 65, EL.SAND, 0.9);

    fillRect(world, 96, 86, 168, h - 4, EL.WATER);
    fillRect(world, 98, 79, 166, 85, EL.OIL);
    fillRect(world, 93, 74, 95, h - 4, EL.STONE);
    fillRect(world, 169, 74, 171, h - 4, EL.STONE);

    // 左侧木屋与火堆
    fillRect(world, 22, 92, 56, 95, EL.WOOD);
    fillRect(world, 22, 96, 25, h - 4, EL.WOOD);
    fillRect(world, 53, 96, 56, h - 4, EL.WOOD);
    fillRect(world, 34, 88, 44, 91, EL.FIRE, 0.85);
    return;
  }

  // 火山冰窟
  for (let x = 30; x < 150; x += 1) {
    const dx = (x - 90) / 58;
    const archY = Math.round(28 + dx * dx * 32);
    fillRect(world, x, archY, x, archY + 6, EL.ICE);
  }
  // 火山锥体
  for (let y = 76; y < h - 3; y += 1) {
    const spread = Math.round((y - 70) * 1.15);
    fillRect(world, 90 - spread, y, 90 - spread + 5, y, EL.STONE);
    fillRect(world, 90 + spread - 5, y, 90 + spread, y, EL.STONE);
    if (y > 84) {
      fillRect(world, 90 - spread + 6, y, 90 + spread - 6, y, EL.LAVA);
    }
  }
  // 两侧蓄水池
  fillRect(world, 10, 96, 42, h - 4, EL.WATER);
  fillRect(world, 138, 96, 170, h - 4, EL.WATER);
  fillRect(world, 60, 74, 120, 77, EL.STEAM, 0.35);
}
