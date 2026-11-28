/**
 * Composite Video Recorder
 * ─────────────────────────
 * Captures BOTH the 2D image column AND the 3D WebGL canvas into
 * a single composite frame using an offscreen HTML5 Canvas, matching
 * the EXACT design, geometric halo rings, card surfaces, borders,
 * badges, and layout of ReelCanvas.tsx.
 */

import { reelLook } from './components/reelLooks';
import type { AspectRatio } from './settings';

export interface CompositeRecordOptions {
  /** Source: the full reel wrapper div (for dimension reference) */
  reelEl: HTMLElement;
  /** The Three.js WebGL canvas (right column) */
  threeCanvas: HTMLCanvasElement;
  /** The 2D image shown in the left column (null = placeholder) */
  imageEl: HTMLImageElement | null;
  /** Dark or light reel background */
  isDark: boolean;
  /** bg theme variant */
  bgTheme: string;
  /** Canvas grid enabled */
  showGrid?: boolean;
  /** Aspect ratio of current view */
  aspectRatio: AspectRatio;
  /** Recording duration in seconds */
  durationSeconds: number;
  /** Left badge label */
  leftLabel: string;
  /** Right badge label */
  rightLabel: string;
  /** Whether to show column labels */
  showLabels?: boolean;
  /** How image fits inside card */
  imageFit?: 'contain' | 'cover';
  /** Subtitle text */
  subtitle: string;
  /** FPS target */
  fps?: number;
  onProgress?: (remaining: number) => void;
  onComplete?: (blob: Blob, url: string) => void;
  onError?: (err: Error) => void;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function relBox(el: Element, root: DOMRect): Box {
  const r = el.getBoundingClientRect();
  return {
    x: r.left - root.left,
    y: r.top - root.top,
    w: r.width,
    h: r.height,
  };
}

function cornerRadius(el: Element): number {
  const value = parseFloat(getComputedStyle(el).borderTopLeftRadius);
  return Number.isFinite(value) ? value : 0;
}

function outputSize(aspectRatio: AspectRatio, previewW: number, previewH: number) {
  const previewAspect = previewW / Math.max(previewH, 1);
  const standards: Record<AspectRatio, [number, number]> = {
    reel: [2160, 3840],
    square: [2160, 2160],
    landscape: [3840, 2160],
  };
  const [sw, sh] = standards[aspectRatio];
  const standardAspect = sw / sh;
  if (Math.abs(previewAspect - standardAspect) / standardAspect < 0.02) {
    return { w: sw, h: sh };
  }
  if (previewAspect >= 1) {
    return { w: 3840, h: Math.max(2, Math.round(3840 / previewAspect) & ~1) };
  }
  return { w: Math.max(2, Math.round(3840 * previewAspect) & ~1), h: 3840 };
}

function displayedText(el: HTMLElement): string {
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  return getComputedStyle(el).textTransform === 'uppercase' ? text.toUpperCase() : text;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  w: number, h: number,
  r: number
) {
  // Canvas arcTo does not automatically clamp an oversized radius. The
  // subtitle badge uses a pill-sized radius, so clamp it to the rectangle's
  // dimensions to prevent the path from expanding into the header area.
  const radius = Math.min(Math.max(r, 0), w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.arcTo(x + w, y, x + w, y + radius, radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.arcTo(x + w, y + h, x + w - radius, y + h, radius);
  ctx.lineTo(x + radius, y + h);
  ctx.arcTo(x, y + h, x, y + h - radius, radius);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + radius, y, radius);
  ctx.closePath();
}

export async function startCompositeRecording(opts: CompositeRecordOptions): Promise<void> {
  const {
    reelEl, threeCanvas, imageEl,
    isDark, bgTheme, showGrid = false, aspectRatio, durationSeconds, fps = 60,
    leftLabel, rightLabel, showLabels = true, imageFit = 'contain', subtitle,
    onProgress, onComplete, onError
  } = opts;

  try {
    if (document.fonts?.ready) await document.fonts.ready;

    const preview = reelEl.getBoundingClientRect();
    if (preview.width < 2 || preview.height < 2) {
      throw new Error('Preview is not ready to record');
    }

    // The file stays a standard 9:16, 1:1, or 16:9 frame. Drawing uses the
    // live preview's measured boxes, so the picture matches the screen.
    const { w: targetW, h: targetH } = outputSize(aspectRatio, preview.width, preview.height);

    const composite = document.createElement('canvas');
    composite.width  = targetW;
    composite.height = targetH;
    const ctx = composite.getContext('2d', { alpha: false })!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const look = reelLook(bgTheme);

    const part = (name: string) => reelEl.querySelector(`[data-reel="${name}"]`) as HTMLElement | null;

    const paintFitted = (
      img: CanvasImageSource,
      sw: number,
      sh: number,
      box: Box,
      fit: 'contain' | 'cover',
    ) => {
      if (sw <= 0 || sh <= 0 || box.w <= 0 || box.h <= 0) return;
      const scale = fit === 'cover'
        ? Math.max(box.w / sw, box.h / sh)
        : Math.min(box.w / sw, box.h / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      ctx.drawImage(img, box.x + (box.w - dw) / 2, box.y + (box.h - dh) / 2, dw, dh);
    };

    const fillCard = (box: Box, radius: number, style: string | CanvasGradient) => {
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.06)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = style;
      drawRoundedRect(ctx, box.x, box.y, box.w, box.h, radius);
      ctx.fill();
      ctx.restore();
    };

    const strokeCard = (el: HTMLElement, root: DOMRect) => {
      const box = relBox(el, root);
      const cs = getComputedStyle(el);
      const width = parseFloat(cs.borderTopWidth) || 0;
      if (width <= 0) return;
      ctx.save();
      ctx.strokeStyle = cs.borderTopColor;
      ctx.lineWidth = width;
      drawRoundedRect(
        ctx,
        box.x + width / 2,
        box.y + width / 2,
        Math.max(0, box.w - width),
        Math.max(0, box.h - width),
        Math.max(0, cornerRadius(el) - width / 2),
      );
      ctx.stroke();
      ctx.restore();
    };

    const paintChip = (el: HTMLElement, root: DOMRect) => {
      const box = relBox(el, root);
      const cs = getComputedStyle(el);
      ctx.save();
      ctx.fillStyle = cs.backgroundColor;
      drawRoundedRect(ctx, box.x, box.y, box.w, box.h, cornerRadius(el));
      ctx.fill();
      const border = parseFloat(cs.borderTopWidth) || 0;
      if (border > 0) {
        ctx.strokeStyle = cs.borderTopColor;
        ctx.lineWidth = border;
        ctx.stroke();
      }
      ctx.font = cs.font;
      ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      ctx.fillStyle = cs.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(displayedText(el), box.x + box.w / 2, box.y + box.h / 2 + 0.5);
      ctx.restore();
    };

    const modelPaint = (box: Box): string | CanvasGradient => {
      if (look.stageStops) {
        const sky = ctx.createLinearGradient(box.x, box.y, box.x, box.y + box.h);
        sky.addColorStop(0, look.stageStops[0]);
        sky.addColorStop(0.42, look.stageStops[0]);
        sky.addColorStop(0.72, look.stageStops[1]);
        sky.addColorStop(1, look.stageStops[1]);
        return sky;
      }
      const color = part('model-card') ? getComputedStyle(part('model-card')!).backgroundColor : '';
      if (color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') return color;
      return typeof look.stage === 'string' && !look.stage.includes('gradient') ? look.stage : look.frame;
    };

    // ── Pre-load logo images (NO DUPLICATE TEXT!) ────────
    let markImg: HTMLImageElement | null = null;
    let wordmarkImg: HTMLImageElement | null = null;

    await Promise.all([
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => { markImg = img; resolve(); };
        img.onerror = () => { markImg = null; resolve(); };
        img.src = '/logo/hyd01-mark.png';
      }),
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => { wordmarkImg = img; resolve(); };
        img.onerror = () => { wordmarkImg = null; resolve(); };
        img.src = look.tone === 'light' ? '/logo/hydsvg.svg' : '/logo/hydsvgblack.svg';
      }),
    ]);

    // ── Draw one composite frame from the live preview boxes ─
    function drawFrame() {
      const root = reelEl.getBoundingClientRect();
      const scale = Math.min(targetW / root.width, targetH / root.height);
      const ox = (targetW - root.width * scale) / 2;
      const oy = (targetH - root.height * scale) / 2;

      let behind = look.frame;
      let parent = reelEl.parentElement;
      while (parent) {
        const color = getComputedStyle(parent).backgroundColor;
        if (color && color !== 'transparent' && color !== 'rgba(0, 0, 0, 0)') {
          behind = color;
          break;
        }
        parent = parent.parentElement;
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = behind;
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.setTransform(scale, 0, 0, scale, ox, oy);
      ctx.save();
      drawRoundedRect(ctx, 0, 0, root.width, root.height, cornerRadius(reelEl));
      ctx.clip();
      ctx.fillStyle = look.frame;
      ctx.fillRect(0, 0, root.width, root.height);

      const markEl = part('mark') as HTMLImageElement | null;
      const wordEl = part('wordmark') as HTMLImageElement | null;
      const paintLogo = (el: HTMLImageElement | null, fallback: HTMLImageElement | null) => {
        const bitmap = el && el.complete && el.naturalWidth > 0 ? el : fallback;
        if (!bitmap || !el) return;
        const cs = getComputedStyle(el);
        ctx.save();
        ctx.filter = cs.filter && cs.filter !== 'none' ? cs.filter : 'none';
        paintFitted(bitmap, bitmap.naturalWidth, bitmap.naturalHeight, relBox(el, root), 'contain');
        ctx.restore();
      };
      paintLogo(markEl, markImg);
      paintLogo(wordEl, wordmarkImg);

      const subtitleEl = part('subtitle');
      if (subtitleEl) paintChip(subtitleEl, root);

      const imageCard = part('image-card');
      if (imageCard) {
        const box = relBox(imageCard, root);
        const radius = cornerRadius(imageCard);
        const cardColor = getComputedStyle(imageCard).backgroundColor;
        fillCard(box, radius, cardColor && cardColor !== 'rgba(0, 0, 0, 0)' ? cardColor : look.image);
        const live = part('input') as HTMLImageElement | null;
        const bitmap = live && live.complete && live.naturalWidth > 0
          ? live
          : (imageEl && imageEl.complete && imageEl.naturalWidth > 0 ? imageEl : null);
        if (bitmap) {
          const fit: 'contain' | 'cover' = live
            ? (getComputedStyle(live).objectFit === 'cover' ? 'cover' : 'contain')
            : imageFit;
          ctx.save();
          drawRoundedRect(ctx, box.x, box.y, box.w, box.h, radius);
          ctx.clip();
          paintFitted(
            bitmap,
            bitmap.naturalWidth,
            bitmap.naturalHeight,
            live ? relBox(live, root) : box,
            fit,
          );
          ctx.restore();
        }
        strokeCard(imageCard, root);
      }

      const imageLabel = part('image-label');
      if (showLabels && imageLabel) paintChip(imageLabel, root);

      const modelCard = part('model-card');
      if (modelCard) {
        const box = relBox(modelCard, root);
        const radius = cornerRadius(modelCard);
        fillCard(box, radius, modelPaint(box));
        const canvasEl = (modelCard.querySelector('canvas') as HTMLCanvasElement | null) ?? threeCanvas;
        if (canvasEl && canvasEl.width > 0 && canvasEl.height > 0) {
          ctx.save();
          drawRoundedRect(ctx, box.x, box.y, box.w, box.h, radius);
          ctx.clip();
          const dest = relBox(canvasEl, root);
          ctx.drawImage(canvasEl, dest.x, dest.y, dest.w, dest.h);
          ctx.restore();
        }
        strokeCard(modelCard, root);
      }

      const modelLabel = part('model-label');
      if (showLabels && modelLabel) paintChip(modelLabel, root);

      const footer = part('footer');
      if (footer) {
        const box = relBox(footer, root);
        const cs = getComputedStyle(footer);
        ctx.save();
        ctx.font = cs.font;
        ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
        ctx.fillStyle = cs.color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(displayedText(footer), box.x, box.y + box.h / 2);
        ctx.restore();
      }
      ctx.restore();
    }

    // ── MediaRecorder setup with Ultra 4K Bitrate (45 Mbps) ───
    const stream = composite.captureStream(fps);
    const candidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
      'video/mp4;codecs=avc1',
      'video/mp4',
    ];
    let selectedMimeType = '';
    for (const cand of candidates) {
      if (typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(cand)) {
        selectedMimeType = cand;
        break;
      }
    }

    const recorder = selectedMimeType
      ? new MediaRecorder(stream, { mimeType: selectedMimeType, videoBitsPerSecond: 45_000_000 })
      : new MediaRecorder(stream, { videoBitsPerSecond: 45_000_000 });

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data?.size > 0) chunks.push(e.data);
    };

    recorder.onstop = () => {
      const actualType = selectedMimeType || 'video/webm';
      const blob = new Blob(chunks, { type: actualType });
      const url  = URL.createObjectURL(blob);
      onComplete?.(blob, url);

      const isMp4 = actualType.includes('mp4');
      const a = document.createElement('a');
      a.href = url;
      a.download = `hydrilla-reel-${Date.now()}.${isMp4 ? 'mp4' : 'webm'}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };

    // ── Animation loop ────────────────────────────────────
    let animId = 0;
    function loop() {
      try {
        drawFrame();
        animId = requestAnimationFrame(loop);
      } catch (loopErr: any) {
        cancelAnimationFrame(animId);
        clearInterval(tick);
        if (recorder.state === 'recording') recorder.stop();
        onError?.(loopErr);
      }
    }

    recorder.start(100);
    loop();

    // ── Progress countdown ────────────────────────────────
    let remaining = durationSeconds;
    onProgress?.(remaining);
    const tick = setInterval(() => {
      remaining -= 1;
      if (remaining >= 0) onProgress?.(remaining);
      else clearInterval(tick);
    }, 1000);

    setTimeout(() => {
      cancelAnimationFrame(animId);
      clearInterval(tick);
      if (recorder.state === 'recording') recorder.stop();
    }, durationSeconds * 1000);

  } catch (err: any) {
    console.error('Composite recording error:', err);
    onError?.(err);
  }
}
