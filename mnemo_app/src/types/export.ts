import type { AssociationItem, ListSubtype, ListType, SavedList } from "./lists";
import type { AppLanguage, InheritanceMode, MajorSystemLanguage } from "./settings";
import type { MajorListEntry } from "../services/majorListStorage";

export type TextExportFormat = "txt" | "csv" | "json";
export type ExportFormat = TextExportFormat | "docx" | "pdf";

type ExportEntry = {
  value: string;
  mnemonics: string[];
};

export type SymbolExportEntry = ExportEntry & Pick<AssociationItem,
  "id" | "meaning" | "transcription" | "sharedOperatorKey" |
  "sharedInheritanceEnabled" | "groupId" | "groupRole" | "pairId" | "pairRole"
> & {
  displayDescription?: string;
};

export type MajorExportEntry = ExportEntry & {
  draft?: true;
  major?: Pick<MajorListEntry,
    "kind" | "scene" | "catalogVersion" | "reviewed" | "assignmentRevision" |
    "wordLanguage" | "source"
  > & {
    parts?: { value: string; symbol: string; wordLanguage: MajorSystemLanguage }[];
  };
};

export type ExportSnapshot = {
  format: "mnemo-list";
  schemaVersion: 1;
  name: string;
  displayName: string;
  interfaceLanguage: AppLanguage;
} & (
  | {
    category: ListType;
    subtype: ListSubtype;
    inheritanceMode: InheritanceMode;
    savedList?: Pick<SavedList, "id" | "createdAt">;
    entries: SymbolExportEntry[];
  }
  | {
    category: "major";
    majorLanguage: MajorSystemLanguage;
    secondaryLanguage: MajorSystemLanguage | null;
    assignments: { language: MajorSystemLanguage; revision: number; digits: string[][] }[];
    entries: MajorExportEntry[];
  }
);

export type ListDownloadProps = {
  createSnapshot: () => ExportSnapshot | null;
  disabled?: boolean;
};
