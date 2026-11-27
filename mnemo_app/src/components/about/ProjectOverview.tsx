import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { useHelp } from "../../context/HelpContext";
import { useI18n, type TranslationKey } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

type Milestone = { id: string; title: TranslationKey; body: TranslationKey; available: boolean };

const MILESTONES: readonly Milestone[] = [
  { id: "lists", title: "about.project.milestoneListsTitle", body: "about.project.milestoneListsBody", available: true },
  { id: "training", title: "about.project.milestoneTrainingTitle", body: "about.project.milestoneTrainingBody", available: false },
  { id: "dreamscapes", title: "about.project.milestoneDreamscapesTitle", body: "about.project.milestoneDreamscapesBody", available: false },
];

/**
 * I4 – Projektportrait: keine Annahmen über Betreiber, Team oder Veröffentlichung.
 * Die Antworten funktionieren ohne Netzwerk, AI-Zugriff oder Datenspeicherung.
 */
export default function ProjectOverview() {
  const { t } = useI18n();
  const router = useRouter();
  const palette = useThemePalette();
  const { width } = useWindowDimensions();
  const compact = width < 390;
  const { isHelpMode } = useHelp();

  return (
    <View style={styles.container}>
      <View style={[styles.hero, compact && styles.heroCompact, { backgroundColor: palette.panel, borderColor: palette.borderStrong }]}>
        <Text style={[styles.overline, { color: palette.textMuted }]}>{t("about.project.heroOverline")}</Text>
        <Text style={[styles.heroTitle, { color: palette.text }]}>{t("about.project.heroTitle")}</Text>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.project.heroBody")}</Text>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.project.missionBody")}</Text>
        <Text style={[styles.body, { color: palette.text }]}>{t("about.project.imaginationBody")}</Text>
        <View style={[styles.methodInvitation, { borderTopColor: palette.borderStrong }]}>
          <Text style={[styles.body, { color: palette.text }]}>{t("about.project.methodLinkIntro")}</Text>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={t("about.project.methodLinkButton")}
            accessibilityState={{ disabled: isHelpMode }}
            disabled={isHelpMode}
            onPress={() => router.push("/about/method")}
            style={[styles.methodButton, { backgroundColor: palette.action }]}
          >
            <Text style={[styles.methodButtonText, { color: palette.actionText }]}>{t("about.project.methodLinkButton")}</Text>
            <Text style={[styles.methodButtonArrow, { color: palette.actionText }]}>→</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>{t("about.project.roadmapTitle")}</Text>
        <Text style={[styles.bodyMuted, { color: palette.textMuted }]}>{t("about.project.roadmapIntro")}</Text>
        <View style={styles.timeline}>
          {MILESTONES.map((item, index) => (
            <View key={item.id} style={[styles.milestone, compact && styles.milestoneCompact, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <View style={[styles.milestoneNumber, { backgroundColor: palette.mutedSurface }]}>
                <Text style={[styles.numberText, { color: palette.text }]}>{index + 1}</Text>
              </View>
              <View style={styles.milestoneDetails}>
                <View style={styles.milestoneHeading}>
                  <Text style={[styles.cardTitle, styles.milestoneTitle, { color: palette.text }]}>{t(item.title)}</Text>
                  <View style={[styles.statusPill, { backgroundColor: item.available ? palette.action : palette.mutedSurface }]}>
                    <Text style={[styles.statusText, { color: item.available ? palette.actionText : palette.text }]}>
                      {t(item.available ? "about.project.statusAvailable" : "about.project.statusPlanned")}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.bodyMuted, { color: palette.textMuted }]}>{t(item.body)}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={[styles.note, { color: palette.textMuted }]}>{t("about.project.roadmapNote")}</Text>
      </View>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: "100%", gap: 30 },
  hero: { padding: 24, borderWidth: 1, borderRadius: 18, gap: 12 },
  heroCompact: { padding: 15 },
  methodInvitation: { borderTopWidth: 1, paddingTop: 16, gap: 12, alignItems: "flex-start" },
  methodButton: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 16, maxWidth: "100%" },
  methodButtonText: { ...typography.bodyStrong, flexShrink: 1 },
  methodButtonArrow: { ...typography.bodyStrong },
  overline: { ...typography.overline, letterSpacing: 1.5 },
  heroTitle: { ...typography.listTitle },
  body: { ...typography.body },
  bodyMuted: { ...typography.body },
  section: { gap: 14 },
  sectionTitle: { ...typography.sectionTitle },
  cardTitle: { ...typography.subheading },
  timeline: { gap: 12 },
  milestone: { flexDirection: "row", alignItems: "flex-start", padding: 18, borderWidth: 1, borderRadius: 16, gap: 14 },
  milestoneCompact: { padding: 13, gap: 10 },
  milestoneNumber: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  numberText: { ...typography.labelStrong },
  milestoneDetails: { flex: 1, gap: 8, minWidth: 0 },
  milestoneHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  milestoneTitle: { flexGrow: 1, flexBasis: 180 },
  statusPill: { borderRadius: 100, paddingHorizontal: 11, paddingVertical: 5 },
  statusText: { ...typography.captionStrong },
  note: { ...typography.caption },
});
