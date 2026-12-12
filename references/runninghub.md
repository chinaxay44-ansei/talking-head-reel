# RunningHub 生图

`scripts/runninghub_image.py`，Key 用 `RUNNINGHUB_API_KEY`，获取方式见[安装](installation.md#api-key)。先把提示词存成 UTF-8 的 `prompt.txt`，每张图一个独立任务目录。

## 文生图

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/house-01 --prompt-file prompt.txt --aspect-ratio 1:1 --resolution 1k
```

提交后自动查询并下载到任务目录（`image-0.png` 等）。中断后用同一目录继续：

```text
python <skill>/scripts/runninghub_image.py resume --workdir jobs/house-01
python <skill>/scripts/runninghub_image.py download --workdir jobs/house-01
```

同一目录重复 `submit` 不会重复生成；要生成新图换一个目录。

## 图生图 / 编辑

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/edit-01 --mode edit --image source.png --prompt-file edit-prompt.txt --resolution 1k
```

## 透明底

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/cutout-01 --prompt-file cutout-prompt.txt --background transparent --require-alpha
```

`--require-alpha` 会检查返回图片是否真的有透明像素；没有时保存为 `rejected-image-*` 供查看。

## 提示词

先为本片写一条统一的风格描述，每张图只换主体，保证整片图片像一套。例如高级财经风：

```
<物件描述>. Ultra premium commercial product photograph, isolated on a pure black seamless background, low-key cinematic studio lighting with a warm golden rim light, rich metallic detail, no text, no logos, photorealistic.
```

图片里不要有文字（否则两种语言都要处理）。生成后可缩到约 900px 的 JPEG 放进工程。
