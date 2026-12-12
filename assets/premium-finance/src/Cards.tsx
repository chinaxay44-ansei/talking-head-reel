import React from "react";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { kenBurns } from "./fx/reelfx";
import { C, Kicker, prog, useLocale, useSec } from "./theme";
import type { CardSpec } from "./types";

/** Shrink a headline (down to 72%) so its longest line fits one row; estimate by script. */
export function fitSize(text: string, size: number, width: number, rtl: boolean): number {
  const em = (line: string) =>
    [...line].reduce(
      (a, ch) => a + (/[　-鿿＀-￯]/.test(ch) ? 1.08 : /[؀-ۿ]/.test(ch) ? 0.8 : ch === " " ? 0.3 : 0.62),
      0,
    );
  const longest = Math.max(...text.split("\n").map(em), 1);
  const fit = (width * (rtl ? 0.98 : 0.95)) / longest;
  return Math.max(size * 0.72, Math.min(size, fit));
}

/** Card state from its timing marks: enter, active glow, dim, strike. */
export function useCardState(card: CardSpec) {
  const frame = useCurrentFrame();
  const sec = useSec();
  const enter = prog(frame, sec(card.at), 16);
  const dim = card.dimAt !== undefined ? prog(frame, sec(card.dimAt), 14) : 0;
  const active = card.activeAt !== undefined ? prog(frame, sec(card.activeAt), 14) : 0;
  const strike = card.strikeAt !== undefined ? prog(frame, sec(card.strikeAt), 12) : 0;
  return { enter, dim, active, strike };
}

const toneBorder = (tone: CardSpec["tone"]) =>
  tone === "alert" ? "rgba(229,82,75,.75)" : tone === "gold" ? "rgba(217,181,108,.8)" : "rgba(214,222,236,.55)";

/**
 * The single reusable info card: dark gradient plate, hairline border with soft
 * glow, inner dotted frame, headline + English kicker, object image fading in
 * from the card's far edge (小lin “补保证金 / 卖黄金 / 黄金跌” cards).
 */
export const FinanceCard: React.FC<{
  card: CardSpec;
  width: number;
  height: number;
  index?: number;
  titleSize?: number;
  imageSide?: "end" | "start";
  numbered?: boolean;
}> = ({ card, width, height, index, titleSize = 60, imageSide = "end", numbered = false }) => {
  const { t, l, dir } = useLocale();
  const { dim, active, strike } = useCardState(card);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const light = Math.max(0, Math.min(1, 1 - dim * 0.62 + active * 0.25));
  const rtl = dir === "rtl";
  // image sits on the visual end of the reading direction
  const imgRight = (imageSide === "end") !== rtl;
  const textLeft = numbered ? height * 0.78 + 20 : 40;
  const textRight = card.image ? height * 0.62 : 36;
  const fs = fitSize(t(card.title), titleSize * (l.displayScale ?? 1), width - textLeft - textRight, rtl);
  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 14,
        overflow: "hidden",
        boxSizing: "border-box",
        border: `1.6px solid ${toneBorder(card.tone)}`,
        background:
          card.tone === "alert"
            ? "linear-gradient(120deg,#1b1012 0%,#0d0e12 70%)"
            : card.tone === "gold"
              ? "linear-gradient(120deg,#1c170e 0%,#0d0e11 72%)"
              : "linear-gradient(120deg,#1a2131 0%,#0d1018 75%)",
        boxShadow: `0 0 ${10 + active * 26}px rgba(220,230,255,${0.16 + active * 0.3}), inset 0 1px 0 rgba(255,255,255,.12), 0 20px 50px rgba(0,0,0,.55)`,
        filter: `brightness(${0.45 + 0.55 * light}) saturate(${0.5 + 0.5 * light})`,
      }}
    >
      {card.image && (
        <Img
          src={staticFile(card.image)}
          style={{
            position: "absolute",
            top: 0,
            height: "100%",
            width: height * 1.15,
            objectFit: "cover",
            [imgRight ? "right" : "left"]: -height * 0.08,
            opacity: 0.92,
            transform: kenBurns(frame, fps, card.image, { zoom: 0.07 }),
            transformOrigin: imgRight ? "70% 50%" : "30% 50%",
            WebkitMaskImage: `linear-gradient(${imgRight ? "90deg" : "270deg"},transparent 0%,#000 55%)`,
            maskImage: `linear-gradient(${imgRight ? "90deg" : "270deg"},transparent 0%,#000 55%)`,
          }}
        />
      )}
      {card.tone === "alert" && (
        <div
          style={{
            position: "absolute",
            top: -40,
            bottom: -40,
            width: 70,
            [imgRight ? "right" : "left"]: height * 0.55,
            background: "linear-gradient(180deg,#c3302a,#8e1c18)",
            transform: "rotate(18deg)",
            opacity: 0.85,
            mixBlendMode: "screen",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          inset: 9,
          borderRadius: 8,
          border: "1.3px dashed rgba(255,255,255,.2)",
          pointerEvents: "none",
        }}
      />
      {numbered && index !== undefined && (
        <div
          style={{
            position: "absolute",
            top: "50%",
            [rtl ? "right" : "left"]: 30,
            transform: "translateY(-52%)",
            fontFamily: "inherit",
            fontWeight: 800,
            fontSize: height * 0.82,
            lineHeight: 1,
            backgroundImage: "linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.08))",
            WebkitBackgroundClip: "text",
            backgroundClip: "text",
            color: "transparent",
          }}
        >
          {index + 1}
        </div>
      )}
      <div
        dir={dir}
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          [rtl ? "right" : "left"]: textLeft,
          [rtl ? "left" : "right"]: textRight,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "flex-start",
          textAlign: rtl ? "right" : "left",
        }}
      >
        <div
          style={{
            position: "relative",
            fontFamily: l.display.family,
            fontSize: fs,
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: rtl ? 0 : "0.08em",
            color: "#f4f6f9",
            whiteSpace: "pre-line",
            textShadow: "0 3px 12px rgba(0,0,0,.8)",
          }}
        >
          {t(card.title)}
          {strike > 0 && (
            <div
              style={{
                position: "absolute",
                [rtl ? "right" : "left"]: -6,
                top: "54%",
                height: 5,
                width: `calc(${strike * 100}% + 12px)`,
                background: C.red,
                borderRadius: 3,
                boxShadow: "0 0 12px rgba(229,82,75,.8)",
              }}
            />
          )}
        </div>
        {card.kicker && (
          <Kicker size={Math.max(20, Math.round(fs * 0.32))} style={{ marginTop: 10, color: "#9ea7b5" }}>
            {t(card.kicker)}
          </Kicker>
        )}
      </div>
    </div>
  );
};

/** Wraps a card with the entrance motion (slide from the outer edge + blur). */
export const Entering: React.FC<{ card: CardSpec; from: "left" | "right" | "below"; children: React.ReactNode; style?: React.CSSProperties }> = ({
  card,
  from,
  children,
  style,
}) => {
  const { enter } = useCardState(card);
  const dx = from === "left" ? -80 : from === "right" ? 80 : 0;
  const dy = from === "below" ? 60 : 0;
  return (
    <div
      style={{
        opacity: enter,
        transform: `translate(${(1 - enter) * dx}px,${(1 - enter) * dy}px) scale(${0.97 + 0.03 * enter})`,
        filter: enter < 1 ? `blur(${(1 - enter) * 8}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Ornate framed panel with corner flourishes (小lin “黄金价格传导链” frame). */
export const OrnateFrame: React.FC<{ x: number; y: number; w: number; h: number; progress: number }> = ({ x, y, w, h, progress }) => {
  const corner = (rot: number, cx: number, cy: number) => (
    <g transform={`translate(${cx} ${cy}) rotate(${rot})`} stroke="#cfd5df" strokeWidth={1.6} fill="none" opacity={0.85}>
      <path d="M4 40 L4 4 L40 4" />
      <path d="M12 30 Q12 12 30 12" />
      <circle cx={18} cy={18} r={2.4} fill="#cfd5df" />
    </g>
  );
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, opacity: progress }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: 18,
          border: "1.5px solid rgba(190,205,230,.45)",
          background: "linear-gradient(180deg,rgba(16,21,31,.88),rgba(8,10,15,.9))",
          boxShadow: "0 0 30px rgba(150,175,230,.18), inset 0 0 40px rgba(120,140,190,.08), 0 30px 80px rgba(0,0,0,.6)",
          transform: `scale(${0.97 + 0.03 * progress})`,
        }}
      />
      <svg width={w} height={h} style={{ position: "absolute", inset: 0 }}>
        {corner(0, 10, 10)}
        {corner(90, w - 10, 10)}
        {corner(180, w - 10, h - 10)}
        {corner(270, 10, h - 10)}
      </svg>
    </div>
  );
};

/** Dashed curved connector between stacked cards, drawn progressively with an arrow head. */
export const Connector: React.FC<{ x: number; y1: number; y2: number; side: "left" | "right"; progress: number }> = ({
  x,
  y1,
  y2,
  side,
  progress,
}) => {
  if (progress <= 0) return null;
  const bulge = side === "left" ? -62 : 62;
  const path = `M ${x} ${y1} C ${x + bulge} ${y1} ${x + bulge} ${y2} ${x + bulge * 0.05} ${y2}`;
  const len = Math.abs(y2 - y1) + 140;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1} height={1}>
      <defs>
        <mask id={`m-${x}-${y1}`}>
          <path d={path} stroke="#fff" strokeWidth={8} fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - progress)} />
        </mask>
      </defs>
      <path d={path} stroke="rgba(230,235,245,.75)" strokeWidth={2.2} fill="none" strokeDasharray="7 7" mask={`url(#m-${x}-${y1})`} />
      {progress > 0.92 && (
        <path
          d={`M ${x + bulge * 0.05} ${y2} l ${side === "left" ? -13 : 13} -8 M ${x + bulge * 0.05} ${y2} l ${side === "left" ? -13 : 13} 8`}
          stroke="rgba(230,235,245,.9)"
          strokeWidth={2.4}
          fill="none"
        />
      )}
    </svg>
  );
};
