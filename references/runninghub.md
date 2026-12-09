# RunningHub 图片调用与恢复

本 Skill 自带 `scripts/runninghub_image.py`，不依赖其他已安装 Skill、原作者目录、Shell、curl、固定代理端口或特定盘符。Python 3.10+；仅图片文件验证需要 Pillow：`python -m pip install Pillow`。HTTP 传输由 Python 标准库完成，保持系统证书验证。

## 一次付费任务，一个持久目录

在当前制作工作目录设置 `RUNNINGHUB_API_KEY` 环境变量，不把 Key 写进 Skill、工程或日志。先把完整提示词保存为 UTF-8 `prompt.txt`。脚本所在路径用安装后的实际 Skill 路径，以下命令在项目目录执行：

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/seed-01 --prompt-file prompt.txt --aspect-ratio 1:1 --resolution 1k
```

默认文生图：`https://www.runninghub.ai/openapi/v2/rhart-image-g-2/text-to-image`。提交只发送一次生成 POST，随后自动查询并下载。`--submit-only` 仅提交；`--max-wait 180` 限制一次等待时间；停止后用原目录继续：

```text
python <skill>/scripts/runninghub_image.py resume --workdir jobs/seed-01
python <skill>/scripts/runninghub_image.py download --workdir jobs/seed-01
```

`resume` 仅查询既有 taskId；`download` 仅使用已保存的最终响应和图片 URL，不需要 API Key。重复 `submit` 且输入相同，只返回已存 taskId，不重复创建图片。故意生成新图或改提示词时用新目录。

提交前先原子写入 `state.json` 的 `submitting` 状态及输入 SHA-256。提交网络超时、响应无 taskId 或响应解析失败会标为 `ambiguous` 并停止，绝不自动重发生成。需从 RunningHub 任务记录取回 taskId，再执行：

```text
python <skill>/scripts/runninghub_image.py resume --workdir jobs/seed-01 --task-id EXISTING_TASK_ID
```

没有 taskId 且无法判断是否已接单时，应保留状态并报告，不能循环创建付费任务。已有目录中的 taskId 不可换成另一任务；`.runninghub.lock` 阻止同时使用同一目录。若进程强杀遗留锁，确认原进程已停止后才删除这个锁文件。

## 图像编辑

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/edit-01 --mode edit --image source.png --prompt-file edit-prompt.txt --resolution 1k
```

真实编辑端点是 `rhart-image-g-2/image-to-image`，不是 `/edit`。参数为 `imageUrls` 数组，允许 1–10 张；脚本将小于等于 30 MiB 的本地 PNG/JPEG/WebP转为 Data URI，也接受公开 HTTPS 图像 URL。所需上传授权以当前用户请求为准。

## 透明背景：请求与验收分开

`--background transparent` 将 `background:"transparent"` 原样传给当前端点；该参数**不在本次参考接口参数表中，尚未在本 Skill 的付费实测里确认有效**。透明与否以实际像素检查为准，不以 HTTP 成功、PNG 扩展名或 RGBA 四通道判断。

需要透明贴纸时一起使用 `--require-alpha`：

```text
python <skill>/scripts/runninghub_image.py submit --workdir jobs/cutout-01 --prompt-file cutout-prompt.txt --background transparent --require-alpha
```

验收必须图片同时真实含 alpha<255 的透明像素和 alpha>0 的可见像素，并肉眼确认主体完整与背景透明符合意图。脚本返回 `alphaRange`、`hasTransparentPixels` 和 `hasVisiblePixels`，完全透明空图也不能通过。若只获得不透明图片或透明空图，退出 `ALPHA_REQUIRED`，将原返回文件保存为 `rejected-image-0.png/jpg/webp` 及相应 JSON 验证记录，供人工检查；不保留伪成品 `.partial`，重试同一 URL 直接报告已拒收，不再重复下载。保留原任务，不自动重生成，不擅自对库存图抠图。透明参数的证据只能从本次实际返回的图像得出。

## 下载回退与验证

1. 原结果 HTTPS URL，每条路线最多两次下载尝试。
2. 如原域名为 `<bucket>.cos.<region>.myqcloud.com`，只替换成相同 bucket 的 `<bucket>.cos.accelerate.myqcloud.com`，对象路径和查询参数原样保留；最多两次尝试。该路线已对先前生成图片取回文件头验证，但不同 bucket 可能未开通加速，签名也可能绑定主机，因此不能保证所有任务都可用。
3. 使用 `.partial` 写入；拒绝 HTML/JSON 假图、超大文件和无法完整解码的图片。验证格式、尺寸、透明性、SHA-256 后原子改名为 `image-0.png/jpg/webp`。下载失败保留 taskId 与最终响应；稍后重试 `download`，不重新生成。

使用当前环境代理设置；确有需要可传 `--proxy http://HOST:PORT`，不假定代理存在。不要关闭 TLS 校验、写死旧 IP 或大范围修改网络设置。查询网络错误最多连续三次，等待超时退出可恢复。结果链接有时效，成功后尽快下载；链接过期时先 `resume --refresh` 查询同一任务以更新保存的响应，不能假定替换域名能恢复过期签名。刷新只查询已有任务，是否能获得新链接取决于提供方。

每个 job 保存：`request.json`、`state.json`、`submit-response.json`、`last-query.json`、`final-response.json`、`image-0.json`、图片文件。Key 不落盘；最终响应可能含短期图片签名，分享 Skill 时不包含任何实际 job 目录。费用使用响应 `usage` 原样记录，不从耗时或输出尺寸猜价格。

## 验证范围

本 Skill 脚本有离线模拟测试，覆盖提交歧义不重试、同目录重入不重复提交、查询中断恢复、加速 URL 保留签名、损坏图片拒收、RGBA 全不透明拒收、下载无需 Key、同目录并发锁。

本次真实历史结果：普通文生图成功，1254×1254 RGB PNG；接口返回费用 ¥0.015。编辑、透明参数的真实生成效果未以本脚本再次付费验证。网络回退测试使用已有图片，不额外生成。

官方参考：
- [RunningHub API 文档](https://www.runninghub.ai/zh-cn/call-api/api-detail/2046514150500524033)
- [腾讯云 COS 全球加速域名](https://cloud.tencent.com/document/product/436/38866)
