import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import type {
  CustomIdDimensions,
  IdPresetKey,
  PaperSheetKey,
} from '../constants/presets';
import type { PhotoAdjustments } from './colorFilters';

export const PROJECTS_DIR_NAME = 'campuskit-id-projects';
export const PROJECTS_INDEX_FILENAME = 'projects-index.json';
export const PROJECTS_SCHEMA_VERSION = 1 as const;
const THUMBNAIL_MAX_EDGE = 240;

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

function safeDeleteFile(file: File): void {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore file-system race conditions if a file was already removed.
  }
}

async function createThumbnailBytes(
  sourceUri: string,
  widthPx: number,
  heightPx: number
): Promise<Uint8Array | null> {
  const context = ImageManipulator.manipulate(sourceUri);
  try {
    const resizeTarget =
      widthPx >= heightPx
        ? { width: THUMBNAIL_MAX_EDGE }
        : { height: THUMBNAIL_MAX_EDGE };
    context.resize(resizeTarget);

    const rendered = await context.renderAsync();
    try {
      const saved = await rendered.saveAsync({
        format: SaveFormat.JPEG,
        compress: 0.78,
      });
      const tempFile = new File(saved.uri);
      const bytes = await tempFile.bytes();
      safeDeleteFile(tempFile);
      return bytes;
    } finally {
      rendered.release();
    }
  } catch {
    return null;
  } finally {
    context.release();
  }
}

/**
 * Copies the rendered 300 DPI ID photo into persistent document storage,
 * generates a lightweight thumbnail, and appends metadata to projects-index.json.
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
  } else {
    const thumbBytes = await createThumbnailBytes(
      destPhoto.uri,
      input.widthPx,
      input.heightPx
    );
    if (thumbBytes) {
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

/**
 * Deletes a saved ID project's metadata entry and removes its persisted photo
 * and thumbnail files cleanly from local device storage.
 */
export async function deleteProject(projectId: string): Promise<boolean> {
  const index = await readProjectsIndex();
  const target = index.projects.find((item) => item.id === projectId);

  if (!target) {
    return false;
  }

  safeDeleteFile(getProjectPhotoFile(projectId));
  safeDeleteFile(getProjectThumbnailFile(projectId));
  safeDeleteFile(new File(target.renderedPhotoUri));
  if (target.thumbnailUri !== target.renderedPhotoUri) {
    safeDeleteFile(new File(target.thumbnailUri));
  }

  const remaining = index.projects.filter((item) => item.id !== projectId);
  writeProjectsIndex({
    version: PROJECTS_SCHEMA_VERSION,
    projects: remaining,
  });

  return true;
}

/**
 * Removes all locally saved ID photo projects and their image files.
 */
export async function clearAllProjects(): Promise<number> {
  const index = await readProjectsIndex();
  const count = index.projects.length;

  for (const project of index.projects) {
    safeDeleteFile(getProjectPhotoFile(project.id));
    safeDeleteFile(getProjectThumbnailFile(project.id));
    safeDeleteFile(new File(project.renderedPhotoUri));
    if (project.thumbnailUri !== project.renderedPhotoUri) {
      safeDeleteFile(new File(project.thumbnailUri));
    }
  }

  writeProjectsIndex({
    version: PROJECTS_SCHEMA_VERSION,
    projects: [],
  });

  return count;
}
