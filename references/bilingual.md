# 突破边界风格：源语言版与中文翻译版

`assets/starter`每次只读根目录的一个`project.json`。先完成并保存源语言工程，再建立另一个独立可编辑工程，包含同版本的`src`、依赖清单与全部实际素材；不需要复制node_modules、缓存或已导出成片。两个工程复用相同的源视频与原声文件（可在各自项目中复制，保持相对路径），确保时序、图形动画和素材位置一致。分别设置不同的`outputName`，例如`reel-original`和`reel-zh`，避免混淆或覆盖。

AI按整句翻译校正后的源语言SRT生成`zh.srt`，保留对应语义与句级时间，不为改写过的词伪造逐词精度。中文工程`project.json`设`language: zh-CN`、`direction: ltr`，替换`captions`；完整翻译`cover.title/accent`、所有`scenes[].title/accent/subtitle`、`items[].label`、`photos[].label`，以及自定义`CustomGraphic.tsx`、其他源代码和图像中所有可见文字。检查视频原始画面内嵌字；需遮盖/替换时不能遮住人物。logo、品牌、数字等按语义和用户要求处理。

突破边界starter可用以下工具复制独立中文草稿并检查JSON文本字段；它不翻译内容，AI须自行填写译稿：

```text
python <skill>/scripts/chinese_variant.py extract --project <源语言工程> --out <工作目录>/visual-source.json
# AI参照visual-source.json将每个字段值翻译为中文，键保持不变，保存为visual-zh.json；同时翻译字幕成zh.srt
python <skill>/scripts/chinese_variant.py create --project <源语言工程> --mapping <工作目录>/visual-zh.json --srt <工作目录>/zh.srt --font <中文字体文件> --destination <新中文工程目录>
```

若使用TTC字体，可指定`--font-index`。工具校验指定字段是否覆盖及字体字形，复制时排除依赖缓存/旧成片，写入新工程并标为draft。工具**不能判断翻译是否正确**，也无法发现源码、图片、视频内嵌文字；这些仍要由AI逐一检查和处理。字段映射以项目版本为准，改动源工程后需重新提取。用户要求特殊例外时人工适配。

为中文工程引入可合法使用、覆盖实际中文与符号的完整字体，写入`public/assets/fonts`并在`project.json`中指定；禁止使用附带的仅阿文Alexandria字体或本次示例的极小字库。运行字体覆盖检查，范围包含字幕、封面和所有图形文字，不只是字幕。中文与源语言句子长度不同，要在各自画面调整换行、字号、布局、阅读方向，不得改变事实逻辑；如果只有部分内容可翻译要明示未完成。

按[共享依赖规则](shared-workspace.md)复用兼容依赖或在未链接的工程中独立安装；分别执行`npm run check`、`audit_project.py`，按各自配置在预览中检查并导出MP4和封面。保留两份配置、字幕、字体、素材清单和原音轨。独立工程的引用必须相对自身`public`，不得依赖另一台机器路径。默认都是外语原声，中文是文字翻译版。
