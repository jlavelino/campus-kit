import { create } from 'zustand';
import type { IdPresetKey, PaperSheetKey } from '../constants/presets';

export interface ImageDimensions {
  width: number;
  height: number;
}

interface IdPhotoState {
  sourceUri: string | null;
  sourceDimensions: ImageDimensions | null;
  preset: IdPresetKey;
  backgroundColor: string;
  paperSheet: PaperSheetKey;
  setSourceUri: (uri: string | null) => void;
  setSourcePhoto: (uri: string, dimensions: ImageDimensions) => void;
  setPreset: (preset: IdPresetKey) => void;
  setBackgroundColor: (color: string) => void;
  setPaperSheet: (sheet: PaperSheetKey) => void;
  reset: () => void;
}

const initialState = {
  sourceUri: null,
  sourceDimensions: null,
  preset: '2x2' as IdPresetKey,
  backgroundColor: '#FFFFFF',
  paperSheet: '4R' as PaperSheetKey,
};

export const useIdPhotoStore = create<IdPhotoState>((set) => ({
  ...initialState,
  setSourceUri: (sourceUri) =>
    set((state) => ({
      sourceUri,
      sourceDimensions: sourceUri ? state.sourceDimensions : null,
    })),
  setSourcePhoto: (sourceUri, sourceDimensions) =>
    set({ sourceUri, sourceDimensions }),
  setPreset: (preset) => set({ preset }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setPaperSheet: (paperSheet) => set({ paperSheet }),
  reset: () => set(initialState),
}));
