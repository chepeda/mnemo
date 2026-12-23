import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { Platform, Text, TextInput, View, type TextInputChangeEvent } from "react-native";

import { fixedRecallDirection, recallModes, recallModeSources, recallVariants, trainingHome, type RecallFamily, type RecallMode } from "../../config/trainingNavigation";
import { useAppSettings } from "../../context/AppSettingsContext";
import { useI18n } from "../../i18n";
import { createTrainingSnapshot } from "../../services/training/createTrainingSnapshot";
import {
  currentQuestion, mnemonicHint, reverseCount, createRecallQuestions, finishRepetition, nextRecall, recallAvailability, retryRecall, revealRecallAnswer, startRecall, submitRecallAnswer, type RecallSession,
} from "../../services/training/listTrainerEngine";
import { loadTrainingSources } from "../../services/training/loadTrainingSources";
import { phoneticQuestions } from "../../services/training/phoneticQuestions";
import { canCompleteMnemonicEdit, completeMnemonic } from "../../services/training/mnemonicCompletion";
import { durationLabel, trainingNow } from "../../services/training/trainingClock";
import { recallDefaults, loadRecallSelection, saveRecallSelection } from "../../services/training/trainingPreferences";
import { recordTraining } from "../../services/training/trainingStorage";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { RecallConfiguration, TrainingSnapshot, TrainingSource } from "../../types/training";
import { getAutomaticListName } from "../../utils/listName";
import TrainingSourceSelect from "./TrainingSourceSelect";
import { useCorrectFlash } from "./useCorrectFlash";
import { TrainingButton, TrainingChoices, TrainingLayout, TrainingLetterLabel, TrainingText, trainingStyles } from "./TrainingLayout";
import { RecallDirectionChoices, RecallSettings, recallOptions } from "./TrainingSettings";
import { useTrainingKeyboard } from "./useTrainingKeyboard";
import { useTrainingExit } from "./useTrainingExit";
import { useSettingsBack, useTrainingPreferences } from "./useTrainingPreferences";

const sourceKey = (source: TrainingSource) => source.kind === "major" ? "major" : source.subtype;

export default function ListTrainer({ mode, variantFamily, onVariantChange }: {
  mode: RecallMode;
  variantFamily?: RecallFamily;
  onVariantChange: (mode: RecallMode) => Promise<void>;
}) {
  const { t, language } = useI18n();
  const router = useRouter();
  const { settings, isLoaded } = useAppSettings();
  const palette = useThemePalette();
  const [available, setAvailable] = useState<Awaited<ReturnType<typeof loadTrainingSources>> | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [selectionSaving, setSelectionSaving] = useState(false);
  const [selectionError, setSelectionError] = useState(false);
  const savingSelection = useRef(false);
  const savingVariant = useRef(false);
  const [variantSaving, setVariantSaving] = useState(false);
  const [variantError, setVariantError] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  useSettingsBack(settingsOpen, closeSettings);
  const preferences = useTrainingPreferences(mode === "general" ? "recall" : `recall-${mode}`);
  const phonetic = mode === "letters";
  const fixedDirection = fixedRecallDirection(mode);
  const configuration = preferences.prefs ?? recallDefaults(mode);
  const [snapshot, setSnapshot] = useState<TrainingSnapshot | null>(null);
  const [session, setSession] = useState<RecallSession | null>(null);
  const [input, setInput] = useState("");
  const { value: correctValue, flash, isFlashing, cancelFlash } = useCorrectFlash();
  const selection = useRef({ start: 0, end: 0 });
  const typedKey = useRef<{ key: string; atEnd: boolean; composing?: boolean } | null>(null);
  const savingDirection = useRef(false);
  const [directionSaving, setDirectionSaving] = useState(false);
  const [directionError, setDirectionError] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const recorded = useRef<RecallSession | null>(null);

  useFocusEffect(useCallback(() => {
    if (!isLoaded) return;
    let active = true;
    setAvailable(null);
    setLoadError(false);
    void Promise.all([
      loadTrainingSources(settings, t("mode1.majorList"), mode === "general" || mode === "major"),
      mode === "general" ? loadRecallSelection() : Promise.resolve([]),
    ]).then(([result, selection]) => {
      if (!active) return;
      setAvailable(result);
      setSelectedKeys(selection);
    }).catch(() => { if (active) setLoadError(true); });
    return () => { active = false; };
  }, [isLoaded, settings, t, attempt, mode]));

  useEffect(() => {
    if (session?.phase !== "summary" || !snapshot || recorded.current === session) return;
    recorded.current = session;
    void recordTraining({
      mode: "recall", date: new Date().toISOString(), sourceId: snapshot.sources.map(source => source.id).join(","),
      hints: session.hints, assisted: session.assisted, questions: session.questions.length, correct: session.correct, repeats: session.repeated,
      retryAttempts: session.retryAttempts, retryCorrect: session.retryCorrect,
      durationMs: session.finishedAt! - session.startedAt,
    }).catch(() => { if (recorded.current === session) setStorageError(true); });
  }, [session, snapshot]);

  const discard = useCallback(() => {
    cancelFlash();
    setSession(null);
    setSnapshot(null);
    setInput("");
    setAttempt(current => current + 1);
  }, [cancelFlash]);
  const exit = useTrainingExit(Boolean(session && session.phase !== "summary"), discard);
  const expectedSources = useMemo(() => recallModeSources(mode), [mode]);
  const selected = useMemo(() => available?.sources.filter(source =>
    (mode === "general" ? selectedKeys : expectedSources).includes(sourceKey(source))), [available, mode, selectedKeys, expectedSources]);
  const phoneticCounts = useMemo(() => {
    if (!phonetic || !selected) return undefined;
    const counts = new Map<string, number>();
    for (const question of phoneticQuestions(selected, () => 0.5)) {
      counts.set(question.source.id, (counts.get(question.source.id) ?? 0) + 1);
    }
    return counts;
  }, [phonetic, selected]);
  const counts = useMemo(() => selected?.reduce((total, source) => {
    const count = phoneticCounts ? { forward: 0, reverse: phoneticCounts.get(source.id) ?? 0 } : recallAvailability(source);
    return { forward: total.forward + count.forward, reverse: total.reverse + (phoneticCounts ? count.reverse : 0) };
  }, { forward: 0, reverse: selected && !phoneticCounts ? reverseCount(selected) : 0 }), [selected, phoneticCounts]);
  const direction = fixedDirection ?? (selected?.length && counts?.forward === 0 ? "reverse" : configuration.direction);
  const usable = counts?.[direction] ?? 0;
  const scopes = recallOptions(usable);
  const scope = configuration.scope === "all" || scopes.includes(configuration.scope) ? configuration.scope : "all";

  const changeSelection = async (selection: string[]) => {
    if (savingSelection.current) return;
    savingSelection.current = true;
    setSelectionSaving(true);
    setSelectionError(false);
    try {
      await saveRecallSelection(selection);
      setSelectedKeys(selection);
    } catch {
      setSelectionError(true);
    } finally {
      savingSelection.current = false;
      setSelectionSaving(false);
    }
  };

  const changeDirection = async (next: RecallConfiguration["direction"]) => {
    if (savingDirection.current || next === configuration.direction) return;
    savingDirection.current = true;
    setDirectionSaving(true);
    setDirectionError(false);
    try {
      await preferences.save({ ...configuration, direction: next });
    } catch {
      setDirectionError(true);
    } finally {
      savingDirection.current = false;
      setDirectionSaving(false);
    }
  };

  const changeVariant = async (next: RecallMode) => {
    if (next === mode || session || savingVariant.current || savingDirection.current) return;
    savingVariant.current = true;
    setVariantSaving(true);
    setVariantError(false);
    try {
      await onVariantChange(next);
    } catch {
      setVariantError(true);
    } finally {
      savingVariant.current = false;
      setVariantSaving(false);
    }
  };

  const start = () => {
    if (!selected || !usable || preferences.status !== "ready" || savingDirection.current || savingSelection.current || savingVariant.current) return;
    const fresh = createTrainingSnapshot(selected, { ...configuration, direction, scope }, phonetic, mode);
    const questions = createRecallQuestions(fresh);
    if (!questions.length) return;
    setSnapshot(fresh);
    setStorageError(false);
    setInput("");
    setSession(startRecall(questions, fresh.configuration.repeatIncorrect, trainingNow()));
  };

  const restart = (onlyMissed: boolean) => {
    if (!session || !snapshot) return;
    setStorageError(false);
    setInput("");
    setSession(startRecall(onlyMissed ? session.missed : createRecallQuestions(snapshot),
      snapshot.configuration.repeatIncorrect, trainingNow()));
  };

  const active = Boolean(session && session.phase !== "summary");
  const questions = session?.phase === "repeat" ? session.missed : session?.questions;
  const question = active && session ? currentQuestion(session) : undefined;
  const typeMnemonic = (event: TextInputChangeEvent) => {
    if (question?.kind !== "mnemonic") return;
    const native = event.nativeEvent as TextInputChangeEvent["nativeEvent"] &
      Partial<Pick<InputEvent, "isComposing" | "inputType">>;
    const text = native.text;
    const target = event.target as unknown as HTMLInputElement | null;
    const key = typedKey.current;
    typedKey.current = null;
    const edit = Platform.OS === "web"
      ? { composing: native.isComposing, inputType: native.inputType ?? "",
        atEnd: target?.selectionStart === text.length && target?.selectionEnd === text.length }
      : { ...key, composing: native.isComposing || key?.composing, atEnd: key?.atEnd ?? false };
    setInput(previous => completeMnemonic(question, previous, text, canCompleteMnemonicEdit(previous, text, edit)));
  };

  const focusTarget = useRef<{ focus(): void } | null>(null);
  const lastPointerSubmit = useRef(-Infinity);
  const optionRefs = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const update = (transition: (current: RecallSession) => RecallSession) => {
    setSession(current => current && current === session ? transition(current) : current);
  };
  const retryAnswer = () => {
    setInput("");
    typedKey.current = null;
    selection.current = { start: 0, end: 0 };
    lastPointerSubmit.current = -Infinity;
    update(retryRecall);
  };
  const submit = (value: string) => {
    if (!session || exit.open || isFlashing()) return;
    const result = submitRecallAnswer(session, value, trainingNow());
    if (result === session) return;
    const advance = () => {
      setInput("");
      typedKey.current = null;
      selection.current = { start: 0, end: 0 };
      update(() => result);
    };
    if (result.feedback === "incorrect") update(() => result);
    else flash(value, advance);
  };
  const pressAnswer = (value: string) => {
    const now = trainingNow();
    if (now - lastPointerSubmit.current < 250) return;
    lastPointerSubmit.current = now;
    submit(value);
  };
  useTrainingKeyboard({
    active, modal: exit.open, mode: session?.feedback === "revealed" || correctValue !== null || !question ? "other"
      : question.kind === "choice" || question.kind === "code" ? question.kind : "direct",
    focusKey: [session?.phase, session?.index, session?.progress, session?.attempt, session?.feedback].join(":"),
    focusTarget, options: optionRefs,
    submit: index => {
      if (question?.kind === "choice" && index !== undefined) submit(question.options[index]);
      else if (question && question.kind !== "choice") submit(input);
    },
    exit: exit.request, dismiss: exit.dismiss,
  });

  let content;
  if (settingsOpen) {
    content = <RecallSettings initial={configuration} availability={counts} fixedDirection={fixedDirection}
      onSave={async value => { await preferences.save(value); discard(); closeSettings(); }} />;
  } else if (session?.phase === "summary") {
    const total = session.questions.length;
    content = <>
      <TrainingText>{t("training.firstStats", {
        questions: total, correct: session.correct, missed: session.missed.length,
        accuracy: total ? Math.round(100 * session.correct / total) : 0,
      })}</TrainingText>
      <TrainingText>{t("training.repeatStats", { repeated: session.repeated, correct: session.repeatCorrect, total: total + session.repeated + session.retryAttempts })}</TrainingText>
      <TrainingText>{t("training.assistance", { hints: session.hints, assisted: session.assisted })}</TrainingText>
      <TrainingText>{t("training.retryStats", { attempts: session.retryAttempts, correct: session.retryCorrect })}</TrainingText>
      <TrainingText>{t("training.duration", { duration: durationLabel(session.finishedAt! - session.startedAt) })}</TrainingText>
      {storageError && <TrainingText>{t("training.storageError")}</TrainingText>}
      <View style={trainingStyles.row}>
        <TrainingButton primary label={t("training.restart")} onPress={() => restart(false)} />
        {session.missed.length > 0 && <TrainingButton label={t("training.practiceMissed")} onPress={() => restart(true)} />}
        <TrainingButton label={t("training.backToList")} onPress={discard} />
      </View>
    </>;
  } else if (session && question && questions) {
    const feedback = session.feedback;
    const flashing = correctValue !== null;
    const hint = question.kind === "mnemonic" ? mnemonicHint(question, input) : undefined;
    const size = session.progress + question.answers.length + (question.following?.length ?? 0);
    const rtl = question.source.kind === "regular" && question.source.subtype === "hebrew";
    content = <>
      <TrainingText>{t(session.phase === "repeat" ? "training.repeatQuestion" : "training.question", { current: session.index + 1, total: questions.length })}</TrainingText>
      <View style={[trainingStyles.panel, { backgroundColor: palette.card, borderColor: palette.border }]}>
        {!phonetic && snapshot && snapshot.sources.length > 1 && <TrainingText>{question.sources?.map(source => source.name).join(" · ") ?? question.source.name}</TrainingText>}
        <Text selectable style={[trainingStyles.prompt, { color: palette.text }]}>{question.prompt}</Text>
        {size > 1 && <TrainingText>{t("training.remaining", { done: session.progress, size })}</TrainingText>}
        {question.description && <TrainingText>{question.description}</TrainingText>}
      </View>
      {question.kind === "choice" ? (
        <View style={{ gap: 8 }}>
          {question.options.map((value, index) => <TrainingButton key={value} label={value} letter={question.optionDetails?.[value]} prefix={"ABCD"[index]}
            controlRef={node => { optionRefs.current[index] = node; if (index === 0 && feedback !== "revealed") focusTarget.current = node; }}
            disabled={feedback === "revealed" || flashing} correct={correctValue === value} onPress={() => pressAnswer(value)} />)}
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {question.kind === "mnemonic" && <TrainingText>{t("training.mnemonicAssistance")}</TrainingText>}
          <TextInput ref={node => { if (feedback !== "revealed") focusTarget.current = node; }}
            accessibilityLabel={t("training.answer")} value={input}
            onChangeText={question.kind === "mnemonic" ? undefined : setInput}
            onChange={question.kind === "mnemonic" ? typeMnemonic : undefined}
            onSelectionChange={question.kind === "mnemonic" && Platform.OS !== "web"
              ? event => { selection.current = event.nativeEvent.selection; } : undefined}
            onKeyPress={question.kind === "mnemonic" && Platform.OS !== "web" ? event => {
              const data = event.nativeEvent as typeof event.nativeEvent & { isComposing?: boolean };
              typedKey.current = { key: data.key, composing: data.isComposing,
                atEnd: selection.current.start === input.length && selection.current.end === input.length };
            } : undefined}
            editable={feedback !== "revealed" && !flashing} multiline={question.kind === "code"}
            keyboardType={question.kind === "numeric" ? "number-pad" : "default"}
            inputMode={question.kind === "numeric" ? "numeric" : "text"}
            autoCapitalize="none" autoCorrect={false} spellCheck={false} autoComplete="off"
            returnKeyType={question.kind === "code" ? "default" : "done"}
            onSubmitEditing={Platform.OS === "web" || question.kind === "code" ? undefined : event => submit(event.nativeEvent.text)}
            style={[typography.input, question.kind === "code" && typography.mono, trainingStyles.panel,
              { minHeight: question.kind === "code" ? 100 : 48, color: palette.text, backgroundColor: palette.card,
                borderColor: palette.border, writingDirection: question.kind === "mnemonic" ? "auto" : rtl ? "rtl" : "ltr",
                textAlign: rtl && question.kind !== "mnemonic" ? "right" : "left" },
              flashing && { borderColor: palette.success, backgroundColor: palette.success + "22" }]} />
          {hint && feedback !== "revealed" && <>
            <TrainingButton label={t(hint.second ? "training.second" : "training.first")} disabled={!hint.letter || flashing}
              onPress={() => update(current => ({ ...current, hint: hint.letter, aided: true, hints: current.hints + 1 }))} />
            {session.hint && <TrainingText>{session.hint}</TrainingText>}
          </>}
          {feedback !== "revealed" && <TrainingButton primary label={t("training.submit")} disabled={flashing} onPress={() => pressAnswer(input)} />}
        </View>
      )}
      {feedback && <View accessibilityLiveRegion="polite" style={[trainingStyles.panel,
        { backgroundColor: palette.card, borderColor: palette.danger }]}>
        <TrainingText>{t("training.answerIncorrect")}</TrainingText>
        {feedback === "revealed" && <>
          <TrainingText>{t("training.acceptedAnswers")}</TrainingText>
          {question.following?.flatMap(next => next.answers.map(answer => <TrainingText key={answer.value}>{answer.value}</TrainingText>))}
          {question.answers.map(answer => {
            const details = question.kind === "choice" ? question.optionDetails?.[answer.value] : undefined;
            return details ? <TrainingLetterLabel key={answer.value} glyph={answer.value} details={details} />
              : <Text selectable key={answer.value} style={[question.kind === "code" ? typography.mono : typography.body, {
              color: palette.text, writingDirection: rtl && question.kind !== "mnemonic" ? "rtl" : "auto",
            }]}>{answer.value}</Text>;
          })}
        </>}
      </View>}
      {feedback === "incorrect" && <View style={trainingStyles.row}>
        <TrainingButton primary label={t("training.showAnswer")}
          onPress={() => update(revealRecallAnswer)} />
      </View>}
      {feedback === "revealed" && <View style={trainingStyles.row}>
        <TrainingButton primary label={t("training.nextQuestion")}
          controlRef={node => { focusTarget.current = node; }} onPress={() => update(current => nextRecall(current, trainingNow()))} />
        <TrainingButton label={t("training.tryRecallAgain")} onPress={retryAnswer} />
      </View>}
      {!feedback && session.phase === "repeat" && <TrainingButton label={t("training.finishRepetition")} disabled={flashing}
        onPress={() => update(current => finishRepetition(current, trainingNow()))} />}
    </>;
  } else if (loadError || preferences.status === "error") {
    content = <>
      <TrainingText>{t(loadError ? "training.loadError" : "training.preferencesError")}</TrainingText>
      <TrainingButton label={t("training.retry")} onPress={() => { setAttempt(n => n + 1); preferences.retry(); }} />
    </>;
  } else if (!available || preferences.status !== "ready") {
    content = <TrainingText>{t("training.loading")}</TrainingText>;
  } else {
    content = <>
      <TrainingText>{t("training.listTrainerBody")}</TrainingText>
      {variantFamily && <TrainingChoices title={t("training.variant")} value={mode}
        choices={recallVariants[variantFamily].map(value => ({
          value,
          label: value === "letters" ? t("training.phoneticVariant")
            : value === "zeroToHundred" || value === "thousands" ? getAutomaticListName(value, language)
            : t(recallModes[value]),
          disabled: variantSaving || directionSaving,
        }))} onChange={next => void changeVariant(next)} />}
      {(available.majorUnavailable || (mode === "major" && !settings.majorSystemEnabled)) &&
        <TrainingText>{t("training.majorUnavailable")}</TrainingText>}
      {mode === "general" && <TrainingSourceSelect label={t("training.chooseLists")} values={selectedKeys} onChange={changeSelection}
          countLabel={count => t("training.selectedLists", { count })} doneLabel={t("training.selectionDone")} disabled={selectionSaving}
          choices={expectedSources.filter(id => id !== "major" || settings.majorSystemEnabled).map(id => {
            const source = available.sources.find(item => sourceKey(item) === id);
            const name = id === "major" ? t("mode1.majorList") : getAutomaticListName(id, language);
            const label = source?.kind === "major" ? name + " · " + source.language.toUpperCase() : name;
            const empty = id !== "major" && available.savedSubtypes.includes(id);
            return { value: id, label: source ? label : t(empty ? "training.sourceEmpty" : "training.sourceUnavailable", { name }),
              disabled: !source && !selectedKeys.includes(id) };
          })} />}
      {(mode === "general" ? expectedSources.filter(id => selectedKeys.includes(id)) : expectedSources).map(id => {
        const source = selected?.find(item => sourceKey(item) === id);
        const name = source?.name ?? (id === "major" ? t("mode1.majorList") : getAutomaticListName(id, language));
        if (!source) {
          const saved = id !== "major" && available.savedSubtypes.includes(id);
          return <TrainingText key={id}>{t(saved ? "training.sourceEmpty" : "training.sourceUnavailable", { name })}</TrainingText>;
        }
        const trainable = phoneticCounts ? phoneticCounts.get(source.id) ?? 0 : recallAvailability(source)[direction];
        return <TrainingText key={id}>{name}{source.kind === "major" ? " · " + source.language.toUpperCase() : ""}
          {" · "}{t("training.sourceCounts", { positions: source.entries.length, trainable })}</TrainingText>;
      })}
      {!usable && <>
        <TrainingText>{t("training.noLists")}</TrainingText>
        <TrainingButton label={t("navigation.mode1")} onPress={() => router.navigate("/")} />
      </>}
      {!fixedDirection && <RecallDirectionChoices direction={direction} canChooseForward={Boolean(counts?.forward) || !selected?.length} disabled={directionSaving || variantSaving}
        onChange={next => void changeDirection(next)} />}
      {(directionError || selectionError || variantError) && <TrainingText>{t("training.storageError")}</TrainingText>}
      {!fixedDirection && Boolean(selected?.length) && counts?.forward === 0 && <TrainingText>{t("training.choiceUnavailable")}</TrainingText>}
      <TrainingButton start label={t("training.start")} disabled={!usable || directionSaving || selectionSaving || variantSaving} onPress={start} />
    </>;
  }

  const modeTitle = variantFamily === "numbers" ? t("training.numbersTrainer")
    : variantFamily === "letters" ? t("training.letterTrainer") : t(recallModes[mode]);
  return <TrainingLayout title={settingsOpen ? t("training.settings") : modeTitle} settingsView={settingsOpen}
    onBack={active ? undefined : settingsOpen ? closeSettings : () => router.navigate(trainingHome)}
    onExit={active ? exit.request : undefined} overlay={exit.dialog}
    onSettings={!session && !settingsOpen && preferences.status === "ready" ? () => {
      if (!savingDirection.current && !savingVariant.current) setSettingsOpen(true);
    } : undefined}>
    {content}
  </TrainingLayout>;
}
