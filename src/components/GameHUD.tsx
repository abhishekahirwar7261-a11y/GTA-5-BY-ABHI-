import React, { useRef, useState } from 'react';
import {
  Bike,
  Car,
  Crosshair,
  RotateCcw,
  Shield,
  Smartphone,
  Star,
  Swords,
  Truck,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import { HudSnapshot } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  phoneOpen: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onToggleMute: () => void;
  onTogglePhone: () => void;
  onToggleGun: () => void;
  onToggleFly: () => void;
  onRestart: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onBoostChange: (active: boolean) => void;
  onInteract: () => void;
  onAttack: () => void;
}

export function GameHUD({
  hud,
  muted,
  phoneOpen,
  minimapRef,
  onToggleMute,
  onTogglePhone,
  onToggleGun,
  onToggleFly,
  onRestart,
  onJoystickMove,
  onBoostChange,
  onInteract,
  onAttack,
}: GameHUDProps) {
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });
  const stickBaseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);

  const hpPct = Math.max(0, Math.min(100, (hud.hp / hud.maxHp) * 100));
  const hpColor = hpPct > 55 ? 'bg-emerald-500' : hpPct > 25 ? 'bg-amber-500' : 'bg-rose-500';

  const updateStickFromPointer = (clientX: number, clientY: number) => {
    const el = stickBaseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 2 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky, active: true });
    onJoystickMove(kx / maxR, ky / maxR);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onJoystickMove(0, 0);
  };

  const activeCategory = hud.inVehicle ? hud.vehicleCategory : hud.nearbyVehicleCategory;
  const RideIcon =
    activeCategory === 'bike'
      ? Bike
      : activeCategory === 'truck'
      ? Truck
      : activeCategory === 'police'
      ? Shield
      : Car;
  const rideLabel = hud.inVehicle
    ? 'Exit'
    : activeCategory === 'bike'
    ? 'Bike'
    : activeCategory === 'truck'
    ? 'Truck'
    : activeCategory === 'police'
    ? 'Police'
    : 'Car';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* TOP BAR */}
      <div className="flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0B0F17]/92 px-3 py-2 shadow-lg">
          {/* Brand + Score + Kills + Ammo */}
          <div className="flex items-center gap-3 sm:gap-4">
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
              GTA 5 <span className="text-emerald-400">BY ABHI</span>
            </span>
            <div className="h-5 w-px bg-white/15 hidden sm:block" />
            <div className="flex items-baseline gap-2 text-xs sm:text-sm">
              <span className="font-mono-num text-lg sm:text-2xl font-bold text-emerald-400">
                ${hud.score.toLocaleString()}
              </span>
              <span className="text-slate-400 hidden sm:inline">·</span>
              <span className="text-slate-200 font-medium hidden sm:inline font-mono-num">
                Tasks {hud.tasksCompleted}
              </span>
              <span className="text-slate-400 hidden md:inline">·</span>
              <span className="text-rose-300 font-medium hidden md:inline font-mono-num">
                KO {hud.kills}
              </span>
              {hud.hasGun && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-num font-bold text-amber-300">
                    Gun {hud.ammo}
                  </span>
                </>
              )}
              {hud.repMultiplier > 1 && (
                <>
                  <span className="text-slate-400">·</span>
                  <span className="font-mono-num font-bold text-sky-400">
                    {hud.repMultiplier}x
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right HUD: Stars, HP, Phone, Mute, Restart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto">
            <div
              className="flex items-center gap-0.5"
              aria-label={`Wanted level ${hud.wantedLevel} of 5`}
            >
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 transition-colors ${
                    star <= hud.wantedLevel
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-600'
                  }`}
                />
              ))}
            </div>

            <div className="flex items-center gap-1.5 min-w-[96px] sm:min-w-[124px]">
              <span className="font-mono-num text-[11px] font-bold text-slate-200 whitespace-nowrap">
                HP {hud.hp}
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-sm bg-slate-800 border border-white/10">
                <div
                  className={`h-full transition-all duration-150 ${hpColor}`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onTogglePhone}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                phoneOpen
                  ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                  : 'border-white/15 bg-slate-800/95 text-slate-100 hover:bg-slate-700'
              }`}
              aria-label="Open Phone by Abhi"
            >
              <Smartphone className="h-4 w-4" />
              <span className="hidden sm:inline">Phone</span>
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-slate-800/95 text-slate-200 hover:bg-slate-700 hover:text-white transition-colors shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart</span>
            </button>
          </div>
        </div>

        {/* Second Row: Minimap + Live City Activity & Active Task */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="overflow-hidden rounded-lg border border-white/20 bg-[#0D131D]/95 shadow-lg w-[104px] sm:w-[140px]">
              <canvas
                ref={minimapRef}
                width={140}
                height={110}
                className="block w-[104px] h-[82px] sm:w-[140px] sm:h-[110px]"
              />
              <div className="flex items-center justify-between gap-1.5 border-t border-white/10 px-2 py-0.5 text-[10px] text-slate-300 font-mono-num">
                <span className="text-emerald-400 font-bold shrink-0">{hud.playerName}</span>
                <span className="truncate">
                  {hud.inVehicle ? hud.vehicleName : hud.timeOfDayLabel}
                </span>
              </div>
            </div>

            {/* Live World Activity Feed */}
            {hud.activities.length > 0 && (
              <div className="hidden sm:flex flex-col gap-1 max-w-[260px]">
                {hud.activities.slice(0, 2).map((act) => (
                  <div
                    key={act.id}
                    className={`rounded-md border border-white/10 bg-[#0B0F17]/88 px-2.5 py-1 text-[11px] leading-snug ${
                      act.tone === 'cash'
                        ? 'text-emerald-300'
                        : act.tone === 'warn'
                        ? 'text-amber-300'
                        : 'text-slate-200'
                    }`}
                  >
                    {act.text}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Mission Task Banner */}
          {hud.activeTask && (
            <div className="max-w-md rounded-lg border border-amber-400/35 bg-[#0B0F17]/90 px-3.5 py-2 shadow-lg text-right">
              <div className="flex items-center justify-end gap-2 text-xs font-mono-num text-amber-400 font-bold">
                <span>{hud.activeTask.distanceMeters}m</span>
                <span aria-hidden="true">·</span>
                <span>{hud.activeTask.timeLeft}s</span>
              </div>
              <div className="font-display text-base sm:text-lg font-bold tracking-wide text-white leading-tight">
                {hud.activeTask.title}
              </div>
              <p className="mt-0.5 hidden sm:block text-xs text-slate-300">
                {hud.activeTask.callout}
              </p>
            </div>
          )}
        </div>

        {/* Busted Warning */}
        {hud.bustedProgress > 0.08 && (
          <div className="mx-auto w-full max-w-xs rounded-lg border border-rose-500/70 bg-rose-950/95 px-3 py-1.5 text-center shadow-lg">
            <div className="flex items-center justify-between text-xs font-bold text-rose-200">
              <span>BUSTED RISK — MOVE AWAY!</span>
              <span className="font-mono-num">{Math.round(hud.bustedProgress * 100)}%</span>
            </div>
            <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-black/50">
              <div
                className="h-full bg-rose-500 transition-all duration-75"
                style={{ width: `${Math.min(100, hud.bustedProgress * 100)}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS */}
      <div className="flex items-end justify-between gap-4 pb-1">
        {/* Virtual Thumbstick */}
        <div
          ref={stickBaseRef}
          onPointerDown={(e) => {
            pointerIdRef.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            updateStickFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              updateStickFromPointer(e.clientX, e.clientY);
            }
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current === e.pointerId) {
              resetStick();
            }
          }}
          onPointerCancel={resetStick}
          className="pointer-events-auto relative h-28 w-28 sm:h-32 sm:w-32 rounded-full border-2 border-white/25 bg-[#0B0F17]/70 touch-none select-none flex items-center justify-center"
          aria-label="Movement joystick"
        >
          <div className="pointer-events-none absolute inset-3 rounded-full border border-white/10" />
          <div
            className={`h-12 w-12 rounded-full border border-white/40 shadow-md transition-colors ${
              knob.active ? 'bg-emerald-400/95' : 'bg-white/25'
            }`}
            style={{
              transform: `translate(${knob.x}px, ${knob.y}px)`,
            }}
          />
        </div>

        {/* Desktop Keyboard Hint */}
        <div className="hidden lg:block rounded-lg border border-white/12 bg-[#0B0F17]/88 px-3.5 py-1.5 text-xs text-slate-200">
          WASD: Move · G: 1-Click Gun · Q: Spider-Man Fly · E: Ride · Space: Shoot/Hit · Shift: Boost · P: Phone
        </div>

        {/* Right Action Buttons: 1-Click Gun & Spider-Man Fly + Shoot/Punch, Ride & Boost */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleGun}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full border-2 px-3.5 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                hud.hasGun
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/25 bg-[#111827]/95 text-slate-100 hover:border-amber-400/70'
              }`}
              aria-label={hud.hasGun ? 'Holster or Reload Gun' : '1-Click Equip Gun'}
            >
              <Crosshair className="h-4 w-4 shrink-0" />
              <span>{hud.hasGun ? `Gun ${hud.ammo}` : 'Gun'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleFly}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full border-2 px-3.5 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                hud.isFlying
                  ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                  : 'border-rose-400/70 bg-[#1B2333]/95 text-rose-200 hover:border-cyan-400'
              }`}
              aria-label={hud.isFlying ? 'Land from Spider-Man Flight' : 'Spider-Man Web-Swing Fly'}
            >
              <Wind className="h-4 w-4 shrink-0" />
              <span>{hud.isFlying ? 'Land' : 'Fly'}</span>
            </button>
          </div>

          <div className="flex items-end gap-2 sm:gap-3">
            {!hud.inVehicle && (
              <button
                type="button"
                onClick={onAttack}
                className={`flex h-14 w-14 sm:h-15 sm:w-15 flex-col items-center justify-center rounded-full border-2 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                  hud.hasGun
                    ? 'border-rose-400 bg-rose-500/95 text-white shadow-lg'
                    : 'border-amber-400/80 bg-[#1B2333]/95 text-amber-300 shadow-lg'
                }`}
                aria-label={hud.hasGun ? 'Shoot Gun' : 'Punch'}
              >
                {hud.hasGun ? <Crosshair className="h-5 w-5" /> : <Swords className="h-5 w-5" />}
                <span className="mt-0.5 leading-none">{hud.hasGun ? 'Shoot' : 'Hit'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onInteract}
              disabled={!hud.inVehicle && !hud.canEnterVehicle}
              className={`flex h-14 w-14 sm:h-16 sm:w-16 flex-col items-center justify-center rounded-full border-2 text-[11px] font-bold transition-transform active:scale-95 cursor-pointer ${
                hud.inVehicle
                  ? 'border-amber-400 bg-amber-500/95 text-slate-950 shadow-lg'
                  : hud.canEnterVehicle
                  ? 'border-emerald-400 bg-emerald-500/95 text-slate-950 shadow-lg'
                  : 'border-white/15 bg-[#0B0F17]/75 text-slate-400 opacity-75'
              }`}
              aria-label={hud.inVehicle ? 'Exit Vehicle' : `Enter ${rideLabel}`}
            >
              <RideIcon className="h-5 w-5" />
              <span className="mt-0.5 leading-none">{rideLabel}</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onBoostChange(true);
              }}
              onPointerUp={() => onBoostChange(false)}
              onPointerCancel={() => onBoostChange(false)}
              className="flex h-16 w-16 sm:h-18 sm:w-18 flex-col items-center justify-center rounded-full border-2 border-sky-400/80 bg-sky-500/90 text-slate-950 font-bold text-xs shadow-lg transition-transform active:scale-95 touch-none select-none cursor-pointer"
              aria-label="Boost"
            >
              <Zap className="h-5 w-5 fill-current" />
              <span className="mt-0.5 leading-none">Boost</span>
              <span className="font-mono-num text-[9px] opacity-85">{hud.stamina}%</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
