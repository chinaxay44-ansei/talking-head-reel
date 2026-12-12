import React, { useMemo } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";
import { C, prog, useLocale } from "./theme";
import type { Box, PresenterMode, Project, SceneSpec } from "./types";
import { Vignette, WordCaption, cameraScale, gradeFilter, planCamera, runsWhere } from "./fx/reelfx";

type State = { x: number; y: number; w: number; h: number; r: number; o: number; border: number; glow: number };

export const DEFAULT_BOX: Record<"card" | "circle", Box> = {
  card: { x: 40, y: 470, w: 500, h: 860 },
  circle: { x: 110, y: 290, w: 260, h: 260 },
};

const FULL: State = { x: 0, y: 0, w: 1080, h: 1920, r: 0, o: 1, border: 0, glow: 0 };

function target(mode: PresenterMode, box: Box | undefined, prev: State): State {
  if (mode === "full") return FULL;
  if (mode === "none") return { ...prev, o: 0 };
  const b = box ?? DEFAULT_BOX[mode];
  if (mode === "circle") {
    const size = Math.min(b.w, b.h);
    return { x: b.x, y: b.y, w: size, h: size, r: size / 2, o: 1, border: 5, glow: 0 };
  }
  return { x: b.x, y: b.y, w: b.w, h: b.h, r: 24, o: 1, border: 2.5, glow: 1 };
}

const mix = (a: State, b: State, k: number): State => {
  const m = (x: number, y: number) => x + (y - x) * k;
  return { x: m(a.x, b.x), y: m(a.y, b.y), w: m(a.w, b.w), h: m(a.h, b.h), r: m(a.r, b.r), o: m(a.o, b.o), border: m(a.border, b.border), glow: m(a.glow, b.glow) };
};

const sceneAt = (p: Project, frame: number): SceneSpec | undefined =>
  p.scenes.find((s) => frame >= Math.round(s.start * p.fps) && frame < Math.round(s.end * p.fps));

/** Shrink to the circle over 16 frames; cut directly back to full screen. */
export function presenterState(p: Project, frame: number): State {
  const boundaries = [...new Set([0, ...p.scenes.flatMap((s) => [Math.round(s.start * p.fps), Math.round(s.end * p.fps)])])]
    .filter((b) => b <= frame)
    .sort((a, b) => a - b);
  let from = FULL;
  let goal = FULL;
  let since = 0;
  let key = "full";
  for (const b of boundaries) {
    const s = sceneAt(p, b);
    const mode = s?.presenter ?? "full";
    const box = s?.presenterBox;
    const effective = box ?? (mode === "circle" ? DEFAULT_BOX.circle : DEFAULT_BOX.card);
    const k = mode === "full" ? "full" : `${mode}:${effective.x},${effective.y},${Math.min(effective.w,effective.h)}`;
    if (k === key) continue;
    const current = mix(from, goal, prog(b, since, 16));
    let next = target(mode, box, current);
    let start = current;
    if (current.o < 0.02 && next.o > 0) start = { ...next, x: next.x + next.w * 0.04, y: next.y + next.h * 0.04, w: next.w * 0.92, h: next.h * 0.92, o: 0 };
    from = mode === "full" ? next : start;
    goal = next;
    since = b;
    key = k;
  }
  return mix(from, goal, prog(frame, since, 16));
}

export const Presenter: React.FC = () => {
  const frame = useCurrentFrame();
  const { project: p } = useLocale();
  const s = presenterState(p, frame);
  const { sourceWidth: sw, sourceHeight: sh, faceX, faceY, camera } = p.speaker;
  // Punch-in shots are planned over stable full-screen frames, cued by source-language sentence starts
  // so every locale gets the identical camera.
  const shots = useMemo(() => {
    const total = Math.ceil(p.durationSeconds * p.fps);
    const cues = (p.locales[p.sourceLocale] ?? Object.values(p.locales)[0])?.captions ?? [];
    return planCamera({
      fps: p.fps,
      fullRuns: runsWhere(total, (f) => presenterState(p, f).w >= 1079.5),
      cueMs: cues.map((c) => c.startMs),
      camera,
    });
  }, [p, camera]);
  const fullness = Math.max(0, Math.min(1, (s.w - 260) / (1080 - 260)));
  const zoom = 1 + (cameraScale(shots, frame, camera) - 1) * fullness;
  const scale = Math.max(s.w / sw, s.h / sh);
  const vw = sw * scale;
  const vh = sh * scale;
  const clampN = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const left = clampN(s.w / 2 - faceX * vw, s.w - vw, 0);
  const top = clampN(s.h * 0.42 - faceY * vh, s.h - vh, 0);
  return (
    <div
      data-presenter="continuous"
      style={{
        position: "absolute",
        zIndex: 20,
        left: s.x,
        top: s.y,
        width: s.w,
        height: s.h,
        borderRadius: s.r,
        overflow: "hidden",
        opacity: s.o,
        boxSizing: "border-box",
        border: s.border > 0.1 ? `${s.border}px solid rgba(255,255,255,${0.55 + 0.4 * (s.border > 4 ? 1 : 0)})` : "none",
        boxShadow: `0 0 ${26 * s.glow}px rgba(220,232,255,${0.42 * s.glow}), 0 24px 70px rgba(0,0,0,${0.7 * Math.min(1, s.border)})`,
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          // Zoom around the face so it stays put inside the safe zone.
          transformOrigin: `${left + faceX * vw}px ${top + faceY * vh}px`,
        }}
      >
        <Video
          name="Continuous presenter (original voice)"
          src={staticFile(p.speaker.src)}
          objectFit="fill"
          style={{ position: "absolute", left, top, width: vw, height: vh, filter: gradeFilter(camera) }}
        />
      </div>
      <Vignette camera={camera} amount={fullness} />
    </div>
  );
};

/** Dark cinematic backdrop: heavily blurred presenter + grid + vignette + slow light drift. */
export const Backdrop: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const { project: p } = useLocale();
  const drift = frame / durationInFrames;
  return (
    <AbsoluteFill style={{ background: C.void, overflow: "hidden" }}>
      <Video
        name="Backdrop blur (muted)"
        src={staticFile(p.speaker.src)}
        muted
        objectFit="cover"
        style={{
          position: "absolute",
          inset: -120,
          width: 1320,
          height: 2160,
          filter: "blur(46px) brightness(0.36) saturate(0.55)",
          transform: `scale(${1.08 + drift * 0.06})`,
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(180deg,rgba(6,8,11,.82) 0%,rgba(6,8,11,.45) 30%,rgba(6,8,11,.55) 70%,rgba(6,8,11,.92) 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          opacity: 0.07,
          backgroundImage:
            "repeating-linear-gradient(0deg,#fff 0 1px,transparent 1px 78px),repeating-linear-gradient(90deg,#fff 0 1px,transparent 1px 78px)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 700px at ${30 + drift * 40}% ${18 + drift * 10}%,rgba(120,150,220,.14),transparent 70%)`,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(130% 90% at 50% 45%,transparent 55%,rgba(0,0,0,.75) 100%)" }} />
    </AbsoluteFill>
  );
};

// 8-direction dark outline + soft halo: readable over bright shirts/walls as well as the dark backdrop.
const OUTLINE = [
  ...[[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, 2], [2, -2], [-2, -2]].map(([x, y]) => `${x}px ${y}px 0 rgba(0,0,0,.92)`),
  "0 4px 10px rgba(0,0,0,.8)",
  "0 0 26px rgba(0,0,0,.55)",
].join(", ");

export const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { l, dir, locale, project: p } = useLocale();
  const ms = (frame / fps) * 1000;
  const c = l.captions.find((x) => ms >= x.startMs && ms < x.endMs);
  if (!c) return null;
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 60,
        left: 100,
        right: 150,
        top: 1400,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <WordCaption
        caption={c}
        timeMs={ms}
        fps={fps}
        dir={dir}
        lang={locale}
        speech={p.speech}
        look={{
          fontFamily: l.body.family,
          fontSize: dir === "rtl" ? 60 : 66,
          fontWeight: 800,
          color: C.text,
          upcoming: "rgba(238,241,245,.62)",
          accent: C.cream,
          textShadow: OUTLINE,
          lineHeight: 1.36,
          maxWidth: 830,
        }}
      />
    </div>
  );
};
