/**
 * B6: The client chooses the output language for NEW mnemonic words.
 * Legacy clients and unknown values keep the original German behavior.
 * These helpers do not translate or modify saved mnemonic words.
 */
export function normalizeMnemonicLanguage(language) {
  return language === "en" ? "en" : "de";
}

export function getMnemonicLanguageInstruction(language) {
  if (normalizeMnemonicLanguage(language) === "en") {
    return `
VERY IMPORTANT — OUTPUT LANGUAGE: ENGLISH.
Write every newly generated mnemonic word in natural English, even though
some of the other instructions and category descriptions are in German.
Examples of suitable output: tiger, lighthouse, suitcase, violin.
Do not use German nouns such as "Taschenlampe" or "Schlüssel".
Proper names may remain unchanged when internationally recognizable.
Learning values, program commands, and JSON property names must stay unchanged.
The excludedSymbols list applies regardless of the language of its entries.
Do not translate existing symbols, excludedSymbols, or the provided fixedSymbol.
If a fixedSymbol is supplied, use its meaning to find a related NEW English word.
`.trim();
  }

  return `
SEHR WICHTIG — AUSGABESPRACHE: DEUTSCH.
Schreibe alle neu erzeugten Merksymbole als natürliche deutsche Begriffe,
auch wenn bereits englische Merksymbole oder englische Lernwerte vorkommen.
Beispiele: Tiger, Leuchtturm, Koffer, Geige.
Eigennamen dürfen unverändert bleiben.
Lernwerte, Programmierbefehle und JSON-Eigenschaftsnamen bleiben unverändert.
Beachte excludedSymbols unabhängig von der Sprache der Einträge.
Übersetze keine bestehenden Symbole, ausgeschlossenen Begriffe oder fixedSymbol.
Bei fixedSymbol nutze dessen Bedeutung für ein passendes NEUES deutsches Wort.
`.trim();
}
