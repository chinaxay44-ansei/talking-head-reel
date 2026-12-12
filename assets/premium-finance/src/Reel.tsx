import React, { useEffect, useMemo, useState } from "react";
import { AbsoluteFill, Freeze, Sequence, staticFile, useDelayRender } from "remotion";
import { Audio, Video } from "@remotion/media";
import { loadFont } from "@remotion/fonts";
import { Backdrop, Captions, Presenter } from "./Stage";
import { musicVolume, voiceSpans } from "./fx/reelfx";
import { CROSSFADE, Scene } from "./Scenes";
import { C, LocaleContext, TitleLockup, makeCtx } from "./theme";
import { mediaPaths, validateProject } from "./types";
import type { Project } from "./types";

export type ReelProps = { project: Project; locale: string };

const AssetsReady: React.FC<ReelProps & { children: React.ReactNode }> = ({ project, locale, children }) => {
  const { delayRender, continueRender, cancelRender } = useDelayRender();
  const [handle] = useState(() => delayRender("Checking local media and loading fonts"));
  useEffect(() => {
    let cancelled = false;
    (async () => {
      validateProject(project);
      await Promise.all(
        mediaPaths(project).map(async (src) => {
          const r = await fetch(staticFile(src), { method: "HEAD" });
          if (!r.ok) throw new Error(`Missing public media: ${src}`);
        }),
      );
      const l = project.locales[locale];
      const fonts = [project.latin, l.display, l.body];
      const seen = new Set<string>();
      for (const f of fonts) {
        const key = `${f.family}|${f.src}`;
        if (seen.has(key)) continue;
        seen.add(key);
        await loadFont({ family: f.family, url: staticFile(f.src), weight: f.weight ?? "100 900" });
      }
      if (!cancelled) continueRender(handle);
    })().catch((e) => {
      if (!cancelled) cancelRender(e);
    });
    return () => {
      cancelled = true;
    };
  }, [project, locale, handle, continueRender, cancelRender]);
  return <>{children}</>;
};

const MusicBed: React.FC<ReelProps> = ({ project: p }) => {
  // Ducking follows the source voice, so every locale gets the same mix.
  const spans = useMemo(
    () => voiceSpans(p.speech, (p.locales[p.sourceLocale] ?? Object.values(p.locales)[0])?.captions ?? []),
    [p],
  );
  if (!p.music) return null;
  const m = p.music;
  const total = Math.ceil(p.durationSeconds * p.fps);
  return (
    <Audio
      name="Music bed (auto-ducked)"
      src={staticFile(m.src)}
      loop={m.loop ?? true}
      trimBefore={m.trimBefore ? Math.round(m.trimBefore * p.fps) : undefined}
      volume={(f) => musicVolume(f, p.fps, total, spans, m)}
    />
  );
};

export const Reel: React.FC<ReelProps> = ({ project, locale }) => {
  const ctx = useMemo(() => makeCtx(project, locale), [project, locale]);
  return (
    <AssetsReady project={project} locale={locale}>
      <LocaleContext.Provider value={ctx}>
        <AbsoluteFill style={{ fontFamily: ctx.l.display.family, color: C.text, background: C.void }}>
          <Backdrop />
          <Presenter />
          {project.scenes.map((s) => (
            <Sequence
              key={s.id}
              name={`${s.id} · ${s.kind}`}
              from={Math.round(s.start * project.fps)}
              durationInFrames={Math.max(1, Math.round(s.end * project.fps) - Math.round(s.start * project.fps)) + CROSSFADE}
            >
              <Scene scene={s} />
            </Sequence>
          ))}
          <Captions />
          <MusicBed project={project} locale={locale} />
          {(project.sounds ?? []).map((s, i) => (
            <Sequence key={i} name={`sfx ${i + 1}`} from={Math.round(s.start * project.fps)} layout="none">
              <Audio src={staticFile(s.src)} volume={s.volume} />
            </Sequence>
          ))}
        </AbsoluteFill>
      </LocaleContext.Provider>
    </AssetsReady>
  );
};

/** Cover: presenter frame inside a glowing card, metallic headline, cream accent in a red dashed window. */
export const Cover: React.FC<ReelProps> = ({ project, locale }) => {
  const ctx = useMemo(() => makeCtx(project, locale), [project, locale]);
  const frame = Math.round(project.cover.frameSeconds * project.fps);
  const { t, l, dir } = ctx;
  const { sourceWidth: sw, sourceHeight: sh, faceX, faceY } = project.speaker;
  const bw = 820,
    bh = 1000;
  const scale = Math.max(bw / sw, bh / sh);
  const vw = sw * scale,
    vh = sh * scale;
  const left = Math.min(0, Math.max(bw - vw, bw / 2 - faceX * vw));
  const top = Math.min(0, Math.max(bh - vh, bh * 0.4 - faceY * vh));
  return (
    <AssetsReady project={project} locale={locale}>
      <LocaleContext.Provider value={ctx}>
        <AbsoluteFill style={{ fontFamily: l.display.family, background: C.void }}>
          <Freeze frame={frame}>
            <Backdrop />
            <div
              style={{
                position: "absolute",
                left: 130,
                top: 700,
                width: bw,
                height: bh,
                borderRadius: 28,
                overflow: "hidden",
                border: "3px solid rgba(255,255,255,.85)",
                boxShadow: "0 0 34px rgba(220,232,255,.45), 0 30px 90px rgba(0,0,0,.8)",
              }}
            >
              <Video src={staticFile(project.speaker.src)} muted objectFit="fill" style={{ position: "absolute", left, top, width: vw, height: vh }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,transparent 60%,rgba(6,8,11,.85))" }} />
            </div>
          </Freeze>
          <TitleLockup title={project.cover.title} kicker={project.cover.kicker} top={150} size={128} settled />
          {project.cover.accent && (
            <div
              dir={dir}
              style={{
                position: "absolute",
                left: 90,
                right: 90,
                top: 1520,
                padding: "26px 20px 32px",
                textAlign: "center",
                border: "3px dashed rgba(236,96,88,.95)",
                background: "rgba(229,82,75,.18)",
                borderRadius: 12,
                fontWeight: 800,
                fontSize: 96 * (l.displayScale ?? 1),
                lineHeight: 1.15,
                color: C.cream,
                textShadow: "0 0 30px rgba(246,232,168,.55), 0 4px 12px rgba(0,0,0,.8)",
                whiteSpace: "pre-line",
              }}
            >
              {t(project.cover.accent)}
            </div>
          )}
        </AbsoluteFill>
      </LocaleContext.Provider>
    </AssetsReady>
  );
};
