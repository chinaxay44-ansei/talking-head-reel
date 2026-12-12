# 字幕识别与校正

```text
python <skill>/scripts/transcribe_video.py --video <视频文件> --out <工作目录>/asr [--language ar]
```

脚本提取音轨，先调用 Groq `whisper-large-v3`，失败时改用 Deepgram `nova-3`。不指定 `--language` 时自动检测语种。不要下载本地识别或翻译模型。Key 的获取方式见[安装](installation.md#api-key)：先读环境变量，没有就向用户要。

输出：

- `raw-subtitles.srt`、`raw-transcript.txt`：原始识别结果。
- `speech-timing.json`：逐词时间，准备工程时用 `--speech` 传入，驱动逐词字幕。
- `result.json`：识别服务、语种和词数。

## 校正

1. 通读全部识别内容，结合上下文修正错字、语病和断句，写成通顺自然的句子（不要求和发音逐字一致，不添加原文没有的事实）。
2. 按语义分句，每条最多两行：中文每行约18字以内，阿语/英语约34字符以内。时间沿用原始片段，保证单调、不重叠。
3. 每句用 `**词**` 标1–2个重点词（数字、结论、反差词）。解析时星号会去掉，写入 `emphasis`。
4. 保存为 `corrected.srt`（UTF-8）。

## 翻译（仅在用户要求时）

逐句翻译成 `zh.srt`，保持对应句子的时间，可适当意译和缩短，同样标重点词。译文版沿用同一份 `speech-timing.json`，逐词点亮按原声语速近似对齐。
