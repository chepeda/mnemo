import { SymbolView } from "expo-symbols";

export default function ExportIcon({ color }: { color: string }) {
  return (
    <SymbolView
      name={{ ios: "square.and.arrow.up", android: "ios_share", web: "ios_share" }}
      tintColor={color}
      size={22}
    />
  );
}
