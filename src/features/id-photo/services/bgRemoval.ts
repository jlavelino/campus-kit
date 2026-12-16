import { File } from 'expo-file-system';
import {
  isSubjectSegmentationAvailable,
  segmentForegroundAsync,
} from '../../../../modules/mlkit-segmentation';

export interface BackgroundRemovalResult {
  maskUri: string;
  width: number;
  height: number;
  durationMs: number;
}

/**
 * Returns true when on-device ML Kit Subject Segmentation is linked in this build.
 */
export function isOfflineBgRemovalSupported(): boolean {
  return isSubjectSegmentationAvailable();
}

/**
 * Runs offline on-device subject segmentation on a local photo URI and returns
 * the saved lossless PNG alpha mask URI (alpha=255 foreground, alpha=0 background).
 */
export async function extractForegroundMask(
  imageUri: string
): Promise<BackgroundRemovalResult> {
  if (!imageUri.trim()) {
    throw new Error('A valid local photo URI is required for background removal.');
  }

  if (!isSubjectSegmentationAvailable()) {
    throw new Error(
      'Offline background removal is only available in the Android Development Build.'
    );
  }

  const startedAt = Date.now();
  const result = await segmentForegroundAsync(imageUri);

  const maskFile = new File(result.maskUri);
  if (!maskFile.exists) {
    throw new Error('Segmentation finished, but the alpha mask file could not be found.');
  }

  return {
    maskUri: result.maskUri,
    width: result.width,
    height: result.height,
    durationMs: Date.now() - startedAt,
  };
}
