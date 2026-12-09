# 口播视频风格包装 Skill

这是一个可供 Codex 等 AI 编程助手使用的口播视频包装 Skill。提供已有的真人或数字人口播视频，并指定风格，即可由 AI 识别、校正和翻译字幕，结合文案制作动画和素材包装。

外语口播默认交付原文文字版与中文文字翻译版各一条视频、相应字幕和封面，以及可编辑工程。两版默认保留原始口播声音；中文版本是文字翻译，不自动更换配音。

## 支持的风格

- **突破边界**：暖白纸面、钴蓝文字、朱红划线与动态撕边。
- **高级财经风**：对标知识类财经解说的深色电影感包装——银色金属标题+英文副题、发光信息卡、传导链、面积图/柱状图、实拍横条，人物在全屏/圆窗/发光卡之间切换。

风格目录见 [styles/index.md](styles/index.md)。新的风格可以在确认视觉规则与模板后加入目录；不要把现有风格的视觉要求应用到所有风格。

## 安装与使用

将仓库克隆到 Codex 的 skills 目录，文件夹名保持为 `talking-head-reel`：

```bash
git clone https://github.com/chinaxay44-ansei/talking-head-reel.git ~/.codex/skills/talking-head-reel
```

在新的 Codex 聊天中提供视频，并说明使用的风格，例如：

> 使用 $talking-head-reel，为这个口播视频制作突破边界风格，输出原文版和中文翻译版。

也可以让其他支持执行 Python、Node 和 FFmpeg 的 AI 助手读取 [SKILL.md](SKILL.md)，并按其中工作流处理。更完整的依赖和安装说明见 [references/installation.md](references/installation.md)。

## 字幕识别

识别优先使用 Groq Whisper Large V3，失败时尝试 Deepgram Nova-3。执行前请在本机设置自己的 API Key；示例为 PowerShell：

```powershell
$env:GROQ_API_KEY = '你的 Groq API Key'
$env:DEEPGRAM_API_KEY = '你的 Deepgram API Key'
```

它们可单独配置；如果 Groq 未配置或调用失败，会尝试 Deepgram。Key 仅对当前终端会话生效。脚本不下载本地识别或翻译模型。API 可能涉及免费额度、限额或费用，具体以服务商账户为准。

识别输出是待校正的初稿；AI 需要通读并修正语病，再制作与检查两种语言的成片。详见 [字幕识别与校正](references/transcription.md) 和 [双语工程流程](references/bilingual.md)。

## 验证与边界

```bash
python -m unittest discover -s tests -p 'test_*.py' -v
```

已验证的环境及范围见 [验证记录](references/validation.md)。高级财经风的参考截图、中英文字体（得意黑、Noto Sans SC，均为 OFL）、信息卡配图和演示字幕/封面放在 `styles/premium-finance/` 下，可直接使用。仓库不包含原始口播视频、模型权重、API Key 或 `node_modules`。
