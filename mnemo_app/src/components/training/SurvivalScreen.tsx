import { regularMajorPosition } from "../../utils/numericPositions";
import { useFocusEffect, useIsFocused, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { AppState, Modal, Platform, ScrollView, Text, TextInput, View } from "react-native";

import { survivalHome } from "../../config/trainingNavigation";
import { useAppSettings } from "../../context/AppSettingsContext";
import { useI18n } from "../../i18n";
import { difficultyAt, difficultyProfiles, survivalConfigurationKey } from "../../services/training/difficultyProfiles";
import { initializeMajorDefaultsOnce } from "../../services/majorDefaultInitialization";
import { editAccount, formatAccount, sequenceHint, firstDifference, generateSequence, type ClassicSystem, type SurvivalSequence } from "../../services/training/sequenceGenerator";
import { confirmIncorrect, editRecall, survivalTotals, countSurvivalHint, advanceDeadline, createRun, enterRecall, interruptMemorization, startRound, submitRecall, type SurvivalRun } from "../../services/training/survivalEngine";
import { trainingNow } from "../../services/training/trainingClock";
import { hasSeenPasswordTutorial, loadSurvivalBest, markPasswordTutorialSeen, recordTraining } from "../../services/training/trainingStorage";
import { defaultSurvival } from "../../services/training/trainingPreferences";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { SurvivalVariant } from "../../types/training";
import PasswordTutorial from "./PasswordTutorial";
import { TrainingButton, TrainingLayout, TrainingText, trainingStyles } from "./TrainingLayout";
import { classicSystemLabels, SurvivalSettings } from "./TrainingSettings";
import { useTrainingKeyboard } from "./useTrainingKeyboard";
import { useCorrectFlash } from "./useCorrectFlash";
import { useTrainingExit } from "./useTrainingExit";
import { useSettingsBack, useTrainingPreferences } from "./useTrainingPreferences";

const titles = { classic: "training.classic", accountNumber: "training.accountNumber", password: "training.password" } as const;

function Sequence({ sequence }: { sequence: SurvivalSequence }) {
  const palette = useThemePalette();
  const direction = sequence.hebrew ? "rtl" : "ltr";
  const face = sequence.hebrew ? typography.symbolLarge : typography.monoLarge;
  return <Text selectable={false} style={[face, { color: palette.text, writingDirection: direction,
    textAlign: sequence.hebrew ? "right" : "left" }]}>{sequence.display}</Text>;
}

export default function SurvivalScreen({ variant }: { variant: SurvivalVariant }) {
  const { t, language } = useI18n();
  const router = useRouter();
  const focused = useIsFocused();
  const palette = useThemePalette();
  const { settings, isLoaded } = useAppSettings();
  const preferences = useTrainingPreferences(variant);
  const configuration = preferences.prefs ?? defaultSurvival(variant);
  const system = variant === "classic" ? configuration.system : "digits";
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  useSettingsBack(settingsOpen, closeSettings);
  const [majorSource, setMajorSource] = useState<{ key: string; values: string[] | null }>();
  const [run, setRun] = useState<SurvivalRun | null>(null);
  const current = useRef<SurvivalRun | null>(null);
  const runConfig = useRef<{ system: ClassicSystem; majorValues: string[]; key: string } | null>(null);
  const [hint, setHint] = useState<ReturnType<typeof sequenceHint>>();
  const selection = useRef({ start: 0, end: 0 });
  const [caret, setCaret] = useState<number>();
  const [answer, setAnswer] = useState("");
  const { value: correctValue, flash, isFlashing, cancelFlash } = useCorrectFlash();
  const [remaining, setRemaining] = useState(0);
  const [best, setBest] = useState<number>();
  const [readyBest, setReadyBest] = useState<{ key: string; levels: (number | undefined)[] }>();
  const [storageError, setStorageError] = useState(false);
  const [tutorial, setTutorial] = useState(false);
  const [tutorialReady, setTutorialReady] = useState(variant !== "password");
  const { majorSystemEnabled, majorSystemLanguage, majorSystemSecondaryLanguage } = settings;
  const majorKey = JSON.stringify([majorSystemLanguage, majorSystemSecondaryLanguage]);
  const majorValues = majorSource?.key === majorKey ? majorSource.values ?? [] : [];

  const replace = useCallback((next: SurvivalRun | null) => {
    current.current = next;
    setRun(next);
  }, []);
  const interrupt = useCallback(() => {
    const active = current.current;
    if (active?.phase === "memorization") replace(interruptMemorization(active, trainingNow()));
  }, [replace]);

  useFocusEffect(useCallback(() => {
    if (variant !== "classic" || !majorSystemEnabled || !isLoaded) return;
    let active = true;
    void initializeMajorDefaultsOnce(majorSystemLanguage, majorSystemSecondaryLanguage === "en", { preview: true })
      .then(entries => { if (active) setMajorSource({ key: majorKey, values: Object.keys(entries).filter(regularMajorPosition) }); })
      .catch(() => { if (active) setMajorSource({ key: majorKey, values: null }); });
    return () => { active = false; };
  }, [variant, isLoaded, majorSystemEnabled, majorSystemLanguage, majorSystemSecondaryLanguage, majorKey]));

  useEffect(() => {
    if (variant !== "password") return;
    let active = true;
    void hasSeenPasswordTutorial().then(seen => {
      if (!active) return;
      setTutorial(!seen);
      setTutorialReady(true);
    }).catch(() => {
      if (!active) return;
      setTutorial(true);
      setTutorialReady(true);
      setStorageError(true);
    });
    return () => { active = false; };
  }, [variant]);

  useFocusEffect(useCallback(() => {
    const state = AppState.addEventListener("change", next => {
      if (next !== "active") interrupt();
    });
    const blur = Platform.OS === "android" ? AppState.addEventListener("blur", interrupt) : undefined;
    const visibility = () => { if (document.visibilityState !== "visible") interrupt(); };
    if (Platform.OS === "web") {
      document.addEventListener("visibilitychange", visibility);
      window.addEventListener("blur", interrupt);
      window.addEventListener("pagehide", interrupt);
    }
    return () => {
      interrupt();
      state.remove();
      blur?.remove();
      if (Platform.OS === "web") {
        document.removeEventListener("visibilitychange", visibility);
        window.removeEventListener("blur", interrupt);
        window.removeEventListener("pagehide", interrupt);
      }
    };
  }, [interrupt]));

  useEffect(() => {
    if (!focused || run?.phase !== "memorization") return;
    const tick = () => {
      if (current.current !== run) return;
      const now = trainingNow();
      if ((AppState.currentState && AppState.currentState !== "active") ||
          (Platform.OS === "web" && document.visibilityState !== "visible")) {
        interrupt();
        return;
      }
      const next = advanceDeadline(run, now);
      if (next !== run) replace(next);
      else setRemaining(Math.max(0, run.round.deadline - now));
    };
    tick();
    const timer = setInterval(tick, 100);
    return () => clearInterval(timer);
  }, [focused, interrupt, replace, run]);

  const confirming = run?.phase === "recall" && run.pendingAnswer !== undefined;
  const playable = run?.phase === "memorization" || run?.phase === "recall" || run?.phase === "levelComplete";
  const discard = useCallback(() => {
    cancelFlash();
    replace(null);
    setAnswer("");
  }, [cancelFlash, replace]);
  const exit = useTrainingExit(playable, discard);
  const majorAvailable = isLoaded && majorSystemEnabled && majorValues.length > 0;
  const majorMessage = !isLoaded || (majorSystemEnabled && majorSource?.key !== majorKey)
    ? "training.loading" : majorSystemEnabled && majorSource?.values === null
      ? "training.loadError" : majorAvailable ? "training.majorChunks" : "training.majorUnavailable";
  const canStart = preferences.status === "ready" && (system !== "major" || majorAvailable);
  const systemKey = variant !== "classic" ? "default" : system === "major"
    ? "major:" + majorSystemLanguage + ":" + (majorSystemSecondaryLanguage ?? "") + ":" + majorValues.join(",")
    : system;
  const configurationKey = survivalConfigurationKey(systemKey, configuration.timing);
  useEffect(() => {
    if (!focused || run || !canStart) return;
    let active = true;
    void Promise.all([0, 1, undefined].map(hints => loadSurvivalBest({ hints,
      mode: variant, profileVersion: difficultyProfiles[variant].version, configuration: configurationKey,
    }))).then(records => {
      if (active) setReadyBest({ key: configurationKey, levels: records.map(record => record?.completedLevels) });
    }).catch(() => { if (active) setReadyBest(undefined); });
    return () => { active = false; };
  }, [focused, run, canStart, variant, configurationKey]);

  const begin = (fresh: boolean) => {
    if (!focused || (Platform.OS === "web" && document.visibilityState !== "visible") ||
        (AppState.currentState && AppState.currentState !== "active")) return;
    if (fresh && (!canStart || !tutorialReady || tutorial || settingsOpen)) return;
    const previous = current.current;
    if (fresh && (previous?.phase === "memorization" || previous?.phase === "recall" || previous?.phase === "levelComplete")) return;
    if (!fresh && previous?.phase !== "levelComplete") return;
    const now = trainingNow();
    const active = fresh ? createRun(variant, now, configuration.timing) : previous!;
    if (fresh) {
      runConfig.current = {
        system, majorValues: [...majorValues], key: configurationKey,
      };
      setBest(undefined);
      setStorageError(false);
    }
    const config = runConfig.current!;
    const difficulty = difficultyAt(variant, fresh ? 1 : active.level + 1, active.timing);
    const sequence = generateSequence(variant, difficulty.length, config.system, config.majorValues);
    setAnswer("");
    setHint(undefined);
    setCaret(undefined);
    setRemaining(difficulty.durationMs);
    replace(startRound(active, sequence, trainingNow()));
  };

  const submit = (input = answer) => {
    const active = current.current;
    if (!focused || exit.open || isFlashing() || active?.phase !== "recall") return;
    const result = submitRecall(active, input, trainingNow());
    if (result === active) return;
    if (result.phase === "recall") {
      replace(result);
      return;
    }
    if (result.phase === "levelComplete" || result.phase === "completed") {
      flash(input, () => applyResult(result));
    } else {
      applyResult(result);
    }
  };

  const applyResult = (result: SurvivalRun) => {
    replace(result);
    setAnswer("");
    if (result.phase !== "gameOver" && result.phase !== "completed") return;
    const { memorizationMs, recallMs } = survivalTotals(result.rounds);
    void recordTraining({
      memorizationMs, recallMs,
      mode: variant, profileVersion: difficultyProfiles[variant].version, configuration: runConfig.current!.key,
      date: new Date().toISOString(), durationMs: result.finishedAt - result.startedAt,
      completedLevels: result.completedLevels, recalledCharacters: result.recalledCharacters,
      hints: result.hints, finalLength: [...result.round.sequence.value].length,
    }).then(record => {
      if (current.current === result) setBest(record?.completedLevels);
    }).catch(() => { if (current.current === result) setStorageError(true); });
  };

  const showHint = () => {
    const active = current.current;
    if (active?.phase !== "recall" || isFlashing() || exit.open) return;
    setHint(sequenceHint(active.round.sequence, active.pendingAnswer ?? answer));
    replace(countSurvivalHint(active));
  };
  const cancelSubmission = () => {
    const active = current.current;
    if (active?.phase !== "recall" || active.pendingAnswer === undefined) return;
    replace(editRecall(active));
  };
  const submitAnyway = () => {
    const active = current.current;
    if (!focused || active?.phase !== "recall" || active.pendingAnswer === undefined || exit.open) return;
    applyResult(confirmIncorrect(active, trainingNow()));
  };
  const continueButton = useRef<ComponentRef<typeof View>>(null);
  const recallInput = useRef<ComponentRef<typeof TextInput>>(null);
  const action = useRef<ComponentRef<typeof View>>(null);
  const actionProps = Platform.OS === "web" ? { controlRef: action } : {};
  const keyboard = !settingsOpen && !tutorial && tutorialReady && (playable || canStart);
  useEffect(() => {
    if (!keyboard || !focused || exit.open || Platform.OS !== "web" || run?.phase === "recall") return;
    const frame = requestAnimationFrame(() => action.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [keyboard, focused, exit.open, run?.phase]);
  useTrainingKeyboard({
    primaryAction: () => {
      if (run?.phase === "memorization") readyToRecall();
      else if (run?.phase === "recall") submit();
      else begin(run?.phase !== "levelComplete");
    },
    active: keyboard, modal: exit.open || confirming, mode: run?.phase === "recall" ? "direct" : "other",
    focusKey: run?.phase ?? "", focusTarget: recallInput, submit: () => submit(),
    exit: exit.request, dismiss: confirming ? cancelSubmission : exit.dismiss,
  });

  const readyToRecall = () => {
    const active = current.current;
    if (!focused || active?.phase !== "memorization" || exit.open) return;
    if ((AppState.currentState && AppState.currentState !== "active") ||
        (Platform.OS === "web" && document.visibilityState !== "visible")) { interrupt(); return; }
    replace(enterRecall(active, trainingNow()));
  };

  const closeTutorial = () => {
    setTutorial(false);
    void markPasswordTutorialSeen().catch(() => setStorageError(true));
  };

  let content;
  if (settingsOpen) {
    content = <SurvivalSettings variant={variant} initial={configuration} majorAvailable={majorAvailable} majorMessage={t(majorMessage)}
      onSave={async value => { await preferences.save(value); discard(); closeSettings(); }} />;
  } else if (!run) {
    content = <>
      <TrainingText>{t(variant === "accountNumber" ? "training.accountWarning" : variant === "password" ? "training.passwordWarning" : "training.classicIntro")}</TrainingText>
      {variant === "classic" && <TrainingText>{t(classicSystemLabels[system])}</TrainingText>}
      {system === "major" && <TrainingText>{t(majorMessage)}</TrainingText>}
      {preferences.status === "error" && <>
        <TrainingText>{t("training.preferencesError")}</TrainingText>
        <TrainingButton label={t("training.retry")} onPress={preferences.retry} />
      </>}
      {canStart && <TrainingText>{t("training.startTime", { seconds: configuration.timing.initialSeconds })}</TrainingText>}
      {canStart && readyBest?.key === configurationKey && readyBest.levels.map((level, index) => level === undefined ? null :
        <TrainingText key={index}>{t(index === 0 ? "training.unaided" : index === 1 ? "training.aided" : "training.legacy")} · {t("training.best", { level })}</TrainingText>)}
      {variant === "password" && tutorialReady && <TrainingButton label={t("training.passwordHelp")} onPress={() => setTutorial(true)} />}
      <TrainingButton {...actionProps} start label={t("training.start")} disabled={!canStart || !tutorialReady || tutorial} onPress={() => begin(true)} />
    </>;
  } else if (run.phase === "memorization" && focused) {
    const ratio = Math.min(1, remaining / run.round.durationMs);
    content = <>
      <TrainingText>{t("training.memorize", { level: run.level, seconds: Math.ceil(remaining / 1000) })}</TrainingText>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
        style={{ height: 6, backgroundColor: palette.border, borderRadius: 4 }}>
        <View style={{ width: (100 * ratio) + "%", height: 6, backgroundColor: palette.accent, borderRadius: 4 }} />
      </View>
      <View style={[trainingStyles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Sequence sequence={run.round.sequence} />
      </View>
      <TrainingButton {...actionProps} primary label={t("training.readyToRecall")} onPress={readyToRecall} />
    </>;
  } else if (run.phase === "recall") {
    const numeric = run.round.sequence.comparison !== "exact";
    content = <>
      <TrainingText>{t("training.recallPrompt", { level: run.level })}</TrainingText>
      <TextInput ref={recallInput} value={variant === "accountNumber" ? formatAccount(answer) : answer}
        inputMode={numeric ? "numeric" : "text"}
        selection={variant === "accountNumber" && caret !== undefined ? { start: caret, end: caret } : undefined}
        onSelectionChange={event => {
          selection.current = event.nativeEvent.selection;
          setCaret(undefined);
        }}
        onChange={event => {
          setHint(undefined);
          const text = event.nativeEvent.text;
          if (variant !== "accountNumber") { setAnswer(text); return; }
          const target = event.target as unknown as HTMLInputElement;
          const before = selection.current;
          const position = target?.selectionStart ?? Math.max(0, before.end + text.length - formatAccount(answer).length);
          const edit = editAccount(answer, text, position, Platform.OS === "web"
            ? (event.nativeEvent as unknown as InputEvent).inputType === "deleteContentBackward" : position < before.start);
          setAnswer(edit.raw);
          setCaret(edit.caret);
        }} accessibilityLabel={t("training.answer")}
        editable={!confirming && correctValue === null} autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off" textContentType="none"
        importantForAutofill="no" keyboardType={numeric ? "number-pad" : "default"} multiline={!numeric} returnKeyType="done" submitBehavior="submit"
        onSubmitEditing={Platform.OS === "web" ? undefined : event => submit(event.nativeEvent.text)}
        style={[typography.monoLarge, trainingStyles.panel, {
          minHeight: 52, color: palette.text, backgroundColor: palette.card, borderColor: palette.border,
          writingDirection: run.round.sequence.hebrew ? "rtl" : "ltr",
          textAlign: run.round.sequence.hebrew ? "right" : "left",
        }, correctValue !== null && { borderColor: palette.success, backgroundColor: palette.success + "22" }]} />
      <TrainingButton label={t("training.hint")} disabled={correctValue !== null} onPress={showHint} />
      {hint && <TrainingText>{t(hint.key, { count: hint.count })}</TrainingText>}
      <TrainingButton primary label={t("training.submit")} disabled={correctValue !== null} onPress={() => submit()} />
    </>;
  } else if (run.phase === "levelComplete") {
    content = <>
      <TrainingText>{t("training.hint")} × {run.roundHints}</TrainingText>
      <TrainingText>{t("training.levelComplete", { level: run.completedLevels })}</TrainingText>
      <TrainingButton {...actionProps} primary label={t("training.nextLevel")} onPress={() => begin(false)} />
    </>;
  } else if (run.phase === "interrupted" || run.phase === "completed" || run.phase === "gameOver") {
    const totals = survivalTotals(run.rounds);
    const seconds = (ms: number) => (ms / 1000).toFixed(2).replace(".", language === "de" ? "," : ".") + " s";
    const difference = run.phase === "gameOver" ? firstDifference(run.round.sequence, run.answer) : undefined;
    content = <>
      <TrainingText>{t(run.phase === "interrupted" ? "training.interrupted" : run.phase === "completed" ? "training.completed" : "training.gameOver")}</TrainingText>
      <TrainingText>{t("training.runStats", { level: run.completedLevels, characters: run.recalledCharacters })}</TrainingText>
      <TrainingText>{t("training.runDuration", { duration: seconds(run.finishedAt - run.startedAt) })}</TrainingText>
      {run.rounds.length > 0 && <View style={[trainingStyles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <TrainingText>{t("training.phaseTotals", {
          study: seconds(totals.memorizationMs), recall: seconds(totals.recallMs),
        })}</TrainingText>
        <TrainingText>{t("training.phaseAverages", {
          study: seconds(totals.averageMemorizationMs), recall: seconds(totals.averageRecallMs),
        })}</TrainingText>
        {run.rounds.map(round => <TrainingText key={round.level}>{t("training.roundTime", {
          level: round.level, outcome: t(round.correct ? "training.answerCorrect" : "training.answerIncorrect"),
          study: seconds(round.memorizationMs), recall: seconds(round.recallMs),
        })}</TrainingText>)}
      </View>}
      {run.phase !== "interrupted" && <TrainingText>{t("training.finalLength", { length: [...run.round.sequence.value].length })}</TrainingText>}
      <TrainingText>{t(run.hints ? "training.aided" : "training.unaided")} · {t("training.hint")} × {run.hints}</TrainingText>
      {best !== undefined && <TrainingText>{t("training.best", { level: best })}</TrainingText>}
      {run.phase !== "interrupted" && <>
        <TrainingText>{t("training.target")}</TrainingText>
        <Sequence sequence={run.round.sequence} />
        <TrainingText>{t("training.answer")}</TrainingText>
        <Text style={[typography.monoLarge, { color: palette.text,
          writingDirection: run.round.sequence.hebrew ? "rtl" : "ltr", textAlign: run.round.sequence.hebrew ? "right" : "left",
        }]}>{run.answer || t("training.blankAnswer")}</Text>
        {difference !== undefined && <TrainingText>{t("training.difference", { position: difference })}</TrainingText>}
      </>}
      <View style={trainingStyles.row}>
        <TrainingButton {...actionProps} primary label={t("training.restart")} disabled={!canStart} onPress={() => begin(true)} />
      </View>
    </>;
  }

  const confirmation = confirming ? (
    <Modal visible transparent onRequestClose={cancelSubmission}
      onShow={() => continueButton.current?.focus()}
      onDismiss={() => { if (current.current?.phase === "recall") recallInput.current?.focus(); }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
        flexGrow: 1, justifyContent: "center", backgroundColor: "rgba(0,0,0,0.65)", padding: 16,
      }}>
        <View accessibilityViewIsModal style={[trainingStyles.panel, {
          width: "100%", maxWidth: 420, alignSelf: "center", backgroundColor: palette.card, borderColor: palette.border,
        }]}>
          <Text accessibilityRole="header" style={[typography.sectionTitle, { color: palette.text }]}>{t("training.sure")}</Text>
          <TrainingText>{t("training.notQuite")}</TrainingText>
          <TrainingButton primary controlRef={continueButton} label={t("training.editAnswer")} onPress={cancelSubmission} />
          <TrainingButton label={t("training.hint")} onPress={showHint} />
          {hint && <View accessibilityLiveRegion="polite"><TrainingText>{t(hint.key, { count: hint.count })}</TrainingText></View>}
          <TrainingButton label={t("training.anyway")} onPress={submitAnyway} />
        </View>
      </ScrollView>
    </Modal>
  ) : null;

  return (
    <TrainingLayout title={t(settingsOpen ? "training.settings" : titles[variant])} settingsView={settingsOpen}
      onBack={playable ? undefined : settingsOpen ? closeSettings : () => router.navigate(survivalHome)}
      onExit={playable ? exit.request : undefined} overlay={confirmation ?? exit.dialog}
      onSettings={!run && !settingsOpen && preferences.status === "ready" && !tutorial ? () => setSettingsOpen(true) : undefined}>
      {content}
      {storageError && <TrainingText>{t("training.storageError")}</TrainingText>}
      {variant === "password" && <PasswordTutorial visible={tutorial} onClose={closeTutorial} />}
    </TrainingLayout>
  );
}
