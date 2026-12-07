# Remotion patterns

Component recipes for the `visual` field in `script.json`. All are pure React + Remotion primitives, deterministic, and work offline.

## Base scene shell

```tsx
import { AbsoluteFill, useCurrentFrame, useVideoConfig, interpolate, spring } from "remotion";

export const Scene: React.FC<{ scene: SceneProp; brand: Brand }> = ({ scene, brand }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200, mass: 0.6 } });
  const exit = interpolate(frame, [durationInFrames - 12, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ background: brand.bg, opacity: exit }}>
      <div style={{ transform: `translateY(${(1 - enter) * 40}px)`, opacity: enter }}>
        {scene.onScreen}
      </div>
    </AbsoluteFill>
  );
};
```

Rules of thumb:
- Enter animation ≤ 12 frames, exit ≤ 10 frames, so scenes feel snappy.
- Animate `transform` and `opacity` only — never `width`/`height`/`top`/`left` (layout thrash).
- Everything derived from `useCurrentFrame()` — no `Date.now()`, no randomness without `random(seed)`.

## Pattern library

### kinetic-title
Big word/phrase that lands with a spring, subtle scale-down settle.

```tsx
const scale = spring({ frame, fps, config: { damping: 12, stiffness: 180 } });
<div style={{ fontSize: 148, fontWeight: 800, letterSpacing: -4, transform: `scale(${0.9 + scale * 0.1})` }}>
  {scene.onScreen}
</div>
```

Add per-word stagger: `framesPerWord = 3`, `delay = index * framesPerWord`.

### stage-list
Numbered rows reveal in sequence; current row highlights.

```tsx
const rows = scene.items; // ["Brief","Script",…]
rows.map((r, i) => {
  const appear = spring({ frame: frame - i * 5, fps, config: { damping: 200 } });
  const active = i === Math.floor((frame / durationInFrames) * rows.length);
  return <Row key={r} label={r} opacity={appear} active={active} />;
});
```

### karaoke-caption
Word-by-word highlight synced to `words.json`. See `references/captions.md`.

### stat-counter
Animate a number from 0 → target with `interpolate`, monospace digits so width never jitters.

```tsx
const value = Math.round(interpolate(frame, [10, 45], [0, 87], { extrapolateRight: "clamp" }));
<div style={{ fontVariantNumeric: "tabular-nums" }}>{value}%</div>
```

### bar-chart
Bars grow bottom-up staggered by index; label fades in after bar settles.

```tsx
const h = interpolate(frame, [i * 6, i * 6 + 20], [0, pct], { extrapolateRight: "clamp" });
<div style={{ height: `${h}%`, background: brand.primary, borderRadius: 8 }} />
```

### code-typing
Reveal source code character-by-character in a monospace block with a blinking caret.

```tsx
const chars = Math.floor(interpolate(frame, [6, 60], [0, code.length], { extrapolateRight: "clamp" }));
<pre>{code.slice(0, chars)}<span className="caret">▍</span></pre>
```

Use `--font-family: "JetBrains Mono", ui-monospace` and a syntax theme with ≥ 4.5:1 contrast.

### terminal-session
Fake shell: prompt + typed command + streamed output lines.

### browser-frame
Rounded window chrome (3 dots + URL bar) wrapping a screenshot/`asset`.

### phone-frame
9:16 screen inside a device bezel for app demos; content scales to 30% of frame width.

### split-compare
Two panels with a vertical divider wiping left→right.

```tsx
const x = interpolate(frame, [10, 40], [50, 100], { extrapolateRight: "clamp" });
<div style={{ clipPath: `inset(0 ${100 - x}% 0 0)` }} />
```

### timeline
Horizontal line + dots; each dot pops as its timestamp is reached. Use for roadmaps/history.

### quote-card
Serif pull-quote, attribution fades 8 frames later. Left accent bar in `brand.accent`.

### map-zoom
SVG map; animate a `<g transform>` scale/translate to focus a region. Keep coastline strokes constant width via `vector-effect: non-scaling-stroke`.

### logo-outro
Logo scale-in + tagline + CTA button; hold ≥ 2 s.

## Typography scale (1920×1080)

| Role | Size | Weight | Letter-spacing |
|------|------|--------|----------------|
| Hook / hero | 128–160 px | 800 | −4 px |
| Scene title | 72–88 px | 700 | −2 px |
| Body / bullets | 40–48 px | 500 | 0 |
| Caption | 48–56 px | 700 | −0.5 px |
| Label / eyebrow | 24–28 px | 600 | +2 px, uppercase |

For 1080×1920 multiply sizes by 1.15 for punch-through on mobile. Line-height 1.1 for display, 1.35 for body. Max 2 lines of display text per scene.

## Timing curve defaults

```ts
export const EASE = { damping: 200, mass: 0.6, stiffness: 120 };   // smooth UI motion
export const POP  = { damping: 12,  mass: 0.5, stiffness: 180 };   // titles/pops
export const SOFT = { damping: 30,  mass: 1,   stiffness: 60  };   // large surfaces
```

## Transitions between scenes

Wrap `<Sequence>` children in `<TransitionSeries>` from `@remotion/transitions`:

```tsx
<TransitionSeries>
  {scenes.map((s) => (
    <Fragment key={s.id}>
      <TransitionSeries.Sequence durationInFrames={s.durationInFrames}>
        <Scene scene={s} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={fade()} timing={linearTiming({ durationInFrames: 10 })} />
    </Fragment>
  ))}
</TransitionSeries>
```

Remember: a transition **eats** frames from total duration. Compensate by adding `overlap` frames to `durationInFrames` in `props.json`.

## Performance

- `staticFile()` for assets, never string concat with `process.cwd()`.
- Preload fonts with `@remotion/google-fonts` or `delayRender` + `FontFace`.
- Avoid heavy blur filters full-screen (they tank render speed). Use a pre-blurred image asset instead.
- Long videos: render in chunks with `--frames` and concat with FFmpeg, or raise `--concurrency`.
