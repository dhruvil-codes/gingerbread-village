import { useEffect, useRef } from 'react';
import type { WeatherMode } from '../types';
import './AtmosphereLayer.css';

export interface AtmosphereLayerProps {
  weatherMode: WeatherMode;
}

interface Star {
  nx: number;
  ny: number;
  radius: number;
  phase: number;
  speed: number;
  baseAlpha: number;
  tint: string;
  hasGleam: boolean;
}

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  layer: 0 | 1 | 2;
  speedY: number;
  driftX: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  alpha: number;
  densityRank: number;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  age: number;
  life: number;
  rotation: number;
  rotationSpeed: number;
  kind: 'star' | 'dust';
  color: string;
}

interface WeatherPreset {
  starAlpha: number;
  snowDensity: number;
  windX: number;
  gustAmp: number;
  speedScale: number;
  streakFactor: number;
  flakeAlphaScale: number;
}

const WEATHER_PRESETS: Record<WeatherMode, WeatherPreset> = {
  day: {
    starAlpha: 0,
    snowDensity: 0.34,
    windX: 10,
    gustAmp: 6,
    speedScale: 0.72,
    streakFactor: 0,
    flakeAlphaScale: 0.78,
  },
  night: {
    starAlpha: 1,
    snowDensity: 0.7,
    windX: 16,
    gustAmp: 10,
    speedScale: 0.98,
    streakFactor: 0,
    flakeAlphaScale: 0.94,
  },
  blizzard: {
    starAlpha: 0.24,
    snowDensity: 1,
    windX: 165,
    gustAmp: 68,
    speedScale: 1.92,
    streakFactor: 1,
    flakeAlphaScale: 1,
  },
};

const STAR_TINTS = ['#fff8e6', '#ffefc8', '#e6f3ff', '#cfe6ff', '#fffcf5'];
const SPARKLE_COLORS = ['#ffe6a3', '#ffd275', '#fff8df', '#ffc766'];
const LAYER_PARALLAX: readonly [number, number, number] = [0.35, 0.85, 1.55];
const MAX_SPARKLES = 56;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function createStars(count: number): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < count; i++) {
    const isBright = i % 7 === 0;
    stars.push({
      nx: Math.random(),
      ny: Math.pow(Math.random(), 1.32) * 0.74,
      radius: isBright ? 1.35 + Math.random() * 1.15 : 0.55 + Math.random() * 1.05,
      phase: Math.random() * Math.PI * 2,
      speed: 0.7 + Math.random() * 1.8,
      baseAlpha: isBright ? 0.65 + Math.random() * 0.35 : 0.28 + Math.random() * 0.5,
      tint: STAR_TINTS[i % STAR_TINTS.length],
      hasGleam: isBright && i % 14 === 0,
    });
  }
  return stars;
}

function createSnowflakes(width: number, height: number): Snowflake[] {
  const isCompact = width < 768;
  const counts: readonly [number, number, number] = isCompact ? [54, 42, 18] : [90, 68, 28];
  const flakes: Snowflake[] = [];

  for (let layerIndex = 0; layerIndex < 3; layerIndex++) {
    const layer = layerIndex as 0 | 1 | 2;
    const count = counts[layer];
    for (let i = 0; i < count; i++) {
      const radius =
        layer === 0
          ? 0.85 + Math.random() * 0.95
          : layer === 1
            ? 1.8 + Math.random() * 1.45
            : 3.6 + Math.random() * 3.1;
      const speedY =
        layer === 0
          ? 18 + Math.random() * 18
          : layer === 1
            ? 34 + Math.random() * 26
            : 54 + Math.random() * 34;
      const alpha =
        layer === 0
          ? 0.32 + Math.random() * 0.3
          : layer === 1
            ? 0.54 + Math.random() * 0.34
            : 0.38 + Math.random() * 0.32;

      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius,
        layer,
        speedY,
        driftX: (Math.random() - 0.5) * (layer === 0 ? 10 : layer === 1 ? 18 : 24),
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.6 + Math.random() * 1.15,
        swayAmp: layer === 0 ? 8 : layer === 1 ? 18 : 28,
        alpha,
        densityRank: count > 1 ? i / (count - 1) : 0,
      });
    }
  }

  return flakes;
}

function createBokehSprite(): HTMLCanvasElement {
  const size = 48;
  const sprite = document.createElement('canvas');
  sprite.width = size;
  sprite.height = size;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, 'rgba(255, 253, 248, 0.95)');
    grad.addColorStop(0.38, 'rgba(246, 250, 255, 0.62)');
    grad.addColorStop(0.72, 'rgba(220, 238, 255, 0.18)');
    grad.addColorStop(1, 'rgba(220, 238, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return sprite;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerRadius: number,
  rotation: number,
  color: string,
  alpha: number
) {
  const innerRadius = outerRadius * 0.28;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function AtmosphereLayer({ weatherMode }: AtmosphereLayerProps) {
  const backCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const frontCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const weatherModeRef = useRef<WeatherMode>(weatherMode);
  const renderStaticRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    weatherModeRef.current = weatherMode;
    renderStaticRef.current?.();
  }, [weatherMode]);

  useEffect(() => {
    const backCanvas = backCanvasRef.current;
    const frontCanvas = frontCanvasRef.current;
    if (!backCanvas || !frontCanvas) return;

    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const bokehSprite = createBokehSprite();
    const stars = createStars(width < 768 ? 72 : 112);
    let flakes = createSnowflakes(width, height);
    const sparkles: Sparkle[] = [];

    const initialPreset = WEATHER_PRESETS[weatherModeRef.current];
    const currentState: WeatherPreset = { ...initialPreset };

    const parallax = {
      targetX: 0,
      targetY: 0,
      currentX: 0,
      currentY: 0,
    };

    let lastSparkleX = -999;
    let lastSparkleY = -999;
    let lastSparkleTime = 0;
    let rafId: number | null = null;
    let lastFrameTime = performance.now();
    let elapsed = 0;

    const sizeCanvases = () => {
      const prevWidth = width || window.innerWidth;
      const prevHeight = height || window.innerHeight;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      for (const canvas of [backCanvas, frontCanvas]) {
        canvas.width = Math.max(1, Math.floor(width * dpr));
        canvas.height = Math.max(1, Math.floor(height * dpr));
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
      }

      backCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frontCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (prevWidth > 0 && prevHeight > 0) {
        const scaleX = width / prevWidth;
        const scaleY = height / prevHeight;
        for (const flake of flakes) {
          flake.x *= scaleX;
          flake.y *= scaleY;
        }
      }
    };

    const drawScene = (dt: number, animate: boolean) => {
      const target = WEATHER_PRESETS[weatherModeRef.current];
      const blend = animate ? Math.min(1, dt * 3.2) : 1;

      currentState.starAlpha = lerp(currentState.starAlpha, target.starAlpha, blend);
      currentState.snowDensity = lerp(currentState.snowDensity, target.snowDensity, blend);
      currentState.windX = lerp(currentState.windX, target.windX, blend);
      currentState.gustAmp = lerp(currentState.gustAmp, target.gustAmp, blend);
      currentState.speedScale = lerp(currentState.speedScale, target.speedScale, blend);
      currentState.streakFactor = lerp(currentState.streakFactor, target.streakFactor, blend);
      currentState.flakeAlphaScale = lerp(
        currentState.flakeAlphaScale,
        target.flakeAlphaScale,
        blend
      );

      if (animate) {
        const pEase = Math.min(1, dt * 4.5);
        parallax.currentX = lerp(parallax.currentX, parallax.targetX, pEase);
        parallax.currentY = lerp(parallax.currentY, parallax.targetY, pEase);
      } else {
        parallax.currentX = 0;
        parallax.currentY = 0;
      }

      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      // 1. Twinkling Starfield (back canvas)
      if (currentState.starAlpha > 0.01) {
        const starShiftX = -parallax.currentX * 8;
        const starShiftY = -parallax.currentY * 5;

        for (let i = 0; i < stars.length; i++) {
          const star = stars[i];
          const twinkle = animate
            ? 0.56 + 0.44 * Math.sin(elapsed * star.speed + star.phase)
            : 0.85;
          const alpha = star.baseAlpha * twinkle * currentState.starAlpha;
          if (alpha < 0.02) continue;

          const sx = star.nx * width + starShiftX;
          const sy = star.ny * height + starShiftY;

          backCtx.globalAlpha = alpha;
          backCtx.fillStyle = star.tint;
          backCtx.beginPath();
          backCtx.arc(sx, sy, star.radius, 0, Math.PI * 2);
          backCtx.fill();

          if (star.hasGleam && alpha > 0.36) {
            const gleamLen = star.radius * 3.4;
            backCtx.globalAlpha = alpha * 0.55;
            backCtx.strokeStyle = star.tint;
            backCtx.lineWidth = 0.8;
            backCtx.beginPath();
            backCtx.moveTo(sx - gleamLen, sy);
            backCtx.lineTo(sx + gleamLen, sy);
            backCtx.moveTo(sx, sy - gleamLen);
            backCtx.lineTo(sx, sy + gleamLen);
            backCtx.stroke();
          }
        }
        backCtx.globalAlpha = 1;
      }

      // 2. Layered Parallax Snowfall (layer 0 -> back canvas, layers 1 & 2 -> front canvas)
      const gustWave = animate
        ? Math.sin(elapsed * 0.72) * 0.65 + Math.sin(elapsed * 1.68) * 0.35
        : 0;
      const activeWind = currentState.windX + currentState.gustAmp * gustWave;
      const maxParallaxX = width < 768 ? 14 : 30;
      const maxParallaxY = width < 768 ? 6 : 12;

      for (let i = 0; i < flakes.length; i++) {
        const flake = flakes[i];
        const densityFade = Math.max(
          0,
          Math.min(1, (currentState.snowDensity - flake.densityRank) * 6 + 0.15)
        );
        if (densityFade <= 0.01) continue;

        const depthFactor = LAYER_PARALLAX[flake.layer];

        if (animate) {
          const sway =
            Math.sin(elapsed * flake.swaySpeed + flake.swayPhase) *
            flake.swayAmp *
            (1 - currentState.streakFactor * 0.55);
          const vx = activeWind * depthFactor + flake.driftX + sway;
          const vy = flake.speedY * currentState.speedScale;

          flake.x += vx * dt;
          flake.y += vy * dt;

          const pad = 28;
          if (flake.y > height + pad) {
            flake.y = -pad;
            flake.x = Math.random() * width;
          }
          if (flake.x > width + pad) {
            flake.x = -pad;
          } else if (flake.x < -pad) {
            flake.x = width + pad;
          }
        }

        const drawX = flake.x - parallax.currentX * maxParallaxX * depthFactor;
        const drawY = flake.y - parallax.currentY * maxParallaxY * depthFactor;
        const alpha = flake.alpha * densityFade * currentState.flakeAlphaScale;
        const ctx = flake.layer === 0 ? backCtx : frontCtx;

        if (currentState.streakFactor > 0.25 && flake.layer < 2) {
          const streakScale = currentState.streakFactor * (flake.layer === 0 ? 0.045 : 0.065);
          const dx = activeWind * depthFactor * streakScale;
          const dy = flake.speedY * currentState.speedScale * streakScale;

          ctx.globalAlpha = alpha * 0.88;
          ctx.strokeStyle = '#f2f8ff';
          ctx.lineWidth = flake.radius * 1.15;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX - dx, drawY - dy);
          ctx.stroke();
        } else if (flake.layer === 2) {
          const spriteSize = flake.radius * 3.1;
          ctx.globalAlpha = alpha;
          ctx.drawImage(
            bokehSprite,
            drawX - spriteSize / 2,
            drawY - spriteSize / 2,
            spriteSize,
            spriteSize
          );
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = flake.layer === 0 ? '#e6f2ff' : '#fffdf8';
          ctx.beginPath();
          ctx.arc(drawX, drawY, flake.radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      backCtx.globalAlpha = 1;
      frontCtx.globalAlpha = 1;

      // 3. Subtle Cursor Sparkle Trail (front canvas, desktop mouse only)
      if (animate && sparkles.length > 0) {
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const s = sparkles[i];
          s.age += dt;
          if (s.age >= s.life) {
            sparkles.splice(i, 1);
            continue;
          }

          s.x += (s.vx + activeWind * 0.08) * dt;
          s.y += s.vy * dt;
          s.vy += 18 * dt;
          s.rotation += s.rotationSpeed * dt;

          const progress = s.age / s.life;
          const fade = progress < 0.2 ? progress / 0.2 : Math.pow(1 - (progress - 0.2) / 0.8, 1.5);
          const scale = 1 - progress * 0.45;
          const alpha = Math.max(0, Math.min(1, fade * 0.85));

          if (s.kind === 'star') {
            drawFourPointStar(frontCtx, s.x, s.y, s.size * scale, s.rotation, s.color, alpha);
          } else {
            frontCtx.globalAlpha = alpha;
            frontCtx.fillStyle = s.color;
            frontCtx.beginPath();
            frontCtx.arc(s.x, s.y, s.size * 0.42 * scale, 0, Math.PI * 2);
            frontCtx.fill();
          }
        }
        frontCtx.globalAlpha = 1;
      }
    };

    const tick = (now: number) => {
      const rawDt = (now - lastFrameTime) / 1000;
      lastFrameTime = now;
      const dt = Math.min(rawDt, 0.05);
      elapsed += dt;

      drawScene(dt, true);
      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId !== null) return;
      lastFrameTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
    };

    renderStaticRef.current = () => {
      if (reducedMotion) {
        drawScene(0, false);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (width > 0 && height > 0) {
        parallax.targetX = (event.clientX / width - 0.5) * 2;
        parallax.targetY = (event.clientY / height - 0.5) * 2;
      }

      if (reducedMotion || event.pointerType !== 'mouse') return;

      const now = performance.now();
      const dx = event.clientX - lastSparkleX;
      const dy = event.clientY - lastSparkleY;
      const distSq = dx * dx + dy * dy;

      if (distSq < 196 || now - lastSparkleTime < 26) return;

      lastSparkleX = event.clientX;
      lastSparkleY = event.clientY;
      lastSparkleTime = now;

      const emitCount = distSq > 1600 ? 2 : 1;
      for (let i = 0; i < emitCount; i++) {
        if (sparkles.length >= MAX_SPARKLES) {
          sparkles.shift();
        }
        const isStar = Math.random() < 0.42;
        sparkles.push({
          x: event.clientX + (Math.random() - 0.5) * 10,
          y: event.clientY + (Math.random() - 0.5) * 10,
          vx: (Math.random() - 0.5) * 16,
          vy: 10 + Math.random() * 18,
          size: isStar ? 4.2 + Math.random() * 3.4 : 2.2 + Math.random() * 2.2,
          age: 0,
          life: 0.65 + Math.random() * 0.45,
          rotation: Math.random() * Math.PI,
          rotationSpeed: (Math.random() - 0.5) * 2.4,
          kind: isStar ? 'star' : 'dust',
          color: SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)],
        });
      }
    };

    const onPointerLeave = () => {
      parallax.targetX = 0;
      parallax.targetY = 0;
    };

    const onResize = () => {
      const wasCompact = width < 768;
      sizeCanvases();
      const isCompact = width < 768;
      if (wasCompact !== isCompact) {
        flakes = createSnowflakes(width, height);
      }
      if (reducedMotion) {
        drawScene(0, false);
      }
    };

    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        stopLoop();
        sparkles.length = 0;
        drawScene(0, false);
      } else {
        startLoop();
      }
    };

    sizeCanvases();
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });
    motionQuery.addEventListener('change', onMotionChange);

    if (reducedMotion) {
      drawScene(0, false);
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      renderStaticRef.current = null;
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <div className="atmosphere-layer" aria-hidden="true">
      <div className="atmosphere-sky" data-mode={weatherMode}>
        <div
          className={`atmosphere-gradient atmosphere-gradient--day${
            weatherMode === 'day' ? ' is-active' : ''
          }`}
        />
        <div
          className={`atmosphere-gradient atmosphere-gradient--night${
            weatherMode === 'night' ? ' is-active' : ''
          }`}
        />
        <div
          className={`atmosphere-gradient atmosphere-gradient--blizzard${
            weatherMode === 'blizzard' ? ' is-active' : ''
          }`}
        />

        <div className="atmosphere-aurora">
          <div className="atmosphere-aurora__ribbon atmosphere-aurora__ribbon--one" />
          <div className="atmosphere-aurora__ribbon atmosphere-aurora__ribbon--two" />
        </div>

        <div className="atmosphere-celestial atmosphere-celestial--sun">
          <div className="atmosphere-sun-halo" />
          <div className="atmosphere-sun-core" />
        </div>

        <div className="atmosphere-celestial atmosphere-celestial--moon">
          <div className="atmosphere-moon-halo" />
          <svg
            className="atmosphere-moon-svg"
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="gvMoonGrad" x1="18" y1="12" x2="82" y2="88" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fffdf4" />
                <stop offset="55%" stopColor="#ffefc7" />
                <stop offset="100%" stopColor="#e8d09a" />
              </linearGradient>
            </defs>
            <path
              d="M66.5 14.5C47.5 13.5 30 28.4 28.6 48.2C27.2 68.1 42.3 85.2 62.2 86.5C71.5 87.1 80.1 84.1 86.8 78.6C79.4 80.2 71.4 79.4 64.2 75.7C49.6 68.1 43.9 50.1 51.5 35.5C55.1 28.5 61.1 23.4 68.1 20.6C70.6 19.6 69.2 14.6 66.5 14.5Z"
              fill="url(#gvMoonGrad)"
            />
          </svg>
        </div>

        <div className="atmosphere-celestial atmosphere-celestial--storm-moon">
          <div className="atmosphere-storm-halo" />
        </div>

        <div className="atmosphere-clouds">
          <div className="atmosphere-cloud atmosphere-cloud--1" />
          <div className="atmosphere-cloud atmosphere-cloud--2" />
          <div className="atmosphere-cloud atmosphere-cloud--3" />
        </div>

        <div className="atmosphere-blizzard-haze" />
        <div className="atmosphere-horizon-glow" />
      </div>

      <canvas ref={backCanvasRef} className="atmosphere-canvas atmosphere-canvas--back" />
      <canvas ref={frontCanvasRef} className="atmosphere-canvas atmosphere-canvas--front" />
    </div>
  );
}

export default AtmosphereLayer;
