import { useEffect } from "react";
import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useAppSettings } from "../../context/AppSettingsContext";
import { useI18n } from "../../i18n";
import { typography } from "../../styles/typography";
import { useThemePalette } from "../../theme/useThemeStyles";

type MajorPageKind = "assignment" | "list";

/** M3: eigene Navigationsziele, noch keine echten MJ-Daten oder KI-Aufrufe. */
export default function MajorPlaceholder({ kind }: { kind: MajorPageKind }) {
  const router = useRouter();
  const { settings, isLoaded } = useAppSettings();
  const { t } = useI18n();
  const palette = useThemePalette();

  useEffect(() => {
    if (isLoaded && !settings.majorSystemEnabled) router.replace("/");
  }, [isLoaded, settings.majorSystemEnabled, router]);

  if (!isLoaded || !settings.majorSystemEnabled) return null;

  const title = kind === "assignment" ? t("mode1.majorAssignment") : t("mode1.majorList");
  const description = kind === "assignment"
    ? t("major.placeholderAssignment")
    : t("major.placeholderList");
  const languageName = settings.majorSystemLanguage === "de" ? "Deutsch" : "English";

  return (
    <ScrollView style={{ flex: 1, backgroundColor: palette.background }} contentContainerStyle={styles.scrollContent}>
      <View style={styles.page}>
        <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
        <Text style={[styles.description, { color: palette.text }]}>{description}</Text>
        <Text style={[styles.hint, { color: palette.textMuted }]}>
          {t("major.placeholderLanguage")}: {languageName}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 34, paddingBottom: 90 },
  page: { width: "100%", maxWidth: 900, alignSelf: "center" },
  title: { ...typography.sectionTitle, marginBottom: 16 },
  description: { ...typography.body, marginBottom: 20 },
  hint: { ...typography.caption },
});
