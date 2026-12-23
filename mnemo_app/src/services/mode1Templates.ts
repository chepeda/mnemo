import phonetics from "../data/letterPhonetics.json";
import alphabets from "../data/trainingAlphabets.json";
import type { ListSubtype } from "../types/lists";
import { specialCharacterOperatorKey } from "../utils/mode1ListHelpers";
import { requestListTemplate } from "./mnemonicApi";

export function loadMode1Template(subtype: ListSubtype): ReturnType<typeof requestListTemplate> {
  if (subtype === "hiragana" || subtype === "katakana") {
    const readings: Record<string, { names: { en: string } }> = phonetics[subtype];
    return Promise.resolve(alphabets[subtype].map(value => ({
      value, transcription: readings[value].names.en,
    })));
  }
  if (subtype === "zeroToHundred") {
    return Promise.resolve(alphabets.zeroToHundred.map(value => ({ value })));
  }
  if (subtype === "specialCharacters") {
    return Promise.resolve(alphabets.specialCharacters.map(value => ({
      value, sharedOperatorKey: specialCharacterOperatorKey(value),
    })));
  }
  return requestListTemplate(subtype);
}
