# 突破边界（破框风）

暖白纸面、钴蓝大字、朱红划线，转折时纸框被撕开。工程用 `assets/starter`（接口见 [starter.md](../../references/starter.md)），已完成的参考源码在 `assets/case-study/src`，视觉参考图是 `assets/style-reference.jpg`。共同要求见 [common-packaging-rules.md](../../references/common-packaging-rules.md)。

## 视觉

| 元素 | 规格（1080×1920） |
|---|---|
| 色彩 | 纸 `#f4f3ef`、墨 `#111310`、蓝 `#2462ea`（只强调结论）、红 `#ff3b1f`（划线、撕边、运算符） |
| 纸面 | 墨黑底上一张纸，左右 22px、顶部 38px、底部 55px，带稀疏点阵和锯齿撕边 |
| 头像 | 左上圆形 x110 y290 d260，头顶留少量空间，下缘要露出嘴 |
| 主视觉 | y 450–1500，每屏只讲一个论点：标题 + 图形或素材 |
| 字幕 | 黑底圆角条，66px，逐词点亮（当前词是蓝色块，重点词是红橙色），最多 2 行 |
| 照片卡 | 12px 白边，旋转 ±3–6°，带轻阴影，`box-sizing:border-box` |

## 动效

- 大词用 8–18 帧滑入或放大，缓动曲线 `cubic-bezier(.16,1,.3,1)`。朱红划线用 0.4–0.6 秒画出。
- 全片只用一次破框：约 0.3 秒挤压，0.3 秒扩张，红色撕边短闪一下，然后回稳。时间点选在口播的语义转折处（写在 `paperBreaks`）。
- 对比用两列或双柱，一眼能看懂。如果两个量同步增长，两柱要一起动。资产减负债时，储蓄已经算在资产里，不要重复计入。
- 积累的概念用阶梯或逐段画出的路径来表现。没有具体数值时，不要画虚构的收益轴。
- 纸屑最多十几片，参数要固定，不要用 `Math.random()`。所有动画都用帧时钟驱动。
- 音效只放在转折、卡片落位和 CTA 上。背景音乐全程保持原人声闪避时的低音量，停顿时不回升。
- 不加 REC、比例尺、英文微注解这类模板装饰。宁可大字加留白。

节奏示例：全屏提问 → 头像 + 因果图 → 照片或实拍支撑 → 回到全屏说关键问句 → 头像 + CTA。先写语义分镜，不要每句套同一张卡。实拍可以放在纸面图形后面，透明度 10–25%。

## 制作

```text
python <skill>/scripts/prepare_project.py --video <视频> --srt <校正后字幕.srt> --destination <源语言工程> --language <语言代码> [--font <字体>] --speech <asr>/speech-timing.json
```

用户要中文版时，在源语言工程基础上生成：

```text
python <skill>/scripts/chinese_variant.py extract --project <源语言工程> --out <工作目录>/visual-source.json
# 逐字段翻译成 visual-zh.json（键不变），字幕整句翻译成 zh.srt
python <skill>/scripts/chinese_variant.py create --project <源语言工程> --mapping <工作目录>/visual-zh.json --srt <工作目录>/zh.srt --destination <中文工程>
```

- 字体默认用包内的 Noto Sans SC。
- `CustomGraphic.tsx` 和图片里的文字要手动翻译。
- 中文版要按语义重新换行；`outputName` 会自动加 `_中文`。
