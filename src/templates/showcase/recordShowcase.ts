import { STAGE } from './manifest';
import type { TimelineFrame } from './timeline';

export interface ShowcaseSnapshot {
  frame: TimelineFrame;
  image: HTMLImageElement | null;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
}

interface RecordOpts {
  threeCanvas: HTMLCanvasElement;
  duration: number;
  audioStream?: MediaStream | null;
  getSnapshot: () => ShowcaseSnapshot;
  onBegin: () => void;
  onProgress?: (remaining: number) => void;
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number, r: number,
) {
  const radius = Math.min(Math.max(r, 0), w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

function contain(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number, y: number, w: number, h: number,
) {
  const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

export async function recordShowcase(opts: RecordOpts): Promise<void> {
  const { threeCanvas, duration, audioStream, getSnapshot, onBegin, onProgress } = opts;
  const W = 1080;
  const H = 1920;

  const [mark, wordmark] = await Promise.all([
    loadImage('/logo/hyd01-mark.png'),
    loadImage('/logo/hydsvgblack.svg'),
  ]);

  const composite = document.createElement('canvas');
  composite.width = W;
  composite.height = H;
  const canvasCtx = composite.getContext('2d', { alpha: false });
  if (!canvasCtx) throw new Error('Could not start the recorder');
  const ctx: CanvasRenderingContext2D = canvasCtx;

  const videoStream = composite.captureStream(30);
  const tracks = [
    ...videoStream.getVideoTracks(),
    ...(audioStream ? audioStream.getAudioTracks() : []),
  ];
  const mixed = new MediaStream(tracks);
  const candidates = audioStream
    ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
  const mime = candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? '';
  const recorder = mime
    ? new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: 16_000_000 })
    : new MediaRecorder(mixed, { videoBitsPerSecond: 16_000_000 });

  const chunks: BlobPart[] = [];
  const stopped = new Promise<void>((resolve, reject) => {
    recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    recorder.onerror = () => reject(new Error('Recording failed'));
    recorder.onstop = () => {
      const type = mime || 'video/webm';
      const blob = new Blob(chunks, { type });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hydrilla-showcase-${Date.now()}.${type.includes('mp4') ? 'mp4' : 'webm'}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      resolve();
    };
  });

  function drawCard(img: HTMLImageElement | null, index: number, label: string, opacity: number) {
    if (opacity <= 0.01) return;
    const cardW = W * STAGE.cardWidth;
    const cardH = cardW * STAGE.cardAspect;
    const x = W * STAGE.cardLeft;
    const y = H * STAGE.cardTop;
    const pad = cardW * STAGE.cardPad;
    const radius = cardW * STAGE.cardRadius;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = 'rgba(0,0,0,0.42)';
    ctx.shadowBlur = cardW * 0.12;
    ctx.shadowOffsetY = cardW * 0.04;
    roundedRect(ctx, x, y, cardW, cardH, radius);
    ctx.fillStyle = STAGE.cardFill;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = opacity;
    const lockup = cardW * 0.115;
    const headerY = y + pad;
    if (mark) ctx.drawImage(mark, x + pad, headerY, lockup, lockup);
    let cursor = x + pad + lockup + cardW * 0.03;
    if (wordmark && wordmark.naturalWidth) {
      const wmH = lockup * 0.62;
      const wmW = wmH * (wordmark.naturalWidth / wordmark.naturalHeight);
      ctx.drawImage(wordmark, cursor, headerY + (lockup - wmH) / 2, wmW, wmH);
      cursor += wmW + cardW * 0.025;
    }
    ctx.fillStyle = STAGE.ink;
    ctx.font = `650 ${Math.round(cardW * 0.064)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText('AI', cursor, headerY + lockup * 0.52);
    ctx.fillStyle = STAGE.muted;
    ctx.font = `560 ${Math.round(cardW * 0.056)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(String(index + 1).padStart(2, '0'), x + cardW - pad, headerY + lockup * 0.52);
    ctx.textAlign = 'left';

    const wellTop = headerY + lockup + cardW * 0.034;
    const footerH = cardW * 0.09;
    const wellH = y + cardH - pad - footerH - cardW * 0.03 - wellTop;
    const wellW = cardW - pad * 2;
    roundedRect(ctx, x + pad, wellTop, wellW, wellH, radius * 0.58);
    ctx.fillStyle = STAGE.wellFill;
    ctx.fill();
    ctx.save();
    roundedRect(ctx, x + pad, wellTop, wellW, wellH, radius * 0.58);
    ctx.clip();
    if (img && img.naturalWidth) {
      const inset = Math.min(wellW, wellH) * 0.06;
      contain(ctx, img, x + pad + inset, wellTop + inset, wellW - inset * 2, wellH - inset * 2);
    }
    ctx.restore();

    ctx.fillStyle = STAGE.ink;
    ctx.font = `600 ${Math.round(cardW * 0.066)}px "Plus Jakarta Sans", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(label || 'Input image', x + pad, y + cardH - pad - footerH / 2);
    ctx.restore();
  }

  function drawOutro(title: string, subtitle: string, opacity: number) {
    if (opacity <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = STAGE.outro;
    ctx.fillRect(0, 0, W, H);

    const markS = W * 0.082;
    const wmH = W * 0.046;
    const wmW = wordmark && wordmark.naturalHeight ? wmH * (wordmark.naturalWidth / wordmark.naturalHeight) : W * 0.28;
    const aiSize = W * 0.054;
    ctx.font = `650 ${Math.round(aiSize)}px "Plus Jakarta Sans", sans-serif`;
    const aiW = ctx.measureText('AI').width;
    const gap = W * 0.022;
    const rowW = markS + gap + wmW + gap + aiW;
    let x = (W - rowW) / 2;
    const rowY = H * 0.40;
    if (mark) ctx.drawImage(mark, x, rowY, markS, markS);
    x += markS + gap;
    if (wordmark) ctx.drawImage(wordmark, x, rowY + (markS - wmH) / 2, wmW, wmH);
    x += wmW + gap;
    ctx.fillStyle = STAGE.ink;
    ctx.textBaseline = 'middle';
    ctx.fillText('AI', x, rowY + markS / 2);

    ctx.textAlign = 'center';
    const titleSize = W * 0.055;
    ctx.font = `650 ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
    const lines = wrapLines(ctx, title, W * 0.78);
    lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, rowY + markS + W * 0.07 + i * titleSize * 1.15);
    });
    ctx.fillStyle = '#9a9aa0';
    ctx.font = `500 ${Math.round(W * 0.0255)}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(subtitle, W / 2, rowY + markS + W * 0.07 + lines.length * titleSize * 1.15 + W * 0.03);
    ctx.restore();
  }

  function draw() {
    const snap = getSnapshot();
    ctx.fillStyle = STAGE.stage;
    ctx.fillRect(0, 0, W, H);
    if (snap.frame.phase !== 'outro') {
      ctx.drawImage(threeCanvas, 0, 0, W, H);
    }
    if (snap.frame.phase === 'solo') {
      drawCard(snap.image, snap.frame.index, snap.cardLabel, snap.frame.cardOpacity);
    }
    if (snap.frame.outroOpacity > 0) {
      drawOutro(snap.outroTitle, snap.outroSubtitle, snap.frame.outroOpacity);
    }
  }

  onBegin();
  recorder.start(200);
  const started = performance.now();
  let raf = 0;
  let lastTick = Math.ceil(duration);

  await new Promise<void>((resolve) => {
    const loop = () => {
      draw();
      const elapsed = (performance.now() - started) / 1000;
      const remaining = Math.max(0, Math.ceil(duration - elapsed));
      if (remaining !== lastTick) {
        lastTick = remaining;
        onProgress?.(remaining);
      }
      if (elapsed < duration) {
        raf = requestAnimationFrame(loop);
      } else {
        resolve();
      }
    };
    raf = requestAnimationFrame(loop);
  });

  cancelAnimationFrame(raf);
  if (recorder.state === 'recording') recorder.stop();
  await stopped;
}
