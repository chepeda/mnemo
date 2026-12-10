import type { ExportSnapshot } from "../../../types/export";
import { translate } from "../../../i18n/translations";
import { getAutomaticListName } from "../../../utils/listName";

function indentContinuations(value: string): string {
  return value.replace(/\r\n|\r|\n/g, lineBreak => lineBreak + "  ");
}

export function serializeTxt(snapshot: ExportSnapshot): string {
  const language = snapshot.interfaceLanguage;
  const heading = snapshot.category === "major"
    ? [
      translate(language, "export.majorSystem"),
      translate(language, "export.majorLanguage", {
        primary: snapshot.majorLanguage,
        secondary: snapshot.secondaryLanguage ? " / " + snapshot.secondaryLanguage : "",
      }),
    ]
    : [translate(language, "export.symbolicEncoding")];
  if (snapshot.category !== "major") {
    const subtypeLabel = getAutomaticListName(snapshot.subtype, language);
    if (subtypeLabel !== snapshot.displayName) heading.push(subtypeLabel);
  }

  const entries = snapshot.entries.map(entry => {
    const description = "major" in entry ? entry.major?.scene :
      "displayDescription" in entry ? entry.displayDescription : undefined;
    const label = indentContinuations(entry.value) +
      (description ? " " + indentContinuations(description) : "");
    const mnemonics = entry.mnemonics.map(indentContinuations).join("\n  - ");
    return label + " - " + mnemonics;
  });
  return ["MNEMO", indentContinuations(snapshot.displayName), ...heading, "", ...entries].join("\n") + "\n";
}
