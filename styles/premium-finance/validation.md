# 高级财经风：验证记录

## 环境

Windows 11、Node 24.11、Python 3.14、FFmpeg（winget）、Remotion 4.0.549（`npm ci` 使用模板自带 lock）。

## 演示案例

校正后的阿语字幕、中文字幕、两版封面和素材来源在 [case-study/](case-study/)，分镜脚本见 [example-storyboard.py](example-storyboard.py)。

- 输入：35.6s、1080×1934、25fps 阿语真人口播（主题：高薪≠财富，结尾评论引导）。
- ASR：Groq whisper-large-v3 一次成功，检测为 Arabic；AI 按上下文校正错字（如 رطبك→راتبك、عصوك→أصولك、الحقيتيونة→الحقيقية），按语义分为16条，长句手动断成两行。CTA 关键词 ASR 听为“ثروتك”，按语义与已有人工修订稿取“ثروة”，在交付说明中注明。
- 中文：AI 逐句翻译，保留“可能”等语气。
- 素材：RunningHub 8 张黑底商业静物（每张返回费用 0.015），Pixabay 2 段实拍（存钱罐投币、看盘写字），音效由 `premium_finance.py sfx` 合成。
- 分镜：8个场景，覆盖全部8种 kind 中的 7 种（hook/stack/lineChart×2/chain/footage/barChart/cta）；`pair` 与 footage 内的双卡共用实现。人物隐藏 10.8s / 35.6s。

## 已执行

- `python -m unittest discover -s tests -p "test_*.py"`：48 项通过（新增 `test_premium_finance.py` 7 项：合法工程、缺译文/TODO、图表说明可选、字形缺失、场景重叠与卡片时间越界、缺媒体与路径逃逸、Localized 字段枚举、音效确定性）。
- `premium_finance.py audit`：0 error、0 warning；阿语与中文三种字体（标题/正文/拉丁副题）字形全覆盖。
- `tsc --noEmit` 通过。
- 两种语言用 `review.mjs` 抽帧目视检查，修正过：标题与卡片字号偏小、卡片标题换行（加入自动缩放）、阿语注释压到相邻柱、阿语标题下伸部压住英文副题、场景切换中间“闪黑”（改为8帧真交叉溶解）、封面标题因从第0帧入场而不显示（封面使用 settled 标题）。
- 成片：两条 MP4 均为 1080×1920、30fps、35.6s、H.264+AAC；`ffmpeg -f null` 完整解码无错误；平均响度与源一致（-12.5 dB），只有一条原声。源人声峰值已达 -0.2 dBFS，首版音效导致3个采样削波，已降低音效音量后重新导出并复查。

## 未覆盖

- 未逐秒完整听审；只检查了峰值、响度与抽帧。
- 未在真实手机发布界面预览安全区。
- 英语、其他RTL语言与非 Alexandria 字体组合未实测。
