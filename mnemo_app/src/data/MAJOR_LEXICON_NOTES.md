# Lokaler Major-Wortschatz

`majorLexiconData.js` und `majorLexiconExtraData.js` enthalten kuratierte Wörter mit Lautgruppen für die lokale Ausspracheprüfung. Sie sind nicht die Standardliste. Diese steht in `majorDefaultCatalogData.js`.

- Die englischen Lautfolgen basieren auf dem CMU Pronouncing Dictionary (US-Englisch, erste dort angegebene Aussprache). Quelle: https://github.com/cmusphinx/cmudict. Der Lizenzhinweis steht in `LICENSE_CMUdict.txt`.
- Deutsche Lautgruppen beruhen größtenteils auf einer vereinfachten Schreibweisen-Annäherung, nicht auf einer vollständigen IPA-Prüfung. Einzelne Beispiele wie Nonne, Puppe und Tasse sind als geprüft gekennzeichnet. Komposita, Dialekte und einzelne Lautgruppen können weitere Korrekturen erfordern.
- Die Zahlencodes werden aus den aktuell eingestellten Konsonantenzuordnungen berechnet. Die Wörterbuchdaten enthalten keine festen Zahlencodes.
- Für ein- und zweistellige Zahlen wird eine exakte Übereinstimmung verlangt. Bei dreistelligen Zahlen ist zusätzlich ein Präfix aus den ersten drei Codes zulässig.
- Es gibt keine dynamische Vorschlagssuche und keine externe Wörterbuch- oder KI-Anfrage. Die Standardliste wird lokal geladen und kann manuell bearbeitet werden.

Ein Treffer ist keine Garantie für korrekte Aussprache in jedem Dialekt oder für die Qualität eines Merkworts. Nicht geprüfte Lautfolgen erfordern eine manuelle Prüfung.
