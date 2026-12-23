import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";

import ListTrainer from "../../components/training/ListTrainer";
import { TrainingButton, TrainingLayout, TrainingText } from "../../components/training/TrainingLayout";
import { recallDrawerMode, recallModes, resolveRecallMode, trainingHome, type RecallMode, type RecallRouteMode } from "../../config/trainingNavigation";
import { useI18n } from "../../i18n";
import { loadRecallVariant, saveRecallVariant } from "../../services/training/trainingPreferences";

function TrainerRoute({ routeMode }: { routeMode: RecallRouteMode }) {
  const { t } = useI18n();
  const router = useRouter();
  const drawerMode = recallDrawerMode(routeMode);
  const family = drawerMode === "numbers" || drawerMode === "letters" ? drawerMode : undefined;
  const [mode, setMode] = useState<RecallMode | undefined>(() =>
    routeMode === "numbers" || routeMode === "letters" ? undefined : routeMode);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (routeMode !== "numbers" && routeMode !== "letters") return;
    let active = true;
    void loadRecallVariant(routeMode).then(value => {
      if (active) setMode(value);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [routeMode, attempt]);

  if (!mode) return <TrainingLayout
    title={t(drawerMode === "numbers" ? "training.numbersTrainer" : recallModes[drawerMode])}
    onBack={() => router.navigate(trainingHome)}>
    <TrainingText>{t(error ? "training.preferencesError" : "training.loading")}</TrainingText>
    {error && <TrainingButton label={t("training.retry")} onPress={() => {
      setError(false);
      setAttempt(current => current + 1);
    }} />}
  </TrainingLayout>;

  return <ListTrainer key={mode} mode={mode} variantFamily={family} onVariantChange={async next => {
    if (!family) return;
    await saveRecallVariant(family, next);
    if (routeMode !== family) router.setParams({ mode: family });
    else setMode(next);
  }} />;
}

export default function Screen() {
  const { mode } = useLocalSearchParams();
  const resolved = resolveRecallMode(mode);
  return <TrainerRoute key={resolved} routeMode={resolved} />;
}
