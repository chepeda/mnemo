import { useHelp } from "../../context/HelpContext";
import LearningMethodGuide from "./LearningMethodGuide";
import ProjectOverview from "./ProjectOverview";
import ResearchEvidence from "./ResearchEvidence";
import { useI18n, type TranslationKey } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";

type AboutSection = "method" | "research" | "project";

type PageCopy = {
  title: TranslationKey;
  intro: TranslationKey;
  cards: readonly { title: TranslationKey; body: TranslationKey }[];
  next: TranslationKey;
};

const CONTENT: Record<AboutSection, PageCopy> = {
  method: {
    title: "navigation.aboutMethod",
    intro: "about.method.intro",
    cards: [
      { title: "about.method.card1Title", body: "about.method.card1Body" },
      { title: "about.method.card2Title", body: "about.method.card2Body" },
    ],
    next: "about.method.next",
  },
  research: {
    title: "navigation.aboutResearch",
    intro: "about.research.intro",
    cards: [
      { title: "about.research.card1Title", body: "about.research.card1Body" },
      { title: "about.research.card2Title", body: "about.research.card2Body" },
    ],
    next: "about.research.next",
  },
  project: {
    title: "navigation.aboutProject",
    intro: "about.project.intro",
    cards: [
      { title: "about.project.card1Title", body: "about.project.card1Body" },
      { title: "about.project.card2Title", body: "about.project.card2Body" },
    ],
    next: "about.project.next",
  },
};

/** Gemeinsame, responsive Basis für die drei Informationsseiten. */
export default function AboutPage({ section }: { section: AboutSection }) {
  const palette = useThemePalette();
  const { t } = useI18n();
  const { selectedHelpId, selectHelp } = useHelp();
  const copy = CONTENT[section];
  const { width } = useWindowDimensions();
  const compact = width < 390;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: palette.background }]}
      contentContainerStyle={[styles.scrollContent, compact && styles.scrollContentCompact]}
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={32}
      onScroll={() => { if (selectedHelpId) selectHelp(null); }}
    >
      <View style={styles.page}>
        <Text style={[styles.eyebrow, { color: palette.textMuted }]}>{t("navigation.about")}</Text>
        <Text style={[styles.title, compact && styles.titleCompact, { color: palette.text }]}>{t(copy.title)}</Text>
        {section !== "method" && <Text style={[styles.intro, { color: palette.text }]}>{t(copy.intro)}</Text>}

        {section === "method" && <LearningMethodGuide part="foundation" />}
        {section === "method" && <LearningMethodGuide part="application" />}
        {section === "research" && <ResearchEvidence />}
        {section === "project" && <ProjectOverview />}
        {section !== "project" && <Text style={[styles.next, { color: palette.textMuted }]}>{t(copy.next)}</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 34, paddingBottom: 92 },
  scrollContentCompact: { paddingHorizontal: 12, paddingTop: 20 },
  page: { width: "100%", maxWidth: 900, alignSelf: "center" },
  eyebrow: { ...typography.overline, letterSpacing: 1.5, marginBottom: 10 },
  title: { ...typography.display, marginBottom: 18 },
  titleCompact: { fontSize: 29, lineHeight: 38 },
  intro: { ...typography.body, maxWidth: 700, marginBottom: 28 },
  sectionHeading: { ...typography.sectionTitle, marginTop: 28, marginBottom: 12 },
  cards: { gap: 14 },
  card: { borderRadius: 16, borderWidth: 1, padding: 22, gap: 10 },
  cardCompact: { padding: 15 },
  cardTitle: { ...typography.sectionTitle },
  cardBody: { ...typography.body },
  next: { ...typography.caption, marginTop: 22 },
});
