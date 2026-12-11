# 突破边界

此风格只在用户指定“突破边界”时启用。视觉规格读[风格规则](../../references/style.md)，制作与验收读[原风格SOP](../../references/workflow.md)，案例读[案例说明](../../references/case-study.md)，工程配置读[Starter接口](../../references/starter.md)。

先遵守[所有风格共同包装要求](../../references/common-packaging-rules.md)：大字少层级、适量Emoji、全屏口播与左上圆头像交替、每30秒图片/实拍数量及来源限制同样适用。旧案例/草稿不具备的部分需补齐，不能以白纸或破框风格为理由省略。

人物每段稳定布局严格>5秒；纸框、图片和文字可以在同一布局下多次变化，不能让每个破框动效触发人物全屏/头像往返。Emoji按identity每条视频只出现一次，新增scene不能重用已出现图案。

该风格使用包内`assets/starter`和`assets/case-study`；它们是突破边界风格专属，不是新风格的默认模板。`scripts/prepare_project.py`和`audit_project.py`适用于该starter。输出规格、暖白纸面、钴蓝大字、朱红划线、真人/数字人持续可见、素材密度和纸框撕边按上述风格文件执行。字体不覆盖所用文案时提供完整字体并打包进工程。

先按总入口完成视频ASR和AI校正。原语言草稿：

```text
python <skill>/scripts/prepare_project.py --video <视频> --srt <校正后源语言字幕.srt> --destination <源语言工程目录> --language <语言代码> [--font <源语言字体>]
```

完成原语言分镜及包装后，参照[双语工程具体流程](../../references/bilingual.md)建立独立中文工程，翻译所有可见文字，保留原声，对两份工程分别审查与导出。源语言、中文语言版本都默认需要；旧SOP中如有“按需翻译”或仅单版交付的描述，以总入口和双语流程为准。
