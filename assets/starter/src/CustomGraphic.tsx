import React from "react";
import { useCurrentFrame } from "remotion";
import { enter, palette } from "./Design";
import type { SceneSpec } from "./types";

// Add semantic variants here, then set scene.customKey. Replace this relationship
// with a diagram that explains the actual script; do not simply rename its labels.
export const CustomGraphic: React.FC<{
  scene: SceneSpec;
  direction: "rtl" | "ltr";
}> = ({ scene, direction }) => {
  const f = useCurrentFrame();
  if (scene.customKey !== "relationship")
    throw new Error(
      `Implement custom graphic before rendering: ${scene.customKey ?? scene.id}`,
    );
  const labels = scene.items?.map((x) => x.label) ?? [];
  if (labels.length !== 2)
    throw new Error("relationship custom graphic needs two item labels.");
  const ordered = direction === "rtl" ? [...labels].reverse() : labels;
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 850,
        display: "flex",
        alignItems: "center",
        gap: 30,
      }}
    >
      <div
        dir={direction}
        style={{
          flex: 1,
          padding: "55px 24px",
          background: "#fff",
          border: "3px solid #2462ea",
          borderRadius: 18,
          fontSize: 62,
          fontWeight: 800,
          textAlign: "center",
          opacity: enter(f, 4),
        }}
      >
        {ordered[0]}
      </div>
      <svg width={120} height={60} style={{ flexShrink: 0 }}>
        <path
          d={
            direction === "rtl"
              ? "M115 30H5M35 7L5 30L35 53"
              : "M5 30H115M85 7L115 30L85 53"
          }
          fill="none"
          stroke={palette.red}
          strokeWidth={8}
          strokeLinecap="round"
          strokeDasharray={200}
          strokeDashoffset={200 * (1 - enter(f, 14, 20))}
        />
      </svg>
      <div
        dir={direction}
        style={{
          flex: 1,
          padding: "55px 24px",
          background: palette.blue,
          color: "#fff",
          borderRadius: 18,
          fontSize: 62,
          fontWeight: 800,
          textAlign: "center",
          opacity: enter(f, 25),
        }}
      >
        {ordered[1]}
      </div>
    </div>
  );
};
