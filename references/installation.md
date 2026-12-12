# 安装

- **Codex**：把整个 `talking-head-reel` 文件夹放到 `~/.codex/skills/`，新开对话后用 `$talking-head-reel` 调用。
- **Claude Code / 其他 agent**：放到该工具的 skills 目录，或直接让 agent 读取 `SKILL.md`。文档里的 `<skill>` 指本文件夹路径。

环境：Python 3.10+、Node 20.19+、npm、FFmpeg/ffprobe；`python -m pip install -r <skill>/scripts/requirements.txt`。工程里 `npm ci` 安装锁定版本的 Remotion（或按[共享依赖](shared-workspace.md)链接）。首次渲染会下载 Remotion 用的浏览器。

Key 全部用环境变量：`GROQ_API_KEY`、`DEEPGRAM_API_KEY`、`RUNNINGHUB_API_KEY`、`PIXABAY_API_KEY`。

## 目录

- `SKILL.md`、`references/`：流程与共同规则。
- `styles/`：各风格的规则、参考图和字体。
- `assets/starter`（突破边界）、`assets/premium-finance`（高级财经风）、`assets/collage-starter`（拼贴风）：Remotion 模板；`assets/case-study`：突破边界案例源码；`assets/finance-starter`：高级财经风旧版模板。
- `scripts/`：识别、准备工程、素材、生图、审美对比等工具。
