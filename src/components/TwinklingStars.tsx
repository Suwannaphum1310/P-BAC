import { useEffect, useRef } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  maxOpacity: number;
  twinkleSpeed: number;
  direction: number; // 1 for fading in, -1 for fading out
}

export default function TwinklingStars() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { actualTheme } = useTheme();

  useEffect(() => {
    // Only run the star field animation in dark mode to save CPU/GPU resources
    if (actualTheme !== 'dark') return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    const stars: Star[] = [];
    const starCount = Math.floor((width * height) / 12000); // Dynamic star count based on screen area

    // Initialize stars
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.3 + 0.5, // 0.5px to 1.8px
        opacity: Math.random(),
        maxOpacity: Math.random() * 0.6 + 0.3, // Max opacity between 0.3 and 0.9
        twinkleSpeed: Math.random() * 0.015 + 0.005, // Speed of fade in/out
        direction: Math.random() > 0.5 ? 1 : -1,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      
      // Reposition stars that fall out of bounds
      stars.forEach(star => {
        if (star.x > width) star.x = Math.random() * width;
        if (star.y > height) star.y = Math.random() * height;
      });
    };

    window.addEventListener('resize', handleResize);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      stars.forEach(star => {
        // Update opacity
        star.opacity += star.twinkleSpeed * star.direction;

        // Reverse fade direction when hitting boundary
        if (star.opacity >= star.maxOpacity) {
          star.opacity = star.maxOpacity;
          star.direction = -1;
        } else if (star.opacity <= 0.05) {
          star.opacity = 0.05;
          star.direction = 1;
        }

        // Draw star
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${star.opacity})`;
        ctx.shadowBlur = star.size * 2;
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.fill();
      });

      // Reset shadow blur for other drawing operations (good practice)
      ctx.shadowBlur = 0;

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, [actualTheme]);

  if (actualTheme !== 'dark') return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full pointer-events-none z-0"
      style={{ mixBlendMode: 'screen' }}
    />
  );
}
