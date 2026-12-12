# 破框风完成案例（源码参考）

这是一条 35.6 秒阿语财经口播及其中文版的真实源码，用来参考动效和排版写法，比如 Growth、Balance 等场景。新视频请用 `assets/starter` 和 `scripts/prepare_project.py`。

- 真人视频、成片和大型实拍没有附带。`stock-sources.json` 和 `sfx-sources.json` 记录了当时选用的素材。
- 这里有几处写死的案例约束，不要直接搬到新片：
  - 中文字体只是约 110 个字的子集；
  - `Locale.tsx` 里为某一句翻译拼接了词序。
