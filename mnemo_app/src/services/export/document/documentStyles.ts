export const MM_TO_PT = 72 / 25.4;

export const documentStyles = {
  page: { width: 210, height: 297, margin: 20 },
  colors: {
    white: "#FFFFFF", accent: "#243B65", stripe: "#EDF1F7",
    text: "#17233D", secondary: "#687180", border: "#D3DAE5",
  },
  points: { title: 22, section: 14, header: 11, body: 11, sign: 12, code: 11, small: 9 },
  fonts: { sans: "Noto Sans", mono: "Noto Sans Mono", hebrew: "Noto Sans Hebrew", math: "Noto Sans Math" },
  lineHeight: 1.2,
  padding: 2,
  compactGap: 4,
} as const;
