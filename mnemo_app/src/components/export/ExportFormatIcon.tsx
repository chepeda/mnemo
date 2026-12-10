import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import type { ThemePalette } from "../../theme/palette";
import type { ExportFormat } from "../../types/export";

const formatColors = {
  pdf: "#D95757",
  docx: "#4386CE",
  txt: "#969CA8",
  csv: "#299B68",
  json: "#D3A047",
} as const;

const rgb = (color: string) => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));

function luminance(color: string) {
  const [r, g, b] = rgb(color).map(channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function exportFormatColor(format: ExportFormat, palette: Pick<ThemePalette, "panel" | "mutedSurface" | "border" | "text">) {
  const original = formatColors[format];
  const backgrounds = [palette.panel, palette.mutedSurface, palette.border].map(luminance);
  const initial = rgb(original);
  const target = rgb(palette.text);
  // Preserve the format color where possible. Move toward the theme text
  // only as far as needed for 3:1 contrast in all three row states.
  for (let step = 0; step < 10; step++) {
    const color = step === 0 ? original : "#" + initial.map((channel, i) =>
      Math.round(channel + (target[i] - channel) * step / 10).toString(16).padStart(2, "0")).join("");
    const light = luminance(color);
    if (backgrounds.every(bg => (Math.max(bg, light) + 0.05) / (Math.min(bg, light) + 0.05) >= 3)) {
      return color;
    }
  }
  return palette.text;
}

export default function ExportFormatIcon({ format, palette }: {
  format: ExportFormat;
  palette: ThemePalette;
}) {
  const color = exportFormatColor(format, palette);
  if (format === "json") {
    return (
      <View aria-hidden style={{ width: 22, height: 22, alignItems: "center", justifyContent: "center" }}>
        <View style={{
          width: 17, height: 20, borderWidth: 1.5, borderColor: color,
          borderRadius: 3, alignItems: "center", justifyContent: "center",
        }}>
          <SymbolView name={{ ios: "curlybraces", android: "data_object", web: "data_object" }}
            tintColor={color} size={13} />
        </View>
      </View>
    );
  }
  return (
    <SymbolView
      aria-hidden
      name={format === "csv"
        ? { ios: "tablecells", android: "table_view", web: "table_view" }
        : { ios: "doc.text", android: "description", web: "description" }}
      tintColor={color}
      size={22}
    />
  );
}
