// node scripts/render.mjs video|cover|review [--locale=ar] [--frame=N] [--allow-draft]
// Renders every locale unless --locale is given. Never overwrites: adds -v2, -v3 ...
import { spawnSync } from "node:child_process";
import { readFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = JSON.parse(readFileSync(path.join(root, "project.json"), "utf8").replace(/^﻿/, ""));
const argv = process.argv.slice(2);
const mode = argv[0] ?? "video";
const opt = (name) => argv.find((x) => x.startsWith(`--${name}=`))?.split("=")[1];
if (!["video", "cover", "review"].includes(mode)) throw new Error("Use video, cover or review [--frame=N] [--locale=code].");
if (p.status !== "ready" && mode !== "review" && !argv.includes("--allow-draft"))
  throw new Error("Project is draft. Finish the storyboard and QA, then set status=ready (or pass --allow-draft for a test export).");
const locales = opt("locale") ? [opt("locale")] : Object.keys(p.locales);
for (const l of locales) if (!p.locales[l]) throw new Error(`Unknown locale ${l}`);
const temp = process.env.REEL_TEMP_DIR ? path.resolve(process.env.REEL_TEMP_DIR) : path.join(root, ".cache", "tmp");
mkdirSync(temp, { recursive: true });
const outDir = path.join(root, "out");
mkdirSync(outDir, { recursive: true });
const total = Math.ceil(p.durationSeconds * p.fps);
const frame = Number(opt("frame") ?? 0);
if (!Number.isInteger(frame) || frame < 0 || frame >= total) throw new Error("Review frame is outside the composition.");
const concurrency = Number(opt("concurrency") ?? 4);

for (const locale of locales) {
  const name = p.locales[locale].outputName;
  const stem = mode === "cover" ? `${name}-cover` : mode === "review" ? `${name}-f${frame}` : name;
  const ext = mode === "video" ? ".mp4" : ".jpg";
  let output = path.join(outDir, stem + ext);
  let n = 2;
  while (existsSync(output)) output = path.join(outDir, `${stem}-v${n++}${ext}`);
  const args =
    mode === "video"
      ? ["render", `Reel-${locale}`, output, "--codec=h264", "--crf=18", "--x264-preset=fast", `--concurrency=${concurrency}`, "--audio-codec=aac"]
      : ["still", mode === "cover" ? `Cover-${locale}` : `Reel-${locale}`, output, "--image-format=jpeg", "--jpeg-quality=92", ...(mode === "review" ? [`--frame=${frame}`] : [])];
  const r = spawnSync(process.execPath, [path.join(root, "node_modules", "@remotion", "cli", "remotion-cli.js"), ...args], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, TEMP: temp, TMP: temp },
  });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
  console.log(`[${locale}] ${output}`);
}
