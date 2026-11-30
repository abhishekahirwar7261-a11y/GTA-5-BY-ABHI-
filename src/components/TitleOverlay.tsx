import { useState } from 'react';
import { Check, Link2, Play } from 'lucide-react';

interface TitleOverlayProps {
  bestScore: number;
  onStart: () => void;
}

export function TitleOverlay({ bestScore, onStart }: TitleOverlayProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyLink = () => {
    const url = window.location.href;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#090D14]/88 p-4">
      <div className="w-full max-w-2xl overflow-hidden rounded-xl border border-white/15 bg-[#111622] shadow-2xl">
        {/* Hero Cover Art */}
        <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-gradient-to-br from-amber-600/30 via-rose-500/20 to-slate-900">
          {!imgFailed ? (
            <img
              src="/src/assets/images/gta5_abhi_cover_1796022772226.jpg"
              alt="GTA 5 BY ABHI key art showing street protagonist beside a yellow muscle car on a palm-lined boulevard"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover object-center"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#F59E0B]/30 via-[#FB7185]/25 to-[#0F172A]">
              <span className="font-display text-3xl font-bold tracking-wider text-amber-400">
                LOS SANTOS × LEONIDA 3D
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111622] via-[#111622]/45 to-transparent" />
          <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium tracking-wider text-amber-300">
                3D Open City · Los Santos × Leonida
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-none mt-1">
                GTA 5 <span className="text-emerald-400">BY ABHI</span>
              </h1>
            </div>
            {bestScore > 0 && (
              <div className="text-right shrink-0">
                <span className="block text-[11px] text-slate-300">Best Score</span>
                <span className="font-mono-num text-xl font-bold text-emerald-400">
                  ${bestScore.toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Rules & Phone Dial Codes */}
        <div className="p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
            <div className="rounded-lg border border-white/8 bg-[#161D2B] p-3.5">
              <h2 className="font-display text-base font-semibold tracking-wide text-emerald-400">
                Real-World Global City &amp; Actions
              </h2>
              <p className="mt-1 text-slate-300 leading-relaxed text-xs sm:text-sm">
                Explore <strong className="text-white">India Gate, Burj Dubai, CN Tower, Kremlin &amp; USA</strong> with a River, Bridges, Market, Park &amp; School! Solid buildings (climb roofs with C), fly Helicopters (H), aim with Gun Scope (Z), and track Police Red Dots on Radar!
              </p>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#161D2B] p-3.5">
              <h2 className="font-display text-base font-semibold tracking-wide text-amber-400">
                Phone by Abhi (Press P)
              </h2>
              <p className="mt-1 text-slate-300 leading-relaxed text-xs sm:text-sm font-mono-num">
                <strong className="text-white">10</strong> Bike · <strong className="text-white">110</strong> Car · <strong className="text-white">200</strong> Tank · <strong className="text-white">500</strong> Gun · <strong className="text-white">777</strong> Heli · <strong className="text-white">1000</strong> Truck · <strong className="text-white">911</strong> Police
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-300">
            <div className="space-y-1">
              <div>
                <span className="font-semibold text-white">Laptop:</span> WASD / Arrows move · G gun · Z / Right-Click scope · H heli · C climb/sit · Q fly · E ride · Space shoot · P phone
              </div>
              <div>
                <span className="font-semibold text-white">Mobile:</span> Stick + Left/Right turn buttons (walk &amp; fly) · Gun, Scope, Heli, Climb/Sit, Fly, Shoot, Ride &amp; Boost
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-[#161D2B] px-4 py-3 text-xs font-semibold text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Link2 className="h-4 w-4" />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>

              <button
                type="button"
                onClick={onStart}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-display text-lg font-bold tracking-wide text-slate-950 transition-transform active:scale-95 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" />
                Start Game
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
