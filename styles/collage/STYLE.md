# 拼贴风 / Collage Cutout

用户说“拼贴风”“拼贴剪纸”或 Collage Cutout 时使用。工程以 `assets/collage-starter/` 为起点，用法见它的 README。共同要求见 [common-packaging-rules.md](../../references/common-packaging-rules.md)。

参考：[mg-styles-15 拼贴风 demo](https://github.com/Vincentwei1021/mg-styles-15/tree/main/demos/06-collage) 和[提示词](https://github.com/Vincentwei1021/mg-styles-15/blob/main/prompts/06-collage.md)。借用的是视觉语言，不照搬原作的人物和故事。

## 画面语言

- 牛皮纸和旧报纸做底，加粗糙纸纤维和半调颗粒。色块用红、黑、米白，配手撕纸边、轻微倾斜和剪纸白边。剪刀、手等物件可以作为揭示道具。
- 每个主题都按口播语义生成**多张原创剪纸图**。需要透明底的图，直接请求透明底并检查 Alpha。普通照片和实拍取自 Pixabay / Mixkit，和剪纸、纸张、图形混合使用。
- 主要对象要大，轮流成为视觉中心：一次展示一到两个主体，后出现的不要遮住前一个、文字或脸。不要把多张重要图挤成小块叠在中央。背景剪报只作陪衬。

## 节奏

- 入场、揭示和纸片移动要比弹入慢，从 0.8–1 秒起调，再按句长和信息密度调整。先让观众看清，再出下一个对象。
- 剪贴物可以带一点定格感，真人画面保持源片帧率和口型，不要整体抖动或抽帧。
- 大字、少层级。撕纸标题条和字幕不能遮住主体。

## 骨架内置

- **字幕**：逐词组件（`src/fx/reelfx.tsx`），墨黑撕纸条上写米白字，当前词是红色块，重点词是芥末黄。
  - `captions.ar/zh[].emphasis` 标重点词。
  - `speech` 放 `speech-timing.json` 里的逐词时间。
- **镜头**：全屏时自动推近、缓推、轻调色，参数在 `camera`；脸的纵向位置用 `faceY`（默认 0.35）。切点取源语言句首。
- **字体**：`fonts.ar/zh` 指向工程内的字体文件。阿语用 `assets/starter/public/assets/fonts/` 里的 Alexandria，中文用 `styles/premium-finance/fonts/NotoSansSC.ttf`。
- **音乐**：`music` 字段可选，全程保持原人声闪避时的低音量，停顿时不回升。拼贴照片带 Ken Burns 缓推，剪纸主体只按慢速揭示，不再叠加缓推。
