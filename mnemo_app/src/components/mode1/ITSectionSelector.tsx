import { useThemedStyles } from "../../theme/useThemeStyles";
import { typography } from "../../styles/typography";
import { useI18n } from "../../i18n";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import type {
  ListSubtype,
} from "../../types/lists";

import type {
  ITSection,
} from "../../types/mode1";

import {
  isSciencePathComplete,
} from "../../config/scienceListStructure";

type Props = {
  selectedITSection:
    ITSection;

  selectedSubtype:
    ListSubtype;

  disabledSubtypes:
    Set<ListSubtype>;

  onSelectSection:
    (
      section: ITSection,
      subtype: ListSubtype
    ) => void;

  onSelectSubtype:
    (
      subtype: ListSubtype
    ) => void;
};

export default function ITSectionSelector({
  selectedITSection,
  selectedSubtype,
  disabledSubtypes,
  onSelectSection,
  onSelectSubtype,
}: Props) {
  const operatorsComplete =
    isSciencePathComplete(
      [
        "it",
        "operators",
      ],
      disabledSubtypes
    );

  const codingSyntaxComplete =
    isSciencePathComplete(
      [
        "it",
        "codingSyntax",
      ],
      disabledSubtypes
    );

  const shellsComplete =
    isSciencePathComplete(
      [
        "it",
        "shells",
      ],
      disabledSubtypes
    );

  const programmingLanguagesComplete =
    isSciencePathComplete(
      [
        "it",
        "programmingLanguages",
      ],
      disabledSubtypes
    );

  const bashComplete =
    isSciencePathComplete(
      [
        "it",
        "shells",
        "bash",
      ],
      disabledSubtypes
    );

  const pythonComplete =
    isSciencePathComplete(
      [
        "it",
        "programmingLanguages",
        "python",
      ],
      disabledSubtypes
    );

  const bashSelected =
    selectedSubtype ===
      "bashCommands" ||
    selectedSubtype ===
      "gitBashCommands";

  const pythonSelected =
    selectedSubtype ===
      "pythonFunctions";

  const firstAvailableBashSubtype:
    ListSubtype | null =
      !disabledSubtypes.has(
        "bashCommands"
      )
        ? "bashCommands"
        : !disabledSubtypes.has(
            "gitBashCommands"
          )
        ? "gitBashCommands"
        : null;

  const { t } = useI18n();
  const styles = useThemedStyles(baseStyles);
  return (
    <View
      style={
        styles.itSectionArea
      }
    >
      <Text
        style={
          styles.sectionHeading
        }
      >
        {t("mode1.itSection")}
      </Text>

      <View
        style={
          styles.buttonGrid
        }
      >
        <Pressable
          style={[
            styles.sectionButton,

            selectedITSection ===
              "operators" &&
              styles.selectedButton,

            operatorsComplete &&
              styles.disabled,
          ]}
          disabled={
            operatorsComplete
          }
          onPress={() =>
            onSelectSection(
              "operators",
              "itSymbols"
            )
          }
        >
          <Text
            style={[
              styles.buttonTitle,

              selectedITSection ===
                "operators" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.operators")}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.sectionButton,

            selectedITSection ===
              "syntax" &&
              styles.selectedButton,

            codingSyntaxComplete &&
              styles.disabled,
          ]}
          disabled={
            codingSyntaxComplete
          }
          onPress={() =>
            onSelectSection(
              "syntax",
              "codingSyntax"
            )
          }
        >
          <Text
            style={[
              styles.buttonTitle,

              selectedITSection ===
                "syntax" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.codingSyntax")}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.sectionButton,

            selectedITSection ===
              "shells" &&
              styles.selectedButton,

            shellsComplete &&
              styles.disabled,
          ]}
          disabled={
            shellsComplete
          }
          onPress={() => {
            if (
              !firstAvailableBashSubtype
            ) {
              return;
            }

            onSelectSection(
              "shells",
              firstAvailableBashSubtype
            );
          }}
        >
          <Text
            style={[
              styles.buttonTitle,

              selectedITSection ===
                "shells" &&
                styles.selectedText,
            ]}
          >
            Shells
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.sectionButton,

            selectedITSection ===
              "languages" &&
              styles.selectedButton,

            programmingLanguagesComplete &&
              styles.disabled,
          ]}
          disabled={
            programmingLanguagesComplete
          }
          onPress={() =>
            onSelectSection(
              "languages",
              "pythonFunctions"
            )
          }
        >
          <Text
            style={[
              styles.buttonTitle,

              selectedITSection ===
                "languages" &&
                styles.selectedText,
            ]}
          >
            {t("mode1.programmingLanguages")}
          </Text>
        </Pressable>
      </View>

      {selectedITSection ===
        "shells" && (
        <>
          <Text
            style={
              styles.subsectionHeading
            }
          >
            Shell
          </Text>

          <View
            style={
              styles.buttonGrid
            }
          >
            <Pressable
              style={[
                styles.sectionButton,

                bashSelected &&
                  styles.selectedButton,

                bashComplete &&
                  styles.disabled,
              ]}
              disabled={
                bashComplete
              }
              onPress={() => {
                if (
                  !firstAvailableBashSubtype
                ) {
                  return;
                }

                onSelectSubtype(
                  firstAvailableBashSubtype
                );
              }}
            >
              <Text
                style={[
                  styles.buttonTitle,

                  bashSelected &&
                    styles.selectedText,
                ]}
              >
                Bash
              </Text>

              <Text
                style={[
                  styles.buttonSubtitle,

                  bashSelected &&
                    styles.selectedText,
                ]}
              >
                {t("mode1.bashVariants")}
              </Text>
            </Pressable>
          </View>

          {bashSelected && (
            <>
              <Text
                style={
                  styles.subsectionHeading
                }
              >
                Bash
              </Text>

              <View
                style={
                  styles.buttonGrid
                }
              >
                <Pressable
                  style={[
                    styles.sectionButton,

                    selectedSubtype ===
                      "bashCommands" &&
                      styles.selectedButton,

                    disabledSubtypes.has(
                      "bashCommands"
                    ) &&
                      styles.disabled,
                  ]}
                  disabled={
                    disabledSubtypes.has(
                      "bashCommands"
                    )
                  }
                  onPress={() =>
                    onSelectSubtype(
                      "bashCommands"
                    )
                  }
                >
                  <Text
                    style={[
                      styles.buttonTitle,

                      selectedSubtype ===
                        "bashCommands" &&
                        styles.selectedText,
                    ]}
                  >
                    {t("mode1.bashGeneral")}
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.sectionButton,

                    selectedSubtype ===
                      "gitBashCommands" &&
                      styles.selectedButton,

                    disabledSubtypes.has(
                      "gitBashCommands"
                    ) &&
                      styles.disabled,
                  ]}
                  disabled={
                    disabledSubtypes.has(
                      "gitBashCommands"
                    )
                  }
                  onPress={() =>
                    onSelectSubtype(
                      "gitBashCommands"
                    )
                  }
                >
                  <Text
                    style={[
                      styles.buttonTitle,

                      selectedSubtype ===
                        "gitBashCommands" &&
                        styles.selectedText,
                    ]}
                  >
                    Git Bash
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </>
      )}

      {selectedITSection ===
        "languages" && (
        <>
          <Text
            style={
              styles.subsectionHeading
            }
          >
            {t("mode1.programmingLanguage")}
          </Text>

          <View
            style={
              styles.buttonGrid
            }
          >
            <Pressable
              style={[
                styles.sectionButton,

                pythonSelected &&
                  styles.selectedButton,

                pythonComplete &&
                  styles.disabled,
              ]}
              disabled={
                pythonComplete
              }
              onPress={() =>
                onSelectSubtype(
                  "pythonFunctions"
                )
              }
            >
              <Text
                style={[
                  styles.buttonTitle,

                  pythonSelected &&
                    styles.selectedText,
                ]}
              >
                Python
              </Text>
            </Pressable>
          </View>

          {pythonSelected && (
            <>
              <Text
                style={
                  styles.subsectionHeading
                }
              >
                Python
              </Text>

              <View
                style={
                  styles.buttonGrid
                }
              >
                <Pressable
                  style={[
                    styles.sectionButton,
                    styles.selectedButton,

                    disabledSubtypes.has(
                      "pythonFunctions"
                    ) &&
                      styles.disabled,
                  ]}
                  disabled={
                    disabledSubtypes.has(
                      "pythonFunctions"
                    )
                  }
                  onPress={() =>
                    onSelectSubtype(
                      "pythonFunctions"
                    )
                  }
                >
                  <Text
                    style={[
                      styles.buttonTitle,
                      styles.selectedText,
                    ]}
                  >
                    {t("mode1.builtinFunctions")}
                  </Text>
                </Pressable>
              </View>
            </>
          )}
        </>
      )}
    </View>
  );
}

const baseStyles = StyleSheet.create({
    itSectionArea: {
      marginBottom: 18,
    },

    sectionHeading: {

      ...typography.sectionTitle,

      marginBottom: 10,
    },

    subsectionHeading: {

      ...typography.subheading,

      marginTop: 16,
      marginBottom: 10,
    },

    buttonGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 12,
    },

    sectionButton: {
      flexGrow: 1,
      flexBasis: "45%",
      padding: 14,
      borderWidth: 1,
      borderColor: "#cccccc",
      backgroundColor: "white",
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      minHeight: 70,
    },

    selectedButton: {
      backgroundColor:
        "#222222",
      borderColor:
        "#222222",
    },

    buttonTitle: {

      ...typography.bodyStrong,

      textAlign: "center",
    },

    buttonSubtitle: {

      ...typography.caption,
      marginTop: 4,
      opacity: 0.7,
      textAlign: "center",
    },

    selectedText: {
      color: "white",
    },

    disabled: {
      opacity: 0.4,
    },
  });