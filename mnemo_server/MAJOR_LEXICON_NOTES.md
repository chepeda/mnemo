# Mnemo M7.4: lokaler Major-Wortschatz (Version 1)

Die App und der Server enthalten denselben kompakten Wortschatz (Deutsch und Englisch) aus bewusst ausgewählten, bildlich vorstellbaren Substantiven.

- `majorLexiconData.json` ist die Laufzeitkopie des Servers; die App verwendet `src/data/majorLexiconData.js`. `test-major-lexicon.mjs` und `test-major-lexicon.cjs` prüfen die Übereinstimmung.
- Die englischen Lautfolgen sind aus dem **CMU Pronouncing Dictionary** (US-Englisch, erste dort angegebene Aussprache) in Major-Lautgruppen überführt. Lizenzhinweis: `LICENSE_CMUdict.txt`. Quelle: https://github.com/cmusphinx/cmudict
- Die deutschen Substantive wurden als Bildwort-Kandidaten kuratiert. Für die meisten stammen die Lautgruppen aus einer **vereinfachten Schreibweisen-Annäherung** und sind **keine IPA-bestätigte Aussprache**. Einzelne bekannte und kontrollierte Beispiele wie „Nonne“, „Puppe“ und „Tasse“ sind als geprüft gekennzeichnet. Komposita, regional unterschiedliche Aussprachen, deutsches /j/, /ŋ/, /r/ oder Anlaut-„sp/st“ können weitere Korrekturen benötigen.
- Keine externen Wörterbuchabfragen zur Laufzeit. Es werden keine OpenAI-Anfragen ausgeführt. Fehlende Werte bleiben unbelegt. Die aktuelle Major-Oberfläche nutzt die feste, editierbare Standardliste; der ältere Vorschlags-Endpunkt bleibt ausschließlich für Wörterbuchtreffer verfügbar.
- Jede Anfrage berechnet den Zahlencode neu aus den **aktuellen manuellen Konsonanten-Zuweisungen**; die Datendateien enthalten keine starren Zahlencodes.
- 1–2-stellige Zahlen: ausschließlich exakte Übereinstimmung. Dreistellige Zahlen: exakte Übereinstimmung zuerst, dann Übereinstimmung der ersten drei Codes.
- Bestehende Symbole, normale Zahlenlisten und gespeicherte MJ-Wörter werden nicht migriert oder gelöscht. Sie bleiben für die Duplikatprüfung maßgeblich.

Ein Wörterbuchtreffer bedeutet nicht automatisch, dass Wortqualität und Lautung in jedem Dialekt perfekt sind. Besonders die deutschen nicht überprüften Lautfolgen sollten für eine spätere öffentliche Veröffentlichung durch ein lizenziertes IPA-Lexikon oder eine eigene linguistische Prüfung ergänzt werden.

## M7.6 – Ergänzender Wortvorrat

`majorLexiconExtraData.json` (Server) und `majorLexiconExtraData.js` (App)
enthalten weitere bewusst ausgewählte konkrete Substantive. Englische Lautfolgen
wurden aus dem bereits lizenzierten CMU Pronouncing Dictionary gewonnen.
Deutsche Lautgruppen wurden nur heuristisch aus der Schreibweise abgeleitet und
sind **nicht** als phonetisch überprüft gekennzeichnet. Die manuell einstellbaren
MJ-Zuweisungen werden weiterhin zur Laufzeit angewendet. Die neuen Wörter sind
zusätzliche Vorschläge, keine Garantie für eine vollständige Belegung der 1.000
Zahlen. Das UI zählt tatsächlich gespeicherte MJ-Symbole.
