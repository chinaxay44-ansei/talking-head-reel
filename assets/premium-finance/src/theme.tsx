import React, { createContext, useContext } from "react";
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import type { Localized, LocaleSpec, Project } from "./types";
import { tr } from "./types";

export const C = {
  void: "#06080b",
  panel: "#0f141d",
  navy: "#172033",
  text: "#eef1f5",
  silver: "#c9cfd8",
  muted: "#8a93a2",
  faint: "#535b68",
  hair: "rgba(255,255,255,0.13)",
  blue: "#5d82ea",
  blueDeep: "#24408f",
  red: "#e5524b",
  salmon: "#ec8d6d",
  cream: "#f6e8a8",
  gold: "#d9b56c",
  green: "#39b26b",
  graphite: "#4d525b",
  slate: "#787e88",
};

export const seriesColor: Record<string, string> = {
  blue: C.blue,
  salmon: C.salmon,
  silver: "#aab1bc",
  red: C.red,
  cream: C.cream,
  green: C.green,
  graphite: C.graphite,
  slate: C.slate,
};

export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 eased progress starting at frame `from` for `dur` frames. */
export const prog = (frame: number, from: number, dur = 16) =>
  interpolate(frame, [from, from + dur], [0, 1], { ...clamp, easing: EASE });
export const lin = (frame: number, from: number, dur: number) =>
  interpolate(frame, [from, from + dur], [0, 1], clamp);

export type Ctx = {
  project: Project;
  locale: string;
  l: LocaleSpec;
  dir: "ltr" | "rtl";
  t: (v: Localized | undefined) => string;
};
export const LocaleContext = createContext<Ctx | null>(null);
export const useLocale = (): Ctx => {
  const c = useContext(LocaleContext);
  if (!c) throw new Error("LocaleContext missing");
  return c;
};
export const makeCtx = (project: Project, locale: string): Ctx => {
  const l = project.locales[locale];
  if (!l) throw new Error(`Unknown locale ${locale}`);
  return { project, locale, l, dir: l.direction, t: (v) => tr(v, locale) };
};

/** Seconds (scene-relative) → frames, for components inside a scene Sequence. */
export const useSec = () => {
  const { fps } = useVideoConfig();
  return (s: number | undefined) => Math.round((s ?? 0) * fps);
};

/** Silver metallic text used for every headline. */
export const metal: React.CSSProperties = {
  backgroundImage:
    "linear-gradient(178deg,#ffffff 0%,#eef1f6 38%,#b9c0cb 62%,#e9edf3 78%,#9aa2ae 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  WebkitTextFillColor: "transparent",
};

/** Small crest + hairlines that sit above every title (小lin ornament). */
export const Ornament: React.FC<{ width?: number; progress: number }> = ({ width = 220, progress }) => {
  const half = width / 2;
  const w = half * progress;
  return (
    <svg width={width} height={26} viewBox={`0 0 ${width} 26`} style={{ display: "block", margin: "0 auto", opacity: progress }}>
      <defs>
        <linearGradient id="orn-l" x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#d7dce4" stopOpacity="0.9" />
        </linearGradient>
        <linearGradient id="orn-r" x1="1" x2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#d7dce4" stopOpacity="0.9" />
        </linearGradient>
      </defs>
      <rect x={half - w} y={17} width={w - 14} height={1.4} fill="url(#orn-l)" />
      <rect x={half + 14} y={17} width={w - 14} height={1.4} fill="url(#orn-r)" />
      <g transform={`translate(${half} 14)`} fill="#e3e7ee">
        <path d="M0 -12 L3.2 -2 L0 3 L-3.2 -2 Z" />
        <path d="M-12 2 Q-6 -6 -3 0 Q-6 -2 -12 2 Z" opacity={0.8} />
        <path d="M12 2 Q6 -6 3 0 Q6 -2 12 2 Z" opacity={0.8} />
        <circle cx={-16} cy={3} r={1.6} />
        <circle cx={16} cy={3} r={1.6} />
      </g>
    </svg>
  );
};

/** English (or secondary) micro line under titles. Always LTR. */
export const Kicker: React.FC<{ children: React.ReactNode; size?: number; style?: React.CSSProperties }> = ({
  children,
  size = 27,
  style,
}) => {
  const { project } = useLocale();
  return (
    <div
      dir="ltr"
      style={{
        fontFamily: project.latin.family,
        fontWeight: 400,
        fontSize: size,
        letterSpacing: "0.16em",
        color: C.muted,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Centered title block: ornament, metallic headline, flanked English kicker. */
export const TitleLockup: React.FC<{
  title?: Localized;
  kicker?: Localized;
  at?: number;
  top?: number;
  size?: number;
  divider?: boolean;
  /** render fully settled (covers / stills) */
  settled?: boolean;
}> = ({ title, kicker, at = 0, top = 70, size = 104, divider = false, settled = false }) => {
  const frame = useCurrentFrame();
  const { t, l, dir } = useLocale();
  const sec = useSec();
  const from = sec(at);
  const p = settled ? 1 : prog(frame, from, 20);
  const k = settled ? 1 : prog(frame, from + 8, 20);
  const shine = settled ? 0 : lin(frame, from + 10, 26);
  if (!title) return null;
  const text = t(title);
  const fs = size * (l.displayScale ?? 1);
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top, textAlign: "center", zIndex: 30 }}>
      <Ornament progress={p} />
      <div
        dir={dir}
        style={{
          position: "relative",
          marginTop: 14,
          fontFamily: l.display.family,
          fontSize: fs,
          lineHeight: 1.18,
          fontWeight: 800,
          letterSpacing: dir === "rtl" ? 0 : "0.05em",
          whiteSpace: "pre-line",
          opacity: p,
          filter: `blur(${(1 - p) * 10}px) drop-shadow(0 6px 18px rgba(0,0,0,.75))`,
          transform: `translateY(${(1 - p) * 26}px) scale(${0.96 + 0.04 * p})`,
        }}
      >
        <span style={{ ...metal, WebkitTextStroke: "1.4px rgba(236,239,245,.85)" }}>{text}</span>
        <span
          aria-hidden
          style={{
            position: "absolute",
            inset: 0,
            ...metal,
            backgroundImage: `linear-gradient(105deg,transparent ${shine * 140 - 40}%,rgba(255,255,255,.95) ${shine * 140 - 25}%,transparent ${shine * 140 - 10}%)`,
            opacity: shine > 0 && shine < 1 ? 1 : 0,
          }}
        >
          {text}
        </span>
      </div>
      {kicker && (
        <div
          style={{
            marginTop: dir === "rtl" ? Math.round(fs * 0.36) : 16,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 22,
            opacity: k,
          }}
        >
          <div style={{ height: 1.3, width: 130 * k, background: "linear-gradient(90deg,transparent,#aab2bf)" }} />
          <Kicker style={{ letterSpacing: `${0.16 + (1 - k) * 0.2}em` }}>{t(kicker)}</Kicker>
          <div style={{ height: 1.3, width: 130 * k, background: "linear-gradient(270deg,transparent,#aab2bf)" }} />
        </div>
      )}
      {divider && (
        <div
          style={{
            margin: "26px auto 0",
            height: 1,
            width: `${86 * k}%`,
            background: "linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent)",
          }}
        />
      )}
    </div>
  );
};

/** Honest data note for conceptual charts. */
export const Note: React.FC<{ text?: Localized; style?: React.CSSProperties; opacity?: number }> = ({
  text,
  style,
  opacity = 1,
}) => {
  const { t, l, dir } = useLocale();
  if (!text) return null;
  return (
    <div
      dir={dir}
      style={{
        position: "absolute",
        fontFamily: l.body.family,
        fontSize: 22,
        color: C.faint,
        letterSpacing: "0.04em",
        opacity,
        ...style,
      }}
    >
      {t(text)}
    </div>
  );
};
