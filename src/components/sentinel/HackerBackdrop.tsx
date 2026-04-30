import { useEffect, useRef } from "react";

/**
 * Full-screen animated "hacker" backdrop:
 * - Matrix-style katakana rain on canvas
 * - Layered grid + radial vignette + scanlines + flicker
 * Sits behind all content (z-0). All colors via design tokens.
 */
const HackerBackdrop = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let columns = 0;
    let drops: number[] = [];
    const fontSize = 14;

    const glyphs =
      "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ0123456789<>/\\|=+*#$%&";

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + "px";
      canvas.style.height = height + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      columns = Math.floor(width / fontSize);
      drops = new Array(columns).fill(0).map(() => Math.random() * -50);
    };

    resize();
    window.addEventListener("resize", resize);

    let raf = 0;
    let last = 0;
    const interval = 55; // ms per frame — slower = more cinematic

    const draw = (t: number) => {
      if (t - last >= interval) {
        last = t;
        // Trail fade — uses background HSL
        ctx.fillStyle = "hsla(222, 47%, 4%, 0.08)";
        ctx.fillRect(0, 0, width, height);

        ctx.font = `${fontSize}px JetBrains Mono, monospace`;

        for (let i = 0; i < columns; i++) {
          const ch = glyphs.charAt(Math.floor(Math.random() * glyphs.length));
          const x = i * fontSize;
          const y = drops[i] * fontSize;

          // Lead glyph — bright cyan
          ctx.fillStyle = "hsla(178, 100%, 75%, 0.95)";
          ctx.fillText(ch, x, y);

          // Trail — dimmer
          ctx.fillStyle = "hsla(178, 100%, 52%, 0.45)";
          ctx.fillText(ch, x, y - fontSize);

          // Occasional violet accent
          if (Math.random() > 0.985) {
            ctx.fillStyle = "hsla(268, 80%, 65%, 0.7)";
            ctx.fillText(ch, x, y - fontSize * 2);
          }

          if (y > height && Math.random() > 0.975) {
            drops[i] = 0;
          }
          drops[i] += 1;
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
    >
      {/* Base void gradient */}
      <div className="absolute inset-0 bg-gradient-void" />

      {/* Matrix rain canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full opacity-[0.55] mix-blend-screen"
      />

      {/* Dense tactical grid */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "linear-gradient(hsl(178 100% 52% / 0.07) 1px, transparent 1px), linear-gradient(90deg, hsl(178 100% 52% / 0.07) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      {/* Coarser secondary grid */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            "linear-gradient(hsl(268 80% 60% / 0.08) 1px, transparent 1px), linear-gradient(90deg, hsl(268 80% 60% / 0.08) 1px, transparent 1px)",
          backgroundSize: "160px 160px",
        }}
      />

      {/* Quantum radial bloom */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 80% 60% at 50% 0%, hsl(178 100% 52% / 0.18), transparent 60%), radial-gradient(ellipse 60% 50% at 90% 100%, hsl(268 80% 60% / 0.16), transparent 60%), radial-gradient(ellipse 50% 40% at 5% 80%, hsl(38 100% 58% / 0.08), transparent 60%)",
        }}
      />

      {/* CRT scanlines */}
      <div
        className="absolute inset-0 opacity-[0.18]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(0deg, transparent 0, transparent 2px, hsl(178 100% 52% / 0.35) 2px, hsl(178 100% 52% / 0.35) 3px)",
        }}
      />

      {/* Vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 40%, hsl(222 47% 4% / 0.85) 100%)",
        }}
      />

      {/* Sweeping scan line */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent animate-scan-y opacity-60" />

      {/* Flicker overlay */}
      <div className="absolute inset-0 bg-primary/[0.015] animate-flicker" />
    </div>
  );
};

export default HackerBackdrop;
