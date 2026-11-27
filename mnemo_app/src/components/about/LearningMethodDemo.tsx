import { useState } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { useHelp } from "../../context/HelpContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

type ExampleSymbol = "lighthouse" | "elephant" | "rocket";
type LearningStep = 0 | 1 | 2;

type SymbolOption = {
  id: ExampleSymbol;
  label: TranslationKey;
  scene: TranslationKey;
};

const SYMBOL_OPTIONS: readonly SymbolOption[] = [
  {
    id: "lighthouse",
    label: "about.method.symbolLighthouse",
    scene: "about.method.sceneLighthouse",
  },
  {
    id: "elephant",
    label: "about.method.symbolElephant",
    scene: "about.method.sceneElephant",
  },
  {
    id: "rocket",
    label: "about.method.symbolRocket",
    scene: "about.method.sceneRocket",
  },
];

const QUIZ_CHOICES = [4, 7, 9] as const;
const CORRECT_ANSWER = 7;

/** Lokale, rein illustrative Lernuebung: keine API-Aufrufe und kein Speichern. */
export default function LearningMethodDemo() {
  const { t } = useI18n();
  const palette = useThemePalette();
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const { isHelpMode } = useHelp();
  const [step, setStep] = useState<LearningStep>(0);
  const [symbolId, setSymbolId] = useState<ExampleSymbol | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const selected = SYMBOL_OPTIONS.find(option => option.id === symbolId);

  const restart = () => {
    setStep(0);
    setSymbolId(null);
    setAnswer(null);
  };

  const next = () => {
    if (step === 0 && selected) {
      setStep(1);
    } else if (step === 1) {
      setAnswer(null);
      setStep(2);
    }
  };

  const goBack = () => {
    if (step === 2) {
      setAnswer(null);
      setStep(1);
    } else if (step === 1) {
      setStep(0);
    }
  };

  const isCorrect = answer === CORRECT_ANSWER;

  return (
    <View style={[styles.demo, compact && styles.demoCompact, { backgroundColor: palette.card, borderColor: palette.border }]}>
      <Text style={[styles.overline, { color: palette.textMuted }]}>
        {t("about.method.demoOverline")}
      </Text>
      <Text style={[styles.heading, { color: palette.text }]}>
        {t("about.method.demoTitle")}
      </Text>
      <Text style={[styles.description, { color: palette.textMuted }]}>
        {t("about.method.demoIntro")}
      </Text>

      <View style={styles.progress} accessibilityLabel={t("about.method.progressLabel")}>
        {([
          "about.method.stepChoose",
          "about.method.stepImagine",
          "about.method.stepRecall",
        ] as const).map((label, index) => (
          <View
            key={label}
            style={[
              styles.progressItem,
              {
                backgroundColor: step === index ? palette.action : palette.mutedSurface,
                borderColor: step === index ? palette.action : palette.border,
              },
            ]}
          >
            <Text style={[styles.progressText, { color: step === index ? palette.actionText : palette.text }]}>
              {index + 1}. {t(label)}
            </Text>
          </View>
        ))}
      </View>

      {step === 0 && (
        <View style={styles.stepContent}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t("about.method.chooseTitle")}
          </Text>
          <View style={[styles.numberBox, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}>
            <Text style={[styles.numberHint, { color: palette.textMuted }]}>
              {t("about.method.abstractNumber")}
            </Text>
            <Text style={[styles.number, { color: palette.text }]}>7</Text>
          </View>
          <Text style={[styles.helper, { color: palette.textMuted }]}>
            {t("about.method.choosePrompt")}
          </Text>
          <View style={styles.choices}>
            {SYMBOL_OPTIONS.map(option => {
              const active = option.id === symbolId;
              return (
                <Pressable
                  key={option.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active, disabled: isHelpMode }}
                  accessibilityLabel={t(option.label)}
                  disabled={isHelpMode}
                  onPress={() => setSymbolId(option.id)}
                  style={[
                    styles.choice,
                    {
                      backgroundColor: active ? palette.action : palette.panel,
                      borderColor: active ? palette.action : palette.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.choiceText, { color: active ? palette.actionText : palette.text }]}>
                    {t(option.label)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {step === 1 && selected && (
        <View style={styles.stepContent}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t("about.method.imagineTitle")}
          </Text>
          <View style={[styles.association, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}>
            <Text style={[styles.associationNumber, { color: palette.text }]}>7</Text>
            <Text style={[styles.associationArrow, { color: palette.textMuted }]}>→</Text>
            <Text style={[styles.associationSymbol, { color: palette.text }]}>{t(selected.label)}</Text>
          </View>
          <Text style={[styles.scene, { color: palette.text }]}>{t(selected.scene)}</Text>
          <Text style={[styles.helper, { color: palette.textMuted }]}>
            {t("about.method.imagineTip")}
          </Text>
        </View>
      )}

      {step === 2 && selected && (
        <View style={styles.stepContent}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t("about.method.recallTitle")}
          </Text>
          <View style={[styles.recallPrompt, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}>
            <Text style={[styles.recallCaption, { color: palette.textMuted }]}>
              {t("about.method.recallCue")}
            </Text>
            <Text style={[styles.recallSymbol, { color: palette.text }]}>{t(selected.label)}</Text>
          </View>
          <Text style={[styles.helper, { color: palette.textMuted }]}>
            {t("about.method.recallPrompt")}
          </Text>
          <View style={styles.choices}>
            {QUIZ_CHOICES.map(value => {
              const chosen = answer === value;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: chosen, disabled: isHelpMode || answer !== null }}
                  accessibilityLabel={String(value)}
                  disabled={isHelpMode || answer !== null}
                  onPress={() => setAnswer(value)}
                  style={[
                    styles.quizChoice,
                    {
                      backgroundColor: chosen ? palette.action : palette.panel,
                      borderColor: chosen ? palette.action : palette.borderStrong,
                    },
                  ]}
                >
                  <Text style={[styles.quizNumber, { color: chosen ? palette.actionText : palette.text }]}>{value}</Text>
                </Pressable>
              );
            })}
          </View>
          {answer !== null && (
            <View
              accessibilityLiveRegion="polite"
              style={[styles.feedback, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}
            >
              <Text style={[styles.feedbackHeading, { color: palette.text }]}>
                {isCorrect ? t("about.method.correct") : t("about.method.incorrect")}
              </Text>
              <Text style={[styles.helper, { color: palette.textMuted }]}>
                {t("about.method.feedbackTip")}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.footer}>
        {step > 0 && (
          <Pressable
            accessibilityRole="button"
            disabled={isHelpMode}
            accessibilityState={{ disabled: isHelpMode }}
            onPress={goBack}
            style={[styles.secondaryButton, { borderColor: palette.borderStrong }]}
          >
            <Text style={[styles.buttonText, { color: palette.text }]}>{t("about.method.back")}</Text>
          </Pressable>
        )}
        {step < 2 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: isHelpMode || (step === 0 && !selected) }}
            disabled={isHelpMode || (step === 0 && !selected)}
            onPress={next}
            style={[
              styles.primaryButton,
              { backgroundColor: isHelpMode || (step === 0 && !selected) ? palette.mutedSurface : palette.action },
            ]}
          >
            <Text style={[styles.buttonText, { color: isHelpMode || (step === 0 && !selected) ? palette.textMuted : palette.actionText }]}>
              {step === 0 ? t("about.method.toScene") : t("about.method.toRecall")}
            </Text>
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            disabled={isHelpMode}
            accessibilityState={{ disabled: isHelpMode }}
            onPress={restart}
            style={[styles.primaryButton, { backgroundColor: palette.action }]}
          >
            <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("about.method.tryAgain")}</Text>
          </Pressable>
        )}
      </View>
      <Text style={[styles.disclaimer, { color: palette.textMuted }]}>
        {t("about.method.demoDisclaimer")}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  demo: { borderRadius: 18, borderWidth: 1, padding: 22, gap: 13 },
  demoCompact: { padding: 14, gap: 11 },
  overline: { ...typography.overline, letterSpacing: 1.2 },
  heading: { ...typography.sectionTitle },
  description: { ...typography.body },
  progress: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 7 },
  progressItem: { paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderRadius: 100 },
  progressText: { ...typography.captionStrong },
  stepContent: { gap: 14, marginTop: 10 },
  sectionTitle: { ...typography.subheading },
  numberBox: { borderWidth: 1, borderRadius: 14, padding: 17, alignItems: "center", gap: 4 },
  numberHint: { ...typography.caption },
  number: { ...typography.display, fontSize: 52, lineHeight: 66 },
  helper: { ...typography.body },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  choice: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 17, paddingVertical: 14, minWidth: 112, alignItems: "center" },
  choiceText: { ...typography.bodyStrong },
  association: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 15, padding: 18, borderRadius: 14, borderWidth: 1 },
  associationNumber: { ...typography.display },
  associationArrow: { ...typography.pageTitle },
  associationSymbol: { ...typography.sectionTitle },
  scene: { ...typography.body, lineHeight: 26 },
  recallPrompt: { padding: 22, borderWidth: 1, borderRadius: 14, alignItems: "center", gap: 7 },
  recallCaption: { ...typography.caption },
  recallSymbol: { ...typography.sectionTitle },
  quizChoice: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 26, paddingVertical: 13, minWidth: 80, alignItems: "center" },
  quizNumber: { ...typography.monoLarge },
  feedback: { borderWidth: 1, borderRadius: 12, padding: 15, gap: 7 },
  feedbackHeading: { ...typography.bodyStrong },
  footer: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 7 },
  primaryButton: { paddingHorizontal: 18, paddingVertical: 13, borderRadius: 12, alignItems: "center", justifyContent: "center", minHeight: 44 },
  secondaryButton: { paddingHorizontal: 18, paddingVertical: 13, borderRadius: 12, borderWidth: 1, alignItems: "center", justifyContent: "center", minHeight: 44 },
  buttonText: { ...typography.button },
  disclaimer: { ...typography.caption, marginTop: 2 },
});
