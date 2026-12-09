import { useLocale } from "./Locale";
import React from "react";
import {
  AbsoluteFill,
  Interactive,
  Sequence,
  Track,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio, Video } from "@remotion/media";
import { Paper, blue, clamp, ease } from "./Design";
import {
  SalaryMyth,
  Lifestyle,
  Balance,
  Growth,
  WorkingMoney,
  NetWorth,
  FullscreenWords,
} from "./Scenes";
import captions from "./captions.json";
import chineseCaptions from "./captions.zh.json";

// One persistent video follows the source clock through every layout change.
export const Presenter: React.FC = () => {
  const f = useCurrentFrame();
  const p = interpolate(
    f,
    [32, 51, 321, 337, 430, 450, 745, 760, 857, 878],
    [0, 1, 1, 0, 0, 1, 1, 0, 0, 1],
    { ...clamp, easing: ease },
  );
  return (
    <div
      data-presenter="always-visible"
      style={{
        position: "absolute",
        zIndex: 20,
        left: 64 * p,
        top: 112 * p,
        width: 1080 - 780 * p,
        height: 1920 - 1620 * p,
        borderRadius: 150 * p,
        overflow: "hidden",
        border: `${5 * p}px solid #fff`,
        boxShadow: p > 0.8 ? "0 12px 32px #10151035" : "none",
      }}
    >
      <Video
        name="Continuous presenter"
        src={staticFile("assets/presenter/talk.mp4")}
        muted
        objectFit="fill"
        style={{
          position: "absolute",
          left: 0,
          top: -55 * p,
          width: "100%",
          height: ((1080 - 780 * p) * 1934) / 1080,
        }}
      />
    </div>
  );
};

export const Captions: React.FC = () => {
  const { chinese, dir, lang } = useLocale();

  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const time = (f / fps) * 1000;
  const page = (chinese ? chineseCaptions : captions).pages.find(
    (c) => time >= c.startMs && time < c.endMs,
  );
  if (!page || time < 1100) return null;
  const age = f - (page.startMs / 1000) * fps;
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 40,
        left: 55,
        right: 55,
        bottom: 150,
        display: "flex",
        justifyContent: "center",
        translate: `0 ${interpolate(age, [0, 5], [10, 0], clamp)}px`,
      }}
    >
      <Interactive.Div
        name="SRT Arabic captions"
        dir={dir}
        lang={lang}
        style={{
          fontSize: 61,
          fontWeight: 650,
          lineHeight: 1.65,
          whiteSpace: "pre-line",
          textAlign: "center",
          color: "#fff",
          backgroundColor: "#111310",
          borderRadius: 14,
          padding: "14px 27px 20px",
          maxWidth: 970,
          boxShadow: "0 8px 25px #0002",
        }}
      >
        {page.text}
      </Interactive.Div>
    </div>
  );
};

const Progress: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 50,
        left: 62,
        right: 62,
        bottom: 76,
        height: 4,
        backgroundColor: "#b8b7ad66",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: `${(f / 1067) * 100}%`,
          height: "100%",
          backgroundColor: blue,
        }}
      />
    </div>
  );
};

export const WealthReel: React.FC = () => {
  const { fontFamily } = useLocale();
  return (
    <AbsoluteFill style={{ fontFamily, color: "#111310" }}>
      <Paper />
      <Track name="Custom Remotion scenes">
        <Sequence
          name="High salary does not equal wealth"
          from={37}
          durationInFrames={110}
        >
          <SalaryMyth />
        </Sequence>
        <Sequence name="Lifestyle inflation" from={147} durationInFrames={178}>
          <Lifestyle />
        </Sequence>
        <Sequence
          name="Savings assets and debts"
          from={437}
          durationInFrames={124}
        >
          <Balance />
        </Sequence>
        <Sequence
          name="Consistent saving and investing"
          from={561}
          durationInFrames={191}
        >
          <Growth />
        </Sequence>
        <Sequence name="Money works for you" from={861} durationInFrames={101}>
          <WorkingMoney />
        </Sequence>
        <Sequence name="Net worth worksheet" from={962} durationInFrames={106}>
          <NetWorth />
        </Sequence>
      </Track>
      <Presenter />
      <Track name="Full frame presenter typography">
        <Sequence name="Opening hook" durationInFrames={37}>
          <FullscreenWords mode="hook" />
        </Sequence>
        <Sequence name="True wealth" from={325} durationInFrames={112}>
          <FullscreenWords mode="truth" />
        </Sequence>
        <Sequence name="What remains" from={752} durationInFrames={109}>
          <FullscreenWords mode="question" />
        </Sequence>
      </Track>
      <Captions />
      <Progress />
      <Audio
        name="Original Arabic voice"
        src={staticFile("assets/presenter/voice.wav")}
        volume={1}
      />
      <Track name="Soft transition accents">
        <Audio
          name="Opening paper whoosh"
          src={staticFile("assets/sfx/soft-whoosh.wav")}
          from={37}
          durationInFrames={6}
          volume={0.12}
        />
        <Audio
          name="Chart whoosh"
          src={staticFile("assets/sfx/soft-whoosh.wav")}
          from={147}
          durationInFrames={6}
          volume={0.1}
        />
        <Audio
          name="Assets entry"
          src={staticFile("assets/sfx/soft-click.wav")}
          from={472}
          durationInFrames={7}
          volume={0.16}
        />
        <Audio
          name="Debts entry"
          src={staticFile("assets/sfx/soft-click.wav")}
          from={513}
          durationInFrames={7}
          volume={0.14}
        />
        <Audio
          name="Growth whoosh"
          src={staticFile("assets/sfx/soft-whoosh.wav")}
          from={561}
          durationInFrames={6}
          volume={0.1}
        />
        <Audio
          name="Comment confirmation"
          src={staticFile("assets/sfx/soft-click.wav")}
          from={887}
          durationInFrames={7}
          volume={0.15}
        />
        <Audio
          name="Worksheet reveal"
          src={staticFile("assets/sfx/success.wav")}
          from={984}
          durationInFrames={49}
          volume={0.07}
        />
      </Track>
    </AbsoluteFill>
  );
};
