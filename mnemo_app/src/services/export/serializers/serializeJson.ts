import type { ExportSnapshot } from "../../../types/export";

export function serializeJson(snapshot: ExportSnapshot): string {
  return JSON.stringify(snapshot, null, 2) + "\n";
}
