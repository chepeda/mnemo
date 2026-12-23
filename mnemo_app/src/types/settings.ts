export type InheritanceMode =
  | "custom"
  | "allOn"
  | "allOff";


export type AppLanguage =
  | "de"
  | "en";

export type MajorSystemLanguage = "de" | "en";


export type AppSettings = {
  inheritanceMode:
    InheritanceMode;

  language:
    AppLanguage;
  mnemonicLanguage?: AppLanguage | null;

  theme: AppTheme;

  majorSystemEnabled: boolean;
  majorSystemLanguage: MajorSystemLanguage;
  majorSystemSecondaryLanguage: MajorSystemLanguage | null;
};
export type AppTheme = "classic" | "classicInverted" | "nightBlue" | "warmBeige";
