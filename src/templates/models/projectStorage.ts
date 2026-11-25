import type { WebGLRenderer } from 'three';
import { loadBackgroundImage, loadModelObjects } from './assetLoader';
import type { ExportSettings } from './exportVideo';
import { DEFAULT_CAMERA, DEFAULT_SCENE, DEMO_MODELS, type Aspect, type CameraPose, type ModelAsset, type ModelSource, type SceneSettings } from './project';

export interface ModelProject {
  models: ModelAsset[];
  background: { id: string; file: File } | null;
  camera: CameraPose;
  settings: SceneSettings;
  aspect: Aspect;
  duration: number;
  exportSettings: ExportSettings;
  selectedId: string | null;
}

export const DEFAULT_PROJECT: ModelProject = {
  models: DEMO_MODELS,
  background: null,
  camera: DEFAULT_CAMERA,
  settings: DEFAULT_SCENE,
  aspect: '16:9',
  duration: 6,
  exportSettings: { resolution: '2160', fps: 30, format: 'mp4' },
  selectedId: 'helix',
};

type StoredModel = Omit<ModelAsset, 'object' | 'source'> & { source?: { bundleId: string; fileIndex: number } };
type StoredProject = Omit<ModelProject, 'models' | 'background' | 'settings'> & {
  models: StoredModel[];
  backgroundId: string | null;
  settings: Omit<SceneSettings, 'backgroundImage' | 'layout' | 'lightingPreset'> & {
    layout: SceneSettings['layout'] | 'grid';
    lightingPreset?: SceneSettings['lightingPreset'];
  };
};

const PROJECTS = 'projects';
const FILES = 'files';
const ACTIVE = 'active';

export function openProjectStorage(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('hydrilla-model-showcase', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(PROJECTS);
      request.result.createObjectStore(FILES);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const database = request.result;
      database.onversionchange = () => database.close();
      resolve(database);
    };
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function readProject(database: IDBDatabase, renderer?: WebGLRenderer) {
  const transaction = database.transaction([PROJECTS, FILES], 'readonly');
  const files = transaction.objectStore(FILES);
  const [stored, fileKeys, fileValues] = await Promise.all([
    requestResult<StoredProject | undefined>(transaction.objectStore(PROJECTS).get(ACTIVE)),
    requestResult(files.getAllKeys()),
    requestResult<File[][]>(files.getAll()),
  ]);
  if (!stored) return null;

  const savedFiles = new Map(fileKeys.map((id, index) => [id, fileValues[index]]));
  const bundles = new Map<string, ModelSource['bundle']>();
  const models: ModelAsset[] = stored.models.map(({ source, ...model }) => {
    if (!source) return model;
    const { bundleId, fileIndex } = source;
    let bundle = bundles.get(bundleId);
    if (!bundle) {
      bundle = { id: bundleId, files: savedFiles.get(bundleId) ?? [] };
      bundles.set(bundleId, bundle);
    }
    return { ...model, source: { bundle, fileIndex } };
  });

  const failed: string[] = [];
  // Read and decode one bundle at a time to avoid holding multiple large GLB buffers at once.
  for (const bundle of bundles.values()) {
    const members = models.filter((model) => model.source?.bundle === bundle);
    const loaded = await loadModelObjects(bundle.files, members.map((model) => bundle.files[model.source!.fileIndex]), renderer);
    members.forEach((model, index) => {
      const result = loaded[index];
      if ('object' in result) model.object = result.object;
      else failed.push(model.name);
    });
  }

  const { backgroundId, ...project } = stored;
  const imageFile = backgroundId ? savedFiles.get(backgroundId)?.[0] : undefined;
  const background = backgroundId && imageFile ? { id: backgroundId, file: imageFile } : null;
  const backgroundImage = imageFile ? await loadBackgroundImage(imageFile).catch(() => null) : null;
  if (backgroundId && !backgroundImage) failed.push('the background image');

  const settings: SceneSettings = {
    ...DEFAULT_SCENE,
    ...stored.settings,
    layout: stored.settings.layout === 'grid' ? 'auto' : stored.settings.layout,
    backgroundImage,
  };
  return { project: { ...project, models, background, settings }, failed };
}

export function saveProject(database: IDBDatabase, project: ModelProject): Promise<void> {
  const filesToKeep = new Map<string, File[]>();
  const models: StoredModel[] = project.models.map(({ object, source, ...model }) => {
    if (!source) return model;
    const { bundle, fileIndex } = source;
    filesToKeep.set(bundle.id, bundle.files);
    return { ...model, source: { bundleId: bundle.id, fileIndex } };
  });
  const backgroundId = project.background?.id ?? null;
  if (project.background) filesToKeep.set(project.background.id, [project.background.file]);
  const { backgroundImage, ...settings } = project.settings;
  const { background, ...snapshot } = project;
  const stored: StoredProject = { ...snapshot, models, settings, backgroundId };

  return new Promise((resolve, reject) => {
    const transaction = database.transaction([PROJECTS, FILES], 'readwrite');
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
    transaction.objectStore(PROJECTS).put(stored, ACTIVE);

    const files = transaction.objectStore(FILES);
    const keys = files.getAllKeys();
    keys.onsuccess = () => {
      const existing = new Set(keys.result);
      for (const id of existing) {
        if (typeof id === 'string' && !filesToKeep.has(id)) files.delete(id);
      }
      for (const [id, bundle] of filesToKeep) {
        if (!existing.has(id)) files.put(bundle, id);
      }
    };
  });
}
