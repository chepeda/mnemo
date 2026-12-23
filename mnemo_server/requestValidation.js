import { ApiError } from "./apiErrors.js";
import { normalizeMnemonicLanguage } from "./aiLanguage.js";

function invalid(message) {
  throw new ApiError(400, "INVALID_REQUEST", message);
}

function oversized() {
  throw new ApiError(413, "PAYLOAD_TOO_LARGE", "The request exceeds an input limit.");
}

export function validateSubtype(subtype, definitions) {
  if (typeof subtype !== "string" || !Object.hasOwn(definitions, subtype)) {
    invalid("Unsupported list subtype.");
  }
  return subtype;
}

function checkedString(value, field, limit, allowNumber = false) {
  if (allowNumber && Number.isFinite(value)) value = String(value);
  if (typeof value !== "string" || !value.trim()) invalid(`Invalid ${field}.`);
  if (value.length > limit) oversized();
  return value;
}

function checkedArray(body, field, limit, map) {
  if (!Object.hasOwn(body, field)) return undefined;
  const values = body[field];
  if (!Array.isArray(values)) invalid(`Invalid ${field}.`);
  if (values.length > limit) oversized();
  return values.map(map);
}

const routeFields = {
  generate: ["subtype", "mode", "values", "excludedSymbols"],
  "generate-pair": ["openingValue", "closingValue", "existingSymbols"],
  "generate-pair-partner": ["fixedSymbol", "missingValue", "existingSymbols"],
  regenerate: ["value", "existingSymbols", "subtype"],
};
export const generationRoutes = Object.keys(routeFields);

export function validateGeneration(body, route, definitions, categories, limits) {
  if (!body || typeof body !== "object" || Array.isArray(body)) invalid("Expected a JSON object.");
  const fields = routeFields[route];
  if (Object.keys(body).some(key => !fields.includes(key) && key !== "language" && key !== "enabledCategories")) {
    invalid("Unexpected request field.");
  }

  const enabledCategories = checkedArray(body, "enabledCategories", Object.keys(categories).length, value => {
    if (typeof value !== "string" || !Object.hasOwn(categories, value)) invalid("Unsupported symbol category.");
    return value;
  });
  if (enabledCategories && new Set(enabledCategories).size !== enabledCategories.length) {
    invalid("Duplicate symbol category.");
  }
  // Legacy language strings fall back to German without entering any prompt.
  if (Object.hasOwn(body, "language")) checkedString(body.language, "language", 64);
  const language = normalizeMnemonicLanguage(body.language);
  const symbolField = route === "generate" ? "excludedSymbols" : "existingSymbols";
  const symbols = checkedArray(body, symbolField, limits.symbols, value =>
    checkedString(value, symbolField, limits.symbolLength)) ?? [];
  const result = { enabledCategories, language, symbols: [...new Set(symbols)] };

  if (route === "generate") {
    const subtype = validateSubtype(Object.hasOwn(body, "subtype") ? body.subtype : body.mode, definitions);
    if (Object.hasOwn(body, "mode") && body.mode !== subtype) invalid("Conflicting mode and subtype.");
    const allowed = definitions[subtype].values.map(String);
    const allowedSet = new Set(allowed);
    const requested = checkedArray(body, "values", allowed.length, value => {
      const normalized = checkedString(value, "values", limits.valueLength, true);
      if (!allowedSet.has(normalized)) invalid("Unsupported learning value for this list.");
      return normalized;
    });
    // Keep the existing de-duplication and order for legacy clients.
    const values = requested ? [...new Set(requested)] : allowed;
    if (values.length > limits.values) oversized();
    return { ...result, subtype, values };
  }

  for (const field of fields) {
    if (field === symbolField || field === "subtype") continue;
    const isSymbol = field === "fixedSymbol";
    result[field] = checkedString(body[field], field, isSymbol ? limits.symbolLength : limits.valueLength, !isSymbol);
  }
  if (route === "regenerate" && Object.hasOwn(body, "subtype")) {
    const subtype = validateSubtype(body.subtype, definitions);
    if (!definitions[subtype].values.some(value => String(value) === result.value)) {
      invalid("Unsupported learning value for this list.");
    }
    result.subtype = subtype;
  }
  if (route === "generate-pair" && result.openingValue.trim() === result.closingValue.trim()) {
    invalid("A pair requires distinct learning values.");
  }
  return result;
}
