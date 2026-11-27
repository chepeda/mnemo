declare const catalog: {
  catalogId: string;
  catalogVersion: string;
  catalogState: string;
  entries: Array<
    [number, "single", string, "de" | "en", string] |
    [number, "two_word_reserve", string,
      [number, string, "de" | "en", string],
      [number, string, "de" | "en", string], string]
  >;
};
export default catalog;
