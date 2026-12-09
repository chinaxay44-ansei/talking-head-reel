import { useLocale } from "./Locale";
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Interactive,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Video } from "@remotion/media";
import { Gif } from "@remotion/gif";
import { loadFont } from "@remotion/fonts";

loadFont({
  family: "Alexandria",
  url: staticFile("assets/fonts/Alexandria-Variable.ttf"),
  weight: "100 900",
});
export const ink = "#111310",
  blue = "#2462ea",
  red = "#ff3b1f",
  paper = "#f4f3ef";
export const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;
export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const reveal = (f: number, start = 0, duration = 18) =>
  interpolate(f, [start, start + duration], [0, 1], { ...clamp, easing: ease });

export const Paper: React.FC = () => {
  const f = useCurrentFrame();
  // At the investment turn, the paper pinches then breaks beyond its frame.
  const side = interpolate(
    f,
    [0, 550, 560, 570, 579, 595],
    [22, 22, 70, -16, 8, 22],
    { ...clamp, easing: ease },
  );
  const top = interpolate(f, [0, 550, 560, 570, 595], [38, 38, 130, 0, 38], {
    ...clamp,
    easing: ease,
  });
  const bottom = interpolate(
    f,
    [0, 550, 560, 570, 595],
    [55, 55, 130, 18, 55],
    { ...clamp, easing: ease },
  );
  const tear = interpolate(f, [559, 567, 585], [0, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ backgroundColor: "#10120f" }}>
      <div
        style={{
          position: "absolute",
          left: side,
          right: side,
          top,
          bottom,
          backgroundColor: paper,
          backgroundImage: "radial-gradient(#cdcac0 0.8px, transparent 0.8px)",
          backgroundSize: "20px 20px",
          borderRadius: 6,
          boxShadow: "0 0 0 1px #ddd9cd",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: side,
          right: side,
          bottom: bottom - 11,
          height: 20,
          backgroundColor: paper,
          clipPath:
            "polygon(0 0,100% 0,100% 50%,98% 70%,95% 30%,92% 80%,89% 40%,85% 85%,82% 50%,79% 100%,74% 40%,70% 70%,66% 35%,62% 90%,57% 55%,52% 95%,47% 45%,42% 90%,37% 55%,33% 85%,27% 35%,24% 70%,18% 40%,14% 90%,9% 55%,5% 100%,0 60%)",
        }}
      />
      <svg
        width={1080}
        height={1920}
        style={{ position: "absolute", inset: 0, opacity: tear }}
      >
        <path
          d="M22 70L38 180L15 290L40 400L20 510L35 630L17 750L36 870L15 980L37 1090L22 1200L35 1330L16 1440L38 1550L22 1770"
          fill="none"
          stroke={red}
          strokeWidth={7}
        />
        <path
          d="M1058 110L1042 220L1065 330L1040 440L1060 550L1045 670L1063 790L1044 910L1065 1020L1043 1130L1058 1240L1045 1370L1064 1480L1042 1590L1058 1810"
          fill="none"
          stroke={red}
          strokeWidth={7}
        />
      </svg>
    </AbsoluteFill>
  );
};

export const Rule: React.FC<{
  at?: number;
  color?: string;
  width?: number;
}> = ({ at = 0, color = red, width = 700 }) => {
  const f = useCurrentFrame();
  return (
    <svg
      width={width}
      height={42}
      viewBox={`0 0 ${width} 42`}
      style={{ overflow: "visible" }}
    >
      <path
        d={`M5 28 Q${width * 0.3} 3 ${width - 5} 17`}
        fill="none"
        stroke={color}
        strokeWidth={10}
        strokeLinecap="round"
        strokeDasharray={width}
        strokeDashoffset={width * (1 - reveal(f, at, 18))}
      />
    </svg>
  );
};
export const Label: React.FC<{
  children: React.ReactNode;
  top: number;
  size?: number;
  color?: string;
  right?: number;
  left?: number;
}> = ({ children, top, size = 94, color = ink, right = 68, left = 68 }) => {
  const { dir, lang } = useLocale();
  return (
    <Interactive.Div
      name="Arabic headline"
      dir={dir}
      lang={lang}
      style={{
        position: "absolute",
        top,
        left,
        right,
        color,
        fontSize: size,
        fontWeight: 800,
        lineHeight: 1.4,
        textAlign: "right",
      }}
    >
      {children}
    </Interactive.Div>
  );
};
export const Emoji: React.FC<{
  src: string;
  size?: number;
  left: number;
  top: number;
  at?: number;
}> = ({ src, size = 150, left, top, at = 0 }) => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: size,
        height: size,
        scale: reveal(f, at, 20),
        rotate: `${Math.sin(f / 20) * 4}deg`,
      }}
    >
      <Gif
        src={staticFile(`assets/emoji/${src}.gif`)}
        width={size}
        height={size}
      />
    </div>
  );
};
export const Photo: React.FC<{
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  angle?: number;
  at?: number;
  label?: string;
}> = ({ src, left, top, width, height, angle = -3, at = 0, label }) => {
  const { dir, lang } = useLocale();

  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width,
        height,
        boxSizing: "border-box",
        padding: 12,
        paddingBottom: label ? 76 : 12,
        backgroundColor: "#fff",
        borderRadius: 9,
        boxShadow: "0 14px 36px #1a1a1028",
        rotate: `${angle}deg`,
        translate: `0 ${45 * (1 - reveal(f, at, 22))}px`,
        opacity: reveal(f, at, 14),
        scale: interpolate(f, [at, at + 22], [0.9, 1], {
          ...clamp,
          easing: ease,
        }),
      }}
    >
      <Img
        src={staticFile(`assets/stock/${src}.jpg`)}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          borderRadius: 3,
        }}
      />
      {label && (
        <div
          dir={dir}
          lang={lang}
          style={{
            position: "absolute",
            bottom: 12,
            left: 10,
            right: 10,
            textAlign: "center",
            fontSize: 36,
            fontWeight: 700,
            color: ink,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};
export const Footage: React.FC<{
  src: string;
  top: number;
  height: number;
  opacity?: number;
  trim?: number;
}> = ({ src, top, height, opacity = 1, trim = 0 }) => (
  <div
    style={{
      position: "absolute",
      left: 52,
      right: 52,
      top,
      height,
      borderRadius: 20,
      overflow: "hidden",
      opacity,
    }}
  >
    <Video
      name="Real footage"
      src={staticFile(`assets/stock/${src}.mp4`)}
      trimBefore={trim}
      muted
      objectFit="cover"
      style={{ width: "100%", height: "100%" }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "linear-gradient(0deg,#0b102533,transparent)",
      }}
    />
  </div>
);

export const Burst: React.FC<{ at?: number; left?: number; top?: number }> = ({
  at = 0,
  left = 540,
  top = 850,
}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 36) return null;
  return (
    <div style={{ position: "absolute", left, top }}>
      {Array.from({ length: 16 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        const dist = 100 + f * 9;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: i % 2 ? 8 : 14,
              height: i % 2 ? 30 : 10,
              backgroundColor: i % 3 === 0 ? red : blue,
              translate: `${Math.cos(angle) * dist}px ${Math.sin(angle) * dist + f * f * 0.1}px`,
              rotate: `${i * 40 + f * 7}deg`,
              opacity: 1 - f / 36,
            }}
          />
        );
      })}
    </div>
  );
};
