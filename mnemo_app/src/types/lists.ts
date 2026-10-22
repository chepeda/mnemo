

export type ListType =
  | "numbers"
  | "letters"
  | "science";


export type ListSubtype =
  // Zahlen
  | "zeroToHundred"
  | "thousands"

  // Buchstaben
  | "latinUppercase"
  | "latinLowercase"
  | "greekUppercase"
  | "greekLowercase"
  | "hebrew"

  // Wissenschaft
  | "mathematicalSymbols"
  | "physicalSymbols"
  | "chemicalSymbols"
  | "itSymbols"
  | "bashCommands"
  | "pythonFunctions"
  | "codingSyntax";


export type SymbolCategory =
  | "general"
  | "famousPeople"
  | "fictionalCharacters"
  | "superheroes";


export type AssociationItem = {
  id: string;

  value: string;

  transcription?: string;

  mnemonics: string[];

  meaning?: string;

  sharedOperatorKey?: string;

  groupId?: string;

  groupRole?:
    | "primary"
    | "related";

  pairId?: string;

  pairRole?:
    | "opening"
    | "closing";
};


export type SavedList = {
  id: string;

  name: string;

  listType: ListType;

  subtype: ListSubtype;

  createdAt: string;

  items: AssociationItem[];
};

export type SavedListSortMode =
  | "nameAsc"
  | "nameDesc"
  | "createdDesc"
  | "createdAsc"
  | `custom:${string}`;


export type SavedListOrder = {
  id: string;

  name: string;

  listIds: string[];
};