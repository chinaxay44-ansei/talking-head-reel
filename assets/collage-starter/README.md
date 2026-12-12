# 拼贴风可编辑骨架（草稿）

此模板提取自拼贴风样片：纸张和报纸、红黑米白色块、撕边、剪纸白边、慢速依序揭示、全屏与圆形头像。`src/data.json` 是占位分镜，绝不是可交付成片。先读 `styles/collage/STYLE.md` 和共同包装要求；每次重新识别校正字幕、翻译、设计分镜及制作素材，实际显示的示例工程图片最多 20%，至少 80% 需针对本片重新生成或从素材网站寻找。本工程不附案例人物、字幕或案例图片。

## 新建项目

1. 复制整个目录到工作盘，读取项目的 `package-lock.json`，按总 Skill 的共享依赖说明链接兼容 profile 或执行 `npm ci`。运行 `npm run check` 和 `npm run dev`。
2. 准备原视频、两种语言字幕与新素材，复制到 `public/assets`。重写 `src/data.json`：`presenter` 是相对 `public` 的视频路径；`duration` 秒与 `fps` 按源片设置；`presenterSegments` 全程无缝覆盖并将 `mode` 设为 `full` 或 `avatar`；`shots` 按时间覆盖全片，`ar` 和 `zh` 分别是两版标题，`photo` 和 `assets` 是相对 `public` 的图片路径；`captions.ar/zh` 为带 `startMs/endMs/text` 的字幕数组；`footageWindows` 和 `emojiWindows` 包含 `start/end/file`。要支持其他源语言，扩展 `Lang`、data 和 composition，不要沿用阿语示例。
3. 图片、实拍和 Emoji 的布局及视觉效果在 `src/reel.tsx` 定制；素材清单及来源、入场时间另存。实际片长、内容和画面由本次口播决定，禁止沿用占位标题或时间表。提供支持源语言和中文的字体；如依赖系统字体，在交付工程时改为可授权的项目字体，检查字形和换行。
4. 用 `npm run dev` 预览并逐镜核对：说话时人物出现，每种人物模式稳定超过 5 秒；头像到全屏硬切，另一个方向可平滑缩小；字幕和关键元素在安全区；每种 Emoji 仅一次。按口播时间重新编排实拍和图片，审查两个版本、声音及素材密度。
5. 审查通过后将 `status` 改为 `ready`，执行 `npm run render:ar` 和 `npm run render:zh`。脚本会拒绝草稿或缺失媒体，但这不是全部审美、字幕或素材密度的自动验收；需要人工听审和检查最终成片。预览草稿可用 Remotion Studio。

模板保留 MIT 参考许可见 `REFERENCE-LICENSE.txt`。必要的字体、图片、视频和贴纸需记录各自来源与许可。此骨架有助于保持风格，不能代替逐片分镜、视觉素材制作和质量检查。
