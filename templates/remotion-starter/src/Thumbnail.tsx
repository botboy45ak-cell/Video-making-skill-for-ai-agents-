import { AbsoluteFill } from "remotion";
import { Backdrop } from "./components/Backdrop";
import { DEFAULT_BRAND, FONT_STACK, VideoProps } from "./theme";

/** YouTube/social thumbnail: max 4 words, huge type, high contrast. */
export const Thumbnail: React.FC<VideoProps> = ({ meta }) => {
  const brand = meta.brand ?? DEFAULT_BRAND;
  const source = meta.thumbnailText ?? meta.title;
  const words = source.split(" ").slice(0, 5);

  return (
    <AbsoluteFill>
      <Backdrop brand={brand} seed="thumb" />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "flex-start",
          padding: "0 10%",
          fontFamily: FONT_STACK,
          color: brand.text,
        }}
      >
        <div
          style={{
            fontSize: 34,
            letterSpacing: 6,
            textTransform: "uppercase",
            color: brand.accent,
            marginBottom: 28,
            fontWeight: 700,
          }}
        >
          Code-first video
        </div>
        <div style={{ fontSize: 150, fontWeight: 850, letterSpacing: -6, lineHeight: 1.02, maxWidth: "85%" }}>
          {words.map((w, i) => (
            <span
              key={`${w}-${i}`}
              style={{
                marginRight: 24,
                background: i === words.length - 1 ? `linear-gradient(100deg, ${brand.accent}, ${brand.primary})` : undefined,
                WebkitBackgroundClip: i === words.length - 1 ? "text" : undefined,
                WebkitTextFillColor: i === words.length - 1 ? "transparent" : undefined,
              }}
            >
              {w}
            </span>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
