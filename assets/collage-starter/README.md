# 拼贴风工程骨架

风格规则见 `styles/collage/STYLE.md`。`src/data.json` 里是占位分镜，每条新视频都要重写。

## 用法

1. 把整个目录复制到工作盘，按共享依赖说明链接依赖，或者执行 `npm ci`。
2. 把原视频、字体和新素材放进 `public/assets`，然后重写 `src/data.json`。

| 字段 | 内容 |
|---|---|
| `outputName` | `<原视频名>_包装后`；导出 `out/<outputName>.mp4`，中文版加 `_中文` |
| `presenter` | 视频路径（相对 `public`） |
| `duration` / `fps` | 按源片设置 |
| `presenterSegments` | 无缝覆盖全片，`mode` 为 `full` 或 `avatar` |
| `shots` | 按时间覆盖全片：`ar` / `zh` 是各语言标题（只做原语言版时只填源语言），`photo` / `assets` 是图片 |
| `captions.ar` / `captions.zh` | `{startMs, endMs, text, emphasis?}` 数组 |
| `footageWindows` / `emojiWindows` | `{start, end, file}` |
| 可选 | `speech`、`camera`、`faceY`、`music`、`fonts` |

   要支持阿语以外的源语言，就扩展 `Lang`、data 和 composition。
3. 在 `src/reel.tsx` 里定制版式和动效。用 `npm run dev` 预览。
4. 把 `status` 改成 `ready`，然后运行 `npm run render:ar`（用户要中文版时再运行 `npm run render:zh`）。

参考许可见 `REFERENCE-LICENSE.txt`。
