import { create } from 'zustand';
import {
  DEFAULT_CUSTOM_DIMENSIONS,
  type CustomIdDimensions,
  type IdPresetKey,
  type PaperSheetKey,
} from '../constants/presets';
import {
  clampAdjustment,
  DEFAULT_PHOTO_ADJUSTMENTS,
  type PhotoAdjustments,
} from '../services/colorFilters';
import type { SavedIdProject } from '../services/projectStorage';

export interface ImageDimensions {
  width: number;
  height: number;
}

export type SegmentationStatus = 'idle' | 'processing' | 'ready' | 'error';

export type BrushMode = 'erase' | 'restore';
export type BrushHardness = 'soft' | 'hard';

/** Coordinates normalized to [0..1] so strokes scale cleanly from preview to 300 DPI export. */
export interface NormalizedPoint {
  x: number;
  y: number;
}

export interface MaskStroke {
  id: string;
  mode: BrushMode;
  points: NormalizedPoint[];
  /** Brush diameter as a ratio of canvas width (e.g., 0.08 = 8% of width). */
  sizeRatio: number;
  hardness: BrushHardness;
}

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
  brushMode: BrushMode;
  brushSize: number;
  brushHardness: BrushHardness;
  maskStrokes: MaskStroke[];
  redoStrokes: MaskStroke[];
  adjustments: PhotoAdjustments;
  nameTagEnabled: boolean;
  nameTagText: string;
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
  setBrushMode: (mode: BrushMode) => void;
  setBrushSize: (size: number) => void;
  setBrushHardness: (hardness: BrushHardness) => void;
  pushStroke: (stroke: MaskStroke) => void;
  undoStroke: () => void;
  redoStroke: () => void;
  clearStrokes: () => void;
  setAdjustment: (key: keyof PhotoAdjustments, value: number) => void;
  resetAdjustments: () => void;
  setNameTagEnabled: (enabled: boolean) => void;
  setNameTagText: (text: string) => void;
  setPreset: (preset: IdPresetKey) => void;
  setCustomDimensions: (dimensions: CustomIdDimensions) => void;
  setBackgroundColor: (color: string) => void;
  setPaperSheet: (sheet: PaperSheetKey) => void;
  loadSavedProject: (project: SavedIdProject) => void;
  reset: () => void;
}

const initialSegmentationState = {
  maskUri: null as string | null,
  isSegmenting: false,
  segmentationStatus: 'idle' as SegmentationStatus,
  segmentationError: null as string | null,
  maskStrokes: [] as MaskStroke[],
  redoStrokes: [] as MaskStroke[],
};

const initialState = {
  sourceUri: null,
  sourceDimensions: null,
  croppedUri: null,
  croppedDimensions: null,
  ...initialSegmentationState,
  edgeFeathering: true,
  brushMode: 'erase' as BrushMode,
  brushSize: 24,
  brushHardness: 'soft' as BrushHardness,
  adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS },
  nameTagEnabled: false,
  nameTagText: '',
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
      maskStrokes: [],
      redoStrokes: [],
    }),
  setSegmentationError: (segmentationError) =>
    set({
      isSegmenting: false,
      segmentationStatus: segmentationError ? 'error' : 'idle',
      segmentationError,
    }),
  setEdgeFeathering: (edgeFeathering) => set({ edgeFeathering }),
  clearSegmentation: () => set(initialSegmentationState),
  setBrushMode: (brushMode) => set({ brushMode }),
  setBrushSize: (brushSize) =>
    set({ brushSize: Math.max(8, Math.min(64, Math.round(brushSize))) }),
  setBrushHardness: (brushHardness) => set({ brushHardness }),
  pushStroke: (stroke) =>
    set((state) => ({
      maskStrokes: [...state.maskStrokes, stroke],
      redoStrokes: [],
    })),
  undoStroke: () =>
    set((state) => {
      if (state.maskStrokes.length === 0) return state;
      const last = state.maskStrokes[state.maskStrokes.length - 1];
      return {
        maskStrokes: state.maskStrokes.slice(0, -1),
        redoStrokes: [...state.redoStrokes, last],
      };
    }),
  redoStroke: () =>
    set((state) => {
      if (state.redoStrokes.length === 0) return state;
      const next = state.redoStrokes[state.redoStrokes.length - 1];
      return {
        maskStrokes: [...state.maskStrokes, next],
        redoStrokes: state.redoStrokes.slice(0, -1),
      };
    }),
  clearStrokes: () => set({ maskStrokes: [], redoStrokes: [] }),
  setAdjustment: (key, value) =>
    set((state) => ({
      adjustments: {
        ...state.adjustments,
        [key]: clampAdjustment(value),
      },
    })),
  resetAdjustments: () =>
    set({ adjustments: { ...DEFAULT_PHOTO_ADJUSTMENTS } }),
  setNameTagEnabled: (nameTagEnabled) => set({ nameTagEnabled }),
  setNameTagText: (nameTagText) => set({ nameTagText }),
  setPreset: (preset) => set({ preset }),
  setCustomDimensions: (customDimensions) =>
    set({ customDimensions, preset: 'custom' }),
  setBackgroundColor: (backgroundColor) => set({ backgroundColor }),
  setPaperSheet: (paperSheet) => set({ paperSheet }),
  loadSavedProject: (project) =>
    set({
      ...initialState,
      sourceUri: project.renderedPhotoUri,
      sourceDimensions: { width: project.widthPx, height: project.heightPx },
      croppedUri: project.renderedPhotoUri,
      croppedDimensions: { width: project.widthPx, height: project.heightPx },
      preset: project.preset,
      customDimensions: { ...project.customDimensions },
      backgroundColor: project.backgroundColor,
      edgeFeathering: project.edgeFeathering,
      paperSheet: project.paperSheet,
    }),
  reset: () => set(initialState),
}));
