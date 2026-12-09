# 高级财经风 Remotion 模板

不要直接编辑本目录：用 `python <skill>/scripts/premium_finance.py init ...` 复制出独立工程。规则见 `styles/premium-finance/STYLE.md`。

| 文件 | 作用 |
|---|---|
| `project.json` | 唯一输入：时间线、locale（字幕/字体/输出名）、场景、音效、封面 |
| `src/types.ts` | 数据结构与 `validateProject()`（渲染前拒绝非法时间、缺译文、越界路径、无说明的图表） |
| `src/theme.tsx` | 色板、缓动、标题组 TitleLockup、徽饰、英文副题、Locale上下文 |
| `src/Stage.tsx` | 模糊口播背景、连续人物（full/card/circle/none 形变）、字幕 |
| `src/Cards.tsx` | 信息卡、花饰框、虚线连接箭头、标题自动缩放 |
| `src/Charts.tsx` | 面积/折线图（高亮窗、趋势箭头）、堆叠柱状图（高亮柱、注释） |
| `src/Scenes.tsx` | 八种场景：hook/stack/chain/lineChart/barChart/footage/pair/cta |
| `src/Reel.tsx` | 主合成与封面；每个locale注册 `Reel-<locale>`、`Cover-<locale>` |
| `scripts/render.mjs` | `video`/`cover`/`review` 导出，默认所有locale，不覆盖旧文件 |
| `scripts/review.mjs` | 打包一次批量抽帧：`--mids`（每场景三帧）或 `--seconds=1,2.5` |

```text
npm ci
npm run check
npm run dev            # Remotion Studio，选择 Reel-<locale>
npm run frames         # 抽帧审查 out/review/<locale>/
npm run render         # status=ready 后导出全部语言
npm run cover
```
