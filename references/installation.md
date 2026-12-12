# 安装

- **Codex**：把整个 `talking-head-reel` 文件夹放到 `~/.codex/skills/`，新开对话后用 `$talking-head-reel` 调用。
- **Claude Code / 其他 agent**：放到该工具的 skills 目录，或直接让 agent 读取 `SKILL.md`。文档里的 `<skill>` 指本文件夹路径。

环境：Python 3.10+、Node 20.19+、npm、FFmpeg/ffprobe；`python -m pip install -r <skill>/scripts/requirements.txt`。工程里 `npm ci` 安装锁定版本的 Remotion（或按[共享依赖](shared-workspace.md)链接）。首次渲染会下载 Remotion 用的浏览器。

## API Key

| 环境变量 | 用途 |
|---|---|
| `GROQ_API_KEY` | 字幕识别（优先使用） |
| `DEEPGRAM_API_KEY` | 字幕识别（Groq 失败时备用） |
| `RUNNINGHUB_API_KEY` | AI 生成图片 |
| `PIXABAY_API_KEY` | 搜索图片和视频素材 |

Key 只有两个来源：

1. **本机环境变量**：先读这里。脚本会直接读取上面这些变量。
2. **用户在对话里给出**：环境变量里没有时，向用户要。拿到后只对当次命令设置，比如 PowerShell 的 `$env:GROQ_API_KEY='…'`，或 bash 的 `GROQ_API_KEY=… python …`。
   - 用户想长期保存时，用 `[Environment]::SetEnvironmentVariable('GROQ_API_KEY','…','User')` 写入用户环境变量，重开终端后生效。

Key 不能写进脚本、文档或工程文件。

## 目录

- `SKILL.md`、`references/`：流程与共同规则。
- `styles/`：各风格的规则、参考图和字体。
- `assets/starter`（突破边界）、`assets/premium-finance`（高级财经风）、`assets/collage-starter`（拼贴风）：Remotion 模板；`assets/case-study`：突破边界案例源码；`assets/finance-starter`：高级财经风旧版模板。
- `scripts/`：识别、准备工程、素材、生图、审美对比等工具。
