import type { RecallMode } from "../config/trainingNavigation";
import type { ListSubtype, ListType } from "./lists";
import type { AppLanguage } from "./settings";

export type TrainingEntry = Readonly<{
  id: string;
  value: string;
  description?: string;
  mnemonics: readonly string[];
}>;

type SourceIdentity = Readonly<
  { kind: "regular"; category: ListType; subtype: ListSubtype } |
  { kind: "major"; category: "major"; secondaryLanguage: AppLanguage | null }
>;

export type TrainingSource = SourceIdentity & Readonly<{
  id: string;
  name: string;
  language: AppLanguage;
  entries: readonly TrainingEntry[];
}>;

export type RecallConfiguration = Readonly<{
  direction: "forward" | "reverse";
  order: "original" | "random";
  scope: 10 | 20 | 50 | "all";
  repeatIncorrect: boolean;
}>;

export type TrainingSnapshot = Readonly<{
  mode: RecallMode;
  sources: readonly TrainingSource[];
  configuration: RecallConfiguration;
  phonetic: boolean;
}>;

export type SurvivalVariant = "classic" | "accountNumber" | "password";
export type RandomSource = () => number;
