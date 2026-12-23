import inventory from "./letterPhonetics.json" with { type: "json" };

export function kanaDefinition(script) {
  const values = Object.keys(inventory[script]);
  const metadataByValue = Object.fromEntries(values.map(value => [
    value, { transcription: inventory[script][value].names.en },
  ]));
  return { listType: "letters", values, metadataByValue };
}

export function phoneticRequirement(subtype, value, language) {
  if (!Object.hasOwn(inventory, subtype) || !Object.hasOwn(inventory[subtype], value)) return undefined;
  const letter = inventory[subtype][value];
  return { value, letterName: letter.names[language], allowedInitials: [letter.initials[language]] };
}

export function matchesPhoneticInitial(symbol, requirement, language) {
  if (!requirement) return true;
  const firstLetter = Array.from(symbol.trim().normalize("NFC").toLocaleLowerCase(language))[0];
  return requirement.allowedInitials.includes(firstLetter) && !/\p{Extended_Pictographic}/u.test(symbol);
}
