import type { AppLanguage } from "../types/settings";

import type {
    ListSubtype,
    SymbolCategory,
} from "../types/lists";


function resolveApiUrl(): string {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
  if (configuredUrl === undefined) {
    if (__DEV__) return "http://localhost:3001";
    throw new Error("EXPO_PUBLIC_API_URL is required in production.");
  }

  const baseUrl = configuredUrl.trim();
  const authority = /^(https?):\/\/([^/]+)(?:\/|$)/i.exec(baseUrl);
  const invalidMessage =
    "EXPO_PUBLIC_API_URL must be an HTTP or HTTPS base URL without credentials, a query, or a fragment.";
  if (!authority || /[\s\u0000-\u001f\u007f\\?#]/.test(baseUrl) || authority[2].includes("@")) {
    throw new Error(invalidMessage);
  }

  try {
    new URL(baseUrl);
  } catch {
    throw new Error(invalidMessage);
  }

  const isLoopback = /^(?:localhost|127(?:\.[0-9]{1,3}){3}|\[::1\])(?::[0-9]+)?$/i.test(authority[2]);
  if (!__DEV__ && authority[1].toLowerCase() === "http" && !isLoopback) {
    throw new Error("EXPO_PUBLIC_API_URL must use HTTPS in production except for loopback testing.");
  }

  return baseUrl.replace(/\/+$/, "");
}


type ApiListItem = {
  value: string;

  transcription?: string;

  meaning?: string;

  sharedOperatorKey?: string;

  groupId?: string;

  groupRole?:
    | "primary"
    | "related";

  pairId?: string;

  pairRole?:
    | "opening"
    | "closing";
};


type ApiGeneratedItem =
  ApiListItem & {
    symbol: string;
  };


const errorKeys = {
  NETWORK: "mode1.api.network",
  TIMEOUT: "mode1.api.timeout",
  INVALID_RESPONSE: "mode1.api.invalidResponse",
  INVALID_REQUEST: "mode1.api.invalidRequest",
  UNSUPPORTED_MEDIA_TYPE: "mode1.api.invalidRequest",
  PAYLOAD_TOO_LARGE: "mode1.api.tooLarge",
  AI_INPUT_TOO_LARGE: "mode1.api.tooLarge",
  RATE_LIMITED: "mode1.api.rateLimit",
  AI_BUSY: "mode1.api.rateLimit",
  AI_QUOTA: "mode1.api.quota",
  AI_REQUEST_BUDGET: "mode1.api.requestBudget",
  AI_DENIED: "mode1.api.disabled",
  AI_DISABLED: "mode1.api.disabled",
  AI_TIMEOUT: "mode1.api.timeout",
  AI_UPSTREAM_BUSY: "mode1.api.unavailable",
  AI_UPSTREAM_ERROR: "mode1.api.unavailable",
  AI_INVALID_RESPONSE: "mode1.api.unavailable",
  ORIGIN_DENIED: "mode1.api.unavailable",
  UNAVAILABLE: "mode1.api.unavailable",
} as const;

class MnemonicApiError extends Error {
  readonly code: keyof typeof errorKeys;

  constructor(code: keyof typeof errorKeys) {
    super(code);
    this.name = "MnemonicApiError";
    this.code = code;
  }
}

export function mnemonicApiErrorKey(error: unknown) {
  return error instanceof MnemonicApiError ? errorKeys[error.code] : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function errorCode(status: number, data: unknown): keyof typeof errorKeys {
  const code = isRecord(data) ? data.code : undefined;
  if (typeof code === "string" && Object.prototype.hasOwnProperty.call(errorKeys, code)) {
    return code as keyof typeof errorKeys;
  }
  if (status === 429) return "RATE_LIMITED";
  if (status === 400 || status === 415) return "INVALID_REQUEST";
  if (status === 413) return "PAYLOAD_TOO_LARGE";
  if (status === 504) return "TIMEOUT";
  return "UNAVAILABLE";
}

async function requestJson(path: string, options?: RequestInit): Promise<Record<string, unknown>> {
  const url = resolveApiUrl() + path;
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutMs = options?.method === "POST" ? 310000 : 15000;
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(new MnemonicApiError("TIMEOUT"));
      controller.abort();
    }, timeoutMs);
  });
  const request = async () => {
    let response: Response;
    try {
      response = await fetch(url, { ...options, signal: controller.signal });
    } catch {
      throw new MnemonicApiError("NETWORK");
    }
    let data: unknown;
    try {
      data = await response.json();
    } catch {
      if (response.ok) throw new MnemonicApiError("INVALID_RESPONSE");
    }
    if (!response.ok) throw new MnemonicApiError(errorCode(response.status, data));
    if (!isRecord(data)) throw new MnemonicApiError("INVALID_RESPONSE");
    return data;
  };
  try {
    return await Promise.race([request(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

// Empty mnemonic slots are UI placeholders, not actual excluded symbols.
function normalizeExclusions(symbols: string[] = []): string[] {
  return [...new Set(symbols.map(symbol => symbol.trim()).filter(Boolean))];
}

function postJson(path: string, body: object) {
  return requestJson("/api/symbols/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function readSymbol(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) throw new MnemonicApiError("INVALID_RESPONSE");
  return value.trim();
}

function readItems(data: Record<string, unknown>): ApiListItem[] {
  const items = data.items;
  if (!Array.isArray(items) || items.some(item => !isRecord(item) || typeof item.value !== "string")) {
    throw new MnemonicApiError("INVALID_RESPONSE");
  }
  return items;
}

export async function requestAiAvailability(): Promise<boolean> {
  try {
    const data = await requestJson("/api/health", { cache: "no-store", credentials: "omit", redirect: "error" });
    return data.ok === true && data.aiEnabled === true;
  } catch {
    return false;
  }
}

export async function requestListTemplate(subtype: ListSubtype): Promise<ApiListItem[]> {
  return readItems(await requestJson("/api/lists/" + encodeURIComponent(subtype) + "/template"));
}

export async function requestGeneratedList(
  subtype: ListSubtype,
  values: string[],
  enabledCategories: SymbolCategory[],
  excludedSymbols: string[],
  language: AppLanguage
): Promise<ApiGeneratedItem[]> {
  const data = await postJson("generate", { mode: subtype, values, enabledCategories, excludedSymbols: normalizeExclusions(excludedSymbols), language });
  return readItems(data).map(item => ({ ...item, symbol: readSymbol((item as Partial<ApiGeneratedItem>).symbol) }));
}

export async function requestMnemonicPair(
  openingValue: string,
  closingValue: string,
  existingSymbols: string[],
  enabledCategories: SymbolCategory[],
  language: AppLanguage
) {
  const data = await postJson("generate-pair", { openingValue, closingValue, existingSymbols: normalizeExclusions(existingSymbols), enabledCategories, language });
  return { openingSymbol: readSymbol(data.openingSymbol), closingSymbol: readSymbol(data.closingSymbol) };
}

export async function requestMnemonicPairPartner(
  fixedSymbol: string,
  missingValue: string,
  existingSymbols: string[],
  enabledCategories: SymbolCategory[],
  language: AppLanguage
): Promise<string> {
  const data = await postJson("generate-pair-partner", { fixedSymbol, missingValue, existingSymbols: normalizeExclusions(existingSymbols), enabledCategories, language });
  return readSymbol(data.symbol);
}

export async function requestRegeneratedMnemonic(
  value: string,
  existingSymbols: string[],
  enabledCategories: SymbolCategory[],
  language: AppLanguage,
  subtype?: ListSubtype,
): Promise<string> {
  const data = await postJson("regenerate", { value, existingSymbols: normalizeExclusions(existingSymbols), enabledCategories, language,
    ...(subtype ? { subtype } : {}),
  });
  return readSymbol(data.symbol);
}
