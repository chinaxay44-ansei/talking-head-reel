# 素材工具

素材来源：图片、实拍、音乐、音效只用 **Pixabay、Mixkit**，加上 AI 生成（[RunningHub](runninghub.md)）；贴纸用官方 Noto 动态 Emoji。工具在 `scripts/media_assets.py`，需要 Python 3.10+、Pillow、ffprobe。

## Pixabay 搜索与下载

```sh
python scripts/media_assets.py pixabay-search --query "saving coins" --kind photo --out work/candidates/saving.json
python scripts/media_assets.py pixabay-search --query "financial planning" --kind video --out work/candidates/budget.json
python scripts/media_assets.py download --url "<素材URL>" --out work/public/assets/stock/saving.jpg --source-page "<素材页>" --provider Pixabay --query "saving coins" --author "<作者>"
```

- Key 用 `PIXABAY_API_KEY`，获取方式见[安装](installation.md#api-key)。
- 看缩略图或抽帧再选，选和文案、和本片视觉风格都匹配的素材，不要直接用第一条结果。
- `download` 自动写入同目录 `sources.json`（来源、作者、哈希、尺寸、时长）。
- Mixkit 没有搜索 API：在网站上找到素材或音乐，把下载链接交给 `download`，`--provider Mixkit`。Pixabay Music 同理。
- `inspect --file <文件>` 查看尺寸、时长和是否真的有透明像素。

## Noto 动态 Emoji

```sh
python scripts/media_assets.py noto --codepoint 1f911 --format gif --out work/public/assets/emoji/money-face.gif
python scripts/media_assets.py noto --emoji "🤑" --format lottie --out work/public/assets/emoji/money-face.json
python scripts/media_assets.py noto --codepoint 1f4b0 --fallback 1f911 --format gif --out work/public/assets/emoji/money.gif
```

不是每个 Emoji 都有动画版（比如 💰 没有），缺的用 `--fallback` 换一个。GIF 用 `@remotion/gif` 播放，按帧同步。每种 Emoji 每条片只用一次，挑之前先查本片已用清单。

## 字幕导入

```sh
python scripts/captions.py import-srt --input corrected.srt --out work/captions.json
```

SRT 里的 `**词**` 会转成 `emphasis` 字段。准备工程的脚本会直接读取 SRT，一般不需要单独导入。
