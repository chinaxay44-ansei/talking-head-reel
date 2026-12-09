# 本次案例与实测边界

2026-12-09，本聊天完成阿语财经口播及全中文文字版，1080×1920、30fps、1068帧、35.6秒。视觉参考来自motiontemplates/all模板15“突破边界”，本次重新编写React/Remotion竖屏布局。无须运行原Canvas模板或MotionGit服务。

`assets/case-study/src`保留实际交付源码；`assets/case-study/README.md`说明哪些媒体未附。它是核对动效和排版的已完成实例，不是直接换文字即可套所有新片的引擎。新片使用`assets/starter`并按语义制作。

实际素材：8张Pixabay真实照片、4段实拍、Mixkit的3个音效，3个Google Noto动态Emoji；蓝色盆与金币幼苗由内置image_gen生成1254²透明PNG。封面为真人截帧+代码排版；中文文字版保留阿语原声。

## 经历的具体问题

| 问题 | 实际修正 | 迁移规则 |
|---|---|---|
| 非空素材目录使create-video退出 | 单独建新工程 | 起始工程拷贝到不存在的新目录，不覆写工作区 |
| 头像圈里有留白 | 按源片比例计算图像高宽和裁切偏移 | 可调focus，检查圆头像下巴和嘴部 |
| 口播字卡被真人z-index盖住 | 明确background<scene<presenter<full-title<captions层级 | 所有新全屏字卡抽帧 |
| 储蓄+资产−负债重复计入 | 先展示留存，再资产−负债 | 按语义检查图形公式 |
| 照片padding挤占布局 | border-box | 标题/标签占位按外尺寸计算 |
| 中文长句把“财务”拆行 | 主动语意换行，pre-line | 每种语言独立换行和字体覆盖校验 |
| Windows curl证书连接错误/编码异常 | Python标准库HTTPS，UTF-8输出 | 不依赖curl/固定系统代码页 |
| 生图SUCCESS后结果域名TLS失败 | 最初真实DNS+正确SNI取回，后来cos.accelerate Range请求验证一致 | 稳定客户端用同桶accelerate回退，禁止硬编码当时IP |
| 💰 Lottie 404 | 索引不含1f4b0，使用存在的🤑等 | 先查索引并验证文件，不删成功资源 |

## API测试证据范围

- RunningHub文生路径`rhart-image-g-2/text-to-image`，原测试任务2130603486147440642返回SUCCESS，1254² PNG，费用字段`thirdPartyConsumeMoney=0.015`。普通结果是RGB，**不是透明图**。
- `rhart-image-g-2/image-to-image`来自本机能力目录，真实编辑调用本次未跑。
- `background:"transparent"`来自其他agent的报告，**本次未做付费Alpha实测**。客户端可以透传并强制校验实际Alpha；不可写“已验证必定透明”。RGBA只有当Alpha<255且主体仍可见才算有效透明资产。
- cos.accelerate最初对原任务取64字节返回206。封装时又使用本包独立客户端，原URL失败后自动回退并完整下载1,991,967字节PNG，SHA256为`5e547d90d6b96f83a53d3c3c5dc9510ba3fa3f84d39575743308dcc8917bb829`，与原图一致；未发起新生成。
- 旧结果链接约24小时过期，复用断点时若过期应报告“链接过期/需服务端重新取链接”，不得自动重新付费生图。
- 已交付成片经过全片解码、关键帧视觉检查、音频对齐/重复轨检查；不把未做的完整人工听审写成已完成。
