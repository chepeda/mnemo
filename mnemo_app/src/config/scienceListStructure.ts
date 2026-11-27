import type {
    ListSubtype,
} from "../types/lists";


export type ScienceCategoryKey =
  // Ebene 1
  | "mathematics"
  | "physics"
  | "chemistry"
  | "it"

  // Ebene 2
  | "operators"
  | "codingSyntax"
  | "shells"
  | "programmingLanguages"

  // Ebene 3
  | "bash"
  | "python"

  // Ebene 4
  | "bashGeneral"
  | "gitBash"
  | "builtinFunctions";


export type ScienceCategoryPath =
  readonly [
    ScienceCategoryKey | null,
    ScienceCategoryKey | null,
    ScienceCategoryKey | null,
    ScienceCategoryKey | null,
  ];


export type ScienceListSubtype =
  | "mathematicalSymbols"
  | "physicalSymbols"
  | "chemicalSymbols"
  | "itSymbols"
  | "codingSyntax"
  | "bashCommands"
  | "gitBashCommands"
  | "pythonFunctions";


export type ScienceListDefinition = {
  subtype:
    ScienceListSubtype;

  label: string;

  path:
    ScienceCategoryPath;
};


export const SCIENCE_LIST_DEFINITIONS:
  readonly ScienceListDefinition[] = [
    {
      subtype:
        "mathematicalSymbols",

      label:
        "Mathematik",

      path: [
        "mathematics",
        null,
        null,
        null,
      ],
    },

    {
      subtype:
        "physicalSymbols",

      label:
        "Physik",

      path: [
        "physics",
        null,
        null,
        null,
      ],
    },

    {
      subtype:
        "chemicalSymbols",

      label:
        "Chemie",

      path: [
        "chemistry",
        null,
        null,
        null,
      ],
    },

    {
      subtype:
        "itSymbols",

      label:
        "Operatoren",

      path: [
        "it",
        "operators",
        null,
        null,
      ],
    },

    {
      subtype:
        "codingSyntax",

      label:
        "Coding-Syntax",

      path: [
        "it",
        "codingSyntax",
        null,
        null,
      ],
    },

    {
      subtype:
        "bashCommands",

      label:
        "Bash allgemein",

      path: [
        "it",
        "shells",
        "bash",
        "bashGeneral",
      ],
    },

    {
      subtype:
        "gitBashCommands",

      label:
        "Git Bash",

      path: [
        "it",
        "shells",
        "bash",
        "gitBash",
      ],
    },

    {
      subtype:
        "pythonFunctions",

      label:
        "Built-in Funktionen",

      path: [
        "it",
        "programmingLanguages",
        "python",
        "builtinFunctions",
      ],
    },
  ];

  export function getScienceListsUnderPath(
    path:
        readonly ScienceCategoryKey[]
    ) {
    return SCIENCE_LIST_DEFINITIONS.filter(
        (definition) =>
        path.every(
            (
            category,
            index
            ) =>
            definition.path[
                index
            ] === category
        )
    );
    }

    export function isSciencePathComplete(
    path:
        readonly ScienceCategoryKey[],

    savedSubtypes:
        ReadonlySet<ListSubtype>
    ) {
    const matchingLists =
        getScienceListsUnderPath(
        path
        );

    if (
        matchingLists.length === 0
    ) {
        return false;
    }

    return matchingLists.every(
        (definition) =>
        savedSubtypes.has(
            definition.subtype
        )
    );
    }