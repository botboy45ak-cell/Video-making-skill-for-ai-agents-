import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Brand, FONT_STACK, SceneProp } from "../../theme";

export const KineticTitle: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const words = (scene.onScreen || "").split(" ").filter(Boolean);
  const isVertical = height > 1400;
  const size = isVertical ? 96 : 132;

  const enter = spring({ frame, fps, config: { damping: 14, mass: 0.5, stiffness: 170 } });
  const drift = interpolate(frame, [0, scene.durationInFrames], [1, 1.015], {
    extrapolateRight: "clamp",
  });
  const rule = interpolate(frame, [8, 30], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 9%",
        fontFamily: FONT_STACK,
        color: brand.text,
      }}
    >
      <div
        style={{
          fontSize: size,
          fontWeight: 800,
          letterSpacing: -4,
          lineHeight: 1.05,
          textAlign: "center",
          transform: `scale(${(0.92 + enter * 0.08) * drift})`,
          opacity: enter,
          textWrap: "balance" as never,
        }}
      >
        {words.map((w, i) => {
          const d = 2 + i * 3;
          const a = interpolate(frame, [d, d + 8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const y = interpolate(frame, [d, d + 10], [24, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <React.Fragment key={`${w}-${i}`}>
            <span
              style={{
                display: "inline-block",
                opacity: a,
                transform: `translateY(${y}px)`,
                marginRight: 22,
                background:
                  i === words.length - 1
                    ? `linear-gradient(100deg, ${brand.accent}, ${brand.primary})`
                    : undefined,
                WebkitBackgroundClip: i === words.length - 1 ? "text" : undefined,
                WebkitTextFillColor: i === words.length - 1 ? "transparent" : undefined,
              }}
            >
              {w}
            </span>{" "}
            </React.Fragment>
          );
        })}
      </div>
      <div
        style={{
          marginTop: 40,
          height: 6,
          width: 220 * rule,
          borderRadius: 999,
          background: `linear-gradient(90deg, ${brand.accent}, ${brand.primary})`,
        }}
      />
    </AbsoluteFill>
  );
};
