# 高级财经风 / Premium Finance

用户指定“高级财经风”（别名：财经风、小Lin说风格、Premium Finance）时使用。先读[所有风格共同包装要求](../../references/common-packaging-rules.md)。它对标知识类财经解说视频的包装语言：**深色电影感底、金属大标题、信息卡/传导链/数据图承担叙事，口播人物在全屏与左上圆窗之间切换**。不复用突破边界的纸面、钴蓝或撕边。

参考截图在 [reference/](reference/)，逐张拆解见 [参考分析](reference-analysis.md)。复刻的是版式、质感与动效语法，人物与画面内容按每条新视频重新制作。参考中的花饰框、发丝边、物件图渐隐、编号大字和英文小副题属于装饰层，按共同要求的“装饰层”条款保留；参考中的人物竖卡/隐藏人物不使用。

工程模板：`assets/premium-finance/`（Remotion 4.0.549，单工程多语言，任意源语言+中文）。
工具脚本：`scripts/premium_finance.py`（init / add-locale / audit / sfx）。

## 0. 字幕、镜头与音乐（模板已内置）

- 字幕：`src/fx/reelfx.tsx` 的逐词字幕，象牙白+黑色描边，重点词暖奶油色；SRT里用`**词**`标重点，init时传`--speech`接入逐词时间。
- 人物：全屏时句首推近切+缓推+轻调色暗角，参数`speaker.camera`；所有locale共用源语言句首作为切点，两版镜头一致。
- 音乐：`music`字段，闪避跟随源语言人声，两版同一混音。
- 打磨时用`scripts/visual_review.py --reference styles/premium-finance/reference`和参考图并排比较。

## 1. 流程（与总入口一致，差异处加粗）

1. **识别与校正**：`scripts/transcribe_video.py` → 当前AI通读校正 → `corrected.srt`（见 [字幕识别](../../references/transcription.md)）。手机阅读按语义手动换行，每条≤2行；中文每行≤18字，阿语/英语每行≤34字符，避免孤字孤词。
2. **建工程**：
   ```text
   python <skill>/scripts/premium_finance.py init --video <视频> --srt <校正源语言.srt> --language <ar|en|...> --destination <新目录> [--display-font F --body-font F] --face-x 0.5 --face-y 0.38 [--speech <asr>/speech-timing.json]
   ```
   `face-x/face-y` 为源画面中脸部中心（0–1），**必须抽帧确认**；圆窗/卡片裁切都以它为中心。阿语/英语默认使用包内Alexandria（OFL）；其他语言须给完整字体。
3. **中文版本（同一工程，第二个locale）**：AI按句翻译 `zh.srt`，然后
   ```text
   python <skill>/scripts/premium_finance.py add-locale --project <工程> --locale zh-CN --srt zh.srt --display-font <中文标题字体> --body-font <中文正文字体>
   ```
   推荐组合：标题 **得意黑 Smiley Sans Oblique**（OFL，斜体宽体，最接近参考标题气质），正文/字幕 **Noto Sans SC**（OFL，可变字重）。两者已随本风格放在 `styles/premium-finance/fonts/`，可直接传入：
   `--display-font <skill>/styles/premium-finance/fonts/SmileySans-Oblique.ttf --body-font <skill>/styles/premium-finance/fonts/NotoSansSC.ttf`
   与突破边界不同：此套模板**一个工程多个locale**，`scenes`里所有可见文字都是 `{"<源语言>": "...", "zh-CN": "..."}` 形式的Localized值；时间线、素材、镜头只写一次，两版天然同步。英文小副题（kicker）是参考同款装饰层，可保留，用`latin`字体显示，不承担必读信息；内容须与标题意思一致。
4. **分镜**：先写语义分镜表（时间、口播、论点关系、选用的场景种类、人物状态、素材、音效），再写入 `project.json.scenes`（推荐用一个 `storyboard.py` 生成，便于复现）。
5. **素材**：信息卡配图优先 RunningHub 生成“纯黑背景、暖金轮廓光的商业静物”（见下文提示词模板），与卡片暗底融合；实拍B-roll从Pixabay检索并抽帧确认；音效用 `premium_finance.py sfx` 合成（无第三方版权）。全部记录到 `public/assets/*/sources.json`。
6. **预览**：`npm run dev`，或 `node scripts/review.mjs --mids` 批量抽帧，两种语言都看；`premium_finance.py audit` 可快速查缺译文、缺字形。
7. **导出**：`status` 改为 `ready` 后 `npm run render`（逐个locale导出 `Reel-<locale>`）和 `npm run cover`。文件按 `locales.<code>.outputName` 命名，不覆盖旧版本。

## 2. 画面规格（1080×1920）

| 层 | 规格 |
|---|---|
| 背景 | 口播视频本身做 46px 模糊、亮度0.36、低饱和，叠深色渐变、78px极淡网格、慢速漂移冷光和暗角。禁止纯色平底。 |
| 标题组 | 安全区内顶部居中：银色金属渐变大字（中文100–112px，阿语×0.88），可配一行英文小副题作装饰。入场：模糊→清晰+上移，随后一次高光扫过。每个场景最多一个主标题。 |
| 人物 | `full` 全屏；`circle` 左上白边圆窗。每段扣入场转场后稳定>5秒，保持同一视频时钟；历史`card`/`none`不作为当前口播模式。 |
| 信息卡 | 深蓝/暗金/暗红三种底（default/gold/alert），1.6px发丝边+柔光，内侧虚线框，大标题为主，避免多层小字；右侧（RTL为左侧）物件图从卡片边缘渐隐。状态：入场、`activeAt` 发光、`dimAt` 变暗、`strikeAt` 红色删除线。标题自动缩放保证单行。 |
| 传导链 | 带四角花饰的竖框面板，编号大数字（半透明渐变）+卡片，卡间虚线弧形箭头左右交替逐段绘制。 |
| 折线/面积图 | 蓝色渐变面积+亮边线、橙色线、奶油色虚线；从左到右绘制，头部发光点；红色虚线高亮窗+奶油色标签；大号半透明趋势箭头；右侧刻度尺；底部时间标签。 |
| 柱状图 | 点状网格、零线、图例方块、堆叠柱逐根生长；高亮柱外的柱子降到50%；奶油色发光注释。 |
| 实拍带 | 全宽 y400–1040 电影感横条，上下渐隐，多段交叉溶解+缓推；下方并列两张对照卡（暗/亮）。 |
| CTA | 发光人物卡+花饰框“净值表”逐行出现+金色胶囊评论关键词（呼吸光）。 |
| 字幕 | 逐词点亮：无底框象牙白粗体+8向黑描边，重点词奶油色，top≈1400 居中，最多2行；中文66px、阿语60px。字幕及重要元素保持在共同安全区内，按平台实际界面调整。 |
| 色板 | 底`#06080b` 卡`#0f141d/#172033` 银白`#eef1f5` 灰`#8a93a2` 数据蓝`#5d82ea` 警示红`#e5524b` 高亮橙`#ec8d6d` 奶油`#f6e8a8` 金`#d9b56c` |

## 3. 场景种类（`scenes[].kind`）

| kind | 用途 | 关键字段 |
|---|---|---|
| `hook` | 开场全屏人物+顶部标题 | title/kicker |
| `stack` | 左上圆头像+因果卡 | cards[]（at/dimAt/activeAt/strikeAt/tone/image） |
| `chain` | 左上圆头像+传导链/组成要素 | cards[] |
| `lineChart` | 趋势、同步上涨、积累 | series[]（0–1归一化值）、xLabels、highlight、arrow、badge、note（可选） |
| `barChart` | 对比/流向/构成 | bars[].segments、legend、callout、chartLeft（给圆窗人物让位）、note（可选） |
| `footage` | 实拍B-roll+对照卡 | clips[]（at、trimBeforeSeconds）、cards[≤2] |
| `pair` | 两概念对照（暗/亮） | cards[2] |
| `cta` | 资料/评论引导 | rows[]、keyword |

所有 `at` 均为场景内秒数。时间线须显式覆盖首尾并合并相邻同人物布局；不依赖缺口自动回全屏，避免制造短切换。表中历史人物卡或隐藏模式应改为全屏或左上圆窗。

## 4. 图表数据

- `values` 为0–1归一化的点，按口播描述的走势设计（同步上涨、持平、加速积累等）；口播给出具体数字时按数字归一化，并可在 callout、highlight 标签中直接写出数值。
- `note` 可选，用于数据来源或时间范围等小字说明。
- 资产−负债=净资产；不要把储蓄与资产重复计入。

## 5. 素材提示词模板（RunningHub 1:1，1k）

```
<物件描述>. Ultra premium commercial product photograph, isolated on a pure black seamless background, low-key cinematic studio lighting with a warm golden rim light and soft cool blue fill, subtle reflections, shallow depth of field, rich metallic detail, subject placed in the right two thirds of the frame, empty black space on the left, no text, no letters, no logos, no watermark, photorealistic.
```

示例物件：钞票与金币、奢侈品购物袋、房屋模型与钥匙、被铁链锁住的信用卡、金库门、阶梯金币堆+嫩芽、铬金属问号、账本与计算器。这8张已生成好放在 `styles/premium-finance/card-images/`，同类主题可直接复用。生成后缩到900px JPEG，记录taskId、提示词、费用与哈希。图片不得含文字（否则需要分语言处理）。

## 6. 音效

只放在场景切换（whoosh）、卡片落位（tick）、关键结论（hit）、CTA（shimmer）。源人声峰值接近0 dBFS时，参考音量 whoosh≈0.13、tick≈0.16、hit≈0.2、shimmer≈0.1。

## 7. 旧版帧同步模板（finance-starter，仅限阿语/中文）

`assets/finance-starter` 是早期为单条阿语案例写死的模板（`FinancePlan.ts`/`PackagingPlan.ts`/`Finance.tsx`），**未接入**逐词字幕、推近镜头和背景音乐，新视频默认不用。仅在用户明确要求沿用该案例工程时使用：

```text
python <skill>/scripts/prepare_finance_project.py --video <原视频> --srt <校正阿语.srt> --zh-srt <中文翻译.srt> --font <完整中文字体> --destination <新工程目录>
```

之后必须按新文案改写`src/FinancePlan.ts`全部镜头时间与文字、`src/PackagingPlan.ts`的人物时段和Emoji时间窗，并准备`asset-requirements.json`列出的素材；`status: ready`后`npm run render:ar|render:zh|cover:ar|cover:zh`。需要新字幕/镜头时手动移植`src/fx/reelfx.tsx`。
