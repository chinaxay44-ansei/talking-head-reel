# 素材、Emoji 与字幕工具

这些工具随 Skill 提供，路径相对 Skill 根目录。Python 3.10+；图片验证需要 `Pillow`，音视频检查需要 `ffprobe` 在 PATH。未安装时明确报缺依赖，不把未检查文件当作有效素材。默认输出及缓存留在调用者选择的输出目录，无 C 盘、代理、原工程路径依赖；HTTPS 使用系统/环境代理且保持证书校验。

## 真实图片与视频

所有风格的图片、真实视频及音效素材网站限 Pixabay / Mixkit；Noto 是独立的官方 Emoji 贴纸来源，必要字体与AI生成资产另按对应流程处理。普通意象先搜索并目视筛选，精准定制和需要透明物体的图片直接AI生成，不默认找图后抠图。素材密度及Emoji必需项见[共同包装要求](common-packaging-rules.md)。先用适当语种检索，查看候选缩略图/抽帧，按文案选图，禁止机械使用首条结果。Pixabay Key 由使用者在环境变量 `PIXABAY_API_KEY` 提供，不嵌入共享 Skill。

每条新片按实际展示的不同图片计数：示例工程图片最多`floor(N×0.2)`张，至少`ceil(N×0.8)`张须根据本片文案新生成或新搜索。记录每张图的来源类别、身份、文件哈希和画面时间窗；重命名、裁切或重新下载同一示例图仍为复用。用户提供的其他图片计入总数，但不自动算作新生成/新搜索。详情与验收边界见[共同包装要求](common-packaging-rules.md)。

```sh
python scripts/media_assets.py pixabay-search --query "saving coins" --kind photo --out work/candidates/saving.json
python scripts/media_assets.py pixabay-search --query "financial planning" --kind video --out work/candidates/budget.json
python scripts/media_assets.py download --url "SELECTED_HTTPS_ASSET_URL" --out work/public/assets/stock/saving.jpg --source-page "SELECTED_PIXABAY_PAGE" --provider Pixabay --query "saving coins" --author "SELECTED_AUTHOR"
python scripts/media_assets.py inspect --file work/public/assets/stock/saving.jpg
```

上述 URL/author 是使用候选数据替换的参数标记，不能原样执行。Mixkit 没有假设存在搜索 API：先查官方网站素材页，再将该页提供的真实下载 URL 交给 `download`，`--provider Mixkit`，保留 `--source-page`。禁止将登录页/HTML 误命名成媒体。

`pixabay-search` 将照片/实拍视频分开返回候选；默认每次12条，缓存24小时，可用 `--refresh` 或 `--cache-dir`。缓存文件身份不含 Key，也不写完整 API 请求 URL。搜索结果不是质量判断：检查是否 AI 图、主体是否贴合、视频是否真实实拍、宽高与时长是否够用。瞬时网络或 429/5xx 最多3次有界重试，404/认证等错误不反复重试。

`download` 流式写同目录 `.partial`，完成后解码或 ffprobe 检查、计算 SHA256，再原子改名。错误时清理自己的 `.partial`，保留已有成品。已有文件仅在来源和 SHA256 收据一致且再次解码成功时复用；否则选择新文件名或明确传 `--overwrite`。默认上限300MB，可用 `--max-mb` 调整。

同目录 `sources.json` 默认记录文件、provider、pageURL、sourceURL、query、author、SHA256、尺寸、动画帧数/音视频时长等；支持 `--manifest` 指定收据文件。传入 URL 的 Key 字段会脱敏。manifest 使用短期 `.lock` 防止并发丢记录，若进程崩溃，确认没有同一 manifest 的活跃进程后才清理该锁。不同工人尽量分目录下载，由主 Agent 汇总 manifest。

`inspect` 输出技术事实，不能代替肉眼挑素材。PNG/RGBA 不等于透明底，只有 `hasTransparentPixels: true` 才实际存在 Alpha<255 像素。GIF 用逐帧透明度检查；Lottie 检查结构、尺寸、帧率、时长。视频/音频通过 ffprobe，不把“文件存在”当作可用。

## Noto 动态 Emoji

先为本片建立Emoji已用清单（规范化codepoint/identity、来源文件、唯一start/end区间），再按语义选图。同一个Emoji在一条成片中最多出现一次，不在不同场景重复挂载；GIF/Lottie/静态版本与重命名仍是同一个图案。选择替代Emoji后也要查重，不能全部回退为同一个🤑。正常动画循环只允许发生在这一个连续展示窗口内，见[共同要求](common-packaging-rules.md)。

先读 [官方动画索引](https://googlefonts.github.io/noto-emoji-animation/data/api.json)，真实结构为 `icons[].codepoint`；不是每个普通 Unicode Emoji 都有动画。工具自动读取并缓存这个索引（24小时），再请求 Google 官方 CDN。

```sh
python scripts/media_assets.py noto --codepoint 1f911 --format gif --out work/public/assets/emoji/money-face.gif
python scripts/media_assets.py noto --emoji "🤑" --format lottie --out work/public/assets/emoji/money-face.json
python scripts/media_assets.py noto --codepoint 1f4b0 --fallback 1f911 --format gif --out work/public/assets/emoji/money-mood.gif
```

实测 💰 (`1f4b0`) 不在官方动画索引中，其 Lottie URL 为404；🤑 (`1f911`) 的 GIF/Lottie 均可用。不要把“部分 Emoji 不存在”写成全部 Noto 无法访问。未给 `--fallback` 时，缺失将明确非零退出，不静默删成功文件；只有调用者明确选择的备用 codepoint 才尝试替换，结果报告 `requestedCodepoint` / `selectedCodepoint` / `fallbackUsed`。`--fallback` 可重复。支持 FE0F 变体正规化，保留 ZWJ 序列，不逐字符拆毁组合 Emoji。

GIF 用 Remotion 帧同步动画组件，例如 `@remotion/gif`，不要用自由播放时钟的普通 `<img>` 作为动画。Lottie 需相同 Remotion 版本的 `@remotion/lottie`；缺包时用已验证 GIF 备选，不伪装 JSON 已播放。保留本地文件，渲染时不依赖远端 CDN。

## 字幕与翻译

```sh
python scripts/captions.py import-srt --input input/talk.srt --out work/captions.json
python scripts/captions.py validate --input work/captions.json --duration-ms 35600
```

输出 `{captions: Caption[], sourceSha256, timingBasis}`；每条有 `text/startMs/endMs/timestampMs:null/confidence:null`。保留原句、换行、原始句边界，不生成词级精度或置信度。支持 BOM、CRLF 与毫秒逗号/点。文本编码默认 `utf-8-sig`，明确其他编码可用 `--encoding`；不自动猜测乱码。

默认验证时间正序、不重叠、0<=start<end、非空文本、非法控制符/替换符，以及可选的媒体时长。`validate --allow-overlap` 仅用于已确认需要重叠的字幕；导入器默认拒绝重叠源SRT以促使先复核。重复台词列为 `repeatedTextForReview`，不擅自删除。再次导入相同文本可以复用；不同内容拒绝覆盖，选择新版本或 `--overwrite`。

阿语不拆字符，不把单字母放到独立 inline-block，渲染设 `dir="rtl" lang="ar"` 并加载包含整套阿语字形的本地字体。中文设 `dir="ltr" lang="zh-CN"`。`parse_srt(text)` 可被其他脚本 import，返回标准 `Caption[]`。

按手机阅读需要把长句人工分为2行，保留语意完整单词；中文避免把“财务”“净资产”等词拆开。双语翻译单独维护字幕 JSON 与画面词条。原句时间戳不因翻译或换行自动修改；没有逐词语音证据时，长句内分页只能标为人工估时并抽听复核。翻译版核对所有标题、卡片、图表标签、评论关键词、封面，不止字幕。

## 已执行的验证与边界

离线 mock 测试见 `tests/test_media.py`：404不留伪文件、HTML200不覆盖旧素材、断点复用与来源hash、Key不进缓存、Noto索引及显式备用、变体与ZWJ、BOM多行阿语、重复句与越界等。使用 `python -m unittest discover -s tests -p test_media.py`。

索引/GIF/Lottie 实测只证明这些对应素材可下载，不保证其他 Emoji、其他机器网络或永久URL始终可用。遇到缺失按上述有界恢复路径，保存已成功素材，并向主 Agent报告具体缺口。
