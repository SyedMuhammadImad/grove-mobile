import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseSavedMixes, serializeSavedMixes, type SavedMix } from './savedMixCodec';

const KEY = 'grove.savedSoundMixes.v1';
let pendingWrite: Promise<void> = Promise.resolve();
let writeFailed = false;
export type { SavedMix } from './savedMixCodec';
export async function loadSavedMixes() { await pendingWrite; return parseSavedMixes(await AsyncStorage.getItem(KEY)); }
export function takeSavedMixWriteFailure() { const failed = writeFailed; writeFailed = false; return failed; }
export async function storeSavedMixes(mixes: SavedMix[]) {
  const encoded = serializeSavedMixes(mixes);
  const write = pendingWrite.then(() => AsyncStorage.setItem(KEY, encoded));
  pendingWrite = write.then(() => {}, () => { writeFailed = true; });
  await write;
}
