import { useRef, useState } from "react";
import { Text, TextInput, View } from "react-native";

import { useI18n, type TranslationKey } from "../../i18n";
import {
  difficultyAt, difficultyProfiles, isSurvivalTiming, maxTimingInterval, maxTimingSeconds,
  type SurvivalTiming,
} from "../../services/training/difficultyProfiles";
import { classicSystems, type ClassicSystem } from "../../services/training/sequenceGenerator";
import { defaultRecall, defaultSurvival, type SurvivalPreferences } from "../../services/training/trainingPreferences";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { RecallConfiguration, SurvivalVariant } from "../../types/training";
import { TrainingButton, TrainingChoices, TrainingText, trainingStyles } from "./TrainingLayout";

export const classicSystemLabels: Record<ClassicSystem, TranslationKey> = {
  digits: "training.digits", pairs: "training.pairs", major: "settings.majorSystem",
  latinUppercase: "training.latinUppercase", latinLowercase: "training.latinLowercase",
  greekUppercase: "mode1.greekUppercase", greekLowercase: "mode1.greekLowercase",
  hebrew: "mode1.hebrew", specialCharacters: "mode1.specialCharacters",
};

function SettingsActions({ valid, save, reset }: { valid: boolean; save: () => Promise<void>; reset: () => void }) {
  const { t } = useI18n();
  const locked = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const submit = async () => {
    if (!valid || locked.current) return;
    locked.current = true;
    setSaving(true);
    setFailed(false);
    try {
      await save();
    } catch {
      setFailed(true);
    } finally {
      locked.current = false;
      setSaving(false);
    }
  };
  return <>
    {failed && <TrainingText>{t("training.storageError")}</TrainingText>}
    <View style={trainingStyles.row}>
      <TrainingButton primary label={t("training.saveSettings")} disabled={!valid || saving} onPress={() => void submit()} />
      <TrainingButton label={t("training.resetDefaults")} disabled={saving} onPress={() => { reset(); setFailed(false); }} />
    </View>
  </>;
}

export function recallOptions(count: number) {
  return ([10, 20, 50] as const).filter(size => size < count);
}

export function RecallDirectionChoices({ direction, canChooseForward, disabled, onChange }: {
  direction: RecallConfiguration["direction"];
  canChooseForward: boolean;
  disabled?: boolean;
  onChange: (direction: RecallConfiguration["direction"]) => void;
}) {
  const { t } = useI18n();
  return <TrainingChoices title={t("training.direction")} value={direction}
    choices={[{ value: "forward", label: t("training.forward"), disabled: disabled || !canChooseForward },
      { value: "reverse", label: t("training.reverse"), disabled }]} onChange={onChange} />;
}

export function RecallSettings({ initial, availability, fixedDirection, onSave }: {
  initial: RecallConfiguration;
  availability?: { forward: number; reverse: number };
  fixedDirection?: RecallConfiguration["direction"];
  onSave: (draft: RecallConfiguration) => Promise<void>;
}) {
  const { t } = useI18n();
  const [draft, setDraft] = useState(initial);
  const canChooseForward = !availability || availability.forward > 0;
  const direction = fixedDirection ?? (canChooseForward ? draft.direction : "reverse");
  const scopes = availability ? recallOptions(availability[direction]) : ([10, 20, 50] as const);
  const scope = draft.scope === "all" || scopes.includes(draft.scope) ? draft.scope : "all";
  return <>
    {!fixedDirection && <RecallDirectionChoices direction={direction} canChooseForward={canChooseForward}
      onChange={next => setDraft(current => ({ ...current, direction: next }))} />}
    {!fixedDirection && !canChooseForward && <TrainingText>{t("training.choiceUnavailable")}</TrainingText>}
    <TrainingChoices title={t("training.order")} value={draft.order}
      choices={[{ value: "original", label: t("training.original") }, { value: "random", label: t("training.random") }]}
      onChange={order => setDraft(current => ({ ...current, order }))} />
    <TrainingChoices title={t("training.scope")} value={scope}
      choices={[...scopes.map(value => ({ value, label: String(value) })), { value: "all", label: t("training.all") }]}
      onChange={next => setDraft(current => ({ ...current, scope: next }))} />
    <TrainingButton label={t(draft.repeatIncorrect ? "training.repeatOn" : "training.repeatOff")} selected={draft.repeatIncorrect}
      onPress={() => setDraft(current => ({ ...current, repeatIncorrect: !current.repeatIncorrect }))} />
    <SettingsActions valid save={() => onSave({ ...draft, direction: fixedDirection ?? draft.direction })}
      reset={() => setDraft(defaultRecall)} />
  </>;
}

const numericFields = [
  ["initialSeconds", "training.timeInitial"],
  ["minSeconds", "training.timeMinimum"],
  ["maxSeconds", "training.timeMaximum"],
  ["changeSeconds", "training.timeChange"],
  ["interval", "training.timeInterval"],
] as const satisfies readonly (readonly [keyof SurvivalTiming, TranslationKey])[];
type Field = typeof numericFields[number][0];

function timingDraft(timing: SurvivalTiming): Record<Field, string> {
  return {
    initialSeconds: String(timing.initialSeconds), minSeconds: String(timing.minSeconds),
    maxSeconds: String(timing.maxSeconds), changeSeconds: String(timing.changeSeconds), interval: String(timing.interval),
  };
}

export function SurvivalSettings({ variant, initial, majorAvailable, majorMessage, onSave }: {
  variant: SurvivalVariant;
  initial: SurvivalPreferences;
  majorAvailable: boolean;
  majorMessage: string;
  onSave: (draft: SurvivalPreferences) => Promise<void>;
}) {
  const { t } = useI18n();
  const palette = useThemePalette();
  const [system, setSystem] = useState(initial.system);
  const [direction, setDirection] = useState(initial.timing.direction);
  const [fields, setFields] = useState(() => timingDraft(initial.timing));
  const integer = (value: string) => /^[0-9]+$/.test(value) ? Number(value) : NaN;
  const timing: SurvivalTiming = {
    direction, initialSeconds: integer(fields.initialSeconds), minSeconds: integer(fields.minSeconds),
    maxSeconds: integer(fields.maxSeconds), changeSeconds: integer(fields.changeSeconds), interval: integer(fields.interval),
  };
  const valid = isSurvivalTiming(timing);
  const count = difficultyProfiles[variant].levels;
  const reset = () => {
    const defaults = defaultSurvival(variant);
    setSystem(defaults.system);
    setDirection(defaults.timing.direction);
    setFields(timingDraft(defaults.timing));
  };
  return <>
    {variant === "classic" && <TrainingChoices title={t("training.learningSystem")} value={system}
      choices={classicSystems.map(value => ({ value, label: t(classicSystemLabels[value]), disabled: value === "major" && !majorAvailable }))}
      onChange={setSystem} />}
    {variant === "classic" && system === "major" && <TrainingText>{majorMessage}</TrainingText>}
    <TrainingChoices title={t("training.timeDirection")} value={direction}
      choices={[{ value: "decrease", label: t("training.decrease") }, { value: "constant", label: t("training.constant") },
        { value: "increase", label: t("training.increase") }]} onChange={setDirection} />
    <View style={trainingStyles.row}>
      {numericFields.map(([field, label]) => (
        <View key={field} style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, maxWidth: "100%", flexBasis: 175, gap: 4 }}>
          <Text style={[typography.labelStrong, { color: palette.text }]}>{t(label)}</Text>
          <TextInput accessibilityLabel={t(label)} keyboardType="number-pad" inputMode="numeric" value={fields[field]}
            onChangeText={value => setFields(current => ({ ...current, [field]: value }))}
            style={[typography.input, trainingStyles.panel, { color: palette.text, backgroundColor: palette.card, borderColor: palette.border }]} />
        </View>
      ))}
    </View>
    {valid ? <TrainingText>{t("training.timePreview", {
      first: difficultyAt(variant, 1, timing).durationMs / 1000,
      middle: Math.ceil(count / 2),
      middleTime: difficultyAt(variant, Math.ceil(count / 2), timing).durationMs / 1000,
      last: count, lastTime: difficultyAt(variant, count, timing).durationMs / 1000,
    })}</TrainingText> : <TrainingText>{t("training.invalidTiming", { seconds: maxTimingSeconds, levels: maxTimingInterval })}</TrainingText>}
    <SettingsActions valid={valid} save={() => onSave({ timing, system })} reset={reset} />
  </>;
}
