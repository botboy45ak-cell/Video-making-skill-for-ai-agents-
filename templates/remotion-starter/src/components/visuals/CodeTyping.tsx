import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Brand, FONT_STACK, MONO_STACK, SceneProp } from "../../theme";

const FALLBACK = `# props.json drives every scene
npx remotion render \\
  src/index.ts MainVideo \\
  out/video.mp4 --props=props.json`;

/**
 * Types code character-by-character inside a faux editor window.
 * Source: scene.items?.join("\n") ?? scene.onScreen ?? FALLBACK.
 */
export const CodeTyping: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const code =
    scene.items && scene.items.length > 0 ? scene.items.join("\n") : scene.onScreen || FALLBACK;

  const chars = Math.floor(
    interpolate(frame, [8, Math.max(20, code.length / 1.2)], [0, code.length], {
      extrapolateRight: "clamp",
    }),
  );
  const visible = code.slice(0, chars);
  const caretOn = Math.floor(frame / 8) % 2 === 0;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        padding: "0 10%",
        fontFamily: FONT_STACK,
        color: brand.text,
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 1420,
          borderRadius: 18,
          overflow: "hidden",
          border: `1px solid ${brand.text}1a`,
          background: "#0d1117ee",
          boxShadow: "0 40px 120px #00000099",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "16px 20px", background: "#161b22" }}>
          {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
            <span key={c} style={{ width: 12, height: 12, borderRadius: 999, background: c }} />
          ))}
          <span style={{ marginLeft: 12, fontFamily: MONO_STACK, fontSize: 16, color: brand.text + "77" }}>
            pipeline.sh
          </span>
        </div>
        <pre
          style={{
            margin: 0,
            padding: "38px 42px",
            fontFamily: MONO_STACK,
            fontSize: 34,
            lineHeight: 1.65,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            minHeight: 400,
          }}
        >
          {visible}
          <span style={{ opacity: caretOn ? 1 : 0, color: brand.accent }}>▍</span>
        </pre>
      </div>
      {scene.onScreen ? (
        <div style={{ marginTop: 36, fontSize: 30, opacity: 0.75, letterSpacing: 0.5 }}>{scene.onScreen}</div>
      ) : null}
    </AbsoluteFill>
  );
};
