import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Brand } from "../theme";

/**
 * Deterministic gradient + grid backdrop. No images required, so every scene
 * renders offline. Pass scene.asset to overlay a photo/video still.
 */
export const Backdrop: React.FC<{ brand: Brand; seed?: string }> = ({
  brand,
  seed = "",
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // slow drift for life, bounded and deterministic
  const drift = interpolate(frame, [0, durationInFrames], [0, 6]);
  const glow = interpolate(frame, [0, durationInFrames / 2, durationInFrames], [0.55, 0.75, 0.55]);

  // seed -> hue shift so consecutive scenes don't look identical
  const hash = [...seed].reduce((a, c) => a + c.charCodeAt(0), 0);
  const hue = hash % 40;

  return (
    <AbsoluteFill style={{ backgroundColor: brand.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at ${20 + drift}% 0%, ${brand.primary}55 0%, transparent 55%),
                       radial-gradient(100% 80% at ${95 - drift}% 100%, ${brand.accent}44 0%, transparent 60%),
                       linear-gradient(160deg, hsl(${230 + hue}, 45%, 9%) 0%, ${brand.bg} 60%)`,
          opacity: glow,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${brand.text}08 1px, transparent 1px),
                            linear-gradient(90deg, ${brand.text}08 1px, transparent 1px)`,
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(80% 70% at 50% 45%, black 30%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(80% 70% at 50% 45%, black 30%, transparent 85%)",
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(100% 100% at 50% 50%, transparent 45%, #000000aa 100%)`,
        }}
      />
    </AbsoluteFill>
  );
};
