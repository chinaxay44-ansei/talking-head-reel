# Remotion 工程骨架（破框风 starter）

`assets/starter/`：Remotion 4.0.549 + React 19.3.1。依赖按[共享依赖](shared-workspace.md)链接；没有可链接的 profile 时 `npm ci`。

```text
npm run dev                                 # Studio
node scripts/render.mjs review --frame=300  # 单帧
npm run render                              # 成片（draft 需 --allow-draft）
npm run cover                               # 封面
```

输出存在时自动递增文件名。临时目录可用 `REEL_TEMP_DIR` 指定。

## project.json

根目录 `project.json` 是唯一输入。场景时间用秒，字幕用毫秒。所有 `src` 都是相对 `public/` 的路径。字段以 `src/types.ts` 为准。

```json
{
  "status": "draft", "durationSeconds": 35.6, "fps": 30, "width": 1080, "height": 1920,
  "language": "zh-CN", "direction": "ltr",
  "font": {"family": "NotoSansSC", "src": "assets/fonts/NotoSansSC.ttf", "weight": "100 900"},
  "speaker": {
    "src": "assets/presenter/talk.mp4", "sourceWidth": 1080, "sourceHeight": 1920,
    "avatar": {"x":110,"y":290,"size":260,"focusX":0.5,"focusY":0.35},
    "camera": {"punch":"auto","punchScale":1.12,"drift":0.025,"minHold":2.4,"grade":"clean","vignette":0.35}
  },
  "captions": [{"text":"高薪不等于财富","startMs":0,"endMs":1400,"emphasis":["财富"]}],
  "speech": {"words": []},
  "music": {"src":"assets/music/bed.mp3","volume":0.22,"duck":0.32,"fadeIn":0.6,"fadeOut":1.2,"loop":true},
  "scenes": [
    {"id":"hook","start":0,"end":5.4,"presenter":"full","kind":"title","title":"开场关键词"},
    {"id":"logic","start":5.4,"end":11.2,"presenter":"avatar","kind":"comparison","title":"论点","accent":"核心结论","items":[{"label":"高薪"},{"label":"财富"}],"operator":"≠"}
  ],
  "paperBreaks": [18.7],
  "cover": {"title":"醒目标题","accent":"关键词","frameSeconds":4},
  "outputName": "原视频名_包装后"
}
```

- **字幕**：`emphasis` 是句内子串，可从 SRT 的 `**词**` 自动生成。`speech` 由 `prepare_project.py --speech speech-timing.json` 写入，用于逐词高亮。没有 `speech` 时按字数估算时间。
- **镜头**：`camera` 默认开启，在字幕起点交替 1.0 / 1.12 硬切，并带缓慢漂移。`punches:[{start,end,scale}]` 可手动指定推镜。`grade` 可选 `none / clean / warm / cinematic`。`focusX/focusY` 是脸的中心，要抽帧确认。
- **音乐**：全程使用原人声闪避时的低音量 `volume × duck`，不因说话或停顿改变；只在首尾淡入淡出。`volume` 不超过 0.6，`duck` 不超过 0.7。
- **真人**：全片只有一个连续的 `<Video>`。全屏→头像用 18 帧平滑缩小，头像→全屏硬切。没有被场景覆盖的空隙保持全屏。指定 `speaker.voiceSrc` 后，视频静音，改用这条独立音轨。
- 字幕、镜头、音乐、Ken Burns 的实现都在 `src/fx/reelfx.tsx`。三个模板里的这个文件内容相同，改一处要同步到另外两处。

## 场景种类

| kind | 输入 | 用途 |
|---|---|---|
| `title` | title / accent / subtitle | 大字标题；在头像场景里，如果没有 subtitle、照片或实拍，会自动变成居中的 hero 大字卡 |
| `comparison` | 2 个 items + operator（默认 ≠） | 两个概念对比，用两张大白卡 + 红色圆形运算符 |
| `balance` | 2 个 items + operator（默认 −） | 两个概念相减 |
| `growth` | title / accent / subtitle | 概念增长阶梯（示意，不代表真实数据） |
| `cta` | title / accent / subtitle | 引导评论的大字和倾斜卡 |
| `custom` | customKey / items | 在 `src/CustomGraphic.tsx` 里加分支，处理通用图形放不下的逻辑 |

按口播的因果、对比、流程选图形，不要每条都套“高薪≠财富”。需要真实数据图时另写数据映射。

版式默认值：
- 头像场景标题 86px，accent 104px，居中于 y≈575。
- 对比卡占 y≈620–1300，增长图 830×620–740。
- 内容都在 x=100–930 内。

## 叠加媒体（仅在 avatar 场景）

```json
"photos":  [{"src":"assets/stock/a.jpg","x":150,"y":1050,"width":340,"height":290,"angle":-4,"at":0.3,"label":"可选"}],
"footage": {"src":"assets/stock/a.mp4","x":130,"y":760,"width":760,"height":500,"opacity":0.65,"trimBeforeSeconds":0,"loop":false},
"emoji":   [{"identity":"1f911","src":"assets/emoji/a.gif","x":100,"y":650,"size":130,"at":0.5}]
```

- `at` 是从场景开始算起的延迟秒数。照片自动带 Ken Burns，实拍一律静音。
- `emoji.identity` 用 codepoint，同一条视频里不能重复。
- 相邻且 presenter 相同的场景合并成一个区间，每个区间要超过 5 秒。

## 字体与语言

- 中文用包内的 `styles/premium-finance/fonts/NotoSansSC.ttf`。阿语用骨架里自带的 Alexandria。
- 阿语设为 `ar` / `rtl`，动画以整词为单位。
- 中文按语义用 `\n` 手动换行，换语言后要重新检查换行。
- 需要在 Studio 里逐层拖动编辑时，把目标实例改成独立命名的 JSX 节点。
