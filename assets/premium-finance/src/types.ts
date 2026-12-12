import type { CameraSpec, MusicSpec } from "./fx/reelfx";
// Premium Finance (高级财经风) project schema. One project = one timeline,
// several locales. Every visible string is a Localized value so the source
// language and the Chinese version share timing, layout and media.

export type Localized = string | Record<string, string>;

export type Caption = {
  text: string;
  startMs: number;
  endMs: number;
  timestampMs: number | null;
  confidence: number | null;
  /** Keywords highlighted in the accent colour once spoken (exact substrings of text). */
  emphasis?: string[];
  /** Optional explicit token timings; otherwise derived from project.speech. */
  words?: { text?: string; startMs: number; endMs: number }[];
};

export type FontSpec = { family: string; src: string; weight?: string };

export type LocaleSpec = {
  direction: "ltr" | "rtl";
  /** Display font for titles and card headings. */
  display: FontSpec;
  /** Body font for captions, labels and numbers. */
  body: FontSpec;
  /** Font-size multiplier for display text (Arabic is usually 0.86–0.92). */
  displayScale?: number;
  captions: Caption[];
  outputName: string;
};

export type Box = { x: number; y: number; w: number; h: number };
export type PresenterMode = "full" | "card" | "circle" | "none";

export type Tone = "default" | "alert" | "gold" | "muted";

export type CardSpec = {
  title: Localized;
  kicker?: Localized;
  /** public/ relative image, ideally an object shot on black. */
  image?: string;
  /** seconds after scene start when the card enters */
  at: number;
  /** seconds after scene start when the card dims (superseded idea) */
  dimAt?: number;
  /** seconds after scene start when the card becomes the highlighted one */
  activeAt?: number;
  /** draws a thin red strike through the title */
  strikeAt?: number;
  tone?: Tone;
};

export type SeriesSpec = {
  label: Localized;
  /** normalised 0..1 points, evenly spaced on the x axis */
  values: number[];
  kind: "area" | "line" | "dashed";
  color: "blue" | "salmon" | "silver" | "red" | "cream" | "green";
  at: number;
  drawSeconds?: number;
};

export type BarSpec = {
  label: Localized;
  segments: { value: number; color: "blue" | "salmon" | "silver" | "graphite" | "slate" | "cream" }[];
  highlight?: boolean;
};

export type SceneKind =
  | "hook"
  | "stack"
  | "chain"
  | "lineChart"
  | "barChart"
  | "footage"
  | "pair"
  | "cta";

export type SceneSpec = {
  id: string;
  start: number;
  end: number;
  kind: SceneKind;
  presenter: PresenterMode;
  presenterBox?: Box;
  title?: Localized;
  kicker?: Localized;
  /** at what scene second the title lockup enters (default 0) */
  titleAt?: number;
  cards?: CardSpec[];
  /** lineChart */
  series?: SeriesSpec[];
  xLabels?: Localized[];
  highlight?: { from: number; to: number; at: number; label?: Localized };
  arrow?: { at: number };
  /** barChart */
  bars?: BarSpec[];
  legend?: { label: Localized; color: BarSpec["segments"][number]["color"] }[];
  callout?: { bar: number; text: Localized; at: number };
  unit?: Localized;
  barsAt?: number;
  /** left edge of the bar plot; raise it (e.g. 380) to leave room for a circle presenter */
  chartLeft?: number;
  /** footage */
  clips?: { src: string; at: number; trimBeforeSeconds?: number }[];
  /** cta sheet rows */
  rows?: { label: Localized; kicker?: Localized; at: number; emphasis?: boolean }[];
  keyword?: { text: Localized; label: Localized; at: number };
  /** small circular context badge (小lin “美伊冲突” sticker) */
  badge?: { src: string; label: Localized; x: number; y: number; at: number };
  /** optional small line under a chart, e.g. data source or period */
  note?: Localized;
};

export type SoundSpec = { src: string; start: number; volume: number };

export type Project = {
  schemaVersion: 1;
  style: "premium-finance";
  status: "draft" | "ready";
  durationSeconds: number;
  fps: number;
  width: 1080;
  height: 1920;
  sourceLocale: string;
  locales: Record<string, LocaleSpec>;
  /** Latin font used by English kicker lines in every locale */
  latin: FontSpec;
  speaker: {
    src: string;
    sourceWidth: number;
    sourceHeight: number;
    /** face centre in the source frame, 0..1 */
    faceX: number;
    faceY: number;
    /** Punch-in zoom + colour grade for the presenter; see src/fx/reelfx.tsx CameraSpec. */
    camera?: CameraSpec;
  };
  /** ASR word timings of the source voice (speech-timing.json); shared by every locale's word-by-word captions. */
  speech?: { text?: string; startMs: number; endMs: number }[];
  scenes: SceneSpec[];
  sounds?: SoundSpec[];
  /** Background music bed at a constant under-voice level (src/fx/reelfx.tsx MusicSpec). */
  music?: MusicSpec;
  cover: {
    title: Localized;
    accent?: Localized;
    kicker?: Localized;
    frameSeconds: number;
  };
};

const PATH_OK = /^assets\/[A-Za-z0-9._\-/]+$/;
const KINDS: SceneKind[] = [
  "hook",
  "stack",
  "chain",
  "lineChart",
  "barChart",
  "footage",
  "pair",
  "cta",
];
const MODES: PresenterMode[] = ["full", "circle"];

export const tr = (value: Localized | undefined, locale: string): string => {
  if (value === undefined) return "";
  if (typeof value === "string") return value;
  const text = value[locale];
  if (text === undefined) throw new Error(`Missing ${locale} text: ${JSON.stringify(value)}`);
  return text;
};

/** Visit every Localized value of the project (for validation and audits). */
export function localizedValues(p: Project): { path: string; value: Localized }[] {
  const out: { path: string; value: Localized }[] = [];
  const add = (path: string, v: Localized | undefined) => {
    if (v !== undefined) out.push({ path, value: v });
  };
  add("cover.title", p.cover.title);
  add("cover.accent", p.cover.accent);
  add("cover.kicker", p.cover.kicker);
  p.scenes.forEach((s, i) => {
    const b = `scenes.${i}(${s.id})`;
    add(`${b}.title`, s.title);
    add(`${b}.kicker`, s.kicker);
    add(`${b}.note`, s.note);
    add(`${b}.unit`, s.unit);
    s.cards?.forEach((c, j) => {
      add(`${b}.cards.${j}.title`, c.title);
      add(`${b}.cards.${j}.kicker`, c.kicker);
    });
    s.series?.forEach((c, j) => add(`${b}.series.${j}.label`, c.label));
    s.xLabels?.forEach((c, j) => add(`${b}.xLabels.${j}`, c));
    add(`${b}.highlight.label`, s.highlight?.label);
    s.bars?.forEach((c, j) => add(`${b}.bars.${j}.label`, c.label));
    s.legend?.forEach((c, j) => add(`${b}.legend.${j}.label`, c.label));
    add(`${b}.callout.text`, s.callout?.text);
    s.rows?.forEach((c, j) => {
      add(`${b}.rows.${j}.label`, c.label);
      add(`${b}.rows.${j}.kicker`, c.kicker);
    });
    add(`${b}.keyword.text`, s.keyword?.text);
    add(`${b}.keyword.label`, s.keyword?.label);
    add(`${b}.badge.label`, s.badge?.label);
  });
  return out;
}

export function mediaPaths(p: Project): string[] {
  const paths = [p.speaker.src, p.latin.src];
  for (const l of Object.values(p.locales)) paths.push(l.display.src, l.body.src);
  for (const s of p.scenes) {
    s.cards?.forEach((c) => c.image && paths.push(c.image));
    s.clips?.forEach((c) => paths.push(c.src));
    if (s.badge) paths.push(s.badge.src);
  }
  (p.sounds ?? []).forEach((s) => paths.push(s.src));
  if (p.music) paths.push(p.music.src);
  return [...new Set(paths)];
}

/** The circle has a 16-frame incoming morph; full screen cuts immediately. */
export function validatePresenterTimeline(p: Project): void {
  const fail = (message: string): never => { throw new Error(`project.json: ${message}`); };
  if (![p.durationSeconds, p.fps].every((v) => Number.isFinite(v) && v > 0)) fail("invalid duration or fps");
  const runs: {mode: PresenterMode; key: string; start: number; end: number}[] = [];
  let cursor = 0;
  for (const scene of p.scenes) {
    if (!MODES.includes(scene.presenter)) fail("presenter must be full or top-left circle; card/none are not permitted");
    if (![scene.start, scene.end].every(Number.isFinite) || scene.start < 0 || scene.end <= scene.start) fail("invalid presenter interval");
    const box = scene.presenterBox ?? {x:110,y:290,w:260,h:260};
    if (scene.presenter === "circle" &&
      (![box.x, box.y, box.w, box.h].every(Number.isFinite) || box.x < 100 || box.x > 300 || box.y < 270 || box.y > 500 || Math.min(box.w, box.h) < 220 || Math.min(box.w, box.h) > 420 || box.x + Math.min(box.w, box.h) > 930 || box.y + Math.min(box.w, box.h) > 1650))
      fail("circle presenter must remain readable at the top-left");
    const start = Math.round(scene.start * p.fps), end = Math.round(scene.end * p.fps);
    if (start !== cursor) fail("presenter timeline has a gap or overlap");
    const key = scene.presenter === "full" ? "full" : `circle:${box.x},${box.y},${Math.min(box.w,box.h)}`;
    const previous = runs[runs.length - 1];
    if (previous && previous.key === key && previous.end === start) previous.end = end;
    else runs.push({mode:scene.presenter,key,start,end});
    cursor = end;
  }
  if (cursor !== Math.ceil(p.durationSeconds * p.fps)) fail("presenter timeline must cover the full ending");
  runs.forEach((run) => {
    const incoming = run.mode === "full" ? 0 : 16;
    if (run.end - run.start - incoming <= 5 * p.fps) fail("each stable presenter layout must be strictly greater than 5 seconds after its incoming transition");
  });
  const minimum = Math.floor(5 * p.fps) + 1;
  if (Math.ceil(p.durationSeconds*p.fps) >= minimum*2+16 && !(runs.some((r)=>r.mode==="full") && runs.some((r)=>r.mode==="circle")))
    fail("video is long enough to include both full-screen and circle presenter layouts");
}

export function validateProject(p: Project): void {
  const fail = (m: string) => {
    throw new Error(`project.json: ${m}`);
  };
  if (p.schemaVersion !== 1 || p.style !== "premium-finance") fail("not a premium-finance v1 project");
  if (p.width !== 1080 || p.height !== 1920) fail("output must be 1080x1920");
  if (!(p.durationSeconds > 0) || !(p.fps > 0)) fail("invalid duration or fps");
  validatePresenterTimeline(p);
  const locales = Object.keys(p.locales);
  if (!locales.includes(p.sourceLocale)) fail("sourceLocale must be one of locales");
  for (const src of mediaPaths(p))
    if (!PATH_OK.test(src) || src.includes("..")) fail(`media path must be public-relative under assets/: ${src}`);
  for (const [code, l] of Object.entries(p.locales)) {
    if (!/^[a-zA-Z0-9-]+$/.test(code)) fail(`bad locale code ${code}`);
    if (!l.outputName?.trim() || /[<>:"/\\|?*\u0000-\u001f]/u.test(l.outputName) || /[. ]$/.test(l.outputName)) fail(`bad outputName for ${code}`);
    let last = 0;
    l.captions.forEach((c, i) => {
      if (!c.text.trim()) fail(`${code} caption ${i + 1} empty`);
      if (c.startMs < last - 1 || c.endMs <= c.startMs) fail(`${code} caption ${i + 1} overlaps or is reversed`);
      if (c.endMs > p.durationSeconds * 1000 + 1) fail(`${code} caption ${i + 1} exceeds duration`);
      if (c.emphasis && (!Array.isArray(c.emphasis) || c.emphasis.some((e) => typeof e !== "string" || !e.trim() || !c.text.includes(e))))
        fail(`${code} caption ${i + 1} emphasis must be non-empty substrings of its text`);
      last = c.endMs;
    });
  }
  if (p.music) {
    if (!(p.music.volume === undefined || (p.music.volume >= 0 && p.music.volume <= 0.6)))
      fail("music.volume must be 0–0.6; the voice must stay dominant.");
    if (!(p.music.duck === undefined || (p.music.duck >= 0 && p.music.duck <= 0.7)))
      fail("music.duck must be 0–0.7 for the low background level.");
  }
  const cam = p.speaker.camera;
  if (cam?.punchScale !== undefined && !(cam.punchScale >= 1 && cam.punchScale <= 1.25)) fail("speaker.camera.punchScale must be within 1–1.25");
  for (const pu of cam?.punches ?? [])
    if (!(pu.end > pu.start && pu.start >= 0 && pu.scale >= 1 && pu.scale <= 1.25)) fail("speaker.camera.punches need start < end and scale 1–1.25");
  let lastSpeech = -1;
  for (const w of p.speech ?? []) {
    if (!Number.isFinite(w.startMs) || !Number.isFinite(w.endMs) || w.endMs < w.startMs || w.startMs < lastSpeech) fail("project.speech must be ordered word timings in ms");
    lastSpeech = w.startMs;
  }
  const ids = new Set<string>();
  let lastEnd = 0;
  for (const s of p.scenes) {
    if (ids.has(s.id)) fail(`duplicate scene id ${s.id}`);
    ids.add(s.id);
    if (!KINDS.includes(s.kind)) fail(`unknown scene kind ${s.kind} in ${s.id}`);
    if (!MODES.includes(s.presenter)) fail(`unknown presenter mode in ${s.id}`);
    if (s.start < lastEnd - 1e-6 || s.end <= s.start || s.end > p.durationSeconds + 1e-6)
      fail(`scene ${s.id} overlaps, is reversed or exceeds duration`);
    lastEnd = s.end;
    const len = s.end - s.start;
    const late = (at: number | undefined, what: string) => {
      if (at !== undefined && (at < 0 || at >= len)) fail(`${s.id}: ${what} at ${at}s is outside the scene`);
    };
    late(s.titleAt, "title");
    s.cards?.forEach((c, i) => {
      late(c.at, `card ${i}`);
      late(c.dimAt, `card ${i} dim`);
      late(c.activeAt, `card ${i} active`);
      late(c.strikeAt, `card ${i} strike`);
    });
    if (s.kind === "lineChart") {
      if (!s.series?.length) fail(`${s.id}: lineChart needs series`);
      s.series!.forEach((x) => {
        if (x.values.length < 2 || x.values.some((v) => v < 0 || v > 1)) fail(`${s.id}: series values must be 0..1, ≥2 points`);
      });
    }
    if (s.kind === "barChart" && !s.bars?.length) fail(`${s.id}: barChart needs bars`);
    if (s.kind === "footage" && !s.clips?.length) fail(`${s.id}: footage needs clips`);
    if ((s.kind === "stack" || s.kind === "chain" || s.kind === "pair") && !s.cards?.length)
      fail(`${s.id}: ${s.kind} needs cards`);
  }
  for (const { path, value } of localizedValues(p)) {
    if (typeof value === "string") continue;
    for (const code of locales)
      if (typeof value[code] !== "string" || !value[code].trim()) fail(`${path} lacks ${code} text`);
  }
  (p.sounds ?? []).forEach((s, i) => {
    if (s.start < 0 || s.start >= p.durationSeconds || s.volume <= 0 || s.volume > 1) fail(`sound ${i} invalid`);
  });
}
