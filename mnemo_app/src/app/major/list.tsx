import { isPhoneLayout } from "../../utils/phoneLayout";
import { majorPositions, supplementalZeros } from "../../utils/numericPositions";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "expo-router";
import {
  useWindowDimensions, ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View,
} from "react-native";

import ListDownload from "../../components/export/ListDownload";
import { createMajorExportSnapshot } from "../../services/export/createExportSnapshot";
import { useAppSettings } from "../../context/AppSettingsContext";
import { useI18n } from "../../i18n";
import {
  loadMajorAssignment, defaultMajorAssignments, type MajorAssignmentProfile,
} from "../../services/majorAssignmentStorage";
import {
  MAJOR_DEFAULT_CATALOG_VERSION, isDefaultMajorAssignment, planMajorDefaultImport,
} from "../../services/majorDefaultCatalog";
import { initializeMajorDefaultsOnce } from "../../services/majorDefaultInitialization";
import {
  majorNumberSymbolSet, majorSymbolConflict, majorWordKey, loadMajorList, updateMajorList,
  type MajorListEntries, type MajorListEntry,
} from "../../services/majorListStorage";
import { assessManualMajorEntry, buildManualMajorEntry } from "../../services/majorManualEntry";
import { loadStoredLists } from "../../services/listStorage";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import type { MajorSystemLanguage } from "../../types/settings";

type Theme = ReturnType<typeof useThemePalette>;
type Translate = ReturnType<typeof useI18n>["t"];
const BLOCKS = Array.from({ length: 10 }, (_, i) => i * 100);

function MajorRow({
  value, entry, conflict, locations, invalid, busy, draft, onEdit, onBlur, t, palette,
}: {
  value: string;
  entry?: MajorListEntry;
  conflict: boolean;
  locations: string[];
  invalid: boolean;
  busy: boolean;
  draft?: string;
  onEdit: (value: string, word: string) => void;
  onBlur: () => void;
  t: Translate;
  palette: Theme;
}) {
  const phone = isPhoneLayout(useWindowDimensions());
  const edited = draft !== undefined;
  const word = draft ?? entry?.symbol ?? "";
  const usesEnglish = entry?.wordLanguage === "en" ||
    entry?.parts?.some((part) => part.wordLanguage === "en");
  return (
    <View style={[styles.row, phone && styles.phoneRow, { backgroundColor: palette.card }]}>
      <Text style={[styles.digit, { color: palette.text }]}>{value}</Text>
      <View style={[styles.entryColumn, phone && styles.phoneColumn]}>
        <TextInput
          accessibilityLabel={`${value} – ${t("major.listSymbol")}`}
          style={[styles.input, phone && styles.phoneColumn, { backgroundColor: palette.panel,
            borderColor: conflict || invalid ? palette.danger : palette.borderStrong,
            color: palette.text }]}
          placeholder={t("major.listWordPlaceholder")}
          placeholderTextColor={palette.textMuted}
          value={word}
          onChangeText={(text) => onEdit(value, text)}
          onBlur={onBlur}
          autoCorrect={false}
          editable={!busy}
        />
        {entry?.kind === "two_word_reserve" && !edited && (
          <Text style={[styles.preview, { color: palette.textMuted }]}>
            {t("major.catalogReserve", {
              first: entry.parts?.[0].symbol ?? "", second: entry.parts?.[1].symbol ?? "",
            })}
          </Text>
        )}
        {usesEnglish && !edited && (
          <Text style={[styles.preview, { color: palette.textMuted }]}>
            {t("major.listFallbackLanguage", { language: "English" })}
          </Text>
        )}
        {(conflict || invalid) && (
          <Text style={[styles.inlineError, { color: palette.danger }]}>
            {t(conflict ? "major.listConflict" : "major.listInvalid")}
            {locations.length > 0 && "\n" + t("mode1.majorPositions", { positions: locations.join(", ") })}
          </Text>
        )}
      </View>
    </View>
  );
}

export default function MajorListScreen() {
  const router = useRouter();
  const { settings, isLoaded } = useAppSettings();
  const { t, language: interfaceLanguage } = useI18n();
  const palette = useThemePalette();
  const language = settings.majorSystemLanguage;
  const secondaryLanguage = settings.majorSystemSecondaryLanguage;
  const [block, setBlock] = useState(0);
  const [profile, setProfile] = useState<MajorAssignmentProfile | null>(null);
  const [secondaryProfile, setSecondaryProfile] = useState<MajorAssignmentProfile | null>(null);
  const [entries, setEntries] = useState<MajorListEntries>({});
  const [numberSymbols, setNumberSymbols] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const exportLanguageKey = language + ":" + (secondaryLanguage ?? "");
  const [loadedLanguageKey, setLoadedLanguageKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const [editVersion, setEditVersion] = useState(0);
  const editTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAttempt = useRef("");
  const lock = useRef(false);
  const mounted = useRef(true);
  const liveLanguage = useRef(language);
  liveLanguage.current = language;
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (editTimer.current) clearTimeout(editTimer.current);
    };
  }, []);

  useEffect(() => {
    if (isLoaded && !settings.majorSystemEnabled) router.replace("/");
  }, [isLoaded, settings.majorSystemEnabled, router]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProfile(null);
    setEntries({});
    setSecondaryProfile(null);
    setDrafts({});
    lastAttempt.current = "";
    setConfirmRestore(false);
    setError("");
    setNotice("");
    void (async () => {
      const [assignment, secondary, lists] = await Promise.all([
        loadMajorAssignment(language),
        loadMajorAssignment(language === "de" ? "en" : "de"),
        loadStoredLists(),
      ]);
      const stored = await initializeMajorDefaultsOnce(language, secondaryLanguage === "en");
      if (!active) return;
      setProfile(assignment);
      setSecondaryProfile(secondary);
      setEntries(stored);
      setNumberSymbols(majorNumberSymbolSet(lists));
      setLoadedLanguageKey(language + ":" + (secondaryLanguage ?? ""));
      setLoading(false);
    })().catch(() => {
      if (active) { setError(t("major.listLoadError")); setLoading(false); }
    });
    return () => { active = false; };
  // Reloading after the fallback setting changes must not erase user edits.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language, secondaryLanguage]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const values = useMemo(() => majorPositions.slice(block === 0 ? 0 : block + supplementalZeros.length,
    block + 100 + supplementalZeros.length), [block]);
  const populated = Object.keys(entries).length;
  const populatedInBlock = values.filter((n) => Boolean(entries[String(n)])).length;
  const draftsInBlock = values.some((n) => drafts[String(n)] !== undefined);
  const customAssignment = (!!profile &&
    !isDefaultMajorAssignment(profile.digits, defaultMajorAssignments(language))) ||
    (language === "de" && secondaryLanguage === "en" && !!secondaryProfile &&
      !isDefaultMajorAssignment(secondaryProfile.digits, defaultMajorAssignments("en")));

  async function execute(
    action: (current: {
      assignment: MajorAssignmentProfile;
      stored: MajorListEntries;
      numberSymbols: Set<string>;
    }) => Promise<{ entries: MajorListEntries; message: string }>,
    quiet = false,
  ): Promise<boolean> {
    if (lock.current || !profile) return false;
    lock.current = true;
    if (quiet) setSavingEdits(true);
    else setBusy(true);
    setError("");
    if (!quiet) setNotice("");
    const startedFor = language;
    try {
      const [fresh, lists] = await Promise.all([
        loadMajorAssignment(startedFor), loadStoredLists(),
      ]);
      if (!mounted.current || liveLanguage.current !== startedFor) return false;
      if (fresh.revision !== profile.revision) {
        setProfile(fresh);
        throw new Error(t("major.listRevisionChanged"));
      }
      const occupied = majorNumberSymbolSet(lists);
      setNumberSymbols(occupied);
      let message = "";
      const saved = await updateMajorList(startedFor, async (stored) => {
        const result = await action({ assignment: fresh, stored, numberSymbols: occupied });
        message = result.message;
        return result.entries;
      });
      if (mounted.current && liveLanguage.current === startedFor) {
        setEntries(saved);
        if (message) setNotice(message);
      }
      return true;
    } catch (cause) {
      if (mounted.current && liveLanguage.current === startedFor) {
        setError(cause instanceof Error ? cause.message : t("major.listSaveError"));
      }
      return false;
    } finally {
      lock.current = false;
      if (mounted.current) {
        if (quiet) setSavingEdits(false);
        else setBusy(false);
      }
    }
  }

  const manualEntry = useCallback((word: string, value: string, assignment: MajorAssignmentProfile) =>
    buildManualMajorEntry(word, value, language, assignment,
      secondaryLanguage, secondaryProfile),
  [language, secondaryLanguage, secondaryProfile]);

  const editWord = (value: string, word: string) => {
    lastAttempt.current = "";
    setDrafts((prev) => ({ ...prev, [String(value)]: word }));
    setNotice("");
    setError("");
  };

  const commitDrafts = useCallback(() => {
    if (!profile || busy || savingEdits || lock.current) return;
    const snapshot = { ...draftsRef.current };
    const keys = Object.keys(snapshot);
    if (!keys.length) return;
    const signature = JSON.stringify(snapshot);
    if (signature === lastAttempt.current) return;
    const usable = keys.filter((key) => {
      const symbol = snapshot[key].trim();
      if (!symbol) return true;
      const proposed = manualEntry(symbol, key, profile);
      return proposed !== null &&
        !majorSymbolConflict(proposed.symbol, key, entries, numberSymbols) &&
        !keys.some((other) => other !== key &&
          majorWordKey(snapshot[other]) === majorWordKey(proposed.symbol));
    });
    if (!usable.length) return;
    lastAttempt.current = signature;
    void execute(async ({ assignment, stored, numberSymbols: occupied }) => {
      const next = { ...stored };
      for (const key of usable) {
        const symbol = snapshot[key].trim();
        if (!symbol) { delete next[key]; continue; }
        const proposed = manualEntry(symbol, key, assignment);
        if (!proposed) throw new Error(t("major.listInvalid"));
        if (majorSymbolConflict(proposed.symbol, key, next, occupied)) {
          throw new Error(t("major.listDuplicate"));
        }
        next[key] = proposed;
      }
      return { entries: next, message: "" };
    }, true).then((saved) => {
      if (saved) setDrafts((old) => {
        const next = { ...old };
        for (const key of usable) if (next[key] === snapshot[key]) delete next[key];
        return next;
      });
    });
  // execute rechecks assignments and reads storage in its write queue.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile, busy, savingEdits, language, entries, numberSymbols, manualEntry]);

  useEffect(() => {
    if (!Object.keys(drafts).length || loading || !profile || savingEdits || busy) return;
    if (editTimer.current) clearTimeout(editTimer.current);
    editTimer.current = setTimeout(commitDrafts, 700);
    return () => { if (editTimer.current) clearTimeout(editTimer.current); };
  }, [drafts, loading, profile, savingEdits, busy, commitDrafts, editVersion]);

  const flushOnBlur = () => {
    if (editTimer.current) clearTimeout(editTimer.current);
    if (error) lastAttempt.current = "";
    setEditVersion((previous) => previous + 1);
    commitDrafts();
  };

  const restoreBlock = () => {
    if (!profile || busy || savingEdits || draftsInBlock || language !== "de") return;
    const chosenBlock = block;
    void execute(async ({ assignment, stored, numberSymbols: occupied }) => {
      const [englishAssignment, englishEntries] = await Promise.all([
        loadMajorAssignment("en"), loadMajorList("en"),
      ]);
      const allowEnglish = secondaryLanguage === "en";
      if (!isDefaultMajorAssignment(assignment.digits, defaultMajorAssignments("de")) ||
        (allowEnglish && !isDefaultMajorAssignment(
          englishAssignment.digits, defaultMajorAssignments("en")))) {
        throw new Error(t("major.catalogCustomAssignment"));
      }
      const blocked = new Set(occupied);
      for (const entry of Object.values(englishEntries)) blocked.add(majorWordKey(entry.symbol));
      const remaining = Object.fromEntries(Object.entries(stored).filter(([key]) =>
        supplementalZeros.includes(key) || Number(key) < chosenBlock || Number(key) >= chosenBlock + 100));
      const restored = planMajorDefaultImport({
        start: chosenBlock, current: remaining, blockedWords: blocked, allowEnglish,
        deAssignmentRevision: assignment.revision,
        enAssignmentRevision: englishAssignment.revision,
      });
      return { entries: restored.entries, message: t("major.catalogRestored", {
        count: restored.added, start: chosenBlock, end: chosenBlock + 99,
      }) };
    }).then((success) => { if (success) setConfirmRestore(false); });
  };

  if (!isLoaded || !settings.majorSystemEnabled) return null;

  const canDownload = !loading && !busy && loadedLanguageKey === exportLanguageKey && profile !== null;
  const header = (
    <View style={styles.heading}>
      <View style={styles.titleRow}>
        <Text style={[styles.title, { color: palette.text }]}>{t("mode1.majorList")}</Text>
        <ListDownload key={exportLanguageKey} disabled={!canDownload}
          createSnapshot={() => {
            if (!canDownload || !profile) return null;
            const profiles = [{ language, profile }];
            // Existing fallback words can outlive the fallback setting.
            if (secondaryProfile) profiles.push({ language: language === "de" ? "en" : "de", profile: secondaryProfile });
            return createMajorExportSnapshot({
              name: t("mode1.majorList"), interfaceLanguage, language, secondaryLanguage,
              entries, drafts: draftsRef.current, profiles,
            });
          }}
        />
      </View>
      <Text style={[styles.intro, { color: palette.textMuted }]}>{t("major.listIntro")}</Text>
      {language === "de" && <Text style={[styles.intro, { color: palette.textMuted }]}>
        {t("major.catalogReviewNotice")}
      </Text>}
      <Text style={[styles.intro, { color: palette.textMuted }]}>
        {language === "de" ? "Deutsch" : "English"}
        {secondaryLanguage ? ` · ${secondaryLanguage === "en" ? "English" : "Deutsch"} als Ersatzsprache` : ""}
      </Text>
      {language === "en" && (
        <Text style={[styles.intro, { color: palette.textMuted }]}>{t("major.catalogEnglishPending")}</Text>
      )}
      {customAssignment && (
        <Text style={[styles.intro, { color: palette.danger }]}>{t("major.catalogCustomAssignment")}</Text>
      )}
      {profile && <Text style={[styles.intro, { color: palette.textMuted }]}>
        {t("major.listSummary", { total: majorPositions.length, count: populated })}
      </Text>}
      <View style={styles.blocks}>
        {BLOCKS.map((start) => (
          <Pressable key={start} accessibilityRole="button" disabled={busy}
            onPress={() => { setBlock(start); setNotice(""); setConfirmRestore(false); }}
            style={[styles.blockButton, {
              borderColor: start === block ? palette.accent : palette.border,
              backgroundColor: start === block ? palette.secondaryAction : palette.card,
            }, busy && styles.disabled]}>
            <Text style={{ color: start === block ? palette.actionText : palette.text, fontWeight: "600" }}>
              {start}–{start + 99}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.countsRow}>
        <Text style={[styles.countsText, { color: palette.text }]}>
          {t("major.listBlockCount", { total: values.length, count: populatedInBlock })}
        </Text>
        <Text style={[styles.countsText, { color: palette.textMuted }]}>
          {t("major.listTotalCount", { total: majorPositions.length, count: populated })}
        </Text>
      </View>
      {language === "de" && (
        <Pressable accessibilityRole="button"
          disabled={busy || savingEdits || loading || draftsInBlock || customAssignment}
          onPress={() => setConfirmRestore(true)}
          style={[styles.restoreButton, { borderColor: palette.borderStrong, backgroundColor: palette.card },
            (busy || savingEdits || loading || draftsInBlock || customAssignment) && styles.disabled]}>
          <Text style={[styles.buttonText, { color: palette.text, textAlign: "center" }]}>
            {t("major.catalogRestoreButton")}
          </Text>
        </Pressable>
      )}
      {confirmRestore && language === "de" && (
        <View style={[styles.confirmBox, { borderColor: palette.border, backgroundColor: palette.card }]}>
          <Text style={{ color: palette.text }}>{t("major.catalogRestoreConfirm", {
            start: block, end: block + 99, version: MAJOR_DEFAULT_CATALOG_VERSION,
          })}</Text>
          {!secondaryLanguage && <Text style={[styles.intro, { color: palette.textMuted }]}>
            {t("major.catalogNoFallback")}
          </Text>}
          <View style={styles.actionRow}>
            <Pressable accessibilityRole="button" disabled={busy || savingEdits} onPress={restoreBlock}
              style={[styles.smallButton, { backgroundColor: palette.action }]}>
              <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("major.catalogApplyRestore")}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setConfirmRestore(false)}
              style={[styles.smallButton, { backgroundColor: palette.secondaryAction }]}>
              <Text style={[styles.buttonText, { color: palette.actionText }]}>{t("common.cancel")}</Text>
            </Pressable>
          </View>
        </View>
      )}
      <Text style={[styles.intro, { color: palette.textMuted }]}>{t("major.listHelp")}</Text>
      {savingEdits && <Text style={[styles.intro, { color: palette.textMuted }]}>{t("major.listSaving")}</Text>}
      {Boolean(error) && <Text accessibilityRole="alert" style={[styles.notice, { color: palette.danger }]}>{error}</Text>}
      {Boolean(notice) && <Text style={[styles.notice, { color: palette.text }]}>{notice}</Text>}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: palette.background }}
      contentContainerStyle={styles.container}
      automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled"
      data={loading || !profile ? [] : values}
      keyExtractor={(item) => String(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={loading ? <ActivityIndicator color={palette.accent} /> :
        <Text style={{ color: palette.danger }}>{error || t("major.listLoadError")}</Text>}
      renderItem={({ item }) => {
        if (!profile) return null;
        const key = String(item);
        const candidate = drafts[key] ?? entries[key]?.symbol ?? "";
        const existing = entries[key];
        const usesEnglish = existing?.wordLanguage === "en" ||
          existing?.parts?.some((part) => part.wordLanguage === "en");
        const catalogStale = existing?.source === "default" && (
          !isDefaultMajorAssignment(profile.digits, defaultMajorAssignments(language)) ||
          (usesEnglish && (!secondaryProfile || !isDefaultMajorAssignment(
            secondaryProfile.digits, defaultMajorAssignments("en"))))
        );
        // Recheck saved manual choices as well as drafts, so a warning remains
        // visible after autosave, reloading, or changing the sound assignment.
        const checkManual = drafts[key] !== undefined || existing?.source === "manual";
        const invalidManual = checkManual && !supplementalZeros.includes(key) && Boolean(candidate.trim()) &&
          !assessManualMajorEntry(candidate, item, language, profile,
            secondaryLanguage, secondaryProfile)?.soundMatches;
        const conflict = Boolean(candidate.trim()) && (
          majorSymbolConflict(candidate, key, entries, numberSymbols) ||
          Object.entries(drafts).some(([other, word]) =>
            other !== key && majorWordKey(word) === majorWordKey(candidate))
        );
        const locations = conflict ? [...new Set([...Object.keys(entries), ...Object.keys(drafts)])]
          .filter(other => other !== key && [entries[other]?.symbol, drafts[other]].some(word =>
            word && majorWordKey(word) === majorWordKey(candidate)))
          .map(other => language.toUpperCase() + " · " + other) : [];
        return (
          <MajorRow locations={locations}
            value={item} entry={existing} conflict={conflict}
            invalid={Boolean((drafts[key] === undefined && catalogStale) || invalidManual)} busy={busy}
            draft={drafts[key]} onEdit={editWord} onBlur={flushOnBlur}
            t={t} palette={palette}
          />
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 28, paddingBottom: 100, width: "100%", maxWidth: 1000, alignSelf: "center" },
  heading: { gap: 10, marginBottom: 18 },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  title: { ...typography.sectionTitle, flex: 1, minWidth: 0 },
  intro: { ...typography.caption },
  blocks: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginVertical: 8 },
  blockButton: { minWidth: 110, minHeight: 44, padding: 12, borderRadius: 10, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  countsRow: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  restoreButton: { minHeight: 46, padding: 12, borderWidth: 1, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  countsText: { fontSize: 14, fontWeight: "600" },
  buttonText: { ...typography.button },
  notice: { ...typography.caption, marginVertical: 3 },
  row: { flexDirection: "row", alignItems: "flex-start", borderRadius: 10, padding: 10, gap: 10, marginBottom: 8 },
  phoneRow: { flexDirection: "column", alignItems: "stretch", gap: 6 },
  phoneColumn: { width: "100%", flexGrow: 0, flexBasis: "auto", minHeight: 44 },
  digit: { ...typography.symbolValue, width: 90 },
  entryColumn: { flex: 1, minWidth: 0, gap: 4 },
  input: { ...typography.input, flex: 1, minWidth: 0, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10 },
  inlineError: { ...typography.tiny },
  preview: { ...typography.caption },
  smallButton: { minHeight: 44, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, alignItems: "center", justifyContent: "center" },
  disabled: { opacity: 0.45 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginVertical: 4 },
  confirmBox: { borderRadius: 12, borderWidth: 1, padding: 14, gap: 10 },
});
