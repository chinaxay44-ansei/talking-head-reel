# 口播视频风格包装 Skill

给 AI 编程助手（Claude Code、Codex 等）用的口播视频包装 Skill：**你只需要提供一条口播视频并说出风格名**，AI 会自动识别字幕、校正语病、找素材、做 Remotion 动画，最后导出成片、字幕、封面和可再次编辑的工程。

- 默认只交付**原语言版**一条竖屏 MP4（1080×1920），字幕和画面文字与口播同语言。
- 需要中文翻译版时明确告诉 AI。翻译版共用原声，不做配音。
- 每一版都带 SRT 字幕、封面图、素材来源清单和可编辑的 Remotion 工程。

## 支持的风格

| 风格名（对 AI 说这个即可） | 视觉特点 |
|---|---|
| **突破边界** / Break Boundaries | 暖白纸面、钴蓝大字、朱红划线、动态撕边，人物左上角圆形头像 |
| **高级财经风** / 财经风 / 小Lin说风格 / Premium Finance | 深色电影感底、银色金属标题、发光信息卡、传导链、面积图/柱状图、实拍横条 |
| **拼贴风** / 拼贴剪纸 / Collage Cutout | 复古报纸、撕纸边、半调图像和独立的大幅剪贴主体 |

风格目录与各自规则见 [styles/index.md](styles/index.md)。

## 所有风格共同遵守的包装前提

无论哪种风格，成片都按以下规则制作（完整条文见 [SKILL.md](SKILL.md)）：

1. **字大、层级少、注解少**：像 Instagram 爆款包装一样一眼读完，不堆小标题和小字注解。
2. **三类包装自由叠加**：全屏口播、贴纸/图片/实拍素材、Remotion 动画（逻辑与数据），可以互相叠加融合。
3. **说话必须见人**：口播说话时，画面里一定有真人——全屏，或缩成左上角圆形头像。每次布局稳定保持**严格超过5秒**（不含转场）；内容图表可以继续切换，片尾不足就不再切人物大小。
4. **动效卡字幕时间戳**：讲到哪里，哪里的元素就出现或高亮，动效丰富但优雅。
5. **素材密度**：每 30 秒至少 1 段实拍视频（最好 2 段）、至少 5 张图片。普通意象图用素材网，需要定制或抠图的直接 AI 生成透明底图。
6. **素材来源只用 Mixkit 和 Pixabay**（图片、视频、音效），另加 Noto 官方 Emoji 和 RunningHub AI 生成。
7. **使用相关且不重复的 Emoji 贴纸**：每种Emoji每条视频最多出现一次；换文件名或GIF/Lottie格式仍算同一图案。

8. **图片为本片重新准备**：按成片中实际出现的不同图片计数，示例工程图片最多20%，至少80%依据本次文案重新生成或从Pixabay/Mixkit新搜索。记录来源和使用时间。
9. **重要内容进入安全区**：1080×1920默认左右分别留100/150px、上下各留约14%（约270px）；以目标平台实际界面预览为准。全屏→头像可平滑缩小，头像→全屏直接硬切。

详细规则见[共同包装要求](references/common-packaging-rules.md)。

**三种风格都内置了：**
- 逐词点亮字幕，SRT 里用 `**词**` 标重点词。
- 全屏口播的推近切镜头和调色。
- 背景音乐，说话时自动压低。
- 图片带 Ken Burns 缓推。

实现集中在各模板的 `src/fx/reelfx.tsx`。打磨时可以用 `scripts/visual_review.py` 生成联系表，和参考图并排比较。

## 快速上手（5 步）

### 1. 准备环境（只需一次）

| 依赖 | 版本 | 检查命令 |
|---|---|---|
| Python | 3.10+ | `python --version` |
| Node.js + npm | 20.19+（或 22.13+ / 24+） | `node --version` |
| FFmpeg + ffprobe | 任意近期版本，需在 PATH 中 | `ffmpeg -version` |

Windows 可用 `winget install Gyan.FFmpeg` 安装 FFmpeg。

### 2. 安装 Skill

**Claude Code**：克隆到个人 skills 目录，文件夹名保持 `talking-head-reel`：

```powershell
git clone https://github.com/chinaxay44-ansei/talking-head-reel.git "$HOME/.claude/skills/talking-head-reel"
```

**Codex**：

```powershell
git clone https://github.com/chinaxay44-ansei/talking-head-reel.git "$HOME/.codex/skills/talking-head-reel"
```

再安装 Python 依赖（路径换成你克隆到的位置）：

```powershell
python -m pip install -r "$HOME/.claude/skills/talking-head-reel/scripts/requirements.txt"
```

安装后新开一个对话，让 Skill 被识别。其他能执行 Python/Node 的 AI 助手，可以直接让它读取本仓库的 `SKILL.md` 并照做。

### 3. 配置 API Key

AI 先读本机环境变量。读不到时，会在对话里向你要 Key，并且只对当次命令生效。Key **不要写进任何文件，也不要提交到仓库**。

设置环境变量的 PowerShell 示例（只对当前终端生效）：

```powershell
$env:GROQ_API_KEY = '你的 Groq Key'          # 字幕识别（优先）
$env:DEEPGRAM_API_KEY = '你的 Deepgram Key'  # 字幕识别（Groq 失败时备用）
$env:PIXABAY_API_KEY = '你的 Pixabay Key'    # 搜索图片/视频素材
$env:RUNNINGHUB_API_KEY = '你的 RunningHub Key'  # AI 生成图片（含透明底）
```

想长期生效，可用 `[Environment]::SetEnvironmentVariable('GROQ_API_KEY','你的Key','User')` 写入用户环境变量后重开终端。

| Key | 申请地址 | 用途 | 必需？ |
|---|---|---|---|
| `GROQ_API_KEY` | console.groq.com | Whisper Large V3 字幕识别 | 与 Deepgram 至少一个 |
| `DEEPGRAM_API_KEY` | console.deepgram.com | Nova-3 字幕识别备用 | 与 Groq 至少一个 |
| `PIXABAY_API_KEY` | pixabay.com/api/docs | 图片/实拍视频搜索 | 推荐 |
| `RUNNINGHUB_API_KEY` | runninghub.cn | AI 生成配图、透明底贴纸 | 推荐 |

用户自带字幕时可以不配识别 Key；Mixkit 不需要 Key。

### 4. 对 AI 说出需求

把视频放在空间充裕的盘（如 D/E 盘），然后在对话里说：

> 使用 talking-head-reel，把 `E:\videos\talk.mp4` 做成**高级财经风**。

> 用突破边界风格包装这个口播视频：`D:\clips\intro.mp4`。

> 用拼贴风包装 `D:\clips\talk.mp4`，另外加做一个中文翻译版。

如果没说风格，AI 会先问你。如果说的风格不在目录里，AI 会说明还没建立，不会随便套用。

### 5. 等待并验收

AI 会依次完成以下步骤，中途可能请你确认分镜：

1. **字幕识别**：Groq → Deepgram 自动切换，生成带时间戳的初稿；
2. **AI 校正**：通读全文修正错字和语病，另存校正版 SRT；
3. **分镜**：按语义规划每段的人物状态、动画、素材和音效；
4. **素材**：Pixabay/Mixkit 搜图搜视频，难找的用 RunningHub 生成，再加 Noto Emoji 贴纸；
5. **制作与审查**：搭建 Remotion 工程，抽帧检查文字、裁切、字体覆盖与声音，并和风格参考对比打磨；
6. **导出**：MP4、SRT、封面和工程目录。成片命名 `<原视频名>_包装后.mp4`，封面 `<原视频名>_包装后_封面.jpg`。

## 交付内容

```text
<你的工程目录>/
├── out/                    # <原视频名>_包装后.mp4 与 _封面.jpg（同名不覆盖，自动 -v2、-v3）
├── project.json            # 时间线、文字、素材配置（改这里即可二次修改）
├── public/assets/
│   ├── input/              # 口播视频与 SRT
│   ├── stock/ generated/ emoji/ sfx/   # 素材，各带 sources.json 来源记录
│   └── fonts/              # 字体及其许可证
└── src/                    # Remotion 源码
```

### 自己修改后重新导出

改完 `project.json` 里的文字或时间后，在工程目录运行：

```powershell
npm ci
```

```powershell
npm run dev
```

`npm run dev` 打开 Remotion Studio 实时预览。确认后导出：

```powershell
npm run render
```

```powershell
npm run cover
```

也可以直接让 AI 改，比如“把第二段标题改短一点”“15 秒处换一段实拍”。

## 手动命令参考

一般不需要手动执行，AI 会自己调用。以下供排查或单独使用，`<skill>` 指本仓库目录。

```powershell
python <skill>/scripts/doctor.py --workdir E:/reel-work
```

检查依赖和工作目录是否可写。

```powershell
python <skill>/scripts/transcribe_video.py --video E:/videos/talk.mp4 --out E:/reel-work/asr
```

只做字幕识别（可加 `--language ar` 指定语言）。

```powershell
python <skill>/scripts/media_assets.py pixabay-search --query "office work" --kind video --out E:/reel-work/candidates/office.json
```

搜索 Pixabay 素材候选。

```powershell
python <skill>/scripts/media_assets.py noto --emoji "🤑" --format gif --out E:/reel-work/public/assets/emoji/money.gif
```

下载 Noto 动态 Emoji。

```powershell
python <skill>/scripts/runninghub_image.py submit --workdir E:/reel-work/jobs/coin --prompt-file prompt.txt --background transparent --require-alpha
```

AI 生成透明底贴纸。

各风格的建工程命令：

- 突破边界：`scripts/prepare_project.py`，见 [references/starter.md](references/starter.md)。
- 高级财经风：`scripts/premium_finance.py init / add-locale / audit`，见 [styles/premium-finance/STYLE.md](styles/premium-finance/STYLE.md)。
- 拼贴风：复制 `assets/collage-starter`，见 [styles/collage/STYLE.md](styles/collage/STYLE.md)。

## 常见问题

**识别很慢或失败？** 先确认 Key 已在当前终端设置（`echo $env:GROQ_API_KEY`）。Groq 失败会自动换 Deepgram；两者都失败时 AI 会报告具体错误，不会下载本地模型。

**首次导出卡住很久？** Remotion 首次运行会下载自带浏览器，之后会快很多。较长的视频导出可能需要几分钟。

**C 盘空间不够？** 把工程建在 D/E 盘即可。导出缓存放在工程内 `.cache/`，也可以设置 `REEL_TEMP_DIR` 指到其他盘。

**能要中文版吗？** 可以，明确说要即可。中文版保留原声，只翻译字幕和画面文字，不配音。

**能加新风格吗？** 可以。和 AI 一起设计并确认视觉规则后，在 `styles/<slug>/STYLE.md` 建立风格文件并登记到 [styles/index.md](styles/index.md)。新风格同样要遵守上面的共同包装前提。

## 仓库结构

| 路径 | 内容 |
|---|---|
| [SKILL.md](SKILL.md) | AI 读取的总入口：必要输入、共同包装前提、通用工作流 |
| [styles/](styles/) | 风格目录；每个风格的规则、参考图、字体和示例素材 |
| [references/](references/) | 工作流、字幕识别、素材、RunningHub、安装等通用说明 |
| `assets/starter/`、`assets/premium-finance/`、`assets/collage-starter/` | 三种风格的 Remotion 工程模板（锁定 Remotion 4.0.549） |
| `scripts/` | 字幕识别、建工程、审查、素材下载、Emoji、AI 生图等工具 |
| `tests/` | 不需要 Key 和付费服务的单元测试 |

运行测试：

```powershell
python -m unittest discover -s tests -p "test_*.py"
```

仓库不包含原始口播视频、模型权重、API Key 或 `node_modules`。
