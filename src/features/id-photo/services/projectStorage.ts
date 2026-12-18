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

export interface SaveProjectInput {
  renderedPhotoUri: string;
  thumbnailUri?: string;
  widthPx: number;
  heightPx: number;
  preset: IdPresetKey;
  customDimensions: CustomIdDimensions;
  paperSheet: PaperSheetKey;
  backgroundColor: string;
  edgeFeathering: boolean;
  adjustments: PhotoAdjustments;
  nameTagEnabled: boolean;
  nameTagText: string;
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

async function readProjectsIndex(): Promise<SavedProjectsIndex> {
  const indexFile = getProjectsIndexFile();
  if (!indexFile.exists) {
    return { version: PROJECTS_SCHEMA_VERSION, projects: [] };
  }

  try {
    const raw = await indexFile.text();
    const parsed = JSON.parse(raw) as Partial<SavedProjectsIndex>;
    if (!Array.isArray(parsed.projects)) {
      return { version: PROJECTS_SCHEMA_VERSION, projects: [] };
    }
    return {
      version: PROJECTS_SCHEMA_VERSION,
      projects: parsed.projects,
    };
  } catch {
    return { version: PROJECTS_SCHEMA_VERSION, projects: [] };
  }
}

export function writeProjectsIndex(index: SavedProjectsIndex): void {
  ensureProjectsDirectory();
  const indexFile = getProjectsIndexFile();
  indexFile.write(JSON.stringify(index, null, 2));
}

/**
 * Lists all locally saved ID photo projects sorted newest-first,
 * skipping any entries whose persisted image file was removed externally.
 */
export async function listProjects(): Promise<SavedIdProject[]> {
  const index = await readProjectsIndex();
  return index.projects
    .filter((project) => new File(project.renderedPhotoUri).exists)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/**
 * Copies the rendered 300 DPI ID photo into persistent document storage and
 * appends its metadata + timestamps to the local projects JSON index.
 */
export async function saveProject(
  input: SaveProjectInput
): Promise<SavedIdProject> {
  ensureProjectsDirectory();

  const id = createProjectId();
  const now = new Date().toISOString();

  const sourcePhoto = new File(input.renderedPhotoUri);
  const photoBytes = await sourcePhoto.bytes();
  const destPhoto = getProjectPhotoFile(id);
  destPhoto.write(photoBytes);

  let persistedThumbUri = destPhoto.uri;
  if (input.thumbnailUri && input.thumbnailUri !== input.renderedPhotoUri) {
    const sourceThumb = new File(input.thumbnailUri);
    if (sourceThumb.exists) {
      const thumbBytes = await sourceThumb.bytes();
      const destThumb = getProjectThumbnailFile(id);
      destThumb.write(thumbBytes);
      persistedThumbUri = destThumb.uri;
    }
  }

  const project: SavedIdProject = {
    id,
    createdAt: now,
    updatedAt: now,
    preset: input.preset,
    customDimensions: { ...input.customDimensions },
    paperSheet: input.paperSheet,
    backgroundColor: input.backgroundColor,
    edgeFeathering: input.edgeFeathering,
    adjustments: { ...input.adjustments },
    nameTagEnabled: input.nameTagEnabled,
    nameTagText: input.nameTagText,
    renderedPhotoUri: destPhoto.uri,
    thumbnailUri: persistedThumbUri,
    widthPx: input.widthPx,
    heightPx: input.heightPx,
  };

  const index = await readProjectsIndex();
  writeProjectsIndex({
    version: PROJECTS_SCHEMA_VERSION,
    projects: [project, ...index.projects],
  });

  return project;
}
