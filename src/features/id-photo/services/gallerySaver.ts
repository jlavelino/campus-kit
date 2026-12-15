import * as MediaLibrary from 'expo-media-library';

export const CAMPUSKIT_ALBUM_NAME = 'CampusKit';

export interface SaveToGalleryResult {
  assetId: string;
  uri: string;
  albumName: string | null;
}

/**
 * Requests write permission and saves a local image URI into the device gallery,
 * organizing it into a dedicated "CampusKit" album when supported by the OS.
 */
export async function saveImageToGallery(
  localUri: string,
  albumName = CAMPUSKIT_ALBUM_NAME
): Promise<SaveToGalleryResult> {
  const permission = await MediaLibrary.requestPermissionsAsync(true);

  if (!permission.granted) {
    throw new Error(
      'Gallery permission is required to save your ID photo. Please enable Photos access in your device settings.'
    );
  }

  const asset = await MediaLibrary.createAssetAsync(localUri);
  let savedAlbum: string | null = null;

  try {
    const existingAlbum = await MediaLibrary.getAlbumAsync(albumName);
    if (existingAlbum) {
      await MediaLibrary.addAssetsToAlbumAsync([asset], existingAlbum, false);
    } else {
      await MediaLibrary.createAlbumAsync(albumName, asset, false);
    }
    savedAlbum = albumName;
  } catch {
    // Scoped storage on some Android OEMs may restrict album creation;
    // the asset is still saved to the main gallery.
    savedAlbum = null;
  }

  return {
    assetId: asset.id,
    uri: asset.uri,
    albumName: savedAlbum,
  };
}
