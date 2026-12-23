import type { TranslationKey } from "../i18n";
import type { ListSubtype } from "../types/lists";
import { MODE1_DRAWER_TREE, drawerPathForSubtype, type Mode1DrawerNode } from "./mode1DrawerTree";

export const trainingHome = "/training";
export const survivalHome = "/training/survival";
export const listTrainerRoute = "/training/list-trainer";

export const recallModes = {
  general: "training.generalTrainer",
  major: "training.majorTrainer",
  zeroToHundred: "training.numbers100",
  thousands: "mode1.numberRangeThousands",
  allNumbers: "training.allNumbers",
  letters: "training.letterTrainer",
  latinUppercase: "training.latinUpperVariant",
  latinLowercase: "training.latinLowerVariant",
  greekUppercase: "training.greekUpperVariant",
  greekLowercase: "training.greekLowerVariant",
  hebrew: "mode1.hebrew",
  allLatin: "training.allLatin",
  allGreek: "training.allGreek",
  hiragana: "training.hiragana",
  katakana: "training.katakana",
  allKana: "training.allKana",
  specialCharacters: "training.specialTrainer",
  science: "training.scienceTrainer",
  it: "training.itTrainer",
} as const satisfies Record<string, TranslationKey>;

export type RecallMode = keyof typeof recallModes;
export type RecallRouteMode = RecallMode | "numbers";
export type RecallFamily = "numbers" | "letters";

export const recallVariants = {
  numbers: ["zeroToHundred", "thousands", "allNumbers"],
  letters: ["letters", "latinUppercase", "latinLowercase", "allLatin", "greekUppercase", "greekLowercase", "allGreek",
    "hebrew", "hiragana", "katakana", "allKana"],
} as const satisfies Record<RecallFamily, readonly RecallMode[]>;

export function resolveRecallMode(mode: unknown): RecallRouteMode {
  if (mode === "numbers") return mode;
  return typeof mode === "string" && Object.hasOwn(recallModes, mode) ? mode as RecallMode : "general";
}

export function isRecallVariant(family: RecallFamily, mode: unknown): mode is RecallMode {
  return recallVariants[family].some(variant => variant === mode);
}

export function recallDrawerMode(mode: RecallRouteMode): RecallRouteMode {
  if (isRecallVariant("numbers", mode)) return "numbers";
  if (isRecallVariant("letters", mode)) return "letters";
  return mode;
}

export function fixedRecallDirection(mode: RecallMode): "forward" | "reverse" | undefined {
  if (mode === "letters") return "reverse";
  if (isRecallVariant("letters", mode)) return "forward";
}

function collectSubtypes(nodes: readonly Mode1DrawerNode[]): ListSubtype[] {
  return nodes.flatMap(node => node.subtype ? [node.subtype] : collectSubtypes(node.children ?? []));
}

export const canonicalTrainingSubtypes = collectSubtypes(MODE1_DRAWER_TREE);

export function recallModeSources(mode: RecallMode): readonly (ListSubtype | "major")[] {
  switch (mode) {
    case "general": return ["major", ...canonicalTrainingSubtypes];
    case "major": return ["major"];
    case "zeroToHundred":
    case "thousands":
    case "latinUppercase":
    case "latinLowercase":
    case "greekUppercase":
    case "greekLowercase":
    case "hiragana":
    case "katakana":
    case "hebrew":
    case "specialCharacters": return [mode];
    case "allLatin": return ["latinUppercase", "latinLowercase"];
    case "allGreek": return ["greekUppercase", "greekLowercase"];
    case "allKana": return ["hiragana", "katakana"];
    case "allNumbers": return ["zeroToHundred", "thousands"];
    case "letters": return canonicalTrainingSubtypes.filter(subtype =>
      subtype !== "specialCharacters" && drawerPathForSubtype(subtype)[0] === "letters");
    case "science":
    case "it": return canonicalTrainingSubtypes.filter(subtype => {
      const [category, branch] = drawerPathForSubtype(subtype);
      return category === "science" && (branch === "it") === (mode === "it");
    });
  }
}

export const survivalDestinations = [
  { title: "training.classic", route: "/training/classic" },
  { title: "training.accountNumber", route: "/training/account-number" },
  { title: "training.password", route: "/training/password" },
] as const;

export type TrainingRoute = typeof trainingHome | typeof survivalHome | typeof listTrainerRoute | typeof survivalDestinations[number]["route"];
export type TrainingDrawerDestination = {
  id: string;
  title: TranslationKey;
  route?: TrainingRoute;
  mode?: RecallRouteMode;
  children?: readonly TrainingDrawerDestination[];
};
const listDestination = (mode: RecallMode): TrainingDrawerDestination => ({
  id: mode, title: recallModes[mode], route: listTrainerRoute, mode,
});
export const listTrainingGroup = {
  id: "list-training", title: "training.listModes",
  children: [
    listDestination("general"), listDestination("major"),
    { id: "numbers", title: "training.numbersTrainer", route: listTrainerRoute, mode: "numbers" },
    listDestination("letters"),
    listDestination("specialCharacters"), listDestination("science"), listDestination("it"),
  ],
} as const;
export const trainingDestinations = [
  listTrainingGroup,
  { id: survivalHome, title: "training.survival", route: survivalHome,
    children: survivalDestinations.map(item => ({ ...item, id: item.route })) },
] as const satisfies readonly TrainingDrawerDestination[];

export const trainingDrawerRoot: TrainingDrawerDestination = {
  id: trainingHome, title: "navigation.mode3", route: trainingHome, children: trainingDestinations,
};

export function trainingDrawerAncestors(pathname: string): string[] {
  if (pathname === listTrainerRoute) return [trainingHome, listTrainingGroup.id];
  if (survivalDestinations.some(item => item.route === pathname)) return [trainingHome, survivalHome];
  return pathname === survivalHome ? [trainingHome] : [];
}
