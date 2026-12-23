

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
  | "hiragana"
  | "katakana"
  | "specialCharacters"

  // Wissenschaft
  // Wissenschaft > Mathe
  | "mathematicalSymbols"


  // Wissenschaft > Physik
  | "physicalSymbols"

  // Wissenschaft > Chemie
  | "chemicalSymbols"

  // Wissenschaft > IT
  | "itSymbols"
  | "bashCommands"
  | "gitBashCommands"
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

  sharedInheritanceEnabled?: boolean;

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