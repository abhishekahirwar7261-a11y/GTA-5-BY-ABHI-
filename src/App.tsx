import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHUD } from './components/GameHUD';
import { GameOverOverlay } from './components/GameOverOverlay';
import { PhoneModal } from './components/PhoneModal';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine3D } from './game/engine3d';
import { sound } from './game/sound';
import { GameState, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  playerName: 'Abhi',
  score: 0,
  bestScore: 0,
  tasksCompleted: 0,
  kills: 0,
  wantedLevel: 1,
  hp: 1000,
  maxHp: 1000,
  stamina: 100,
  hasGun: false,
  ammo: 0,
  isScoped: false,
  aimTargetLocked: false,
  isFlying: false,
  isSitting: false,
  isClimbing: false,
  onRoof: false,
  canClimbBuilding: false,
  inVehicle: false,
  inHelicopter: false,
  inTank: false,
  vehicleName: null,
  vehicleCategory: null,
  canEnterVehicle: false,
  nearbyVehicleName: null,
  nearbyVehicleCategory: null,
  nearestPoliceDist: null,
  districtName: 'Los Santos USA',
  repMultiplier: 1,
  bustedProgress: 0,
  activeTask: null,
  activities: [],
  timeOfDayLabel: 'Day',
  lossReason: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine3D | null>(null);

  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);

  const keysRef = useRef<Set<string>>(new Set());
  const stickRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const turnRef = useRef<number>(0);
  const touchBoostRef = useRef(false);
  const interactQueuedRef = useRef(false);
  const attackQueuedRef = useRef(false);
  const gameStateRef = useRef<GameState>('TITLE_MENU');
  gameStateRef.current = gameState;

  const startGame = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (engine) {
      engine.reset();
      setHud(engine.getHudSnapshot());
    }
    keysRef.current.clear();
    stickRef.current = { x: 0, y: 0 };
    turnRef.current = 0;
    touchBoostRef.current = false;
    interactQueuedRef.current = false;
    attackQueuedRef.current = false;
    setPhoneOpen(false);
    setGameState('PLAYING');
  }, []);

  const restartGame = useCallback(() => {
    startGame();
  }, [startGame]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      return next;
    });
  }, []);

  const toggleMusic = useCallback(() => {
    sound.unlock();
    setMusicEnabled((prev) => {
      const next = !prev;
      sound.setMusicEnabled(next);
      return next;
    });
  }, []);

  const togglePhone = useCallback(() => {
    sound.unlock();
    setPhoneOpen((prev) => !prev);
  }, []);

  const handleDialCode = useCallback((code: string) => {
    const engine = engineRef.current;
    if (!engine) return { ok: false, message: 'Engine loading...' };
    const res = engine.dialPhoneCode(code);
    setHud(engine.getHudSnapshot());
    return res;
  }, []);

  const handleJoystickMove = useCallback((x: number, y: number) => {
    stickRef.current = { x, y };
  }, []);

  const handleTurnChange = useCallback((dir: number) => {
    turnRef.current = dir;
  }, []);

  const handleBoostChange = useCallback((active: boolean) => {
    touchBoostRef.current = active;
  }, []);

  const handleInteract = useCallback(() => {
    interactQueuedRef.current = true;
  }, []);

  const handleAttack = useCallback(() => {
    attackQueuedRef.current = true;
  }, []);

  const handleToggleGun = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleGun();
    setHud(engine.getHudSnapshot());
  }, []);

  const handleToggleScope = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleScope();
    setHud(engine.getHudSnapshot());
  }, []);

  const handleToggleFly = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleFly();
    setHud(engine.getHudSnapshot());
  }, []);

  const handleSpawnHeli = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.spawnHelicopter();
    setHud(engine.getHudSnapshot());
  }, []);

  const handleClimbOrSit = useCallback(() => {
    sound.unlock();
    const engine = engineRef.current;
    if (!engine) return;
    engine.toggleClimbOrSit();
    setHud(engine.getHudSnapshot());
  }, []);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }

      if (gameStateRef.current !== 'PLAYING') {
        if (code === 'Enter' || code === 'Space') {
          startGame();
        }
        return;
      }

      if ((code === 'KeyE' || code === 'KeyF') && !e.repeat) {
        interactQueuedRef.current = true;
      }
      if (code === 'Space' && !e.repeat) {
        attackQueuedRef.current = true;
      }
      if ((code === 'KeyG' || code === 'Digit1') && !e.repeat) {
        handleToggleGun();
        return;
      }
      if (code === 'KeyZ' && !e.repeat) {
        handleToggleScope();
        return;
      }
      if (code === 'KeyQ' && !e.repeat) {
        handleToggleFly();
        return;
      }
      if (code === 'KeyH' && !e.repeat) {
        handleSpawnHeli();
        return;
      }
      if (code === 'KeyC' && !e.repeat) {
        handleClimbOrSit();
        return;
      }
      if (code === 'KeyP' && !e.repeat) {
        setPhoneOpen((prev) => !prev);
        return;
      }
      if (code === 'KeyR' && !e.repeat) {
        restartGame();
        return;
      }

      keysRef.current.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const onBlur = () => {
      keysRef.current.clear();
      turnRef.current = 0;
      touchBoostRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [handleClimbOrSit, handleSpawnHeli, handleToggleFly, handleToggleGun, handleToggleScope, restartGame, startGame]);

  // Mount isolated Three.js WebGL Engine once
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const engine = new GameEngine3D(mount, () => setContextLost(true));
    engineRef.current = engine;
    setHud(engine.getHudSnapshot());

    const onResize = () => {
      engine.resize(mount.clientWidth || window.innerWidth, mount.clientHeight || window.innerHeight);
    };
    window.addEventListener('resize', onResize);

    let lastTime = performance.now();
    let hudTimer = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const playing = gameStateRef.current === 'PLAYING';
      const keys = keysRef.current;
      let kx = 0;
      let ky = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) kx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) kx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) ky -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) ky += 1;

      const sx = stickRef.current.x;
      const sy = stickRef.current.y;
      const moveX = Math.abs(sx) > 0.05 ? sx : kx;
      const moveY = Math.abs(sy) > 0.05 ? sy : ky;
      const turnX = turnRef.current;
      const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') || touchBoostRef.current;
      const interactPressed = interactQueuedRef.current;
      const attackPressed = attackQueuedRef.current;
      interactQueuedRef.current = false;
      attackQueuedRef.current = false;

      engine.update(
        dt,
        { moveX, moveY, turnX, boost, interactPressed, attackPressed },
        playing,
      );

      if (playing) {
        if (engine.lossReason) {
          setHud(engine.getHudSnapshot());
          setPhoneOpen(false);
          setGameState('GAME_OVER');
        } else {
          hudTimer += dt;
          if (hudTimer >= 0.09) {
            hudTimer = 0;
            setHud(engine.getHudSnapshot());
          }
        }
      }

      engine.renderFrame();

      const miniCanvas = minimapRef.current;
      if (miniCanvas && playing) {
        const miniCtx = miniCanvas.getContext('2d');
        if (miniCtx) {
          engine.renderMinimap(miniCtx, miniCanvas.width, miniCanvas.height);
        }
      }

      engine.scheduleNextFrame(tick);
    };

    engine.scheduleNextFrame(tick);

    return () => {
      window.removeEventListener('resize', onResize);
      sound.stopMusic();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0B0F17] select-none">
      {/* Isolated Three.js WebGL Mount */}
      <div
        ref={mountRef}
        onMouseDown={(e) => {
          if (gameState === 'PLAYING' && e.button === 0 && !phoneOpen) {
            attackQueuedRef.current = true;
          }
        }}
        onContextMenu={(e) => {
          if (gameState === 'PLAYING' && !phoneOpen) {
            e.preventDefault();
            handleToggleScope();
          }
        }}
        className="h-full w-full"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B0F17] p-6 text-center">
          <div className="max-w-sm rounded-xl border border-white/15 bg-[#111622] p-6">
            <h2 className="font-display text-2xl font-bold text-amber-400">3D Graphics Paused</h2>
            <p className="mt-2 text-sm text-slate-300">
              Your browser reset the 3D WebGL context. Tap below to reload the city.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-emerald-500 px-5 py-2.5 font-display font-bold text-slate-950 cursor-pointer"
            >
              Reload 3D City
            </button>
          </div>
        </div>
      )}

      {gameState === 'PLAYING' && (
        <GameHUD
          hud={hud}
          muted={muted}
          musicEnabled={musicEnabled}
          phoneOpen={phoneOpen}
          minimapRef={minimapRef}
          onToggleMute={toggleMute}
          onToggleMusic={toggleMusic}
          onTogglePhone={togglePhone}
          onToggleGun={handleToggleGun}
          onToggleScope={handleToggleScope}
          onToggleFly={handleToggleFly}
          onSpawnHeli={handleSpawnHeli}
          onClimbOrSit={handleClimbOrSit}
          onRestart={restartGame}
          onJoystickMove={handleJoystickMove}
          onTurnChange={handleTurnChange}
          onBoostChange={handleBoostChange}
          onInteract={handleInteract}
          onAttack={handleAttack}
        />
      )}

      {gameState === 'PLAYING' && phoneOpen && (
        <PhoneModal onDial={handleDialCode} onClose={() => setPhoneOpen(false)} />
      )}

      {gameState === 'TITLE_MENU' && (
        <TitleOverlay bestScore={hud.bestScore} onStart={startGame} />
      )}

      {gameState === 'GAME_OVER' && (
        <GameOverOverlay
          reason={hud.lossReason}
          score={hud.score}
          bestScore={hud.bestScore}
          tasksCompleted={hud.tasksCompleted}
          onRestart={restartGame}
        />
      )}
    </main>
  );
}
