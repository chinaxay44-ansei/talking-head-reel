# Remotion 工程骨架与定制边界

`assets/starter/` 是从已验证作品提取的工程骨架，依赖固定为 Remotion 4.0.549、React 19.3.1；附 `package-lock.json`，在新机器按[共享依赖规则](shared-workspace.md)复用兼容依赖或运行 `npm ci`。未携带 node_modules、浏览器、用户真人视频、密钥、原模板运行器或本机字体路径。

骨架项目初始 `status: "draft"`，且缺少口播视频。它不会假装是一条可交付成片。导入媒体和字幕、按文案完成定制、检查素材密度与画面之后才设置为 `ready`。

## 输入与命令

工程以根目录 `project.json` 为唯一时序/文字输入；所有 `src` 都是相对 `public/` 的本地路径。禁止绝对路径、远端 URL、`..`。复制媒体入 `public/assets/`，不引用同事电脑的工作盘或下载目录。

先按[共享依赖规则](shared-workspace.md)链接兼容 profile；若无兼容 profile 且工程没有链接，才执行 `npm ci`。已链接时禁止执行该命令。

```text
npm run check
npm run dev
node scripts/render.mjs review --frame=300
npm run render
npm run cover
```

`Reel` 为视频 composition，`Cover` 为封面。Remotion Studio 默认不自行打开浏览器；根据运行环境打开它输出的本地 URL。`review` 可检查 draft，或显式传 `--allow-draft` 进行测试导出。最终 video / cover 命令默认拒绝 draft。不要把放行 draft 的测试片称作完成。

导出用项目本地 `.cache/tmp`，可通过 `REEL_TEMP_DIR` 指向有空间的盘；不会更改操作系统配置。视频 CRF18，H.264，30fps 默认以配置为准；四并发适合本次机器，新机器可调整脚本并发。Remotion 使用自带浏览器，未固定本机 Chrome 路径或 GPU 后端。输出存在时自动递增文件名，不覆盖旧版。

## project.json 结构

时间统一以**秒**填写；字幕是 Remotion Caption 形状，使用毫秒。示例仅说明配置语法，须换为实际媒体和实际文案。

```json
{
  "schemaVersion": 1,
  "status": "draft",
  "durationSeconds": 35.6,
  "fps": 30,
  "width": 1080,
  "height": 1920,
  "language": "ar",
  "direction": "rtl",
  "font": {
    "family": "Alexandria",
    "src": "assets/fonts/Alexandria-Variable.ttf",
    "weight": "100 900"
  },
  "speaker": {
    "src": "assets/presenter/talk.mp4",
    "sourceWidth": 1080,
    "sourceHeight": 1934,
    "avatar": {"x":110,"y":290,"size":260,"focusX":0.5,"focusY":0.35}
  },
  "captions": [
    {"text":"实际字幕","startMs":0,"endMs":1100,"timestampMs":null,"confidence":null}
  ],
  "scenes": [
    {"id":"hook","start":0,"end":1.233,"presenter":"full","kind":"title","title":"实际开场关键词"},
    {"id":"logic","start":1.233,"end":4.9,"presenter":"avatar","kind":"comparison","title":"实际论点","accent":"核心结论","items":[{"label":"概念一"},{"label":"概念二"}],"operator":"≠"}
  ],
  "paperBreaks": [18.7],
  "sounds": [],
  "cover": {"title":"醒目标题","accent":"核心关键词","frameSeconds":4},
  "outputName": "reel-v1"
}
```

字段细节以 `src/types.ts` 为准。`validateProject()` 在 metadata 和渲染前拒绝非法时间、越界字幕、重复 id、场景重叠、未知 kind、错误图形参数和不可迁移路径。没有覆盖到的场景间隙保持全屏真人，字幕仍依原始时间轴显示。

### 真人与声音

- 全程只有一个 `<Video>` 持续挂载，始终使用源时间，不在场景切换时重启口型。
- 每个场景 `presenter` 为 `full` 或 `avatar`。从全屏缩为头像时尺寸、位置、圆角在18帧内连续插值；从头像回全屏硬切，没有“隐藏真人”状态。
- 头像采用视频比例计算 cover 裁切，而非把横竖视频拉成圆。`focusX/focusY` 为 0–1 的裁切位置，类似 object-position；实际脸中心需抽帧确认，不可盲用默认值。真人脸在运动中仍须完整可见。
- `speaker.voiceSrc` 可省略：此时连续真人视频保留原声。填写该字段后视频静音，仅一条独立声音轨。若做响度处理，输入输出时长与语音位置须校验，不能重复叠加原声。
- 初始导入不自动剪口播、改速度或删除间隙。需要时必须同步重算字幕和所有场景时间。

### 场景种类

| kind | 输入 | 能做什么 | 何时需要写代码 |
|---|---|---|---|
| `title` | title / accent / subtitle | 一到两层大字、红线、重点词 | 需要特定词组逐段显现时 |
| `comparison` | 两个 items、operator | 两概念对比，默认 ≠ | 柱高同步变化、流量等新逻辑 |
| `balance` | 两个 items、operator | 两概念相减，默认 −；RTL 依阅读顺序排列 | 多项净值、具体计算关系 |
| `growth` | title / accent / subtitle | 无数轴、无数字的概念增长阶梯 | 真数据图、不同增长逻辑、非增长主题 |
| `cta` | title / accent / subtitle | 大评论词、蓝边倾斜卡 | 特定表格、产品或资料包布局 |
| `custom` | customKey / items | `CustomGraphic.tsx` 中的自定义图形 | 本次字幕逻辑不适合通用图形时必须定制 |

这些是可复用的视觉积木，不能把每条新口播硬套“高薪≠财富”。标题与字幕不承担全部叙事；根据因果、对比、流程、组成关系选择动态图形。`growth` 的五根柱仅为概念示意，不代表金额或收益；有精确数值时另写数据映射，不造数据。

`customKey: "relationship"` 的默认实现仅为两个概念间的关系箭头。扩充 `src/CustomGraphic.tsx`，为新关系写明确分支。未知 customKey 会报错，避免静默渲染错误图形。

### 叠加媒体

媒体只出现在 `presenter: "avatar"` 的画面，避免覆盖全屏讲话脸部。

```json
{
  "photos": [
    {"src":"assets/stock/example.jpg","x":150,"y":1050,"width":340,"height":290,"angle":-4,"at":0.3,"label":"可选大标签"}
  ],
  "footage": {
    "src":"assets/stock/example.mp4","x":130,"y":760,"width":760,"height":500,"opacity":0.65,"trimBeforeSeconds":0,"loop":false
  },
  "emoji": [
    {"identity":"1f911","src":"assets/emoji/example.gif","x":100,"y":650,"size":130,"at":0.5}
  ]
}
```

`photos[].at` 和 `emoji[].at` 是当前 scene 内的延迟秒数；视频 source trim 是源文件秒数。实拍一律静音，防止素材原声侵入。素材短于场景时可设置 `loop:true`，或缩短展示区间；检查接缝是否自然。GIF 通过帧同步组件播放；其他 Emoji 路径作为静态图，Lottie 应另加受控组件，不能把 Lottie JSON 当图片使用。

`emoji[].identity`为必填的规范化codepoint（例如`1f911`）或自定义图案稳定ID，同一成片内不得重复，不能换src伪装新图案。当前scene式骨架每个Emoji只能登记在一个scene中；跨scene连续展示需移为一个全局时间窗，不可在后续scene重挂载。静态audit还按文件哈希查重，跨格式同图案由identity和人工检查保证。

人物布局和内容场景分开考虑：相邻scene的presenter相同就合并为一个连续区间。该starter从全屏缩为头像为18帧，首次avatar也有18帧入场；头像回全屏直接硬切，入场转场为0帧。每个合并区间扣除实际入场后严格>5秒，包含片尾。配置与runtime校验会拒绝短区间或首尾/gap缺失。新稿也不能直接继承旧case-study的短切换与重复Emoji。

素材计数须以最终画面**实际可见**为准。下载未使用、在 full 场景被忽略、延迟超出场景、透明度接近零的素材不算合格展示。

### 字体与多语言

骨架内附完整 Alexandria 阿语字体及其 OFL；中文字库应由使用者提供完整字体或本次所有文字的重新生成子集。不要复用本案例仅含约110个汉字的微软字体子集，否则换稿会缺字。

`font.src` 缺省时使用系统 `font.family`，这是显式可选能力，不是已验证跨机字体。正式交付应打包本地字体并检查全部渲染字形。加载先等待媒体 HEAD 检查和本地 font load 完成；缺文件会报路径，不以空白代替。

阿语设 `language: "ar"`、`direction: "rtl"`，只对整词/整行做动画，不拆连字。中文设 `zh-CN/ltr`，全部标题、字幕、照片标签、图表与CTA一起翻译；中文需要按语义显式 `\n` 换行，避免把“财务”等词拆开。没有自动翻译或 TTS。

## 复现本次视觉时的调整点

- 背景纸白 `#f4f3ef`，正文近黑 `#111310`，蓝 `#2462ea`，红 `#ff3b1f`；纸框在暗底上，转折时挤压、越界、红色撕边。
- 1080画宽标题约78–150px，字幕61px；头像和字幕实际边界落入[共同安全区](common-packaging-rules.md)，默认x=100–930、y=270–1650，上下留约14%；根据目标平台UI调整。换语言后重新看换行，不简单保持同一字号。
- 普通图文卡倾斜约3–5度，12px白边和柔阴影；动画14–25帧入场，大事件才用扩框，避免每句同一个模板弹入。
- 数据及字幕由JSON驱动，因此在Studio作为整体模板编辑；并非每张程序生成卡都可独立拖动写回源码。需要逐层Studio编辑时，把目标实例改为独立命名JSX节点。
- 完成后检查全片、场景边界中间帧、头像进出位置、字幕长句、音效尾部及封面；成功编译不等于视觉通过。
