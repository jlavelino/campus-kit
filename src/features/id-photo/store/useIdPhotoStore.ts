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

interface IdPhotoState {
  sourceUri: string | null;
  sourceDimensions: ImageDimensions | null;
  croppedUri: string | null;
  croppedDimensions: ImageDimensions | null;
  preset: IdPresetKey;
  customDimensions: CustomIdDimensions;
  backgroundColor: string;
  paperSheet: PaperSheetKey;
  setSourceUri: (uri: string | null) => void;
  setSourcePhoto: (uri: string, dimensions: ImageDimensions) => void;
  setCroppedPhoto: (uri: string, dimensions: ImageDimensions) => void;
  clearCroppedPhoto: () => void;
  setPreset: (preset: IdPresetKey) => void;
  setCustomDimensions: (dimensions: CustomIdDimensions) => void;
  setBackgroundColor: (color: string) => void;
  setPaperSheet: (sheet: PaperSheetKey) => void;
  reset: () => void;
}

const initialState = {
  sourceUri: null,
  sourceDimensions: null,
  croppedUri: null,
  croppedDimensions: null,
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
    })),
  setSourcePhoto: (sourceUri, sourceDimensions) =>
    set({
      sourceUri,
      sourceDimensions,
      croppedUri: null,
      croppedDimensions: null,
    }),
  setCroppedPhoto: (croppedUri, croppedDimensions) =>
    set({ croppedUri, croppedDimensions }),
  clearCroppedPhoto: () => set({ croppedUri: null, croppedDimensions: null }),
  setPreset: (preset) => set({ preset }),
  setCustomDimensions: (customDimensions) =>
    set({ customDimensions, preset: 'custom' }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setPaperSheet: (paperSheet) => set({ paperSheet }),
  reset: () => set(initialState),
}));
