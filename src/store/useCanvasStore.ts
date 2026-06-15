import { create } from "zustand";
import type { Tool, ColorStat } from "@/types";
import { colorPresets } from "@/utils/colors";

const colorsMatch = (a: string | null, b: string | null): boolean => {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  return a.toLowerCase() === b.toLowerCase();
};

export const floodFill = (
  pixels: (string | null)[][],
  x: number,
  y: number,
  fillColor: string | null,
  width: number,
  height: number,
): (string | null)[][] => {
  const targetColor = pixels[y]?.[x];
  if (colorsMatch(targetColor, fillColor)) return pixels;

  const newPixels = pixels.map((row) => [...row]);
  const stack: [number, number][] = [[x, y]];
  const visited = new Set<string>();

  while (stack.length > 0) {
    const [cx, cy] = stack.pop()!;
    const key = `${cx},${cy}`;

    if (visited.has(key)) continue;
    if (cx < 0 || cx >= width || cy < 0 || cy >= height) continue;
    if (!colorsMatch(newPixels[cy][cx], targetColor)) continue;

    visited.add(key);
    newPixels[cy][cx] = fillColor;

    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }

  return newPixels;
};

export const getLinePoints = (
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): Array<{ x: number; y: number }> => {
  const points: Array<{ x: number; y: number }> = [];
  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx - dy;

  let x = x0;
  let y = y0;

  while (true) {
    points.push({ x, y });
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      x += sx;
    }
    if (e2 < dx) {
      err += dx;
      y += sy;
    }
  }

  return points;
};

interface HistoryEntry {
  pixels: (string | null)[][];
}

interface CanvasStore {
  width: number;
  height: number;
  pixels: (string | null)[][];
  currentColor: string;
  tool: Tool;
  zoom: number;
  symmetryMode: boolean;
  showGuides: boolean;
  history: HistoryEntry[];
  historyIndex: number;

  setWidth: (width: number) => void;
  setHeight: (height: number) => void;
  setPixel: (x: number, y: number, color: string | null) => void;
  setPixels: (pixels: (string | null)[][]) => void;
  setCurrentColor: (color: string) => void;
  setTool: (tool: Tool) => void;
  setZoom: (zoom: number) => void;
  setSymmetryMode: (enabled: boolean) => void;
  setShowGuides: (enabled: boolean) => void;
  bucketFill: (x: number, y: number, color: string | null) => void;
  drawLine: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string | null,
  ) => void;
  clearCanvas: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: () => boolean;
  canRedo: () => boolean;
  getColorStats: () => ColorStat[];
  getTotalBeans: () => number;
  saveToHistory: () => void;
}

const createEmptyPixels = (
  width: number,
  height: number,
): (string | null)[][] => {
  return Array.from({ length: height }, () => Array(width).fill(null));
};

const createHeartPattern = (): (string | null)[][] => {
  const size = 16;
  const pixels = createEmptyPixels(size, size);
  const heart = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0],
    [0, 0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0],
    [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
    [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
    [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  ];
  const pink = "#FF8FAB";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (heart[y][x]) {
        pixels[y][x] = pink;
      }
    }
  }
  return pixels;
};

const resizePixels = (
  pixels: (string | null)[][],
  newWidth: number,
  newHeight: number,
): (string | null)[][] => {
  const newPixels = createEmptyPixels(newWidth, newHeight);
  const minWidth = Math.min(pixels[0]?.length || 0, newWidth);
  const minHeight = Math.min(pixels.length, newHeight);
  for (let y = 0; y < minHeight; y++) {
    for (let x = 0; x < minWidth; x++) {
      newPixels[y][x] = pixels[y][x];
    }
  }
  return newPixels;
};

const initialPixels = createHeartPattern();

export const useCanvasStore = create<CanvasStore>((set, get) => ({
  width: 16,
  height: 16,
  pixels: initialPixels,
  currentColor: "#FF8FAB",
  tool: "brush",
  zoom: 22,
  symmetryMode: false,
  showGuides: true,
  history: [{ pixels: initialPixels.map((row) => [...row]) }],
  historyIndex: 0,

  setWidth: (width: number) => {
    const { height, pixels } = get();
    const resized = resizePixels(pixels, width, height);
    set({ width, pixels: resized });
    get().saveToHistory();
  },

  setHeight: (height: number) => {
    const { width, pixels } = get();
    const resized = resizePixels(pixels, width, height);
    set({ height, pixels: resized });
    get().saveToHistory();
  },

  setPixel: (x: number, y: number, color: string | null) => {
    const { pixels, width, height, symmetryMode } = get();
    if (x < 0 || x >= width || y < 0 || y >= height) return;

    const newPixels = pixels.map((row) => [...row]);
    let changed = false;

    if (newPixels[y][x] !== color) {
      newPixels[y][x] = color;
      changed = true;
    }

    if (symmetryMode) {
      const centerX = (width - 1) / 2;
      const mirrorX = Math.round(centerX * 2 - x);
      if (mirrorX !== x && mirrorX >= 0 && mirrorX < width) {
        if (newPixels[y][mirrorX] !== color) {
          newPixels[y][mirrorX] = color;
          changed = true;
        }
      }
    }

    if (changed) {
      set({ pixels: newPixels });
    }
  },

  setCurrentColor: (color: string) =>
    set({ currentColor: color, tool: "brush" }),

  setTool: (tool: Tool) => set({ tool }),

  setZoom: (zoom: number) => set({ zoom: Math.max(4, Math.min(60, zoom)) }),

  setPixels: (pixels: (string | null)[][]) => set({ pixels }),

  setSymmetryMode: (enabled: boolean) => set({ symmetryMode: enabled }),

  setShowGuides: (enabled: boolean) => set({ showGuides: enabled }),

  bucketFill: (x: number, y: number, color: string | null) => {
    const { pixels, width, height, symmetryMode } = get();
    let newPixels = floodFill(pixels, x, y, color, width, height);

    if (symmetryMode) {
      const centerX = (width - 1) / 2;
      const mirrorX = Math.round(centerX * 2 - x);
      if (mirrorX !== x && mirrorX >= 0 && mirrorX < width) {
        newPixels = floodFill(newPixels, mirrorX, y, color, width, height);
      }
    }

    set({ pixels: newPixels });
  },

  drawLine: (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string | null,
  ) => {
    const { pixels, width, height, symmetryMode } = get();
    const newPixels = pixels.map((row) => [...row]);
    const points = getLinePoints(x0, y0, x1, y1);

    for (const point of points) {
      if (point.x >= 0 && point.x < width && point.y >= 0 && point.y < height) {
        newPixels[point.y][point.x] = color;

        if (symmetryMode) {
          const centerX = (width - 1) / 2;
          const mirrorX = Math.round(centerX * 2 - point.x);
          if (mirrorX !== point.x && mirrorX >= 0 && mirrorX < width) {
            newPixels[point.y][mirrorX] = color;
          }
        }
      }
    }

    set({ pixels: newPixels });
  },

  clearCanvas: () => {
    const { width, height } = get();
    const empty = createEmptyPixels(width, height);
    set({ pixels: empty });
    get().saveToHistory();
  },

  undo: () => {
    const { history, historyIndex } = get();
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      set({
        pixels: history[newIndex].pixels.map((row) => [...row]),
        historyIndex: newIndex,
      });
    }
  },

  redo: () => {
    const { history, historyIndex } = get();
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      set({
        pixels: history[newIndex].pixels.map((row) => [...row]),
        historyIndex: newIndex,
      });
    }
  },

  canUndo: () => get().historyIndex > 0,

  canRedo: () => {
    const { history, historyIndex } = get();
    return historyIndex < history.length - 1;
  },

  getColorStats: (): ColorStat[] => {
    const { pixels } = get();
    const colorMap = new Map<string, number>();

    for (const row of pixels) {
      for (const pixel of row) {
        if (pixel) {
          colorMap.set(pixel, (colorMap.get(pixel) || 0) + 1);
        }
      }
    }

    const stats: ColorStat[] = [];
    for (const [color, count] of colorMap) {
      const preset = colorPresets.find(
        (c) => c.hex.toLowerCase() === color.toLowerCase(),
      );
      stats.push({
        color,
        name: preset?.name || "自定义",
        code: preset?.code || "---",
        count,
      });
    }

    stats.sort((a, b) => b.count - a.count);
    return stats;
  },

  getTotalBeans: () => {
    const { pixels } = get();
    let count = 0;
    for (const row of pixels) {
      for (const pixel of row) {
        if (pixel) count++;
      }
    }
    return count;
  },

  saveToHistory: () => {
    const { pixels, history, historyIndex } = get();
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push({ pixels: pixels.map((row) => [...row]) });
    if (newHistory.length > 50) {
      newHistory.shift();
    }
    set({ history: newHistory, historyIndex: newHistory.length - 1 });
  },
}));
