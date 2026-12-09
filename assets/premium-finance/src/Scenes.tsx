import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Video } from "@remotion/media";
import { C, Kicker, Note, TitleLockup, prog, useLocale, useSec } from "./theme";
import { Connector, Entering, FinanceCard, OrnateFrame, useCardState } from "./Cards";
import { BarChart, LineChart } from "./Charts";
import { DEFAULT_BOX } from "./Stage";
import type { SceneSpec } from "./types";

export const CROSSFADE = 8;

/** Scene envelope: fade/blur in, gentle push, fade out at the end. */
const Envelope: React.FC<{ scene: SceneSpec; children: React.ReactNode }> = ({ scene, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const len = Math.round((scene.end - scene.start) * fps);
  const inP = prog(frame, 0, 10);
  // the Sequence runs CROSSFADE frames past the scene end, overlapping the next scene
  const out = interpolate(frame, [len, len + CROSSFADE], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const push = interpolate(frame, [0, len], [1, 1.018]);
  return (
    <AbsoluteFill style={{ zIndex: 30, opacity: Math.min(inP, out), transform: `scale(${push})`, filter: inP < 1 ? `blur(${(1 - inP) * 6}px)` : undefined }}>
      {children}
    </AbsoluteFill>
  );
};

const Badge: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const { t, l, dir } = useLocale();
  const b = scene.badge;
  if (!b) return null;
  const p = prog(frame, sec(b.at), 14);
  const pop = interpolate(p, [0, 0.7, 1], [0.6, 1.08, 1]);
  return (
    <div style={{ position: "absolute", left: b.x, top: b.y, width: 170, zIndex: 35, opacity: p, transform: `scale(${pop})` }}>
      <div style={{ width: 150, height: 150, margin: "0 auto", borderRadius: "50%", overflow: "hidden", border: "4px solid #f2f2f2", boxShadow: "0 10px 30px rgba(0,0,0,.6)" }}>
        <Img src={staticFile(b.src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      <div
        dir={dir}
        style={{
          margin: "-18px auto 0",
          position: "relative",
          width: "fit-content",
          padding: "4px 14px 6px",
          background: "linear-gradient(180deg,#e0463f,#b52a24)",
          borderRadius: 6,
          color: "#fff",
          fontFamily: l.body.family,
          fontWeight: 700,
          fontSize: 26,
          whiteSpace: "nowrap",
          boxShadow: "0 4px 12px rgba(0,0,0,.5)",
        }}
      >
        {t(b.label)}
      </div>
    </div>
  );
};

const HookScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => (
  <>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 560, background: "linear-gradient(180deg,rgba(4,6,9,.88),rgba(4,6,9,.55) 55%,transparent)", zIndex: 25 }} />
    <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={112} />
  </>
);

const StackScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const box = scene.presenterBox ?? DEFAULT_BOX.card;
  const cards = scene.cards!;
  const presenterLeft = box.x + box.w / 2 < 540;
  const colX = presenterLeft ? box.x + box.w + 24 : 40;
  const colW = presenterLeft ? 1040 - colX : box.x - 24 - 40;
  const h = Math.min(250, (box.h - (cards.length - 1) * 24) / cards.length);
  const total = cards.length * h + (cards.length - 1) * 24;
  const top0 = box.y + (box.h - total) / 2;
  return (
    <>
      <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={100} />
      {cards.map((c, i) => (
        <Entering key={i} card={c} from={presenterLeft ? "right" : "left"} style={{ position: "absolute", left: colX, top: top0 + i * (h + 24), zIndex: 30 }}>
          <FinanceCard card={c} width={colW} height={h} titleSize={Math.min(66, colW / 7.2)} />
        </Entering>
      ))}
    </>
  );
};

const ChainScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const cards = scene.cards!;
  const frameP = prog(frame, 0, 16);
  const X = 150,
    W = 780;
  const top = 500,
    bottom = 1330,
    gap = 50;
  const h = Math.min(210, (bottom - top - gap * (cards.length - 1)) / cards.length);
  const total = cards.length * h + (cards.length - 1) * gap;
  const y0 = top + (bottom - top - total) / 2;
  return (
    <>
      <OrnateFrame x={50} y={70} w={980} h={1316} progress={frameP} />
      <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={118} size={96} divider />
      {cards.slice(1).map((c, i) => {
        const side = i % 2 === 0 ? "left" : "right";
        const yA = y0 + i * (h + gap) + h * 0.5;
        const yB = y0 + (i + 1) * (h + gap) + h * 0.5;
        const p = prog(frame, sec(c.at) - 8, 14);
        return <Connector key={i} x={side === "left" ? X - 6 : X + W + 6} y1={yA} y2={yB} side={side} progress={p} />;
      })}
      {cards.map((c, i) => (
        <Entering key={i} card={c} from="below" style={{ position: "absolute", left: X, top: y0 + i * (h + gap), zIndex: 30 }}>
          <FinanceCard card={c} width={W} height={h} index={i} numbered titleSize={66} />
        </Entering>
      ))}
    </>
  );
};

const ChartScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const noteP = prog(frame, 12, 16);
  return (
    <>
      <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={100} />
      {scene.kind === "lineChart" ? <LineChart scene={scene} /> : <BarChart scene={scene} />}
      <Note text={scene.note} opacity={noteP} style={{ left: 70, top: 1352 }} />
      <Badge scene={scene} />
    </>
  );
};

const PairRow: React.FC<{ scene: SceneSpec; top: number; height: number }> = ({ scene, top, height }) => {
  const cards = scene.cards!.slice(0, 2);
  const { dir } = useLocale();
  const w = (1080 - 40 * 2 - 28) / 2;
  return (
    <div dir={dir} style={{ position: "absolute", top, left: 40, right: 40, display: "flex", gap: 28, zIndex: 30 }}>
      {cards.map((c, i) => (
        <Entering key={i} card={c} from="below">
          <FinanceCard card={c} width={w} height={height} titleSize={58} />
        </Entering>
      ))}
    </div>
  );
};

const FootageScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const { fps } = useVideoConfig();
  const clips = scene.clips!;
  const len = Math.round((scene.end - scene.start) * fps);
  const bandP = prog(frame, 4, 18);
  const BT = 400,
    BH = 640;
  return (
    <>
      <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={100} />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: BT,
          height: BH,
          overflow: "hidden",
          opacity: bandP,
          clipPath: `inset(${(1 - bandP) * 50}% 0 ${(1 - bandP) * 50}% 0)`,
          zIndex: 22,
        }}
      >
        {clips.map((c, i) => {
          const from = sec(c.at);
          const to = i + 1 < clips.length ? sec(clips[i + 1].at) + 8 : len;
          const local = frame - from;
          const o = interpolate(frame, [from, from + 8, to - 8, to], [0, 1, 1, i + 1 < clips.length ? 0 : 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <Sequence key={i} from={from} durationInFrames={Math.max(1, to - from)} layout="none">
              <Video
                src={staticFile(c.src)}
                muted
                trimBefore={Math.round((c.trimBeforeSeconds ?? 0) * fps)}
                objectFit="cover"
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  opacity: o,
                  transform: `scale(${1.04 + (local / Math.max(1, to - from)) * 0.05})`,
                  filter: "contrast(1.06) saturate(0.88) brightness(0.92)",
                }}
              />
            </Sequence>
          );
        })}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(6,8,11,.9) 0%,transparent 14%,transparent 86%,rgba(6,8,11,.9) 100%)" }} />
      </div>
      {scene.cards && <PairRow scene={scene} top={1110} height={230} />}
      <Badge scene={scene} />
    </>
  );
};

const PairScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => (
  <>
    <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={100} />
    <PairRow scene={scene} top={1110} height={230} />
    <Badge scene={scene} />
  </>
);

const SheetRow: React.FC<{ row: NonNullable<SceneSpec["rows"]>[number]; y: number }> = ({ row, y }) => {
  const { t, l, dir } = useLocale();
  const p = useCardState({ title: "", at: row.at }).enter;
  const rtl = dir === "rtl";
  return (
    <div
      dir={dir}
      style={{
        position: "absolute",
        left: 34,
        right: 34,
        top: y,
        height: 132,
        opacity: p,
        transform: `translateX(${(1 - p) * (rtl ? -40 : 40)}px)`,
        borderBottom: "1.3px dashed rgba(255,255,255,.18)",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <div>
        <div
          style={{
            fontFamily: l.display.family,
            fontWeight: 800,
            fontSize: 48 * (l.displayScale ?? 1),
            letterSpacing: rtl ? 0 : "0.06em",
            color: row.emphasis ? C.cream : "#eef1f5",
            textShadow: row.emphasis ? "0 0 18px rgba(246,232,168,.45)" : undefined,
          }}
        >
          {t(row.label)}
        </div>
        {row.kicker && <Kicker size={18} style={{ marginTop: 6 }}>{t(row.kicker)}</Kicker>}
      </div>
      <div style={{ width: 84, height: 2, background: row.emphasis ? C.cream : "rgba(255,255,255,.35)", borderRadius: 2 }} />
    </div>
  );
};

const CtaScene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const { t, l, dir } = useLocale();
  const box = scene.presenterBox ?? { x: 40, y: 420, w: 430, h: 640 };
  const presenterLeft = box.x + box.w / 2 < 540;
  const sx = presenterLeft ? box.x + box.w + 26 : 40;
  const sw = presenterLeft ? 1040 - sx : box.x - 26 - 40;
  const rows = scene.rows ?? [];
  const sheetP = prog(frame, sec(rows[0]?.at ?? 0) - 6, 16);
  const kw = scene.keyword;
  const kwP = kw ? prog(frame, sec(kw.at), 16) : 0;
  const glow = kw ? 0.5 + 0.5 * Math.sin((frame - sec(kw.at)) / 7) : 0;
  return (
    <>
      <TitleLockup title={scene.title} kicker={scene.kicker} at={scene.titleAt} top={96} size={100} />
      <div style={{ position: "absolute", left: sx, top: box.y, width: sw, height: box.h, opacity: sheetP, zIndex: 30 }}>
        <OrnateFrame x={0} y={0} w={sw} h={box.h} progress={1} />
        <div style={{ position: "absolute", top: 40, left: 0, right: 0, textAlign: "center" }}>
          <Kicker size={20}>NET WORTH SHEET</Kicker>
        </div>
        {rows.map((r, i) => (
          <SheetRow key={i} row={r} y={96 + i * 150} />
        ))}
      </div>
      {kw && (
        <div
          dir={dir}
          style={{
            position: "absolute",
            left: 70,
            right: 70,
            top: box.y + box.h + 56,
            height: 150,
            zIndex: 30,
            opacity: kwP,
            transform: `scale(${0.9 + 0.1 * kwP})`,
            borderRadius: 75,
            border: `2px solid rgba(217,181,108,${0.6 + 0.4 * glow})`,
            background: "linear-gradient(180deg,rgba(40,32,16,.92),rgba(14,12,9,.92))",
            boxShadow: `0 0 ${20 + 26 * glow}px rgba(217,181,108,${0.25 + 0.25 * glow})`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 26,
          }}
        >
          <span style={{ fontFamily: l.body.family, fontSize: 38, color: "#d8d1c0" }}>{t(kw.label)}</span>
          <span
            style={{
              fontFamily: l.display.family,
              fontWeight: 800,
              fontSize: 76 * (l.displayScale ?? 1),
              color: C.cream,
              textShadow: "0 0 24px rgba(246,232,168,.6)",
              letterSpacing: dir === "rtl" ? 0 : "0.06em",
            }}
          >
            {t(kw.text)}
          </span>
        </div>
      )}
    </>
  );
};

export const Scene: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const body = (() => {
    switch (scene.kind) {
      case "hook":
        return <HookScene scene={scene} />;
      case "stack":
        return <StackScene scene={scene} />;
      case "chain":
        return <ChainScene scene={scene} />;
      case "lineChart":
      case "barChart":
        return <ChartScene scene={scene} />;
      case "footage":
        return <FootageScene scene={scene} />;
      case "pair":
        return <PairScene scene={scene} />;
      case "cta":
        return <CtaScene scene={scene} />;
    }
  })();
  return <Envelope scene={scene}>{body}</Envelope>;
};
