export interface GridController {
  start: () => void;
  stop: () => void;
}

export function createGridLayer(canvas: HTMLCanvasElement): GridController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { start: () => {}, stop: () => {} };
  }

  let animationFrame: number | null = null;
  let running = false;
  let rotation = 0;
  let mouseXNorm = 0.5;
  let mouseYNorm = 0.5;
  let scrollProgress = 0;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const { clientWidth, clientHeight } = canvas;
    canvas.width = clientWidth * dpr;
    canvas.height = clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const render = () => {
    if (!running) return;

    const { width, height } = canvas;
    const w = width;
    const h = height;

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    const offsetX = (mouseXNorm - 0.5) * 60;
    const offsetY = (mouseYNorm - 0.5) * 35 + scrollProgress * 40;
    ctx.translate(w / 2 + offsetX, h / 2 + offsetY);
    ctx.rotate(rotation);
    ctx.translate(-w / 2, -h / 2);

    const spacing = 50;
    const glowAlpha = 0.08 + scrollProgress * 0.12;
    ctx.strokeStyle = `rgba(0, 229, 255, ${glowAlpha})`;
    ctx.lineWidth = 1;

    for (let x = 0; x < w; x += spacing) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    for (let y = 0; y < h; y += spacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(0, 229, 255, 0.2)";
    const radius = 1.5;

    for (let x = 0; x < w; x += spacing) {
      for (let y = 0; y < h; y += spacing) {
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();

    rotation += 0.0008 + scrollProgress * 0.0008;
    animationFrame = window.requestAnimationFrame(render);
  };

  const handleResize = () => {
    resize();
  };

  const handleMouseMove = (e: MouseEvent) => {
    const { innerWidth, innerHeight } = window;
    mouseXNorm = e.clientX / innerWidth;
    mouseYNorm = e.clientY / innerHeight;
  };

  const handleScroll = () => {
    const doc = document.documentElement;
    const maxScroll =
      (doc.scrollHeight || 0) - (window.innerHeight || 0) || 1;
    scrollProgress = Math.min(
      1,
      Math.max(0, window.scrollY / maxScroll),
    );
  };

  const start = () => {
    if (running) return;
    running = true;
    resize();
    animationFrame = window.requestAnimationFrame(render);
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("scroll", handleScroll, { passive: true });
  };

  const stop = () => {
    running = false;
    if (animationFrame !== null) {
      window.cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
    window.removeEventListener("resize", handleResize);
    window.removeEventListener("mousemove", handleMouseMove);
    window.removeEventListener("scroll", handleScroll);
  };

  return { start, stop };
}


