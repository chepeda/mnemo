import type { ListSubtype, ListType } from "../types/lists";
import type { TranslationKey } from "../i18n";

/**
 * Navigation tree. Standard leaves map to list subtypes; MJ leaves use routes.
 * Group nodes expand/collapse only; they never create or change a list.
 */
export type MajorDrawerRoute = "/major/assignment" | "/major/list";

export type Mode1DrawerNode = {
  id: string;
  label: TranslationKey | "IT" | "Bash" | "Git Bash" | "Python" | "0 – 100";
  listType: ListType;
  subtype?: ListSubtype;
  route?: MajorDrawerRoute;
  requiresMajorSystem?: boolean;
  children?: readonly Mode1DrawerNode[];
};

export const MODE1_DRAWER_TREE: readonly Mode1DrawerNode[] = [
  {
    // Major-System ist eine eigene Hauptkategorie oberhalb der Zahlenlisten.
    // Die Sichtbarkeit steuert weiterhin ausschließlich die globale Einstellung.
    id: "major-system", label: "settings.majorSystem", listType: "numbers", requiresMajorSystem: true,
    children: [
      { id: "major-assignment", label: "mode1.majorAssignment", listType: "numbers", route: "/major/assignment" },
      { id: "major-list", label: "mode1.majorList", listType: "numbers", route: "/major/list" },
    ],
  },
  {
    id: "numbers", label: "mode1.numbers", listType: "numbers",
    children: [
      { id: "numbers-100", label: "0 – 100", listType: "numbers", subtype: "zeroToHundred" },
      { id: "numbers-thousands", label: "mode1.numberRangeThousands", listType: "numbers", subtype: "thousands" },
    ],
  },
  {
    id: "letters", label: "mode1.letters", listType: "letters",
    children: [
      {
        id: "latin", label: "mode1.drawerLatin", listType: "letters",
        children: [
          { id: "latin-upper", label: "mode1.drawerUppercase", listType: "letters", subtype: "latinUppercase" },
          { id: "latin-lower", label: "mode1.drawerLowercase", listType: "letters", subtype: "latinLowercase" },
        ],
      },
      {
        id: "greek", label: "mode1.drawerGreek", listType: "letters",
        children: [
          { id: "greek-upper", label: "mode1.drawerUppercase", listType: "letters", subtype: "greekUppercase" },
          { id: "greek-lower", label: "mode1.drawerLowercase", listType: "letters", subtype: "greekLowercase" },
        ],
      },
      { id: "hebrew", label: "mode1.hebrew", listType: "letters", subtype: "hebrew" },
      {
        id: "japanese", label: "mode1.japanese", listType: "letters",
        children: [
          { id: "hiragana", label: "mode1.hiragana", listType: "letters", subtype: "hiragana" },
          { id: "katakana", label: "mode1.katakana", listType: "letters", subtype: "katakana" },
        ],
      },
    ],
  },
  { id: "special-characters", label: "mode1.specialCharacters", listType: "letters", subtype: "specialCharacters" },
  {
    id: "science", label: "mode1.science", listType: "science",
    children: [
      { id: "mathematics", label: "mode1.math", listType: "science", subtype: "mathematicalSymbols" },
      { id: "physics", label: "mode1.physics", listType: "science", subtype: "physicalSymbols" },
      { id: "chemistry", label: "mode1.chemistry", listType: "science", subtype: "chemicalSymbols" },
      {
        id: "it", label: "IT", listType: "science",
        children: [
          { id: "it-operators", label: "mode1.operators", listType: "science", subtype: "itSymbols" },
          { id: "it-syntax", label: "mode1.codingSyntax", listType: "science", subtype: "codingSyntax" },
          {
            id: "it-shells", label: "mode1.shells", listType: "science",
            children: [{
              id: "it-bash", label: "Bash", listType: "science",
              children: [
                { id: "it-bash-general", label: "mode1.bashGeneral", listType: "science", subtype: "bashCommands" },
                { id: "it-git-bash", label: "Git Bash", listType: "science", subtype: "gitBashCommands" },
              ],
            }],
          },
          {
            id: "it-languages", label: "mode1.programmingLanguages", listType: "science",
            children: [{
              id: "it-python", label: "Python", listType: "science",
              children: [
                { id: "it-python-functions", label: "mode1.builtinFunctions", listType: "science", subtype: "pythonFunctions" },
              ],
            }],
          },
        ],
      },
    ],
  },
];

/** Returns only the branch identifiers of the selected leaf (not the leaf itself). */
function drawerPathFor(predicate: (node: Mode1DrawerNode) => boolean): string[] {
  const search = (nodes: readonly Mode1DrawerNode[], ancestors: string[]): string[] => {
    for (const node of nodes) {
      if (predicate(node)) return ancestors;
      if (node.children) {
        const found = search(node.children, [...ancestors, node.id]);
        if (found.length) return found;
      }
    }
    return [];
  };
  return search(MODE1_DRAWER_TREE, []);
}

// Storage identities are independent of the visible drawer hierarchy.
export function listTypeForSubtype(subtype: ListSubtype): ListType | undefined {
  function find(nodes: readonly Mode1DrawerNode[]): ListType | undefined {
    for (const node of nodes) {
      if (node.subtype && node.subtype === subtype) return node.listType;
      const child = node.children && find(node.children);
      if (child) return child;
    }
  }
  return find(MODE1_DRAWER_TREE);
}

export function drawerPathForSubtype(subtype: ListSubtype): string[] {
  return drawerPathFor(node => node.subtype === subtype);
}

export function drawerPathForMajorRoute(route: MajorDrawerRoute): string[] {
  return drawerPathFor(node => node.route === route);
}

/**
 * Der Drawer zeigt nach einem tatsaechlichen Listenwechsel nur den Pfad
 * zur ausgewaehlten Liste. Alle Geschwisterzweige bleiben geschlossen.
 * Diese Funktion aktualisiert keinen UI-Zustand; manuelles Aufklappen
 * darf nur bei einer neuen Listenauswahl zurueckgesetzt werden.
 */
export function drawerExpandedForSubtype(subtype: ListSubtype): Record<string, boolean> {
  const expanded: Record<string, boolean> = {};
  for (const id of drawerPathForSubtype(subtype)) {
    expanded[id] = true;
  }
  return expanded;
}
