import React from "react";
import {
  AbsoluteFill,
  Interactive,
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
      {s.title.trim() && (
        <Interactive.Div
          name="Scene headline"
          dir={p.direction}
          lang={p.language}
          style={{
            position: "absolute",
            left: avatar ? 420 : 70,
            right: 68,
            top: avatar ? 165 : 1295,
            fontSize: avatar ? 78 : 104,
            fontWeight: 800,
            lineHeight: 1.35,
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
                left: 70,
                right: 70,
                top: 455,
                fontSize: 98,
                fontWeight: 850,
                textAlign: "right",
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
                left: 86,
                right: 86,
                top: 820,
                display: "flex",
                alignItems: "center",
                gap: 22,
                flexDirection: p.direction === "rtl" ? "row-reverse" : "row",
              }}
            >
              {items.slice(0, 2).map((item, index) => (
                <React.Fragment key={index}>
                  {index > 0 && (
                    <div
                      style={{
                        fontSize: 110,
                        color: palette.red,
                        opacity: enter(frame, 20),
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
                      padding: "55px 20px",
                      borderRadius: 18,
                      background: index === 0 ? "#edf2fe" : "#fff0ec",
                      fontSize: 72,
                      fontWeight: 800,
                      color:
                        item.color ??
                        (index === 0 ? palette.blue : palette.red),
                      textAlign: "center",
                      opacity: enter(frame, index * 18 + 8),
                      translate: `0 ${50 * (1 - enter(frame, index * 18 + 8))}px`,
                    }}
                  >
                    {item.label}
                    {item.value !== undefined && (
                      <div style={{ fontSize: 88, marginTop: 30 }}>
                        {item.value}
                      </div>
                    )}
                  </div>
                </React.Fragment>
              ))}
            </div>
          )}
          {s.kind === "growth" && (
            <div
              style={{
                position: "absolute",
                left: 90,
                top: 840,
                width: 900,
                height: 610,
              }}
            >
              <svg width={900} height={600} viewBox="0 0 900 600">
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
                    fontSize: 48,
                    fontWeight: 700,
                    color: palette.blue,
                    position: "absolute",
                    left: 0,
                    right: 0,
                    top: -135,
                    textAlign: "left",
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
                top: 740,
                left: 90,
                right: 90,
                fontSize: 150,
                fontWeight: 900,
                textAlign: "center",
                padding: "38px 32px",
                background: "#fff",
                border: "4px solid #2462ea",
                borderRadius: 36,
                boxShadow: "12px 14px 0 #2462ea",
                rotate: "-3deg",
                color: palette.blue,
                opacity: enter(frame, 10),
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
                left: 90,
                right: 90,
                top: 880,
                fontSize: 140,
                fontWeight: 900,
                textAlign: "center",
                color: palette.blue,
                opacity: enter(frame, 10),
              }}
            >
              {s.subtitle}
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
