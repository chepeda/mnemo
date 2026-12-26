import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { useAppSettings } from "../../context/AppSettingsContext";
import { useI18n } from "../../i18n";
import {
  defaultMajorAssignments,
  formatMajorAssignmentDraft,
  loadMajorAssignment,
  saveMajorAssignment,
  validateMajorAssignments,
  type MajorAssignmentProfile,
} from "../../services/majorAssignmentStorage";
import type { MajorSystemLanguage } from "../../types/settings";
import { encodeMajorWord } from "../../utils/majorPhonetics";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

const LANGUAGES: MajorSystemLanguage[] = ["de", "en"];
type Drafts = Partial<Record<MajorSystemLanguage, string[]>>;
type Profiles = Partial<Record<MajorSystemLanguage, MajorAssignmentProfile>>;

export default function MajorAssignmentScreen() {
  const router = useRouter();
  const { settings, isLoaded, updateSettings } = useAppSettings();
  const { t } = useI18n();
  const palette = useThemePalette();
  const language = settings.majorSystemLanguage;
  const [profiles, setProfiles] = useState<Profiles>({});
  const [drafts, setDrafts] = useState<Drafts>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [sampleWord, setSampleWord] = useState("Puppe");
  const draftsRef = useRef<Drafts>({});
  draftsRef.current = drafts;
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingSaves = useRef(0);
  const lastQueued = useRef<Partial<Record<MajorSystemLanguage, string>>>({});
  const mounted = useRef(true);
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, []);

  useEffect(() => {
    if (isLoaded && !settings.majorSystemEnabled) router.replace("/");
  }, [isLoaded, settings.majorSystemEnabled, router]);

  useEffect(() => {
    let active = true;
    void Promise.all(LANGUAGES.map((lang) => loadMajorAssignment(lang)))
      .then((loaded) => {
        if (!active) return;
        const nextProfiles: Profiles = { de: loaded[0], en: loaded[1] };
        setProfiles(nextProfiles);
        setDrafts({
          de: formatMajorAssignmentDraft(loaded[0].digits),
          en: formatMajorAssignmentDraft(loaded[1].digits),
        });
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError(t("major.assignmentLoadFailed"));
        setLoading(false);
      });
    return () => { active = false; };
    // Laden erfolgt nur einmal bei Mount; Sprachänderungen wechseln das gespeicherte Profil.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setSampleWord(language === "de" ? "Puppe" : "puppy");
    setConfirmReset(false);
    setError("");
    setMessage("");
  }, [language]);

  const profile = profiles[language];
  const draft = drafts[language];
  const changed = Boolean(profile && draft &&
    draft.join("|") !== formatMajorAssignmentDraft(profile.digits).join("|"));
  const validation = useMemo(() => draft ? validateMajorAssignments(draft) : null, [draft]);
  const wordTest = useMemo(() =>
    profile && sampleWord.trim() ? encodeMajorWord(sampleWord, language, profile.digits) : null,
    [profile, sampleWord, language],
  );

  const editRow = (digit: number, value: string) => {
    setDrafts((old) => ({
      ...old,
      [language]: old[language]?.map((row, index) => index === digit ? value : row),
    }));
    setError("");
    setMessage("");
  };

  const describeValidation = () => {
    if (!validation || validation.ok) return "";
    if (validation.reason === "missing") return t("major.assignmentMissing", { digit: validation.digit });
    if (validation.reason === "invalid") return t("major.assignmentInvalid", { digit: validation.digit, token: validation.token ?? "" });
    return t("major.assignmentDuplicate", {
      digit: validation.digit,
      otherDigit: validation.otherDigit ?? 0,
      token: validation.token ?? "",
    });
  };

  // Serial writes prevent quick edits and language switches from overwriting
  // a newer profile. Each language retains its independent revision counter.
  const queueSave = (
    targetLanguage: MajorSystemLanguage,
    nextDigits: string[][],
    snapshot: string[],
  ) => {
    const signature = JSON.stringify(snapshot);
    if (lastQueued.current[targetLanguage] === signature) return;
    lastQueued.current[targetLanguage] = signature;
    pendingSaves.current += 1;
    setSaving(true);
    setError("");
    saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
      try {
        const current = await loadMajorAssignment(targetLanguage);
        const formatted = formatMajorAssignmentDraft(nextDigits);
        // Unchanged values should not invalidate 1,000 existing MJ symbols.
        const same = formatted.join("|") === formatMajorAssignmentDraft(current.digits).join("|");
        const updated = same ? current
          : await saveMajorAssignment(targetLanguage, nextDigits, current.revision);
        if (!mounted.current) return;
        setProfiles((old) => ({ ...old, [targetLanguage]: updated }));
        setDrafts((old) => old[targetLanguage]?.join("|") === snapshot.join("|")
          ? { ...old, [targetLanguage]: formatted } : old);
        setConfirmReset(false);
      } catch {
        lastQueued.current[targetLanguage] = "";
        if (mounted.current) setError(t("major.assignmentSaveFailed"));
      } finally {
        pendingSaves.current -= 1;
        if (mounted.current && pendingSaves.current === 0) setSaving(false);
      }
    });
  };

  const flushAssignment = (targetLanguage: MajorSystemLanguage = language) => {
    const currentDraft = draftsRef.current[targetLanguage];
    if (!currentDraft) return;
    const result = validateMajorAssignments(currentDraft);
    if (!result.ok) return; // Incomplete edits remain visible for correction.
    queueSave(targetLanguage, result.digits, [...currentDraft]);
  };

  useEffect(() => {
    if (!profile || !draft || !changed || !validation?.ok) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => flushAssignment(language), 700);
    return () => { if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current); };
    // The debounce reacts only to changes of the current language's editor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, draft, profile, changed, validation]);

  const chooseLanguage = (chosen: MajorSystemLanguage) => {
    if (language === chosen) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    flushAssignment(language);
    setConfirmReset(false);
    // When making the former secondary language primary, swap their roles.
    // Both stored profiles remain exactly as they are.
    updateSettings({
      majorSystemLanguage: chosen,
      majorSystemSecondaryLanguage: settings.majorSystemSecondaryLanguage === chosen
        ? language : settings.majorSystemSecondaryLanguage,
    });
  };

  const toggleSecondary = () => {
    flushAssignment(language);
    updateSettings({
      majorSystemSecondaryLanguage: settings.majorSystemSecondaryLanguage
        ? null : language === "de" ? "en" : "de",
    });
  };

  const reset = () => {
    const digits = defaultMajorAssignments(language);
    const formatted = formatMajorAssignmentDraft(digits);
    setDrafts((old) => ({ ...old, [language]: formatted }));
    queueSave(language, digits, formatted);
    setConfirmReset(false);
  };

  if (!isLoaded || !settings.majorSystemEnabled) return null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.scrollContent}
      automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
    >
      <View style={styles.page}>
        <Text style={[styles.title, { color: palette.text }]}>{t("mode1.majorAssignment")}</Text>
        <Text style={[styles.description, { color: palette.textMuted }]}>{t("major.assignmentIntro")}</Text>
        <Text style={[styles.language, { color: palette.text }]}>{t("major.assignmentLanguageSelect")}</Text>
        <View style={styles.languageOptions}>
          {LANGUAGES.map((option) => (
            <Pressable key={option} accessibilityRole="button"
              accessibilityState={{ selected: language === option }}
              onPress={() => chooseLanguage(option)}
              style={[styles.languageOption, {
                backgroundColor: language === option ? palette.secondaryAction : palette.card,
                borderColor: language === option ? palette.accent : palette.border,
              }]}>
              <Text style={[styles.buttonText, { color: language === option ? palette.actionText : palette.text }]}>
                {option === "de" ? "Deutsch" : "English"}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={[styles.hint, { color: palette.textMuted }]}>{t("major.assignmentLanguageHint")}</Text>
        <View style={[styles.secondaryBox, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={[styles.language, { color: palette.text }]}>{t("major.secondaryTitle")}</Text>
          <Text style={[styles.hint, { color: palette.textMuted }]}>{t("major.secondaryHelp")}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel={t(settings.majorSystemSecondaryLanguage
            ? "major.secondaryRemove" : "major.secondaryAdd", {
              language: language === "de" ? "English" : "Deutsch",
            })}
            onPress={toggleSecondary}
            style={[styles.languageOption, {
              backgroundColor: settings.majorSystemSecondaryLanguage ? palette.secondaryAction : palette.panel,
              borderColor: palette.borderStrong,
            }]}>
            <Text style={[styles.buttonText, { color: palette.text }]}>
              {settings.majorSystemSecondaryLanguage
                ? t("major.secondaryRemoveNamed", {
                    language: settings.majorSystemSecondaryLanguage === "de" ? "Deutsch" : "English",
                  })
                : t("major.secondaryAdd", { language: language === "de" ? "English" : "Deutsch" })}
            </Text>
          </Pressable>
        </View>

        {loading ? <ActivityIndicator color={palette.accent} /> : !profile || !draft ? (
          <Text style={{ color: palette.danger }}>{error || t("major.assignmentLoadFailed")}</Text>
        ) : (
          <>
            <View style={[styles.table, { borderColor: palette.border, backgroundColor: palette.card }]}>
              {draft.map((value, digit) => (
                <View key={digit} style={[styles.row, digit > 0 && { borderTopWidth: 1, borderTopColor: palette.border }]}>
                  <Text style={[styles.digit, { color: palette.text }]}>{digit}</Text>
                  <TextInput
                    accessibilityLabel={`${digit} – ${t("major.assignmentConsonants")}`}
                    value={value}
                    onChangeText={(newValue) => editRow(digit, newValue)}
                    onBlur={() => flushAssignment(language)}
                    placeholder={t("major.assignmentPlaceholder")}
                    placeholderTextColor={palette.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    editable={true}
                    style={[styles.input, { color: palette.text, backgroundColor: palette.panel, borderColor: palette.borderStrong }]}
                  />
                </View>
              ))}
            </View>
            <Text style={[styles.hint, { color: palette.textMuted }]}>{t("major.assignmentFormatHint")}</Text>
            {changed && validation?.ok && <Text style={[styles.status, { color: palette.textMuted }]}>{t("major.assignmentAutosaving")}</Text>}
            {changed && validation && !validation.ok &&
              <Text accessibilityRole="alert" style={[styles.status, { color: palette.danger }]}>{describeValidation()}</Text>}
            {saving && <Text style={[styles.status, { color: palette.textMuted }]}>{t("major.assignmentSaving")}</Text>}
            {Boolean(error) && <Text accessibilityRole="alert" style={[styles.status, { color: palette.danger }]}>{error}</Text>}
            {Boolean(message) && <Text style={[styles.status, { color: palette.text }]}>{message}</Text>}

            <View style={styles.buttons}>
              <Pressable
                accessibilityRole="button"
                onPress={() => { setConfirmReset(true); setError(""); setMessage(""); }}
                style={[styles.button, { backgroundColor: palette.secondaryAction }]}
              >
                <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("major.assignmentRestore")}</Text>
              </Pressable>
            </View>
            {confirmReset && (
              <View style={[styles.confirmBox, { borderColor: palette.border, backgroundColor: palette.panel }]}>
                <Text style={[styles.description, { color: palette.text }]}>{t("major.assignmentRestoreConfirm")}</Text>
                <View style={styles.buttons}>
                  <Pressable accessibilityRole="button" onPress={reset}
                    style={[styles.button, { backgroundColor: palette.action }]}>
                    <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("common.confirm")}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => setConfirmReset(false)}
                    style={[styles.button, { backgroundColor: palette.secondaryAction }]}>
                    <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("common.cancel")}</Text>
                  </Pressable>
                </View>
              </View>
            )}
            <View style={[styles.previewSection, { borderColor: palette.border, backgroundColor: palette.card }]}>
              <Text style={[styles.previewTitle, { color: palette.text }]}>{t("major.validationTitle")}</Text>
              <Text style={[styles.hint, { color: palette.textMuted }]}>{t("major.validationIntro")}</Text>
              <TextInput
                accessibilityLabel={t("major.validationTitle")}
                value={sampleWord}
                onChangeText={setSampleWord}
                placeholder={t("major.validationWordPlaceholder")}
                placeholderTextColor={palette.textMuted}
                autoCorrect={false}
                style={[styles.input, { color: palette.text, backgroundColor: palette.panel, borderColor: palette.borderStrong }]}
              />
              {wordTest && (
                <>
                  <Text style={[styles.previewResult, { color: palette.text }]}>
                    {t("major.validationResult", { code: wordTest.status === "invalid" ? "—" : wordTest.code })}
                  </Text>
                  <Text style={[styles.hint, { color: wordTest.status === "invalid" ? palette.danger : palette.textMuted }]}>
                    {t(wordTest.status === "verified" ? "major.validationVerified"
                      : wordTest.status === "needsReview" ? "major.validationReview" : "major.validationInvalid")}
                  </Text>
                </>
              )}
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 34, paddingBottom: 90 },
  page: { width: "100%", maxWidth: 900, alignSelf: "center" },
  title: { ...typography.sectionTitle, marginBottom: 14 },
  description: { ...typography.body, marginBottom: 14 },
  language: { ...typography.bodyStrong, marginBottom: 8 },
  languageOptions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginBottom: 10 },
  languageOption: { borderWidth: 1, borderRadius: 10, minWidth: 120, minHeight: 44, alignItems: "center", justifyContent: "center", padding: 10 },
  secondaryBox: { borderWidth: 1, borderRadius: 12, padding: 12, marginBottom: 16, alignItems: "flex-start" },
  hint: { ...typography.caption, marginBottom: 14 },
  table: { borderWidth: 1, borderRadius: 14, overflow: "hidden", marginTop: 10, marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 10, paddingHorizontal: 14, gap: 12 },
  digit: { ...typography.monoLarge, width: 38, textAlign: "center" },
  input: { ...typography.input, flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 9 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6, marginBottom: 12 },
  button: { paddingHorizontal: 20, paddingVertical: 11, borderRadius: 10, minHeight: 44, alignItems: "center", justifyContent: "center" },
  buttonText: { ...typography.button },
  disabled: { opacity: 0.45 },
  confirmBox: { borderWidth: 1, borderRadius: 12, padding: 14, marginBottom: 16 },
  status: { ...typography.captionStrong, marginBottom: 12 },
  previewSection: { borderWidth: 1, borderRadius: 12, padding: 16, marginTop: 16, marginBottom: 12, gap: 8 },
  previewTitle: { ...typography.bodyStrong },
  previewResult: { ...typography.bodyStrong, marginTop: 6 },
});
