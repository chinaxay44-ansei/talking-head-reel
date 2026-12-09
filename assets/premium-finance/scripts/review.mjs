// Bundle once and render many review stills:
//   node scripts/review.mjs --locale=zh-CN --seconds=1,3.2,7.5   (or --frames=30,96)
//   node scripts/review.mjs --mids          (midpoint + 0.6s-after-start of every scene, all locales)
// Output: out/review/<locale>/<id>-<frame>.jpg and a contact sheet per locale (if Pillow-free: skipped).
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { readFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = JSON.parse(readFileSync(path.join(root, "project.json"), "utf8").replace(/^﻿/, ""));
const argv = process.argv.slice(2);
const opt = (n) => argv.find((x) => x.startsWith(`--${n}=`))?.split("=")[1];
const locales = opt("locale") ? [opt("locale")] : Object.keys(p.locales);
const total = Math.ceil(p.durationSeconds * p.fps);
let frames = [];
if (opt("frames")) frames = opt("frames").split(",").map(Number);
if (opt("seconds")) frames.push(...opt("seconds").split(",").map((s) => Math.round(Number(s) * p.fps)));
if (argv.includes("--mids") || frames.length === 0)
  for (const s of p.scenes) {
    frames.push(Math.round((s.start + 0.6) * p.fps), Math.round(((s.start + s.end) / 2) * p.fps), Math.round(s.end * p.fps) - 3);
  }
frames = [...new Set(frames.filter((f) => Number.isInteger(f) && f >= 0 && f < total))].sort((a, b) => a - b);
const serveUrl = await bundle({ entryPoint: path.join(root, "src", "index.ts"), publicDir: path.join(root, "public") });
for (const locale of locales) {
  const comp = await selectComposition({ serveUrl, id: `Reel-${locale}`, inputProps: { project: p, locale } });
  const dir = path.join(root, "out", "review", locale);
  mkdirSync(dir, { recursive: true });
  for (const frame of frames) {
    const scene = p.scenes.find((s) => frame >= s.start * p.fps && frame < s.end * p.fps)?.id ?? "gap";
    const output = path.join(dir, `${String(frame).padStart(4, "0")}-${scene}.jpg`);
    await renderStill({ composition: comp, serveUrl, output, frame, imageFormat: "jpeg", jpegQuality: 85, inputProps: { project: p, locale }, overwrite: true });
    console.log(output);
  }
}
