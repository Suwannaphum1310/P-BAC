import { useEffect, useRef, useState } from 'react';
import { useTheme } from '@/contexts/ThemeContext';

type SnowLayer = 'far' | 'mid' | 'near';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  vy: number;
  vxBias: number;
  swaySpeed: number;
  swayFreq: number;
  swayPhase: number;
  windFactor: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  layer: SnowLayer;
  variant: 0 | 1 | 2;
}

type SpriteAtlas = Record<SnowLayer, HTMLCanvasElement[]>;

const SPRITE_SIZE = 72;

const LAYER_CONFIG: Record<
  SnowLayer,
  {
    weight: number;
    radiusRange: [number, number];
    vyRange: [number, number];
    swaySpeedRange: [number, number];
    swayFreqRange: [number, number];
    windFactor: number;
    alphaDark: [number, number];
    alphaLight: [number, number];
  }
> = {
  far: {
    weight: 0.42,
    radiusRange: [1.8, 3.1],
    vyRange: [20, 35],
    swaySpeedRange: [5, 13],
    swayFreqRange: [0.4, 0.85],
    windFactor: 0.35,
    alphaDark: [0.4, 0.72],
    alphaLight: [0.48, 0.78],
  },
  mid: {
    weight: 0.42,
    radiusRange: [3.6, 6.4],
    vyRange: [38, 64],
    swaySpeedRange: [10, 22],
    swayFreqRange: [0.55, 1.05],
    windFactor: 0.85,
    alphaDark: [0.6, 0.92],
    alphaLight: [0.58, 0.88],
  },
  near: {
    // Out-of-focus foreground iOS camera bokeh discs: wider glow with gentle translucency
    weight: 0.16,
    radiusRange: [9.5, 18.5],
    vyRange: [60, 94],
    swaySpeedRange: [16, 30],
    swayFreqRange: [0.35, 0.75],
    windFactor: 1.45,
    alphaDark: [0.24, 0.44],
    alphaLight: [0.26, 0.46],
  },
};

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function buildFlakeSprite(
  theme: 'light' | 'dark',
  layer: SnowLayer,
  variant: 0 | 1 | 2
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = SPRITE_SIZE;
  canvas.height = SPRITE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const half = SPRITE_SIZE / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);

  if (theme === 'dark') {
    // Dark mode: Apple iOS Night Weather cool crystal white, ice sky-blue, & moonlit silver
    const tints: Record<0 | 1 | 2, { rgb: string; core: string }> = {
      0: { rgb: '226, 240, 255', core: '255, 255, 255' },
      1: { rgb: '125, 211, 252', core: '240, 249, 255' },
      2: { rgb: '199, 210, 254', core: '248, 250, 255' },
    };
    const palette = tints[variant];

    if (layer === 'near') {
      grad.addColorStop(0, `rgba(${palette.core}, 0.55)`);
      grad.addColorStop(0.35, `rgba(${palette.rgb}, 0.34)`);
      grad.addColorStop(0.72, `rgba(${palette.rgb}, 0.12)`);
      grad.addColorStop(1, `rgba(${palette.rgb}, 0)`);
    } else if (layer === 'mid') {
      grad.addColorStop(0, `rgba(${palette.core}, 1)`);
      grad.addColorStop(0.38, `rgba(${palette.core}, 0.92)`);
      grad.addColorStop(0.68, `rgba(${palette.rgb}, 0.48)`);
      grad.addColorStop(1, `rgba(${palette.rgb}, 0)`);
    } else {
      grad.addColorStop(0, `rgba(${palette.core}, 1)`);
      grad.addColorStop(0.48, `rgba(${palette.rgb}, 0.65)`);
      grad.addColorStop(1, `rgba(${palette.rgb}, 0)`);
    }
  } else {
    // Light mode: Matched to P-BAC editorial light theme (warm cream/slate cards + gold/ice accents)
    // Crisp specular white center ringed with frosted sky-slate OR warm champagne-gold shimmer
    const tints: Record<0 | 1 | 2, { ringRgb: string; haloRgb: string }> = {
      0: { ringRgb: '56, 189, 248', haloRgb: '100, 116, 139' }, // Crisp Arctic Sky + Cool Slate Frost
      1: { ringRgb: '129, 140, 248', haloRgb: '100, 116, 139' }, // Nordic Frost Blue-Silver
      2: { ringRgb: '204, 164, 59', haloRgb: '180, 130, 35' }, // P-BAC Warm Champagne Gold Shimmer
    };
    const palette = tints[variant];

    if (layer === 'near') {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.50)');
      grad.addColorStop(0.35, `rgba(${palette.ringRgb}, 0.32)`);
      grad.addColorStop(0.72, `rgba(${palette.haloRgb}, 0.16)`);
      grad.addColorStop(1, `rgba(${palette.haloRgb}, 0)`);
    } else if (layer === 'mid') {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
      grad.addColorStop(0.34, `rgba(${palette.ringRgb}, 0.72)`);
      grad.addColorStop(0.68, `rgba(${palette.haloRgb}, 0.36)`);
      grad.addColorStop(1, `rgba(${palette.haloRgb}, 0)`);
    } else {
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      grad.addColorStop(0.45, `rgba(${palette.ringRgb}, 0.74)`);
      grad.addColorStop(0.78, `rgba(${palette.haloRgb}, 0.38)`);
      grad.addColorStop(1, `rgba(${palette.haloRgb}, 0)`);
    }
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, half, 0, Math.PI * 2);
  ctx.fill();

  // Add a delicate 4-point frost glint star highlight inside mid-layer snowflakes for crisp iOS clarity
  if (layer === 'mid') {
    ctx.save();
    ctx.translate(half, half);
    const glintColor =
      theme === 'dark'
        ? 'rgba(255, 255, 255, 0.82)'
        : variant === 2
          ? 'rgba(255, 251, 235, 0.95)'
          : 'rgba(255, 255, 255, 0.95)';
    ctx.fillStyle = glintColor;
    const armLen = half * 0.56;
    const armWidth = 2.2;
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, armLen, armWidth, (i * Math.PI) / 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  return canvas;
}

function createSpriteAtlas(theme: 'light' | 'dark'): SpriteAtlas {
  const layers: SnowLayer[] = ['far', 'mid', 'near'];
  const variants: (0 | 1 | 2)[] = [0, 1, 2];
  return layers.reduce((acc, layer) => {
    acc[layer] = variants.map((variant) => buildFlakeSprite(theme, layer, variant));
    return acc;
  }, {} as SpriteAtlas);
}

function pickLayer(): SnowLayer {
  const r = Math.random();
  if (r < LAYER_CONFIG.far.weight) return 'far';
  if (r < LAYER_CONFIG.far.weight + LAYER_CONFIG.mid.weight) return 'mid';
  return 'near';
}

function createFlake(
  width: number,
  height: number,
  theme: 'light' | 'dark',
  spawnAboveViewport = false,
  fixedLayer?: SnowLayer
): Snowflake {
  const layer = fixedLayer ?? pickLayer();
  const cfg = LAYER_CONFIG[layer];
  const [rMin, rMax] = cfg.radiusRange;
  const [vyMin, vyMax] = cfg.vyRange;
  const [swayMin, swayMax] = cfg.swaySpeedRange;
  const [freqMin, freqMax] = cfg.swayFreqRange;
  const [aMin, aMax] = theme === 'dark' ? cfg.alphaDark : cfg.alphaLight;
  const radius = randomRange(rMin, rMax);

  return {
    x: randomRange(-20, width + 20),
    y: spawnAboveViewport ? -radius * 2 - randomRange(0, 40) : randomRange(-20, height + 20),
    radius,
    vy: randomRange(vyMin, vyMax),
    vxBias: randomRange(-4, 8),
    swaySpeed: randomRange(swayMin, swayMax),
    swayFreq: randomRange(freqMin, freqMax),
    swayPhase: randomRange(0, Math.PI * 2),
    windFactor: cfg.windFactor,
    baseAlpha: randomRange(aMin, aMax),
    twinkleSpeed: randomRange(0.9, 2.3),
    twinklePhase: randomRange(0, Math.PI * 2),
    layer,
    variant: (Math.floor(Math.random() * 3) as 0 | 1 | 2),
  };
}

const LAYER_ORDER: Record<SnowLayer, number> = { far: 0, mid: 1, near: 2 };

function sortByDepth(flakes: Snowflake[]): void {
  flakes.sort((a, b) => LAYER_ORDER[a.layer] - LAYER_ORDER[b.layer]);
}

function targetFlakeCount(width: number, height: number): number {
  const scaled = Math.round((width * height) / 16500);
  return Math.max(46, Math.min(115, scaled));
}

/**
 * Global Apple iOS Weather-inspired multi-depth snowfall overlay.
 * Adapts to Dark Mode (luminous arctic ice glow) and Light Mode (glacier frost & P-BAC champagne gold shimmer).
 */
export default function SnowfallOverlay() {
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth >= 1024 && !window.matchMedia('(pointer: coarse)').matches;
  });

  useEffect(() => {
    const checkDevice = () => {
      const desktop = window.innerWidth >= 1024 && !window.matchMedia('(pointer: coarse)').matches;
      setIsDesktop(desktop);
    };
    checkDevice();
    window.addEventListener('resize', checkDevice, { passive: true });
    return () => window.removeEventListener('resize', checkDevice);
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { actualTheme } = useTheme();
  const themeRef = useRef<'light' | 'dark'>(actualTheme);
  const atlasRef = useRef<SpriteAtlas | null>(null);
  const flakesRef = useRef<Snowflake[]>([]);

  // Rebuild sprite atlas cleanly when light/dark theme toggles without resetting flake positions
  useEffect(() => {
    if (!isDesktop) return;
    themeRef.current = actualTheme;
    atlasRef.current = createSpriteAtlas(actualTheme);
    for (const flake of flakesRef.current) {
      const cfg = LAYER_CONFIG[flake.layer];
      const [aMin, aMax] = actualTheme === 'dark' ? cfg.alphaDark : cfg.alphaLight;
      flake.baseAlpha = randomRange(aMin, aMax);
    }
  }, [actualTheme, isDesktop]);

  useEffect(() => {
    if (!isDesktop) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!atlasRef.current) {
      atlasRef.current = createSpriteAtlas(themeRef.current);
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let animationFrameId: number | null = null;
    let lastTimestamp = performance.now();
    let elapsedSeconds = 0;

    const syncCanvasSize = () => {
      const prevWidth = width || 1;
      const prevHeight = height || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const desiredCount = targetFlakeCount(width, height);
      if (flakesRef.current.length === 0) {
        flakesRef.current = Array.from({ length: desiredCount }, () =>
          createFlake(width, height, themeRef.current, false)
        );
        sortByDepth(flakesRef.current);
      } else {
        const rx = width / prevWidth;
        const ry = height / prevHeight;
        for (const f of flakesRef.current) {
          f.x *= rx;
          f.y *= ry;
        }
        let added = false;
        while (flakesRef.current.length < desiredCount) {
          flakesRef.current.push(createFlake(width, height, themeRef.current, false));
          added = true;
        }
        if (flakesRef.current.length > desiredCount) {
          flakesRef.current.length = desiredCount;
        } else if (added) {
          sortByDepth(flakesRef.current);
        }
      }
    };

    const stopAnimation = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const drawFrame = (now: number) => {
      if (document.hidden) {
        stopAnimation();
        return;
      }

      // Gently calm fall speed when OS reduced-motion is enabled instead of disabling snow completely
      const motionScale = reducedMotionQuery.matches ? 0.65 : 1;
      const dt = Math.min((now - lastTimestamp) / 1000, 0.05) * motionScale;
      lastTimestamp = now;
      elapsedSeconds += dt;

      ctx.clearRect(0, 0, width, height);

      const atlas = atlasRef.current;
      if (atlas) {
        const globalWind =
          Math.sin(elapsedSeconds * 0.22) * 14 + Math.cos(elapsedSeconds * 0.47) * 5;
        const margin = 36;

        for (let i = 0; i < flakesRef.current.length; i++) {
          const flake = flakesRef.current[i];

          flake.y += flake.vy * dt;
          flake.x +=
            (globalWind * flake.windFactor +
              Math.cos(elapsedSeconds * flake.swayFreq + flake.swayPhase) * flake.swaySpeed +
              flake.vxBias) *
            dt;

          if (flake.y > height + margin) {
            flakesRef.current[i] = createFlake(width, height, themeRef.current, true, flake.layer);
            continue;
          }
          if (flake.x > width + margin) {
            flake.x = -margin;
          } else if (flake.x < -margin) {
            flake.x = width + margin;
          }

          let edgeFade = 1;
          if (flake.y < 24) {
            edgeFade = Math.max(0, (flake.y + 12) / 36);
          } else if (flake.y > height - 24) {
            edgeFade = Math.max(0, (height + 12 - flake.y) / 36);
          }

          const twinkle =
            0.84 + 0.16 * Math.sin(elapsedSeconds * flake.twinkleSpeed + flake.twinklePhase);
          const alpha = flake.baseAlpha * twinkle * edgeFade;
          if (alpha <= 0.01) continue;

          const sprite = atlas[flake.layer][flake.variant];
          const diameter = flake.radius * 2;
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            sprite,
            flake.x - flake.radius,
            flake.y - flake.radius,
            diameter,
            diameter
          );
        }

        ctx.globalAlpha = 1;
      }

      animationFrameId = requestAnimationFrame(drawFrame);
    };

    const startAnimation = () => {
      if (document.hidden) return;
      if (animationFrameId === null) {
        lastTimestamp = performance.now();
        animationFrameId = requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopAnimation();
      } else {
        startAnimation();
      }
    };

    syncCanvasSize();
    startAnimation();

    window.addEventListener('resize', syncCanvasSize, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopAnimation();
      window.removeEventListener('resize', syncCanvasSize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isDesktop]);

  if (!isDesktop) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 w-full h-full pointer-events-none select-none z-[1]"
    />
  );
}
