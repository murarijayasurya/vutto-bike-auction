import { useState, useEffect } from 'react';

export default function CountdownTimer({ endsAt, onEnd, className = '' }) {
  const [display, setDisplay] = useState('');
  const [urgent,  setUrgent]  = useState(false);

  useEffect(() => {
    const tick = () => {
      const diff = new Date(endsAt) - Date.now();
      if (diff <= 0) {
        setDisplay('Ended');
        onEnd?.();
        return;
      }
      const h = Math.floor(diff / 3_600_000);
      const m = Math.floor((diff % 3_600_000) / 60_000);
      const s = Math.floor((diff % 60_000) / 1000);
      setUrgent(diff < 5 * 60_000);
      setDisplay(h > 0 ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  return (
    <span className={`font-mono font-bold tabular-nums ${
      urgent ? 'text-red-500 animate-pulse' : 'text-emerald-600'
    } ${className}`}>
      {display}
    </span>
  );
}
