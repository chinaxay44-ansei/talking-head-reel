# 已执行验证

## 2026-12-11 人物节奏与Emoji规则更新

通用规则新增：全屏/小头像每个连续稳定区间严格>5秒（扣入场转场），每种Emoji每条视频只有一个展示窗口。旧v2样片的短全屏段及重复Emoji不再是合格默认例子，本次只更新skill和模板，没有重新导出历史MP4。

53项Python离线测试通过，包含5秒边界、18帧转场扣除、相邻同模式合并、时间线缺口与短片尾、Emoji identity/文件哈希去重。突破边界starter另通过8项运行时正反例和TypeScript检查；财经starter有独立PackagingPlan.ts和渲染前校验。测试未调用收费API、未下载模型。静态/runtime检查不能代替最终成片的连续画面检查。

日期：2026-12-09，Windows / Node24.11.1 / Python3.14 / FFmpeg8.1.2。以下为真实执行结果，不等于所有操作系统和第三方模型永久可用。

## 通用入口与双语改造验证

- 通用Skill及原突破边界兼容入口均通过结构校验；总入口只将突破边界列为已实现，其他风格需先建立，未做第二种风格实测。
- 40项离线测试通过，包括中文项目配置复制、逐字段映射缺漏/过期拒绝、超时字幕拒绝，及原有37项测试。
- 用真实口播视频创建的示例工程，结合示例中文翻译与本机中文字体创建独立中文草稿；确认源工程未改、草稿为zh-CN/ltr，TypeScript检查通过。示例草稿借用已有依赖作测试，并非已完成或已导出的双语成片；其他平台和完整双版本视觉听审尚未执行。

## 自动与真实服务检查

- Skill结构校验通过；脚本compileall通过。
- 37项离线单元测试通过，含4项字幕识别处理测试：微小时戳回退、严重回退拒绝、空结果拒绝、Deepgram响应解析；其余涵盖生成恢复、素材、字幕、字体和项目审查。
- 两段阿语视频使用封装脚本真实调用Groq成功，并自动识别Arabic；故意使用无效Groq Key时，脚本收到401并真实切换Deepgram成功。三个SRT用字幕解析器检查通过，第二段原始SRT还用于创建独立草稿验证接口衔接。原始字幕均需执行agent另行语义校正；上述测试不声称已校正或完成新成片。
- 本机Python urllib连接Groq失败，但curl正常；封装脚本使用curl。实测发现个别Groq词时间回退0.06秒，已处理小幅回退并确保字幕组之间不重叠。长期网络、不同语种及其他操作系统尚未逐一实测。
- 使用本包独立RunningHub客户端复用已有成功任务下载，未提交新生成；原URL失败后自动走cos.accelerate，完整PNG1,991,967字节，1254×1254，SHA256与原图完全一致。再次运行复用本地已验证文件。
- 透明参数只支持请求透传+真实文件验收，本次没有新增付费Alpha生成或编辑调用；不声称未测试接口已确认支持。
- 官方Noto 🤑 Lottie真实下载/复用成功；💰不存在时明确退出，显式指定备用🤑后恢复，不删除已有有效素材。

## 独立新目录前向测试

独立agent只读Skill与原始视频/SRT，未读原工程源码来推断实现：

1. 在新目录运行doctor和prepare，保留35.6秒/13句原SRT与输入哈希。
2. `npm ci`真实安装339个包，有独立node_modules，没有链接旧工程；首次下载131MB匹配的Remotion Chromium，下载位于项目所在工作盘。
3. 严格TypeScript检查通过；原草稿第90帧成功渲染。
4. 仅改project.json并复制已有公开本地素材，验证全屏、头像转场、RTL对比、真实照片/视频、GIF、增长阶梯、动态撕边共6帧。
5. 实际导出0–120帧的小范围测试片：121帧、约4.053秒、540×960、30fps、H.264+AAC，完整ffmpeg解码零错误。该片仅为半尺寸测试，最终正式导出仍1080×1920。
6. audit正确拒绝未完成草稿及素材不足，没有把草稿误标可交付。
7. 发现prepare空标题仍画白条，已修为非空才绘制；新目录重新TypeScript/渲染并目视确认空条消失。全屏实拍层也改为仅头像场景挂载，避免遮脸。

此测试没有完成一条新话题的完整定制成片、付费生图或完整听审。内容语义、头像焦点、跨语言版式和最终素材可见性仍按SOP人工检查。

## 可复测命令

在Skill目录运行：

```text
python -m unittest discover -s tests -p "test_*.py" -v
python scripts/doctor.py --workdir <new-work-directory>
python scripts/transcribe_video.py --video <talk.mp4> --out <new-work-directory>/asr
# agent语义校正原始SRT后，执行以下命令
python scripts/prepare_project.py --video <talk.mp4> --srt <captions.srt> --destination <nonexistent-project-directory> --language ar
```

在新工程运行 `npm ci`、`npm run check`、`node scripts/render.mjs review --frame=90`。无API Key也可以完成这些本地验证。跨macOS/Linux的代码路径已按相对文件/标准库/平台无关Node写法处理，尚未在这两种系统实机验收。
