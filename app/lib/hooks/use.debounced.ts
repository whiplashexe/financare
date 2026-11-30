import { useEffect, useState } from 'react';

export const useDebounced = <T>({ value, delay = 300 }: { value: T; delay?: number }) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
};
