import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import React, { useMemo } from "react";
import { Brand, CaptionWord, FONT_STACK } from "../theme";

type Cue = { start: number; end: number; words: CaptionWord[] };

const MAX_CHARS = 38;
const MAX_SECS = 5;

function buildCues(words: CaptionWord[]): Cue[] {
  const cues: Cue[] = [];
  let cur: CaptionWord[] = [];
  const flush = () => {
    if (cur.length) cues.push({ start: cur[0].s, end: cur[cur.length - 1].e, words: cur });
    cur = [];
  };
  words.forEach((w) => {
    const prev = cur[cur.length - 1];
    if (prev && w.scene && prev.scene && w.scene !== prev.scene) flush();
    cur.push(w);
    const text = cur.map((x) => x.w).join(" ");
    const dur = cur[cur.length - 1].e - cur[0].s;
    if (text.length >= MAX_CHARS || dur >= MAX_SECS || /[.!?]$/.test(w.w)) flush();
  });
  flush();
  return cues;
}

/**
 * Burned-in karaoke captions. Active word in accent color; others in white.
 * Sits in the lower safe band, inside the platform UI reserve.
 */
export const CaptionOverlay: React.FC<{
  words: CaptionWord[];
  brand: Brand;
  fps: number;
}> = ({ words, brand, fps }) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const t = frame / fps;
  const cues = useMemo(() => buildCues(words), [words]);

  const cue = cues.find((c) => t >= c.start - 0.05 && t <= c.end + 0.15);
  if (!cue) return null;

  const isVertical = height > 1400;
  const size = isVertical ? 64 : 52;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: isVertical ? "16%" : "7%",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          maxWidth: isVertical ? "86%" : "74%",
          width: "fit-content",
          padding: isVertical ? "18px 28px" : "12px 22px",
          borderRadius: 14,
          background: "#05060Acc",
          backdropFilter: "blur(6px)",
          fontFamily: FONT_STACK,
          fontSize: size,
          fontWeight: 800,
          lineHeight: 1.25,
          letterSpacing: -0.5,
          textAlign: "center",
          color: brand.text,
          textShadow: "0 3px 14px #000000aa",
        }}
      >
        {cue.words.map((w, i) => {
          const active = t >= w.s - 0.02 && t <= w.e + 0.02;
          const spoken = t > w.e;
          return (
            <React.Fragment key={`${w.w}-${i}`}>
              <span
                style={{
                  color: active ? brand.accent : spoken ? brand.text : `${brand.text}99`,
                  transition: "color 60ms linear",
                }}
              >
                {w.w}
              </span>{" "}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
