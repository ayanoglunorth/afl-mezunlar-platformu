'use client';

import { useState, useEffect } from 'react';
import { CalendarBlank, Flag, FlagCheckered } from '@phosphor-icons/react';

const START_DATE = new Date('2026-07-29T00:00:00+03:00');
const END_DATE = new Date('2026-08-10T23:59:00+03:00');
const TOTAL_PREFERENCE_MS = END_DATE.getTime() - START_DATE.getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function YksTimeline({ layout = 'default' }: { layout?: 'default' | 'stacked' }) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>({ days: 0, hours: 0, minutes: 0, seconds: 0 });
  const [phase, setPhase] = useState<'upcoming' | 'active' | 'ended'>('upcoming');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      let target = START_DATE;
      let currentPhase: 'upcoming' | 'active' | 'ended' = 'upcoming';

      if (now >= END_DATE) {
        currentPhase = 'ended';
        target = END_DATE;
      } else if (now >= START_DATE) {
        currentPhase = 'active';
        target = END_DATE;
      }

      setPhase(currentPhase);

      if (currentPhase === 'ended') return { days: 0, hours: 0, minutes: 0, seconds: 0 };

      const difference = target.getTime() - now.getTime();
      return {
        days: Math.floor(difference / (1000 * 60 * 60 * 24)),
        hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
        minutes: Math.floor((difference / 1000 / 60) % 60),
        seconds: Math.floor((difference / 1000) % 60)
      };
    };

    const mountTimer = window.setTimeout(() => {
      setMounted(true);
      setTimeLeft(calculateTimeLeft());
    }, 0);

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft());
    }, 1000);

    return () => {
      window.clearTimeout(mountTimer);
      clearInterval(timer);
    };
  }, []);

  if (!mounted) return null; // Avoid hydration mismatch

  // Keep the timeline bar proportional to the real elapsed time in the preference window.
  const now = new Date();
  let progress = 0;

  if (phase === 'active') {
    const elapsedPreferenceMs = now.getTime() - START_DATE.getTime();
    progress = Math.min(100, Math.max(0, (elapsedPreferenceMs / TOTAL_PREFERENCE_MS) * 100));
  } else if (phase === 'ended') {
    progress = 100;
  }

  return (
    <div className={`w-full h-full max-w-5xl mx-auto ${layout === 'stacked' ? '' : 'px-6 py-16'}`}>
      <div className={`flex flex-col h-full ${layout === 'stacked' ? 'justify-center' : 'md:flex-row'} items-center gap-10 bg-white border border-surface-200/80 rounded-[2rem] p-8 sm:p-12 shadow-xl shadow-surface-900/5 backdrop-blur-sm relative overflow-hidden`}>

        {/* Decorative background element */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-brand-50 rounded-full blur-3xl opacity-60 pointer-events-none"></div>

        {/* Countdown Section */}
        <div className={`flex-1 w-full text-center ${layout === 'stacked' ? '' : 'md:text-left'} relative z-10`}>
          <div className="inline-flex items-center gap-2 rounded-full border border-surface-200 px-3 py-1.5 shadow-sm bg-surface-50 text-brand-700 mb-6">
            <CalendarBlank weight="fill" className="text-brand-500 w-3.5 h-3.5" />
            <span className="text-[10px] font-bold tracking-widest uppercase">2026 YKS Tercih Dönemi</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-semibold text-surface-900 leading-tight mb-3">
            {phase === 'upcoming' && 'Tercih Sürecinin Başlamasına'}
            {phase === 'active' && 'Tercih Sürecinin Bitmesine'}
            {phase === 'ended' && 'Tercih Süreci Sona Erdi'}
          </h2>

          <p className={`text-surface-500 text-sm md:text-base max-w-md mx-auto ${layout === 'stacked' ? '' : 'md:mx-0'} mb-8`}>
            Hayalindeki üniversiteye giden yolda en önemli dönemeç. Mentörlerinden destek almayı unutma.
          </p>

          {phase !== 'ended' && (
            <div className={`flex items-center justify-center ${layout === 'stacked' ? '' : 'md:justify-start'} gap-4 sm:gap-6`}>
              <TimeUnit value={timeLeft.days} label="GÜN" />
              <div className="text-2xl font-light text-surface-300 pb-6">:</div>
              <TimeUnit value={timeLeft.hours} label="SAAT" />
              <div className="text-2xl font-light text-surface-300 pb-6">:</div>
              <TimeUnit value={timeLeft.minutes} label="DAKİKA" />
              <div className="hidden sm:block text-2xl font-light text-surface-300 pb-6">:</div>
              <div className="hidden sm:block"><TimeUnit value={timeLeft.seconds} label="SANİYE" /></div>
            </div>
          )}
        </div>

        {/* Timeline Visual Section */}
        <div className="flex-1 w-full relative z-10">
          <div className="relative pt-6 pb-2">
            {/* Background Line */}
            <div className="absolute top-1/2 left-0 w-full h-1.5 bg-surface-100 rounded-full -translate-y-1/2"></div>

            {/* Active Progress Line */}
            <div
              className="absolute top-1/2 left-0 h-1.5 bg-brand-500 rounded-full -translate-y-1/2 transition-all duration-1000 ease-in-out"
              style={{ width: `${progress}%` }}
            ></div>

            <div className="relative flex justify-between">

              {/* Start Point */}
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm z-10 transition-colors ${phase === 'upcoming' ? 'bg-surface-200 text-surface-500' : 'bg-brand-500 text-white'}`}>
                  <Flag weight="bold" className="w-4 h-4" />
                </div>
                <div className="text-center mt-4">
                  <div className="text-sm font-bold text-surface-900">29 Tem</div>
                  <div className="text-xs text-surface-500 font-medium">Başlangıç</div>
                </div>
              </div>

              {/* End Point */}
              <div className="flex flex-col items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 border-white shadow-sm z-10 transition-colors ${phase === 'ended' ? 'bg-brand-500 text-white' : phase === 'active' ? 'bg-white border-brand-200 text-brand-500 shadow-brand-500/20' : 'bg-white border-surface-200 text-surface-400'}`}>
                  <FlagCheckered weight="bold" className="w-4 h-4" />
                </div>
                <div className="text-center mt-4">
                  <div className="text-sm font-bold text-surface-900">10 Ağu</div>
                  <div className="text-xs text-surface-500 font-medium">Bitiş</div>
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

function TimeUnit({ value, label }: { value: number, label: string }) {
  return (
    <div className="flex flex-col items-center min-w-[70px]">
      <div className="w-16 h-16 sm:w-20 sm:h-20 bg-surface-50 rounded-2xl border border-surface-200/60 flex items-center justify-center shadow-sm relative overflow-hidden">
        <div className="absolute top-0 w-full h-1/2 bg-white/40"></div>
        <span className="text-3xl sm:text-4xl font-bold text-surface-900 z-10 tabular-nums tracking-tighter">
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="text-[10px] font-bold text-surface-500 mt-3 tracking-widest uppercase">{label}</span>
    </div>
  );
}
