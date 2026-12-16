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
  fromCache: boolean;
}

export interface ExtractForegroundMaskOptions {
  /** Skip cached mask and re-run on-device segmentation (default: false). */
  forceRefresh?: boolean;
  /** Number of automatic retries on transient ML Kit failures (default: 1). */
  maxRetries?: number;
}

interface CachedMaskEntry {
  maskUri: string;
  width: number;
  height: number;
}

const MAX_CACHE_ENTRIES = 10;
const RETRY_DELAY_MS = 350;

const maskCache = new Map<string, CachedMaskEntry>();

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setCachedMask(imageUri: string, entry: CachedMaskEntry) {
  if (maskCache.has(imageUri)) {
    maskCache.delete(imageUri);
  } else if (maskCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = maskCache.keys().next().value;
    if (oldestKey) {
      maskCache.delete(oldestKey);
    }
  }
  maskCache.set(imageUri, entry);
}

/**
 * Translates raw native / ML Kit exceptions into clear student-friendly messages.
 */
export function formatBgRemovalError(error: unknown): string {
  const raw =
    error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  const lower = raw.toLowerCase();

  if (lower.includes('android development build') || lower.includes('unavailable')) {
    return 'Offline background removal requires the Android Development Build.';
  }
  if (lower.includes('model') || lower.includes('download') || lower.includes('waiting')) {
    return 'Google Play Services is still preparing the offline segmentation model. Please retry in a few seconds.';
  }
  if (lower.includes('could not read image') || lower.includes('invalid')) {
    return 'Could not read the cropped photo. Please go back and re-select your image.';
  }

  return raw || 'Unable to remove background right now. Please tap Retry.';
}

/**
 * Returns true when on-device ML Kit Subject Segmentation is linked in this build.
 */
export function isOfflineBgRemovalSupported(): boolean {
  return isSubjectSegmentationAvailable();
}

/**
 * Clears either a specific cached alpha mask or the entire in-memory mask cache.
 */
export function clearMaskCache(imageUri?: string): void {
  if (imageUri) {
    maskCache.delete(imageUri);
    return;
  }
  maskCache.clear();
}

/**
 * Runs offline on-device subject segmentation on a local photo URI with local
 * cache reuse (keyed by photo URI) and graceful automatic retry on transient errors.
 */
export async function extractForegroundMask(
  imageUri: string,
  options: ExtractForegroundMaskOptions = {}
): Promise<BackgroundRemovalResult> {
  const { forceRefresh = false, maxRetries = 1 } = options;

  if (!imageUri.trim()) {
    throw new Error('A valid local photo URI is required for background removal.');
  }

  if (!isSubjectSegmentationAvailable()) {
    throw new Error(
      'Offline background removal is only available in the Android Development Build.'
    );
  }

  if (!forceRefresh) {
    const cached = maskCache.get(imageUri);
    if (cached && new File(cached.maskUri).exists) {
      return {
        ...cached,
        durationMs: 0,
        fromCache: true,
      };
    }
    if (cached) {
      maskCache.delete(imageUri);
    }
  }

  let lastError: unknown = null;

  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      const startedAt = Date.now();
      const result = await segmentForegroundAsync(imageUri);

      const maskFile = new File(result.maskUri);
      if (!maskFile.exists) {
        throw new Error(
          'Segmentation finished, but the alpha mask file could not be found.'
        );
      }

      setCachedMask(imageUri, {
        maskUri: result.maskUri,
        width: result.width,
        height: result.height,
      });

      return {
        maskUri: result.maskUri,
        width: result.width,
        height: result.height,
        durationMs: Date.now() - startedAt,
        fromCache: false,
      };
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries) {
        await wait(RETRY_DELAY_MS);
      }
    }
  }

  throw new Error(formatBgRemovalError(lastError));
}
