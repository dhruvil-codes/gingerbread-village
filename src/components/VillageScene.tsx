import type { KeyboardEvent } from 'react';
import { HOUSES, type HouseId, type HouseMetadata, type WeatherMode } from '../types';
import './VillageScene.css';

export interface VillageSceneProps {
  weatherMode: WeatherMode;
  litHouses: Record<HouseId, boolean>;
  selectedHouse: HouseId | null;
  recentlyLitHouse?: HouseId | null;
  gameActive?: boolean;
  onHouseClick: (houseId: HouseId) => void;
}

type GumdropColor = 'ruby' | 'mint' | 'amber' | 'plum' | 'sapphire';

interface GumdropProps {
  cx: number;
  cy: number;
  r?: number;
  color: GumdropColor;
}

function Gumdrop({ cx, cy, r = 6.5, color }: GumdropProps) {
  return (
    <g>
      <ellipse cx={cx} cy={cy + r * 0.58} rx={r * 0.96} ry={r * 0.36} fill="rgba(48, 22, 10, 0.32)" />
      <path
        d={`M ${cx - r} ${cy + r * 0.42} Q ${cx - r * 0.9} ${cy - r * 1.05} ${cx} ${cy - r * 1.05} Q ${cx + r * 0.9} ${cy - r * 1.05} ${cx + r} ${cy + r * 0.42} Z`}
        fill={`url(#gumdrop-${color})`}
      />
      <ellipse
        cx={cx - r * 0.28}
        cy={cy - r * 0.36}
        rx={r * 0.28}
        ry={r * 0.18}
        fill="rgba(255, 255, 255, 0.65)"
        transform={`rotate(-25 ${cx - r * 0.28} ${cy - r * 0.36})`}
      />
    </g>
  );
}

function ChimneySmoke({ x, y }: { x: number; y: number }) {
  return (
    <g filter="url(#smoke-blur)" aria-hidden="true">
      <circle className="smoke-puff smoke-puff--1" cx={x} cy={y} r={9.5} />
      <circle className="smoke-puff smoke-puff--2" cx={x + 4} cy={y - 4} r={11.5} />
      <circle className="smoke-puff smoke-puff--3" cx={x - 2} cy={y - 2} r={10} />
      <circle className="smoke-puff smoke-puff--4" cx={x + 2} cy={y - 6} r={12.5} />
    </g>
  );
}

function PeppermintRing({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#fffaf4" stroke="#d8c3ad" strokeWidth="1.2" />
      {spokes.map((deg) => {
        const startRad = (deg * Math.PI) / 180;
        const endRad = ((deg + 24) * Math.PI) / 180;
        const x1 = cx + r * Math.cos(startRad);
        const y1 = cy + r * Math.sin(startRad);
        const x2 = cx + r * Math.cos(endRad);
        const y2 = cy + r * Math.sin(endRad);
        return (
          <path
            key={deg}
            d={`M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`}
            fill="#d93246"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.2" />
    </g>
  );
}

function FourPointStar({
  x,
  y,
  size,
  className,
}: {
  x: number;
  y: number;
  size: number;
  className?: string;
}) {
  const inner = size * 0.28;
  const d = `M ${x} ${y - size} L ${x + inner} ${y - inner} L ${x + size} ${y} L ${x + inner} ${y + inner} L ${x} ${y + size} L ${x - inner} ${y + inner} L ${x - size} ${y} L ${x - inner} ${y - inner} Z`;
  return <path d={d} fill="#ffe999" className={className} />;
}

function CelebrationShimmer({
  cx,
  cy,
  rx,
  ry,
}: {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
}) {
  return (
    <g aria-hidden="true">
      <ellipse
        className="celebration-burst"
        cx={cx}
        cy={cy}
        rx={rx}
        ry={ry}
        fill="url(#celebration-radial)"
        stroke="#ffe38c"
        strokeWidth="2.4"
      />
      <FourPointStar x={cx - rx * 0.72} y={cy - ry * 0.62} size={11} className="celebration-sparkle" />
      <FourPointStar x={cx + rx * 0.76} y={cy - ry * 0.48} size={9.5} className="celebration-sparkle celebration-sparkle--b" />
      <FourPointStar x={cx - rx * 0.15} y={cy - ry * 0.95} size={12} className="celebration-sparkle celebration-sparkle--c" />
      <FourPointStar x={cx + rx * 0.56} y={cy + ry * 0.2} size={8.5} className="celebration-sparkle celebration-sparkle--d" />
    </g>
  );
}

function HouseNameplate({
  cx,
  y,
  label,
  lit,
}: {
  cx: number;
  y: number;
  label: string;
  lit: boolean;
}) {
  const pillWidth = Math.max(146, label.length * 8.2 + 34);
  const left = cx - pillWidth / 2;
  return (
    <g className="house-nameplate" aria-hidden="true">
      <rect
        className="house-nameplate__bg"
        x={left}
        y={y - 16}
        width={pillWidth}
        height={30}
        rx={15}
      />
      <circle
        cx={left + 16}
        cy={y - 1}
        r={4.5}
        fill={lit ? '#ffd269' : '#7b94bc'}
      />
      {lit && <circle cx={left + 16} cy={y - 1} r={7.5} fill="rgba(255, 210, 105, 0.35)" />}
      <text
        className="house-nameplate__text"
        x={cx + 6}
        y={y + 4}
        textAnchor="middle"
      >
        {label}
      </text>
    </g>
  );
}

function FrostPine({
  x,
  y,
  scale = 1,
  ornaments = false,
}: {
  x: number;
  y: number;
  scale?: number;
  ornaments?: boolean;
}) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${scale})`} aria-hidden="true">
      {/* Trunk */}
      <rect x={-7} y={-20} width={14} height={24} rx={3} fill="#5c3621" />
      {/* Bottom tier */}
      <path
        className="pine-shape"
        d="M -42 -16 Q -24 -52 0 -74 Q 24 -52 42 -16 Q 20 -24 0 -18 Q -20 -24 -42 -16 Z"
        fill="var(--pine-dark)"
      />
      <path
        className="pine-shape"
        d="M -31 -32 Q -16 -55 0 -74 Q 16 -55 31 -32 Q 17 -39 8 -33 Q 0 -41 -8 -33 Q -17 -39 -31 -32 Z"
        fill="var(--pine-frost)"
        opacity="0.88"
      />
      {/* Middle tier */}
      <path
        className="pine-shape"
        d="M -33 -52 Q -18 -84 0 -106 Q 18 -84 33 -52 Q 15 -59 0 -54 Q -15 -59 -33 -52 Z"
        fill="var(--pine-mid)"
      />
      <path
        className="pine-shape"
        d="M -24 -68 Q -12 -88 0 -106 Q 12 -88 24 -68 Q 12 -74 5 -68 Q 0 -76 -5 -68 Q -12 -74 -24 -68 Z"
        fill="var(--pine-frost)"
        opacity="0.92"
      />
      {/* Top tier */}
      <path
        className="pine-shape"
        d="M -23 -86 Q -11 -112 0 -132 Q 11 -112 23 -86 Q 10 -92 0 -88 Q -10 -92 -23 -86 Z"
        fill="var(--pine-mid)"
      />
      <path
        className="pine-shape"
        d="M -15 -101 Q -7 -117 0 -132 Q 7 -117 15 -101 Q 7 -106 0 -102 Q -7 -106 -15 -101 Z"
        fill="var(--pine-frost)"
        opacity="0.96"
      />
      {ornaments && (
        <g>
          <circle cx={-16} cy={-34} r={3.4} fill="#ff6b7d" />
          <circle cx={14} cy={-30} r={3.2} fill="#ffd269" />
          <circle cx={-2} cy={-44} r={3} fill="#7ce8c3" />
          <circle cx={-12} cy={-66} r={3} fill="#ffd269" />
          <circle cx={11} cy={-68} r={3.2} fill="#ff6b7d" />
          <circle cx={0} cy={-95} r={2.8} fill="#80d8ff" />
          <FourPointStar x={0} y={-135} size={6.5} />
        </g>
      )}
    </g>
  );
}

function CandyStreetlamp({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g className="streetlamp" transform={`translate(${x}, ${y}) scale(${scale})`} aria-hidden="true">
      {/* Ground snow light pool */}
      <ellipse
        className="streetlamp-halo"
        cx={14}
        cy={6}
        rx={42}
        ry={12}
        fill="url(#lantern-ground-glow)"
      />
      {/* Ambient radial lantern glow */}
      <circle
        className="streetlamp-halo"
        cx={16}
        cy={-76}
        r={46}
        fill="url(#lantern-radial-glow)"
      />
      {/* Frosted pedestal base */}
      <ellipse cx={0} cy={2} rx={12} ry={4.5} fill="rgba(30, 44, 72, 0.35)" />
      <path d="M -8 2 L -5 -12 L 5 -12 L 8 2 Z" fill="#4f2b1e" stroke="#f5ebe0" strokeWidth="1.2" />
      {/* Curved candy-cane crook pole */}
      <path
        d="M 0 -11 L 0 -92 C 0 -106 16 -106 16 -92 L 16 -86"
        fill="none"
        stroke="url(#candy-stripe)"
        strokeWidth="6.4"
        strokeLinecap="round"
      />
      <path
        d="M 0 -11 L 0 -92 C 0 -106 16 -106 16 -92 L 16 -86"
        fill="none"
        stroke="rgba(255,255,255,0.42)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Hanging lantern housing */}
      <g transform="translate(16, -86)">
        <path d="M -9 4 L 0 -5 L 9 4 Z" fill="#3a2016" />
        {/* Tiny snow cap on lantern hood */}
        <path d="M -7 2 Q 0 -7 7 2 Q 0 -1 -7 2 Z" fill="#f7fbff" />
        {/* Lantern glowing glass */}
        <path
          d="M -6.5 4 L -5 18 L 5 18 L 6.5 4 Z"
          fill="#ffe4a1"
          className="streetlamp-glass"
        />
        <path
          d="M -6.5 4 L -5 18 L 5 18 L 6.5 4 Z"
          fill="url(#window-warm-glow)"
          className="streetlamp-glass"
        />
        {/* Lantern iron bars */}
        <path
          d="M -7 4 L -5.4 18.5 L 5.4 18.5 L 7 4 Z M 0 4 L 0 18.5"
          fill="none"
          stroke="#3a2016"
          strokeWidth="1.5"
        />
        <circle cx={0} cy={20.5} r={2} fill="#3a2016" />
      </g>
    </g>
  );
}

const HOUSE_MAP: Record<HouseId, HouseMetadata> = HOUSES.reduce(
  (acc, h) => {
    acc[h.id] = h;
    return acc;
  },
  {} as Record<HouseId, HouseMetadata>
);

export function VillageScene({
  weatherMode,
  litHouses,
  selectedHouse,
  recentlyLitHouse = null,
  gameActive = false,
  onHouseClick,
}: VillageSceneProps) {
  const handleKeyDown = (houseId: HouseId) => (event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onHouseClick(houseId);
    }
  };

  const getHouseAriaLabel = (houseId: HouseId): string => {
    const meta = HOUSE_MAP[houseId];
    const lit = litHouses[houseId];
    return `${meta.name}, home of ${meta.villager}. Windows are ${lit ? 'glowing warmly' : 'unlit'}. Activate to toggle lights and read note.`;
  };

  const isBakeryLit = litHouses.bakery;
  const isCocoaLit = litHouses['cocoa-inn'];
  const isClockLit = litHouses['clock-tower'];
  const isCandyLit = litHouses['candy-shop'];
  const isPostLit = litHouses['post-office'];

  return (
    <div
      className={`village-scene${gameActive ? ' village-scene--game-active' : ''}`}
      data-weather={weatherMode}
    >
      <svg
        className="village-scene__svg"
        viewBox="0 0 1440 720"
        preserveAspectRatio="xMidYMax meet"
        role="img"
        aria-label="Interactive winter gingerbread village with five iced cottages, candy-cane streetlamps, and glowing windows"
      >
        <defs>
          {/* Baked gingerbread cookie gradients */}
          <linearGradient id="gb-warm" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c97d3e" />
            <stop offset="52%" stopColor="#a75b26" />
            <stop offset="100%" stopColor="#814017" />
          </linearGradient>

          <linearGradient id="gb-deep" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ba6c32" />
            <stop offset="55%" stopColor="#944d20" />
            <stop offset="100%" stopColor="#6f3614" />
          </linearGradient>

          <linearGradient id="gb-honey" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d48c4d" />
            <stop offset="50%" stopColor="#b2682f" />
            <stop offset="100%" stopColor="#8b4a1d" />
          </linearGradient>

          <linearGradient id="gb-roof" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#995122" />
            <stop offset="100%" stopColor="#673112" />
          </linearGradient>

          <linearGradient id="wafer-door" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7a3e1b" />
            <stop offset="100%" stopColor="#4f240e" />
          </linearGradient>

          {/* Subtle cookie crumb / molasses spice texture pattern */}
          <pattern id="gingerbread-grain" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="5" r="1" fill="rgba(72, 29, 8, 0.24)" />
            <circle cx="14" cy="3" r="0.8" fill="rgba(255, 224, 182, 0.16)" />
            <circle cx="19" cy="12" r="1.1" fill="rgba(64, 24, 6, 0.22)" />
            <circle cx="8" cy="17" r="0.9" fill="rgba(255, 218, 174, 0.14)" />
            <circle cx="16" cy="21" r="0.85" fill="rgba(68, 28, 8, 0.2)" />
            <circle cx="2" cy="20" r="0.7" fill="rgba(255, 232, 198, 0.14)" />
          </pattern>

          {/* Royal icing creamy gradient */}
          <linearGradient id="royal-icing" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffefb" />
            <stop offset="70%" stopColor="#f6efe6" />
            <stop offset="100%" stopColor="#dfd5ca" />
          </linearGradient>

          {/* Candy-cane spiral stripe pattern */}
          <pattern
            id="candy-stripe"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(38)"
          >
            <rect width="12" height="12" fill="#fffaf4" />
            <rect x="0" y="0" width="5.5" height="12" fill="#d82f44" />
            <rect x="5.5" y="0" width="1.2" height="12" fill="#f79aa6" />
          </pattern>

          {/* Mint lollipop swirl pattern */}
          <pattern
            id="mint-stripe"
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(-35)"
          >
            <rect width="10" height="10" fill="#f7fffb" />
            <rect x="0" y="0" width="4.5" height="10" fill="#2cb67d" />
          </pattern>

          {/* Bakery red & cream striped awning */}
          <pattern id="awning-stripe" width="18" height="24" patternUnits="userSpaceOnUse">
            <rect width="18" height="24" fill="#fff8ee" />
            <rect width="9" height="24" fill="#cc2c40" />
          </pattern>

          {/* Jewel Gumdrop radial gloss gradients */}
          <radialGradient id="gumdrop-ruby" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#ff8a98" />
            <stop offset="48%" stopColor="#dc2645" />
            <stop offset="100%" stopColor="#890f26" />
          </radialGradient>

          <radialGradient id="gumdrop-mint" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#86f5c9" />
            <stop offset="48%" stopColor="#1fa971" />
            <stop offset="100%" stopColor="#0d6342" />
          </radialGradient>

          <radialGradient id="gumdrop-amber" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#ffe085" />
            <stop offset="48%" stopColor="#f58b1f" />
            <stop offset="100%" stopColor="#a84b08" />
          </radialGradient>

          <radialGradient id="gumdrop-plum" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#e5b0ff" />
            <stop offset="48%" stopColor="#9c4dca" />
            <stop offset="100%" stopColor="#581e7d" />
          </radialGradient>

          <radialGradient id="gumdrop-sapphire" cx="35%" cy="28%" r="68%">
            <stop offset="0%" stopColor="#9be2ff" />
            <stop offset="48%" stopColor="#2a94d6" />
            <stop offset="100%" stopColor="#135285" />
          </radialGradient>

          {/* Warm glowing lit window gradient */}
          <radialGradient id="window-warm-glow" cx="50%" cy="46%" r="64%">
            <stop offset="0%" stopColor="#fff9d6" />
            <stop offset="38%" stopColor="#ffd269" />
            <stop offset="76%" stopColor="#ff9a3c" />
            <stop offset="100%" stopColor="#d9671e" />
          </radialGradient>

          {/* Cool frosted unlit window gradient (uses weather CSS variables) */}
          <linearGradient id="window-unlit" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--window-unlit-top)" />
            <stop offset="55%" stopColor="var(--window-unlit-mid)" />
            <stop offset="100%" stopColor="var(--window-unlit-bot)" />
          </linearGradient>

          {/* Soft golden halo around lit windows */}
          <radialGradient id="window-halo-radial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd269" stopOpacity="0.62" />
            <stop offset="52%" stopColor="#ff9a3c" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>

          {/* Ground snow golden spill beneath lit houses */}
          <radialGradient id="ground-warm-spill" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd87a" stopOpacity="0.6" />
            <stop offset="48%" stopColor="#ff9f43" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#ff9f43" stopOpacity="0" />
          </radialGradient>

          {/* Streetlamp glow gradients */}
          <radialGradient id="lantern-radial-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff0b8" stopOpacity="0.88" />
            <stop offset="34%" stopColor="#ffc85c" stopOpacity="0.46" />
            <stop offset="70%" stopColor="#ff9738" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#ff9738" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="lantern-ground-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffd473" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#ff9a3c" stopOpacity="0" />
          </radialGradient>

          {/* Celebratory burst gradient */}
          <radialGradient id="celebration-radial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fff5bd" stopOpacity="0.34" />
            <stop offset="68%" stopColor="#ffd269" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#ffd269" stopOpacity="0" />
          </radialGradient>

          {/* Snowdrift layer gradients */}
          <linearGradient id="snow-far-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--snow-far-top)" />
            <stop offset="100%" stopColor="var(--snow-far-bot)" />
          </linearGradient>

          <linearGradient id="snow-mid-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--snow-mid-top)" />
            <stop offset="100%" stopColor="var(--snow-mid-bot)" />
          </linearGradient>

          <linearGradient id="snow-front-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--snow-front-top)" />
            <stop offset="48%" stopColor="var(--snow-front-mid)" />
            <stop offset="100%" stopColor="var(--snow-front-bot)" />
          </linearGradient>

          <linearGradient id="lane-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--lane-top)" />
            <stop offset="100%" stopColor="var(--lane-bot)" />
          </linearGradient>

          <linearGradient id="blizzard-mist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dcecff" stopOpacity="0" />
            <stop offset="50%" stopColor="#dcecff" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#c4dcf7" stopOpacity="0.52" />
          </linearGradient>

          {/* Filters */}
          <filter id="smoke-blur" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.4" />
          </filter>

          <filter id="house-shadow" x="-12%" y="-12%" width="124%" height="128%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#10182d" floodOpacity="0.34" />
          </filter>
        </defs>

        {/* ================================================================
            LAYER 1: Distant Rolling Icing Hills & Silhouette Pines
            ================================================================ */}
        <g aria-hidden="true">
          <path
            className="snow-shape"
            d="M -480 510 Q -140 448 160 486 T 740 462 T 1300 492 T 1920 468 L 1920 760 L -480 760 Z"
            fill="url(#snow-far-grad)"
          />
          {/* Distant frosted pines */}
          <FrostPine x={-35} y={505} scale={0.78} />
          <FrostPine x={115} y={495} scale={0.62} />
          <FrostPine x={356} y={492} scale={0.66} />
          <FrostPine x={604} y={486} scale={0.72} />
          <FrostPine x={838} y={488} scale={0.68} />
          <FrostPine x={1096} y={494} scale={0.64} />
          <FrostPine x={1358} y={500} scale={0.74} />
          <FrostPine x={1488} y={512} scale={0.82} />
        </g>

        {/* Blizzard atmospheric depth veil over far hills */}
        <rect
          className="blizzard-haze"
          x={-480}
          y={240}
          width={2400}
          height={480}
          fill="url(#blizzard-mist)"
          aria-hidden="true"
        />

        {/* ================================================================
            LAYER 2: Midground Snow Terrace & Frosted Ornamented Pines
            ================================================================ */}
        <g aria-hidden="true">
          <path
            className="snow-shape"
            d="M -480 554 Q -100 508 260 538 T 740 524 T 1220 542 T 1920 526 L 1920 760 L -480 760 Z"
            fill="url(#snow-mid-grad)"
          />
          {/* Subtle icing crest highlight */}
          <path
            d="M -480 554 Q -100 508 260 538 T 740 524 T 1220 542 T 1920 526"
            fill="none"
            stroke="var(--snow-icing-edge)"
            strokeWidth="3.5"
            opacity="0.5"
          />

          {/* Ornamented village pines framing the cottages */}
          <FrostPine x={56} y={564} scale={0.95} ornaments />
          <FrostPine x={332} y={554} scale={0.86} ornaments />
          <FrostPine x={592} y={548} scale={0.88} ornaments />
          <FrostPine x={852} y={550} scale={0.9} ornaments />
          <FrostPine x={1108} y={556} scale={0.84} ornaments />
          <FrostPine x={1382} y={566} scale={0.96} ornaments />
        </g>

        {/* ================================================================
            LAYER 3: Winding Frosted Sugar-Cobble Village Lane
            ================================================================ */}
        <g aria-hidden="true">
          <path
            className="snow-shape"
            d="M -480 618 C -80 594 240 572 520 584 C 760 594 1020 570 1320 588 C 1540 600 1760 612 1920 606 L 1920 658 C 1680 666 1420 638 1180 632 C 880 624 620 644 320 632 C 60 622 -240 646 -480 654 Z"
            fill="url(#lane-grad)"
            opacity="0.72"
          />
          {/* Stepping wafer-sugar cobblestones */}
          {[
            { cx: 185, cy: 598, rx: 14, ry: 4.5 },
            { cx: 235, cy: 604, rx: 12, ry: 4 },
            { cx: 438, cy: 594, rx: 15, ry: 4.6 },
            { cx: 492, cy: 601, rx: 13, ry: 4.2 },
            { cx: 694, cy: 596, rx: 16, ry: 4.8 },
            { cx: 748, cy: 602, rx: 14, ry: 4.4 },
            { cx: 954, cy: 595, rx: 15, ry: 4.6 },
            { cx: 1008, cy: 601, rx: 13, ry: 4.2 },
            { cx: 1205, cy: 598, rx: 15, ry: 4.5 },
            { cx: 1262, cy: 605, rx: 12, ry: 4 },
          ].map((stone, idx) => (
            <ellipse
              key={idx}
              cx={stone.cx}
              cy={stone.cy}
              rx={stone.rx}
              ry={stone.ry}
              fill="rgba(255, 250, 240, 0.36)"
              stroke="rgba(126, 98, 76, 0.2)"
              strokeWidth="1"
            />
          ))}
        </g>

        {/* ================================================================
            LAYER 4: Warm Golden Ground Glow Pools (Dynamic per Lit House)
            ================================================================ */}
        <g aria-hidden="true">
          <ellipse
            className="ground-glow-pool"
            data-lit={isBakeryLit ? 'true' : 'false'}
            cx={216}
            cy={576}
            rx={118}
            ry={32}
            fill="url(#ground-warm-spill)"
          />
          <ellipse
            className="ground-glow-pool"
            data-lit={isCocoaLit ? 'true' : 'false'}
            cx={475}
            cy={570}
            rx={128}
            ry={34}
            fill="url(#ground-warm-spill)"
          />
          <ellipse
            className="ground-glow-pool"
            data-lit={isClockLit ? 'true' : 'false'}
            cx={720}
            cy={564}
            rx={136}
            ry={36}
            fill="url(#ground-warm-spill)"
          />
          <ellipse
            className="ground-glow-pool"
            data-lit={isCandyLit ? 'true' : 'false'}
            cx={979}
            cy={572}
            rx={124}
            ry={33}
            fill="url(#ground-warm-spill)"
          />
          <ellipse
            className="ground-glow-pool"
            data-lit={isPostLit ? 'true' : 'false'}
            cx={1224}
            cy={578}
            rx={116}
            ry={31}
            fill="url(#ground-warm-spill)"
          />
        </g>

        {/* ================================================================
            LAYER 4B: Rising Chimney Smoke (kept separate so house hit-boxes stay stable)
            ================================================================ */}
        <g className="chimney-smoke-layer" aria-hidden="true">
          <ChimneySmoke x={156} y={306} />
          <ChimneySmoke x={546} y={292} />
          <ChimneySmoke x={792} y={322} />
          <ChimneySmoke x={1050} y={300} />
          <ChimneySmoke x={1290} y={322} />
        </g>

        {/* ================================================================
            LAYER 5: The 5 Handcrafted Interactive Gingerbread Houses
            ================================================================ */}

        {/* ----------------------------------------------------------------
            HOUSE 1: SUGARPLUM BAKERY (anchorX = 15%, center x = 216)
            ---------------------------------------------------------------- */}
        <g
          className="village-house"
          role="button"
          tabIndex={0}
          data-house-id="bakery"
          data-lit={isBakeryLit ? 'true' : 'false'}
          data-selected={selectedHouse === 'bakery' ? 'true' : 'false'}
          aria-label={getHouseAriaLabel('bakery')}
          aria-pressed={isBakeryLit}
          onClick={() => onHouseClick('bakery')}
          onKeyDown={handleKeyDown('bakery')}
          filter="url(#house-shadow)"
        >
          {recentlyLitHouse === 'bakery' && (
            <CelebrationShimmer cx={216} cy={448} rx={126} ry={124} />
          )}


          {/* Brick-wafer bakery chimney */}
          <g>
            <rect x={142} y={314} width={28} height={60} rx={3} fill="url(#gb-deep)" stroke="#5c2d12" strokeWidth="1.5" />
            <line x1={143} y1={328} x2={169} y2={328} stroke="#f5ece0" strokeWidth="1.3" opacity="0.65" />
            <line x1={143} y1={342} x2={169} y2={342} stroke="#f5ece0" strokeWidth="1.3" opacity="0.65" />
            <line x1={156} y1={315} x2={156} y2={328} stroke="#f5ece0" strokeWidth="1.1" opacity="0.55" />
            <line x1={150} y1={328} x2={150} y2={342} stroke="#f5ece0" strokeWidth="1.1" opacity="0.55" />
            {/* Chimney snow cap */}
            <path d="M 137 316 Q 144 307 156 309 Q 168 307 175 316 Q 168 323 161 318 Q 156 325 150 318 Q 143 323 137 316 Z" fill="url(#royal-icing)" />
          </g>

          {/* Main gingerbread cottage walls */}
          <rect x={126} y={408} width={180} height={158} rx={6} fill="url(#gb-warm)" />
          <rect x={126} y={408} width={180} height={158} rx={6} fill="url(#gingerbread-grain)" />
          {/* Gable triangle wall */}
          <polygon points="126,412 216,314 306,412" fill="url(#gb-warm)" />
          <polygon points="126,412 216,314 306,412" fill="url(#gingerbread-grain)" />

          {/* Piped royal icing base trim & corner frost piping */}
          <rect x={123} y={410} width={7} height={154} rx={3.5} fill="url(#candy-stripe)" />
          <rect x={302} y={410} width={7} height={154} rx={3.5} fill="url(#candy-stripe)" />
          <path
            d="M 124 564 Q 142 554 160 564 Q 178 554 196 564 Q 214 554 232 564 Q 250 554 268 564 Q 286 554 308 564"
            fill="none"
            stroke="url(#royal-icing)"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Hanging gingerbread pretzel bakery sign on left wall */}
          <g transform="translate(106, 444)">
            <path d="M 20 0 L 2 0 L 2 8" fill="none" stroke="#4a2410" strokeWidth="2.2" />
            <circle cx={2} cy={18} r={12} fill="#8b471e" stroke="#fff6e8" strokeWidth="2" />
            <path
              d="M -3 21 C -6 16 -2 12 2 16 C 6 12 10 16 7 21 C 5 24 -1 24 -3 21 Z"
              fill="none"
              stroke="#ffd485"
              strokeWidth="2.1"
            />
          </g>

          {/* Round Peppermint Attic Window */}
          <g>
            <circle className="window-halo" cx={216} cy={372} r={34} fill="url(#window-halo-radial)" />
            <PeppermintRing cx={216} cy={372} r={21} />
            <circle className="window-pane" cx={216} cy={372} r={14.5} fill="url(#window-unlit)" />
            <circle className="window-lit-layer" cx={216} cy={372} r={14.5} fill="url(#window-warm-glow)" />
            {/* Frost sheen & cross mullions */}
            <path d="M 208 364 L 214 370 M 212 361 L 218 367" stroke="var(--window-unlit-sheen)" strokeWidth="2" strokeLinecap="round" />
            <line x1={216} y1={357.5} x2={216} y2={386.5} stroke="#fff8ee" strokeWidth="2.2" />
            <line x1={201.5} y1={372} x2={230.5} y2={372} stroke="#fff8ee" strokeWidth="2.2" />
          </g>

          {/* Wide Arched Bakery Display Window */}
          <g>
            <ellipse className="window-halo" cx={188} cy={498} rx={68} ry={48} fill="url(#window-halo-radial)" />
            <rect x={140} y={464} width={96} height={68} rx={10} fill="#fff7ec" />
            <rect className="window-pane" x={145} y={469} width={86} height={58} rx={7} fill="url(#window-unlit)" />
            <g className="window-lit-layer">
              <rect x={145} y={469} width={86} height={58} rx={7} fill="url(#window-warm-glow)" />
              {/* Cozy bakery shelf & silhouette loaves/cookies inside */}
              <rect x={146} y={513} width={84} height={4} fill="#b85a1c" opacity="0.65" />
              <ellipse cx={166} cy={511} rx={11} ry={6.5} fill="#9c4212" opacity="0.72" />
              <ellipse cx={193} cy={511} rx={10} ry={6} fill="#9c4212" opacity="0.68" />
              <circle cx={215} cy={509} r={5.5} fill="#a64815" opacity="0.68" />
            </g>
            {/* Window mullions */}
            <line x1={174} y1={469} x2={174} y2={527} stroke="#fff7ec" strokeWidth="2.6" />
            <line x1={202} y1={469} x2={202} y2={527} stroke="#fff7ec" strokeWidth="2.6" />
            <line x1={145} y1={498} x2={231} y2={498} stroke="#fff7ec" strokeWidth="2.6" />
            {/* Snowy window sill */}
            <path d="M 136 532 Q 162 527 188 532 Q 214 527 240 532 Q 236 540 218 538 Q 188 542 158 538 Q 140 540 136 532 Z" fill="url(#royal-icing)" />
          </g>

          {/* Striped Bakery Awning */}
          <g>
            <path d="M 136 446 L 240 446 L 246 468 L 130 468 Z" fill="url(#awning-stripe)" stroke="#8a1d2d" strokeWidth="1.2" />
            <path
              d="M 130 468 Q 139 477 148 468 Q 157 477 166 468 Q 175 477 184 468 Q 193 477 202 468 Q 211 477 220 468 Q 229 477 238 468 Q 243 475 246 468"
              fill="#fff7ee"
              stroke="#d93246"
              strokeWidth="1.5"
            />
          </g>

          {/* Arched Wafer-Cookie Door */}
          <g>
            <path d="M 248 564 L 248 494 A 22 22 0 0 1 292 494 L 292 564 Z" fill="url(#wafer-door)" stroke="#fff8ef" strokeWidth="3.2" />
            {/* Vertical wafer grooves */}
            <line x1={262} y1={476} x2={262} y2={562} stroke="rgba(255, 224, 188, 0.22)" strokeWidth="1.4" />
            <line x1={278} y1={476} x2={278} y2={562} stroke="rgba(255, 224, 188, 0.22)" strokeWidth="1.4" />
            {/* Small glowing heart pane in door */}
            <path
              className="window-pane"
              d="M 270 507 C 263 500 258 492 263 488 C 266 485 270 489 270 492 C 270 489 274 485 277 488 C 282 492 277 500 270 507 Z"
              fill="url(#window-unlit)"
              stroke="#fff7ec"
              strokeWidth="1.4"
            />
            <path
              className="window-lit-layer"
              d="M 270 507 C 263 500 258 492 263 488 C 266 485 270 489 270 492 C 270 489 274 485 277 488 C 282 492 277 500 270 507 Z"
              fill="url(#window-warm-glow)"
            />
            <circle cx={283} cy={526} r={3.5} fill="#ffd269" stroke="#854a16" strokeWidth="1" />
          </g>

          {/* Steep Gabled Frosted Roof & Scalloped Royal Icing Drips */}
          <path d="M 102 418 L 216 298 L 330 418 L 312 426 L 216 324 L 120 426 Z" fill="url(#gb-roof)" />
          {/* Lush royal-icing snow roof cap with scalloped drips */}
          <path
            d="M 102 418 L 216 296 L 330 418 C 322 427 311 428 304 416 C 296 428 286 424 278 408 C 270 420 259 415 251 398 L 216 334 L 181 398 C 173 415 162 420 154 408 C 146 424 136 428 128 416 C 121 428 110 427 102 418 Z"
            fill="url(#royal-icing)"
            stroke="#e0d5c8"
            strokeWidth="1.2"
          />
          {/* Piped icing ridge garland & gumdrops */}
          <Gumdrop cx={216} cy={302} r={7.5} color="ruby" />
          <Gumdrop cx={185} cy={334} r={6.2} color="mint" />
          <Gumdrop cx={247} cy={334} r={6.2} color="mint" />
          <Gumdrop cx={158} cy={365} r={6.2} color="amber" />
          <Gumdrop cx={274} cy={365} r={6.2} color="amber" />
          <Gumdrop cx={130} cy={396} r={6.4} color="ruby" />
          <Gumdrop cx={302} cy={396} r={6.4} color="ruby" />
          <Gumdrop cx={172} cy={432} r={5.4} color="plum" />
          <Gumdrop cx={260} cy={432} r={5.4} color="sapphire" />

          <HouseNameplate cx={216} y={276} label={HOUSE_MAP.bakery.name} lit={isBakeryLit} />
        </g>

        {/* ----------------------------------------------------------------
            HOUSE 2: PEPPERMINT COCOA INN (anchorX = 33%, center x = 475)
            ---------------------------------------------------------------- */}
        <g
          className="village-house"
          role="button"
          tabIndex={0}
          data-house-id="cocoa-inn"
          data-lit={isCocoaLit ? 'true' : 'false'}
          data-selected={selectedHouse === 'cocoa-inn' ? 'true' : 'false'}
          aria-label={getHouseAriaLabel('cocoa-inn')}
          aria-pressed={isCocoaLit}
          onClick={() => onHouseClick('cocoa-inn')}
          onKeyDown={handleKeyDown('cocoa-inn')}
          filter="url(#house-shadow)"
        >
          {recentlyLitHouse === 'cocoa-inn' && (
            <CelebrationShimmer cx={475} cy={436} rx={138} ry={130} />
          )}


          {/* Chunky stone-cookie inn chimney */}
          <g>
            <rect x={530} y={298} width={32} height={74} rx={4} fill="url(#gb-deep)" stroke="#5c2d12" strokeWidth="1.5" />
            <rect x={534} y={310} width={11} height={8} rx={2} fill="rgba(255, 240, 220, 0.22)" />
            <rect x={547} y={322} width={11} height={8} rx={2} fill="rgba(255, 240, 220, 0.22)" />
            <rect x={534} y={335} width={12} height={8} rx={2} fill="rgba(255, 240, 220, 0.2)" />
            <path d="M 524 300 Q 533 290 546 292 Q 559 290 568 300 Q 561 307 553 302 Q 546 309 539 302 Q 531 307 524 300 Z" fill="url(#royal-icing)" />
          </g>

          {/* Two-story Alpine Chalet Walls */}
          <rect x={378} y={384} width={194} height={174} rx={6} fill="url(#gb-deep)" />
          <rect x={378} y={384} width={194} height={174} rx={6} fill="url(#gingerbread-grain)" />
          <polygon points="374,388 475,296 576,388" fill="url(#gb-warm)" />
          <polygon points="374,388 475,296 576,388" fill="url(#gingerbread-grain)" />

          {/* Decorative chalet cross-icing timber beams in gable */}
          <path d="M 412 372 L 475 316 L 538 372" fill="none" stroke="url(#royal-icing)" strokeWidth="3.5" strokeDasharray="7 5" opacity="0.88" />
          <circle cx={475} cy={342} r={10} fill="url(#candy-stripe)" stroke="#fffaf3" strokeWidth="2" />

          {/* Upper Floor Windows (Twin + Balcony French Window) */}
          <g>
            <ellipse className="window-halo" cx={475} cy={422} rx={96} ry={40} fill="url(#window-halo-radial)" />
            {/* Left upper window */}
            <rect x={402} y={400} width={36} height={38} rx={6} fill="#fff7ec" />
            <rect className="window-pane" x={406} y={404} width={28} height={30} rx={4} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={406} y={404} width={28} height={30} rx={4} fill="url(#window-warm-glow)" />
            <line x1={420} y1={404} x2={420} y2={434} stroke="#fff7ec" strokeWidth="2.2" />
            <line x1={406} y1={419} x2={434} y2={419} stroke="#fff7ec" strokeWidth="2.2" />

            {/* Center balcony arched French window */}
            <path d="M 455 446 L 455 410 A 20 20 0 0 1 495 410 L 495 446 Z" fill="#fff7ec" />
            <path className="window-pane" d="M 459 444 L 459 412 A 16 16 0 0 1 491 412 L 491 444 Z" fill="url(#window-unlit)" />
            <path className="window-lit-layer" d="M 459 444 L 459 412 A 16 16 0 0 1 491 412 L 491 444 Z" fill="url(#window-warm-glow)" />
            <line x1={475} y1={396} x2={475} y2={444} stroke="#fff7ec" strokeWidth="2.4" />
            <line x1={459} y1={422} x2={491} y2={422} stroke="#fff7ec" strokeWidth="2.2" />

            {/* Right upper window */}
            <rect x={512} y={400} width={36} height={38} rx={6} fill="#fff7ec" />
            <rect className="window-pane" x={516} y={404} width={28} height={30} rx={4} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={516} y={404} width={28} height={30} rx={4} fill="url(#window-warm-glow)" />
            <line x1={530} y1={404} x2={530} y2={434} stroke="#fff7ec" strokeWidth="2.2" />
            <line x1={516} y1={419} x2={544} y2={419} stroke="#fff7ec" strokeWidth="2.2" />
          </g>

          {/* Cozy Second-Floor Wafer Balcony with Piped Icing Railing */}
          <g>
            <rect x={392} y={456} width={166} height={10} rx={4} fill="#6b3416" stroke="#fff7ec" strokeWidth="1.8" />
            <line x1={398} y1={440} x2={552} y2={440} stroke="url(#royal-icing)" strokeWidth="4.2" strokeLinecap="round" />
            {[406, 422, 438, 454, 470, 486, 502, 518, 534, 546].map((bx) => (
              <line key={bx} x1={bx} y1={441} x2={bx} y2={456} stroke="#fff8ef" strokeWidth="2.8" />
            ))}
            {/* Scalloped icing frost hanging beneath balcony */}
            <path
              d="M 392 466 Q 406 476 420 466 Q 434 476 448 466 Q 462 476 476 466 Q 490 476 504 466 Q 518 476 532 466 Q 546 476 558 466"
              fill="none"
              stroke="url(#royal-icing)"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <Gumdrop cx={396} cy={436} r={5.4} color="mint" />
            <Gumdrop cx={554} cy={436} r={5.4} color="mint" />
          </g>

          {/* Ground Floor: Hearth Bay Window + Inn Door + Side Window */}
          <g>
            <ellipse className="window-halo" cx={426} cy={512} rx={58} ry={40} fill="url(#window-halo-radial)" />
            {/* Warm 6-pane hearth bay window */}
            <rect x={392} y={484} width={66} height={50} rx={7} fill="#fff7ec" />
            <rect className="window-pane" x={397} y={489} width={56} height={40} rx={4} fill="url(#window-unlit)" />
            <g className="window-lit-layer">
              <rect x={397} y={489} width={56} height={40} rx={4} fill="url(#window-warm-glow)" />
              {/* Cozy hearth glow silhouette */}
              <path d="M 412 529 Q 425 510 438 529 Z" fill="#fff6cc" opacity="0.72" />
            </g>
            <line x1={415.5} y1={489} x2={415.5} y2={529} stroke="#fff7ec" strokeWidth="2.4" />
            <line x1={434.5} y1={489} x2={434.5} y2={529} stroke="#fff7ec" strokeWidth="2.4" />
            <line x1={397} y1={509} x2={453} y2={509} stroke="#fff7ec" strokeWidth="2.4" />
            <path d="M 389 534 Q 425 530 461 534 Q 456 542 425 540 Q 394 542 389 534 Z" fill="url(#royal-icing)" />

            {/* Candy-cane porch columns flanking the inn door */}
            <rect x={468} y={472} width={7} height={86} rx={3.5} fill="url(#candy-stripe)" />
            <rect x={524} y={472} width={7} height={86} rx={3.5} fill="url(#candy-stripe)" />

            {/* Double Timber-Wafer Inn Door */}
            <path d="M 477 558 L 477 492 A 22 22 0 0 1 521 492 L 521 558 Z" fill="url(#wafer-door)" stroke="#fff8ef" strokeWidth="2.8" />
            <line x1={499} y1={471} x2={499} y2={558} stroke="#fff8ef" strokeWidth="2" />
            <circle cx={493} cy={524} r={2.8} fill="#ffd269" />
            <circle cx={505} cy={524} r={2.8} fill="#ffd269" />
            {/* Tiny steaming cocoa mug wreath emblem on door */}
            <rect x={492} y={495} width={14} height={11} rx={2.5} fill="#d93246" stroke="#fff7ec" strokeWidth="1.2" />
            <path d="M 506 497 C 510 497 510 503 506 503" fill="none" stroke="#fff7ec" strokeWidth="1.4" />
            <path d="M 496 492 Q 498 488 496 485 M 501 492 Q 503 488 501 485" fill="none" stroke="#fff7ec" strokeWidth="1.2" strokeLinecap="round" />

            {/* Right frosted parlor window */}
            <rect x={535} y={488} width={28} height={42} rx={6} fill="#fff7ec" />
            <rect className="window-pane" x={539} y={492} width={20} height={34} rx={4} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={539} y={492} width={20} height={34} rx={4} fill="url(#window-warm-glow)" />
            <line x1={549} y1={492} x2={549} y2={526} stroke="#fff7ec" strokeWidth="2" />
            <line x1={539} y1={509} x2={559} y2={509} stroke="#fff7ec" strokeWidth="2" />
          </g>

          {/* Wide Overhanging Chalet Roof with Scalloped Royal Icing & Gumdrops */}
          <path d="M 350 394 L 475 286 L 600 394 L 580 403 L 475 312 L 370 403 Z" fill="url(#gb-roof)" />
          <path
            d="M 350 394 L 475 284 L 600 394 C 591 404 581 405 572 394 C 564 405 552 403 544 388 C 534 398 524 394 516 380 L 475 316 L 434 380 C 426 394 416 398 406 388 C 398 403 386 405 378 394 C 369 405 359 404 350 394 Z"
            fill="url(#royal-icing)"
            stroke="#ded3c6"
            strokeWidth="1.2"
          />
          <Gumdrop cx={475} cy={290} r={7.5} color="mint" />
          <Gumdrop cx={440} cy={320} r={6.2} color="ruby" />
          <Gumdrop cx={510} cy={320} r={6.2} color="ruby" />
          <Gumdrop cx={408} cy={348} r={6.2} color="amber" />
          <Gumdrop cx={542} cy={348} r={6.2} color="amber" />
          <Gumdrop cx={376} cy={376} r={6.2} color="mint" />
          <Gumdrop cx={574} cy={376} r={6.2} color="mint" />

          <HouseNameplate cx={475} y={262} label={HOUSE_MAP['cocoa-inn'].name} lit={isCocoaLit} />
        </g>

        {/* ----------------------------------------------------------------
            HOUSE 3: GINGERBREAD BELL TOWER (anchorX = 50%, center x = 720)
            ---------------------------------------------------------------- */}
        <g
          className="village-house"
          role="button"
          tabIndex={0}
          data-house-id="clock-tower"
          data-lit={isClockLit ? 'true' : 'false'}
          data-selected={selectedHouse === 'clock-tower' ? 'true' : 'false'}
          aria-label={getHouseAriaLabel('clock-tower')}
          aria-pressed={isClockLit}
          onClick={() => onHouseClick('clock-tower')}
          onKeyDown={handleKeyDown('clock-tower')}
          filter="url(#house-shadow)"
        >
          {recentlyLitHouse === 'clock-tower' && (
            <CelebrationShimmer cx={720} cy={375} rx={130} ry={196} />
          )}


          {/* Slim Bell-Keeper Chimney on Right Wing */}
          <g>
            <rect x={781} y={328} width={22} height={54} rx={3} fill="url(#gb-deep)" stroke="#5c2d12" strokeWidth="1.4" />
            <path d="M 777 330 Q 784 322 792 324 Q 800 322 807 330 Q 800 336 792 332 Q 784 336 777 330 Z" fill="url(#royal-icing)" />
          </g>

          {/* Left & Right Flanking Gingerbread Wings */}
          <rect x={634} y={412} width={52} height={138} rx={4} fill="url(#gb-deep)" />
          <rect x={634} y={412} width={52} height={138} rx={4} fill="url(#gingerbread-grain)" />
          <rect x={754} y={412} width={52} height={138} rx={4} fill="url(#gb-deep)" />
          <rect x={754} y={412} width={52} height={138} rx={4} fill="url(#gingerbread-grain)" />

          {/* Wing Pitched Roofs with Scalloped Icing */}
          <path d="M 622 418 L 678 364 L 688 418 Z" fill="url(#gb-roof)" />
          <path d="M 622 418 L 678 362 L 686 380 Q 672 394 660 404 Q 648 418 638 414 Q 630 424 622 418 Z" fill="url(#royal-icing)" />
          <path d="M 818 418 L 762 364 L 752 418 Z" fill="url(#gb-roof)" />
          <path d="M 818 418 L 762 362 L 754 380 Q 768 394 780 404 Q 792 418 802 414 Q 810 424 818 418 Z" fill="url(#royal-icing)" />

          {/* Wing Tall Arched Windows */}
          <g>
            <ellipse className="window-halo" cx={656} cy={472} rx={36} ry={46} fill="url(#window-halo-radial)" />
            <path d="M 644 508 L 644 452 A 12 12 0 0 1 668 452 L 668 508 Z" fill="#fff7ec" />
            <path className="window-pane" d="M 647.5 504 L 647.5 454 A 8.5 8.5 0 0 1 664.5 454 L 664.5 504 Z" fill="url(#window-unlit)" />
            <path className="window-lit-layer" d="M 647.5 504 L 647.5 454 A 8.5 8.5 0 0 1 664.5 454 L 664.5 504 Z" fill="url(#window-warm-glow)" />
            <line x1={656} y1={446} x2={656} y2={504} stroke="#fff7ec" strokeWidth="1.8" />
            <line x1={647.5} y1={476} x2={664.5} y2={476} stroke="#fff7ec" strokeWidth="1.8" />

            <ellipse className="window-halo" cx={784} cy={472} rx={36} ry={46} fill="url(#window-halo-radial)" />
            <path d="M 772 508 L 772 452 A 12 12 0 0 1 796 452 L 796 508 Z" fill="#fff7ec" />
            <path className="window-pane" d="M 775.5 504 L 775.5 454 A 8.5 8.5 0 0 1 792.5 454 L 792.5 504 Z" fill="url(#window-unlit)" />
            <path className="window-lit-layer" d="M 775.5 504 L 775.5 454 A 8.5 8.5 0 0 1 792.5 454 L 792.5 504 Z" fill="url(#window-warm-glow)" />
            <line x1={784} y1={446} x2={784} y2={504} stroke="#fff7ec" strokeWidth="1.8" />
            <line x1={775.5} y1={476} x2={792.5} y2={476} stroke="#fff7ec" strokeWidth="1.8" />
          </g>

          {/* Central Tall Gingerbread Tower Shaft */}
          <rect x={672} y={260} width={96} height={290} rx={5} fill="url(#gb-warm)" />
          <rect x={672} y={260} width={96} height={290} rx={5} fill="url(#gingerbread-grain)" />
          {/* Candy-cane corner tower columns */}
          <rect x={670} y={266} width={7} height={284} rx={3.5} fill="url(#candy-stripe)" />
          <rect x={763} y={266} width={7} height={284} rx={3.5} fill="url(#candy-stripe)" />

          {/* Horizontal scalloped icing molding bands */}
          <path
            d="M 672 358 Q 684 366 696 358 Q 708 366 720 358 Q 732 366 744 358 Q 756 366 768 358"
            fill="none"
            stroke="url(#royal-icing)"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M 672 440 Q 684 448 696 440 Q 708 448 720 440 Q 732 448 744 440 Q 756 448 768 440"
            fill="none"
            stroke="url(#royal-icing)"
            strokeWidth="3.6"
            strokeLinecap="round"
          />

          {/* GLOWING PEPPERMINT CLOCK FACE */}
          <g>
            <circle className="window-halo" cx={720} cy={310} r={54} fill="url(#window-halo-radial)" />
            <PeppermintRing cx={720} cy={310} r={33} />
            <circle className="window-pane" cx={720} cy={310} r={24.5} fill="url(#window-unlit)" />
            <circle className="window-lit-layer" cx={720} cy={310} r={24.5} fill="url(#window-warm-glow)" />
            <circle cx={720} cy={310} r={24.5} fill="none" stroke="#fff7e8" strokeWidth="2" />
            {/* 12 Candy-Pearl Hour Markers */}
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const hx = 720 + 19.5 * Math.cos(rad);
              const hy = 310 + 19.5 * Math.sin(rad);
              const isQuarter = deg % 90 === 0;
              return (
                <circle
                  key={deg}
                  cx={hx}
                  cy={hy}
                  r={isQuarter ? 2.4 : 1.4}
                  fill={isQuarter ? '#5a2810' : '#7a3b1b'}
                />
              );
            })}
            {/* Clock Hands set to cozy 10:10 */}
            <line x1={720} y1={310} x2={709} y2={302} stroke="#421c0a" strokeWidth="2.8" strokeLinecap="round" />
            <line x1={720} y1={310} x2={733} y2={299} stroke="#421c0a" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx={720} cy={310} r={3.2} fill="#d93246" stroke="#fff8ee" strokeWidth="1" />
          </g>

          {/* Upper Gothic Belfry Window */}
          <g>
            <ellipse className="window-halo" cx={720} cy={398} rx={42} ry={36} fill="url(#window-halo-radial)" />
            <path d="M 700 426 L 700 388 Q 720 364 740 388 L 740 426 Z" fill="#fff7ec" />
            <path className="window-pane" d="M 704 422 L 704 390 Q 720 370 736 390 L 736 422 Z" fill="url(#window-unlit)" />
            <g className="window-lit-layer">
              <path d="M 704 422 L 704 390 Q 720 370 736 390 L 736 422 Z" fill="url(#window-warm-glow)" />
              {/* Miniature butterscotch bell silhouette */}
              <path d="M 713 402 Q 720 384 727 402 L 729 406 L 711 406 Z" fill="#9c4814" opacity="0.72" />
              <circle cx={720} cy={408} r={2.2} fill="#9c4814" opacity="0.72" />
            </g>
            <line x1={720} y1={374} x2={720} y2={422} stroke="#fff7ec" strokeWidth="2" />
            <line x1={704} y1={402} x2={736} y2={402} stroke="#fff7ec" strokeWidth="2" />
          </g>

          {/* Grand Arched Double Wafer Doors + Wreath */}
          <g>
            <path d="M 692 550 L 692 486 A 28 28 0 0 1 748 486 L 748 550 Z" fill="url(#wafer-door)" stroke="#fff8ef" strokeWidth="3.2" />
            <line x1={720} y1={459} x2={720} y2={550} stroke="#fff8ef" strokeWidth="2.2" />
            <circle cx={712} cy={516} r={3} fill="#ffd269" />
            <circle cx={728} cy={516} r={3} fill="#ffd269" />
            {/* Festive green-icing & ruby berry wreath */}
            <circle cx={720} cy={486} r={11} fill="none" stroke="#229963" strokeWidth="4.2" />
            <circle cx={715} cy={479} r={2} fill="#ff4d63" />
            <circle cx={726} cy={481} r={2} fill="#ff4d63" />
            <circle cx={720} cy={496} r={2.2} fill="#ff4d63" />
          </g>

          {/* Steep Frosted Spire Roof + Golden Sugar-Star Finial */}
          <g>
            <polygon points="656,268 720,152 784,268" fill="url(#gb-roof)" />
            {/* Diamond wafer shingle lines */}
            <path
              d="M 686 226 L 754 226 M 674 248 L 766 248 M 700 202 L 740 202"
              stroke="rgba(255, 240, 224, 0.28)"
              strokeWidth="1.5"
            />
            {/* Royal icing spire snow cap & scalloped eaves */}
            <path
              d="M 720 150 L 752 212 Q 740 220 731 208 Q 720 220 709 208 Q 700 220 688 212 Z"
              fill="url(#royal-icing)"
            />
            <path
              d="M 654 268 Q 666 279 678 267 Q 690 279 702 267 Q 714 279 726 267 Q 738 279 750 267 Q 762 279 774 267 Q 782 274 786 267 L 778 254 L 662 254 Z"
              fill="url(#royal-icing)"
              stroke="#dcd0c2"
              strokeWidth="1.1"
            />
            {/* Golden Sugar Star Finial at Spire Apex */}
            <line x1={720} y1={134} x2={720} y2={156} stroke="#ffd269" strokeWidth="2.8" />
            <circle cx={720} cy={138} r={14} fill="url(#window-halo-radial)" className="window-halo" />
            <FourPointStar x={720} y={138} size={11.5} />

            {/* Spire & Wing Gumdrops */}
            <Gumdrop cx={668} cy={258} r={6} color="ruby" />
            <Gumdrop cx={694} cy={258} r={6} color="amber" />
            <Gumdrop cx={720} cy={258} r={6.4} color="mint" />
            <Gumdrop cx={746} cy={258} r={6} color="amber" />
            <Gumdrop cx={772} cy={258} r={6} color="ruby" />
            <Gumdrop cx={644} cy={404} r={5.6} color="sapphire" />
            <Gumdrop cx={796} cy={404} r={5.6} color="sapphire" />
          </g>

          <HouseNameplate cx={720} y={118} label={HOUSE_MAP['clock-tower'].name} lit={isClockLit} />
        </g>

        {/* ----------------------------------------------------------------
            HOUSE 4: LOLLIPOP SWEET SHOPPE (anchorX = 68%, center x = 979)
            ---------------------------------------------------------------- */}
        <g
          className="village-house"
          role="button"
          tabIndex={0}
          data-house-id="candy-shop"
          data-lit={isCandyLit ? 'true' : 'false'}
          data-selected={selectedHouse === 'candy-shop' ? 'true' : 'false'}
          aria-label={getHouseAriaLabel('candy-shop')}
          aria-pressed={isCandyLit}
          onClick={() => onHouseClick('candy-shop')}
          onKeyDown={handleKeyDown('candy-shop')}
          filter="url(#house-shadow)"
        >
          {recentlyLitHouse === 'candy-shop' && (
            <CelebrationShimmer cx={979} cy={438} rx={134} ry={136} />
          )}


          {/* Curved Gingerbread Chimney */}
          <g>
            <path d="M 1038 362 L 1038 308 L 1062 308 L 1062 362 Z" fill="url(#gb-deep)" stroke="#5c2d12" strokeWidth="1.4" />
            <path d="M 1033 310 Q 1041 301 1050 303 Q 1059 301 1067 310 Q 1060 316 1050 312 Q 1040 316 1033 310 Z" fill="url(#royal-icing)" />
          </g>

          {/* Giant Swirled Lollipop Finials on Roof Corners */}
          <g>
            {/* Left ruby swirl lollipop */}
            <line x1={906} y1={314} x2={906} y2={358} stroke="#fff8ef" strokeWidth="4.2" strokeLinecap="round" />
            <PeppermintRing cx={906} cy={298} r={18} />
            <circle cx={906} cy={298} r={6} fill="#fffaf4" />
            <circle cx={906} cy={298} r={2.8} fill="#d93246" />

            {/* Right emerald mint swirl lollipop */}
            <line x1={1052} y1={314} x2={1052} y2={358} stroke="#fff8ef" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx={1052} cy={298} r={18} fill="url(#mint-stripe)" stroke="#fffaf4" strokeWidth="2.4" />
            <circle cx={1052} cy={298} r={9} fill="none" stroke="#fffaf4" strokeWidth="2.4" />
            <circle cx={1052} cy={298} r={3.2} fill="#1fa971" />
          </g>

          {/* Main Honeyed Gingerbread Shoppe Walls */}
          <rect x={886} y={400} width={186} height={160} rx={7} fill="url(#gb-honey)" />
          <rect x={886} y={400} width={186} height={160} rx={7} fill="url(#gingerbread-grain)" />

          {/* Candy-cane corner pilasters */}
          <rect x={884} y={402} width={8} height={158} rx={4} fill="url(#candy-stripe)" />
          <rect x={1066} y={402} width={8} height={158} rx={4} fill="url(#candy-stripe)" />

          {/* Whimsical Curved Mansard / Domed Confectioner Roof */}
          <path
            d="M 868 408 C 874 348 912 308 979 306 C 1046 308 1084 348 1090 408 Z"
            fill="url(#gb-roof)"
          />
          {/* Lush Dripping Royal Icing Glaze across the curved roof */}
          <path
            d="M 874 398 C 884 342 918 308 979 306 C 1040 308 1074 342 1084 398 C 1076 412 1064 410 1058 394 C 1051 414 1038 412 1030 392 C 1020 408 1008 406 1000 388 C 990 404 968 404 958 388 C 950 406 938 408 928 392 C 920 412 907 414 900 394 C 894 410 882 412 874 398 Z"
            fill="url(#royal-icing)"
            stroke="#dfd4c7"
            strokeWidth="1.2"
          />
          {/* Center Peppermint Rosette Crest */}
          <PeppermintRing cx={979} cy={302} r={14} />

          {/* Rainbow Gumdrops Studding the Curved Roof */}
          <Gumdrop cx={928} cy={340} r={6.6} color="ruby" />
          <Gumdrop cx={954} cy={326} r={6.4} color="amber" />
          <Gumdrop cx={1004} cy={326} r={6.4} color="mint" />
          <Gumdrop cx={1030} cy={340} r={6.6} color="plum" />
          <Gumdrop cx={902} cy={372} r={6.4} color="sapphire" />
          <Gumdrop cx={1056} cy={372} r={6.4} color="ruby" />

          {/* Small Arched Dormer Attic Window */}
          <g>
            <path d="M 964 388 L 964 364 A 15 15 0 0 1 994 364 L 994 388 Z" fill="#fff7ec" />
            <path className="window-pane" d="M 967.5 384.5 L 967.5 365.5 A 11.5 11.5 0 0 1 990.5 365.5 L 990.5 384.5 Z" fill="url(#window-unlit)" />
            <path className="window-lit-layer" d="M 967.5 384.5 L 967.5 365.5 A 11.5 11.5 0 0 1 990.5 365.5 L 990.5 384.5 Z" fill="url(#window-warm-glow)" />
            <line x1={979} y1={354} x2={979} y2={384.5} stroke="#fff7ec" strokeWidth="2" />
          </g>

          {/* Left Big Round Peppermint Showcase Window (with Candy Jars Inside!) */}
          <g>
            <circle className="window-halo" cx={932} cy={476} r={54} fill="url(#window-halo-radial)" />
            <PeppermintRing cx={932} cy={476} r={34} />
            <circle className="window-pane" cx={932} cy={476} r={25.5} fill="url(#window-unlit)" />
            <g className="window-lit-layer">
              <circle cx={932} cy={476} r={25.5} fill="url(#window-warm-glow)" />
              {/* Silhouettes of glowing candy jars */}
              <rect x={916} y={474} width={10} height={15} rx={3} fill="#c42b47" opacity="0.72" />
              <rect x={929} y={470} width={11} height={19} rx={3} fill="#d9771c" opacity="0.74" />
              <rect x={943} y={476} width={9} height={13} rx={3} fill="#1b875b" opacity="0.72" />
              <line x1={909} y1={490} x2={955} y2={490} stroke="#8f4518" strokeWidth="2.4" opacity="0.65" />
            </g>
            <line x1={932} y1={450.5} x2={932} y2={501.5} stroke="#fff8ee" strokeWidth="2.2" />
            <line x1={906.5} y1={476} x2={957.5} y2={476} stroke="#fff8ee" strokeWidth="2.2" />
          </g>

          {/* Center Curved Peppermint-Arch Door with Heart Cookie Window */}
          <g>
            <path d="M 976 560 L 976 492 A 20 20 0 0 1 1016 492 L 1016 560 Z" fill="url(#wafer-door)" stroke="url(#candy-stripe)" strokeWidth="4.2" />
            <path
              className="window-pane"
              d="M 996 510 C 988 502 984 493 989 489 C 992 486 996 490 996 493 C 996 490 1000 486 1003 489 C 1008 493 1004 502 996 510 Z"
              fill="url(#window-unlit)"
              stroke="#fff7ec"
              strokeWidth="1.4"
            />
            <path
              className="window-lit-layer"
              d="M 996 510 C 988 502 984 493 989 489 C 992 486 996 490 996 493 C 996 490 1000 486 1003 489 C 1008 493 1004 502 996 510 Z"
              fill="url(#window-warm-glow)"
            />
            <circle cx={1008} cy={527} r={3.2} fill="#ffd269" />
          </g>

          {/* Right Confectioner Bay Window */}
          <g>
            <ellipse className="window-halo" cx={1043} cy={488} rx={36} ry={44} fill="url(#window-halo-radial)" />
            <rect x={1025} y={452} width={36} height={68} rx={9} fill="#fff7ec" />
            <rect className="window-pane" x={1029} y={456} width={28} height={60} rx={6} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={1029} y={456} width={28} height={60} rx={6} fill="url(#window-warm-glow)" />
            <line x1={1043} y1={456} x2={1043} y2={516} stroke="#fff7ec" strokeWidth="2.2" />
            <line x1={1029} y1={486} x2={1057} y2={486} stroke="#fff7ec" strokeWidth="2.2" />
            {/* Mini frosted awning over right bay */}
            <path d="M 1022 448 L 1064 448 L 1066 458 Q 1054 464 1043 458 Q 1032 464 1020 458 Z" fill="url(#mint-stripe)" stroke="#fff7ec" strokeWidth="1.2" />
          </g>

          <HouseNameplate cx={979} y={266} label={HOUSE_MAP['candy-shop'].name} lit={isCandyLit} />
        </g>

        {/* ----------------------------------------------------------------
            HOUSE 5: NORTH STAR POST COTTAGE (anchorX = 85%, center x = 1224)
            ---------------------------------------------------------------- */}
        <g
          className="village-house"
          role="button"
          tabIndex={0}
          data-house-id="post-office"
          data-lit={isPostLit ? 'true' : 'false'}
          data-selected={selectedHouse === 'post-office' ? 'true' : 'false'}
          aria-label={getHouseAriaLabel('post-office')}
          aria-pressed={isPostLit}
          onClick={() => onHouseClick('post-office')}
          onKeyDown={handleKeyDown('post-office')}
          filter="url(#house-shadow)"
        >
          {recentlyLitHouse === 'post-office' && (
            <CelebrationShimmer cx={1224} cy={452} rx={132} ry={124} />
          )}


          {/* Tilted Cozy Chimney */}
          <g transform="rotate(3 1290 354)">
            <rect x={1276} y={328} width={26} height={58} rx={3} fill="url(#gb-deep)" stroke="#5c2d12" strokeWidth="1.4" />
            <path d="M 1271 330 Q 1279 321 1289 323 Q 1299 321 1307 330 Q 1300 336 1289 332 Q 1278 336 1271 330 Z" fill="url(#royal-icing)" />
          </g>

          {/* Snug Saltbox / Gambrel Cottage Body */}
          <rect x={1152} y={416} width={162} height={150} rx={6} fill="url(#gb-warm)" />
          <rect x={1152} y={416} width={162} height={150} rx={6} fill="url(#gingerbread-grain)" />
          {/* Candy-cane corner trim */}
          <rect x={1149} y={418} width={7} height={148} rx={3.5} fill="url(#candy-stripe)" />
          <rect x={1310} y={418} width={7} height={148} rx={3.5} fill="url(#candy-stripe)" />

          {/* Gambrel / Saltbox Frosted Roof */}
          <path d="M 1130 424 L 1164 352 L 1234 316 L 1302 354 L 1336 424 Z" fill="url(#gb-roof)" />
          {/* Royal Icing Roof Blanket with Scalloped Eaves */}
          <path
            d="M 1130 424 L 1164 350 L 1234 314 L 1302 352 L 1336 424 C 1326 434 1315 432 1308 420 C 1298 432 1286 432 1276 418 C 1266 430 1254 430 1244 418 C 1234 430 1222 430 1212 418 C 1202 430 1190 430 1180 418 C 1170 432 1158 432 1148 420 C 1141 432 1135 432 1130 424 Z"
            fill="url(#royal-icing)"
            stroke="#ded3c6"
            strokeWidth="1.2"
          />
          <Gumdrop cx={1168} cy={356} r={6.2} color="sapphire" />
          <Gumdrop cx={1298} cy={356} r={6.2} color="sapphire" />
          <Gumdrop cx={1146} cy={406} r={6.2} color="ruby" />
          <Gumdrop cx={1318} cy={406} r={6.2} color="ruby" />
          <Gumdrop cx={1188} cy={416} r={5.6} color="amber" />
          <Gumdrop cx={1278} cy={416} r={5.6} color="amber" />

          {/* Peaked Dormer Attic Window + Golden North Star Emblem */}
          <g>
            <polygon points="1202,380 1233,344 1264,380" fill="url(#gb-honey)" stroke="#fff8ef" strokeWidth="2.4" />
            <rect x={1208} y={376} width={50} height={38} rx={4} fill="url(#gb-honey)" />
            <path d="M 1198 380 L 1233 341 L 1268 380" fill="none" stroke="url(#royal-icing)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
            <FourPointStar x={1233} y={329} size={10} />

            <ellipse className="window-halo" cx={1233} cy={394} rx={36} ry={30} fill="url(#window-halo-radial)" />
            <rect x={1216} y={378} width={34} height={30} rx={5} fill="#fff7ec" />
            <rect className="window-pane" x={1220} y={382} width={26} height={22} rx={3} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={1220} y={382} width={26} height={22} rx={3} fill="url(#window-warm-glow)" />
            <line x1={1233} y1={382} x2={1233} y2={404} stroke="#fff7ec" strokeWidth="2" />
            <line x1={1220} y1={393} x2={1246} y2={393} stroke="#fff7ec" strokeWidth="2" />
          </g>

          {/* Warm Mullioned Post-Counter Window */}
          <g>
            <ellipse className="window-halo" cx={1192} cy={494} rx={52} ry={40} fill="url(#window-halo-radial)" />
            <rect x={1166} y={464} width={52} height={56} rx={7} fill="#fff7ec" />
            <rect className="window-pane" x={1171} y={469} width={42} height={46} rx={4} fill="url(#window-unlit)" />
            <g className="window-lit-layer">
              <rect x={1171} y={469} width={42} height={46} rx={4} fill="url(#window-warm-glow)" />
              {/* Tiny stacked letters silhouette on the post counter */}
              <rect x={1177} y={504} width={14} height={8} rx={1.2} fill="#fff6e0" stroke="#b8601c" strokeWidth="1" />
              <rect x={1194} y={500} width={13} height={12} rx={1.2} fill="#e89a54" opacity="0.72" />
            </g>
            <line x1={1192} y1={469} x2={1192} y2={515} stroke="#fff7ec" strokeWidth="2.4" />
            <line x1={1171} y1={492} x2={1213} y2={492} stroke="#fff7ec" strokeWidth="2.4" />
            <path d="M 1162 520 Q 1192 516 1222 520 Q 1217 528 1192 526 Q 1167 528 1162 520 Z" fill="url(#royal-icing)" />
          </g>

          {/* Arched Dutch Wafer Door + Hanging Brass Porch Lantern */}
          <g>
            <path d="M 1230 566 L 1230 494 A 20 20 0 0 1 1270 494 L 1270 566 Z" fill="url(#wafer-door)" stroke="#fff8ef" strokeWidth="3" />
            {/* Dutch door split bar */}
            <line x1={1231} y1={520} x2={1269} y2={520} stroke="#fff8ef" strokeWidth="2.4" />
            <rect x={1239} y={492} width={22} height={20} rx={3} fill="url(#window-unlit)" className="window-pane" />
            <rect x={1239} y={492} width={22} height={20} rx={3} fill="url(#window-warm-glow)" className="window-lit-layer" />
            <line x1={1250} y1={492} x2={1250} y2={512} stroke="#fff7ec" strokeWidth="1.8" />
            <circle cx={1261} cy={534} r={3} fill="#ffd269" />

            {/* Side frosted window */}
            <rect x={1279} y={472} width={26} height={42} rx={6} fill="#fff7ec" />
            <rect className="window-pane" x={1283} y={476} width={18} height={34} rx={4} fill="url(#window-unlit)" />
            <rect className="window-lit-layer" x={1283} y={476} width={18} height={34} rx={4} fill="url(#window-warm-glow)" />
            <line x1={1283} y1={493} x2={1301} y2={493} stroke="#fff7ec" strokeWidth="1.8" />

            {/* Cozy Porch Lantern beside door */}
            <circle className="window-halo" cx={1274} cy={466} r={16} fill="url(#window-halo-radial)" />
            <rect x={1270} y={460} width={8} height={11} rx={2} fill="#ffd269" stroke="#472312" strokeWidth="1.3" />
          </g>

          {/* CANDY-CANE POSTBOX beside Post Cottage */}
          <g transform="translate(1134, 514)">
            {/* Red-and-white spiral candy post */}
            <rect x={-3.5} y={12} width={7} height={42} rx={3} fill="url(#candy-stripe)" />
            {/* Postbox body */}
            <path d="M -14 14 L -14 -4 A 14 14 0 0 1 14 -4 L 14 14 Z" fill="#29598a" stroke="#fff7ec" strokeWidth="1.8" />
            {/* Snow puff cap on postbox */}
            <path d="M -15 -3 Q -8 -18 0 -17 Q 9 -18 15 -3 Q 8 -8 0 -6 Q -8 -8 -15 -3 Z" fill="url(#royal-icing)" />
            {/* Tiny stamped envelope peeking out */}
            <rect x={-7} y={-1} width={12} height={8} rx={1} fill="#fffaf0" stroke="#c8b59b" strokeWidth="0.9" />
            <path d="M -7 -1 L -1 4 L 5 -1" fill="none" stroke="#d93246" strokeWidth="1" />
            {/* Tiny red postal flag */}
            <line x1={14} y1={4} x2={19} y2={-6} stroke="#d93246" strokeWidth="2.2" strokeLinecap="round" />
            <rect x={17} y={-10} width={6} height={4.5} rx={1} fill="#ff4757" />
          </g>

          <HouseNameplate cx={1224} y={292} label={HOUSE_MAP['post-office'].name} lit={isPostLit} />
        </g>

        {/* ================================================================
            LAYER 6: Candy-Cane Streetlamps Along the Winding Lane (6 lamps)
            ================================================================ */}
        <g aria-hidden="true">
          <CandyStreetlamp x={90} y={584} scale={0.96} />
          <CandyStreetlamp x={344} y={574} scale={0.98} />
          <CandyStreetlamp x={604} y={566} scale={0.96} />
          <CandyStreetlamp x={844} y={568} scale={0.96} />
          <CandyStreetlamp x={1100} y={574} scale={0.98} />
          <CandyStreetlamp x={1354} y={584} scale={0.96} />
        </g>

        {/* ================================================================
            LAYER 7: Foreground Layered Icing Snowdrifts & Candy Accents
            ================================================================ */}
        <g aria-hidden="true">
          {/* Left billowing foreground snowdrift */}
          <path
            className="snow-shape"
            d="M -480 622 Q -120 584 220 628 Q 520 662 840 634 Q 1160 606 1480 634 Q 1720 650 1920 620 L 1920 790 L -480 790 Z"
            fill="url(#snow-front-grad)"
          />
          {/* Scalloped royal-icing snow crest shimmer */}
          <path
            d="M -480 622 Q -120 584 220 628 Q 520 662 840 634 Q 1160 606 1480 634 Q 1720 650 1920 620"
            fill="none"
            stroke="var(--snow-icing-edge)"
            strokeWidth="4.2"
            opacity="0.72"
          />

          {/* Deeper lower-corner drifts framing the village */}
          <path
            className="snow-shape"
            d="M -480 668 Q -40 636 320 676 Q 680 714 1060 672 Q 1440 632 1920 674 L 1920 820 L -480 820 Z"
            fill="url(#snow-mid-grad)"
            opacity="0.58"
          />

          {/* Tiny frosted gumdrop candy clusters tucked in foreground snowdrifts */}
          <g transform="translate(52, 646)">
            <Gumdrop cx={0} cy={0} r={5.2} color="ruby" />
            <Gumdrop cx={11} cy={3} r={4.6} color="mint" />
            <Gumdrop cx={-9} cy={4} r={4.4} color="amber" />
          </g>
          <g transform="translate(1386, 644)">
            <Gumdrop cx={0} cy={0} r={5.2} color="mint" />
            <Gumdrop cx={10} cy={4} r={4.6} color="ruby" />
            <Gumdrop cx={-10} cy={3} r={4.5} color="plum" />
          </g>
        </g>
      </svg>
    </div>
  );
}

export default VillageScene;
