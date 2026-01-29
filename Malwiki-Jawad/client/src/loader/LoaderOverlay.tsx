import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { createBlobScene } from "./blob";
import { createGridLayer } from "@/background/grid";
import { createParticlesLayer } from "@/background/particles";
import { createGlyphsLayer } from "@/background/glyphs";
import { registerLoaderControls } from "./loaderControl";
import "@/background/noise.css";

export function LoaderOverlay() {
  const [visible, setVisible] = useState(true);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const subtitleRef = useRef<HTMLDivElement | null>(null);
  const ringsRef = useRef<HTMLDivElement | null>(null);
  const blobCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const gridCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const glyphsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const blobControllerRef = useRef<ReturnType<typeof createBlobScene> | null>(
    null,
  );
  const gridControllerRef = useRef<ReturnType<typeof createGridLayer> | null>(
    null,
  );
  const particlesControllerRef =
    useRef<ReturnType<typeof createParticlesLayer> | null>(null);
  const glyphsControllerRef =
    useRef<ReturnType<typeof createGlyphsLayer> | null>(null);

  useLayoutEffect(() => {
    if (
      !shellRef.current ||
      !logoRef.current ||
      !subtitleRef.current ||
      !ringsRef.current ||
      !blobCanvasRef.current
    ) {
      return;
    }

    blobControllerRef.current = createBlobScene(blobCanvasRef.current);
    blobControllerRef.current.start();

    const tl = gsap.timeline({ paused: true });

    tl.set(shellRef.current, { opacity: 0, y: 30 });
    tl.set([logoRef.current, subtitleRef.current], { opacity: 0, y: 20 });
    tl.set(ringsRef.current, { scale: 0.8, opacity: 0 });

    tl.to(shellRef.current, {
      opacity: 1,
      y: 0,
      duration: 0.6,
      ease: "power2.out",
    })
      .to(
        ringsRef.current,
        {
          opacity: 1,
          scale: 1,
          duration: 0.9,
          ease: "elastic.out(1, 0.75)",
        },
        "-=0.2",
      )
      .to(
        logoRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          onStart: () => {
            const letters =
              logoRef.current?.querySelectorAll<HTMLSpanElement>(
                "[data-letter]",
              ) ?? [];
            gsap.fromTo(
              letters,
              {
                y: 12,
                opacity: 0,
                filter: "blur(6px)",
              },
              {
                y: 0,
                opacity: 1,
                filter: "blur(0px)",
                duration: 0.7,
                ease: "power3.out",
                stagger: 0.04,
              },
            );
          },
        },
        "-=0.2",
      )
      .to(
        subtitleRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power2.out",
        },
        "-=0.2",
      );

    tl.play(0);

    if (ringsRef.current) {
      const ringsTl = gsap.timeline({
        repeat: -1,
        defaults: { ease: "sine.inOut" },
      });

      ringsTl.to(
        ringsRef.current,
        {
          scale: 1.05,
          opacity: 0.85,
          duration: 2.4,
        },
        0,
      );

      ringsTl.to(
        ringsRef.current,
        {
          scale: 1,
          opacity: 0.6,
          duration: 2.4,
        },
        2.4,
      );
    }

    const exit = () => {
      const exitTl = gsap.timeline({
        onComplete: () => {
          setVisible(false);
        },
      });

      exitTl
        .to(
          blobCanvasRef.current,
          {
            scale: 0.7,
            opacity: 0,
            duration: 0.7,
            ease: "power2.inOut",
          },
          0,
        )
        .to(
          [logoRef.current, subtitleRef.current],
          {
            opacity: 0,
            y: -20,
            filter: "blur(8px)",
            duration: 0.6,
            ease: "power2.in",
          },
          0,
        )
        .to(
          ringsRef.current,
          {
            opacity: 0,
            scale: 0.9,
            duration: 0.6,
            ease: "power2.inOut",
          },
          0,
        )
        .to(
          shellRef.current,
          {
            y: -80,
            opacity: 0,
            duration: 0.6,
            ease: "power2.inOut",
          },
          0.1,
        );
    };

    const hideTimeout = window.setTimeout(exit, 2600);

    return () => {
      window.clearTimeout(hideTimeout);
      blobControllerRef.current?.stop();
      blobControllerRef.current = null;
      gsap.killTweensOf("*");
    };
  }, []);

  useEffect(() => {
    if (
      !gridCanvasRef.current ||
      !particlesCanvasRef.current ||
      !glyphsCanvasRef.current
    ) {
      return;
    }

    gridControllerRef.current = createGridLayer(gridCanvasRef.current);
    particlesControllerRef.current = createParticlesLayer(
      particlesCanvasRef.current,
    );
    glyphsControllerRef.current = createGlyphsLayer(
      glyphsCanvasRef.current,
    );

    gridControllerRef.current.start();
    particlesControllerRef.current.start();
    glyphsControllerRef.current.start();

    registerLoaderControls({
      show: () => setVisible(true),
      hide: () => setVisible(false),
      startBg: () => {
        gridControllerRef.current?.start();
        particlesControllerRef.current?.start();
        glyphsControllerRef.current?.start();
      },
      stopBg: () => {
        gridControllerRef.current?.stop();
        particlesControllerRef.current?.stop();
        glyphsControllerRef.current?.stop();
      },
    });

    return () => {
      gridControllerRef.current?.stop();
      particlesControllerRef.current?.stop();
      glyphsControllerRef.current?.stop();
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <canvas
          ref={gridCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
        <canvas
          ref={particlesCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
        <canvas
          ref={glyphsCanvasRef}
          className="absolute inset-0 w-full h-full"
        />
      </div>

      <div className="cyber-scanlines" />
      <div className="cyber-noise-overlay" />

      <div
        ref={shellRef}
        className="fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-b from-black/90 via-background/95 to-black/95 backdrop-blur-2xl"
      >
        <div className="relative flex flex-col items-center text-center px-6">
          <div
            ref={ringsRef}
            className="absolute -inset-32 rounded-full opacity-60"
          >
            <div className="absolute inset-10 rounded-full border border-neon-cyan/40 blur-lg" />
            <div className="absolute inset-4 rounded-full border border-neon-purple/30 blur-xl" />
          </div>

          <div className="relative w-64 h-64 mb-6">
            <canvas
              ref={blobCanvasRef}
              className="w-full h-full"
            />
          </div>

          <div ref={logoRef} className="relative mb-2">
            <h1 className="text-4xl sm:text-5xl font-display font-bold tracking-[0.2em] uppercase text-neon-cyan text-glow-cyan">
              {"MALWIKI".split("").map((ch, i) => (
                <span
                  key={i}
                  data-letter
                  className="inline-block"
                >
                  {ch}
                </span>
              ))}
            </h1>
          </div>

          <div
            ref={subtitleRef}
            className="text-sm sm:text-base text-muted-foreground/80 mt-1"
          >
            Global Malware Intelligence Archive
          </div>
        </div>
      </div>
    </>
  );
}


