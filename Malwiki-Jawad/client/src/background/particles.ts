export interface ParticlesController {
  start: () => void;
  stop: () => void;
}

interface Particle {
  x: number;
  y: number;
  z: number;
  speedY: number;
}

export function createParticlesLayer(
  canvas: HTMLCanvasElement,
): ParticlesController {
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { start: () => {}, stop: () => {} };
  }

  const particles: Particle[] = [];
  let animationFrame: number | null = null;
  let running = false;
  let mouseX = 0;
  let mouseY = 0;
  let clickImpulse = 0;

  const resize = () => {
    const dpr = window.devicePixelRatio || 1;
    const { clientWidth, clientHeight } = canvas;
    canvas.width = clientWidth * dpr;
    canvas.height = clientHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const initParticles = () => {
    particles.length = 0;
    const count = 80;
    const { clientWidth, clientHeight } = canvas;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * clientWidth,
        y: Math.random() * clientHeight,
        z: Math.random(),
        speedY: 0.1 + Math.random() * 0.2,
      });
    }
  };

  const render = () => {
    if (!running) return;

    const { clientWidth, clientHeight } = canvas;
    ctx.clearRect(0, 0, clientWidth, clientHeight);

    particles.forEach((p) => {
      p.y += p.speedY;
      if (p.y > clientHeight + 20) {
        p.y = -20;
        p.x = Math.random() * clientWidth;
        p.z = Math.random();
      }

      const parallaxStrength = 15 * (0.3 + p.z);
      const offsetX =
        ((mouseX - clientWidth / 2) / clientWidth) * parallaxStrength;
      const offsetY =
        ((mouseY - clientHeight / 2) / clientHeight) *
        parallaxStrength *
        0.6;

      const baseSize = 2 + p.z * 3;
      const baseAlpha = 0.25 + p.z * 0.4;
      const size = baseSize * (1 + clickImpulse * 0.6);
      const alpha = Math.min(1, baseAlpha + clickImpulse * 0.3);

      ctx.beginPath();
      ctx.fillStyle = `rgba(0, 229, 255, ${alpha})`;
      ctx.arc(p.x - offsetX, p.y - offsetY, size, 0, Math.PI * 2);
      ctx.fill();
    });

    if (clickImpulse > 0) {
      clickImpulse = Math.max(0, clickImpulse - 0.03);
    }

    animationFrame = window.requestAnimationFrame(render);
  };

  const handleResize = () => {
    resize();
    initParticles();
  };

  const handleMouseMove = (e: MouseEvent) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  };

  const handleClick = (e: MouseEvent) => {
    clickImpulse = 1;
  };

  const start = () => {
    if (running) return;
    running = true;
    resize();
    initParticles();
    window.addEventListener("resize", handleResize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("click", handleClick);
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
    window.removeEventListener("click", handleClick);
  };

  return { start, stop };
}


