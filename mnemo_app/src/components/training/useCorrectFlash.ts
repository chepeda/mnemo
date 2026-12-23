import { useCallback, useEffect, useRef, useState } from "react";

export function useCorrectFlash() {
  const [value, setValue] = useState<string | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFlashing = () => timeout.current !== null;

  const clear = useCallback(() => {
    if (timeout.current !== null) clearTimeout(timeout.current);
    timeout.current = null;
  }, []);
  useEffect(() => clear, [clear]);

  const cancelFlash = useCallback(() => {
    clear();
    setValue(null);
  }, [clear]);

  const flash = (answer: string, onDone: () => void) => {
    setValue(answer);
    timeout.current = setTimeout(() => {
      timeout.current = null;
      setValue(null);
      onDone();
    }, 260);
  };

  return { value, flash, isFlashing, cancelFlash };
}
