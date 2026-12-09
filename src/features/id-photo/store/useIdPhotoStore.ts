import { create } from 'zustand';
import type { IdPresetKey, PaperSheetKey } from '../constants/presets';

interface IdPhotoState {
  sourceUri: string | null;
  preset: IdPresetKey;
  backgroundColor: string;
  paperSheet: PaperSheetKey;
  setSourceUri: (uri: string | null) => void;
  setPreset: (preset: IdPresetKey) => void;
  setBackgroundColor: (color: string) => void;
  setPaperSheet: (sheet: PaperSheetKey) => void;
  reset: () => void;
}

const initialState = {
  sourceUri: null,
  preset: '2x2' as IdPresetKey,
  backgroundColor: '#FFFFFF',
  paperSheet: '4R' as PaperSheetKey,
};

export const useIdPhotoStore = create<IdPhotoState>((set) => ({
  ...initialState,
  setSourceUri: (sourceUri) => set({ sourceUri }),
  setPreset: (preset) => set({ preset }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setPaperSheet: (paperSheet) => set({ paperSheet }),
  reset: () => set(initialState),
}));
