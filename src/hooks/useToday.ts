import { useEffect, useState } from 'react';
import { todayKey } from '@/lib/date';
import { useSettings } from '@/store/store';

/** The user's current day key (honours rollover hour). Re-evaluates every minute and on focus. */
export function useToday() {
  const { dayRolloverHour } = useSettings();
  const [today, setToday] = useState(() => todayKey(dayRolloverHour));
  useEffect(() => {
    const tick = () => setToday(todayKey(dayRolloverHour));
    tick();
    const id = window.setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [dayRolloverHour]);
  return today;
}
