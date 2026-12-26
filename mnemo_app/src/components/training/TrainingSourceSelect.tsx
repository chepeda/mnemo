import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Modal, Platform, Pressable, ScrollView, Text, View, useWindowDimensions } from "react-native";

import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import { TrainingButton } from "./TrainingLayout";

type Choice = { value: string; label: string; disabled?: boolean };
type Bounds = { x: number; y: number; height: number };

export default function TrainingSourceSelect({ label, countLabel, doneLabel, values, choices, onChange, disabled }: {
  label: string;
  countLabel: (count: number) => string;
  doneLabel: string;
  values: readonly string[];
  choices: readonly Choice[];
  onChange: (values: string[]) => Promise<void>;
  disabled: boolean;
}) {
  const palette = useThemePalette();
  const window = useWindowDimensions();
  const trigger = useRef<ComponentRef<typeof View>>(null);
  const panel = useRef<ComponentRef<typeof View>>(null);
  const [anchor, setAnchor] = useState<Bounds | null>(null);
  const [draft, setDraft] = useState<string[]>([]);
  const open = anchor !== null;
  const close = () => setAnchor(null);
  const insets = useSafeAreaInsets();
  const width = Math.min(420, window.width - insets.left - insets.right - 16);
  const short = window.height - insets.top - insets.bottom < 440;
  const below = anchor ? window.height - insets.bottom - anchor.y - anchor.height - 12 : 0;
  const above = anchor ? anchor.y - insets.top - 12 : 0;
  const opensAbove = below < 300 && above > below;
  const count = (selection: readonly string[]) => choices.filter(choice => selection.includes(choice.value)).length;

  useEffect(() => {
    if (!open || Platform.OS !== "web") return;
    const handleSpace = (event: KeyboardEvent) => {
      const target = event.target;
      const node = panel.current as unknown as HTMLElement | null;
      if (event.key !== " " || !(target instanceof HTMLElement) || !node?.contains(target) ||
        target.getAttribute("role") !== "checkbox") return;
      event.preventDefault();
      if (!event.repeat && target.getAttribute("aria-disabled") !== "true") target.click();
    };
    document.addEventListener("keydown", handleSpace);
    return () => document.removeEventListener("keydown", handleSpace);
  }, [open]);

  return <>
    <Pressable ref={trigger} accessibilityRole="button" accessibilityState={{ expanded: open, disabled }}
      accessibilityLabel={label + ", " + countLabel(count(values))} disabled={disabled}
      onPress={() => trigger.current?.measureInWindow((x, y, _width, height) => {
        setDraft([...values]);
        setAnchor({ x, y, height });
      })}
      style={({ pressed }) => ({
        alignSelf: "flex-start", minHeight: 44, justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8,
        borderWidth: 1, borderRadius: 12, borderColor: palette.borderStrong,
        backgroundColor: pressed ? palette.panel : palette.card, opacity: disabled ? 0.55 : 1,
      })}>
      <Text style={[typography.button, { color: palette.text }]}>{label} · {countLabel(count(values))} ▾</Text>
    </Pressable>
    {anchor && <Modal visible transparent onRequestClose={close}>
      <View style={{ flex: 1 }}>
        <Pressable accessible={false} importantForAccessibility="no" onPress={close}
          style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }} />
        <View ref={panel} accessibilityViewIsModal accessibilityLabel={label}
          style={{
            position: "absolute", width, maxHeight: Math.min(420, Math.max(100, opensAbove ? above : below)),
            left: Math.max(insets.left + 8, Math.min(anchor.x, window.width - width - insets.right - 8)),
            ...(short ? { top: insets.top + 8, maxHeight: window.height - insets.top - insets.bottom - 16 } : opensAbove ? { bottom: window.height - anchor.y + 4 } : { top: anchor.y + anchor.height + 4 }),
            padding: 8, gap: 6, backgroundColor: palette.card, borderColor: palette.borderStrong,
            borderWidth: 1, borderRadius: 12,
          }}>
          <Text accessibilityLiveRegion="polite" style={[typography.labelStrong, { color: palette.text }]}>{countLabel(count(draft))}</Text>
          <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }}>
            {choices.map(choice => {
              const checked = draft.includes(choice.value);
              return <Pressable key={choice.value} accessibilityRole="checkbox" accessibilityLabel={choice.label} disabled={choice.disabled}
                accessibilityState={{ checked, disabled: choice.disabled }}
                onPress={() => setDraft(current => current.includes(choice.value)
                  ? current.filter(value => value !== choice.value) : [...current, choice.value])}
                style={({ pressed }) => ({
                  flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44, padding: 8, borderRadius: 6,
                  backgroundColor: checked || pressed ? palette.mutedSurface : palette.card,
                })}>
                <Text accessible={false} style={[typography.bodyStrong, { width: 22, color: palette.text }]}>{checked ? "✓" : "○"}</Text>
                <Text style={[typography.body, { color: choice.disabled ? palette.textMuted : palette.text, flex: 1 }]}>{choice.label}</Text>
              </Pressable>;
            })}
          </ScrollView>
          <TrainingButton primary label={doneLabel} onPress={() => { close(); void onChange(draft); }} />
        </View>
      </View>
    </Modal>}
  </>;
}
