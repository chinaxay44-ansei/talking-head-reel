# 本机批量：共享依赖

本机共享依赖目录：`E:\Desktop\demo\剪辑开工\共享包装工程`（换机器或目录不存在时，正常在工程里 `npm ci`）。

新工程没有 node_modules 时链接兼容的共享依赖：

```powershell
python <skill>\scripts\link_shared_deps.py --project <工程目录> --shared-root 'E:\Desktop\demo\剪辑开工\共享包装工程'
```

脚本只链接 `package-lock.json` 完全一致的依赖；不一致时在工程里 `npm ci`。已链接的工程里不要再执行 `npm install` / `npm ci`，那会改动所有人共用的依赖。

每条视频一个独立工程目录（源码、配置、素材、输出都在里面）。识别、分镜、找素材可以并行；渲染默认一次一条，内存充足再加。
