# Remotion starter

A working, deterministic Remotion project driven entirely by `props.json`.
Everything here is generated from `script.json` + `words.json` by
`scripts/pipeline.py build`.

## Setup

```bash
npm install
npx remotion studio                                     # live preview
npx remotion render src/index.ts MainVideo out/video.mp4 --props=props.json
npx remotion still  src/index.ts Thumbnail out/thumbnail.png --props=props.json --frame=0
```

## Compositions

| ID | Purpose |
|----|---------|
| `MainVideo` | the film — duration/size/fps come from `props.meta` via `calculateMetadata` |
| `Thumbnail` | single-frame still for the YouTube/social thumbnail |

## Structure

```
src/
  index.ts            registerRoot + bundled fonts
  fonts.ts            local @fontsource imports (no network at render time)
  Root.tsx            compositions + calculateMetadata
  Video.tsx           audio, scene sequences, caption overlay
  Thumbnail.tsx       thumbnail still
  theme.ts            props types, brand, font stacks
  components/
    Scene.tsx         visual switch + fade/slide transition
    Backdrop.tsx      deterministic gradient + grid (no assets needed)
    CaptionOverlay.tsx burned-in karaoke captions
    visuals/          kinetic-title, stage-list, stat-counter, bar-chart,
                      code-typing, quote-card, logo-outro
```

## Adding a visual

1. Create `src/components/visuals/MyThing.tsx` with signature
   `React.FC<{ scene: SceneProp; brand: Brand }>`.
2. Register it in the `VISUALS` map in `components/Scene.tsx`.
3. Use `"visual": "my-thing"` on any scene in `script.json`.
4. Animate from `useCurrentFrame()` only — never `Date.now()` or `Math.random()`
   without a seed, or renders stop being reproducible.

## Scaling to other formats

`props.meta.width/height` drive the output size through `calculateMetadata`, so
the same components render 16:9, 9:16, 1:1, or 4:5. Components check
`isVertical` (`height > 1400`) to adjust type scale and safe zones.

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| `Failed to launch the browser process` | install Chrome/Chromium, or pass `--browser-executable=/path/to/chrome` |
| Chrome download blocked (offline CI) | use a preinstalled Chromium via `--browser-executable`, or copy `chrome-headless-shell` into `node_modules/.remotion` |
| `concurrency is set higher than the amount of CPU cores` | config uses `"50%"` — keep it, or lower it |
| Text looks tiny at a new aspect ratio | check for `interpolate` ranges starting at `0` where they should start at `1` |
| Render is slow | `--scale=0.5` for previews, `--frames=a-b` for slices, `--concurrency=50%` |
