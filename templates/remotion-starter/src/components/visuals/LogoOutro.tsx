import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Brand, FONT_STACK } from "../../theme";
import { SceneProp } from "../../theme";

export const LogoOutro: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  const text = spring({ frame: frame - 8, fps, config: { damping: 200 } });
  const cta = spring({ frame: frame - 18, fps, config: { damping: 200 } });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        fontFamily: FONT_STACK,
        color: brand.text,
        gap: 26,
      }}
    >
      <div
        style={{
          width: 120,
          height: 120,
          borderRadius: 32,
          transform: `scale(${logo}) rotate(${(1 - logo) * -12}deg)`,
          background: `linear-gradient(135deg, ${brand.accent}, ${brand.primary})`,
          boxShadow: `0 30px 90px ${brand.primary}66`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 52,
          fontWeight: 800,
          color: brand.bg,
        }}
      >
        ▶
      </div>
      <div style={{ fontSize: 64, fontWeight: 800, letterSpacing: -1.5, opacity: text, transform: `translateY(${(1 - text) * 16}px)` }}>
        {scene.onScreen}
      </div>
      <div
        style={{
          opacity: cta,
          transform: `translateY(${(1 - cta) * 12}px)`,
          padding: "16px 34px",
          borderRadius: 999,
          border: `1px solid ${brand.accent}66`,
          background: `${brand.primary}22`,
          fontSize: 28,
          letterSpacing: 0.5,
        }}
      >
        {scene.narration}
      </div>
    </AbsoluteFill>
  );
};
