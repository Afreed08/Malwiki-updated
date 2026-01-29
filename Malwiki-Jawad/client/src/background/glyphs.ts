export interface GlyphsController {
  start: () => void;
  stop: () => void;
}

interface Glyph {
  x: number;
  y: number;
  type: "square" | "hex" | "dots";
  opacity: number;
  driftX: number;
  driftY: number;
  scale: number;
}

const HEX_STRINGS = [
  "0x3A9F",
  "0x7C1B",
  "0xFF11",
  "0xA5D3",
  "0xDEAD",
  "0xBEEF",
  "0x1337",
];

export function createGlyphsLayer(
  canvas: HTMLCanvasElement,
): GlyphsController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { start: () => {}, stop: () => {} };
  }

  const glyphs: Glyph[] = [];
  let animationFrame: number | null = null;
  let running = false;
  let cursorX = -9999;
  let cursorY = -9999;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const { clientWidth, clientHeight } = canvas;
    canvas.width = clientWidth * dpr;
    canvas.height = clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const initGlyphs = () => {
    glyphs.length = 0;
    const { clientWidth, clientHeight } = canvas;
    const count = 40;

    for (let i = 0; i < count; i++) {
      const typeRand = Math.random();
      const type: Glyph["type"] =
        typeRand < 0.33 ? "square" : typeRand < 0.66 ? "hex" : "dots";

      glyphs.push({
        x: Math.random() * clientWidth,
        y: Math.random() * clientHeight,
        type,
        opacity: 0.15 + Math.random() * 0.25,
        driftX: (Math.random() - 0.5) * 0.08,
        driftY: (Math.random() - 0.5) * 0.12,
        scale: 0.6 + Math.random() * 1.4,
      });
    }
  };

  const render = () => {
    if (!running) return;

    const { clientWidth, clientHeight } = canvas;
    ctx.clearRect(0, 0, clientWidth, clientHeight);

    glyphs.forEach((g) => {
      g.x += g.driftX;
      g.y += g.driftY;

      if (g.x < -50 || g.x > clientWidth + 50) {
        g.x = Math.random() * clientWidth;
      }
      if (g.y < -50 || g.y > clientHeight + 50) {
        g.y = Math.random() * clientHeight;
      }

      const flicker = 0.8 + Math.sin(performance.now() / 700 + g.x) * 0.2;
      let alpha = g.opacity * flicker;

      if (cursorX !== -9999 && cursorY !== -9999) {
        const dx = g.x - cursorX;
        const dy = g.y - cursorY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 140) {
          const boost = 1 - dist / 140;
          alpha += boost * 0.35;
        }
      }

      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(g.scale, g.scale);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = "rgba(155, 102, 255, 0.7)";
      ctx.fillStyle = "rgba(155, 102, 255, 0.4)";
      ctx.lineWidth = 1;

      if (g.type === "square") {
        const size = 10;
        ctx.rotate(0.6);
        ctx.strokeRect(-size / 2, -size / 2, size, size);
      } else if (g.type === "hex") {
        const text = HEX_STRINGS[Math.floor(Math.random() * HEX_STRINGS.length)];
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(text, 0, 0);
      } else {
        const len = 24;
        const step = 4;
        ctx.beginPath();
        for (let i = -len / 2; i <= len / 2; i += step) {
          ctx.rect(i, 0, 1, 1);
        }
        ctx.fill();
      }

      ctx.restore();
    });

    animationFrame = window.requestAnimationFrame(render);
  };

  const handleResize = () => {
    resize();
    initGlyphs();
  };

  const handleMouseMove = (e: MouseEvent) => {
    cursorX = e.clientX;
    cursorY = e.clientY;
  };

  const start = () => {
    if (running) return;
    running = true;
    resize();
    initGlyphs();
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    animationFrame = window.requestAnimationFrame(render);
  };

  const stop = () => {
    running = false;
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("mousemove", handleMouseMove);
  };

  return { start, stop };
}


