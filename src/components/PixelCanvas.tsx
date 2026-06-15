import { useRef, useEffect, useCallback, useState } from "react";
import { useCanvasStore, getLinePoints } from "@/store/useCanvasStore";

const PixelCanvas = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDrawing = useRef(false);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const lineStart = useRef<{ x: number; y: number } | null>(null);
  const [linePreview, setLinePreview] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);

  const {
    width,
    height,
    pixels,
    currentColor,
    tool,
    zoom,
    showGuides,
    symmetryMode,
    setPixel,
    bucketFill,
    drawLine: storeDrawLine,
    saveToHistory,
  } = useCanvasStore();

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const pixelSize = zoom;
    const totalPixel = pixelSize;
    const gridLineWidth = 1;

    const canvasWidth = width * totalPixel + gridLineWidth;
    const canvasHeight = height * totalPixel + gridLineWidth;

    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    canvas.style.width = `${canvasWidth}px`;
    canvas.style.height = `${canvasHeight}px`;

    if (overlayRef.current) {
      overlayRef.current.width = canvasWidth;
      overlayRef.current.height = canvasHeight;
      overlayRef.current.style.width = `${canvasWidth}px`;
      overlayRef.current.style.height = `${canvasHeight}px`;
    }

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    ctx.fillStyle = "#F5F5F5";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const px = x * totalPixel + gridLineWidth / 2;
        const py = y * totalPixel + gridLineWidth / 2;

        const isCheckerboard = (x + y) % 2 === 0;
        if (!pixels[y][x]) {
          ctx.fillStyle = isCheckerboard ? "#EEEEEE" : "#FAFAFA";
          ctx.fillRect(px, py, pixelSize, pixelSize);
        }
      }
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = pixels[y][x];
        if (!color) continue;

        const px = x * totalPixel + gridLineWidth / 2;
        const py = y * totalPixel + gridLineWidth / 2;
        const size = pixelSize - 1;

        ctx.fillStyle = color;
        ctx.beginPath();
        const radius = Math.min(4, pixelSize / 4);
        ctx.roundRect(px + 0.5, py + 0.5, size - 1, size - 1, radius);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.beginPath();
        ctx.arc(
          px + pixelSize * 0.35,
          py + pixelSize * 0.32,
          pixelSize * 0.18,
          0,
          Math.PI * 2,
        );
        ctx.fill();

        ctx.fillStyle = "rgba(0, 0, 0, 0.1)";
        ctx.beginPath();
        ctx.ellipse(
          px + pixelSize * 0.5,
          py + pixelSize * 0.75,
          pixelSize * 0.25,
          pixelSize * 0.1,
          0,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
    }

    if (showGuides) {
      ctx.strokeStyle = "#D0D0D0";
      ctx.lineWidth = gridLineWidth;
      for (let x = 0; x <= width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * totalPixel + gridLineWidth / 2, 0);
        ctx.lineTo(x * totalPixel + gridLineWidth / 2, canvasHeight);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * totalPixel + gridLineWidth / 2);
        ctx.lineTo(canvasWidth, y * totalPixel + gridLineWidth / 2);
        ctx.stroke();
      }

      if (width >= 16 || height >= 16) {
        ctx.strokeStyle = "#B0B0B0";
        ctx.lineWidth = 2;
        for (let x = 0; x <= width; x += 8) {
          ctx.beginPath();
          ctx.moveTo(x * totalPixel + gridLineWidth / 2, 0);
          ctx.lineTo(x * totalPixel + gridLineWidth / 2, canvasHeight);
          ctx.stroke();
        }
        for (let y = 0; y <= height; y += 8) {
          ctx.beginPath();
          ctx.moveTo(0, y * totalPixel + gridLineWidth / 2);
          ctx.lineTo(canvasWidth, y * totalPixel + gridLineWidth / 2);
          ctx.stroke();
        }
      }
    }

    if (symmetryMode) {
      const centerX = (width - 1) / 2;
      const centerPx = centerX * totalPixel + totalPixel / 2 + gridLineWidth / 2;
      ctx.strokeStyle = "rgba(236, 72, 153, 0.6)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(centerPx, 0);
      ctx.lineTo(centerPx, canvasHeight);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }, [width, height, pixels, zoom, showGuides, symmetryMode]);

  const drawLinePreview = useCallback(
    (preview: { x0: number; y0: number; x1: number; y1: number } | null) => {
      const overlay = overlayRef.current;
      if (!overlay) return;

      const ctx = overlay.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, overlay.width, overlay.height);

      if (!preview) return;

      const pixelSize = zoom;
      const totalPixel = pixelSize;
      const gridLineWidth = 1;

      const points = getLinePoints(preview.x0, preview.y0, preview.x1, preview.y1);
      const previewColor = tool === "eraser" ? "rgba(239, 68, 68, 0.6)" : currentColor + "99";

      ctx.fillStyle = previewColor;
      for (const point of points) {
        if (point.x >= 0 && point.x < width && point.y >= 0 && point.y < height) {
          const px = point.x * totalPixel + gridLineWidth / 2;
          const py = point.y * totalPixel + gridLineWidth / 2;
          const size = pixelSize - 1;
          const radius = Math.min(4, pixelSize / 4);
          ctx.beginPath();
          ctx.roundRect(px + 0.5, py + 0.5, size - 1, size - 1, radius);
          ctx.fill();

          if (symmetryMode) {
            const centerX = (width - 1) / 2;
            const mirrorX = Math.round(centerX * 2 - point.x);
            if (mirrorX !== point.x && mirrorX >= 0 && mirrorX < width) {
              const mx = mirrorX * totalPixel + gridLineWidth / 2;
              ctx.beginPath();
              ctx.roundRect(mx + 0.5, py + 0.5, size - 1, size - 1, radius);
              ctx.fill();
            }
          }
        }
      }
    },
    [zoom, width, height, currentColor, tool, symmetryMode],
  );

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    drawLinePreview(linePreview);
  }, [linePreview, drawLinePreview]);

  const getPixelCoords = (
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    let clientX: number, clientY: number;

    if ("touches" in e) {
      if (e.touches.length === 0) return null;
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    const x = Math.floor((clientX - rect.left) / zoom);
    const y = Math.floor((clientY - rect.top) / zoom);

    if (x < 0 || x >= width || y < 0 || y >= height) return null;
    return { x, y };
  };

  const drawFreehandLine = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    color: string | null,
  ) => {
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;

    let x = x0;
    let y = y0;

    while (true) {
      setPixel(x, y, color);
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
  };

  const handleStart = (
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    e.preventDefault();
    const coords = getPixelCoords(e);
    if (!coords) return;

    const color = tool === "eraser" ? null : currentColor;

    if (tool === "bucket") {
      bucketFill(coords.x, coords.y, color);
      saveToHistory();
      return;
    }

    if (tool === "line") {
      isDrawing.current = true;
      lineStart.current = coords;
      lastPos.current = coords;
      setLinePreview({
        x0: coords.x,
        y0: coords.y,
        x1: coords.x,
        y1: coords.y,
      });
      return;
    }

    isDrawing.current = true;
    lastPos.current = coords;
    setPixel(coords.x, coords.y, color);
  };

  const handleMove = (
    e:
      | React.MouseEvent<HTMLCanvasElement>
      | React.TouchEvent<HTMLCanvasElement>,
  ) => {
    e.preventDefault();

    const coords = getPixelCoords(e);
    if (!coords) return;

    if (tool === "line" && isDrawing.current && lineStart.current) {
      setLinePreview({
        x0: lineStart.current.x,
        y0: lineStart.current.y,
        x1: coords.x,
        y1: coords.y,
      });
      return;
    }

    if (!isDrawing.current || tool === "bucket") return;
    if (!lastPos.current) return;

    const color = tool === "eraser" ? null : currentColor;
    drawFreehandLine(lastPos.current.x, lastPos.current.y, coords.x, coords.y, color);
    lastPos.current = coords;
  };

  const handleEnd = () => {
    if (isDrawing.current) {
      if (tool === "line" && lineStart.current && lastPos.current) {
        const color = currentColor;
        storeDrawLine(
          lineStart.current.x,
          lineStart.current.y,
          lastPos.current.x,
          lastPos.current.y,
          color,
        );
      }

      isDrawing.current = false;
      lastPos.current = null;
      lineStart.current = null;
      setLinePreview(null);
      saveToHistory();
    }
  };

  useEffect(() => {
    const handleGlobalEnd = () => {
      if (isDrawing.current) {
        if (tool === "line" && lineStart.current && lastPos.current) {
          const color = currentColor;
          storeDrawLine(
            lineStart.current.x,
            lineStart.current.y,
            lastPos.current.x,
            lastPos.current.y,
            color,
          );
        }

        isDrawing.current = false;
        lastPos.current = null;
        lineStart.current = null;
        setLinePreview(null);
        saveToHistory();
      }
    };

    window.addEventListener("mouseup", handleGlobalEnd);
    window.addEventListener("touchend", handleGlobalEnd);
    window.addEventListener("touchcancel", handleGlobalEnd);

    return () => {
      window.removeEventListener("mouseup", handleGlobalEnd);
      window.removeEventListener("touchend", handleGlobalEnd);
      window.removeEventListener("touchcancel", handleGlobalEnd);
    };
  }, [saveToHistory, tool, currentColor, storeDrawLine]);

  const getCursor = () => {
    switch (tool) {
      case "bucket":
        return "cell";
      case "line":
        return "crosshair";
      case "eraser":
        return "not-allowed";
      default:
        return "crosshair";
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex items-center justify-center w-full h-full overflow-auto p-4"
      style={{
        background: "linear-gradient(135deg, #FFF5F0 0%, #FFE4EC 100%)",
      }}
    >
      <div className="relative shadow-2xl rounded-xl overflow-hidden border-4 border-white">
        <canvas
          ref={canvasRef}
          className={`touch-none`}
          style={{ cursor: getCursor() }}
          onMouseDown={handleStart}
          onMouseMove={handleMove}
          onMouseUp={handleEnd}
          onMouseLeave={handleEnd}
          onTouchStart={handleStart}
          onTouchMove={handleMove}
          onTouchEnd={handleEnd}
        />
        <canvas
          ref={overlayRef}
          className="absolute top-0 left-0 pointer-events-none"
          style={{ cursor: getCursor() }}
        />
      </div>
    </div>
  );
};

export default PixelCanvas;
