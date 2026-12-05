import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { HOUSES, type HouseId } from '../types';
import './MiniGameOverlay.css';

export interface MiniGameOverlayProps {
  active: boolean;
  litHouses: Record<HouseId, boolean>;
  onLightHouse: (houseId: HouseId) => void;
  onResetVillageForGame: () => void;
  onClose: () => void;
  onCatchSound?: (combo: number) => void;
  onHouseLitSound?: (chimeIndex: number) => void;
  onVictorySound?: () => void;
}

type GamePhase = 'intro' | 'playing' | 'won' | 'lost';
type TreatKind = 'star' | 'cookie';

interface FallingTreat {
  id: number;
  kind: TreatKind;
  points: number;
  /** Horizontal center anchor as viewport width percentage (11–89) */
  baseXPercent: number;
  /** Current computed pixel X (center) */
  x: number;
  /** Current computed pixel Y (center) */
  y: number;
  /** Spawn starting Y in pixels */
  spawnY: number;
  /** Fall speed in px/s */
  speed: number;
  /** Sinusoidal sway amplitude in pixels */
  swayAmp: number;
  /** Sinusoidal sway angular frequency (rad/s) */
  swayFreq: number;
  /** Initial sway phase */
  swayPhase: number;
  /** Current rotation angle in degrees */
  rotation: number;
  /** Angular spin speed in deg/s */
  spinSpeed: number;
  /** Elapsed age in seconds */
  age: number;
  /** Synchronous guard against double-catch */
  caught: boolean;
}

interface CatchPop {
  id: number;
  x: number;
  y: number;
  points: number;
  kind: TreatKind;
}

interface HouseToast {
  id: number;
  houseName: string;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotation: number;
  vRot: number;
  wobblePhase: number;
  wobbleSpeed: number;
  kind: 'peppermint' | 'gumdrop' | 'star' | 'ribbon';
  color: string;
  accent: string;
  opacity: number;
}

const HIGH_SCORE_KEY = 'gingerbread_village_high_score';
const ROUND_DURATION_SECONDS = 30;
const POINTS_PER_HOUSE = 3;
const TOTAL_HOUSES = HOUSES.length;
const COMBO_WINDOW_MS = 2400;
const MAX_ACTIVE_TREATS = 11;

function readHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeHighScore(score: number): void {
  try {
    const safeScore = Math.max(0, Math.floor(score));
    window.localStorage.setItem(HIGH_SCORE_KEY, String(safeScore));
  } catch {
    // Ignore storage errors (private browsing, quota, etc.)
  }
}

function getPlayfieldTopOffset(): number {
  if (typeof window === 'undefined') return 148;
  return window.innerWidth <= 768 ? 210 : 148;
}

function GoldenStarSvg({ className }: { className?: string }) {
  const uid = useId();
  const fillId = `${uid}-fill`;
  const icingId = `${uid}-icing`;
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={fillId} cx="38%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFF7C2" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id={icingId} x1="16" y1="12" x2="48" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF2" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.65" />
        </linearGradient>
      </defs>
      <path
        d="M32 5.5L39.6 20.9L56.6 23.4L44.3 35.4L47.2 52.3L32 44.3L16.8 52.3L19.7 35.4L7.4 23.4L24.4 20.9L32 5.5Z"
        fill={`url(#${fillId})`}
        stroke="#92400E"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 11.8L37.8 23.4L50.6 25.3L41.3 34.4L43.5 47.1L32 41.1L20.5 47.1L22.7 34.4L13.4 25.3L26.2 23.4L32 11.8Z"
        stroke={`url(#${icingId})`}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeDasharray="4 2.5"
      />
      <circle cx="27.5" cy="28" r="2.2" fill="#FFFBEB" opacity="0.95" />
      <circle cx="37.5" cy="31.5" r="1.5" fill="#FFFBEB" opacity="0.85" />
      <circle cx="31.5" cy="36.5" r="1.3" fill="#FFF7ED" opacity="0.85" />
    </svg>
  );
}

function GingerbreadCookieSvg({ className }: { className?: string }) {
  const uid = useId();
  const fillId = `${uid}-cookie`;
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={fillId} cx="40%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#D98A4E" />
          <stop offset="60%" stopColor="#B45B26" />
          <stop offset="100%" stopColor="#7C3412" />
        </radialGradient>
      </defs>
      {/* Classic gingerbread cookie silhouette */}
      <path
        d="M32 7C25.9 7 21 11.8 21 17.8C21 21 22.4 23.9 24.7 25.8L12.6 28.8C9.8 29.5 8.1 32.3 8.8 35.1C9.5 37.9 12.3 39.6 15.1 38.9L22.4 37.1L20.2 51.6C19.7 54.6 21.8 57.4 24.8 57.9C27.8 58.3 30.6 56.3 31.1 53.3L32 47.6L32.9 53.3C33.4 56.3 36.2 58.3 39.2 57.9C42.2 57.4 44.3 54.6 43.8 51.6L41.6 37.1L48.9 38.9C51.7 39.6 54.5 37.9 55.2 35.1C55.9 32.3 54.2 29.5 51.4 28.8L39.3 25.8C41.6 23.9 43 21 43 17.8C43 11.8 38.1 7 32 7Z"
        fill={`url(#${fillId})`}
        stroke="#FDE68A"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Royal icing cuffs */}
      <path d="M13 31.8C14.3 33.4 14.9 35.2 14.8 37.1" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M51 31.8C49.7 33.4 49.1 35.2 49.2 37.1" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M22.2 51.2C24.4 52.3 26.8 52.4 29.2 51.6" stroke="#FFFBEB" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M34.8 51.6C37.2 52.4 39.6 52.3 41.8 51.2" stroke="#FFFBEB" strokeWidth="2.3" strokeLinecap="round" />
      {/* Eyes & smile */}
      <circle cx="28.1" cy="16.4" r="1.9" fill="#FFFBEB" />
      <circle cx="35.9" cy="16.4" r="1.9" fill="#FFFBEB" />
      <path d="M27.8 21.2C29.7 23.1 34.3 23.1 36.2 21.2" stroke="#FFFBEB" strokeWidth="2.1" strokeLinecap="round" />
      {/* Festive gumdrop buttons */}
      <circle cx="32" cy="31.5" r="2.7" fill="#F43F5E" stroke="#FFF1F2" strokeWidth="1.1" />
      <circle cx="32" cy="39.2" r="2.7" fill="#10B981" stroke="#ECFDF5" strokeWidth="1.1" />
      {/* Bowtie */}
      <path d="M27.8 26.8L32 28.4L36.2 26.8" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function MiniHouseIcon({ lit }: { lit: boolean }) {
  return (
    <svg
      className={`mg-house-svg ${lit ? 'is-lit' : ''}`}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M5 13.2L14 5.5L23 13.2V23.2C23 23.8 22.5 24.3 21.9 24.3H6.1C5.5 24.3 5 23.8 5 23.2V13.2Z"
        fill={lit ? '#B45309' : 'rgba(255,255,255,0.14)'}
        stroke={lit ? '#FDE68A' : 'rgba(255,255,255,0.34)'}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <path
        d="M3.2 14.1L14 4.8L24.8 14.1"
        stroke={lit ? '#FFFBEB' : 'rgba(255,255,255,0.5)'}
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="11.2"
        y="14.5"
        width="5.6"
        height="5.6"
        rx="1.8"
        fill={lit ? '#FEF08A' : 'rgba(255,255,255,0.18)'}
      />
    </svg>
  );
}

function CandyConfettiCanvas({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const palettes: Array<{ kind: ConfettiPiece['kind']; color: string; accent: string }> = [
      { kind: 'peppermint', color: '#FFFDF7', accent: '#E11D48' },
      { kind: 'peppermint', color: '#FFFDF7', accent: '#F43F5E' },
      { kind: 'gumdrop', color: '#E11D48', accent: '#FDA4AF' },
      { kind: 'gumdrop', color: '#10B981', accent: '#A7F3D0' },
      { kind: 'gumdrop', color: '#F59E0B', accent: '#FDE68A' },
      { kind: 'gumdrop', color: '#A855F7', accent: '#E9D5FF' },
      { kind: 'star', color: '#FDE047', accent: '#F59E0B' },
      { kind: 'star', color: '#FBBF24', accent: '#FFFBEB' },
      { kind: 'ribbon', color: '#FB7185', accent: '#FFF1F2' },
      { kind: 'ribbon', color: '#34D399', accent: '#ECFDF5' },
      { kind: 'ribbon', color: '#FCD34D', accent: '#FFFBEB' },
      { kind: 'ribbon', color: '#FFF7ED', accent: '#FDBA74' },
    ];

    const createPiece = (burst: boolean, fromSide?: 'left' | 'right'): ConfettiPiece => {
      const style = palettes[Math.floor(Math.random() * palettes.length)];
      if (burst && fromSide) {
        const isLeft = fromSide === 'left';
        return {
          x: isLeft ? width * 0.08 : width * 0.92,
          y: height * (0.28 + Math.random() * 0.25),
          vx: (isLeft ? 1 : -1) * (160 + Math.random() * 290),
          vy: -(240 + Math.random() * 260),
          size: 7 + Math.random() * 7,
          rotation: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 9,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: 3 + Math.random() * 4,
          kind: style.kind,
          color: style.color,
          accent: style.accent,
          opacity: 1,
        };
      }
      return {
        x: Math.random() * width,
        y: burst ? -(10 + Math.random() * height * 0.45) : -24,
        vx: (Math.random() - 0.5) * 75,
        vy: 90 + Math.random() * 140,
        size: 7 + Math.random() * 7.5,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 2.5 + Math.random() * 3.5,
        kind: style.kind,
        color: style.color,
        accent: style.accent,
        opacity: 1,
      };
    };

    const pieces: ConfettiPiece[] = [];
    for (let i = 0; i < 95; i += 1) {
      pieces.push(createPiece(true));
    }
    for (let i = 0; i < 24; i += 1) {
      pieces.push(createPiece(true, i % 2 === 0 ? 'left' : 'right'));
    }

    const drawStar = (radius: number, fill: string, stroke: string) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const r = i % 2 === 0 ? radius : radius * 0.45;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    const drawPeppermint = (radius: number, base: string, stripe: string) => {
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = base;
      ctx.fill();
      ctx.strokeStyle = stripe;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      for (let i = 0; i < 4; i += 1) {
        const angle = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, radius * 0.88, angle, angle + 0.52);
        ctx.closePath();
        ctx.fillStyle = stripe;
        ctx.fill();
      }
    };

    const drawGumdrop = (radius: number, fill: string, shine: string) => {
      ctx.beginPath();
      ctx.moveTo(-radius * 0.82, radius * 0.65);
      ctx.quadraticCurveTo(-radius * 0.9, -radius * 0.75, 0, -radius * 0.85);
      ctx.quadraticCurveTo(radius * 0.9, -radius * 0.75, radius * 0.82, radius * 0.65);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(-radius * 0.25, -radius * 0.22, radius * 0.22, 0, Math.PI * 2);
      ctx.fillStyle = shine;
      ctx.fill();
    };

    const drawRibbon = (size: number, fill: string, accent: string, phase: number) => {
      const twist = Math.max(0.22, Math.abs(Math.cos(phase)));
      const w = size * 1.65;
      const h = size * 0.56 * twist;
      ctx.fillStyle = fill;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(-w / 2, -h * 0.14, w, h * 0.28);
    };

    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Gentle celebratory drizzle for the first 6 seconds, then light ambient fall
      const targetCount = elapsed < 6 ? 115 : 42;
      if (pieces.length < targetCount && Math.random() < dt * 28) {
        pieces.push(createPiece(false));
      }

      for (let i = pieces.length - 1; i >= 0; i -= 1) {
        const p = pieces[i];
        p.vy += 210 * dt;
        p.vx *= 1 - 0.55 * dt;
        p.vy = Math.min(p.vy, 250);
        p.wobblePhase += p.wobbleSpeed * dt;
        p.x += (p.vx + Math.sin(p.wobblePhase) * 32) * dt;
        p.y += p.vy * dt;
        p.rotation += p.vRot * dt;

        if (p.y > height + 36) {
          if (pieces.length <= targetCount) {
            const refreshed = createPiece(false);
            pieces[i] = refreshed;
          } else {
            pieces.splice(i, 1);
          }
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.opacity;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.kind === 'peppermint') {
          drawPeppermint(p.size * 0.72, p.color, p.accent);
        } else if (p.kind === 'gumdrop') {
          drawGumdrop(p.size * 0.85, p.color, p.accent);
        } else if (p.kind === 'star') {
          drawStar(p.size * 0.85, p.color, p.accent);
        } else {
          drawRibbon(p.size, p.color, p.accent, p.wobblePhase);
        }

        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  if (!active) return null;

  return <canvas ref={canvasRef} className="mg-confetti-canvas" aria-hidden="true" />;
}

export function MiniGameOverlay({
  active,
  litHouses,
  onLightHouse,
  onResetVillageForGame,
  onClose,
  onCatchSound,
  onHouseLitSound,
  onVictorySound,
}: MiniGameOverlayProps) {
  const [phase, setPhase] = useState<GamePhase>('intro');
  const [score, setScore] = useState(0);
  const [timeLeftDisplay, setTimeLeftDisplay] = useState(ROUND_DURATION_SECONDS);
  const [isUrgent, setIsUrgent] = useState(false);
  const [combo, setCombo] = useState(0);
  const [highScore, setHighScore] = useState<number>(() => readHighScore());
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [timeBonus, setTimeBonus] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [roundLitHouses, setRoundLitHouses] = useState<Record<HouseId, boolean>>(() => {
    const initial = {} as Record<HouseId, boolean>;
    for (const h of HOUSES) initial[h.id] = false;
    return initial;
  });
  const [treats, setTreats] = useState<FallingTreat[]>([]);
  const [pops, setPops] = useState<CatchPop[]>([]);
  const [toast, setToast] = useState<HouseToast | null>(null);

  // Refs for rAF engine & latest callbacks without tearing down animation loops
  const treatsRef = useRef<FallingTreat[]>([]);
  const treatNodesRef = useRef<Map<number, HTMLButtonElement>>(new Map());
  const nextIdRef = useRef(1);
  const scoreRef = useRef(0);
  const housesLitCountRef = useRef(0);
  const timeLeftRef = useRef(ROUND_DURATION_SECONDS);
  const comboRef = useRef(0);
  const lastCatchTimeRef = useRef(0);
  const highScoreRef = useRef(highScore);
  const phaseRef = useRef<GamePhase>('intro');
  const gameRafRef = useRef<number | null>(null);
  const timeoutsRef = useRef<Set<number>>(new Set());

  const callbacksRef = useRef({
    onLightHouse,
    onResetVillageForGame,
    onClose,
    onCatchSound,
    onHouseLitSound,
    onVictorySound,
  });

  useEffect(() => {
    callbacksRef.current = {
      onLightHouse,
      onResetVillageForGame,
      onClose,
      onCatchSound,
      onHouseLitSound,
      onVictorySound,
    };
  }, [
    onLightHouse,
    onResetVillageForGame,
    onClose,
    onCatchSound,
    onHouseLitSound,
    onVictorySound,
  ]);

  useEffect(() => {
    highScoreRef.current = highScore;
  }, [highScore]);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, delayMs);
    timeoutsRef.current.add(id);
    return id;
  }, []);

  const clearAllTimersAndLoops = useCallback(() => {
    if (gameRafRef.current !== null) {
      window.cancelAnimationFrame(gameRafRef.current);
      gameRafRef.current = null;
    }
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current.clear();
  }, []);

  const createEmptyLitRecord = useCallback((): Record<HouseId, boolean> => {
    const record = {} as Record<HouseId, boolean>;
    for (const h of HOUSES) {
      record[h.id] = false;
    }
    return record;
  }, []);

  // Reset cleanly whenever `active` flips
  useEffect(() => {
    if (!active) {
      clearAllTimersAndLoops();
      treatsRef.current = [];
      treatNodesRef.current.clear();
      setTreats([]);
      setPops([]);
      setToast(null);
      setPhase('intro');
      phaseRef.current = 'intro';
      return;
    }

    const storedBest = readHighScore();
    setHighScore(storedBest);
    highScoreRef.current = storedBest;
    setIsNewHighScore(false);
    setTimeBonus(0);
    setFinalScore(0);
    setPhase('intro');
    phaseRef.current = 'intro';

    return () => {
      clearAllTimersAndLoops();
    };
  }, [active, clearAllTimersAndLoops]);

  // Escape key closes overlay cleanly
  useEffect(() => {
    if (!active) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        callbacksRef.current.onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [active]);

  const finishRound = useCallback(
    (outcome: 'won' | 'lost') => {
      if (phaseRef.current !== 'playing') return;
      phaseRef.current = outcome;

      if (gameRafRef.current !== null) {
        window.cancelAnimationFrame(gameRafRef.current);
        gameRafRef.current = null;
      }

      treatsRef.current = [];
      treatNodesRef.current.clear();
      setTreats([]);
      setCombo(0);
      comboRef.current = 0;

      const earnedTimeBonus =
        outcome === 'won' ? Math.max(0, Math.ceil(timeLeftRef.current)) * 2 : 0;
      const total = scoreRef.current + earnedTimeBonus;

      setTimeBonus(earnedTimeBonus);
      setFinalScore(total);

      if (total > highScoreRef.current) {
        highScoreRef.current = total;
        setHighScore(total);
        writeHighScore(total);
        setIsNewHighScore(true);
      } else {
        setIsNewHighScore(false);
      }

      setPhase(outcome);

      if (outcome === 'won') {
        callbacksRef.current.onVictorySound?.();
      }
    },
    []
  );

  const startRound = useCallback(() => {
    clearAllTimersAndLoops();
    treatsRef.current = [];
    treatNodesRef.current.clear();
    scoreRef.current = 0;
    housesLitCountRef.current = 0;
    timeLeftRef.current = ROUND_DURATION_SECONDS;
    comboRef.current = 0;
    lastCatchTimeRef.current = 0;

    setScore(0);
    setTimeLeftDisplay(ROUND_DURATION_SECONDS);
    setIsUrgent(false);
    setCombo(0);
    setTimeBonus(0);
    setFinalScore(0);
    setIsNewHighScore(false);
    setRoundLitHouses(createEmptyLitRecord());
    setTreats([]);
    setPops([]);
    setToast(null);

    callbacksRef.current.onResetVillageForGame();
    phaseRef.current = 'playing';
    setPhase('playing');
  }, [clearAllTimersAndLoops, createEmptyLitRecord]);

  // Main requestAnimationFrame loop for falling treats, timer, and combo decay
  useEffect(() => {
    if (!active || phase !== 'playing') return;

    let lastTimestamp = performance.now();
    let spawnCooldown = 0.16; // Quick first treat so gameplay feels immediately alive
    let lastWholeSecond = ROUND_DURATION_SECONDS;
    let lastUrgentState = false;

    const spawnTreat = () => {
      if (treatsRef.current.length >= MAX_ACTIVE_TREATS) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isCookie = Math.random() < 0.3;
      const kind: TreatKind = isCookie ? 'cookie' : 'star';
      const points = isCookie ? 2 : 1;

      // Safe horizontal bounds (8%–92%), leaving margin for sinusoidal sway
      const baseXPercent = 12 + Math.random() * 76;
      const swayAmp = Math.min(vw * 0.032, isCookie ? 24 : 30);
      const swayFreq = isCookie ? 2.1 + Math.random() * 1.1 : 1.4 + Math.random() * 0.9;
      const swayPhase = Math.random() * Math.PI * 2;
      const spawnY = getPlayfieldTopOffset();

      // Scale fall speed smoothly with viewport height so rounds feel balanced on both desktop & mobile
      const travelDistance = Math.max(360, vh - spawnY + 40);
      const fallDuration = isCookie
        ? 3.7 + Math.random() * 1.1
        : 4.7 + Math.random() * 1.4;
      const speed = travelDistance / fallDuration;

      const minPx = vw * 0.08;
      const maxPx = vw * 0.92;
      const initialX = Math.max(minPx, Math.min(maxPx, (baseXPercent / 100) * vw));

      const newTreat: FallingTreat = {
        id: nextIdRef.current++,
        kind,
        points,
        baseXPercent,
        x: initialX,
        y: spawnY,
        spawnY,
        speed,
        swayAmp,
        swayFreq,
        swayPhase,
        rotation: (Math.random() - 0.5) * 28,
        spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (isCookie ? 32 + Math.random() * 34 : 20 + Math.random() * 26),
        age: 0,
        caught: false,
      };

      treatsRef.current = [...treatsRef.current, newTreat];
      setTreats(treatsRef.current);
    };

    const tick = (now: number) => {
      if (phaseRef.current !== 'playing') return;

      const dt = Math.min((now - lastTimestamp) / 1000, 0.08);
      lastTimestamp = now;

      // Update countdown timer
      timeLeftRef.current = Math.max(0, timeLeftRef.current - dt);
      const nextWholeSecond = Math.ceil(timeLeftRef.current);
      if (nextWholeSecond !== lastWholeSecond) {
        lastWholeSecond = nextWholeSecond;
        setTimeLeftDisplay(nextWholeSecond);
      }

      const nextUrgent = timeLeftRef.current < 7 && timeLeftRef.current > 0;
      if (nextUrgent !== lastUrgentState) {
        lastUrgentState = nextUrgent;
        setIsUrgent(nextUrgent);
      }

      if (timeLeftRef.current <= 0) {
        finishRound('lost');
        return;
      }

      // Decay combo if player hasn't caught a treat within combo window
      if (comboRef.current > 0 && now - lastCatchTimeRef.current > COMBO_WINDOW_MS) {
        comboRef.current = 0;
        setCombo(0);
      }

      // Spawn treats at lively cadence
      spawnCooldown -= dt;
      if (spawnCooldown <= 0) {
        spawnTreat();
        spawnCooldown = 0.54 + Math.random() * 0.24;
      }

      // Advance active treats and update their DOM transforms directly (zero 60fps React churn)
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const minX = vw * 0.08;
      const maxX = vw * 0.92;
      const despawnY = vh + 64;

      let removedAny = false;
      const remaining: FallingTreat[] = [];

      for (let i = 0; i < treatsRef.current.length; i += 1) {
        const t = treatsRef.current[i];
        if (t.caught) {
          removedAny = true;
          continue;
        }

        t.age += dt;
        t.y += t.speed * dt;
        const basePx = (t.baseXPercent / 100) * vw;
        const rawX = basePx + Math.sin(t.age * t.swayFreq + t.swayPhase) * t.swayAmp;
        t.x = Math.max(minX, Math.min(maxX, rawX));
        t.rotation += t.spinSpeed * dt;

        if (t.y > despawnY) {
          removedAny = true;
          treatNodesRef.current.delete(t.id);
          continue;
        }

        remaining.push(t);

        const el = treatNodesRef.current.get(t.id);
        if (el) {
          const fadeIn = Math.min(1, (t.y - t.spawnY) / 38);
          el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${t.rotation.toFixed(1)}deg)`;
          el.style.opacity = fadeIn.toFixed(2);
        }
      }

      if (removedAny) {
        treatsRef.current = remaining;
        setTreats(remaining);
      }

      gameRafRef.current = window.requestAnimationFrame(tick);
    };

    gameRafRef.current = window.requestAnimationFrame(tick);

    return () => {
      if (gameRafRef.current !== null) {
        window.cancelAnimationFrame(gameRafRef.current);
        gameRafRef.current = null;
      }
    };
  }, [active, phase, finishRound]);

  const catchTreatById = useCallback(
    (treatId: number) => {
      if (phaseRef.current !== 'playing') return;

      const target = treatsRef.current.find((t) => t.id === treatId);
      if (!target || target.caught) return;

      // Mark caught synchronously to prevent duplicate triggers
      target.caught = true;
      const catchX = target.x;
      const catchY = target.y;
      const pts = target.points;
      const kind = target.kind;

      treatNodesRef.current.delete(treatId);
      treatsRef.current = treatsRef.current.filter((t) => t.id !== treatId);
      setTreats(treatsRef.current);

      // Update combo
      const now = performance.now();
      const nextCombo =
        lastCatchTimeRef.current > 0 && now - lastCatchTimeRef.current <= COMBO_WINDOW_MS
          ? comboRef.current + 1
          : 1;
      lastCatchTimeRef.current = now;
      comboRef.current = nextCombo;
      setCombo(nextCombo);

      // Update score & spawn floating sparkle pop
      const nextScore = scoreRef.current + pts;
      scoreRef.current = nextScore;
      setScore(nextScore);

      const popId = nextIdRef.current++;
      const newPop: CatchPop = {
        id: popId,
        x: catchX,
        y: catchY,
        points: pts,
        kind,
      };
      setPops((prev) => [...prev, newPop]);
      scheduleTimeout(() => {
        setPops((prev) => prev.filter((p) => p.id !== popId));
      }, 780);

      callbacksRef.current.onCatchSound?.(nextCombo);

      // Check 3-point house-lighting thresholds (3, 6, 9, 12, 15 -> 5 houses)
      let newlyLitHouse: (typeof HOUSES)[number] | null = null;
      while (
        housesLitCountRef.current < TOTAL_HOUSES &&
        nextScore >= (housesLitCountRef.current + 1) * POINTS_PER_HOUSE
      ) {
        const house = HOUSES[housesLitCountRef.current];
        housesLitCountRef.current += 1;
        newlyLitHouse = house;

        setRoundLitHouses((prev) => ({
          ...prev,
          [house.id]: true,
        }));
        callbacksRef.current.onLightHouse(house.id);
        callbacksRef.current.onHouseLitSound?.(house.chimeIndex);
      }

      if (newlyLitHouse) {
        const toastId = nextIdRef.current++;
        setToast({
          id: toastId,
          houseName: newlyLitHouse.name,
        });
        scheduleTimeout(() => {
          setToast((current) => (current && current.id === toastId ? null : current));
        }, 2100);
      }

      // Check victory once all 5 houses glow!
      if (housesLitCountRef.current >= TOTAL_HOUSES) {
        finishRound('won');
      }
    },
    [finishRound, scheduleTimeout]
  );

  const handleCatchTreat = useCallback(
    (treatId: number, event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      catchTreatById(treatId);
    },
    [catchTreatById]
  );

  const handleTreatKeyDown = useCallback(
    (treatId: number, event: React.KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopPropagation();
        catchTreatById(treatId);
      }
    },
    [catchTreatById]
  );

  if (!active) return null;

  const displayedLitMap = phase === 'intro' ? litHouses : roundLitHouses;
  const litHousesCount = HOUSES.reduce(
    (acc, house) => acc + (displayedLitMap[house.id] ? 1 : 0),
    0
  );

  return (
    <div
      className="mg-overlay"
      role="region"
      aria-label="Light Up the Village mini-game"
    >
      {/* Candy Confetti Celebration Canvas */}
      <CandyConfettiCanvas active={phase === 'won'} />

      {/* Active Gameplay HUD */}
      {phase === 'playing' && (
        <div className="mg-hud-anchor">
          <div className="mg-hud" role="status" aria-live="polite">
            <div className={`mg-hud-pill mg-timer ${isUrgent ? 'is-urgent' : ''}`}>
              <span className="mg-hud-label">Time</span>
              <span className="mg-hud-value">{timeLeftDisplay}s</span>
            </div>

            <div className="mg-hud-divider" aria-hidden="true" />

            <div className="mg-hud-pill mg-score">
              <span className="mg-hud-label">Score</span>
              <span className="mg-hud-value-row">
                <span className="mg-hud-value">{score}</span>
                {combo >= 2 && (
                  <span key={combo} className="mg-combo-badge">
                    x{combo}
                  </span>
                )}
              </span>
            </div>

            <div className="mg-hud-divider" aria-hidden="true" />

            <div className="mg-hud-pill mg-best">
              <span className="mg-hud-label">Best</span>
              <span className="mg-hud-value">{highScore}</span>
            </div>

            <div className="mg-hud-divider mg-hud-divider-houses" aria-hidden="true" />

            <div
              className="mg-houses-meter"
              aria-label={`${litHousesCount} of ${TOTAL_HOUSES} village houses lit`}
            >
              {HOUSES.map((house) => {
                const isLit = Boolean(roundLitHouses[house.id]);
                return (
                  <span
                    key={house.id}
                    className={`mg-house-dot ${isLit ? 'is-lit' : ''}`}
                    title={`${house.name}${isLit ? ' (Lit!)' : ''}`}
                  >
                    <MiniHouseIcon lit={isLit} />
                  </span>
                );
              })}
            </div>
          </div>

          {toast && (
            <div key={toast.id} className="mg-toast" role="status" aria-live="assertive">
              <span className="mg-toast-glow" aria-hidden="true" />
              <span className="mg-toast-text">{toast.houseName} lit up!</span>
            </div>
          )}
        </div>
      )}

      {/* Falling Treats Playfield */}
      {phase === 'playing' && (
        <div className="mg-playfield">
          {treats.map((treat) => (
            <button
              key={treat.id}
              type="button"
              ref={(node) => {
                if (node) {
                  treatNodesRef.current.set(treat.id, node);
                } else {
                  treatNodesRef.current.delete(treat.id);
                }
              }}
              className={`mg-treat mg-treat--${treat.kind}`}
              style={{
                transform: `translate3d(${treat.x.toFixed(1)}px, ${treat.y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${treat.rotation.toFixed(1)}deg)`,
                opacity: Number(Math.min(1, Math.max(0, (treat.y - treat.spawnY) / 38)).toFixed(2)),
              }}
              onPointerDown={(e) => handleCatchTreat(treat.id, e)}
              onKeyDown={(e) => handleTreatKeyDown(treat.id, e)}
              aria-label={
                treat.kind === 'cookie'
                  ? 'Catch iced gingerbread cookie for 2 points'
                  : 'Catch golden sugar-star for 1 point'
              }
            >
              <span className="mg-treat-halo" aria-hidden="true" />
              {treat.kind === 'cookie' ? (
                <GingerbreadCookieSvg className="mg-treat-svg" />
              ) : (
                <GoldenStarSvg className="mg-treat-svg" />
              )}
            </button>
          ))}
        </div>
      )}

      {/* Catch Sparkle Pops */}
      {pops.length > 0 && (
        <div className="mg-pops-layer" aria-hidden="true">
          {pops.map((pop) => (
            <div
              key={pop.id}
              className={`mg-pop mg-pop--${pop.kind}`}
              style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
            >
              <span className="mg-pop-ring" />
              <span className="mg-pop-spark mg-pop-spark-1" />
              <span className="mg-pop-spark mg-pop-spark-2" />
              <span className="mg-pop-spark mg-pop-spark-3" />
              <span className="mg-pop-spark mg-pop-spark-4" />
              <span className="mg-pop-value">+{pop.points}</span>
            </div>
          ))}
        </div>
      )}

      {/* Intro / Ready Card */}
      {phase === 'intro' && (
        <div className="mg-card-stage">
          <section className="mg-card mg-card--intro" role="dialog" aria-labelledby="mg-intro-title">
            <div className="mg-card-emblem" aria-hidden="true">
              <GoldenStarSvg className="mg-emblem-icon mg-emblem-star" />
              <GingerbreadCookieSvg className="mg-emblem-icon mg-emblem-cookie" />
            </div>

            <h2 id="mg-intro-title" className="mg-card-title">
              Light Up the Village
            </h2>

            <p className="mg-card-desc">
              Catch falling golden sugar-stars (+1 pt) &amp; iced gingerbread cookies (+2 pts) in 30
              seconds to bake and light up all 5 village houses.
            </p>

            <div className="mg-legend">
              <div className="mg-legend-item">
                <GoldenStarSvg className="mg-legend-svg" />
                <span>Sugar-Star</span>
                <strong>+1 pt</strong>
              </div>
              <div className="mg-legend-item">
                <GingerbreadCookieSvg className="mg-legend-svg" />
                <span>Gingerbread</span>
                <strong>+2 pts</strong>
              </div>
            </div>

            <div className="mg-highscore-banner">
              <span className="mg-highscore-label">High Score</span>
              <span className="mg-highscore-value">{highScore}</span>
            </div>

            <div className="mg-card-actions">
              <button type="button" className="mg-btn mg-btn--primary" onClick={startRound}>
                Start Baking (30s)
              </button>
              <button type="button" className="mg-btn mg-btn--ghost" onClick={onClose}>
                Cancel
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Victory Celebration Card */}
      {phase === 'won' && (
        <div className="mg-card-stage mg-card-stage--victory">
          <section className="mg-card mg-card--won" role="dialog" aria-labelledby="mg-won-title">
            {isNewHighScore && <div className="mg-record-badge">New High Score!</div>}

            <div className="mg-victory-houses" aria-label="All 5 village houses lit">
              {HOUSES.map((house) => (
                <span key={house.id} className="mg-house-dot is-lit" title={house.name}>
                  <MiniHouseIcon lit />
                </span>
              ))}
            </div>

            <h2 id="mg-won-title" className="mg-card-title">
              All 5 Houses Glow!
            </h2>

            <p className="mg-card-desc">
              The whole gingerbread village is warm, frosted, and sparkling under the winter sky.
            </p>

            <div className="mg-stats-grid">
              <div className="mg-stat-box">
                <span className="mg-stat-label">Treat Points</span>
                <span className="mg-stat-val">{score}</span>
              </div>
              <div className="mg-stat-box">
                <span className="mg-stat-label">Time Bonus</span>
                <span className="mg-stat-val mg-stat-bonus">+{timeBonus}</span>
              </div>
              <div className="mg-stat-box mg-stat-box--accent">
                <span className="mg-stat-label">Final Score</span>
                <span className="mg-stat-val">{finalScore}</span>
              </div>
              <div className="mg-stat-box">
                <span className="mg-stat-label">High Score</span>
                <span className="mg-stat-val">{highScore}</span>
              </div>
            </div>

            <div className="mg-card-actions">
              <button type="button" className="mg-btn mg-btn--primary" onClick={startRound}>
                Play Again
              </button>
              <button type="button" className="mg-btn mg-btn--ghost" onClick={onClose}>
                Admire Village
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Time Up Card */}
      {phase === 'lost' && (
        <div className="mg-card-stage">
          <section className="mg-card mg-card--lost" role="dialog" aria-labelledby="mg-lost-title">
            {isNewHighScore && <div className="mg-record-badge">New High Score!</div>}

            <div className="mg-victory-houses" aria-label={`${litHousesCount} of ${TOTAL_HOUSES} houses lit`}>
              {HOUSES.map((house) => {
                const isLit = Boolean(roundLitHouses[house.id]);
                return (
                  <span
                    key={house.id}
                    className={`mg-house-dot ${isLit ? 'is-lit' : ''}`}
                    title={house.name}
                  >
                    <MiniHouseIcon lit={isLit} />
                  </span>
                );
              })}
            </div>

            <h2 id="mg-lost-title" className="mg-card-title">
              Time&apos;s Up!
            </h2>

            <p className="mg-card-desc">
              You baked enough treats to light{' '}
              <strong>
                {litHousesCount} / {TOTAL_HOUSES}
              </strong>{' '}
              village houses.
            </p>

            <div className="mg-stats-grid mg-stats-grid--two">
              <div className="mg-stat-box mg-stat-box--accent">
                <span className="mg-stat-label">Score</span>
                <span className="mg-stat-val">{finalScore}</span>
              </div>
              <div className="mg-stat-box">
                <span className="mg-stat-label">High Score</span>
                <span className="mg-stat-val">{highScore}</span>
              </div>
            </div>

            <div className="mg-card-actions">
              <button type="button" className="mg-btn mg-btn--primary" onClick={startRound}>
                Try Again
              </button>
              <button type="button" className="mg-btn mg-btn--ghost" onClick={onClose}>
                Back to Village
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export default MiniGameOverlay;
