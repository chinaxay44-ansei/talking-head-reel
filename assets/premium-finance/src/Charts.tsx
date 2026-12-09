import React from "react";
import { useCurrentFrame } from "remotion";
import { C, lin, prog, seriesColor, useLocale, useSec } from "./theme";
import type { BarSpec, SceneSpec } from "./types";

const smooth = (pts: [number, number][]) => {
  if (pts.length < 2) return "";
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${p2[0]} ${p2[1]}`;
  }
  return d;
};

const Legend: React.FC<{ items: { label: string; color: string; dashed?: boolean }[]; top: number; progress: number }> = ({ items, top, progress }) => {
  const { l, dir } = useLocale();
  return (
    <div
      dir={dir}
      style={{
        position: "absolute",
        top,
        left: 60,
        right: 60,
        display: "flex",
        justifyContent: "center",
        gap: 44,
        opacity: progress,
        fontFamily: l.body.family,
        fontSize: 34,
        color: "#c7ccd5",
      }}
    >
      {items.map((it, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div
            style={{
              width: 22,
              height: it.dashed ? 0 : 22,
              borderTop: it.dashed ? `4px dashed ${it.color}` : undefined,
              background: it.dashed ? undefined : it.color,
              borderRadius: 3,
            }}
          />
          {it.label}
        </div>
      ))}
    </div>
  );
};

const AxisTicks: React.FC<{ x: number; top: number; bottom: number; progress: number }> = ({ x, top, bottom, progress }) => {
  const n = 14;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, opacity: progress * 0.7 }} width={1080} height={1920}>
      <line x1={x} x2={x} y1={top} y2={bottom} stroke="rgba(255,255,255,.25)" strokeWidth={1.2} />
      {Array.from({ length: n + 1 }, (_, i) => {
        const y = top + ((bottom - top) * i) / n;
        return <line key={i} x1={x} x2={x + (i % 2 ? 8 : 16)} y1={y} y2={y} stroke="rgba(255,255,255,.35)" strokeWidth={1.2} />;
      })}
    </svg>
  );
};

/** Area/line chart with progressive draw, highlight window and trend arrow (小lin rate-expectation chart). */
export const LineChart: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const { t, l } = useLocale();
  const X0 = 70,
    X1 = 950,
    Y0 = 560,
    Y1 = 1290;
  const W = X1 - X0,
    H = Y1 - Y0;
  const legendP = prog(frame, sec(scene.series![0].at), 18);
  const hl = scene.highlight;
  const hlP = hl ? prog(frame, sec(hl.at), 16) : 0;
  const arrowP = scene.arrow ? prog(frame, sec(scene.arrow.at), 22) : 0;
  return (
    <>
      <Legend
        top={455}
        progress={legendP}
        items={scene.series!.map((s) => ({ label: t(s.label), color: seriesColor[s.color], dashed: s.kind === "dashed" }))}
      />
      <AxisTicks x={X1 + 26} top={Y0} bottom={Y1} progress={legendP} />
      <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
        <defs>
          {scene.series!.map((s, i) => (
            <linearGradient key={i} id={`area-${scene.id}-${i}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={seriesColor[s.color]} stopOpacity={0.78} />
              <stop offset="0.55" stopColor={seriesColor[s.color]} stopOpacity={0.3} />
              <stop offset="1" stopColor={seriesColor[s.color]} stopOpacity={0.02} />
            </linearGradient>
          ))}
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={X0} x2={X1} y1={Y0 + H * g} y2={Y0 + H * g} stroke="rgba(255,255,255,.08)" strokeDasharray="3 7" />
        ))}
        <line x1={X0} x2={X1} y1={Y1} y2={Y1} stroke="rgba(255,255,255,.3)" strokeWidth={1.3} opacity={legendP} />
        {hl && hlP > 0 && (
          <g opacity={hlP}>
            <rect
              x={X0 + W * hl.from}
              y={Y0 + 10 + (1 - hlP) * H * 0.5}
              width={W * (hl.to - hl.from)}
              height={(H - 20) * (0.5 + 0.5 * hlP)}
              fill="rgba(229,82,75,.16)"
              stroke="rgba(236,96,88,.9)"
              strokeWidth={2.4}
              strokeDasharray="9 7"
              rx={6}
            />
          </g>
        )}
        {scene.series!.map((s, i) => {
          const p = lin(frame, sec(s.at), sec(s.drawSeconds ?? 1.6));
          if (p <= 0) return null;
          const pts = s.values.map((v, j) => [X0 + (W * j) / (s.values.length - 1), Y1 - v * H] as [number, number]);
          const line = smooth(pts);
          const clipW = W * p;
          const color = seriesColor[s.color];
          const headX = X0 + clipW;
          // y at head: linear between points
          const fx = (p * (s.values.length - 1)) as number;
          const j = Math.min(s.values.length - 2, Math.floor(fx));
          const headY = Y1 - (s.values[j] + (s.values[j + 1] - s.values[j]) * (fx - j)) * H;
          return (
            <g key={i}>
              <clipPath id={`clip-${scene.id}-${i}`}>
                <rect x={X0 - 10} y={0} width={clipW + 10} height={1920} />
              </clipPath>
              <g clipPath={`url(#clip-${scene.id}-${i})`}>
                {s.kind === "area" && <path d={`${line} L ${X1} ${Y1} L ${X0} ${Y1} Z`} fill={`url(#area-${scene.id}-${i})`} />}
                <path
                  d={line}
                  fill="none"
                  stroke={s.kind === "area" ? "#b9c8f5" : color}
                  strokeWidth={s.kind === "area" ? 3 : 5}
                  strokeDasharray={s.kind === "dashed" ? "14 10" : undefined}
                  style={{ filter: `drop-shadow(0 0 8px ${color})` }}
                />
              </g>
              {p < 1 && <circle cx={headX} cy={headY} r={9} fill="#fff" style={{ filter: `drop-shadow(0 0 12px ${color})` }} />}
            </g>
          );
        })}
        {scene.arrow && arrowP > 0 && hl && (
          <ArrowPath x0={X0 + W * (hl.from + 0.08)} y0={Y1 - H * 0.12} x1={X0 + W * (hl.to - 0.07)} y1={Y0 + H * 0.3} p={arrowP} />
        )}
      </svg>
      {hl?.label && (
        <div
          style={{
            position: "absolute",
            left: X0 + W * hl.from,
            width: W * (hl.to - hl.from),
            top: Y0 - 62,
            textAlign: "center",
            fontFamily: l.body.family,
            fontWeight: 700,
            fontSize: 34,
            color: C.cream,
            textShadow: "0 0 18px rgba(246,232,168,.45)",
            opacity: hlP,
          }}
        >
          {t(hl.label)}
        </div>
      )}
      {scene.xLabels && (
        <div style={{ position: "absolute", top: Y1 + 14, left: X0, width: W, height: 40, opacity: legendP }}>
          {scene.xLabels.map((x, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: (W * i) / Math.max(1, scene.xLabels!.length - 1),
                transform: `translateX(${i === 0 ? 0 : i === scene.xLabels!.length - 1 ? -100 : -50}%)`,
                fontFamily: l.body.family,
                fontSize: 28,
                color: C.muted,
                whiteSpace: "nowrap",
              }}
            >
              {t(x)}
            </div>
          ))}
        </div>
      )}
    </>
  );
};

const ArrowPath: React.FC<{ x0: number; y0: number; x1: number; y1: number; p: number }> = ({ x0, y0, x1, y1, p }) => {
  const cx = x0 + (x1 - x0) * 0.55;
  const cy = y0 - (y0 - y1) * 0.15;
  const d = `M ${x0} ${y0} Q ${cx} ${cy} ${x1} ${y1}`;
  const len = Math.hypot(x1 - x0, y1 - y0) * 1.1;
  const ang = Math.atan2(y1 - cy, x1 - cx);
  const head = (a: number) => `${x1 - 40 * Math.cos(ang + a)} ${y1 - 40 * Math.sin(ang + a)}`;
  return (
    <g opacity={0.85}>
      <path d={d} stroke="rgba(176,196,245,.85)" strokeWidth={20} strokeLinecap="round" fill="none" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
      {p > 0.95 && <path d={`M ${head(0.6)} L ${x1} ${y1} L ${head(-0.6)}`} stroke="rgba(176,196,245,.95)" strokeWidth={20} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
    </g>
  );
};

/** Stacked bar chart with highlight bar and glowing callout (小lin ETF flows chart). */
export const BarChart: React.FC<{ scene: SceneSpec }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const sec = useSec();
  const { t, l, dir } = useLocale();
  const bars = scene.bars!;
  const X0 = scene.chartLeft ?? 110,
    X1 = 940,
    Y0 = 640,
    Y1 = 1280;
  const sums = bars.map((b) => b.segments.reduce((a, s) => a + Math.max(0, s.value), 0));
  const negs = bars.map((b) => b.segments.reduce((a, s) => a + Math.min(0, s.value), 0));
  const max = Math.max(...sums, 0.0001);
  const min = Math.min(...negs, 0);
  const span = max - min;
  const zeroY = Y0 + ((Y1 - Y0) * max) / span;
  const scaleY = (Y1 - Y0) / span;
  const slot = (X1 - X0) / bars.length;
  const bw = Math.min(210, slot * 0.52);
  const startF = sec(scene.barsAt ?? 0.2);
  const legendP = prog(frame, startF - 6, 16);
  const hasHL = bars.some((b) => b.highlight);
  const color = (c: BarSpec["segments"][number]["color"]) =>
    ({ blue: C.blue, salmon: C.salmon, silver: "#9ca3ae", graphite: "#4a4f58", slate: "#737a85", cream: C.cream })[c];
  const callP = scene.callout ? prog(frame, sec(scene.callout.at), 16) : 0;
  return (
    <>
      {scene.legend && (
        <Legend top={500} progress={legendP} items={scene.legend.map((x) => ({ label: t(x.label), color: color(x.color) }))} />
      )}
      {scene.unit && (
        <div
          dir={dir}
          style={{ position: "absolute", top: 580, right: 70, fontFamily: l.body.family, fontSize: 24, color: C.muted, opacity: legendP }}
        >
          {t(scene.unit)}
        </div>
      )}
      <svg style={{ position: "absolute", left: 0, top: 0 }} width={1080} height={1920}>
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={X0 - 30} x2={X1 + 30} y1={Y0 + (Y1 - Y0) * g} y2={Y0 + (Y1 - Y0) * g} stroke="rgba(255,255,255,.12)" strokeDasharray="2 6" opacity={legendP} />
        ))}
        <line x1={X0 - 30} x2={X1 + 30} y1={zeroY} y2={zeroY} stroke="rgba(255,255,255,.45)" strokeWidth={1.5} opacity={legendP} />
        {bars.map((b, i) => {
          const p = prog(frame, startF + i * 6, 20);
          const cx = X0 + slot * (i + 0.5);
          let up = zeroY,
            down = zeroY;
          const dimmed = hasHL && !b.highlight ? 0.5 : 1;
          return (
            <g key={i} opacity={dimmed}>
              {b.segments.map((s, j) => {
                const h = Math.abs(s.value) * scaleY * p;
                const y = s.value >= 0 ? (up -= h) : down;
                if (s.value < 0) down += h;
                return <rect key={j} x={cx - bw / 2} y={y} width={bw} height={h} fill={color(s.color)} stroke="rgba(0,0,0,.35)" strokeWidth={1} />;
              })}
            </g>
          );
        })}
      </svg>
      {bars.map((b, i) => (
        <div
          key={i}
          dir={dir}
          style={{
            position: "absolute",
            top: Y1 + 18,
            left: X0 + slot * i,
            width: slot,
            textAlign: "center",
            fontFamily: l.body.family,
            fontSize: b.highlight ? 34 : 30,
            fontWeight: b.highlight ? 700 : 400,
            color: b.highlight ? "#fff" : C.muted,
            opacity: legendP,
          }}
        >
          {t(b.label)}
        </div>
      ))}
      {scene.callout && callP > 0 && (() => {
        const i = scene.callout.bar;
        const top = zeroY - sums[i] * scaleY;
        const cx = X0 + slot * (i + 0.5);
        return (
          <div
            dir={dir}
            style={{
              position: "absolute",
              left: cx - slot * 0.5 - 10,
              width: slot + 20,
              top: top - 140,
              textAlign: "center",
              fontFamily: l.body.family,
              fontWeight: 800,
              fontSize: 46,
              lineHeight: 1.2,
              whiteSpace: "pre-line",
              color: C.cream,
              textShadow: "0 0 22px rgba(246,232,168,.55)",
              opacity: callP,
              transform: `translateY(${(1 - callP) * 14}px)`,
            }}
          >
            {t(scene.callout.text)}
          </div>
        );
      })()}
    </>
  );
};
