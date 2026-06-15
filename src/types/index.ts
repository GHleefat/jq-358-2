export interface ColorPreset {
  name: string;
  hex: string;
  code: string;
}

export interface ColorStat {
  color: string;
  name: string;
  code: string;
  count: number;
}

export type Tool = "brush" | "eraser" | "bucket" | "line";

export interface CanvasState {
  width: number;
  height: number;
  pixels: (string | null)[][];
  currentColor: string;
  tool: Tool;
  zoom: number;
  symmetryMode: boolean;
  showGuides: boolean;
}
