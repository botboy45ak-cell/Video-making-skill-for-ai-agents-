export type SceneProp = {
  id: string;
  from: number;
  durationInFrames: number;
  narration: string;
  onScreen: string;
  visual: string;
  asset?: string | null;
  emphasis?: string[];
  transition?: "fade" | "slide" | "wipe" | "none";
  items?: string[] | null;
};

export type Brand = {
  primary: string;
  accent: string;
  bg: string;
  text: string;
};

export type CaptionWord = {
  w: string;
  s: number;
  e: number;
  scene?: string;
  emphasis?: boolean;
};

export type VideoProps = {
  meta: {
    title: string;
    thumbnailText?: string;
    width: number;
    height: number;
    fps: number;
    durationInFrames: number;
    brand?: Brand;
  };
  audio: {
    voiceover?: string | null;
    music?: string | null;
    musicVolume?: number;
  };
  captions?: string | null;
  captionWords?: CaptionWord[] | null;
  scenes: SceneProp[];
};

export const DEFAULT_BRAND: Brand = {
  primary: "#6366F1",
  accent: "#22D3EE",
  bg: "#0B1020",
  text: "#F8FAFC",
};

export const FONT_STACK =
  'Inter, "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif';
export const MONO_STACK =
  '"JetBrains Mono", "SF Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
