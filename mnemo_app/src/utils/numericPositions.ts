export const supplementalZeros = ["0000", "000", "00"];
export const regularMajorPosition = (value: string) => /^(0|[1-9]\d{0,2})$/.test(value);
export const majorPositions = [
  ...supplementalZeros,
  ...Array.from({ length: 1000 }, (_, index) => String(index)),
];
