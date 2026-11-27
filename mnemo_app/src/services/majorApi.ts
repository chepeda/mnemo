import type { MajorSystemLanguage } from "../types/settings";
import type { MajorAssignmentDigits } from "./majorAssignmentStorage";

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3001";

export type MajorSuggestion = { value: string; symbol: string; source: "dictionary";
  language?: MajorSystemLanguage };
export type MajorGenerationResult = {
  items: MajorSuggestion[];
  unfilled: string[];
};

/** A 100-value block can be requested at once; the server searches its bundled dictionaries. */
export async function requestMajorSuggestions(input: {
  start: number;
  values: number[];
  language: MajorSystemLanguage;
  digits: MajorAssignmentDigits;
  secondaryLanguage?: MajorSystemLanguage;
  secondaryDigits?: MajorAssignmentDigits;
  excludedSymbols: string[];
  signal?: AbortSignal;
}): Promise<MajorGenerationResult> {
  const { signal, ...payload } = input;
  const response = await fetch(`${API_URL}/api/major/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const data: unknown = await response.json();
  if (!data || typeof data !== "object") throw new Error("Invalid major server response");
  const parsed = data as { error?: string; items?: unknown; unfilled?: unknown };
  if (!response.ok) throw new Error(parsed.error ?? "MJ generation failed");
  if (!Array.isArray(parsed.items) || !Array.isArray(parsed.unfilled)) {
    throw new Error("Invalid major server response");
  }
  const items = parsed.items.filter((item): item is MajorSuggestion =>
    item && typeof item === "object" && typeof item.value === "string" && typeof item.symbol === "string" &&
    item.source === "dictionary" &&
    (item.language === undefined || item.language === "de" || item.language === "en"));
  return { items, unfilled: parsed.unfilled.filter((item): item is string => typeof item === "string") };
}
