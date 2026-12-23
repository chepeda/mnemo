import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { BackHandler, Platform } from "react-native";

import { loadTrainingPreferences, saveTrainingPreferences, type TrainingPreferencesByMode } from "../../services/training/trainingPreferences";

export function useTrainingPreferences<M extends keyof TrainingPreferencesByMode>(mode: M) {
  type Value = TrainingPreferencesByMode[M];
  const [prefs, setPrefs] = useState<Value>();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  useFocusEffect(useCallback(() => {
    let active = true;
    setStatus("loading");
    void loadTrainingPreferences(mode).then(value => {
      if (!active) return;
      setPrefs(value);
      setStatus("ready");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [mode, attempt]));
  const save = async (value: Value) => {
    await saveTrainingPreferences(mode, value);
    setPrefs(value);
  };
  return { prefs, status, save, retry: () => setAttempt(n => n + 1) };
}

export function useSettingsBack(open: boolean, close: () => void) {
  useFocusEffect(useCallback(() => {
    if (!open || Platform.OS !== "android") return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => subscription.remove();
  }, [open, close]));
}
