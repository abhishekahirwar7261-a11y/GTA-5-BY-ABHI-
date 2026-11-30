import { useState } from 'react';
import { Bike, Car, Crosshair, Delete, PhoneCall, Plane, Shield, ShieldAlert, Sparkles, Truck, X } from 'lucide-react';
import { sound } from '../game/sound';

interface PhoneModalProps {
  onDial: (code: string) => { ok: boolean; message: string };
  onClose: () => void;
}

const QUICK_CODES = [
  { code: '10', label: 'Bike', icon: Bike },
  { code: '110', label: 'Car', icon: Car },
  { code: '200', label: 'Tank', icon: Shield },
  { code: '500', label: 'Gun', icon: Crosshair },
  { code: '777', label: 'Heli', icon: Plane },
  { code: '1000', label: 'Truck', icon: Truck },
  { code: '911', label: 'Police', icon: ShieldAlert },
  { code: '100', label: 'Heal', icon: Sparkles },
];

export function PhoneModal({ onDial, onClose }: PhoneModalProps) {
  const [digits, setDigits] = useState('');
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const pressDigit = (d: string) => {
    sound.playPhoneBeep(620 + Number(d || 5) * 35);
    setDigits((prev) => (prev.length >= 6 ? prev : prev + d));
  };

  const handleCall = (overrideCode?: string) => {
    const code = overrideCode ?? digits;
    if (!code) return;
    const res = onDial(code);
    setStatus({ ok: res.ok, text: res.message });
    if (res.ok) {
      setDigits('');
    }
  };

  return (
    <div className="pointer-events-auto fixed bottom-20 right-3 sm:right-6 z-40 w-[268px] rounded-2xl border-2 border-slate-700 bg-[#0B101B]/96 p-3.5 shadow-2xl">
      {/* Phone Top Bezel */}
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <span className="font-display text-sm font-bold tracking-wide text-emerald-400">
          PHONE BY ABHI
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Phone"
          className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Screen Display */}
      <div className="mt-2.5 rounded-lg border border-white/10 bg-[#131B2B] px-3 py-2 text-right">
        <div className="font-mono-num text-xl font-bold tracking-widest text-white min-h-[28px]">
          {digits || 'DIAL CODE'}
        </div>
        <div
          className={`mt-0.5 text-[11px] leading-tight min-h-[16px] ${
            status ? (status.ok ? 'text-emerald-400' : 'text-amber-400') : 'text-slate-400'
          }`}
        >
          {status ? status.text : '10 Bike · 110 Car · 200 Tank · 500 Gun'}
        </div>
      </div>

      {/* Quick Dial Grid */}
      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {QUICK_CODES.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => handleCall(item.code)}
              className="flex flex-col items-center justify-center rounded-lg border border-white/10 bg-[#172033] py-1.5 text-[11px] font-semibold text-slate-100 hover:border-emerald-400/60 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Icon className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono-num text-[10px] text-emerald-400">{item.code}</span>
              <span className="leading-none">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Numeric Keypad */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => pressDigit(d)}
            className="h-9 rounded-lg bg-slate-800/90 font-mono-num text-sm font-bold text-white hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setDigits((prev) => prev.slice(0, -1))}
          aria-label="Backspace"
          className="flex h-9 items-center justify-center rounded-lg bg-slate-800/90 text-slate-300 hover:bg-slate-700 cursor-pointer"
        >
          <Delete className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => pressDigit('0')}
          className="h-9 rounded-lg bg-slate-800/90 font-mono-num text-sm font-bold text-white hover:bg-slate-700 active:scale-95 transition-transform cursor-pointer"
        >
          0
        </button>
        <button
          type="button"
          onClick={() => handleCall()}
          aria-label="Call code"
          className="flex h-9 items-center justify-center rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 active:scale-95 transition-transform cursor-pointer"
        >
          <PhoneCall className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
