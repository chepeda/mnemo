import { useState, type PropsWithChildren } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { useI18n, type TranslationKey } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

type GuidePart = "foundation" | "application";

type Concept = { title: TranslationKey; body: TranslationKey };

const STAGES: readonly { title: TranslationKey; description: TranslationKey }[] = [
  { title: "about.method.guideEncode", description: "about.method.guideEncodeDesc" },
  { title: "about.method.guideConnect", description: "about.method.guideConnectDesc" },
  { title: "about.method.guideRecall", description: "about.method.guideRecallDesc" },
];

const ASSOCIATION_CONCEPTS: readonly Concept[] = [
  { title: "about.method.guidePairsTitle", body: "about.method.guidePairsBody" },
  { title: "about.method.guideVisualTitle", body: "about.method.guideVisualBody" },
  { title: "about.method.guidePegTitle", body: "about.method.guidePegBody" },
];

const DREAMSCAPE_CONCEPTS: readonly Concept[] = [
  { title: "about.method.guideLociTitle", body: "about.method.guideLociBody" },
  { title: "about.method.guideLinkingTitle", body: "about.method.guideLinkingBody" },
];

const TRAINING_CONCEPTS: readonly Concept[] = [
  { title: "about.method.guideActiveTitle", body: "about.method.guideActiveBody" },
  { title: "about.method.guideSpacedTitle", body: "about.method.guideSpacedBody" },
];

const EXAMPLE_STEPS: readonly { number: string; title: TranslationKey; body: TranslationKey }[] = [
  { number: "1", title: "about.method.guideExampleSegmentTitle", body: "about.method.guideExampleSegmentBody" },
  { number: "2", title: "about.method.guideExampleRecodeTitle", body: "about.method.guideExampleRecodeBody" },
  { number: "3", title: "about.method.guideExampleStoryTitle", body: "about.method.guideExampleStoryBody" },
  { number: "4", title: "about.method.guideExampleTestTitle", body: "about.method.guideExampleTestBody" },
];

type ModeAccordionProps = PropsWithChildren<{
  eyebrow?: TranslationKey;
  title: TranslationKey;
  tagline?: TranslationKey;
}>;

/** Die Überschrift bleibt sichtbar, auch wenn der Abschnitt zugeklappt ist. */
function ModeAccordion({ eyebrow, title, tagline, children }: ModeAccordionProps) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useI18n();
  const palette = useThemePalette();

  return (
    <View style={styles.section}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={eyebrow && tagline ? `${t(eyebrow)}. ${t(title)}. ${t(tagline)}` : t(title)}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(value => !value)}
        style={({ pressed }) => [styles.modeToggle, pressed && styles.modeTogglePressed]}
      >
        <View style={styles.modeHeading}>
          {eyebrow && <Text style={[styles.sectionOverline, { color: palette.textMuted }]}>{t(eyebrow)}</Text>}
          <Text style={[styles.sectionTitle, { color: palette.text }]}>{t(title)}</Text>
          {tagline && <Text style={[styles.tagline, { color: palette.accent }]}>{t(tagline)}</Text>}
        </View>
        <Text style={[styles.modeChevron, { color: palette.accent }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {expanded ? "▴" : "▾"}
        </Text>
      </Pressable>
      {expanded && <View style={styles.modeContent}>{children}</View>}
    </View>
  );
}

/** Inhaltliche Erklaerung der drei geplanten Mnemo-Modi; funktioniert ohne KI und Netzwerk. */
export default function LearningMethodGuide({ part }: { part: GuidePart }) {
  const { t } = useI18n();
  const palette = useThemePalette();
  const { width } = useWindowDimensions();
  const compact = width < 520;

  const concepts = (items: readonly Concept[]) => (
    <View style={styles.concepts}>
      {items.map(item => (
        <View
          key={item.title}
          style={[styles.conceptCard, compact && styles.conceptCardCompact, { backgroundColor: palette.card, borderColor: palette.border }]}
        >
          <Text style={[styles.conceptTitle, { color: palette.text }]}>{t(item.title)}</Text>
          <Text style={[styles.body, { color: palette.textMuted }]}>{t(item.body)}</Text>
        </View>
      ))}
    </View>
  );

  if (part === "foundation") {
    return (
      <View style={styles.guide}>
        <Text style={[styles.lead, { color: palette.text }]}>{t("about.method.guideLead")}</Text>
        <Text style={[styles.body, { color: palette.textMuted }]}>{t("about.method.guideFoundation")}</Text>
        <View style={styles.stages}>
          {STAGES.map(stage => (
            <View
              key={stage.title}
              style={[styles.stageCard, compact && styles.stageCardCompact, { backgroundColor: palette.panel, borderColor: palette.border }]}
            >
              <Text style={[styles.stageTitle, { color: palette.text }]}>{t(stage.title)}</Text>
              <Text style={[styles.caption, { color: palette.textMuted }]}>{t(stage.description)}</Text>
            </View>
          ))}
        </View>
        <Text style={[styles.expandPrompt, { color: palette.textMuted }]}>{t("about.method.guideExpandPrompt")}</Text>
        <ModeAccordion
          eyebrow="about.method.guideMode1Eyebrow"
          title="about.method.guideMode1Title"
          tagline="about.method.guideMode1Tagline"
        >
          <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode1Intro")}</Text>
          <View style={[styles.exampleHighlight, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}
            accessibilityRole="summary"
          >
            <Text style={[styles.exampleBig, { color: palette.text }]}>07 → {t("about.method.symbolLighthouse")}</Text>
            <Text style={[styles.exampleBig, { color: palette.text }]}>42 → {t("about.method.symbolElephant")}</Text>
            <Text style={[styles.exampleBig, { color: palette.text }]}>08 → {t("about.method.symbolRocket")}</Text>
            <Text style={[styles.caption, { color: palette.textMuted }]}>{t("about.method.guideMode1ExampleNote")}</Text>
          </View>
          {concepts(ASSOCIATION_CONCEPTS)}
          <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode1Conclusion")}</Text>
          <ModeAccordion title="about.method.guideMajorTitle">
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorIntro")}</Text>
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorEncoding")}</Text>
            <View style={[styles.exampleHighlight, { backgroundColor: palette.mutedSurface, borderColor: palette.border }]}>
              <Text style={[styles.caption, { color: palette.textMuted }]}>{t("about.method.guideMajorExampleNote")}</Text>
              <Text style={[styles.exampleBig, { color: palette.text }]}>{t("about.method.guideMajorExample32")}</Text>
              <Text style={[styles.exampleBig, { color: palette.text }]}>{t("about.method.guideMajorExample14")}</Text>
              <Text style={[styles.exampleBig, { color: palette.text }]}>{t("about.method.guideMajorExample99")}</Text>
            </View>
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorAssociations")}</Text>
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorApplication")}</Text>
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorSettings")}</Text>
            <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMajorCatalog")}</Text>
          </ModeAccordion>
        </ModeAccordion>
      </View>
    );
  }

  return (
    <View style={styles.guide}>
      <ModeAccordion
        eyebrow="about.method.guideMode2Eyebrow"
        title="about.method.guideMode2Title"
        tagline="about.method.guideMode2Tagline"
      >
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode2Intro")}</Text>
        {concepts(TRAINING_CONCEPTS)}
        <View style={[styles.examplePanel, { backgroundColor: palette.panel, borderColor: palette.borderStrong }]}
        >
          <Text style={[styles.conceptTitle, { color: palette.text }]}>{t("about.method.guideExampleTitle")}</Text>
          <Text style={[styles.exampleSequence, { color: palette.text }]}>074208 → 07 · 42 · 08</Text>
          <View style={styles.exampleSteps}>
            {EXAMPLE_STEPS.map(item => (
              <View key={item.number} style={styles.exampleStep}>
                <View style={[styles.exampleNumber, { backgroundColor: palette.action }]}
                >
                  <Text style={[styles.exampleNumberText, { color: palette.actionText }]}>{item.number}</Text>
                </View>
                <View style={styles.exampleStepCopy}>
                  <Text style={[styles.noteTitle, { color: palette.text }]}>{t(item.title)}</Text>
                  <Text style={[styles.body, { color: palette.textMuted }]}>{t(item.body)}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideChunkingNote")}</Text>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode2Transfer")}</Text>
      </ModeAccordion>
      <ModeAccordion
        eyebrow="about.method.guideMode3Eyebrow"
        title="about.method.guideMode3Title"
        tagline="about.method.guideMode3Tagline"
      >
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode3Intro")}</Text>
        {concepts(DREAMSCAPE_CONCEPTS)}
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode3Routes")}</Text>
        <View style={[styles.noteBox, { backgroundColor: palette.panel, borderColor: palette.borderStrong }]}
        >
          <Text style={[styles.noteTitle, { color: palette.text }]}>{t("about.method.guideMode3ExampleTitle")}</Text>
          <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode3ExampleBody")}</Text>
        </View>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.method.guideMode3Contrast")}</Text>
      </ModeAccordion>
    </View>
  );
}

const styles = StyleSheet.create({
  guide: { gap: 18, marginBottom: 24 },
  lead: { ...typography.bodyStrong, fontSize: 17, lineHeight: 27 },
  expandPrompt: { ...typography.body, lineHeight: 25, marginTop: 10, marginBottom: 4 },
  body: { ...typography.body, lineHeight: 25 },
  caption: { ...typography.caption },
  stages: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  stageCard: { flexGrow: 1, flexBasis: 180, padding: 16, gap: 6, borderRadius: 14, borderWidth: 1 },
  stageCardCompact: { flexBasis: "100%", padding: 13 },
  stageTitle: { ...typography.subheading },
  section: { gap: 15, marginTop: 18 },
  modeToggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16 },
  modeTogglePressed: { opacity: 0.78 },
  modeHeading: { gap: 5, flex: 1, minWidth: 0 },
  modeChevron: { fontSize: 23, lineHeight: 28, width: 28, textAlign: "center" },
  modeContent: { gap: 15 },
  sectionOverline: { ...typography.overline, letterSpacing: 1.3 },
  sectionTitle: { ...typography.sectionTitle, fontSize: 21, lineHeight: 30 },
  tagline: { ...typography.bodyStrong },
  exampleHighlight: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  exampleBig: { ...typography.monoLarge },
  concepts: { gap: 10 },
  conceptCard: { borderWidth: 1, borderRadius: 14, padding: 17, gap: 7 },
  conceptCardCompact: { padding: 13 },
  conceptTitle: { ...typography.subheading },
  noteBox: { borderWidth: 1, borderRadius: 14, padding: 17, gap: 9 },
  noteTitle: { ...typography.bodyStrong },
  examplePanel: { borderWidth: 1, borderRadius: 15, padding: 19, gap: 16 },
  exampleSequence: { ...typography.monoLarge, textAlign: "center" },
  exampleSteps: { gap: 16 },
  exampleStep: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  exampleNumber: { minWidth: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  exampleNumberText: { ...typography.captionStrong },
  exampleStepCopy: { flex: 1, gap: 4 },
});
