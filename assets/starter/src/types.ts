import type { CameraSpec, MusicSpec } from "./fx/reelfx";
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
export type PhotoSpec = {
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  at?: number;
  label?: string;
};
export type SceneSpec = {
  id: string;
  start: number;
  end: number;
  presenter: "full" | "avatar";
  kind: "title" | "comparison" | "balance" | "growth" | "cta" | "custom";
  title: string;
  accent?: string;
  subtitle?: string;
  operator?: string;
  items?: { label: string; value?: number; color?: string }[];
  photos?: PhotoSpec[];
  footage?: {
    src: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    opacity?: number;
    trimBeforeSeconds?: number;
    loop?: boolean;
  };
  emoji?: { identity: string; src: string; x: number; y: number; size: number; at?: number }[];
  customKey?: string;
};
export type Project = {
  schemaVersion: 1;
  status: "draft" | "ready";
  durationSeconds: number;
  fps: number;
  width: 1080;
  height: 1920;
  language: string;
  direction: "rtl" | "ltr";
  font: { family: string; src?: string; weight?: string };
  speaker: {
    src: string;
    sourceWidth: number;
    sourceHeight: number;
    voiceSrc?: string;
    avatar?: {
      x?: number;
      y?: number;
      size?: number;
      focusX?: number;
      focusY?: number;
    };
    /** Punch-in zoom + colour grade for the presenter; see src/fx/reelfx.tsx CameraSpec. */
    camera?: CameraSpec;
  };
  captions: Caption[];
  /** ASR word timings (text optional) from transcribe_video.py speech-timing.json; drives word-by-word captions. */
  speech?: { text?: string; startMs: number; endMs: number }[];
  scenes: SceneSpec[];
  paperBreaks?: number[];
  sounds?: { src: string; start: number; volume: number }[];
  /** Background music bed at a constant under-voice level (src/fx/reelfx.tsx MusicSpec). */
  music?: MusicSpec;
  cover: { title: string; accent?: string; frameSeconds?: number };
  outputName: string;
};

export function assetPath(value: string): string {
  if (
    !value ||
    /^(?:[a-z]+:|[\\/])/i.test(value) ||
    value.split(/[\\/]/).some((p) => p === "..")
  )
    throw new Error(`Use a path relative to public/: ${value}`);
  return value.replace(/\\/g, "/");
}
export function validateProject(p: Project): void {
  if (p.schemaVersion !== 1)
    throw new Error("Unsupported project schemaVersion; use 1.");
  if (!["draft", "ready"].includes(p.status))
    throw new Error("Set project.status to draft or ready.");
  if (p.width !== 1080 || p.height !== 1920)
    throw new Error("This style requires 1080 × 1920 (9:16).");
  if (
    !Number.isFinite(p.durationSeconds) ||
    p.durationSeconds <= 0 ||
    !Number.isInteger(p.fps) ||
    p.fps < 1 ||
    p.fps > 120
  )
    throw new Error("Invalid durationSeconds or fps.");
  if (!["ltr", "rtl"].includes(p.direction) || !p.font?.family || !p.language)
    throw new Error("Set language, direction and font.family.");
  if (
    !(
      Number.isFinite(p.speaker?.sourceWidth) &&
      Number.isFinite(p.speaker?.sourceHeight) &&
      p.speaker.sourceWidth > 0 &&
      p.speaker.sourceHeight > 0
    )
  )
    throw new Error("Set speaker source dimensions from ffprobe.");
  assetPath(p.speaker.src);
  if (p.speaker.voiceSrc) assetPath(p.speaker.voiceSrc);
  if (p.font.src) assetPath(p.font.src);
  if (!p.outputName?.trim() || /[<>:"/\\|?*\u0000-\u001f]/u.test(p.outputName) || /[. ]$/.test(p.outputName))
    throw new Error(
      "Use a portable outputName (no path separators or reserved characters), e.g. <video name>_包装后.",
    );
  const ids = new Set<string>();
  const emojiIds = new Set<string>();
  const emojiFiles = new Set<string>();
  const presenterRuns: {mode: string; start: number; end: number}[] = [];
  let previousEnd = 0;
  for (const s of p.scenes) {
    if (!s.id || ids.has(s.id))
      throw new Error("Every scene needs a unique id.");
    ids.add(s.id);
    if (
      !Number.isFinite(s.start) ||
      !Number.isFinite(s.end) ||
      s.start < 0 ||
      s.start < previousEnd - 0.0001 ||
      s.end <= s.start ||
      s.end > p.durationSeconds + 0.001
    )
      throw new Error(`Scene timing invalid or overlapping: ${s.id}`);
    if (
      !["full", "avatar"].includes(s.presenter) ||
      !["title", "comparison", "balance", "growth", "cta", "custom"].includes(
        s.kind,
      )
    )
      throw new Error(`Unknown presenter or scene kind: ${s.id}`);
    if (
      (s.kind === "comparison" || s.kind === "balance") &&
      s.items?.length !== 2
    )
      throw new Error(`${s.kind} requires exactly two labelled items: ${s.id}`);
    for (const item of s.items ?? []) {
      if (
        item.value !== undefined &&
        (!Number.isFinite(item.value) || item.value < 0)
      )
        throw new Error(`Negative/nonfinite chart value: ${s.id}`);
    }
    for (const photo of s.photos ?? []) {
      assetPath(photo.src);
      if (
        !(
          [
            photo.x,
            photo.y,
            photo.width,
            photo.height,
            photo.at ?? 0,
            photo.angle ?? 0,
          ].every(Number.isFinite) &&
          photo.width > 0 &&
          photo.height > 0 &&
          (photo.at ?? 0) >= 0
        )
      )
        throw new Error(`Invalid photo dimensions: ${s.id}`);
    }
    if (s.footage) {
      assetPath(s.footage.src);
      if (
        s.footage.trimBeforeSeconds !== undefined &&
        (!Number.isFinite(s.footage.trimBeforeSeconds) ||
          s.footage.trimBeforeSeconds < 0)
      )
        throw new Error("Footage trimBeforeSeconds must be nonnegative.");
      if (
        s.footage.opacity !== undefined &&
        (!Number.isFinite(s.footage.opacity) ||
          s.footage.opacity < 0 ||
          s.footage.opacity > 1)
      )
        throw new Error("Footage opacity must be between 0 and 1.");
      if (
        ![
          s.footage.x ?? 52,
          s.footage.y ?? 760,
          s.footage.width ?? 976,
          s.footage.height ?? 660,
        ].every(Number.isFinite) ||
        (s.footage.width ?? 976) <= 0 ||
        (s.footage.height ?? 660) <= 0
      )
        throw new Error("Invalid footage geometry.");
    }
    for (const emoji of s.emoji ?? []) {
      assetPath(emoji.src);
      const supplied = emoji.identity?.trim().toLowerCase();
      const raw = supplied && /[^\x00-\x7f]/.test(supplied)
        ? Array.from(supplied).filter((part) => part.codePointAt(0) !== 0xfe0f).map((part) => part.codePointAt(0)!.toString(16)).join("_")
        : supplied?.replace(/u\+/g, "").replace(/^emoji_u/, "").replace(/[-\s]+/g, "_");
      const identity = raw && /^[0-9a-f]+(?:_[0-9a-f]+)*$/.test(raw)
        ? raw.split("_").filter((part) => part !== "fe0f").map((part) => parseInt(part, 16).toString(16)).join("_")
        : raw;
      if (!identity || emojiIds.has(identity) || emojiFiles.has(emoji.src))
        throw new Error("Each Emoji needs a unique identity and may appear only once per video.");
      emojiIds.add(identity);
      emojiFiles.add(emoji.src);
      if (
        ![emoji.x, emoji.y, emoji.size, emoji.at ?? 0].every(Number.isFinite) ||
        emoji.size <= 0 ||
        (emoji.at ?? 0) < 0
      )
        throw new Error("Invalid emoji geometry or delay.");
    }
    const startFrame = Math.round(s.start * p.fps);
    const endFrame = Math.round(s.end * p.fps);
    const previousFrame = Math.round(previousEnd * p.fps);
    if (startFrame !== previousFrame)
      throw new Error("Presenter timeline must cover the video without gaps.");
    const run = presenterRuns[presenterRuns.length - 1];
    if (run && run.mode === s.presenter) run.end = endFrame;
    else presenterRuns.push({mode: s.presenter, start: startFrame, end: endFrame});
    previousEnd = s.end;
  }
  if (!presenterRuns.length || Math.round(previousEnd * p.fps) !== Math.ceil(p.durationSeconds * p.fps))
    throw new Error("Presenter timeline must include the full ending.");
  for (const run of presenterRuns) {
    const transitionFrames = run.mode === "avatar" ? 18 : 0;
    if (run.end - run.start - transitionFrames <= 5 * p.fps)
      throw new Error("Each full/avatar layout must remain stable for strictly more than 5 seconds after its incoming transition (avatar 18 frames; full cut 0). ");
  }
  let lastCaptionEnd = 0;
  for (const c of p.captions) {
    if (
      typeof c.text !== "string" ||
      !c.text.trim() ||
      !Number.isFinite(c.startMs) ||
      !Number.isFinite(c.endMs) ||
      c.startMs < 0 ||
      c.startMs < lastCaptionEnd - 1 ||
      c.endMs <= c.startMs ||
      c.endMs > p.durationSeconds * 1000 + 40
    )
      throw new Error("Invalid/overlapping caption times.");
    if (c.emphasis && (!Array.isArray(c.emphasis) || c.emphasis.some((e) => typeof e !== "string" || !e.trim() || !c.text.includes(e))))
      throw new Error(`Caption emphasis must be non-empty substrings of the caption text: ${c.text.slice(0, 24)}`);
    lastCaptionEnd = c.endMs;
  }
  if (p.music) {
    if (!(p.music.volume === undefined || (p.music.volume >= 0 && p.music.volume <= 0.6)))
      throw new Error("music.volume must be 0–0.6; the voice must stay dominant.");
    if (!(p.music.duck === undefined || (p.music.duck >= 0 && p.music.duck <= 0.7)))
      throw new Error("music.duck must be 0–0.7 for the low background level.");
  }
  if (p.music) assetPath(p.music.src);
  const cam = p.speaker.camera;
  if (cam) {
    if (cam.punchScale !== undefined && !(cam.punchScale >= 1 && cam.punchScale <= 1.25))
      throw new Error("speaker.camera.punchScale must be within 1–1.25 so the face stays framed.");
    for (const pu of cam.punches ?? [])
      if (!(pu.end > pu.start && pu.start >= 0 && pu.scale >= 1 && pu.scale <= 1.25))
        throw new Error("speaker.camera.punches need start < end and scale 1–1.25.");
  }
  let lastSpeech = -1;
  for (const w of p.speech ?? []) {
    if (!Number.isFinite(w.startMs) || !Number.isFinite(w.endMs) || w.endMs < w.startMs || w.startMs < lastSpeech)
      throw new Error("project.speech must be ordered word timings in milliseconds.");
    lastSpeech = w.startMs;
  }
  for (const sound of p.sounds ?? []) {
    assetPath(sound.src);
    if (
      !Number.isFinite(sound.start) ||
      !Number.isFinite(sound.volume) ||
      sound.start < 0 ||
      sound.start >= p.durationSeconds ||
      sound.volume < 0 ||
      sound.volume > 1
    )
      throw new Error("Invalid sound timing or volume.");
  }
  const a = p.speaker.avatar;
  if (
    a &&
    (![
      a.x ?? 64,
      a.y ?? 112,
      a.size ?? 300,
      a.focusX ?? 0.5,
      a.focusY ?? 0.35,
    ].every(Number.isFinite) ||
      (a.x ?? 64) < 0 ||
      (a.y ?? 112) < 0 ||
      (a.x ?? 64) > 200 ||
      (a.y ?? 112) > 400 ||
      (a.x ?? 64) + (a.size ?? 300) > 1080 ||
      (a.y ?? 112) + (a.size ?? 300) > 1920 ||
      (a.size ?? 300) < 220 ||
      (a.size ?? 300) > 400 ||
      (a.focusX ?? 0.5) < 0 ||
      (a.focusX ?? 0.5) > 1 ||
      (a.focusY ?? 0.35) < 0 ||
      (a.focusY ?? 0.35) > 1)
  )
    throw new Error(
      "Avatar must fit at upper left (x 0–200, y 0–400), size 220–400 px, focus coordinates 0–1; all finite.",
    );
  for (const at of p.paperBreaks ?? [])
    if (!Number.isFinite(at) || at < 0 || at >= p.durationSeconds)
      throw new Error("paperBreaks must be seconds within the video.");
}

export function mediaPaths(p: Project): string[] {
  return [
    ...new Set(
      [
        p.speaker.src,
        p.speaker.voiceSrc,
        p.font.src,
        ...p.scenes.flatMap((s) => [
          ...(s.photos?.map((x) => x.src) ?? []),
          s.footage?.src,
          ...(s.emoji?.map((x) => x.src) ?? []),
        ]),
        ...(p.sounds ?? []).map((x) => x.src),
        p.music?.src,
      ].filter((s): s is string => Boolean(s)),
    ),
  ];
}
