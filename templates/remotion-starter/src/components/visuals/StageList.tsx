import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Brand, FONT_STACK, MONO_STACK, SceneProp } from "../../theme";

/**
 * Numbered rows that reveal in sequence; an animated highlight walks the list.
 * Uses scene.items if provided, else splits on_screen into rows.
 */
export const StageList: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames, height } = useVideoConfig();
  const rows = (scene.items && scene.items.length > 0
    ? scene.items
    : scene.onScreen.split(/[,;]|\band\b/).map((s) => s.trim()).filter(Boolean)
  ).slice(0, 8);

  const active = Math.min(
    rows.length - 1,
    Math.floor(((frame - 10) / Math.max(1, durationInFrames - 30)) * rows.length),
  );
  const isVertical = height > 1400;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        padding: isVertical ? "0 8%" : "0 12%",
        fontFamily: FONT_STACK,
        color: brand.text,
      }}
    >
      <div
        style={{
          fontSize: isVertical ? 26 : 24,
          letterSpacing: 4,
          textTransform: "uppercase",
          color: brand.accent,
          marginBottom: 28,
          fontWeight: 700,
        }}
      >
        {scene.onScreen}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: isVertical ? 16 : 18 }}>
        {rows.map((row, i) => {
          const delay = 6 + i * 5;
          const s = spring({ frame: frame - delay, fps, config: { damping: 200 } });
          const on = i === active;
          return (
            <div
              key={`${row}-${i}`}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 24,
                opacity: interpolate(s, [0, 1], [0, on ? 1 : 0.68]),
                transform: `translateX(${(1 - s) * -32}px)`,
                padding: isVertical ? "16px 20px" : "14px 22px",
                borderRadius: 16,
                background: on ? `${brand.primary}22` : "transparent",
                border: `1px solid ${on ? brand.primary + "66" : brand.text + "1f"}`,
              }}
            >
              <span
                style={{
                  fontFamily: MONO_STACK,
                  fontSize: isVertical ? 24 : 22,
                  color: on ? brand.accent : brand.text + "88",
                  minWidth: isVertical ? 44 : 40,
                }}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                style={{
                  fontSize: isVertical ? 40 : 42,
                  fontWeight: on ? 700 : 500,
                  letterSpacing: -0.5,
                }}
              >
                {row}
              </span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
