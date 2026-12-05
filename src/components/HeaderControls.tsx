import { useRef, type KeyboardEvent, type ReactNode } from 'react';
import type { WeatherMode } from '../types';
import './HeaderControls.css';

export interface HeaderControlsProps {
  weatherMode: WeatherMode;
  onWeatherChange: (mode: WeatherMode) => void;
  muted: boolean;
  onToggleMute: () => void;
  gameActive: boolean;
  onToggleGame: () => void;
  litCount: number;
  totalHouses: number;
}

interface WeatherOption {
  mode: WeatherMode;
  label: string;
  icon: ReactNode;
}

const WEATHER_OPTIONS: WeatherOption[] = [
  {
    mode: 'day',
    label: 'Day',
    icon: (
      <svg
        className="weather-toggle__icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="10" cy="10" r="3.6" />
        <path d="M10 2.2v2.1M10 15.7v2.1M2.2 10h2.1M15.7 10h2.1M4.5 4.5l1.5 1.5M14 14l1.5 1.5M15.5 4.5L14 6M6 14l-1.5 1.5" />
      </svg>
    ),
  },
  {
    mode: 'night',
    label: 'Cozy Night',
    icon: (
      <svg
        className="weather-toggle__icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15.9 12.6A6.5 6.5 0 0 1 7.4 4.1a6.6 6.6 0 1 0 8.5 8.5Z" />
        <path d="M14.8 4.2v2.4M13.6 5.4H16" />
      </svg>
    ),
  },
  {
    mode: 'blizzard',
    label: 'Blizzard',
    icon: (
      <svg
        className="weather-toggle__icon"
        viewBox="0 0 20 20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M10 2.6v14.8M3.6 6.3l12.8 7.4M16.4 6.3L3.6 13.7" />
        <path d="M8.3 4.3 10 5.8l1.7-1.5M8.3 15.7 10 14.2l1.7 1.5" />
      </svg>
    ),
  },
];

export function HeaderControls({
  weatherMode,
  onWeatherChange,
  muted,
  onToggleMute,
  gameActive,
  onToggleGame,
  litCount,
  totalHouses,
}: HeaderControlsProps) {
  const weatherBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleWeatherKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIndex = (index + 1) % WEATHER_OPTIONS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (index - 1 + WEATHER_OPTIONS.length) % WEATHER_OPTIONS.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = WEATHER_OPTIONS.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const targetOption = WEATHER_OPTIONS[nextIndex];
      onWeatherChange(targetOption.mode);
      weatherBtnRefs.current[nextIndex]?.focus();
    }
  };

  const allLit = totalHouses > 0 && litCount >= totalHouses;
  const noneLit = litCount <= 0;

  return (
    <header className="header-controls">
      <div className="header-bar">
        <div className="header-brand">
          <div className="header-brand-main">
            <svg
              className="header-emblem"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M12 2.75L3.75 9.8V20a1.25 1.25 0 0 0 1.25 1.25h14A1.25 1.25 0 0 0 20.25 20V9.8L12 2.75Z"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinejoin="round"
              />
              <path
                d="M9.75 21.25v-5a2.25 2.25 0 0 1 4.5 0v5"
                stroke="currentColor"
                strokeWidth="1.65"
                strokeLinecap="round"
              />
              <circle cx="12" cy="9.75" r="1.4" fill="currentColor" />
            </svg>
            <h1 className="header-title">Gingerbread Village</h1>
          </div>

          <span
            className={`header-lit-pill${allLit ? ' is-all-lit' : ''}${
              noneLit ? ' is-none-lit' : ''
            }`}
            aria-live="polite"
          >
            <span className="header-lit-dot" aria-hidden="true" />
            <span>
              {litCount}/{totalHouses} lit
            </span>
          </span>
        </div>

        <div className="weather-toggle" role="group" aria-label="Weather theme">
          {WEATHER_OPTIONS.map((option, index) => {
            const isActive = weatherMode === option.mode;
            return (
              <button
                key={option.mode}
                ref={(el) => {
                  weatherBtnRefs.current[index] = el;
                }}
                type="button"
                className={`weather-toggle__btn${isActive ? ' is-active' : ''}`}
                aria-pressed={isActive}
                onClick={() => onWeatherChange(option.mode)}
                onKeyDown={(e) => handleWeatherKeyDown(e, index)}
              >
                {option.icon}
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>

        <div className="header-utility">
          <button
            type="button"
            className={`mute-btn${muted ? ' is-muted' : ''}`}
            onClick={onToggleMute}
            aria-pressed={muted}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute sound' : 'Mute sound'}
          >
            {muted ? (
              <svg
                className="mute-btn__icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9.5 4.5 5.8 7.6H3.2a.8.8 0 0 0-.8.8v3.2a.8.8 0 0 0 .8.8h2.6l3.7 3.1V4.5Z" />
                <path d="m13.2 7.8 4.4 4.4M17.6 7.8l-4.4 4.4" />
              </svg>
            ) : (
              <svg
                className="mute-btn__icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9.5 4.5 5.8 7.6H3.2a.8.8 0 0 0-.8.8v3.2a.8.8 0 0 0 .8.8h2.6l3.7 3.1V4.5Z" />
                <path d="M12.9 7.3a4 4 0 0 1 0 5.4M15.3 5a7.2 7.2 0 0 1 0 10" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className={`game-cta-btn${gameActive ? ' is-active' : ''}`}
            onClick={onToggleGame}
            aria-pressed={gameActive}
          >
            {gameActive ? (
              <svg
                className="game-cta-btn__icon"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5.5 5.5 14.5 14.5M14.5 5.5 5.5 14.5" />
              </svg>
            ) : (
              <svg
                className="game-cta-btn__icon"
                viewBox="0 0 20 20"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M10 2.2 11.7 7.1 16.6 8.8 11.7 10.5 10 15.4 8.3 10.5 3.4 8.8 8.3 7.1 10 2.2Z" />
                <circle cx="15.7" cy="4.3" r="1.2" />
                <circle cx="4.7" cy="14.9" r="1" />
              </svg>
            )}
            <span>{gameActive ? 'Exit Mini-Game' : 'Light Up the Village'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default HeaderControls;
