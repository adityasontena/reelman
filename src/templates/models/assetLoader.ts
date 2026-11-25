import { LoadingManager, Mesh, type Object3D, type WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { TDSLoader } from 'three/addons/loaders/TDSLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { disposeModel, prepareModelTextures } from './assetResources';
import { MODEL_TRANSFORM, type ModelAsset } from './project';

const extension = (name: string) => name.split('.').at(-1)?.toLowerCase();
export const isModelFile = (file: File) => ['glb', 'gltf', '3ds'].includes(extension(file.name) ?? '');

let meshoptWorkersStarted = false;

type ModelLoad = { object: Object3D } | { error: string };

export async function loadModels(files: File[], available: number, renderer?: WebGLRenderer) {
  const sources = files.filter(isModelFile);
  const selected = sources.slice(0, available);
  const loaded = await loadModelObjects(files, selected, renderer);
  const bundle = { id: crypto.randomUUID(), files };
  const models: ModelAsset[] = [];
  const failed: { name: string; reason: string }[] = [];
  for (const [index, file] of selected.entries()) {
    const result = loaded[index];
    if ('error' in result) {
      failed.push({ name: file.name, reason: result.error });
      continue;
    }
    const { object } = result;
    models.push({
      ...MODEL_TRANSFORM, id: crypto.randomUUID(), name: file.name.replace(/\.[^.]+$/, ''),
      format: extension(file.name)!.toUpperCase(), object, visible: true,
      source: { bundle, fileIndex: files.indexOf(file) },
    });
  }
  return { models, failed, skipped: sources.length - selected.length, found: sources.length };
}

export async function loadModelObjects(files: File[], sources: (File | undefined)[], renderer?: WebGLRenderer) {
  if (sources.length === 0) return [];
  // These modules ship their own version-matched worker assets with Three.js.
  const [{ DRACOLoader }, { KTX2Loader }] = await Promise.all([
    import('three/addons/loaders/DRACOLoader.js'),
    import('three/addons/loaders/KTX2Loader.js'),
  ]);
  if (MeshoptDecoder.supported && !meshoptWorkersStarted && typeof Worker !== 'undefined') {
    MeshoptDecoder.useWorkers(2);
    meshoptWorkersStarted = true;
  }

  const base = new URL('/model-upload/', window.location.origin).href;
  const urls = new Map<string, string>();
  const objectUrls: string[] = [];
  const manager = new LoadingManager();
  for (const file of files) {
    const url = URL.createObjectURL(file);
    urls.set(file.name, url);
    objectUrls.push(url);
  }
  manager.setURLModifier((url) => {
    if (url.startsWith('data:') || url.startsWith('blob:')) return url;

    const resolved = new URL(url, base);
    const fileName = decodeURIComponent(resolved.pathname.split('/').at(-1) ?? '');
    // Uploaded files resolve inside the bundle. Only the packaged KTX2 decoder can fetch from the app.
    if (resolved.origin === window.location.origin && resolved.pathname.startsWith('/_next/static/')
        && /^basis_transcoder[.\w-]*\.(js|wasm)$/.test(fileName)) return url;
    return urls.get(fileName) ?? 'data:application/octet-stream;base64,';
  });
  const draco = new DRACOLoader().setWorkerLimit(2);
  const ktx2 = renderer ? new KTX2Loader(manager).setWorkerLimit(2).detectSupport(renderer) : null;
  const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).setDRACOLoader(draco).setKTX2Loader(ktx2);
  const results: ModelLoad[] = [];

  try {
    for (const file of sources) {
      if (!file) {
        results.push({ error: "The original model file is missing." });
        continue;
      }
      let object: Object3D | undefined;
      try {
        const buffer = await file.arrayBuffer();
        object = extension(file.name) === '3ds'
          ? await parse3ds(buffer, base, manager)
          : (await gltf.parseAsync(buffer, base)).scene;
        let hasGeometry = false;
        object.traverse((node) => { if (node instanceof Mesh && node.geometry.attributes.position?.count) hasGeometry = true; });
        if (!hasGeometry) throw new Error('The model has no visible geometry.');
        await prepareModelTextures(object, renderer?.capabilities.maxTextureSize ?? 4096);
        results.push({ object });
      } catch (error) {
        if (object) disposeModel(object);
        results.push({ error: error instanceof Error ? error.message.replace(/^THREE\.\w+:\s*/, '') : 'The browser could not decode the model.' });
      }
    }
    return results;
  } finally {
    draco.dispose();
    ktx2?.dispose();
    for (const url of objectUrls) URL.revokeObjectURL(url);
  }
}

export async function loadBackgroundImage(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function parse3ds(buffer: ArrayBuffer, base: string, manager: LoadingManager) {
  // TDSLoader returns the model before textures finish loading. Keep the bundle URLs alive until then.
  const previousOnLoad = manager.onLoad;
  const pendingTextures = new Promise<void>((resolve) => { manager.onLoad = resolve; });
  const marker = '3ds-import';
  manager.itemStart(marker);
  try {
    return new TDSLoader(manager).parse(buffer, base);
  } finally {
    manager.itemEnd(marker);
    await pendingTextures;
    manager.onLoad = previousOnLoad;
  }
}
