import { useFocusEffect, usePreventRemove } from "expo-router";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type RefObject } from "react";
import { Modal, BackHandler, Keyboard, Platform, ScrollView, StyleSheet, View } from "react-native";

import { useI18n } from "../../i18n";
import { useThemePalette } from "../../theme/useThemeStyles";
import { TrainingButton, TrainingText, trainingStyles } from "./TrainingLayout";

type ExitRequest = (navigate?: () => void) => void;
export const TrainingExitGuardContext = createContext<RefObject<ExitRequest | null> | null>(null);

export function useTrainingExit(active: boolean, discard: () => void) {
  const { t } = useI18n();
  const palette = useThemePalette();
  const drawerGuard = useContext(TrainingExitGuardContext);
  const [pending, setPending] = useState<(() => void) | null>(null);
  const approved = useRef<(() => void) | null>(null);
  const request = useCallback((navigate?: () => void) => {
    if (!active || approved.current) return;
    if (Platform.OS !== "web") Keyboard.dismiss();
    let consumed = false;
    setPending(previous => previous ?? (() => {
      if (consumed) return;
      consumed = true;
      discard();
      // Let the inactive screen unregister its removal guard first.
      if (typeof navigate === "function") approved.current = navigate;
    }));
  }, [active, discard]);
  usePreventRemove(active, () => request());
  useFocusEffect(useCallback(() => {
    if (!active || !drawerGuard) return;
    drawerGuard.current = request;
    return () => { if (drawerGuard.current === request) drawerGuard.current = null; };
  }, [active, drawerGuard, request]));

  useEffect(() => {
    if (active || !approved.current) return;
    const navigate = approved.current;
    approved.current = null;
    navigate();
  }, [active]);

  const dismiss = useCallback(() => setPending(null), []);
  useFocusEffect(useCallback(() => {
    if (!pending || Platform.OS !== "android") return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => { dismiss(); return true; });
    return () => back.remove();
  }, [pending, dismiss]));

  const content =
    <ScrollView contentContainerStyle={styles.backdrop}>
      <View accessibilityViewIsModal style={[styles.dialog, trainingStyles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <TrainingText>{t("training.exitConfirm")}</TrainingText>
        <View style={trainingStyles.row}>
          <TrainingButton label={t("training.cancelExit")} onPress={() => setPending(null)} />
          <TrainingButton label={t("training.leave")} onPress={() => { setPending(null); pending?.(); }} />
        </View>
      </View>
    </ScrollView>;
  // Use an in-screen overlay on native so opening confirmation does not move
  // window focus and signal a Survival background interruption.
  const dialog = !pending ? null : Platform.OS === "web"
    ? <Modal visible transparent onRequestClose={dismiss}>{content}</Modal>
    : <View style={styles.overlay}>{content}</View>;
  return { request: () => request(), dialog, open: pending !== null, dismiss };
}

const styles = StyleSheet.create({
  overlay: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, zIndex: 20 },
  backdrop: { flexGrow: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", padding: 16 },
  dialog: { width: "100%", maxWidth: 420, alignSelf: "center" },
});
