import { useCallback, useEffect, useRef } from 'react';

// Returns a debounced function with .cancel() and .flush().
export default function useDebouncedCallback(fn, delay = 1500) {
  const fnRef = useRef(fn);
  const timer = useRef(null);
  const pendingArgs = useRef(null);

  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  const cancel = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = null;
    pendingArgs.current = null;
  }, []);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
      const args = pendingArgs.current;
      pendingArgs.current = null;
      if (args) return fnRef.current(...args);
    }
  }, []);

  const debounced = useCallback(
    (...args) => {
      pendingArgs.current = args;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        timer.current = null;
        const a = pendingArgs.current;
        pendingArgs.current = null;
        if (a) fnRef.current(...a);
      }, delay);
    },
    [delay]
  );

  // Clear timer on unmount (flush is handled by the caller).
  useEffect(() => () => clearTimeout(timer.current), []);

  debounced.cancel = cancel;
  debounced.flush = flush;
  return debounced;
}
