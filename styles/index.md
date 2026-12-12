# 可选风格目录

| 用户可说的风格名 | 风格文件 | 状态 |
|---|---|---|
| 突破边界 / Break Boundaries | [突破边界](break-boundaries/STYLE.md) | 已实现；包含独立Remotion骨架与案例参考 |
| 高级财经风 / 财经风 / 小Lin说风格 / Premium Finance | [高级财经风](premium-finance/STYLE.md) | 已实现；独立Remotion模板 `assets/premium-finance`，单工程多语言，已用阿语口播完成阿语版+中文版演示渲染 |
| 拼贴风 / 拼贴剪纸 / Collage Cutout | [拼贴风](collage/STYLE.md) | 实验；提供 `assets/collage-starter` 可编辑骨架，需按新视频重新创作；样片待审美确认 |

2026-12-11共同规则优先：全屏/左上圆头像每段稳定>5秒，Emoji每种每条成片只出现一次；具体见[共同要求](../references/common-packaging-rules.md)。财经风同时提供[阿语/中文帧同步模板](premium-finance/FRAME-STARTER.md)，模板间的配置结构不同，按对应入口使用。

当用户后续与AI共同设计并确认其他风格时，为每个风格建立`styles/<slug>/STYLE.md`并在本表登记名称、别名、状态；记录画面规则、参考、工程资产路径、与通用流程的差异和该风格的验证方式。所有风格（含新风格）都必须满足 [SKILL.md](../SKILL.md) 中“所有风格必须遵守的包装前提”：字大层级少、三类包装叠加、说话必须见人（全屏或左上角圆形头像）、动效卡字幕时间戳、每30秒≥1段视频与≥5张图、素材只用 Mixkit/Pixabay（加 Noto Emoji 与 RunningHub）、多用 Emoji 贴纸。新风格只复用符合要求的通用脚本和模块，**不继承突破边界的配色、布局或动效**。未经设计和验证的风格不要标为已实现。
