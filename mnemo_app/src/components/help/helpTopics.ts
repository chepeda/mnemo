/** H3: Zentrale zweisprachige Hilfetexte fuer Modus 1. Keine gespeicherten Daten. */
export const HELP_TOPICS = {
  "navigation.drawer": {
    de: { title: "Menü und Listen", body: "Öffne hier den Kategorienbaum und wähle eine Liste, etwa Wissenschaft → Chemie. Über das Menü erreichst du auch die Einstellungen. Beim Listenwechsel werden Änderungen automatisch gesichert." },
    en: { title: "Menu and lists", body: "Open the category tree and choose a list, for example Science → Chemistry. You can also open Settings here. Changes are saved automatically when switching lists." },
  },
  "mode1.title": {
    de: { title: "Aktuelle Liste", body: "Diese Überschrift zeigt, welche Lernliste gerade geöffnet ist. Andere Listen wählst du im Menü. Der Button „Nach oben“ bringt dich wieder zu dieser Überschrift." },
    en: { title: "Current list", body: "This heading identifies the list currently open. Choose another list in the menu. The Back to top button returns to this heading." },
  },
  "mode1.categories": {
    de: { title: "Symbol-Typen", body: "Bestimme, welche Arten bildhafter Begriffe die KI vorschlagen darf, beispielsweise allgemeine Gegenstände oder bekannte Personen. Der Abschnitt lässt sich jederzeit einklappen." },
    en: { title: "Symbol types", body: "Choose the kinds of visual words AI can suggest, such as everyday objects or famous people. You can collapse this section at any time." },
  },
  "mode1.generate": {
    de: { title: "Liste neu erstellen", body: "Die KI erzeugt Merksymbole für die Liste. Bestehende Zuordnungen können dadurch ersetzt werden. Wenn du nur leere Felder ergänzen willst, nutze „Restliche Liste belegen“." },
    en: { title: "Generate a new list", body: "AI generates mnemonic words for the list. Existing associations may be replaced. To fill only blank fields, use Fill remaining entries instead." },
  },
  "mode1.remaining": {
    de: { title: "Restliche Liste belegen", body: "Die KI füllt noch leere Merksymbol-Felder. Bereits eingetragene Merksymbole werden dabei normalerweise beibehalten." },
    en: { title: "Fill remaining entries", body: "AI fills empty mnemonic fields. Existing mnemonic words are normally kept." },
  },
  "mode1.clear": {
    de: { title: "Leeren", body: "Nach deiner Bestätigung werden die Merksymbole der geöffneten Liste entfernt und automatisch gespeichert. Vorher wichtige Zuordnungen sichern; der Schritt hat keine Rückgängig-Funktion." },
    en: { title: "Clear", body: "After you confirm, the open list’s mnemonic words are removed and saved automatically. Back up important associations first; there is no undo." },
  },
  "mode1.mnemonicField": {
    de: { title: "Merksymbol bearbeiten", body: "Trage ein konkretes, bildlich vorstellbares Wort ein. Es wird dem Lernwert links zugeordnet und automatisch gespeichert. Ein Sprachwechsel übersetzt vorhandene Wörter nicht." },
    en: { title: "Edit mnemonic", body: "Enter a concrete word you can picture. It is associated with the value on the left and saved automatically. Changing languages does not translate existing words." },
  },
  "mode1.regenerate": {
    de: { title: "Einzelnes Symbol neu", body: "Mit „neu“ lässt du für genau dieses Feld einen anderen KI-Vorschlag erzeugen. Ein vorhandener Begriff in diesem Feld kann dabei ersetzt werden." },
    en: { title: "Regenerate one mnemonic", body: "Use New to ask AI for another suggestion for this one field. Its previous word may be replaced." },
  },
  "mode1.inheritance": {
    de: { title: "Vererbung", body: "Bei gemeinsam verwendeten Zeichen können Merksymbole zwischen passenden Listen übernommen werden. Unter Einstellungen legst du fest, ob einzelne Schalter gelten oder alle Vererbungen an bzw. aus sind. Individuelle Regeln bleiben erhalten." },
    en: { title: "Inheritance", body: "For shared symbols, mnemonics can be reused across matching lists. In Settings, choose individual switches or turn all inheritance on or off. Individual choices are preserved." },
  },
  "mode1.addMnemonic": {
    de: { title: "Weiteres Merksymbol", body: "Bei unterstützten Listen kannst du zu demselben Lernwert zusätzliche Merksymbole anlegen. Das erste Merksymbol bleibt dabei erhalten." },
    en: { title: "Additional mnemonic", body: "In supported lists, add another mnemonic for the same learning value. Your first mnemonic stays in place." },
  },
  "mode1.removeMnemonic": {
    de: { title: "Zusatzsymbol entfernen", body: "Das × entfernt nur dieses zusätzliche Merksymbol, nicht den Lernwert oder die gesamte Liste. Änderungen werden gespeichert." },
    en: { title: "Remove extra mnemonic", body: "The × removes only this extra mnemonic, not the learning value or the whole list. Changes are saved." },
  },
  "settings.inheritance": {
    de: { title: "Vererbungsregeln", body: "Hier legst du fest, wie gemeinsame Merksymbole zwischen passenden Listen übernommen werden: „Benutzerdefiniert“ verwendet die einzelnen Schalter, „Alle an“ aktiviert alle Vererbungen und „Alle aus“ deaktiviert sie. Deine individuellen Schalter bleiben gespeichert, auch wenn du vorübergehend einen globalen Modus wählst." },
    en: { title: "Inheritance rules", body: "Choose how shared mnemonics are reused across matching lists: Custom follows each individual switch, All on enables all inheritance, and All off disables it. Your individual choices stay saved even when you temporarily choose a global mode." },
  },
  "settings.language": {
    de: { title: "Sprache der App", body: "Hier wechselst du zwischen Deutsch und Englisch. Menüs, Beschriftungen und Hilfetexte wechseln sofort mit. Deine bereits gespeicherten Merksymbole werden nicht übersetzt oder verändert." },
    en: { title: "App language", body: "Switch between German and English. Menus, labels and help explanations change immediately. Mnemonic words you already saved are not translated or modified." },
  },
  "settings.appearance": {
    de: { title: "Erscheinungsbild", body: "Wähle Klassisch, Classic invertiert, Nachtblau oder Sandbeige. Hintergrund, Texte, Buttons und Scrollleisten wechseln sofort zum gewählten Farbdesign. Die Auswahl wird gespeichert und verändert deine Merksymbole nicht." },
    en: { title: "Appearance", body: "Choose Classic, Inverted Classic, Night Blue or Warm Beige. Backgrounds, text, buttons and scrollbars switch to the selected color theme immediately. Your choice is saved without changing mnemonic words." },
  },
} as const;

export type HelpTopicId = keyof typeof HELP_TOPICS;
