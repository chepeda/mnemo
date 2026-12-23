import { useRouter } from "expo-router";

import { listTrainerRoute, survivalDestinations, survivalHome, trainingHome } from "../../config/trainingNavigation";
import { useI18n } from "../../i18n";
import { TrainingButton, TrainingLayout, TrainingText } from "./TrainingLayout";

export default function TrainingPage({ section }: { section: "overview" | "survival" }) {
  const { t } = useI18n();
  const router = useRouter();
  const survival = section === "survival";
  return (
    <TrainingLayout title={t(survival ? "training.survival" : "navigation.mode3")}
      onBack={survival ? () => router.navigate(trainingHome) : undefined}>
      <TrainingText>{t(survival ? "training.survivalIntro" : "training.intro")}</TrainingText>
      {survival ? survivalDestinations.map(item =>
        <TrainingButton key={item.route} label={t(item.title)} onPress={() => router.navigate(item.route)} />) : <>
        <TrainingButton label={t("training.generalTrainer")} onPress={() => router.navigate(listTrainerRoute)} />
        <TrainingButton label={t("training.survival")} onPress={() => router.navigate(survivalHome)} />
      </>}
    </TrainingLayout>
  );
}
