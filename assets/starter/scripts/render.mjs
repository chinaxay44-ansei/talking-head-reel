import { spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = JSON.parse(
  readFileSync(path.join(root, "project.json"), "utf8").replace(/^\uFEFF/, ""),
);
const argv = process.argv.slice(2),
  mode = argv[0] ?? "video";
if (!["video", "cover", "review"].includes(mode))
  throw new Error("Use video, cover, or review [--frame=N] [--allow-draft].");
if (
  p.status !== "ready" &&
  mode !== "review" &&
  !argv.includes("--allow-draft")
)
  throw new Error(
    "Project is draft. Finish semantic design and QA before setting status=ready. For explicit review only, pass --allow-draft.",
  );
if (typeof p.outputName !== "string" || !p.outputName.trim() || /[<>:"/\\|?*\u0000-\u001f]/u.test(p.outputName) || /[. ]$/.test(p.outputName))
  throw new Error("Invalid outputName.");
const temp = process.env.REEL_TEMP_DIR
  ? path.resolve(process.env.REEL_TEMP_DIR)
  : path.join(root, ".cache", "tmp");
mkdirSync(temp, { recursive: true });
const out = path.join(root, "out");
mkdirSync(out, { recursive: true });
const stem =
  mode === "cover"
    ? `${p.outputName}_封面`
    : mode === "review"
      ? `${p.outputName}-review`
      : `${p.outputName}`;
const ext = mode === "video" ? ".mp4" : ".jpg";
let output = path.join(out, stem + ext),
  n = 2;
while (existsSync(output)) output = path.join(out, `${stem}-v${n++}${ext}`);
const frameArg = argv.find((x) => x.startsWith("--frame="));
const frame = frameArg ? Number(frameArg.slice(8)) : 0;
if (
  !Number.isInteger(frame) ||
  frame < 0 ||
  frame >= Math.ceil(p.durationSeconds * p.fps)
)
  throw new Error("Review frame is outside the composition.");
const args =
  mode === "video"
    ? [
        "render",
        "Reel",
        output,
        "--codec=h264",
        "--crf=18",
        "--x264-preset=fast",
        "--concurrency=4",
      ]
    : [
        "still",
        mode === "cover" ? "Cover" : "Reel",
        output,
        "--image-format=jpeg",
        ...(mode === "review" ? [`--frame=${frame}`] : []),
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
if (result.error) throw result.error;
process.exit(result.status ?? 1);
