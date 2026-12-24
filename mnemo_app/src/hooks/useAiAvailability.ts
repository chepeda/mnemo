import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Platform } from "react-native";
import { requestAiAvailability } from "../services/mnemonicApi";

export function useAiAvailability() {
  const [available, setAvailable] = useState<boolean | null>(null);
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let revision = 0;
    const refresh = () => {
      const current = ++revision;
      setAvailable(null);
      void requestAiAvailability().then(value => {
        if (revision === current) setAvailable(value);
      });
    };
    const reset = () => { revision++; setAvailable(false); };
    refresh();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") refresh();
      else reset();
    });
    if (Platform.OS === "web") {
      window.addEventListener("online", refresh);
      window.addEventListener("offline", reset);
    }
    return () => {
      revision++;
      subscription.remove();
      if (Platform.OS === "web") {
        window.removeEventListener("online", refresh);
        window.removeEventListener("offline", reset);
      }
    };
  }, [attempt]));
  return { available, retry: () => setAttempt(n => n + 1) };
}
