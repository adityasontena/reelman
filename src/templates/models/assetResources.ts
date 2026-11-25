import { Material, Mesh, SkinnedMesh, Texture, type BufferGeometry, type Object3D, type Skeleton } from 'three';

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

export async function prepareModelTextures(object: Object3D, maxTextureSize: number) {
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

  for (const [image, maps] of images) {
    const scale = Math.min(1, maxEdge / Math.max(image.width, image.height)) * budgetScale;
    if (scale >= 1) continue;
    const width = Math.max(1, Math.floor(image.width * scale));
    const height = Math.max(1, Math.floor(image.height * scale));
    const resized = isBitmap(image)
      ? await createImageBitmap(image, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })
      : resizeImage(image, width, height);
    for (const texture of maps) {
      texture.source.data = resized;
      texture.needsUpdate = true;
    }
    if (isBitmap(image)) image.close();
  }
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
