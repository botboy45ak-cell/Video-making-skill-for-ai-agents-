import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { BarChart } from "./visuals/BarChart";
import { CodeTyping } from "./visuals/CodeTyping";
import { KineticTitle } from "./visuals/KineticTitle";
import { LogoOutro } from "./visuals/LogoOutro";
import { QuoteCard } from "./visuals/QuoteCard";
import { StageList } from "./visuals/StageList";
import { StatCounter } from "./visuals/StatCounter";
import { Backdrop } from "./Backdrop";
import { Brand, SceneProp } from "../theme";

const VISUALS: Record<string, React.FC<{ scene: SceneProp; brand: Brand }>> = {
  "kinetic-title": KineticTitle,
  "stage-list": StageList,
  "stat-counter": StatCounter,
  "bar-chart": BarChart,
  "code-typing": CodeTyping,
  "quote-card": QuoteCard,
  "logo-outro": LogoOutro,
};

export const Scene: React.FC<{ scene: SceneProp; brand: Brand }> = ({
  scene,
  brand,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = scene;
  const inFrames = Math.min(10, Math.floor(durationInFrames / 4));
  const outFrames = Math.min(8, Math.floor(durationInFrames / 4));

  const opacity = interpolate(
    frame,
    [0, inFrames, durationInFrames - outFrames, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  const transition = scene.transition ?? "fade";
  const shift =
    transition === "slide"
      ? interpolate(frame, [0, inFrames], [48, 0], { extrapolateRight: "clamp" })
      : 0;

  const Visual = VISUALS[scene.visual] ?? KineticTitle;

  return (
    <AbsoluteFill style={{ opacity }}>
      <Backdrop brand={brand} seed={scene.id} />
      <AbsoluteFill style={{ transform: `translateY(${shift}px)` }}>
        <Visual scene={scene} brand={brand} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
