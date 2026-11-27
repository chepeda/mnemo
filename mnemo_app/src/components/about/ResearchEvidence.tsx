import { useState } from "react";
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { useHelp } from "../../context/HelpContext";
import { useI18n } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import {
  MNEMO_RELEVANT_STUDY_IDS,
  RESEARCH_CATALOG,
  RESEARCH_CATEGORIES,
  type ResearchStudy,
} from "./researchCatalog";

const byId = new Map<string, ResearchStudy>(RESEARCH_CATALOG.map(study => [study.id, study]));

const TEXT = {
  de: {
    overview: "Forschung nach Lernmethode",
    hint: "Wähle eine Methode, um kurze Forschungsergebnisse und ihre Originalquellen anzuzeigen.",
    open: "Aufklappen", close: "Zuklappen", source: "Originalquelle",
    featured: "Besonders relevant für Mnemo",
    featuredIntro: "Diese acht Arbeiten betreffen feste Zahl-Bild-Zuordnungen, bildhafte Assoziationen oder räumlich geordneten Abruf besonders direkt.",
    cautionTitle: "Wissenschaftliche Einordnung",
    caution: "Die Studien untersuchen bestimmte Techniken und Aufgaben, nicht die Mnemo-App. Weniger erforscht bedeutet nicht automatisch unwirksam. Einzelne Ergebnisse lassen sich nicht ohne Weiteres auf andere Inhalte übertragen.",
    meta: "Die Loci-Metaanalyse von Ondřej (2025) berichtet einen großen mittleren Effekt (d = 0,88), bewertet die Evidenzqualität aber als niedrig bis sehr niedrig.",
    linkError: "Der Quellenlink konnte nicht geöffnet werden. Bitte prüfe deine Verbindung.",
    note: "Thematisch zusammengestellte Studienauswahl, keine vollständige systematische Literaturübersicht. Einzelne Arbeiten erscheinen unter mehreren passenden Methoden.",
    why: "Bezug zu Mnemo",
  },
  en: {
    overview: "Research by learning method",
    hint: "Select a method to see concise findings and direct links to the original publications.",
    open: "Expand", close: "Collapse", source: "Original source",
    featured: "Especially relevant to Mnemo",
    featuredIntro: "These eight papers are especially relevant to fixed digit–image associations, interactive imagery, or ordered spatial recall.",
    cautionTitle: "Interpreting the evidence",
    caution: "These papers examine specific techniques and tasks, not the Mnemo app. Less researched does not necessarily mean ineffective. Findings do not automatically generalize to other tasks.",
    meta: "Ondřej's (2025) loci meta-analysis reported a large average effect (d = 0.88), but rated evidence quality low to very low.",
    linkError: "The source link could not be opened. Please check your connection.",
    note: "A topical selection of studies, not an exhaustive systematic review. Some publications appear under multiple relevant methods.",
    why: "Relevance to Mnemo",
  },
} as const;

const FEATURED_REASONS: Record<string, { de: string; en: string }> = {
  "pan-2023": { de: "Training mit 100 Zahl-Bild-Zuordnungen", en: "Training with 100 digit–image associations" },
  "hu-ericsson-2012": { de: "Zahl-Bild-Kodierung und Geschichten", en: "Digit–image encoding and stories" },
  "pan-2017": { de: "Zahl-Bild-Kodierung bei Gedächtnissportlern", en: "Digit–image encoding in memory athletes" },
  "bower-1970": { de: "Interaktive mentale Assoziationen", en: "Interactive mental associations" },
  "paivio-1967": { de: "Konkrete, bildhaft vorstellbare Abrufhinweise", en: "Concrete, imageable retrieval cues" },
  "roediger-1980": { de: "Geordneter Abruf mit Loci- und Peg-System", en: "Ordered retrieval with loci and peg systems" },
  "legge-2012": { de: "Virtuelle und vertraute Gedächtnispaläste", en: "Virtual and familiar memory palaces" },
  "dresler-2017": { de: "Trainierbarkeit räumlicher Mnemotechniken", en: "Trainability of spatial mnemonics" },
};

/** One paragraph, bibliographic citation, and a usable link for every paper. */
export default function ResearchEvidence() {
  const palette = useThemePalette();
  const { language } = useI18n();
  const lang = language === "en" ? "en" : "de";
  const text = TEXT[lang];
  const { isHelpMode } = useHelp();
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [linkError, setLinkError] = useState(false);

  const toggle = (id: string) => {
    setExpandedIds(prev => prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]);
  };

  const openSource = async (url: string) => {
    try {
      setLinkError(false);
      await Linking.openURL(url);
    } catch {
      setLinkError(true);
    }
  };

  const renderStudy = (study: ResearchStudy, key: string) => (
    <View key={key} style={[styles.study, { borderTopColor: palette.border }]}>
      <Text style={[styles.studySummary, { color: palette.text }]}>
        <Text style={styles.bold}>{study.authors} ({study.year}): </Text>
        {study.result[lang]}
      </Text>
      <Text selectable style={[styles.citation, { color: palette.textMuted }]}>
        {study.authors} ({study.year}). {study.title}. {study.publication}.
      </Text>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${text.source}: ${study.authors} (${study.year})`}
        accessibilityState={{ disabled: isHelpMode }}
        disabled={isHelpMode}
        onPress={() => { void openSource(study.url); }}
        style={[styles.sourceButton, { borderColor: palette.borderStrong, backgroundColor: palette.panel }]}
      >
        <Text style={[styles.sourceText, { color: palette.text }]}>{text.source} ↗</Text>
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.notice, compact && styles.compactPadding, { backgroundColor: palette.panel, borderColor: palette.borderStrong }]}>
        <Text style={[styles.noticeTitle, { color: palette.text }]}>{text.cautionTitle}</Text>
        <Text style={[styles.noteText, { color: palette.textMuted }]}>{text.caution}</Text>
      </View>

      <Text style={[styles.heading, { color: palette.text }]}>{text.overview}</Text>
      <Text style={[styles.noteText, { color: palette.textMuted }]}>{text.hint}</Text>

      {RESEARCH_CATEGORIES.map(category => {
        const expanded = expandedIds.includes(category.id);
        return (
          <View key={category.id} style={[styles.category, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={category.name[lang]}
              accessibilityHint={`${expanded ? text.close : text.open}: ${category.name[lang]}`}
              accessibilityState={{ expanded, disabled: isHelpMode }}
              disabled={isHelpMode}
              onPress={() => toggle(category.id)}
              style={[styles.categoryButton, compact && styles.compactPadding]}
            >
              <View style={styles.categoryTitleWrap}>
                <Text style={[styles.categoryTitle, { color: palette.text }]}>{category.name[lang]}</Text>
                <Text style={[styles.count, { color: palette.textMuted }]}>
                  {category.studies.length} {lang === "de" ? "Studien" : "studies"}
                </Text>
              </View>
              <Text style={[styles.chevron, { color: palette.accent }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                {expanded ? "▴" : "▾"}
              </Text>
            </Pressable>
            {expanded && (
              <View style={[styles.studyList, compact && styles.compactContent, { borderTopColor: palette.border }]}>
                {category.studies.map(id => {
                  const study = byId.get(id);
                  return study ? renderStudy(study, `${category.id}-${id}`) : null;
                })}
                {category.id === "loci" && <Text style={[styles.lociNote, { color: palette.textMuted }]}>{text.meta}</Text>}
              </View>
            )}
          </View>
        );
      })}

      <View style={[styles.featured, compact && styles.compactPadding, { backgroundColor: palette.panel, borderColor: palette.borderStrong }]}>
        <Text style={[styles.heading, { color: palette.text }]}>{text.featured}</Text>
        <Text style={[styles.noteText, { color: palette.textMuted }]}>{text.featuredIntro}</Text>
        {MNEMO_RELEVANT_STUDY_IDS.map(id => {
          const study = byId.get(id);
          if (!study) return null;
          return (
            <View key={id} style={[styles.featuredRow, { borderTopColor: palette.border }]}>
              <Text style={[styles.studySummary, { color: palette.text }]}>
                <Text style={styles.bold}>{study.authors} ({study.year}): </Text>
                {FEATURED_REASONS[id][lang]}
              </Text>
              <Text selectable style={[styles.citation, { color: palette.textMuted }]}>
                {study.title}. {study.publication}.
              </Text>
              <Pressable
                accessibilityRole="link"
                accessibilityLabel={`${text.source}: ${study.authors} (${study.year})`}
                accessibilityState={{ disabled: isHelpMode }}
                disabled={isHelpMode}
                onPress={() => { void openSource(study.url); }}
                style={styles.inlineSource}
              >
                <Text style={[styles.inlineSourceText, { color: palette.accent }]}>{text.source} ↗</Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {linkError && <Text accessibilityRole="alert" style={[styles.noteText, { color: palette.danger }]}>{text.linkError}</Text>}
      <Text style={[styles.noteText, { color: palette.textMuted }]}>{text.note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12, marginBottom: 22 },
  notice: { borderWidth: 1, borderRadius: 14, padding: 18, gap: 8, marginBottom: 7 },
  noticeTitle: { ...typography.subheading },
  heading: { ...typography.sectionTitle },
  noteText: { ...typography.body },
  category: { borderWidth: 1, borderRadius: 15, overflow: "hidden" },
  categoryButton: { minHeight: 76, paddingHorizontal: 18, paddingVertical: 15, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  categoryTitleWrap: { flex: 1, gap: 3 },
  categoryTitle: { ...typography.subheading },
  count: { ...typography.caption },
  chevron: { fontSize: 24, lineHeight: 28 },
  studyList: { paddingHorizontal: 17, paddingBottom: 18, borderTopWidth: 1 },
  study: { paddingTop: 15, paddingBottom: 5, gap: 7, borderTopWidth: 1 },
  studySummary: { ...typography.body },
  bold: { fontWeight: "700" },
  citation: { ...typography.caption },
  sourceButton: { alignSelf: "flex-start", borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8, minHeight: 40, borderRadius: 9, justifyContent: "center" },
  sourceText: { ...typography.caption, fontWeight: "700" },
  lociNote: { ...typography.caption, marginTop: 12 },
  featured: { borderWidth: 1, borderRadius: 15, padding: 18, gap: 11, marginTop: 10 },
  featuredRow: { borderTopWidth: 1, paddingTop: 12, gap: 3 },
  inlineSource: { alignSelf: "flex-start", minHeight: 35, justifyContent: "center" },
  inlineSourceText: { ...typography.caption, fontWeight: "700" },
  compactPadding: { padding: 13 },
  compactContent: { paddingHorizontal: 12 },
});
