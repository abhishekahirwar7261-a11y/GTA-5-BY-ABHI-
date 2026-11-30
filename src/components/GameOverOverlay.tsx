import { RotateCcw } from 'lucide-react';
import { LossReason } from '../game/types';

interface GameOverOverlayProps {
  reason: LossReason;
  score: number;
  bestScore: number;
  tasksCompleted: number;
  onRestart: () => void;
}

export function GameOverOverlay({
  reason,
  score,
  bestScore,
  tasksCompleted,
  onRestart,
}: GameOverOverlayProps) {
  const isBusted = reason === 'BUSTED';

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-md rounded-xl border border-white/12 bg-[#111622] p-6 text-center shadow-2xl">
        <p className="text-xs font-medium tracking-wider text-slate-400">
          Run Ended · GTA 5 BY ABHI
        </p>
        <h2
          className={`font-display mt-1 text-5xl sm:text-6xl font-bold tracking-wider ${
            isBusted ? 'text-amber-400' : 'text-rose-500'
          }`}
        >
          {isBusted ? 'BUSTED' : 'WASTED'}
        </h2>
        <p className="mt-2 text-sm text-slate-300">
          {isBusted
            ? 'Leonida Police boxed you in before you could escape.'
            : 'Your health dropped to zero during the chase.'}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-3 border-y border-white/10 py-4">
          <div>
            <span className="block text-xs text-slate-400">Final Score</span>
            <span className="font-mono-num mt-0.5 block text-xl font-bold text-emerald-400">
              ${score.toLocaleString()}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Tasks Done</span>
            <span className="font-mono-num mt-0.5 block text-xl font-bold text-white">
              {tasksCompleted}
            </span>
          </div>
          <div>
            <span className="block text-xs text-slate-400">Best Score</span>
            <span className="font-mono-num mt-0.5 block text-xl font-bold text-amber-400">
              ${bestScore.toLocaleString()}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onRestart}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-6 py-3 font-display text-lg font-bold tracking-wide text-slate-950 transition-transform active:scale-95 hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="h-5 w-5" />
          Restart Game
        </button>
      </div>
    </div>
  );
}
