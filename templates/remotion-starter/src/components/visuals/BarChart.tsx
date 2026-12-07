import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Brand, FONT_STACK, SceneProp } from "../../theme";

/**
 * Bars derived from scene.items as "Label 40%" strings.
 * Falls back to even bars if no percentages are present.
 */
export const BarChart: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const items = scene.items ?? [];
  const data = items.map((raw, i) => {
    const m = raw.match(/([\d.]+)\s*%?$/);
    const value = m ? parseFloat(m[1]) : 20 + i * 15;
    return { label: raw.replace(/[\d.]+%?$/, "").trim() || raw, value: Math.min(100, value) };
  });
  const max = Math.max(100, ...data.map((d) => d.value));

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 12%",
        fontFamily: FONT_STACK,
        color: brand.text,
      }}
    >
      <div style={{ fontSize: 26, letterSpacing: 4, textTransform: "uppercase", color: brand.accent, marginBottom: 40 }}>
        {scene.onScreen}
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 48, height: 520 }}>
        {data.map((d, i) => {
          const pct = (d.value / max) * 100;
          const h = interpolate(frame, [10 + i * 6, 34 + i * 6], [0, pct], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          return (
            <div key={`${d.label}-${i}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
              <div style={{ fontSize: 34, fontWeight: 700, opacity: h > 1 ? 1 : 0, fontVariantNumeric: "tabular-nums" }}>
                {Math.round(d.value)}%
              </div>
              <div
                style={{
                  width: 96,
                  height: `${(h / 100) * 480}px`,
                  borderRadius: 12,
                  background: `linear-gradient(180deg, ${brand.accent}, ${brand.primary})`,
                  boxShadow: `0 0 40px ${brand.primary}55`,
                }}
              />
              <div style={{ fontSize: 24, opacity: 0.8, maxWidth: 140, textAlign: "center" }}>{d.label}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
