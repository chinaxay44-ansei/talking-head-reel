import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const temp = path.join(root, ".cache", "tmp");
mkdirSync(temp, { recursive: true });
const mode = process.argv[2] ?? "video";
const chinese = mode.endsWith("-zh");
const args = mode.startsWith("cover")
  ? [
      "still",
      chinese ? "CoverChinese" : "Cover",
      chinese ? "out/cover-zh-v1.jpg" : "out/cover-v1.jpg",
      "--image-format=jpeg",
    ]
  : [
      "render",
      chinese ? "WealthReelChinese" : "WealthReel",
      chinese ? "out/wealth-reel-zh-v1.mp4" : "out/wealth-reel-v1.mp4",
      "--codec=h264",
      "--crf=18",
      "--x264-preset=fast",
      "--concurrency=4",
    ];
const result = spawnSync(
  process.execPath,
  [
    path.join(root, "node_modules", "@remotion", "cli", "remotion-cli.js"),
    ...args,
  ],
  {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, TEMP: temp, TMP: temp },
  },
);
process.exit(result.status ?? 1);
