import { SymbolView } from "expo-symbols";
import { useState, type ComponentRef, type PropsWithChildren, type ReactNode, type Ref } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useI18n } from "../../i18n";
import type { LetterOptionDetails } from "../../services/training/listTrainerEngine";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

export function TrainingLayout({ title, children, onBack, onSettings, onExit, settingsView, overlay }: PropsWithChildren<{
  title: string; onBack?: () => void; onSettings?: () => void; onExit?: () => void; settingsView?: boolean; overlay?: ReactNode;
}>) {
  const { t } = useI18n();
  const palette = useThemePalette();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.shell, { backgroundColor: palette.background }]}>
    <ScrollView accessibilityElementsHidden={Boolean(overlay)} importantForAccessibility={overlay ? "no-hide-descendants" : "auto"}
      contentContainerStyle={[styles.content, { paddingBottom: Math.max(24, insets.bottom + 12) }]} automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled">
      <View style={styles.page}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[typography.display, styles.heading, { color: palette.text }]}>{title}</Text>
          {onExit ? <Pressable accessibilityRole="button" accessibilityLabel={t("training.leave")} onPress={onExit}
            style={[styles.icon, { borderColor: palette.border }]}>
            <SymbolView name={{ ios: "xmark", android: "close", web: "close" }} size={22} tintColor={palette.text} />
          </Pressable> : onSettings && <Pressable accessibilityRole="button" accessibilityLabel={t("training.settings")}
            onPress={onSettings} style={[styles.icon, { borderColor: palette.border }]}>
            <Text style={[typography.sectionTitle, { color: palette.text }]}>⚙</Text>
          </Pressable>}
        </View>
        {children}
        {onBack && <View style={styles.footer}>
          <Pressable accessibilityRole="button" accessibilityLabel={t(settingsView ? "training.backToMode" : "training.back")}
            onPress={onBack} style={[styles.icon, { borderColor: palette.border }]}>
            <Text style={[typography.sectionTitle, { color: palette.text }]}>{"\u2190"}</Text>
          </Pressable>
        </View>}
      </View>
    </ScrollView>
    {overlay}
    </View>
  );
}

export function TrainingText({ children }: PropsWithChildren) {
  const palette = useThemePalette();
  return <Text style={[typography.body, { color: palette.text }]}>{children}</Text>;
}

export function TrainingLetterLabel({ glyph, details, color }: { glyph: string; details: LetterOptionDetails; color?: string }) {
  const palette = useThemePalette();
  const textColor = color ?? palette.text;
  return <View style={styles.letterLabel}>
    <Text style={[typography.button, styles.glyph, { color: textColor }]}>{glyph}</Text>
    <Text style={[typography.body, styles.letterDescription, { color: textColor }]}>
      {`(${details.name}) · ${details.sourceName}`}
    </Text>
  </View>;
}

export function TrainingButton({ label, onPress, selected, primary, start, correct, disabled, prefix, controlRef, letter }: {
  label: string;
  onPress: () => void;
  selected?: boolean;
  primary?: boolean;
  start?: boolean;
  correct?: boolean;
  disabled?: boolean;
  prefix?: string;
  controlRef?: Ref<ComponentRef<typeof View>>;
  letter?: LetterOptionDetails;
}) {
  const palette = useThemePalette();
  const filled = selected || primary || start;
  const textColor = filled ? palette.actionText : palette.text;
  const [focused, setFocused] = useState(false);
  const spokenLabel = letter ? `${label} (${letter.name}) · ${letter.sourceName}` : label;
  return (
    <Pressable ref={controlRef} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      accessibilityRole="button" accessibilityLabel={prefix ? prefix + ". " + spokenLabel : spokenLabel}
      accessibilityState={{ selected, disabled }} disabled={disabled}
      onPress={onPress} style={({ pressed }) => [styles.button, prefix && styles.option, start && styles.start, {
        backgroundColor: filled ? (pressed ? palette.actionPressed : palette.action) : (pressed ? palette.panel : palette.card),
        borderColor: focused ? palette.accent : filled ? palette.action : palette.borderStrong,
        opacity: disabled && !correct ? 0.55 : 1,
      }, correct && { borderColor: palette.success, backgroundColor: palette.success + "22" }]}>
      {prefix && <Text style={[typography.button, styles.prefix, { color: palette.text }]}>{prefix}</Text>}
      {letter ? <TrainingLetterLabel glyph={label} details={letter} color={textColor} />
        : <Text style={[typography.button, prefix && styles.optionLabel, start && styles.startLabel, { color: textColor }]}>{label}</Text>}
    </Pressable>
  );
}

export function TrainingChoices<T extends string | number>({ title, choices, value, onChange }: {
  title: string;
  choices: readonly { value: T; label: string; disabled?: boolean }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.choices}>
      <TrainingText>{title}</TrainingText>
      <View style={styles.row}>
        {choices.map(choice => <TrainingButton key={choice.value} label={choice.label}
          selected={value === choice.value} disabled={choice.disabled} onPress={() => onChange(choice.value)} />)}
      </View>
    </View>
  );
}

export const trainingStyles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "flex-start", gap: 8 },
  panel: { padding: 16, borderWidth: 1, borderRadius: 16, gap: 10 },
  prompt: { ...typography.symbolLarge, textAlign: "left" },
});

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10 },
  heading: { flex: 1, minWidth: 0 },
  icon: { minWidth: 44, minHeight: 44, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  shell: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 16, paddingTop: 24 },
  footer: { marginTop: "auto", paddingTop: 12, alignItems: "flex-start" },
  page: { flexGrow: 1, width: "100%", maxWidth: 840, alignSelf: "center", gap: 16 },
  button: { minHeight: 44, justifyContent: "center", borderWidth: 2, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14, maxWidth: "100%" },
  start: { minHeight: 54, alignItems: "center" },
  startLabel: { letterSpacing: 1.2, textTransform: "uppercase" },
  option: { flexDirection: "row", alignItems: "center", gap: 10 },
  prefix: { width: 20, flexShrink: 0, textAlign: "center", writingDirection: "ltr" },
  letterLabel: { flexGrow: 1, flexShrink: 1, minWidth: 0, flexDirection: "row", alignItems: "flex-start", gap: 6 },
  glyph: { width: 24, flexShrink: 0, textAlign: "left", writingDirection: "ltr" },
  letterDescription: { flex: 1, minWidth: 0, textAlign: "left", writingDirection: "ltr" },
  optionLabel: { flex: 1 },
  choices: { gap: 8 },
  row: trainingStyles.row,
});
