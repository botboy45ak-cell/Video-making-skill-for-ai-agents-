import { Composition, Still } from "remotion";
import { MainVideo } from "./Video";
import { Thumbnail } from "./Thumbnail";
import { VideoProps } from "./theme";

const defaultProps: VideoProps = {
  meta: {
    title: "Code-first video",
    width: 1920,
    height: 1080,
    fps: 30,
    durationInFrames: 240,
    brand: { primary: "#6366F1", accent: "#22D3EE", bg: "#0B1020", text: "#F8FAFC" },
  },
  audio: { voiceover: null, music: null, musicVolume: 0.12 },
  captions: null,
  captionWords: null,
  scenes: [
    {
      id: "hook",
      from: 0,
      durationInFrames: 120,
      narration: "This video was written in code.",
      onScreen: "Written in code.",
      visual: "kinetic-title",
      transition: "fade",
    },
    {
      id: "outro",
      from: 120,
      durationInFrames: 120,
      narration: "Render it again, any time.",
      onScreen: "Render again.",
      visual: "logo-outro",
      transition: "fade",
    },
  ],
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="MainVideo"
      component={MainVideo}
      durationInFrames={defaultProps.meta.durationInFrames}
      fps={defaultProps.meta.fps}
      width={defaultProps.meta.width}
      height={defaultProps.meta.height}
      defaultProps={defaultProps}
      calculateMetadata={({ props }) => ({
        durationInFrames: Math.max(1, props.meta.durationInFrames),
        fps: props.meta.fps,
        width: props.meta.width,
        height: props.meta.height,
      })}
    />
    <Still
      id="Thumbnail"
      component={Thumbnail}
      width={defaultProps.meta.width}
      height={defaultProps.meta.height}
      defaultProps={defaultProps}
    />
  </>
);
