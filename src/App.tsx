import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AtmosphereLayer } from './components/AtmosphereLayer';
import { HeaderControls } from './components/HeaderControls';
import { MiniGameOverlay } from './components/MiniGameOverlay';
import { VillageScene } from './components/VillageScene';
import { VillagerNote } from './components/VillagerNote';
import { HOUSES, INITIAL_LIT_STATE, type HouseId, type WeatherMode } from './types';
import {
  playHouseChime,
  playTreatCatchSound,
  playVictoryFanfare,
} from './utils/audio';

const SHIMMER_DURATION_MS = 1650;

function createAllUnlitState(): Record<HouseId, boolean> {
  const next = {} as Record<HouseId, boolean>;
  for (const house of HOUSES) {
    next[house.id] = false;
  }
  return next;
}

export default function App() {
  const [weatherMode, setWeatherMode] = useState<WeatherMode>('night');
  const [litHouses, setLitHouses] = useState<Record<HouseId, boolean>>(INITIAL_LIT_STATE);
  const [selectedHouse, setSelectedHouse] = useState<HouseId | null>(null);
  const [recentlyLitHouse, setRecentlyLitHouse] = useState<HouseId | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [gameActive, setGameActive] = useState<boolean>(false);

  const shimmerTimerRef = useRef<number | null>(null);

  const clearShimmerTimer = useCallback(() => {
    if (shimmerTimerRef.current !== null) {
      window.clearTimeout(shimmerTimerRef.current);
      shimmerTimerRef.current = null;
    }
  }, []);

  const triggerHouseShimmer = useCallback(
    (houseId: HouseId) => {
      clearShimmerTimer();
      setRecentlyLitHouse(houseId);
      shimmerTimerRef.current = window.setTimeout(() => {
        setRecentlyLitHouse(null);
        shimmerTimerRef.current = null;
      }, SHIMMER_DURATION_MS);
    },
    [clearShimmerTimer]
  );

  useEffect(() => {
    return () => {
      clearShimmerTimer();
    };
  }, [clearShimmerTimer]);

  const houseMap = useMemo(() => {
    const map = new Map(HOUSES.map((house) => [house.id, house]));
    return map;
  }, []);

  const litCount = useMemo(
    () => Object.values(litHouses).filter(Boolean).length,
    [litHouses]
  );

  const selectedHouseMeta = useMemo(
    () => (selectedHouse ? houseMap.get(selectedHouse) ?? null : null),
    [houseMap, selectedHouse]
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => !prev);
  }, []);

  const handleToggleGame = useCallback(() => {
    setGameActive((prev) => {
      const next = !prev;
      if (next) {
        setSelectedHouse(null);
      }
      return next;
    });
  }, []);

  const handleCloseGame = useCallback(() => {
    setGameActive(false);
  }, []);

  const handleHouseClick = useCallback(
    (houseId: HouseId) => {
      if (gameActive) {
        return;
      }

      const house = houseMap.get(houseId);
      if (!house) {
        return;
      }

      const isCurrentlyLit = Boolean(litHouses[houseId]);
      const isCurrentlySelected = selectedHouse === houseId;

      if (!isCurrentlyLit) {
        setLitHouses((prev) => ({ ...prev, [houseId]: true }));
        triggerHouseShimmer(houseId);
        playHouseChime(house.chimeIndex, true, muted);
        setSelectedHouse(houseId);
        return;
      }

      if (!isCurrentlySelected) {
        setSelectedHouse(houseId);
        playHouseChime(house.chimeIndex, true, muted);
        return;
      }

      setLitHouses((prev) => ({ ...prev, [houseId]: false }));
      if (recentlyLitHouse === houseId) {
        clearShimmerTimer();
        setRecentlyLitHouse(null);
      }
      playHouseChime(house.chimeIndex, false, muted);
    },
    [
      clearShimmerTimer,
      gameActive,
      houseMap,
      litHouses,
      muted,
      recentlyLitHouse,
      selectedHouse,
      triggerHouseShimmer,
    ]
  );

  const handleToggleHouseLight = useCallback(
    (houseId: HouseId) => {
      const house = houseMap.get(houseId);
      if (!house) {
        return;
      }

      const nextLit = !litHouses[houseId];
      setLitHouses((prev) => ({ ...prev, [houseId]: nextLit }));

      if (nextLit) {
        triggerHouseShimmer(houseId);
      } else if (recentlyLitHouse === houseId) {
        clearShimmerTimer();
        setRecentlyLitHouse(null);
      }

      playHouseChime(house.chimeIndex, nextLit, muted);
    },
    [clearShimmerTimer, houseMap, litHouses, muted, recentlyLitHouse, triggerHouseShimmer]
  );

  const handleCloseNote = useCallback(() => {
    setSelectedHouse(null);
  }, []);

  const handleResetVillageForGame = useCallback(() => {
    clearShimmerTimer();
    setRecentlyLitHouse(null);
    setLitHouses(createAllUnlitState());
  }, [clearShimmerTimer]);

  const handleLightHouseForGame = useCallback(
    (houseId: HouseId) => {
      setLitHouses((prev) => ({ ...prev, [houseId]: true }));
      triggerHouseShimmer(houseId);
    },
    [triggerHouseShimmer]
  );

  const handleCatchSound = useCallback(
    (combo: number) => {
      playTreatCatchSound(combo, muted);
    },
    [muted]
  );

  const handleHouseLitSound = useCallback(
    (chimeIndex: number) => {
      playHouseChime(chimeIndex, true, muted);
    },
    [muted]
  );

  const handleVictorySound = useCallback(() => {
    playVictoryFanfare(muted);
  }, [muted]);

  return (
    <div
      className="app-shell"
      data-weather={weatherMode}
      data-note-open={selectedHouse ? 'true' : 'false'}
    >
      <AtmosphereLayer weatherMode={weatherMode} />

      <HeaderControls
        weatherMode={weatherMode}
        onWeatherChange={setWeatherMode}
        muted={muted}
        onToggleMute={handleToggleMute}
        gameActive={gameActive}
        onToggleGame={handleToggleGame}
        litCount={litCount}
        totalHouses={HOUSES.length}
      />

      <main className="village-stage">
        <VillageScene
          weatherMode={weatherMode}
          litHouses={litHouses}
          selectedHouse={selectedHouse}
          recentlyLitHouse={recentlyLitHouse}
          gameActive={gameActive}
          onHouseClick={handleHouseClick}
        />
      </main>

      <VillagerNote
        house={selectedHouseMeta}
        isLit={selectedHouse ? Boolean(litHouses[selectedHouse]) : false}
        onToggleLight={handleToggleHouseLight}
        onClose={handleCloseNote}
      />

      {!selectedHouse && !gameActive && (
        <div className="scene-hint" role="status">
          Click any gingerbread house to light its windows &amp; read a villager note
        </div>
      )}

      <MiniGameOverlay
        active={gameActive}
        litHouses={litHouses}
        onLightHouse={handleLightHouseForGame}
        onResetVillageForGame={handleResetVillageForGame}
        onClose={handleCloseGame}
        onCatchSound={handleCatchSound}
        onHouseLitSound={handleHouseLitSound}
        onVictorySound={handleVictorySound}
      />
    </div>
  );
}
