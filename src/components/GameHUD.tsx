import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpFromLine,
  Bike,
  Car,
  Crosshair,
  Focus,
  Music,
  Plane,
  Radar,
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
  musicEnabled: boolean;
  phoneOpen: boolean;
  minimapRef: React.RefObject<HTMLCanvasElement | null>;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onTogglePhone: () => void;
  onToggleGun: () => void;
  onToggleScope: () => void;
  onToggleFly: () => void;
  onSpawnHeli: () => void;
  onClimbOrSit: () => void;
  onRestart: () => void;
  onJoystickMove: (x: number, y: number) => void;
  onTurnChange: (dir: number) => void;
  onBoostChange: (active: boolean) => void;
  onInteract: () => void;
  onAttack: () => void;
}

export function GameHUD({
  hud,
  muted,
  musicEnabled,
  phoneOpen,
  minimapRef,
  onToggleMute,
  onToggleMusic,
  onTogglePhone,
  onToggleGun,
  onToggleScope,
  onToggleFly,
  onSpawnHeli,
  onClimbOrSit,
  onRestart,
  onJoystickMove,
  onTurnChange,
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
    activeCategory === 'helicopter'
      ? Plane
      : activeCategory === 'bike'
      ? Bike
      : activeCategory === 'truck'
      ? Truck
      : activeCategory === 'police' || activeCategory === 'tank'
      ? Shield
      : Car;
  const rideLabel = hud.inVehicle
    ? 'Exit'
    : activeCategory === 'helicopter'
    ? 'Heli'
    : activeCategory === 'tank'
    ? 'Tank'
    : activeCategory === 'bike'
    ? 'Bike'
    : activeCategory === 'truck'
    ? 'Truck'
    : activeCategory === 'police'
    ? 'Police'
    : 'Car';

  const climbSitLabel = hud.isSitting
    ? 'Stand'
    : hud.onRoof
    ? 'Down'
    : hud.canClimbBuilding
    ? 'Climb'
    : 'Sit';

  const showAimOverlay = (hud.hasGun && !hud.inVehicle) || hud.inHelicopter || hud.inTank;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-2.5 sm:p-4">
      {/* TACTICAL GUN SCOPE & AIMING CROSSHAIR OVERLAY */}
      {showAimOverlay && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
          {hud.isScoped ? (
            <div className="relative flex h-52 w-52 sm:h-64 sm:w-64 items-center justify-center rounded-full border-2 border-emerald-400/75 shadow-[0_0_0_9999px_rgba(6,10,18,0.48)]">
              <div className="absolute inset-4 rounded-full border border-emerald-300/35" />
              <div className="absolute left-2 right-2 h-px bg-emerald-400/60" />
              <div className="absolute top-2 bottom-2 w-px bg-emerald-400/60" />
              <div
                className={`h-2.5 w-2.5 rounded-full border ${
                  hud.aimTargetLocked
                    ? 'border-rose-300 bg-rose-500 shadow-[0_0_12px_rgba(239,68,68,0.95)]'
                    : 'border-emerald-200 bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]'
                }`}
              />
              <span
                className={`absolute -bottom-6 rounded bg-[#0B0F17]/90 px-2 py-0.5 font-mono-num text-[10px] font-bold tracking-wider ${
                  hud.aimTargetLocked ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                {hud.aimTargetLocked ? 'TARGET LOCKED' : 'SCOPE 2X'}
              </span>
            </div>
          ) : (
            <div className="relative flex h-9 w-9 items-center justify-center">
              <div
                className={`h-1.5 w-1.5 rounded-full ${
                  hud.aimTargetLocked ? 'bg-rose-500' : 'bg-emerald-400'
                }`}
              />
              <div className="absolute left-0 h-0.5 w-2 bg-white/80" />
              <div className="absolute right-0 h-0.5 w-2 bg-white/80" />
              <div className="absolute top-0 h-2 w-0.5 bg-white/80" />
              <div className="absolute bottom-0 h-2 w-0.5 bg-white/80" />
            </div>
          )}
        </div>
      )}

      {/* TOP BAR: GTA V Real-World Interface */}
      <div className="flex flex-col gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#0B0F17]/92 px-3 py-2 shadow-lg">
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
                    Rifle {hud.ammo}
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

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto">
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
              onClick={onToggleMusic}
              aria-label={musicEnabled ? 'Pause background music' : 'Play background music'}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                musicEnabled && !muted
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/15 bg-slate-800/95 text-slate-400'
              }`}
            >
              <Music className="h-4 w-4" />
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

        {/* Second Row: GTA V Radar + HP/Stamina Bars + Police Sensor + District & Active Task */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            {/* Rectangular GTA 5 Radar Minimap with Integrated Health & Stamina Bars */}
            <div className="overflow-hidden rounded-lg border-2 border-slate-700 bg-[#0D131D]/95 shadow-xl w-[116px] sm:w-[158px]">
              <canvas
                ref={minimapRef}
                width={158}
                height={116}
                className="block w-[116px] h-[86px] sm:w-[158px] sm:h-[116px]"
              />
              {/* Integrated GTA V Green HP + Cyan Stamina Bar */}
              <div className="grid grid-cols-2 gap-1 border-t border-white/15 bg-[#090D14] px-1.5 py-1">
                <div className="h-2 overflow-hidden rounded-xs bg-slate-800">
                  <div className={`h-full transition-all duration-150 ${hpColor}`} style={{ width: `${hpPct}%` }} />
                </div>
                <div className="h-2 overflow-hidden rounded-xs bg-slate-800">
                  <div className="h-full bg-sky-400 transition-all duration-100" style={{ width: `${hud.stamina}%` }} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-1 px-2 py-0.5 text-[10px] text-slate-300 font-mono-num border-t border-white/10">
                <span className="text-emerald-400 font-bold shrink-0">HP {hud.hp}</span>
                <span className="truncate text-slate-300">
                  {hud.inVehicle ? hud.vehicleName : hud.districtName}
                </span>
              </div>
            </div>

            {/* Police Red-Dot Sensor Alert */}
            {hud.nearestPoliceDist !== null && hud.nearestPoliceDist <= 130 && (
              <div className="inline-flex items-center gap-1.5 self-start rounded-md border border-rose-500/50 bg-rose-950/92 px-2.5 py-1 text-[11px] font-bold text-rose-200 font-mono-num">
                <Radar className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                <span>Police Radar: {hud.nearestPoliceDist}m</span>
              </div>
            )}

            {/* Live World Activity Feed */}
            {hud.activities.length > 0 && (
              <div className="hidden sm:flex flex-col gap-1 max-w-[265px]">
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

          {/* Right Column: District Badge + Active Mission Task Banner */}
          <div className="flex flex-col items-end gap-1.5">
            <div className="rounded-md border border-white/12 bg-[#0B0F17]/88 px-2.5 py-1 text-[11px] font-medium text-slate-200">
              {hud.districtName} · {hud.timeOfDayLabel}
            </div>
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
      <div className="flex items-end justify-between gap-3 pb-1">
        {/* Left Cluster: Virtual Thumbstick + Dedicated Left / Right Controls (Walk & Fly) */}
        <div className="pointer-events-auto flex items-end gap-2 sm:gap-3">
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
            className="relative h-28 w-28 sm:h-32 sm:w-32 rounded-full border-2 border-white/25 bg-[#0B0F17]/70 touch-none select-none flex items-center justify-center shrink-0"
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

          {/* Dedicated Left & Right Steering Buttons (active for Walking, Spider-Man Flying, Driving & Helicopter) */}
          <div className="flex items-center gap-1.5 pb-1">
            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTurnChange(-1);
              }}
              onPointerUp={() => onTurnChange(0)}
              onPointerCancel={() => onTurnChange(0)}
              onLostPointerCapture={() => onTurnChange(0)}
              className="flex h-12 w-12 sm:h-13 sm:w-13 flex-col items-center justify-center rounded-xl border-2 border-white/25 bg-[#0B0F17]/88 text-white shadow-lg transition-transform active:scale-95 active:border-emerald-400 active:bg-emerald-500/25 touch-none select-none cursor-pointer"
              aria-label="Turn or Move Left"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="text-[9px] font-bold leading-none mt-0.5">Left</span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                onTurnChange(1);
              }}
              onPointerUp={() => onTurnChange(0)}
              onPointerCancel={() => onTurnChange(0)}
              onLostPointerCapture={() => onTurnChange(0)}
              className="flex h-12 w-12 sm:h-13 sm:w-13 flex-col items-center justify-center rounded-xl border-2 border-white/25 bg-[#0B0F17]/88 text-white shadow-lg transition-transform active:scale-95 active:border-emerald-400 active:bg-emerald-500/25 touch-none select-none cursor-pointer"
              aria-label="Turn or Move Right"
            >
              <ArrowRight className="h-5 w-5" />
              <span className="text-[9px] font-bold leading-none mt-0.5">Right</span>
            </button>
          </div>
        </div>

        {/* Desktop Keyboard Hint */}
        <div className="hidden xl:block rounded-lg border border-white/12 bg-[#0B0F17]/88 px-3.5 py-1.5 text-xs text-slate-200 whitespace-nowrap">
          WASD / Arrows: Move &amp; Left-Right · G: Gun · Z / Right-Click: Scope · H: Heli · Q: Fly · P: Phone (200 Tank)
        </div>

        {/* Right Action Buttons: Gun, Scope, Fly, Heli, Climb/Sit + Shoot, Ride, Boost */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <div className="flex flex-wrap justify-end gap-1.5">
            <button
              type="button"
              onClick={onToggleGun}
              className={`inline-flex h-11 items-center gap-1 rounded-full border-2 px-3 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                hud.hasGun
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/25 bg-[#111827]/95 text-slate-100 hover:border-amber-400/70'
              }`}
              aria-label="1-Click Equip Gun"
            >
              <Crosshair className="h-3.5 w-3.5 shrink-0" />
              <span>{hud.hasGun ? `Gun ${hud.ammo}` : 'Gun'}</span>
            </button>

            {(!hud.inVehicle || hud.inHelicopter || hud.inTank) && (
              <button
                type="button"
                onClick={onToggleScope}
                className={`inline-flex h-11 items-center gap-1 rounded-full border-2 px-3 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.isScoped
                    ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                    : 'border-white/25 bg-[#111827]/95 text-slate-100 hover:border-emerald-400/70'
                }`}
                aria-label="Toggle Gun Scope (Z)"
              >
                <Focus className="h-3.5 w-3.5 shrink-0" />
                <span>Scope</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSpawnHeli}
              className="inline-flex h-11 items-center gap-1 rounded-full border-2 border-emerald-400/75 bg-[#111827]/95 px-3 text-xs font-bold text-emerald-300 shadow-lg transition-transform active:scale-95 hover:bg-emerald-950 whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Spawn Helicopter (H)"
            >
              <Plane className="h-3.5 w-3.5 shrink-0" />
              <span>Heli</span>
            </button>

            {!hud.inVehicle && (
              <button
                type="button"
                onClick={onClimbOrSit}
                className={`inline-flex h-11 items-center gap-1 rounded-full border-2 px-3 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.isSitting || hud.isClimbing
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-white/25 bg-[#111827]/95 text-slate-100 hover:border-emerald-400'
                }`}
                aria-label="Climb Building or Sit Down (C)"
              >
                <ArrowUpFromLine className="h-3.5 w-3.5 shrink-0" />
                <span>{climbSitLabel}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleFly}
              className={`inline-flex h-11 items-center gap-1 rounded-full border-2 px-3 text-xs font-bold shadow-lg transition-transform active:scale-95 whitespace-nowrap shrink-0 cursor-pointer ${
                hud.isFlying
                  ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                  : 'border-rose-400/70 bg-[#1B2333]/95 text-rose-200 hover:border-cyan-400'
              }`}
              aria-label="Spider-Man Fly (Q)"
            >
              <Wind className="h-3.5 w-3.5 shrink-0" />
              <span>{hud.isFlying ? 'Land' : 'Fly'}</span>
            </button>
          </div>

          <div className="flex items-end gap-2 sm:gap-3">
            {(!hud.inVehicle || hud.inHelicopter || hud.inTank) && (
              <button
                type="button"
                onClick={onAttack}
                className={`flex h-14 w-14 sm:h-15 sm:w-15 flex-col items-center justify-center rounded-full border-2 text-[10px] font-bold transition-transform active:scale-95 cursor-pointer ${
                  hud.hasGun || hud.inHelicopter || hud.inTank
                    ? 'border-rose-400 bg-rose-500/95 text-white shadow-lg'
                    : 'border-amber-400/80 bg-[#1B2333]/95 text-amber-300 shadow-lg'
                }`}
                aria-label={hud.inTank ? 'Fire Tank Cannon' : hud.hasGun || hud.inHelicopter ? 'Shoot Gun' : 'Punch'}
              >
                {hud.hasGun || hud.inHelicopter || hud.inTank ? <Crosshair className="h-5 w-5" /> : <Swords className="h-5 w-5" />}
                <span className="mt-0.5 leading-none">{hud.inTank ? 'Cannon' : hud.hasGun || hud.inHelicopter ? 'Shoot' : 'Hit'}</span>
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
              aria-label="Boost or Helicopter Climb"
            >
              <Zap className="h-5 w-5 fill-current" />
              <span className="mt-0.5 leading-none">{hud.inHelicopter ? 'Climb' : 'Boost'}</span>
              <span className="font-mono-num text-[9px] opacity-85">{hud.stamina}%</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
