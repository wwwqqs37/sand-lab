# sand-lab

零依赖、基于 `Uint8Array` / `Float32Array` 双缓冲温度场的**物理化学落沙元胞沙盒**，灵感来自 The Powder Toy 与 Noita。

在线体验：**https://wwwqqs37.github.io/sand-lab/**

## 特性

- **12 种交互元素**：橡皮、沙子、水、岩石、木材、火焰、烟雾、蒸汽、原油、强酸、寒冰、岩浆。
- **密度置换与流体动力学**：沙子沉入水与油，原油浮在水面，蒸汽与烟雾上升扩散。
- **实时热传导与相变**：4 邻域拉普拉斯热扩散；水 `≥100°C` 沸腾成蒸汽、冷却冷凝；寒冰 `≥2°C` 融化；岩浆遇水凝固成石并释放蒸汽；可一键切换**热成像视图**。
- **化学反应**：强酸腐蚀木/石/沙/冰，火焰/岩浆点燃原油与木材。
- **3 个一键预设场景**：`炼金工坊`、`油水砂庭`、`火山冰窟`。

## 工程设计

- `src/sand.js`：纯 TypedArray 物理引擎（零 DOM 依赖，支持确定性 Mulberry32 PRNG）。
- `src/presets.js`：场景生成器。
- `test/sand.test.js`：`node --test` 单元测试覆盖重力堆积、密度置换、岩浆+水反应、强酸腐蚀、冰块融化与热场稳定性。
- `.github/workflows/ci.yml`：`ubuntu-latest` / `windows-latest` / `macos-15-intel` × Node 20/22。

## 本地运行

```bash
npm test
python -m http.server 8769
```

## License

MIT
