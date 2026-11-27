import type { AssociationItem } from "../types/lists";
import type { InheritanceMode } from "../types/settings";

/**
 * Liefert die wirksame Einstellung, ohne die individuelle Einstellung zu verändern.
 * Bei älteren Listen ohne sharedInheritanceEnabled gilt die bisherige Vorgabe: an.
 */
export function resolveInheritanceEnabled(
  inheritanceMode: InheritanceMode,
  individualSetting: boolean | undefined
): boolean {
  switch (inheritanceMode) {
    case "allOn":
      return true;
    case "allOff":
      return false;
    case "custom":
      return individualSetting !== false;
  }
}

/**
 * Die Vererbung ist nur für Listeneinträge mit gemeinsamem Operator relevant.
 * Das Feld sharedInheritanceEnabled wird NICHT überschrieben, damit beim Wechsel
 * zurück auf "custom" die vorherige Auswahl erhalten bleibt.
 */
export function isSharedInheritanceEnabled(
  item: Pick<AssociationItem, "sharedOperatorKey" | "sharedInheritanceEnabled">,
  inheritanceMode: InheritanceMode
): boolean {
  return Boolean(item.sharedOperatorKey) && resolveInheritanceEnabled(
    inheritanceMode,
    item.sharedInheritanceEnabled
  );
}

/**
 * In "Alle an" und "Alle aus" soll der individuelle Schalter später nur
 * den wirksamen Zustand anzeigen und nicht bedienbar sein (Anbindung in A6).
 */
export function canChangeIndividualInheritance(
  inheritanceMode: InheritanceMode
): boolean {
  return inheritanceMode === "custom";
}
