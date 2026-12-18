import { Directory, File, Paths } from 'expo-file-system';
import type {
  CustomIdDimensions,
  IdPresetKey,
  PaperSheetKey,
} from '../constants/presets';
import type { PhotoAdjustments } from './colorFilters';

export const PROJECTS_DIR_NAME = 'campuskit-id-projects';
export const PROJECTS_INDEX_FILENAME = 'projects-index.json';
export const PROJECTS_SCHEMA_VERSION = 1 as const;

export interface SavedIdProject {
  id: string;
  createdAt: string;
  updatedAt: string;
  preset: IdPresetKey;
  customDimensions: CustomIdDimensions;
  paperSheet: PaperSheetKey;
  backgroundColor: string;
  edgeFeathering: boolean;
  adjustments: PhotoAdjustments;
  nameTagEnabled: boolean;
  nameTagText: string;
  /** Persisted 300 DPI single ID image stored in document storage. */
  renderedPhotoUri: string;
  /** Lightweight preview thumbnail for the Saved IDs history list. */
  thumbnailUri: string;
  widthPx: number;
  heightPx: number;
}

export interface SavedProjectsIndex {
  version: typeof PROJECTS_SCHEMA_VERSION;
  projects: SavedIdProject[];
}

export function createProjectId(): string {
  const suffix = Math.random().toString(36).slice(2, 8);
  return `id-${Date.now()}-${suffix}`;
}

export function getProjectsDirectory(): Directory {
  return new Directory(Paths.document, PROJECTS_DIR_NAME);
}

/**
 * Ensures the local CampusKit ID projects directory exists under document storage.
 */
export function ensureProjectsDirectory(): Directory {
  const dir = getProjectsDirectory();
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

export function getProjectsIndexFile(): File {
  return new File(getProjectsDirectory(), PROJECTS_INDEX_FILENAME);
}

export function getProjectPhotoFile(projectId: string): File {
  return new File(getProjectsDirectory(), `${projectId}-photo.jpg`);
}

export function getProjectThumbnailFile(projectId: string): File {
  return new File(getProjectsDirectory(), `${projectId}-thumb.jpg`);
}
