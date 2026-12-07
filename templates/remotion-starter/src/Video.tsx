import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useVideoConfig,
} from "remotion";
import { CaptionOverlay } from "./components/CaptionOverlay";
import { Scene } from "./components/Scene";
import { DEFAULT_BRAND, VideoProps } from "./theme";

export const MainVideo: React.FC<VideoProps> = (props) => {
  const brand = props.meta.brand ?? DEFAULT_BRAND;
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: brand.bg }}>
      {props.audio.voiceover ? (
        <Audio src={staticFile(props.audio.voiceover)} />
      ) : null}
      {props.audio.music ? (
        <Audio
          src={staticFile(props.audio.music)}
          volume={props.audio.musicVolume ?? 0.12}
          loop
        />
      ) : null}

      {props.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.from}
          durationInFrames={scene.durationInFrames}
          name={scene.id}
        >
          <Scene scene={scene} brand={brand} />
        </Sequence>
      ))}

      {props.captionWords && props.captionWords.length > 0 ? (
        <CaptionOverlay words={props.captionWords} brand={brand} fps={fps} />
      ) : null}
    </AbsoluteFill>
  );
};
