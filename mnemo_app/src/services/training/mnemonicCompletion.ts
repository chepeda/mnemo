import type { RecallQuestion } from "./listTrainerEngine";

export function mnemonicComparisonKey(value: string): string {
  return value.normalize("NFC").toLowerCase().replace(/ς/g, "σ").normalize("NFC");
}

export function completeMnemonic(
  question: RecallQuestion, previous: string, input: string, appendAllowed: boolean,
): string {
  // Corrections and deletions must never insert the completion again.
  if (question.kind !== "mnemonic" || !appendAllowed || input.length <= previous.length ||
      !input.startsWith(previous)) return input;

  const prefix = mnemonicComparisonKey(input);
  const initialLetters = prefix.match(/^[\p{L}\p{M}]+/u)?.[0].match(/\p{L}/gu)?.length ?? 0;
  if (initialLetters < 3) return input;

  const matches = new Map<string, string>();
  for (const { value } of question.answers) {
    const key = mnemonicComparisonKey(value);
    if (key.startsWith(prefix) && !matches.has(key)) matches.set(key, value);
  }
  if (matches.size !== 1 || matches.has(prefix)) return input;
  return matches.values().next().value ?? input;
}

export function canCompleteMnemonicEdit(
  previous: string, input: string, edit: { composing?: boolean; atEnd: boolean; inputType?: string; key?: string },
): boolean {
  if (edit.composing || !edit.atEnd) return false;
  if (edit.inputType !== undefined) return edit.inputType === "insertText" || edit.inputType === "insertFromComposition";
  const added = input.slice(previous.length);
  return Boolean(edit.key && /^\p{L}\p{M}*$/u.test(edit.key) && added.normalize("NFC") === edit.key.normalize("NFC"));
}
