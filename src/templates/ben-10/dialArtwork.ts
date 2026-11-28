const INK = '#08120c';
const ALPHA_THRESHOLD = 16;
const SAMPLE_SIZE = 384;

export type DialArtwork = (ctx: CanvasRenderingContext2D, x: number, y: number, silhouette?: boolean) => void;

function createSample(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d', { willReadFrequently: true })!;
}

function fitArtwork(sample: CanvasRenderingContext2D, rx: number, ry: number) {
  const { width, height } = sample.canvas;
  const { data } = sample.getImageData(0, 0, width, height);
  const rows: { y: number; left: number; right: number }[] = [];
  let minX = width;
  let maxX = 0;
  let visiblePixels = 0;

  for (let y = 0; y < height; y++) {
    let left = width;
    let right = 0;
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < ALPHA_THRESHOLD) continue;
      left = Math.min(left, x);
      right = x + 1;
      visiblePixels++;
    }
    if (right > left) {
      rows.push({ y, left, right });
      minX = Math.min(minX, left);
      maxX = Math.max(maxX, right);
    }
  }
  if (!rows.length) return null;

  const minY = rows[0].y;
  const maxY = rows[rows.length - 1].y + 1;
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  let diamondDistance = 0;
  for (const { y, left, right } of rows) {
    const dx = Math.max(centerX - left, right - centerX) / rx;
    const dy = Math.max(centerY - y, y + 1 - centerY) / ry;
    diamondDistance = Math.max(diamondDistance, dx + dy);
  }

  // Each visible row fits the rhombus, including wide hands and narrow feet.
  const scale = Math.min(
    1.48 * ry / (maxY - minY),
    1.62 * rx / (maxX - minX),
    0.91 / diamondDistance,
  );
  return { centerX, centerY, scale, hasTransparency: visiblePixels < width * height * 0.98 };
}

export function prepareVectorArtwork(svgPath: string, rx: number, ry: number): DialArtwork | null {
  const path = new Path2D(svgPath);
  const resolution = 3;
  const sample = createSample(100 * resolution, 130 * resolution);
  sample.scale(resolution, resolution);
  sample.fill(path);
  const fit = fitArtwork(sample, rx, ry);
  if (!fit) return null;

  return (ctx, x, y) => {
    ctx.save();
    ctx.translate(x - fit.centerX * fit.scale, y - fit.centerY * fit.scale);
    ctx.scale(fit.scale * resolution, fit.scale * resolution);
    ctx.fillStyle = INK;
    ctx.fill(path);
    ctx.restore();
  };
}

export function prepareImageArtwork(image: HTMLImageElement, rx: number, ry: number): DialArtwork | null {
  const reduction = Math.min(1, SAMPLE_SIZE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.max(1, Math.round(image.naturalWidth * reduction));
  const height = Math.max(1, Math.round(image.naturalHeight * reduction));
  const sample = createSample(width, height);
  sample.drawImage(image, 0, 0, width, height);
  const fit = fitArtwork(sample, rx, ry);
  if (!fit) return null;

  if (fit.hasTransparency) {
    sample.globalCompositeOperation = 'source-in';
    sample.fillStyle = INK;
    sample.fillRect(0, 0, width, height);
  }

  return (ctx, x, y, silhouette = true) => {
    const source = silhouette && fit.hasTransparency ? sample.canvas : image;
    ctx.drawImage(source, x - fit.centerX * fit.scale, y - fit.centerY * fit.scale, width * fit.scale, height * fit.scale);
  };
}
