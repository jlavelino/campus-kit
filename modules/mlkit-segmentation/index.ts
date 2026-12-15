import { requireOptionalNativeModule } from 'expo';

export interface SubjectSegmentationResult {
  /** Local file:// URI of the generated lossless PNG alpha mask. */
  maskUri: string;
  width: number;
  height: number;
}

interface MlkitSegmentationNativeModule {
  segmentForegroundAsync(imageUri: string): Promise<SubjectSegmentationResult>;
}

const nativeModule =
  requireOptionalNativeModule<MlkitSegmentationNativeModule>('MlkitSegmentation');

/**
 * Returns true when the native ML Kit Subject Segmentation module is linked
 * (Android Development Build). Returns false on Web or Expo Go.
 */
export function isSubjectSegmentationAvailable(): boolean {
  return nativeModule !== null;
}

/**
 * Runs on-device ML Kit Subject Segmentation on a local image URI and returns
 * a PNG alpha mask URI where alpha=255 is foreground and alpha=0 is background.
 */
export async function segmentForegroundAsync(
  imageUri: string
): Promise<SubjectSegmentationResult> {
  if (!nativeModule) {
    throw new Error(
      'Offline background removal requires the Android Development Build (ML Kit Subject Segmentation is unavailable on this platform).'
    );
  }

  return nativeModule.segmentForegroundAsync(imageUri);
}
