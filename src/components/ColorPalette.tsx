import { colorPresets, getColorName } from "@/utils/colors";
import { useCanvasStore } from "@/store/useCanvasStore";
import {
  Eraser,
  Paintbrush,
  PaintBucket,
  Minus,
  Spline,
  Grid3X3,
} from "lucide-react";

const ColorPalette = () => {
  const {
    currentColor,
    tool,
    symmetryMode,
    showGuides,
    setCurrentColor,
    setTool,
    setSymmetryMode,
    setShowGuides,
  } = useCanvasStore();

  const tools = [
    { id: "brush" as const, icon: Paintbrush, label: "画笔" },
    { id: "eraser" as const, icon: Eraser, label: "橡皮" },
    { id: "bucket" as const, icon: PaintBucket, label: "油漆桶" },
    { id: "line" as const, icon: Minus, label: "直线" },
  ];

  return (
    <div className="bg-white rounded-2xl shadow-lg p-4 flex flex-col h-full">
      <h2 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
        <span className="w-2 h-2 rounded-full bg-pink-400"></span>
        颜色面板
      </h2>

      <div className="mb-4">
        <div className="flex items-center gap-2 mb-2">
          <div
            className="w-12 h-12 rounded-xl shadow-md border-2 border-white"
            style={{ backgroundColor: currentColor }}
          />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-800">
              {getColorName(currentColor)}
            </p>
            <p className="text-xs text-gray-500">
              {currentColor.toUpperCase()}
            </p>
          </div>
        </div>
        <input
          type="color"
          value={currentColor}
          onChange={(e) => setCurrentColor(e.target.value)}
          className="w-full h-8 rounded-lg cursor-pointer border border-gray-200"
        />
      </div>

      <div className="mb-4">
        <p className="text-xs text-gray-500 mb-2 font-medium">绘图工具</p>
        <div className="grid grid-cols-4 gap-2">
          {tools.map((t) => (
            <button
              key={t.id}
              onClick={() => setTool(t.id)}
              className={`py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-1 transition-all duration-200 ${
                tool === t.id
                  ? "bg-pink-500 text-white shadow-md scale-105"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
              title={t.label}
            >
              <t.icon size={16} />
              <span className="text-xs font-medium">{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <p className="text-xs text-gray-500 mb-2 font-medium">快捷模式</p>
        <div className="space-y-2">
          <button
            onClick={() => setSymmetryMode(!symmetryMode)}
            className={`w-full py-2.5 px-3 rounded-xl flex items-center justify-between transition-all duration-200 ${
              symmetryMode
                ? "bg-gradient-to-r from-pink-500 to-rose-400 text-white shadow-md"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <Spline size={16} />
              <span className="text-sm font-medium">对称模式</span>
            </div>
            <div
              className={`w-10 h-5 rounded-full transition-colors duration-200 relative ${
                symmetryMode ? "bg-white/30" : "bg-gray-300"
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                  symmetryMode ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </div>
          </button>

          <button
            onClick={() => setShowGuides(!showGuides)}
            className={`w-full py-2.5 px-3 rounded-xl flex items-center justify-between transition-all duration-200 ${
              showGuides
                ? "bg-gradient-to-r from-orange-400 to-amber-400 text-white shadow-md"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            <div className="flex items-center gap-2">
              <Grid3X3 size={16} />
              <span className="text-sm font-medium">网格辅助线</span>
            </div>
            <div
              className={`w-10 h-5 rounded-full transition-colors duration-200 relative ${
                showGuides ? "bg-white/30" : "bg-gray-300"
              }`}
            >
              <div
                className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                  showGuides ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </div>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <p className="text-xs text-gray-500 mb-2 font-medium">预设色盘</p>
        <div className="grid grid-cols-4 gap-2">
          {colorPresets.map((color) => (
            <button
              key={color.hex}
              onClick={() => setCurrentColor(color.hex)}
              className={`aspect-square rounded-lg transition-all duration-200 hover:scale-110 hover:shadow-md relative group ${
                currentColor.toLowerCase() === color.hex.toLowerCase()
                  ? "ring-2 ring-pink-500 ring-offset-2 scale-110"
                  : ""
              }`}
              style={{ backgroundColor: color.hex }}
              title={`${color.name} [${color.code}]`}
            >
              <div className="absolute inset-0 rounded-lg bg-black opacity-0 group-hover:opacity-10 transition-opacity" />
              {currentColor.toLowerCase() === color.hex.toLowerCase() && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-2 h-2 bg-white rounded-full shadow-sm" />
                </div>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">
          油漆桶填色 · 直线工具 · 左右对称 · 网格辅助
        </p>
      </div>
    </div>
  );
};

export default ColorPalette;
