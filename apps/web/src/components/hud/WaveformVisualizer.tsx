import { useEffect, useRef } from 'react';
import { audioLevelRef } from '../../services/audio-level.js';

export function WaveformVisualizer({ active, calmMode }: { active: boolean; calmMode: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const { width, height } = canvas;
      ctx.clearRect(0, 0, width, height);

      const midY = height / 2;
      const amp = calmMode
        ? active
          ? 6
          : 2
        : 4 +
          Math.max(audioLevelRef.level, audioLevelRef.speaking ? 0.45 : active ? 0.14 : 0.04) *
            (height * 0.42);

      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = audioLevelRef.speaking ? '#FFB020' : '#00E5FF';

      for (let x = 0; x <= width; x += 3) {
        const norm = x / width;
        const envelope = Math.sin(norm * Math.PI);
        const y = midY + Math.sin(norm * 18 + phase) * amp * envelope;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      if (!calmMode) {
        phase += active || audioLevelRef.speaking ? 0.18 : 0.05;
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, calmMode]);

  return (
    <canvas
      ref={canvasRef}
      width={280}
      height={44}
      className="h-11 w-full max-w-[280px]"
      aria-hidden="true"
    />
  );
}
