import { useEffect, useRef } from 'react';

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

    const stars = Array.from({ length: 1400 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: Math.random() * 0.65 + 0.15,
      opacity: Math.random() * 0.65 + 0.1,
      speed: Math.random() * 0.000004 + 0.000001,
      phase: Math.random() * Math.PI * 2,
    }));

    function resize() {
      if (!canvas || !ctx) return;

      width = window.innerWidth;
      height = window.innerHeight;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

      canvas.width = width * dpr;
      canvas.height = height * dpr;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function animate(time: number) {
      if (!ctx) return;

      const t = reducedMotion ? 0 : time;

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      stars.forEach((star) => {
        const y = ((star.y + t * star.speed) % 1) * height;

        const twinkle =
          0.85 + Math.sin(t * 0.0005 + star.phase) * 0.15;

        ctx.beginPath();

        ctx.arc(
          star.x * width,
          y,
          star.size,
          0,
          Math.PI * 2
        );

        ctx.fillStyle =
          `rgba(230, 235, 245, ${star.opacity * twinkle})`;

        ctx.fill();
      });

      if (!reducedMotion) {
        frame = requestAnimationFrame(animate);
      }
    }

    function handleResize() {
      resize();
      if (reducedMotion) animate(0);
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
    <div className="deep-space-background" aria-hidden="true">
      <canvas ref={canvasRef} className="deep-space-canvas" />
    </div>
  );
}