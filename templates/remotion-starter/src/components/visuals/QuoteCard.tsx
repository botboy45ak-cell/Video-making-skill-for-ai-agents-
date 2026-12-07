import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Brand, FONT_STACK, SceneProp } from "../../theme";

export const QuoteCard: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const appear = interpolate(frame, [0, 14], [0, 1], { extrapolateRight: "clamp" });
  const bar = interpolate(frame, [4, 26], [0, 1], { extrapolateRight: "clamp" });

  // attribution is explicit (scene.items[0]) — never derived from narration
  const attribution = scene.items && scene.items.length > 0 ? scene.items[0] : null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 14%",
        fontFamily: FONT_STACK,
        color: brand.text,
        opacity: appear,
      }}
    >
      <div style={{ display: "flex", gap: 40, alignItems: "stretch", maxWidth: 1320 }}>
        <div
          style={{
            width: 8,
            borderRadius: 999,
            background: `linear-gradient(180deg, ${brand.accent}, ${brand.primary})`,
            transform: `scaleY(${bar})`,
            transformOrigin: "top",
          }}
        />
        <div>
          <div
            style={{
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: 92,
              lineHeight: 1.14,
              letterSpacing: -1.5,
              fontStyle: "italic",
            }}
          >
            “{scene.onScreen}”
          </div>
          {attribution ? (
            <div
              style={{
                marginTop: 32,
                fontSize: 28,
                letterSpacing: 3,
                textTransform: "uppercase",
                opacity: 0.55,
              }}
            >
              {attribution}
            </div>
          ) : null}
        </div>
      </div>
    </AbsoluteFill>
  );
};
