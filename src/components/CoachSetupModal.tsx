import { useState, type FormEvent } from 'react';
import { GraduationCap, X } from 'lucide-react';
import {
  COACH_TIERS,
  TIME_CONTROLS,
  type CoachTier,
  type CoachTierId,
} from '../chess/types';

interface CoachSetupModalProps {
  open: boolean;
  initialTierId?: CoachTierId;
  onClose: () => void;
  onStartCoachMatch: (config: {
    tier: CoachTier;
    side: 'w' | 'b' | 'random';
    timeControlId: string;
  }) => void;
}

export function CoachSetupModal({
  open,
  initialTierId = 'intermediate',
  onClose,
  onStartCoachMatch,
}: CoachSetupModalProps) {
  const [tierId, setTierId] = useState<CoachTierId>(initialTierId);
  const [side, setSide] = useState<'w' | 'b' | 'random'>('w');
  const [timeControlId, setTimeControlId] = useState('untimed');

  if (!open) return null;

  const selectedTier =
    COACH_TIERS.find((t) => t.id === tierId) || COACH_TIERS[1];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onStartCoachMatch({
      tier: selectedTier,
      side,
      timeControlId,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="coach-setup-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg bg-white dark:bg-[#131317] border border-zinc-200 dark:border-[#282832] rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-[#22222A] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F97316]/15 border border-[#F97316]/40 flex items-center justify-center">
              <GraduationCap className="w-4 h-4 text-[#F97316]" />
            </div>
            <div>
              <h2
                id="coach-setup-title"
                className="font-display text-lg font-bold text-zinc-900 dark:text-white"
              >
                Set Up Your Coach
              </h2>
              <p className="text-[11px] text-zinc-500 dark:text-[#8E8E98]">
                Live move feedback, helpful hints, takebacks, and those all-important “aha!” moments.
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close Coach Setup"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:text-[#8E8E98] dark:hover:text-white dark:hover:bg-[#1E1E26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-zinc-700 dark:text-[#D4D4D8]">
              Choose Your Level
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COACH_TIERS.map((tier) => {
                const active = tier.id === tierId;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setTierId(tier.id)}
                    className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#F97316]/15 border-[#F97316] text-zinc-950 dark:text-white'
                        : 'bg-zinc-50 border-zinc-200 text-zinc-700 hover:border-zinc-300 dark:bg-[#18181E] dark:border-[#26262E] dark:text-[#A1A1AA] dark:hover:text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-zinc-900 dark:text-white">
                        {tier.name}
                      </span>
                      <span className="font-mono text-xs font-bold text-[#EA580C] dark:text-[#FB923C] tabular-nums">
                        {tier.rating}
                      </span>
                    </div>
                    <div className="text-[11px] font-medium text-zinc-500 dark:text-[#8E8E98] mt-0.5">
                      {tier.subtitle}
                    </div>
                    <p className="text-[11px] text-zinc-600 dark:text-[#A1A1AA] mt-1.5 leading-snug">
                      {tier.guidanceNote}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-zinc-600 dark:text-[#A1A1AA]">
                Choose Your Side
              </span>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 border border-zinc-200 dark:bg-[#18181E] dark:border-[#26262E]">
                {(
                  [
                    { id: 'w', label: 'White' },
                    { id: 'random', label: 'Random' },
                    { id: 'b', label: 'Black' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSide(opt.id)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      side === opt.id
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-[#282832] dark:text-white'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-[#8E8E98] dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="coach-tc"
                className="block text-xs font-semibold text-zinc-600 dark:text-[#A1A1AA]"
              >
                Pick a Time Control
              </label>
              <select
                id="coach-tc"
                value={timeControlId}
                onChange={(e) => setTimeControlId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-zinc-100 border border-zinc-200 text-xs text-zinc-900 dark:bg-[#18181E] dark:border-[#26262E] dark:text-white focus:outline-none focus:border-[#F97316]"
              >
                {TIME_CONTROLS.map((tc) => (
                  <option key={tc.id} value={tc.id}>
                    {tc.label} ({tc.category})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-zinc-200 dark:border-[#22222A] bg-zinc-50 dark:bg-[#101014] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-[#A1A1AA] dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#F97316] text-black text-xs font-bold hover:bg-[#FB923C] transition-colors cursor-pointer"
          >
            Start Coaching
          </button>
        </div>
      </form>
    </div>
  );
}
