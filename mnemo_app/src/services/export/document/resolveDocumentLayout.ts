import type { ListSubtype } from "../../../types/lists";
import { documentStyles } from "./documentStyles";

const templates: Record<ListSubtype, "compact" | "standard" | "wide"> = {
  zeroToHundred: "compact", thousands: "compact",
  latinUppercase: "compact", latinLowercase: "compact",
  greekUppercase: "compact", greekLowercase: "compact", hebrew: "compact", hiragana: "compact", katakana: "compact", specialCharacters: "compact",
  mathematicalSymbols: "standard", physicalSymbols: "standard",
  chemicalSymbols: "standard", itSymbols: "standard",
  bashCommands: "wide", gitBashCommands: "wide", pythonFunctions: "wide", codingSyntax: "wide",
};

export function isDocumentSubtype(subtype: string): subtype is ListSubtype {
  return Object.prototype.hasOwnProperty.call(templates, subtype);
}

export function resolveDocumentLayout(category: string, subtype?: string, forceStandard = false) {
  const template = forceStandard ? "standard" :
    category === "major" ? "compact" :
      subtype && isDocumentSubtype(subtype) ? templates[subtype] : "standard";
  const wide = template === "wide";
  const { width, height, margin } = documentStyles.page;
  return {
    template,
    orientation: wide ? "landscape" as const : "portrait" as const,
    width: wide ? height : width,
    height: wide ? width : height,
    margin,
    proportions: template === "compact" ? [0.25, 0.75] as const :
      wide ? [0.6, 0.4] as const : [0.4, 0.6] as const,
  };
}
