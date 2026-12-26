import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Picker from 'expo-document-picker';
import { exportBackup, GroveState, Tree } from './engine';
import { csv } from './exportCsv';
export { csv } from './exportCsv';
async function shareFile(name: string, content: string, mime: string) {
  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([content], { type: mime })); const a = document.createElement('a'); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); return;
  }
  if (!await Sharing.isAvailableAsync()) throw new Error('File sharing is unavailable on this device.');
  const file = new File(Paths.cache, name); file.create({ overwrite: true }); file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType: mime, dialogTitle: 'Save your Grove progress', UTI: mime === 'application/json' ? 'public.json' : 'public.comma-separated-values-text' });
}
export const shareBackup = (s: GroveState) => shareFile('grove-backup.json', exportBackup(s), 'application/json');
export const shareCSV = (trees: Tree[]) => shareFile('grove-sessions.csv', csv(trees), 'text/csv');
export async function chooseBackup(): Promise<string | null> {
  const result = await Picker.getDocumentAsync({ type: ['application/json', 'text/plain'], copyToCacheDirectory: true });
  if (result.canceled) return null;
  if ((result.assets[0].size ?? 0) > 20_000_000) throw new Error('Backup exceeds the 20 MB limit.');
  if (Platform.OS === 'web' && result.assets[0].file) return result.assets[0].file.text();
  return new File(result.assets[0].uri).text();
}

export async function shareForestImage(base64: string) {
  if (!/^[A-Za-z0-9+/=]+$/.test(base64) || base64.length > 20_000_000) throw new Error('The garden image could not be validated.');
  if (Platform.OS === 'web') {
    const a = document.createElement('a'); a.href = `data:image/png;base64,${base64}`; a.download = 'grove-garden.png'; a.click(); return;
  }
  if (!await Sharing.isAvailableAsync()) throw new Error('Image sharing is unavailable on this device.');
  const file = new File(Paths.cache, 'grove-garden.png'); file.create({ overwrite: true });
  file.write(Uint8Array.from(atob(base64), c => c.charCodeAt(0)));
  await Sharing.shareAsync(file.uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle: 'Share your Grove garden' });
}
