import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Brand, FONT_STACK, SceneProp } from "../../theme";

/**
 * Big animated number parsed from on_screen ("87% faster" counts to 87).
 * The remaining text becomes the label underneath.
 */
export const StatCounter: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const match = scene.onScreen.match(/(\d+(?:\.\d+)?)/);
  const target = match ? parseFloat(match[1]) : 100;
  const decimals = match && match[1].includes(".") ? 1 : 0;
  const label = match
    ? scene.onScreen.replace(match[0], "").replace(/^[\s·:—-]+/, "").trim()
    : scene.onScreen;

  const value = interpolate(frame, [8, 54], [0, target], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const appear = interpolate(frame, [0, 12], [0, 1], { extrapolateRight: "clamp" });
  const labelIn = interpolate(frame, [24, 40], [0, 1], { extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT_STACK,
        color: brand.text,
        opacity: appear,
        gap: 8,
      }}
    >
      <div
        style={{
          fontSize: 340,
          fontWeight: 850,
          letterSpacing: -14,
          lineHeight: 1,
          fontVariantNumeric: "tabular-nums",
          background: `linear-gradient(180deg, ${brand.text} 30%, ${brand.accent})`,
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
        }}
      >
        {value.toFixed(decimals)}
      </div>
      {label ? (
        <div
          style={{
            fontSize: 46,
            letterSpacing: 1,
            opacity: labelIn * 0.85,
            transform: `translateY(${(1 - labelIn) * 12}px)`,
          }}
        >
          {label}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
