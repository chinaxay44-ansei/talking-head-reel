# 分享与安装

本包可供Codex、Claude Code或能执行Python/Node的其他agent阅读使用。它不依赖本机用户名、盘符、原素材目录或已安装的其他Skill。

## Codex

将整个`talking-head-reel`文件夹复制到用户自己的Codex skills目录（通常`~/.codex/skills/`，或`CODEX_HOME/skills`）。保留SKILL.md及其子目录，必要时开启新聊天让Skill被重新发现。调用：

```text
使用 $talking-head-reel，按这个数字人视频制作突破边界风格包装，输出原文版和中文翻译版。
```

## Claude Code / 其他agent

Claude Code 放入个人skills目录 `~/.claude/skills/talking-head-reel`（Windows 为 `%USERPROFILE%/.claude/skills/talking-head-reel`），新开对话后自动识别；其他agent放入其支持的skills目录，或直接指示agent读取SKILL.md并按其流程执行。不假设Claude具备内置生图；可用本包RunningHub客户端。命令中的`<skill>`是本文件父目录，不是原作者C盘路径。

一次环境准备：Python3.10+、Node20.19+（starter engines还支持22.13+/24+）、npm、FFmpeg/ffprobe；`python -m pip install -r <skill>/scripts/requirements.txt`。准备工程后优先按[共享依赖规则](shared-workspace.md)复用兼容环境；未链接时可在项目里`npm ci`安装锁定版本。首次Remotion导出需要下载其匹配浏览器，缓存/渲染临时文件选工作盘。

通过环境变量设置`GROQ_API_KEY`和`DEEPGRAM_API_KEY`。字幕识别优先使用Groq，失败或未配置时尝试Deepgram。RunningHub和Pixabay分别使用`RUNNINGHUB_API_KEY`、`PIXABAY_API_KEY`。仓库不包含API Key；不要将密钥提交到公开仓库。

## 包的内容

- SKILL.md、styles及references：通用流程、风格目录、突破边界视觉规格、双语交付、API恢复和实测边界。
- assets/starter：可运行Remotion模板、完整阿语字体及本次透明3D示例图。
- assets/premium-finance 与 styles/premium-finance：高级财经风Remotion模板、参考截图、中文字体、信息卡配图与演示案例。
- assets/case-study：原成片源码快照与素材选择记录，完整口播/实拍未附。
- scripts：视频音频提取、Groq/Deepgram字幕识别、项目准备、字体/输入检查、审查、素材获取、字幕导入、RunningHub恢复客户端。
- tests：无需Key/付费服务的单元测试。

安装文件应是小型可分享包；用户视频、生成结果和交付成片留在独立工程；依赖和缓存可按共享规则放在工作盘。把Skill单独搬到新目录后执行doctor/prepare与npm ci，以此验证迁移，不链接原工程node_modules。
