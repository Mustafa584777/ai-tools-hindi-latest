import { getIdbImage } from './idb';

export async function fetchLocalPendingImage(imagePath: string): Promise<string | null> {
  if (!imagePath) return null;
  return getIdbImage(imagePath);
}
