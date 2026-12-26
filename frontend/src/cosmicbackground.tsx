import { useEffect, useRef } from 'react';


interface Star {
  x: number;
  y: number;
  radius: number;
  opacity: number;
  speed: number;
  phase: number;
}

export function CosmicBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frame = 0;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const stars: Star[] = Array.from(
      { length: 240 },
      () => ({
        x: Math.random(),
        y: Math.random(),
        radius: Math.random() * 1.3 + 0.2,
        opacity: Math.random() * 0.65 + 0.15,
        speed: Math.random() * 0.00002 + 0.000005,
        phase: Math.random() * Math.PI * 2,
      })
    );

    function resize() {
      if (!canvas || !ctx) return;

      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    let lastTime = 0;

    function animate(time: number) {
      if (!ctx) return;

      const delta = lastTime
        ? Math.min(time - lastTime, 50)
        : 0;

      lastTime = time;

      ctx.clearRect(0, 0, width, height);

      stars.forEach((star) => {
        if (!reducedMotion) {
          star.y = (star.y + star.speed * delta) % 1;
        }

        const twinkle = reducedMotion
          ? 1
          : 0.7 + Math.sin(time * 0.001 + star.phase) * 0.3;

        ctx.beginPath();

        ctx.arc(
          star.x * width,
          star.y * height,
          star.radius,
          0,
          Math.PI * 2
        );

        ctx.fillStyle =
          `rgba(190, 220, 255, ${star.opacity * twinkle})`;

        ctx.fill();
      });

      if (!reducedMotion) {
        frame = requestAnimationFrame(animate);
      }
    }

    function handleResize() {
      resize();

      if (reducedMotion) {
        animate(0);
      }
    }

    resize();
    animate(0);

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <div className="cosmic-background" aria-hidden="true">
      <div className="cosmic-nebula cosmic-nebula-blue" />
      <div className="cosmic-nebula cosmic-nebula-purple" />
      <div className="cosmic-nebula cosmic-nebula-cyan" />

      <canvas
        ref={canvasRef}
        className="cosmic-stars"
      />

      <div className="cosmic-vignette" />
    </div>
  );
}