import { useState, useEffect } from 'react';

export interface Countdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
  formatted: string;
}

export function computeCountdown(targetDate: string): Countdown {
  const diff = new Date(targetDate).getTime() - Date.now();

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true, formatted: 'Predictions locked' };
  }

  const days    = Math.floor(diff / 86_400_000);
  const hours   = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);

  const formatted =
    days > 0  ? `${days}d ${hours}h` :
    hours > 0 ? `${hours}h ${minutes}m` :
                `${minutes}m ${seconds}s`;

  return { days, hours, minutes, seconds, expired: false, formatted };
}

export function useCountdown(targetDate: string): Countdown {
  const [state, setState] = useState(() => computeCountdown(targetDate));

  useEffect(() => {
    if (state.expired) return;
    const id = setInterval(() => setState(computeCountdown(targetDate)), 1_000);
    return () => clearInterval(id);
  }, [targetDate, state.expired]);

  return state;
}
