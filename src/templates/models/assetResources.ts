import { Material, Mesh, SkinnedMesh, Source, Texture, type BufferGeometry, type Object3D, type Skeleton } from 'three';

function isBitmap(image: unknown): image is ImageBitmap {
  return typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap;
}

function modelTextures(object: Object3D) {
  const materials = new Set<Material>();
  object.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
      materials.add(material);
    }
  });
  const textures = new Set<Texture>();
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) textures.add(value);
    }
  }
  return { materials, textures };
}

type WorkingImage = ImageBitmap | HTMLImageElement | HTMLCanvasElement;
type OriginalTexture = {
  blob: Blob;
  width: number;
  height: number;
  preview: WorkingImage;
  maps: Texture[];
};
const originalTextures = new WeakMap<Object3D, OriginalTexture[]>();
const bitmapOptions = { resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;

function setTextureImage(maps: Texture[], image: WorkingImage) {
  // Three.js allocates immutable GPU texture storage. A size change needs a new source.
  const source = new Source(image);
  for (const texture of maps) {
    texture.dispose();
    texture.source = source;
    texture.needsUpdate = true;
  }
}

export async function prepareModelTextures(object: Object3D, maxTextureSize: number, originalFor?: (texture: Texture) => Promise<Blob | undefined>) {
  const { textures } = modelTextures(object);
  const images = new Map<ImageBitmap | HTMLImageElement, Texture[]>();
  for (const texture of textures) {
    const image = texture.source.data;
    if (!(isBitmap(image) || image instanceof HTMLImageElement) || !image.width || !image.height) continue;
    const matches = images.get(image);
    if (matches) matches.push(texture);
    else images.set(image, [texture]);
  }

  // Budget the decoded pixels rather than the file size. GPU mipmaps add about a third.
  const pixelBudget = 16 * 1024 * 1024;
  const maxEdge = Math.min(4096, maxTextureSize);
  const totalPixels = Array.from(images.keys()).reduce((sum, image) => {
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height));
    return sum + image.width * image.height * scale * scale;
  }, 0);
  const budgetScale = Math.min(1, Math.sqrt(pixelBudget / totalPixels));

  const originals: OriginalTexture[] = [];
  for (const [image, maps] of images) {
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height)) * budgetScale;
    if (scale >= 1) continue;
    const width = Math.max(1, Math.floor(image.width * scale));
    const height = Math.max(1, Math.floor(image.height * scale));
    const resized = isBitmap(image)
      ? await createImageBitmap(image, { ...bitmapOptions, resizeWidth: width, resizeHeight: height })
      : resizeImage(image, width, height);
    const blob = await originalFor?.(maps[0]).catch(() => undefined);
    if (blob) originals.push({ blob, width: image.width, height: image.height, preview: resized, maps });
    setTextureImage(maps, resized);
    if (isBitmap(image)) image.close();
  }
  if (originals.length) originalTextures.set(object, originals);
}

// Re-decode only the maps reduced for preview. Keeping encoded blobs avoids retaining a second set
// of full-size decoded images while editing. Budget the upgrades across the visible scene.
export async function prepareExportTextures(objects: Object3D[], maxEdge: number, signal: AbortSignal) {
  const upgrades: { original: OriginalTexture; bitmap: ImageBitmap }[] = [];
  let remainingPixels = 64 * 1024 * 1024;
  try {
    for (const object of objects) {
      for (const original of originalTextures.get(object) ?? []) {
        signal.throwIfAborted();
        const scale = Math.min(1, maxEdge / Math.max(original.width, original.height),
          Math.sqrt(remainingPixels / (original.width * original.height)));
        const width = Math.floor(original.width * scale);
        const height = Math.floor(original.height * scale);
        if (typeof createImageBitmap === 'undefined' || width <= original.preview.width || height <= original.preview.height) continue;
        const bitmap = await createImageBitmap(original.blob, { ...bitmapOptions, resizeWidth: width, resizeHeight: height })
          .catch(() => null);
        if (!bitmap) continue;
        remainingPixels -= width * height;
        upgrades.push({ original, bitmap });
      }
    }
    signal.throwIfAborted();
    for (const { original, bitmap } of upgrades) setTextureImage(original.maps, bitmap);
  } catch (error) {
    for (const { bitmap } of upgrades) bitmap.close();
    throw error;
  }

  return (restore: boolean) => {
    for (const { original, bitmap } of upgrades) {
      if (restore) setTextureImage(original.maps, original.preview);
      else if (isBitmap(original.preview)) original.preview.close();
      bitmap.close();
    }
  };
}

function resizeImage(image: HTMLImageElement, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('The browser could not resize an oversized texture.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, width, height);
  return canvas;
}

export function disposeModel(object: Object3D) {
  originalTextures.delete(object);
  const geometries = new Set<BufferGeometry>();
  const skeletons = new Set<Skeleton>();
  object.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    geometries.add(node.geometry);
    if (node instanceof SkinnedMesh) skeletons.add(node.skeleton);
  });
  const { materials, textures } = modelTextures(object);
  const images = new Set<ImageBitmap>();
  for (const texture of textures) {
    if (isBitmap(texture.source.data)) images.add(texture.source.data);
    texture.dispose();
  }
  geometries.forEach((geometry) => geometry.dispose());
  skeletons.forEach((skeleton) => skeleton.dispose());
  materials.forEach((material) => material.dispose());
  images.forEach((image) => image.close());
}
