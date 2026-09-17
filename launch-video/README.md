# PCB 发布素材

当前视频入口是 `src/Root.tsx` 的 `Blockless-Real-Launch`，使用真实 UI 录屏 `public/captures/walkthrough-cfr.mp4` 与 `public/sound-v2.wav`。未被入口引用的旧合成动画方案已移除。

- `npm ci`：安装锁定依赖。
- `npm run typecheck`：类型检查。
- `npm run audio`：本地生成配乐。
- `npm run render`：输出到 ignored 的 `out/`。
- 重新录 UI 用主仓库 `scripts/capture-launch-v2.mjs`；截图/README 素材用 `scripts/capture-launch-media.mjs`。

成片与 README 缩略图在主仓库 `docs/media/`；工作台前后对比在 `docs/media/comparison/`。本次只是保留、检查素材，没有发布社媒或宣称硬件已量产。
