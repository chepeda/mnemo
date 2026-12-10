import type { ExportSnapshot } from "../../../types/export";

const columns = [
  "list_name", "category", "subtype", "interface_language", "major_language",
  "major_secondary_language", "word_language", "value", "description", "meaning",
  "transcription", "mnemonic_index", "mnemonic",
];

// CSV quoting alone never neutralizes spreadsheet formulas. Guard formula
// prefixes even after invisible characters, plus leading tab/CR/LF.
const spreadsheetPrefix = /^[\s\p{Cc}\p{Cf}]*(?:[=+@＝＋－＠-]|[\t\r\n])/u;

function escapeField(value: string): string {
  const safe = spreadsheetPrefix.test(value) ? "'" + value : value;
  return '"' + safe.replace(/"/g, '""') + '"';
}

export function serializeCsv(snapshot: ExportSnapshot): string {
  const isMajor = snapshot.category === "major";
  const listColumns = [
    snapshot.name, snapshot.category, isMajor ? "" : snapshot.subtype,
    snapshot.interfaceLanguage, isMajor ? snapshot.majorLanguage : "",
    isMajor ? snapshot.secondaryLanguage ?? "" : "",
  ];

  const rows = snapshot.entries.flatMap(entry => {
    const entryColumns = [
      ...listColumns,
      "major" in entry ? entry.major?.wordLanguage ?? "" : "",
      entry.value,
      "major" in entry ? entry.major?.scene ?? "" : "displayDescription" in entry ? entry.displayDescription ?? "" : "",
      "meaning" in entry ? entry.meaning ?? "" : "",
      "transcription" in entry ? entry.transcription ?? "" : "",
    ];
    return entry.mnemonics.length === 0
      ? [[...entryColumns, "", ""]]
      : entry.mnemonics.map((mnemonic, index) => [...entryColumns, String(index + 1), mnemonic]);
  });

  return "\uFEFF" + [columns, ...rows].map(row => row.map(escapeField).join(",")).join("\r\n") + "\r\n";
}
