import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Gif } from "@remotion/gif";
import type { PhotoSpec } from "./types";
import { kenBurns } from "./fx/reelfx";

export const palette = {
  paper: "#f4f3ef",
  ink: "#111310",
  blue: "#2462ea",
  red: "#ff3b1f",
  void: "#10120f",
};
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const enter = (frame: number, from = 0, duration = 18) =>
  interpolate(frame, [from, from + duration], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

export const Paper: React.FC<{ breaks: number[] }> = ({ breaks }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  let side = 22,
    top = 38,
    bottom = 55,
    tear = 0;
  for (const seconds of breaks) {
    const age = frame - seconds * fps;
    if (age >= -10 && age <= 34) {
      side = interpolate(
        age,
        [-10, 0, 10, 19, 34],
        [22, 70, -16, 8, 22],
        clamp,
      );
      top = interpolate(age, [-10, 0, 10, 34], [38, 130, 0, 38], clamp);
      bottom = interpolate(age, [-10, 0, 10, 34], [55, 130, 18, 55], clamp);
      tear = interpolate(age, [-1, 7, 25], [0, 1, 0], clamp);
    }
  }
  return (
    <AbsoluteFill style={{ backgroundColor: palette.void }}>
      <div
        style={{
          position: "absolute",
          left: side,
          right: side,
          top,
          bottom,
          borderRadius: 6,
          backgroundColor: palette.paper,
          backgroundImage: "radial-gradient(#cdcac0 .8px,transparent .8px)",
          backgroundSize: "20px 20px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: side,
          right: side,
          bottom: bottom - 11,
          height: 20,
          backgroundColor: palette.paper,
          clipPath:
            "polygon(0 0,100% 0,100% 50%,97% 75%,94% 30%,90% 80%,86% 40%,82% 85%,77% 45%,72% 100%,67% 40%,62% 80%,57% 45%,52% 95%,47% 45%,42% 90%,37% 50%,32% 85%,27% 35%,22% 75%,17% 40%,12% 90%,7% 55%,3% 100%,0 60%)",
        }}
      />
      <svg
        width={1080}
        height={1920}
        style={{ position: "absolute", inset: 0, opacity: tear }}
      >
        <path
          d="M22 80L38 210L15 340L40 470L20 600L35 730L17 860L36 990L15 1120L37 1250L22 1380L35 1510L16 1640L38 1780"
          fill="none"
          stroke={palette.red}
          strokeWidth={7}
        />
        <path
          d="M1058 80L1042 210L1065 340L1040 470L1060 600L1045 730L1063 860L1044 990L1065 1120L1043 1250L1058 1380L1045 1510L1064 1640L1042 1780"
          fill="none"
          stroke={palette.red}
          strokeWidth={7}
        />
      </svg>
    </AbsoluteFill>
  );
};

export const Underline: React.FC<{ width?: number; at?: number }> = ({
  width = 700,
  at = 8,
}) => {
  const f = useCurrentFrame();
  return (
    <svg width={width} height={40} style={{ overflow: "visible" }}>
      <path
        d={`M5 27Q${width * 0.3} 3 ${width - 5} 17`}
        fill="none"
        stroke={palette.red}
        strokeWidth={9}
        strokeLinecap="round"
        strokeDasharray={width}
        strokeDashoffset={width * (1 - enter(f, at, 18))}
      />
    </svg>
  );
};

export const Photo: React.FC<{ spec: PhotoSpec; direction: "rtl" | "ltr" }> = ({
  spec: s,
  direction,
}) => {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  const a = (s.at ?? 0) * fps;
  return (
    <div
      style={{
        position: "absolute",
        left: s.x,
        top: s.y,
        width: s.width,
        height: s.height,
        boxSizing: "border-box",
        padding: 12,
        paddingBottom: s.label ? 76 : 12,
        background: "#fff",
        borderRadius: 9,
        boxShadow: "0 14px 36px #1a1a1028",
        rotate: `${s.angle ?? -3}deg`,
        opacity: enter(f, a, 14),
        translate: `0 ${45 * (1 - enter(f, a, 22))}px`,
        scale: interpolate(f, [a, a + 22], [0.9, 1], {
          ...clamp,
          easing: Easing.bezier(0.16, 1, 0.3, 1),
        }),
      }}
    >
      <div style={{ width: "100%", height: "100%", overflow: "hidden", borderRadius: 3 }}>
        <Img
          src={staticFile(s.src)}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: kenBurns(f - a, fps, s.src),
          }}
        />
      </div>
      {s.label && (
        <div
          dir={direction}
          style={{
            position: "absolute",
            bottom: 12,
            left: 10,
            right: 10,
            fontSize: 36,
            fontWeight: 700,
            textAlign: "center",
            color: palette.ink,
          }}
        >
          {s.label}
        </div>
      )}
    </div>
  );
};

export const Emoji: React.FC<{
  src: string;
  x: number;
  y: number;
  size: number;
  at?: number;
}> = ({ src, x, y, size, at = 0 }) => {
  const f = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: size,
        height: size,
        scale: enter(f, at * fps),
        rotate: `${Math.sin(f / 20) * 3}deg`,
      }}
    >
      {src.toLowerCase().endsWith(".gif") ? (
        <Gif src={staticFile(src)} width={size} height={size} />
      ) : (
        <Img
          src={staticFile(src)}
          style={{ width: "100%", height: "100%", objectFit: "contain" }}
        />
      )}
    </div>
  );
};
