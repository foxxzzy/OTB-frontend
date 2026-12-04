// Getting scoresheet photos from the camera or the photo library.
//
// Uses the system camera/photo picker (expo-image-picker). An in-app live
// viewfinder would need expo-camera; the screen keeps a framed preview of the
// page just taken instead.

import * as ImagePicker from 'expo-image-picker';

import type { ScoresheetPage } from './scanTypes';

export type PickPagesResult =
  | { status: 'picked'; pages: ScoresheetPage[] }
  | { status: 'cancelled' }
  | { status: 'permissionDenied' };

// Re-encoding below full quality keeps uploads small and yields JPEG.
const IMAGE_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };

function toPages(result: ImagePicker.ImagePickerResult): PickPagesResult {
  if (result.canceled) return { status: 'cancelled' };
  return {
    status: 'picked',
    pages: result.assets.map((asset) => ({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' })),
  };
}

export async function takeScoresheetPhoto(): Promise<PickPagesResult> {
  const permission = await ImagePicker.requestCameraPermissionsAsync();
  if (!permission.granted) return { status: 'permissionDenied' };
  return toPages(await ImagePicker.launchCameraAsync(IMAGE_OPTIONS));
}

/** Several pages at once, in the order the user selects them. */
export async function chooseScoresheetPhotos(): Promise<PickPagesResult> {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { status: 'permissionDenied' };
  return toPages(
    await ImagePicker.launchImageLibraryAsync({ ...IMAGE_OPTIONS, allowsMultipleSelection: true, orderedSelection: true }),
  );
}
