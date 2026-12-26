import { useThemedStyles, useThemePalette } from "../theme/useThemeStyles";
import { typography } from "../styles/typography";
import { useRouter } from "expo-router";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { useAppSettings } from "@/context/AppSettingsContext";
import { useHelp } from "@/context/HelpContext";
import HelpSpot from "@/components/help/HelpSpot";
import { useI18n, type TranslationKey } from "@/i18n";
import type { AppLanguage, InheritanceMode, AppTheme, MajorSystemLanguage } from "@/types/settings";
import { THEME_PALETTES } from "../theme/palette";

type ChoiceOption = {
  title: string;
  description: string;
  themePreview?: AppTheme;
};

const INHERITANCE_OPTIONS: ReadonlyArray<{
  value: InheritanceMode;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}> = [
  {
    value: "custom",
    titleKey: "settings.inheritanceCustom",
    descriptionKey: "settings.inheritanceCustomDescription",
  },
  {
    value: "allOn",
    titleKey: "settings.inheritanceAllOn",
    descriptionKey: "settings.inheritanceAllOnDescription",
  },
  {
    value: "allOff",
    titleKey: "settings.inheritanceAllOff",
    descriptionKey: "settings.inheritanceAllOffDescription",
  },
];

// Sprachbezeichnungen bewusst in der eigenen Sprache: auch nach dem
// Umschalten bleibt jede Option eindeutig erkennbar.
const LANGUAGE_OPTIONS: ReadonlyArray<{
  value: AppLanguage;
  nativeName: string;
  descriptionKey: TranslationKey;
}> = [
  {
    value: "de",
    nativeName: "Deutsch",
    descriptionKey: "settings.languageGermanDescription",
  },
  {
    value: "en",
    nativeName: "English",
    descriptionKey: "settings.languageEnglishDescription",
  },
];

const MAJOR_SYSTEM_OPTIONS: ReadonlyArray<{
  value: boolean;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}> = [
  { value: false, titleKey: "settings.majorSystemOff", descriptionKey: "settings.majorSystemOffDescription" },
  { value: true, titleKey: "settings.majorSystemOn", descriptionKey: "settings.majorSystemOnDescription" },
];

const MAJOR_SYSTEM_LANGUAGE_OPTIONS: ReadonlyArray<{
  value: MajorSystemLanguage;
  nativeName: string;
  descriptionKey: TranslationKey;
}> = [
  { value: "de", nativeName: "Deutsch", descriptionKey: "settings.majorSystemLanguageGermanDescription" },
  { value: "en", nativeName: "English", descriptionKey: "settings.majorSystemLanguageEnglishDescription" },
];

const THEME_OPTIONS: ReadonlyArray<{
  value: AppTheme;
  titleKey: TranslationKey;
  descriptionKey: TranslationKey;
}> = [
  { value: "classic", titleKey: "settings.themeClassic", descriptionKey: "settings.themeClassicDescription" },
  { value: "classicInverted", titleKey: "settings.themeClassicInverted", descriptionKey: "settings.themeClassicInvertedDescription" },
  { value: "nightBlue", titleKey: "settings.themeNightBlue", descriptionKey: "settings.themeNightBlueDescription" },
  { value: "warmBeige", titleKey: "settings.themeWarmBeige", descriptionKey: "settings.themeWarmBeigeDescription" },
];

function SettingsChoice({
  option,
  selected,
  disabled,
  lockedForHelp,
  onSelect,
}: {
  option: ChoiceOption;
  selected: boolean;
  disabled: boolean;
  lockedForHelp: boolean;
  onSelect: () => void;
}) {
  const styles = useThemedStyles(baseStyles);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${option.title}. ${option.description}`}
      accessibilityState={{ checked: selected, disabled: disabled || lockedForHelp }}
      disabled={disabled || lockedForHelp}
      onPress={onSelect}
      style={({ pressed }) => [
        styles.choice,
        selected && styles.choiceSelected,
        pressed && !disabled && styles.choicePressed,
        disabled && styles.choiceDisabled,
      ]}
    >
      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
      {option.themePreview && (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[styles.themePreview, { backgroundColor: THEME_PALETTES[option.themePreview].background }]}
        >
          <View style={[styles.themePreviewCard, { backgroundColor: THEME_PALETTES[option.themePreview].card }]}/>
          <View style={[styles.themePreviewButton, { backgroundColor: THEME_PALETTES[option.themePreview].action }]}/>
        </View>
      )}
      <View style={styles.choiceText}>
        <Text style={[styles.choiceTitle, selected && styles.choiceTitleSelected]}>
          {option.title}
        </Text>
        <Text style={styles.choiceDescription}>{option.description}</Text>
      </View>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const { settings, isLoaded, updateSettings } = useAppSettings();
  const { t } = useI18n();
  const { isHelpMode, selectedHelpId, selectHelp } = useHelp();
  const styles = useThemedStyles(baseStyles);
  const palette = useThemePalette();

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={16}
      onScroll={() => { if (selectedHelpId) selectHelp(null); }}
    >
      <View style={styles.headingArea}>
        <Text style={styles.title}>{t("settings.title")}</Text>
        <Text style={styles.subtitle}>
          {t("settings.subtitle")}
        </Text>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View style={styles.helpHeadingAnchor}>
            <Text style={styles.sectionTitle}>{t("settings.inheritance")}</Text>
            <HelpSpot id="settings.inheritance" />
          </View>
          <Text style={styles.phaseLabel}>{t("settings.inheritanceActive")}</Text>
        </View>
        <Text style={styles.sectionDescription}>
          {t("settings.inheritanceDescription")}
        </Text>

        <View style={styles.card}>
          {!isLoaded ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={palette.textMuted} />
              <Text style={styles.mutedText}>{t("common.loading")}</Text>
            </View>
          ) : (
            <View accessibilityRole="radiogroup" accessibilityLabel={t("settings.inheritance")} style={styles.optionGroup}>
              {INHERITANCE_OPTIONS.map((option) => (
                <SettingsChoice
                  key={option.value}
                  option={{ title: t(option.titleKey), description: t(option.descriptionKey) }}
                  selected={settings.inheritanceMode === option.value}
                  disabled={!isLoaded}
                  lockedForHelp={isHelpMode}
                  onSelect={() => updateSettings({ inheritanceMode: option.value })}
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.notice}>
          <Text style={styles.noticeHeading}>{t("settings.inheritanceNoticeTitle")}</Text>
          <Text style={styles.noticeText}>
            {t("settings.inheritanceNoticeText")}
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeading}>
          <View style={styles.helpHeadingAnchor}>
            <Text style={styles.sectionTitle}>{t("settings.language")}</Text>
            <HelpSpot id="settings.language" />
          </View>
          <Text style={styles.phaseLabel}>{t("settings.languageActive")}</Text>
        </View>
        <Text style={styles.sectionDescription}>
          {t("settings.languageDescription")}
        </Text>

        <View style={styles.card}>
          {!isLoaded ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={palette.textMuted} />
              <Text style={styles.mutedText}>{t("common.loading")}</Text>
            </View>
          ) : (
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={t("settings.appLanguage")}
              style={styles.optionGroup}
            >
              {LANGUAGE_OPTIONS.map((option) => (
                <SettingsChoice
                  key={option.value}
                  option={{
                    title: option.nativeName,
                    description: t(option.descriptionKey),
                  }}
                  selected={settings.language === option.value}
                  disabled={!isLoaded}
                  lockedForHelp={isHelpMode}
                  onSelect={() => updateSettings({ language: option.value })}
                />
              ))}
            </View>
          )}
        </View>
        <Text style={styles.sectionDescription}>
          {t("settings.languageRolloutNote")}
        </Text>
        {isLoaded && <View accessibilityRole="radiogroup" accessibilityLabel={t("settings.mnemonicLanguage")} style={styles.card}>
          <Text style={styles.sectionTitle}>{t("settings.mnemonicLanguage")}</Text>
          <SettingsChoice option={{ title: t("settings.mnemonicLanguageAutomatic"), description: t("settings.mnemonicLanguageAutomaticDescription") }}
            selected={!settings.mnemonicLanguage} disabled={!isLoaded} lockedForHelp={isHelpMode}
            onSelect={() => updateSettings({ mnemonicLanguage: null })} />
          {LANGUAGE_OPTIONS.map(option => <SettingsChoice key={option.value}
            option={{ title: option.nativeName, description: t("settings.mnemonicLanguageDescription") }}
            selected={settings.mnemonicLanguage === option.value} disabled={!isLoaded} lockedForHelp={isHelpMode}
            onSelect={() => updateSettings({ mnemonicLanguage: option.value })} />)}
        </View>}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("settings.majorSystem")}</Text>
        <Text style={styles.sectionDescription}>{t("settings.majorSystemDescription")}</Text>
        <View style={styles.card}>
          {!isLoaded ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={palette.textMuted} />
              <Text style={styles.mutedText}>{t("common.loading")}</Text>
            </View>
          ) : (
            <View accessibilityRole="radiogroup" accessibilityLabel={t("settings.majorSystem")} style={styles.optionGroup}>
              {MAJOR_SYSTEM_OPTIONS.map((option) => (
                <SettingsChoice
                  key={String(option.value)}
                  option={{ title: t(option.titleKey), description: t(option.descriptionKey) }}
                  selected={settings.majorSystemEnabled === option.value}
                  disabled={!isLoaded}
                  lockedForHelp={isHelpMode}
                  onSelect={() => updateSettings({ majorSystemEnabled: option.value })}
                />
              ))}
            </View>
          )}
        </View>
        {isLoaded && settings.majorSystemEnabled && (
          <>
            <Text style={styles.sectionTitle}>{t("settings.majorSystemLanguage")}</Text>
            <Text style={styles.sectionDescription}>{t("settings.majorSystemLanguageDescription")}</Text>
            <View style={styles.card}>
              <View
                accessibilityRole="radiogroup"
                accessibilityLabel={t("settings.majorSystemLanguage")}
                style={styles.optionGroup}
              >
                {MAJOR_SYSTEM_LANGUAGE_OPTIONS.map((option) => (
                  <SettingsChoice
                    key={option.value}
                    option={{ title: option.nativeName, description: t(option.descriptionKey) }}
                    selected={settings.majorSystemLanguage === option.value}
                    disabled={!isLoaded}
                    lockedForHelp={isHelpMode}
                    onSelect={() => updateSettings({
                      majorSystemLanguage: option.value,
                      majorSystemSecondaryLanguage: settings.majorSystemSecondaryLanguage === option.value
                        ? settings.majorSystemLanguage : settings.majorSystemSecondaryLanguage,
                    })}
                  />
                ))}
              </View>
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.helpHeadingAnchor}>
          <Text style={styles.sectionTitle}>{t("settings.appearance")}</Text>
          <HelpSpot id="settings.appearance" />
        </View>
        <Text style={styles.sectionDescription}>{t("settings.appearanceDescription")}</Text>
        <View style={styles.card}>
          {!isLoaded ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={palette.textMuted}/>
              <Text style={styles.mutedText}>{t("common.loading")}</Text>
            </View>
          ) : (
            <View accessibilityRole="radiogroup" accessibilityLabel={t("settings.appearance")} style={styles.optionGroup}>
              {THEME_OPTIONS.map(option => (
                <SettingsChoice
                  key={option.value}
                  option={{
                    title: t(option.titleKey),
                    description: t(option.descriptionKey),
                    themePreview: option.value,
                  }}
                  selected={settings.theme === option.value}
                  disabled={!isLoaded}
                  lockedForHelp={isHelpMode}
                  onSelect={() => updateSettings({ theme: option.value })}
                />
              ))}
            </View>
          )}
        </View>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          {t("settings.footerStorage")}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.navigate("/")}
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
        >
          <Text style={styles.backButtonText}>{t("settings.backToMode1")}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const baseStyles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: "#f4f4f4",
  },
  container: {
    width: "100%",
    maxWidth: 820,
    alignSelf: "center",
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 54,
    gap: 30,
  },
  headingArea: {
    gap: 8,
  },
  title: {
    ...typography.pageTitle,

    color: "#1c1c1c",
  },
  subtitle: {
    ...typography.body,

    color: "#686868",
  },
  section: {
    gap: 12,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 8,
  },
  // Der Punkt sitzt direkt an der Abschnittsueberschrift und scrollt mit.
  // Die Phase-Badges rechts bleiben an ihrer bisherigen Position.
  helpHeadingAnchor: {
    maxWidth: "100%", flexShrink: 1,
    position: "relative",
    alignSelf: "flex-start",
    paddingRight: 23,
  },
  sectionTitle: {
    ...typography.sectionTitle,

    color: "#222222",
  },
  phaseLabel: {
    ...typography.tiny,
    backgroundColor: "#e8e8e8",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: "#606060",

  },
  sectionDescription: {
    ...typography.label,
    color: "#666666",

  },
  card: {
    borderRadius: 14,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e7e7e7",
    overflow: "hidden",
  },
  optionGroup: {
    padding: 9,
    gap: 6,
  },
  choice: {
    minHeight: 72,
    paddingVertical: 13,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "transparent",
    borderRadius: 10,
  },
  choiceSelected: {
    backgroundColor: "#f2f2f2",
    borderColor: "#d4d4d4",
  },
  choicePressed: {
    backgroundColor: "#f5f5f5",
  },
  choiceDisabled: {
    opacity: 0.55,
  },
  radioOuter: {
    height: 20,
    width: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#9b9b9b",
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterSelected: {
    borderColor: "#292929",
  },
  radioInner: {
    height: 10,
    width: 10,
    borderRadius: 5,
    backgroundColor: "#292929",
  },
  themePreview: {
    width: 44,
    height: 38,
    borderRadius: 9,
    padding: 6,
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#dddddd",
  },
  themePreviewCard: { width: 29, height: 12, borderRadius: 4 },
  themePreviewButton: { width: 21, height: 7, borderRadius: 3 },
  choiceText: {
    flex: 1,
    gap: 4,
  },
  choiceTitle: {
    ...typography.bodyStrong,
    color: "#303030",

  },
  choiceTitleSelected: {
    color: "#101010",
  },
  choiceDescription: {
    ...typography.caption,
    color: "#777777",

  },
  loadingRow: {
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  mutedText: {
    ...typography.label,
    color: "#777777",

  },
  notice: {
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "#dddddd",
    backgroundColor: "#ededed",
    padding: 14,
    gap: 5,
  },
  noticeHeading: {
    ...typography.captionStrong,
    color: "#3a3a3a",

  },
  noticeText: {
    ...typography.caption,
    color: "#626262",

  },
  footer: {
    alignItems: "flex-start",
    gap: 16,
    paddingTop: 2,
  },
  footerText: {
    ...typography.tiny,

    color: "#858585",
  },
  backButton: {
    backgroundColor: "#272727",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 17,
  },
  backButtonPressed: {
    backgroundColor: "#444444",
  },
  backButtonText: {
    ...typography.button,

    color: "#ffffff",
  },
});
