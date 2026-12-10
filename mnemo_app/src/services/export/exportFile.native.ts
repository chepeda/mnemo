import { Directory, File, Paths } from "expo-file-system";
import { isAvailableAsync, shareAsync } from "expo-sharing";
import type { ExportFile } from "./exportList";

const retentionMs = 7 * 24 * 60 * 60 * 1000;
let sequence = 0;

export const isNativeExportAvailable = isAvailableAsync;

export async function shareExportFile(file: ExportFile, dialogTitle: string): Promise<void> {
  const root = new Directory(Paths.cache, "mnemo-exports");
  root.create({ idempotent: true });

  const now = Date.now();
  // Only purge Mnemo's own old share directories. Retain the current file
  // after the sheet returns because the receiving app may still read it.
  try {
    for (const child of root.list()) {
      if (!(child instanceof Directory)) continue;
      const match = /^(\d+)-\d+$/.exec(child.name);
      if (match && now - Number(match[1]) > retentionMs) child.delete();
    }
  } catch {
    // Cleanup is optional and cannot prevent a new share.
  }

  let folder = new Directory(root, now + "-" + sequence++);
  while (folder.exists) folder = new Directory(root, now + "-" + sequence++);
  folder.create();
  const destination = new File(folder, file.filename);
  await destination.write(file.content);
  await shareAsync(destination.uri, {
    mimeType: file.mimeType.split(";")[0],
    dialogTitle,
  });
}
