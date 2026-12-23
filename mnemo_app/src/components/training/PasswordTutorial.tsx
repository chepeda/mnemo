import { Modal, ScrollView, StyleSheet, Text, View } from "react-native";

import { useI18n, type TranslationKey } from "../../i18n";
import { passwordGroups } from "../../services/training/sequenceGenerator";
import { typography } from "../../styles/typography";
import { TrainingButton } from "./TrainingLayout";

const example = "A7k!B9m#2x";
const legend: readonly { label: TranslationKey; color: string }[] = [
  { label: "training.digits", color: "#92D6AE" },
  { label: "training.latinUppercase", color: "#82AAFF" },
  { label: "training.latinLowercase", color: "#C3A5EE" },
  { label: "mode1.specialCharacters", color: "#EDBD6C" },
];

export default function PasswordTutorial({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} transparent onRequestClose={onClose}>
      <ScrollView contentContainerStyle={styles.backdrop}>
        <View accessibilityViewIsModal style={styles.panel}>
          <Text accessibilityRole="header" style={[typography.sectionTitle, styles.text]}>{t("training.passwordHelp")}</Text>
          <Text style={[typography.body, styles.text]}>{t("training.passwordWarning")}</Text>
          <Text accessibilityLabel={example} style={typography.monoLarge}>
            {[...example].map((character, i) => <Text key={i} style={{
              color: legend[passwordGroups.findIndex(group => group.includes(character))].color,
            }}>{character}</Text>)}
          </Text>
          <Text style={[typography.body, styles.text]}>{t("training.passwordGroups")}</Text>
          {legend.map(item => <Text key={item.label} style={[typography.bodyStrong, { color: item.color }]}>{t(item.label)}</Text>)}
          <TrainingButton primary label={t("training.continue")} onPress={onClose} />
        </View>
      </ScrollView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flexGrow: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", padding: 16 },
  panel: { padding: 20, borderRadius: 16, gap: 12, backgroundColor: "#151A34", width: "100%", maxWidth: 480, alignSelf: "center" },
  text: { color: "#F8F9FF" },
});
