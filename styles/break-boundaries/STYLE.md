# 突破边界

此风格只在用户指定“突破边界”时启用。视觉规格读[风格规则](../../references/style.md)，制作与验收读[原风格SOP](../../references/workflow.md)，案例读[案例说明](../../references/case-study.md)，工程配置读[Starter接口](../../references/starter.md)。

该风格使用包内`assets/starter`和`assets/case-study`；它们是突破边界风格专属，不是新风格的默认模板。`scripts/prepare_project.py`和`audit_project.py`适用于该starter。输出规格、暖白纸面、钴蓝大字、朱红划线、真人/数字人持续可见、素材密度和纸框撕边按上述风格文件执行。字体不覆盖所用文案时提供完整字体并打包进工程。

先按总入口完成视频ASR和AI校正。原语言草稿：

```text
python <skill>/scripts/prepare_project.py --video <视频> --srt <校正后源语言字幕.srt> --destination <源语言工程目录> --language <语言代码> [--font <源语言字体>]
```

完成原语言分镜及包装后，参照[双语工程具体流程](../../references/bilingual.md)建立独立中文工程，翻译所有可见文字，保留原声，对两份工程分别审查与导出。源语言、中文语言版本都默认需要；旧SOP中如有“按需翻译”或仅单版交付的描述，以总入口和双语流程为准。
