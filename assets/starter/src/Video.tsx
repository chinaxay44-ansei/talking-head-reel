import React, { useEffect, useMemo, useState } from "react";
import {
  AbsoluteFill,
  Freeze,
  Sequence,
  staticFile,
  useCurrentFrame,
  useDelayRender,
  useVideoConfig,
} from "remotion";
import { Audio, Video } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { Paper, enter, palette } from "./Design";
import { Scene } from "./Scene";
import { assetPath, mediaPaths, validateProject } from "./types";
import type { Project } from "./types";
import {
  musicVolume,
  voiceSpans,
  Vignette,
  WordCaption,
  cameraScale,
  gradeFilter,
  planCamera,
  runsWhere,
} from "./fx/reelfx";

export const AssetsReady: React.FC<{
  project: Project;
  children: React.ReactNode;
}> = ({ project, children }) => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() =>
    delayRender("Checking local media and fonts"),
  );
  useEffect(() => {
    let cancelled = false;
    async function ready() {
      validateProject(project);
      await Promise.all(
        mediaPaths(project).map(async (src) => {
          const response = await fetch(staticFile(assetPath(src)), {
            method: "HEAD",
          });
          if (!response.ok)
            throw new Error(
              `Missing public media: ${src}. Import it or update project.json; do not render placeholders.`,
            );
        }),
      );
      if (project.font.src)
        await loadFont({
          family: project.font.family,
          url: staticFile(project.font.src),
          weight: project.font.weight ?? "400 900",
        });
      if (!cancelled) continueRender(handle);
    }
    ready().catch((error) => {
      if (!cancelled) cancelRender(error);
    });
    return () => {
      cancelled = true;
    };
  }, [project, handle, continueRender, cancelRender]);
  return <>{children}</>;
};

function avatarAmount(frame: number, p: Project): number {
  const boundaries = [
    ...new Set([
      0,
      ...p.scenes.flatMap((s) => [
        Math.round(s.start * p.fps),
        Math.round(s.end * p.fps),
      ]),
    ]),
  ].sort((a, b) => a - b);
  let from = 0,
    target = 0,
    last = 0;
  for (const at of boundaries) {
    if (at > frame) break;
    const mode =
      p.scenes.find(
        (s) =>
          at >= Math.round(s.start * p.fps) && at < Math.round(s.end * p.fps),
      )?.presenter ?? "full";
    const next = mode === "avatar" ? 1 : 0;
    if (next !== target) {
      from = next === 0 ? 0 : from + (target - from) * enter(at, last, 18);
      last = at;
      target = next;
    }
  }
  return from + (target - from) * enter(frame, last, 18);
}

export const Presenter: React.FC<{ project: Project }> = ({ project: p }) => {
  const f = useCurrentFrame(),
    amount = avatarAmount(f, p);
  const a = p.speaker.avatar ?? {},
    size = a.size ?? 260;
  const camera = p.speaker.camera;
  // Punch-in shots are planned only over stable full-screen frames (amount == 0).
  const shots = useMemo(() => {
    const total = Math.ceil(p.durationSeconds * p.fps);
    return planCamera({
      fps: p.fps,
      fullRuns: runsWhere(total, (frame) => avatarAmount(frame, p) < 0.001),
      cueMs: p.captions.map((c) => c.startMs),
      camera,
    });
  }, [p, camera]);
  const zoom = 1 + (cameraScale(shots, f, camera) - 1) * (1 - amount);
  const cw = 1080 + (size - 1080) * amount,
    ch = 1920 + (size - 1920) * amount;
  const ratio = p.speaker.sourceWidth / p.speaker.sourceHeight;
  const vw = Math.max(cw, ch * ratio),
    vh = vw / ratio;
  const faceX = a.focusX ?? 0.5,
    faceY = a.focusY ?? 0.35;
  const focusX = 0.5 + (faceX - 0.5) * amount,
    focusY = 0.5 + (faceY - 0.5) * amount;
  const left = (cw - vw) * focusX,
    top = (ch - vh) * focusY;
  return (
    <div
      data-presenter="always-visible"
      style={{
        position: "absolute",
        zIndex: 20,
        left: (a.x ?? 110) * amount,
        top: (a.y ?? 290) * amount,
        width: cw,
        height: ch,
        overflow: "hidden",
        borderRadius: (size / 2) * amount,
        border: `${5 * amount}px solid #fff`,
        boxSizing: "border-box",
        boxShadow: amount > 0.5 ? "0 12px 32px #10151035" : "none",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transform: `scale(${zoom})`,
          // Zoom around the face so it never drifts out of the safe zone.
          transformOrigin: `${left + faceX * vw}px ${top + faceY * vh}px`,
        }}
      >
        <Video
          name="Continuous presenter"
          src={staticFile(p.speaker.src)}
          muted={Boolean(p.speaker.voiceSrc)}
          objectFit="fill"
          style={{
            position: "absolute",
            left,
            top,
            width: vw,
            height: vh,
            filter: gradeFilter(camera),
          }}
        />
      </div>
      <Vignette camera={camera} amount={1 - amount} />
    </div>
  );
};

const Captions: React.FC<{ project: Project }> = ({ project: p }) => {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig(),
    time = (f / fps) * 1000;
  const caption = p.captions.find((c) => time >= c.startMs && time < c.endMs);
  if (!caption) return null;
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 40,
        left: 100,
        right: 150,
        bottom: 290,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <WordCaption
        caption={caption}
        timeMs={time}
        fps={fps}
        dir={p.direction}
        lang={p.language}
        speech={p.speech}
        look={{
          fontFamily: p.font.family,
          fontSize: 66,
          fontWeight: 800,
          color: "#ffffff",
          upcoming: "#ffffff6b",
          accent: "#ff6a4d",
          pill: palette.blue,
          pillText: "#ffffff",
          panel: palette.ink,
          lineHeight: 1.5,
          maxWidth: 830,
        }}
      />
    </div>
  );
};

const MusicBed: React.FC<{ project: Project }> = ({ project: p }) => {
  const spans = useMemo(() => voiceSpans(p.speech, p.captions), [p]);
  if (!p.music) return null;
  const m = p.music;
  const total = Math.ceil(p.durationSeconds * p.fps);
  return (
    <Audio
      name="Music bed (constant low level)"
      src={staticFile(m.src)}
      loop={m.loop ?? true}
      trimBefore={m.trimBefore ? Math.round(m.trimBefore * p.fps) : undefined}
      volume={(f) => musicVolume(f, p.fps, total, spans, m)}
    />
  );
};

export const Reel: React.FC<{ project: Project }> = ({ project: p }) => (
  <AssetsReady project={p}>
    <AbsoluteFill style={{ fontFamily: p.font.family, color: palette.ink }}>
      <Paper breaks={p.paperBreaks ?? []} />
      {p.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          name={scene.id}
          from={Math.round(scene.start * p.fps)}
          durationInFrames={Math.max(
            1,
            Math.round(scene.end * p.fps) - Math.round(scene.start * p.fps),
          )}
        >
          <Scene scene={scene} project={p} />
        </Sequence>
      ))}
      <Presenter project={p} />
      <Captions project={p} />
      {p.speaker.voiceSrc && (
        <Audio
          name="Single source voice"
          src={staticFile(p.speaker.voiceSrc)}
        />
      )}
      <MusicBed project={p} />
      {(p.sounds ?? []).map((sound, i) => (
        <Sequence
          key={i}
          name={`Accent ${i + 1}`}
          from={Math.round(sound.start * p.fps)}
        >
          <Audio src={staticFile(sound.src)} volume={sound.volume} />
        </Sequence>
      ))}
    </AbsoluteFill>
  </AssetsReady>
);

export const Cover: React.FC<{ project: Project }> = ({ project: p }) => (
  <AssetsReady project={p}>
    <AbsoluteFill
      style={{ fontFamily: p.font.family, background: palette.paper }}
    >
      <Freeze
        frame={Math.min(
          Math.ceil(p.durationSeconds * p.fps) - 1,
          Math.max(0, Math.round((p.cover.frameSeconds ?? 1) * p.fps)),
        )}
      >
        <Video
          name="Presenter cover frame"
          src={staticFile(p.speaker.src)}
          muted
          objectFit="cover"
          style={{ width: "100%", height: "100%" }}
        />
      </Freeze>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(0deg,#111310bf,transparent 70%)",
        }}
      />
      <div
        dir={p.direction}
        lang={p.language}
        style={{
          position: "absolute",
          left: 44,
          right: 44,
          bottom: 215,
          background: palette.paper,
          padding: "42px 30px 58px",
          rotate: "-3deg",
          boxShadow: "15px 17px 0 #2462ea",
          borderRadius: 14,
          textAlign: "center",
          fontWeight: 900,
          whiteSpace: "pre-line",
        }}
      >
        <div style={{ fontSize: 102, lineHeight: 1.4 }}>{p.cover.title}</div>
        {p.cover.accent && (
          <div
            style={{
              fontSize: 150,
              lineHeight: 1.35,
              color: palette.blue,
              marginTop: 26,
            }}
          >
            {p.cover.accent}
          </div>
        )}
      </div>
    </AbsoluteFill>
  </AssetsReady>
);
