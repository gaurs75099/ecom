import { useCallback, useEffect, useState } from 'react';

export function useCountdown() {
  const [seconds, setSeconds] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    if (!active) {
      return undefined;
    }

    const timer = setInterval(() => {
      setSeconds((prev) => {
        if (prev <= 1) {
          setActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [active]);

  const start = useCallback((initialSeconds) => {
    const next = Math.max(0, Number(initialSeconds) || 0);
    setSeconds(next);
    setActive(next > 0);
  }, []);

  const reset = useCallback(() => {
    setSeconds(0);
    setActive(false);
  }, []);

  return { seconds, start, reset };
}
