import React from "react";
import {
  AbsoluteFill,
  Interactive,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Video } from "@remotion/media";
import { Emoji, Photo, Underline, enter, palette } from "./Design";
import { CustomGraphic } from "./CustomGraphic";
import type { Project, SceneSpec } from "./types";

export const Scene: React.FC<{ scene: SceneSpec; project: Project }> = ({
  scene: s,
  project: p,
}) => {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  const avatar = s.presenter === "avatar";
  const items = s.items ?? [];
  // Spring pop with slight overshoot; delay in frames.
  // Hero title: an avatar "title" scene with no subtitle and no photos would leave the main area empty,
  // so its headline moves into the middle as a big statement instead of sitting beside the avatar.
  const hero = avatar && s.kind === "title" && !s.subtitle && !(s.photos?.length) && !s.footage;
  // Fit a card label on at most two lines inside ~320px.
  const fitLabel = (text: string) => {
    const longest = Math.max(...text.split("\n").map((l) => [...l].reduce((w, ch) => w + (/[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 1 : 0.58), 0)));
    return Math.max(56, Math.min(96, Math.floor(320 / Math.max(1, Math.min(longest, longest > 4 ? Math.ceil(longest / 2) : longest)))));
  };
  const pop = (delay: number) =>
    spring({ frame: frame - delay, fps, config: { damping: 12, mass: 0.7, stiffness: 140 } });
  return (
    <AbsoluteFill style={{ zIndex: avatar ? 10 : 25 }}>
      {avatar && s.footage && (
        <div
          style={{
            position: "absolute",
            left: s.footage.x ?? 52,
            top: s.footage.y ?? 760,
            width: s.footage.width ?? 976,
            height: s.footage.height ?? 660,
            borderRadius: 20,
            overflow: "hidden",
            opacity: s.footage.opacity ?? 0.18,
          }}
        >
          <Video
            name="Real stock footage"
            src={staticFile(s.footage.src)}
            muted
            loop={Boolean(s.footage.loop)}
            trimBefore={Math.round((s.footage.trimBeforeSeconds ?? 0) * fps)}
            objectFit="cover"
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      )}
      {s.title.trim() && !hero && (
        <Interactive.Div
          name="Scene headline"
          dir={p.direction}
          lang={p.language}
          style={{
            position: "absolute",
            left: avatar ? 400 : 110,
            right: 150,
            top: avatar ? 300 : 1120,
            fontSize: avatar ? 86 : 100,
            fontWeight: 900,
            lineHeight: 1.25,
            textAlign: avatar ? "right" : "center",
            color: palette.ink,
            background: avatar ? "transparent" : palette.paper,
            padding: avatar ? 0 : 28,
            borderRadius: 10,
            boxShadow: avatar ? "none" : "10px 13px 0 #2462ea",
            rotate: avatar ? "0deg" : "-2deg",
            opacity: enter(frame),
            translate: `0 ${24 * (1 - enter(frame))}px`,
            whiteSpace: "pre-line",
          }}
        >
          {s.title}
        </Interactive.Div>
      )}
      {avatar && (
        <>
          {s.accent && (
            <div
              dir={p.direction}
              lang={p.language}
              style={{
                position: "absolute",
                left: 100,
                right: 150,
                top: 575,
                fontSize: 104,
                fontWeight: 900,
                textAlign: "center",
                color: palette.blue,
                lineHeight: 1.35,
                opacity: enter(frame, 4),
                whiteSpace: "pre-line",
              }}
            >
              {s.accent}
              <Underline />
            </div>
          )}
          {(s.kind === "comparison" || s.kind === "balance") && (
            <div
              style={{
                position: "absolute",
                left: 100,
                right: 150,
                top: s.accent ? 740 : 620,
                height: 560,
                display: "flex",
                alignItems: "center",
                gap: 0,
                flexDirection: p.direction === "rtl" ? "row-reverse" : "row",
              }}
            >
              {items.slice(0, 2).map((item, index) => {
                const k = pop(8 + index * 14);
                const tone = item.color ?? (index === 0 ? palette.blue : palette.red);
                return (
                  <React.Fragment key={index}>
                    {index > 0 && (
                      <div
                        style={{
                          width: 150,
                          height: 150,
                          margin: "0 -38px",
                          zIndex: 2,
                          flexShrink: 0,
                          borderRadius: "50%",
                          background: palette.red,
                          color: "#fff",
                          display: "grid",
                          placeItems: "center",
                          fontSize: 104,
                          fontWeight: 900,
                          boxShadow: "6px 8px 0 #111310",
                          transform: `scale(${pop(30)}) rotate(${-8 + 8 * pop(30)}deg)`,
                        }}
                      >
                        {s.operator ?? (s.kind === "balance" ? "−" : "≠")}
                      </div>
                    )}
                    <div
                      dir={p.direction}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        height: 500,
                        boxSizing: "border-box",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 26,
                        padding: "40px 26px",
                        borderRadius: 22,
                        background: "#fff",
                        border: `5px solid ${palette.ink}`,
                        boxShadow: `14px 16px 0 ${tone}`,
                        fontSize: fitLabel(item.label),
                        fontWeight: 900,
                        lineHeight: 1.15,
                        wordBreak: "keep-all",
                        color: tone,
                        textAlign: "center",
                        rotate: `${index === 0 ? -2.5 : 2.5}deg`,
                        opacity: Math.min(1, k * 1.4),
                        transform: `translateY(${70 * (1 - k)}px) scale(${0.86 + 0.14 * k})`,
                      }}
                    >
                      <div style={{ width: 120, height: 14, borderRadius: 7, background: tone, opacity: 0.9 }} />
                      <div style={{ whiteSpace: "pre-line" }}>{item.label}</div>
                      {item.value !== undefined && (
                        <div style={{ fontSize: 120, color: palette.ink }}>{item.value}</div>
                      )}
                    </div>
                  </React.Fragment>
                );
              })}
            </div>
          )}
          {s.kind === "growth" && (
            <div
              style={{
                position: "absolute",
                left: 100,
                top: s.accent ? 740 : 620,
                width: 830,
                height: s.accent ? 620 : 740,
              }}
            >
              <svg width={830} height={720} viewBox="0 0 900 600" preserveAspectRatio="none">
                <path d="M0 560H900" stroke="#a7a69f" strokeWidth={2} />
                {[0, 1, 2, 3, 4].map((i) => (
                  <rect
                    key={i}
                    x={35 + i * 166}
                    y={560 - (i + 1) * 100 * enter(frame, 10 + i * 9, 25)}
                    width={138}
                    height={(i + 1) * 100 * enter(frame, 10 + i * 9, 25)}
                    rx={12}
                    fill={
                      i === 4
                        ? palette.blue
                        : `rgba(36,98,234,${0.18 + i * 0.13})`
                    }
                  />
                ))}
                <path
                  d="M50 460C270 470 570 300 850 30M815 36L850 30L843 67"
                  fill="none"
                  stroke={palette.blue}
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeDasharray={1000}
                  strokeDashoffset={1000 * (1 - enter(frame, 22, 50))}
                />
              </svg>
              {s.subtitle && (
                <div
                  dir={p.direction}
                  style={{
                    fontSize: 64,
                    fontWeight: 900,
                    color: palette.blue,
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: -10,
                    textAlign: p.direction === "rtl" ? "right" : "left",
                  }}
                >
                  {s.subtitle}
                </div>
              )}
            </div>
          )}
          {s.kind === "cta" && (
            <div
              dir={p.direction}
              style={{
                position: "absolute",
                top: 720,
                left: 100,
                right: 150,
                fontSize: 140,
                fontWeight: 900,
                textAlign: "center",
                padding: "38px 32px",
                background: "#fff",
                border: "4px solid #2462ea",
                borderRadius: 36,
                boxShadow: "12px 14px 0 #2462ea",
                rotate: "-3deg",
                color: palette.blue,
                transform: `scale(${pop(10)})`,
              }}
            >
              {s.subtitle ?? s.accent ?? s.title}
            </div>
          )}
          {s.kind === "title" && s.subtitle && (
            <div
              dir={p.direction}
              style={{
                position: "absolute",
                left: 100,
                right: 150,
                top: 760,
                fontSize: 150,
                fontWeight: 900,
                lineHeight: 1.15,
                textAlign: "center",
                color: palette.blue,
                transform: `scale(${pop(10)})`,
              }}
            >
              {s.subtitle}
            </div>
          )}
          {hero && (
            <div
              dir={p.direction}
              lang={p.language}
              style={{
                position: "absolute",
                left: 100,
                right: 150,
                top: 640,
                height: 620,
                display: "grid",
                placeItems: "center",
              }}
            >
              <div
                style={{
                  position: "relative",
                  padding: "48px 40px 56px",
                  background: "#fff",
                  border: `5px solid ${palette.ink}`,
                  borderRadius: 26,
                  boxShadow: `16px 18px 0 ${palette.blue}`,
                  rotate: "-2.5deg",
                  fontSize: s.title.length > 8 ? 110 : 140,
                  fontWeight: 900,
                  lineHeight: 1.18,
                  color: palette.ink,
                  textAlign: "center",
                  whiteSpace: "pre-line",
                  transform: `scale(${pop(4)})`,
                }}
              >
                {s.title}
                <div style={{ position: "absolute", left: "12%", right: "12%", bottom: 26, height: 12, borderRadius: 6, background: palette.red, transformOrigin: "left", transform: `scaleX(${enter(frame, 14, 16)})` }} />
              </div>
            </div>
          )}
          {s.kind === "custom" && (
            <CustomGraphic scene={s} direction={p.direction} />
          )}
          {(s.photos ?? []).map((photo, i) => (
            <Photo
              key={`${s.id}-photo-${i}`}
              spec={photo}
              direction={p.direction}
            />
          ))}
          {(s.emoji ?? []).map((emoji, i) => (
            <Emoji key={`${s.id}-emoji-${i}`} {...emoji} />
          ))}
        </>
      )}
    </AbsoluteFill>
  );
};
