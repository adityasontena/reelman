/**
 * Composite Video Recorder
 * ─────────────────────────
 * Captures BOTH the 2D image column AND the 3D WebGL canvas into
 * a single composite frame using an offscreen HTML5 Canvas, matching
 * the EXACT design, geometric halo rings, card surfaces, borders,
 * badges, and layout of ReelCanvas.tsx.
 */

import type { AspectRatio } from '../types';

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
    // ── Ultra 4K Resolution Geometry ─────────────────────
    // 16:9 Landscape  => 3840 × 2160 (True 4K UHD)
    // 9:16 Reel       => 2160 × 3840 (True 4K Vertical)
    // 1:1 Square      => 2160 × 2160 (True 4K Square)
    const isVertical = aspectRatio === 'reel';
    const isSquare   = aspectRatio === 'square';

    let targetW = 3840;
    let targetH = 2160;
    let W = 1280;
    let H = 720;

    if (isVertical) {
      targetW = 2160;
      targetH = 3840;
      W = 720;
      H = 1280;
    } else if (isSquare) {
      targetW = 2160;
      targetH = 2160;
      W = 1080;
      H = 1080;
    } else {
      // Landscape 16:9 default
      targetW = 3840;
      targetH = 2160;
      W = 1280;
      H = 720;
    }

    const scaleFactor = targetW / W;

    const composite = document.createElement('canvas');
    composite.width  = targetW;
    composite.height = targetH;
    const ctx = composite.getContext('2d', { alpha: false })!;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(scaleFactor, scaleFactor);

    // ── Exact theme colors matching ReelCanvas.tsx ───────
    const bg = (() => {
      switch (bgTheme) {
        case 'void-black':  return '#000000';
        case 'warm-white':  return isDark ? '#141414' : '#fafafa';
        case 'cool-grey':   return isDark ? '#111215' : '#f4f5f7';
        case 'teal-glow':   return isDark ? '#052326' : '#f0fdf4';
        case 'cyber-grid':  return isDark ? '#090a0f' : '#f0f2f6';
        default:
          return isDark ? '#0f1013' : '#f5f6f9';
      }
    })();

    const cardBg    = isDark ? '#14161b' : '#ffffff';
    const cardBrd   = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)';
    const textMuted = isDark ? '#71717a' : '#71717a';
    const badgeBg   = isDark ? 'rgba(20, 22, 27, 0.90)' : 'rgba(255, 255, 255, 0.95)';
    const badgeBrd  = isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
    const badgeText = isDark ? '#cbd5e1' : '#334155';

    // ── Layout geometry (in base logical coordinates W × H) ───
    const PAD      = 24;
    const HEADER_H = isVertical ? 106 : 88;
    const FOOTER_H = isVertical ? 44 : 38;
    const GAP      = 16;
    const RADIUS   = isVertical ? 20 : 18;

    const colW = isVertical
      ? W - PAD * 2
      : (W - PAD * 2 - GAP) / 2;

    const colH = isVertical
      ? (H - HEADER_H - FOOTER_H - GAP) / 2
      : H - HEADER_H - FOOTER_H;

    const leftX  = PAD;
    const leftY  = HEADER_H;
    const rightX = isVertical ? PAD : PAD + colW + GAP;
    const rightY = isVertical ? HEADER_H + colH + GAP : HEADER_H;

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
        img.src = isDark ? '/logo/hydsvg.svg' : '/logo/hydsvgblack.svg';
      }),
    ]);

    // ── Draw one composite frame ─────────────────────────
    function drawFrame() {
      ctx.clearRect(0, 0, W, H);

      // 1. Reel Frame Background (100% Solid & Clean - Absolutely No Stray Boxes or Notches!)
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // 2. Header (Clean Mark + Wordmark + Subtitle Pill ONLY)
      ctx.save();
      const markSize = isVertical ? 36 : 30;
      const wordmarkH = isVertical ? 22 : 18;
      let wordmarkW = Math.round(wordmarkH * (937 / 274));
      if (wordmarkImg && wordmarkImg.naturalWidth > 0) {
        wordmarkW = wordmarkH * (wordmarkImg.naturalWidth / wordmarkImg.naturalHeight);
      }

      const totalLogoW = markSize + 10 + wordmarkW;
      const startLogoX = (W - totalLogoW) / 2;
      const logoCenterY = isVertical ? 38 : 30;

      // Draw Icon Mark
      if (markImg) {
        ctx.save();
        if (isDark) {
          ctx.filter = 'invert(1)';
        }
        ctx.drawImage(markImg, startLogoX, logoCenterY - markSize / 2, markSize, markSize);
        ctx.restore();
      }

      // Draw Wordmark SVG (clean "Hydrilla")
      if (wordmarkImg) {
        ctx.drawImage(wordmarkImg, startLogoX + markSize + 10, logoCenterY - wordmarkH / 2, wordmarkW, wordmarkH);
      }

      // Subtitle Badge Pill
      const subText = (subtitle || 'IMAGE-TO-3D GENERATION').toUpperCase();
      ctx.font = `600 10px 'Plus Jakarta Sans', system-ui, sans-serif`;
      const subTextWidth = ctx.measureText(subText).width;
      const subBadgeW = subTextWidth + 36;
      const subBadgeH = 22;
      const subBadgeX = (W - subBadgeW) / 2;
      const subBadgeY = isVertical ? 68 : 54;

      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
      drawRoundedRect(ctx, subBadgeX, subBadgeY, subBadgeW, subBadgeH, 100);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Dot inside subtitle badge
      ctx.beginPath();
      ctx.arc(subBadgeX + 14, subBadgeY + subBadgeH / 2, 3, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.fill();

      // Subtitle text
      ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(subText, subBadgeX + 23, subBadgeY + subBadgeH / 2 + 0.5);
      ctx.restore();

      // 3. Left Card (Input 2D Image)
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.06)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = cardBg;
      drawRoundedRect(ctx, leftX, leftY, colW, colH, RADIUS);
      ctx.fill();

      // Reset shadow before border & image
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = cardBrd;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw input image inside left card with fallback to DOM img
      const activeImage = (imageEl && imageEl.complete && imageEl.naturalWidth > 0)
        ? imageEl
        : (reelEl.querySelector('img[alt="Input"]') as HTMLImageElement | null);

      if (activeImage && activeImage.complete && activeImage.naturalWidth > 0) {
        ctx.save();
        drawRoundedRect(ctx, leftX + 1, leftY + 1, colW - 2, colH - 2, RADIUS - 1);
        ctx.clip();

        const imgW = activeImage.naturalWidth;
        const imgH = activeImage.naturalHeight;
        const cardInnerW = colW - 2;
        const cardInnerH = colH - 2;

        const scale = imageFit === 'cover'
          ? Math.max(cardInnerW / imgW, cardInnerH / imgH)
          : Math.min(cardInnerW / imgW, cardInnerH / imgH);

        const drawW = imgW * scale;
        const drawH = imgH * scale;
        const drawX = leftX + 1 + (cardInnerW - drawW) / 2;
        const drawY = leftY + 1 + (cardInnerH - drawH) / 2;

        ctx.drawImage(activeImage, drawX, drawY, drawW, drawH);
        ctx.restore();
      }

      // Left badge: INPUT IMAGE (conditional)
      if (showLabels) {
        ctx.save();
        const lText = (leftLabel || 'INPUT IMAGE').toUpperCase();
        ctx.font = `700 9px 'Plus Jakarta Sans', system-ui, sans-serif`;
        const lBadgeW = ctx.measureText(lText).width + 28;
        const lBadgeH = 22;
        const lBadgeX = leftX + 14;
        const lBadgeY = leftY + 14;

        ctx.fillStyle = badgeBg;
        drawRoundedRect(ctx, lBadgeX, lBadgeY, lBadgeW, lBadgeH, 7);
        ctx.fill();
        ctx.strokeStyle = badgeBrd;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lBadgeX + 11, lBadgeY + lBadgeH / 2, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
        ctx.fill();

        ctx.fillStyle = badgeText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(lText, lBadgeX + 18, lBadgeY + lBadgeH / 2 + 0.5);
        ctx.restore();
      }
      ctx.restore();

      // 4. Right Card (3D Model Canvas + Floor Grid)
      ctx.save();
      ctx.shadowColor = isDark ? 'rgba(0,0,0,0.5)' : 'rgba(0,0,0,0.06)';
      ctx.shadowBlur = 12;
      ctx.shadowOffsetY = 3;
      ctx.fillStyle = cardBg;
      drawRoundedRect(ctx, rightX, rightY, colW, colH, RADIUS);
      ctx.fill();

      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = cardBrd;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Draw the WebGL Three.js canvas (including 3D floor grid & shadows)
      ctx.save();
      drawRoundedRect(ctx, rightX + 1, rightY + 1, colW - 2, colH - 2, RADIUS - 1);
      ctx.clip();
      ctx.drawImage(threeCanvas, rightX + 1, rightY + 1, colW - 2, colH - 2);
      ctx.restore();

      // Right badge: GENERATED 3D MODEL (conditional)
      if (showLabels) {
        ctx.save();
        const rText = (rightLabel || 'GENERATED 3D MODEL').toUpperCase();
        ctx.font = `700 9px 'Plus Jakarta Sans', system-ui, sans-serif`;
        const rBadgeW = ctx.measureText(rText).width + 28;
        const rBadgeH = 22;
        const rBadgeX = rightX + colW - rBadgeW - 14;
        const rBadgeY = rightY + 14;

        ctx.fillStyle = badgeBg;
        drawRoundedRect(ctx, rBadgeX, rBadgeY, rBadgeW, rBadgeH, 7);
        ctx.fill();
        ctx.strokeStyle = badgeBrd;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Green dot
        ctx.beginPath();
        ctx.arc(rBadgeX + 11, rBadgeY + rBadgeH / 2, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = '#10b981';
        ctx.fill();

        ctx.fillStyle = badgeText;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(rText, rBadgeX + 18, rBadgeY + rBadgeH / 2 + 0.5);
        ctx.restore();
      }
      ctx.restore();

      // 5. Footer (hydrilla.ai | 360° SPIN)
      ctx.save();
      const footerY = H - 20;

      // Left footer: dot + hydrilla.ai
      ctx.beginPath();
      ctx.arc(PAD + 4, footerY, 3, 0, Math.PI * 2);
      ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
      ctx.fill();

      ctx.font = `600 10px 'Plus Jakarta Sans', system-ui, sans-serif`;
      ctx.fillStyle = textMuted;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('hydrilla.ai', PAD + 13, footerY);

      // Right footer: 360° SPIN pill
      const spinW = 68;
      const spinH = 18;
      const spinX = W - PAD - spinW;
      const spinY = footerY - spinH / 2;

      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)';
      drawRoundedRect(ctx, spinX, spinY, spinW, spinH, 4);
      ctx.fill();
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.font = `500 9px 'JetBrains Mono', monospace`;
      ctx.fillStyle = isDark ? '#a1a1aa' : '#52525b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('360° SPIN', spinX + spinW / 2, spinY + spinH / 2 + 0.5);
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
