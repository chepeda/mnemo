import { isPhoneLayout } from "../../utils/phoneLayout";
import { useThemedStyles, useThemePalette } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import { useHelp } from "../../context/HelpContext";
import HelpSpot from "../help/HelpSpot";
import { getLocalizedItemDescription } from "../../i18n/scienceMetadata";
import {
  ActivityIndicator,
  Platform,
  useWindowDimensions,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import type { InheritanceMode, AppLanguage } from "../../types/settings";
import {
  canChangeIndividualInheritance,
  isSharedInheritanceEnabled,
} from "../../utils/inheritanceMode";

import type {
  AssociationItem,
  ListSubtype,
  ListType,
  SavedList,
} from "../../types/lists";

import {
  getMnemonicConflict,
} from "../../utils/mnemonicValidation";

type Props = {
  items: AssociationItem[];

  inheritanceMode: InheritanceMode;
  settingsLoaded: boolean;

  selectedListType: ListType;

  selectedSubtype: ListSubtype;

  savedLists: SavedList[];
  majorSymbols: ReadonlySet<string>;

  editingListId:
    | string
    | null;

  regeneratingItemIds: ReadonlySet<string>;

  aiAvailable: boolean;
  loading: boolean;

  onChangeMnemonic:
    (
      itemId: string,
      mnemonicIndex: number,
      newMnemonic: string
    ) => void;

  onRegenerateMnemonic:
    (
      item: AssociationItem,
      mnemonicIndex: number
    ) => Promise<void>;

  onRemoveMnemonic:
    (
      itemId: string,
      mnemonicIndex: number
    ) => void;

  onAddMnemonic:
    (
      itemId: string
    ) => void;

    onToggleSharedInheritance:
      (
        itemId: string
      ) => void;

};

function formatValue(
  value: string, language: AppLanguage
) {
  if (/^0\d/.test(value)) return value;
  if (/^-?\d+$/.test(value)) {
    return Number(
      value
    ).toLocaleString(
      language === "en" ? "en-US" : "de-DE"
    );
  }

  return value;
}

export default function
MnemonicListEditor({
  items,
  inheritanceMode,
  settingsLoaded,
  selectedListType,
  selectedSubtype,
  savedLists,
  majorSymbols,
  editingListId,
  regeneratingItemIds,
  aiAvailable,
  loading,
  onChangeMnemonic,
  onRegenerateMnemonic,
  onRemoveMnemonic,
  onAddMnemonic,
  onToggleSharedInheritance,
  }: Props) {

  function isInheritedSharedMnemonic(
    item: AssociationItem,
    mnemonic: string
  ) {
    if (
      !isSharedInheritanceEnabled(item, inheritanceMode) ||
      !mnemonic.trim()
    ) {
      return false;
    }

    const normalizedMnemonic =
      mnemonic
        .trim()
        .toLowerCase();

    const sourceLists =
      editingListId
        ? savedLists.filter(
            (savedList) =>
              savedList.id !==
              editingListId
          )
        : savedLists;

    return sourceLists.some(
      (savedList) =>
        savedList.items.some(
          (savedItem) =>
            savedItem.sharedOperatorKey ===
              item.sharedOperatorKey &&
            isSharedInheritanceEnabled(savedItem, inheritanceMode) &&
            savedItem.mnemonics.some(
              (savedMnemonic) =>
                savedMnemonic
                  .trim()
                  .toLowerCase() ===
                normalizedMnemonic
            )
        )
    );
  }
  const { t, language } = useI18n();
  const styles = useThemedStyles(baseStyles);
  const viewport = useWindowDimensions();
  const compactPhone = isPhoneLayout(viewport);
  const palette = useThemePalette();
  const { isHelpMode } = useHelp();
  // Zeilenbezogene Hilfe nur einmal je Aktion zeigen – auch bei langen Listen.
  const helpExampleId = items[0]?.id;
  const helpInheritanceId = items.find(item => Boolean(item.sharedOperatorKey))?.id;
  const helpRemoveId = items.find(item => item.mnemonics.length > 1)?.id;
  return (
    <View
      style={
        styles.symbolList
      }
    >
      {items.length === 0 &&
      !loading ? (
        <Text
          style={
            styles.emptyText
          }
        >
          {t("mode1.noList")}
        </Text>
      ) : (
        items.map((item) => {
          const valueDescription =
            getLocalizedItemDescription(item, selectedSubtype, language);

          const isCodeSubtype =
            selectedSubtype ===
              "bashCommands" ||
            selectedSubtype ===
              "gitBashCommands" ||
            selectedSubtype ===
              "pythonFunctions" ||
            selectedSubtype ===
              "codingSyntax";

          const nativeNonNumber = compactPhone && selectedListType !== "numbers";
          const inlineAddMnemonic = compactPhone && item.mnemonics.length > 0;
          const nativeHeaderInheritance = nativeNonNumber && Boolean(item.sharedOperatorKey) && item.mnemonics.length > 0;
          const webAlignedMnemonics = !compactPhone && Platform.OS === "web" && item.mnemonics.length > 1;
          const webFooterInheritance = !compactPhone && Platform.OS === "web" && selectedListType !== "numbers" && Boolean(item.sharedOperatorKey) && item.mnemonics.length > 0;
          const addMnemonicControl = (
            <View style={[styles.addHelpAnchor, inlineAddMnemonic && styles.nativeInlineAddAnchor, webFooterInheritance && styles.webFooterAddAnchor]}>
            <Pressable
              style={[styles.addMnemonicButton, inlineAddMnemonic && styles.nativeInlineAddButton]}
              disabled={isHelpMode}
              onPress={() =>
                onAddMnemonic(
                  item.id
                )
              }
            >
              <Text
                style={
                  styles.addMnemonicText
                }
              >
                {t("mode1.addMnemonic")}
              </Text>
            </Pressable>
            {item.id === helpExampleId && (
              <HelpSpot id="mode1.addMnemonic" />
            )}
            </View>
          );

          const inheritanceEnabled = isSharedInheritanceEnabled(item, inheritanceMode);
          const inheritanceBorderColor = inheritanceEnabled
            ? (palette.id === "classicInverted" || palette.id === "nightBlue" ? "#86EFAC" : "#15803D")
            : palette.danger;
          const inheritanceStatusLabel = t("mode1.inheritanceStatus", {
            status: inheritanceEnabled ? t("mode1.on") : t("mode1.off"),
            global: inheritanceMode !== "custom" ? t("mode1.globalSuffix") : "",
          });
          const inheritanceControl = Boolean(item.sharedOperatorKey) &&
            item.mnemonics.length > 0 && (
              <View style={[styles.actionHelpAnchor, webFooterInheritance && styles.webFooterInheritanceAnchor]}>
              <Pressable
                style={[
                  styles.inheritanceButton,

                  !nativeNonNumber && inheritanceEnabled &&
                    styles.inheritanceButtonEnabled,

                  // Inline semantic colors bypass the theme's generic border remapping.
                  nativeNonNumber && {
                    borderWidth: 1.5,
                    borderColor: inheritanceBorderColor,
                    backgroundColor: "transparent",
                  },

                  (!settingsLoaded || !canChangeIndividualInheritance(inheritanceMode)) &&
                    styles.disabled,
                ]}
                disabled={isHelpMode || !settingsLoaded || !canChangeIndividualInheritance(inheritanceMode)}
                accessibilityLabel={nativeNonNumber ? inheritanceStatusLabel : undefined}
                accessibilityState={{ disabled: !settingsLoaded || !canChangeIndividualInheritance(inheritanceMode) }}
                onPress={() =>
                  onToggleSharedInheritance(
                    item.id
                  )
                }
              >
                <Text
                  style={[
                    styles.inheritanceButtonText,

                    !nativeNonNumber && inheritanceEnabled &&
                      styles.inheritanceButtonTextEnabled,
                    nativeNonNumber && { color: palette.text },
                  ]}
                >
                  {nativeNonNumber ? t("settings.inheritance") : inheritanceStatusLabel}
                </Text>
              </Pressable>
              {item.id === helpInheritanceId && (
                <HelpSpot id="mode1.inheritance" />
              )}
              </View>
            );

          const kana = selectedSubtype === "hiragana" || selectedSubtype === "katakana";
          const caption = valueDescription ? (
            <Text style={[styles.transcription, compactPhone ? styles.nativeTranscription : styles.wideTranscription]}>
              {valueDescription}
            </Text>
          ) : null;
          const valueControl = (
          <View
            style={[
              isCodeSubtype ? styles.bashValueArea : valueDescription ? styles.transcribedValueArea : styles.plainValueArea,
              compactPhone && (selectedListType === "numbers" || isCodeSubtype || valueDescription ? styles.nativeFullValueArea :
                formatValue(item.value, language).length > 4 ? styles.nativeWidePlainValueArea : styles.nativePlainValueArea),
              !kana && compactPhone && !isCodeSubtype && Boolean(valueDescription) && styles.nativeSymbolFirst,
              nativeHeaderInheritance && styles.nativeHeaderValue,
            ]}
          >
            {isCodeSubtype ? (
              <>
                {valueDescription && (
                  <Text
                    style={
                      styles.bashMeaning
                    }
                  >
                    {valueDescription}
                  </Text>
                )}

                <Text
                  style={[styles.bashCommand, compactPhone && styles.nativeBashCommand]}
                >
                  {formatValue(
                    item.value, language
                  )}
                </Text>
              </>
            ) : (
              <>
                {!kana && caption}

                <Text
                  style={[
                    styles.number,
                    kana ? styles.kanaGlyph : selectedSubtype === "hebrew" && styles.hebrewGlyph,

                    valueDescription &&
                      styles.transcribedCharacter,
                    compactPhone && styles.nativeNumber,
                  ]}
                >
                  {formatValue(
                    item.value, language
                  )}
                </Text>
                {kana && caption}
              </>
            )}
          </View>
          );

          return (
            <View
              key={item.id}
              style={[
                styles.row,
                compactPhone && styles.nativeRow,
                compactPhone && styles.nativeStackedRow,
              ]}
            >
              {nativeHeaderInheritance ? (
                <View style={styles.nativeItemHeader}>
                  {valueControl}
                  <View style={styles.nativeHeaderInheritance}>{inheritanceControl}</View>
                </View>
              ) : valueControl}

              <View
                style={[styles.mnemonicColumn, compactPhone && styles.nativeMnemonicColumn,
                  compactPhone && styles.nativeStackedColumn]}
              >
                {item.mnemonics.map(
                  (
                    mnemonic,
                    mnemonicIndex
                  ) => {
                    const regeneratingKey =
                      `${item.id}:${mnemonicIndex}`;

                    const regenerating =
                      regeneratingItemIds.has(regeneratingKey);

                    const mnemonicConflict =
                      getMnemonicConflict(
                        item,
                        mnemonicIndex,
                        mnemonic,
                        items,
                        savedLists,
                        editingListId,
                        language,
                        majorSymbols,
                        selectedListType
                      );

                    const nativeActionRow = compactPhone;
                    const nativeInlineAdd = inlineAddMnemonic && mnemonicIndex === item.mnemonics.length - 1;
                    const removeMnemonicControl =
                      mnemonicIndex >
                        0 && (
                        <View style={styles.actionHelpAnchor}>
                        <Pressable
                          style={
                            [styles.removeMnemonicButton, compactPhone && styles.phoneRemove]
                          }
                          accessibilityRole="button"
                          accessibilityLabel={t("mode1.removeAssociation")}
                          disabled={isHelpMode}
                          onPress={() =>
                            onRemoveMnemonic(
                              item.id,
                              mnemonicIndex
                            )
                          }
                        >
                          <Text
                            style={
                              styles.removeMnemonicText
                            }
                          >
                            ×
                          </Text>
                        </Pressable>
                        {item.id === helpRemoveId && mnemonicIndex === 1 && (
                          <HelpSpot id="mode1.removeMnemonic" />
                        )}
                        </View>
                      );

                    const actionControls = (
                      <View
                        style={[styles.actionColumn, compactPhone && styles.nativeActionColumn,
                          compactPhone && item.sharedOperatorKey && styles.nativeInheritanceActions,
                          nativeActionRow && styles.nativeInheritanceActions,
                          nativeActionRow && styles.nativeFinalRightActions]}
                      >
                        {compactPhone && removeMnemonicControl}
                        <View style={styles.actionHelpAnchor}>
                        <Pressable
                          style={[
                            styles.aiButton,
                            nativeActionRow && styles.nativeCompactAiButton,
                            webAlignedMnemonics && styles.webAlignedAiButton,

                            (!aiAvailable || regenerating) &&
                              styles.disabled,
                          ]}
                          disabled={isHelpMode || !aiAvailable || regenerating}
                          accessibilityRole="button"
                          accessibilityLabel={t(nativeActionRow ? "mode1.regenerateAssociation" : "mode1.regenerateMnemonic")}
                          onPress={() => {
                            void onRegenerateMnemonic(
                              item,
                              mnemonicIndex
                            );
                          }}
                        >
                          {regenerating ? (
                            <ActivityIndicator />
                          ) : (
                            <Text
                              style={nativeActionRow ? styles.nativeReloadIcon : styles.aiText}
                            >
                              {nativeActionRow ? "↻" : t("mode1.regenerateMnemonic")}
                            </Text>
                          )}
                        </Pressable>
                        {item.id === helpExampleId && mnemonicIndex === 0 && (
                          <HelpSpot id="mode1.regenerate" />
                        )}
                        </View>

                        {!compactPhone && !webFooterInheritance && mnemonicIndex === 0 && inheritanceControl}
                      </View>
                    );

                    return (
                      <View
                        key={
                          regeneratingKey
                        }
                        style={
                          styles.mnemonicEntry
                        }
                      >
                        <View
                          style={[styles.mnemonicRow,
                            compactPhone && item.sharedOperatorKey && styles.nativeInheritanceRow,
                            nativeActionRow && styles.nativeInheritanceRow,
                            webAlignedMnemonics && styles.webAlignedMnemonicRow]}
                        >
                          {compactPhone && !nativeHeaderInheritance && mnemonicIndex === 0 && inheritanceControl && (
                            <View style={styles.nativeInheritanceTop}>{inheritanceControl}</View>
                          )}
                          {webAlignedMnemonics && removeMnemonicControl && (
                            <View
                              pointerEvents="box-none"
                              style={[styles.webRemoveSlot, !valueDescription && !isCodeSubtype && styles.webPlainRemoveSlot]}
                            >
                              {removeMnemonicControl}
                            </View>
                          )}
                          <View style={[styles.fieldHelpAnchor, compactPhone && item.sharedOperatorKey && styles.nativeInheritanceField,
                            nativeActionRow && styles.nativeInheritanceField]}>
                          <TextInput
                            editable={!isHelpMode}
                            style={[
                              styles.input,
                              // Breite uebernimmt der Anker; die Eingabe behaelt ihre normale Hoehe.
                              styles.inputInsideHelpAnchor,
                              compactPhone && styles.phoneInput,

                              isInheritedSharedMnemonic(
                                item,
                                mnemonic
                              ) &&
                                styles.inheritedMnemonicInput,

                              mnemonicConflict &&
                                styles.inputError,
                            ]}
                            value={
                              mnemonic
                            }
                            placeholder={t("mode1.symbolPlaceholder")}
                            placeholderTextColor={palette.textMuted}
                            onChangeText={(
                              text
                            ) =>
                              onChangeMnemonic(
                                item.id,
                                mnemonicIndex,
                                text
                              )
                            }
                          />
                          {item.id === helpExampleId && mnemonicIndex === 0 && (
                            <HelpSpot id="mode1.mnemonicField" />
                          )}
                          </View>

                          {nativeActionRow ? (
                            <View style={styles.nativeFinalActions}>
                              {nativeInlineAdd && addMnemonicControl}
                              {actionControls}
                            </View>
                          ) : actionControls}

                          {!compactPhone && !webAlignedMnemonics && removeMnemonicControl}
                        </View>

                        {mnemonicConflict && (
                          <Text
                            style={
                              styles.mnemonicErrorText
                            }
                          >
                            {mnemonicConflict}
                          </Text>
                        )}
                      </View>
                    );
                  }
                )}

                {webFooterInheritance ? (
                  <View style={styles.webItemFooter}>
                    {addMnemonicControl}
                    {inheritanceControl}
                  </View>
                ) : !inlineAddMnemonic && addMnemonicControl}
              </View>
            </View>
          );
        })
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
    symbolList: {
      marginTop: 16,
      paddingBottom: 60,
    },

    kanaGlyph: { writingDirection: "ltr" },
    hebrewGlyph: { writingDirection: "rtl" },
    emptyText: {

      ...typography.body,
      textAlign: "center",
      paddingTop: 40,
      opacity: 0.5,
    },

    phoneInput: { minHeight: 44, minWidth: 0, flexBasis: "auto" },
    phoneRemove: { width: 44, height: 44 },
    nativeRow: { padding: 10, gap: 6, marginBottom: 10 },
    nativeStackedRow: { flexDirection: "column", alignItems: "stretch" },
    nativeFullValueArea: { width: "100%", minWidth: 0, flexShrink: 1 },
    nativePlainValueArea: { width: 56, flexShrink: 0 },
    nativeWidePlainValueArea: { width: 76, flexShrink: 0 },
    nativeNumber: { width: "auto" },
    // Yoga resolves positive flex to a zero basis even with flexBasis: auto.
    // Measure phone captions from their text before shrinking to the available width.
    wideTranscription: { flex: 1 },
    nativeTranscription: { flexBasis: "auto", flexGrow: 0, flexShrink: 1, minWidth: 0 },
    // Phone layout: symbol before its explanation (e.g. "+ Addition", "He Helium").
    // row-reverse with flex-end anchors the symbol + caption on the left.
    nativeSymbolFirst: { flexDirection: "row-reverse", justifyContent: "flex-end" },
    nativeBashCommand: { fontSize: 16, lineHeight: 24, flexShrink: 1 },
    nativeMnemonicColumn: { minWidth: 0 },
    nativeStackedColumn: { flexGrow: 0, flexBasis: "auto", width: "100%" },
    nativeActionColumn: { flexShrink: 0 },
    nativeInheritanceRow: { flexDirection: "column", alignItems: "stretch" },
    nativeInheritanceField: { flexGrow: 0, flexBasis: "auto", width: "100%" },
    nativeInheritanceActions: { flexDirection: "row", alignSelf: "flex-end", alignItems: "center" },
    nativeInheritanceTop: { alignSelf: "flex-end", maxWidth: "100%" },
    nativeItemHeader: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 },
    nativeHeaderValue: { width: "auto", maxWidth: "100%", minWidth: 0, flexShrink: 1 },
    nativeHeaderInheritance: { marginLeft: "auto", maxWidth: "100%", flexShrink: 0 },
    nativeFinalActions: { flexDirection: "row", flexWrap: "wrap", width: "100%", alignItems: "center", justifyContent: "space-between", gap: 6 },
    nativeInlineAddAnchor: { alignSelf: "center", maxWidth: "100%", flexShrink: 1, minWidth: 0 },
    nativeInlineAddButton: { alignSelf: "stretch", minHeight: 44, justifyContent: "center", paddingHorizontal: 8 },
    nativeCompactAiButton: { minHeight: 44, minWidth: 48, justifyContent: "center", paddingHorizontal: 8 },
    // System font provides the reload glyph without requiring another icon package.
    nativeReloadIcon: { fontSize: 24, lineHeight: 24, fontWeight: "600" },
    nativeFinalRightActions: { marginLeft: "auto", alignSelf: "center" },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      backgroundColor: "white",
      padding: 10,
      marginBottom: 8,
      borderRadius: 10,
    },

    plainValueArea: {
      width: 90,
    },

    transcribedValueArea: {
      width: 150,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    transcription: {

      ...typography.caption,

      opacity: 0.65,
    },

    transcribedCharacter: {

      ...typography.symbolLarge,
      width: 38,

      textAlign: "center",
    },

    bashValueArea: {
      width: 240,
      justifyContent: "center",
    },

    bashMeaning: {

      ...typography.caption,
      opacity: 0.65,
      marginBottom: 4,
    },

    bashCommand: {

      ...typography.monoLarge,

    },

    number: {

      ...typography.symbolValue,
      width: 90,

    },

    mnemonicColumn: {
      flex: 1,
      gap: 8,
    },
    fieldHelpAnchor: {
      flex: 1,
      minWidth: 0,
      position: "relative",
    },
    inputInsideHelpAnchor: {
      flex: 0,
      width: "100%",
    },
    actionHelpAnchor: {
      position: "relative",
    },
    addHelpAnchor: {
      alignSelf: "flex-start",
      position: "relative",
    },

    webItemFooter: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 8,
      flexWrap: "wrap",
    },
    // The transcribed symbol is 38 dp wide, followed by the card's 10 dp gap.
    // Position the remove button in that existing label column, without using
    // any of the input row's horizontal space. Center it on the field's height.
    webRemoveSlot: {
      position: "absolute",
      left: -48,
      top: 0,
      bottom: 0,
      width: 38,
      justifyContent: "center",
    },
    // Plain letters start at the left edge of the 90 dp label column.
    webPlainRemoveSlot: { left: -100 },
    webAlignedMnemonicRow: { position: "relative" },
    webAlignedAiButton: { width: 80 },
    webFooterAddAnchor: { alignSelf: "center" },
    webFooterInheritanceAnchor: { marginLeft: "auto" },

    mnemonicRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },

    mnemonicEntry: {
      gap: 4,
    },

    input: {

      ...typography.input,
      flex: 1,
      borderWidth: 1,
      borderColor: "#dddddd",
      paddingHorizontal: 12,
      paddingVertical: 10,
      borderRadius: 8,

    },

    inheritedMnemonicInput: {
      color: "#2563eb",
    },

    inputError: {
      borderColor: "#b00020",
      borderWidth: 2,
    },

    mnemonicErrorText: {

      ...typography.tiny,
      color: "#b00020",

    },

    actionColumn: {
      gap: 6,
      alignItems: "stretch",
    },

    aiButton: {
      minWidth: 80,
      backgroundColor: "#eeeeee",
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderRadius: 8,
      alignItems: "center",
    },

    aiText: {

      ...typography.button,
    },

    disabled: {
      opacity: 0.5,
    },

    inheritanceButton: {
      minWidth: 80,
      backgroundColor: "#eeeeee",
      paddingHorizontal: 8,
      paddingVertical: 8,
      borderRadius: 8,
      alignItems: "center",
    },

    inheritanceButtonEnabled: {
      backgroundColor: "#e8f0ff",
    },

    inheritanceButtonText: {

      ...typography.tiny,

      color: "#888888",
    },

    inheritanceButtonTextEnabled: {
      color: "#2563eb",
    },

    addMnemonicButton: {
      alignSelf: "flex-start",
      backgroundColor: "#eeeeee",
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 8,
    },

    addMnemonicText: {

      ...typography.button,
    },

    removeMnemonicButton: {
      width: 38,
      height: 38,
      borderRadius: 8,
      backgroundColor: "#eeeeee",
      alignItems: "center",
      justifyContent: "center",
    },

    removeMnemonicText: {

      ...typography.sectionTitle,

    },
  });