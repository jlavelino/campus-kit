import { create } from 'zustand';
import {
  DEFAULT_CUSTOM_DIMENSIONS,
  type CustomIdDimensions,
  type IdPresetKey,
  type PaperSheetKey,
} from '../constants/presets';

export interface ImageDimensions {
  width: number;
  height: number;
}

export type SegmentationStatus = 'idle' | 'processing' | 'ready' | 'error';

interface IdPhotoState {
  sourceUri: string | null;
  sourceDimensions: ImageDimensions | null;
  croppedUri: string | null;
  croppedDimensions: ImageDimensions | null;
  maskUri: string | null;
  isSegmenting: boolean;
  segmentationStatus: SegmentationStatus;
  segmentationError: string | null;
  edgeFeathering: boolean;
  preset: IdPresetKey;
  customDimensions: CustomIdDimensions;
  backgroundColor: string;
  paperSheet: PaperSheetKey;
  setSourceUri: (uri: string | null) => void;
  setSourcePhoto: (uri: string, dimensions: ImageDimensions) => void;
  setCroppedPhoto: (uri: string, dimensions: ImageDimensions) => void;
  clearCroppedPhoto: () => void;
  startSegmentation: () => void;
  setMaskUri: (uri: string | null) => void;
  setSegmentationError: (message: string | null) => void;
  setEdgeFeathering: (enabled: boolean) => void;
  clearSegmentation: () => void;
  setPreset: (preset: IdPresetKey) => void;
  setCustomDimensions: (dimensions: CustomIdDimensions) => void;
  setBackgroundColor: (color: string) => void;
  setPaperSheet: (sheet: PaperSheetKey) => void;
  reset: () => void;
}

const initialSegmentationState = {
  maskUri: null as string | null,
  isSegmenting: false,
  segmentationStatus: 'idle' as SegmentationStatus,
  segmentationError: null as string | null,
};

const initialState = {
  sourceUri: null,
  sourceDimensions: null,
  croppedUri: null,
  croppedDimensions: null,
  ...initialSegmentationState,
  edgeFeathering: true,
  preset: '2x2' as IdPresetKey,
  customDimensions: DEFAULT_CUSTOM_DIMENSIONS,
  backgroundColor: '#FFFFFF',
  paperSheet: '4R' as PaperSheetKey,
};

export const useIdPhotoStore = create<IdPhotoState>((set) => ({
  ...initialState,
  setSourceUri: (sourceUri) =>
    set((state) => ({
      sourceUri,
      sourceDimensions: sourceUri ? state.sourceDimensions : null,
      croppedUri: null,
      croppedDimensions: null,
      ...initialSegmentationState,
    })),
  setSourcePhoto: (sourceUri, sourceDimensions) =>
    set({
      sourceUri,
      sourceDimensions,
      croppedUri: null,
      croppedDimensions: null,
      ...initialSegmentationState,
    }),
  setCroppedPhoto: (croppedUri, croppedDimensions) =>
    set({
      croppedUri,
      croppedDimensions,
      ...initialSegmentationState,
    }),
  clearCroppedPhoto: () =>
    set({
      croppedUri: null,
      croppedDimensions: null,
      ...initialSegmentationState,
    }),
  startSegmentation: () =>
    set({
      isSegmenting: true,
      segmentationStatus: 'processing',
      segmentationError: null,
    }),
  setMaskUri: (maskUri) =>
    set({
      maskUri,
      isSegmenting: false,
      segmentationStatus: maskUri ? 'ready' : 'idle',
      segmentationError: null,
    }),
  setSegmentationError: (segmentationError) =>
    set({
      isSegmenting: false,
      segmentationStatus: segmentationError ? 'error' : 'idle',
      segmentationError,
    }),
  setEdgeFeathering: (edgeFeathering) => set({ edgeFeathering }),
  clearSegmentation: () => set(initialSegmentationState),
  setPreset: (preset) => set({ preset }),
  setCustomDimensions: (customDimensions) =>
    set({ customDimensions, preset: 'custom' }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setPaperSheet: (paperSheet) => set({ paperSheet }),
  reset: () => set(initialState),
}));
