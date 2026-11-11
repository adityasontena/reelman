import { imageLook, outroLook, stageLook, type ImageId, type OutroId, type OutroLook, type StageId } from './looks';
import { lockupMetrics } from './lockup';
import { DEFAULT_END_MOTION, lockupMotion, type EndMotionId, type PartPose } from './motion';
import { STAGE } from './manifest';
import type { TimelineFrame } from './timeline';

export interface ShowcaseSnapshot {
  frame: TimelineFrame;
  image: HTMLImageElement | null;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
  stageId: StageId;
  outroId: OutroId;
  motionId: EndMotionId;
  imageId: ImageId;
  outroImage: HTMLImageElement | null;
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

function drawPhoto(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number, y: number, w: number, h: number, r: number,
) {
  if (w <= 0 || h <= 0 || !img.naturalWidth) return;
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  ctx.save();
  roundedRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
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
  const W = 2160;
  const H = 3840;

  const [mark, wordDark, wordLight] = await Promise.all([
    loadImage('/logo/hyd01-mark.png'),
    loadImage('/logo/hydsvgblack.svg'),
    loadImage('/logo/hydsvg.svg'),
  ]);

  const composite = document.createElement('canvas');
  composite.width = W;
  composite.height = H;
  const canvasCtx = composite.getContext('2d', { alpha: false });
  if (!canvasCtx) throw new Error('Could not start the recorder');
  const ctx: CanvasRenderingContext2D = canvasCtx;
  let motionId: EndMotionId = DEFAULT_END_MOTION;
  let motionLocal = 0;

  const FPS = 60;
  const BITRATE = 96_000_000;
  const videoStream = composite.captureStream(FPS);
  const [videoTrack] = videoStream.getVideoTracks();
  if (videoTrack?.contentHint !== undefined) videoTrack.contentHint = 'motion';
  try {
    await videoTrack?.applyConstraints?.({ frameRate: FPS });
  } catch {
    /* browser may ignore frameRate hints */
  }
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
    ? new MediaRecorder(mixed, { mimeType: mime, videoBitsPerSecond: BITRATE, bitsPerSecond: BITRATE })
    : new MediaRecorder(mixed, { videoBitsPerSecond: BITRATE, bitsPerSecond: BITRATE });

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

  function paintFill(fill: string | [string, string], x: number, y: number, w: number, h: number) {
    if (Array.isArray(fill)) {
      const gradient = ctx.createLinearGradient(x, y, x, y + h);
      gradient.addColorStop(0, fill[0]);
      gradient.addColorStop(1, fill[1]);
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = fill;
    }
  }

  function drawCard(img: HTMLImageElement | null, label: string, backdrop: ImageId, opacity: number) {
    if (opacity <= 0.01) return;
    const cardW = W * STAGE.cardWidth;
    const cardH = cardW * STAGE.cardAspect;
    const x = W * STAGE.cardLeft;
    const y = H * STAGE.cardTop;
    const pad = cardW * STAGE.cardPad;
    const radius = cardW * STAGE.cardRadius;
    const gap = cardW * 0.032;
    const footerH = cardH * 0.11;
    const wellX = x + pad;
    const wellY = y + pad;
    const wellW = cardW - pad * 2;
    const wellH = cardH - pad * 2 - gap - footerH;

    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = cardW * 0.1;
    ctx.shadowOffsetY = cardW * 0.035;
    roundedRect(ctx, x, y, cardW, cardH, radius);
    ctx.fillStyle = STAGE.cardFill;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.lineWidth = Math.max(1, cardW * 0.004);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.stroke();

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (img && img.naturalWidth) {
      contain(ctx, img, wellX, wellY, wellW, wellH);
    } else {
      roundedRect(ctx, wellX, wellY, wellW, wellH, cardW * 0.05);
      paintFill(imageLook(backdrop).canvas, wellX, wellY, wellW, wellH);
      ctx.fill();
    }

    const caption = (label || 'Image').toUpperCase();
    const captionSize = (cardW - pad * 2) * 0.076;
    const footerY = y + cardH - pad - footerH / 2;
    ctx.fillStyle = STAGE.ink;
    ctx.font = `600 ${Math.round(captionSize)}px "Plus Jakarta Sans", sans-serif`;
    ctx.letterSpacing = `${captionSize * 0.14}px`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(caption, x + cardW / 2, footerY);
    ctx.letterSpacing = '0px';
    ctx.restore();
  }

  function paintPart(pose: PartPose, x: number, y: number, w: number, h: number, unit: number, draw: () => void) {
    ctx.save();
    ctx.globalAlpha *= pose.opacity;
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx + pose.x * unit, cy + pose.y * unit);
    ctx.scale(pose.scale, pose.scale);
    ctx.translate(-cx, -cy);
    if (pose.clip < 0.999) {
      ctx.beginPath();
      ctx.rect(x, y - unit, Math.max(0, w * pose.clip), h + unit * 2);
      ctx.clip();
    }
    draw();
    ctx.restore();
  }

  function drawLockup(x: number, y: number, markH: number, tone: OutroLook['tone']): number {
    const m = lockupMetrics(markH);
    const word = tone === 'dark' ? wordDark : wordLight;
    const pose = lockupMotion(motionId, motionLocal);
    ctx.font = `650 ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
    ctx.letterSpacing = `${m.aiSize * -0.045}px`;
    const aiW = Math.max(ctx.measureText('AI').width, m.aiSize * 0.92);
    ctx.letterSpacing = '0px';
    const wordX = x + markH + m.gap;
    const wordW = m.wordWidth + m.gap + aiW;
    paintPart(pose.mark, x, y, markH, markH, markH, () => {
      if (!mark) return;
      ctx.save();
      if (tone === 'light') ctx.filter = 'brightness(0) invert(1)';
      ctx.drawImage(mark, x, y, markH, markH);
      ctx.restore();
    });
    paintPart(pose.word, wordX, y, wordW, markH, markH, () => {
      if (word) ctx.drawImage(word, wordX, y + m.wordTop, m.wordWidth, m.wordHeight);
      ctx.font = `650 ${Math.round(m.aiSize)}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = tone === 'dark' ? '#111113' : '#f4f4f5';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      ctx.letterSpacing = `${m.aiSize * -0.045}px`;
      ctx.fillText('AI', wordX + m.wordWidth + m.gap, y + m.baselineY);
      ctx.letterSpacing = '0px';
    });
    return markH + m.gap + wordW;
  }

  function drawCopy(
    title: string,
    subtitle: string,
    look: OutroLook,
    cx: number,
    y: number,
    maxWidth: number,
    align: 'center' | 'left',
    titleSize: number,
  ): number {
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillStyle = look.ink;
    ctx.font = `${look.weight ?? 600} ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
    ctx.letterSpacing = `${titleSize * -0.035}px`;
    const lines = wrapLines(ctx, title, maxWidth);
    lines.forEach((line, i) => {
      ctx.fillText(line, cx, y + i * titleSize * 1.18);
    });
    ctx.letterSpacing = '0px';
    const subY = y + lines.length * titleSize * 1.18 + W * 0.034;
    const subSize = W * 0.032;
    ctx.fillStyle = look.muted;
    ctx.font = `500 ${Math.round(subSize)}px "Plus Jakarta Sans", sans-serif`;
    if (look.track) {
      ctx.letterSpacing = `${subSize * 0.16}px`;
      ctx.fillText(subtitle.toUpperCase(), cx, subY);
      ctx.letterSpacing = '0px';
    } else {
      ctx.fillText(subtitle, cx, subY);
    }
    return subY + subSize - y;
  }

  function paintField(look: OutroLook) {
    if (look.wash) {
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, look.wash[0]);
      gradient.addColorStop(1, look.wash[1]);
      ctx.fillStyle = gradient;
    } else {
      ctx.fillStyle = look.background;
    }
    ctx.fillRect(0, 0, W, H);
  }

  function lockupWidth(markH: number, tone: OutroLook['tone']) {
    return drawLockup(-10000, -10000, markH, tone);
  }

  function drawOutro(title: string, subtitle: string, id: OutroId, opacity: number, photo: HTMLImageElement | null) {
    if (opacity <= 0.01) return;
    const look = outroLook(id);
    const markH = W * look.mark;
    const titleSize = W * look.title;
    const hasPhoto = Boolean(photo && photo.naturalWidth && look.photo);
    ctx.save();
    ctx.globalAlpha = opacity;
    paintField(look);

    if ((look.layout === 'poster' || look.layout === 'editorial') && hasPhoto && photo) {
      const editorial = look.layout === 'editorial';
      const padX = W * 0.1;
      const padY = H * (editorial ? 0.09 : 0.07);
      const gap = W * 0.042;
      const lockY = padY;
      if (editorial) drawLockup(padX, lockY, markH, look.tone);
      else {
        const rowW = lockupWidth(markH, look.tone);
        drawLockup((W - rowW) / 2, lockY, markH, look.tone);
      }
      let after = lockY + markH + gap;
      if (editorial) {
        ctx.globalAlpha = opacity * 0.35;
        ctx.fillStyle = look.ink;
        ctx.fillRect(padX, after, W * 0.12, Math.max(1, W * 0.002));
        ctx.globalAlpha = opacity;
        after += gap;
      }
      ctx.font = `${look.weight ?? 640} ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapLines(ctx, title, W * 0.8);
      const copyH = lines.length * titleSize * 1.15 + W * 0.031 + titleSize;
      const copyY = H - padY - copyH;
      drawPhoto(ctx, photo, padX, after, W - padX * 2, Math.max(0, copyY - gap - after), W * 0.042);
      drawCopy(title, subtitle, look, editorial ? padX : padX, copyY, W * 0.8, editorial ? 'left' : 'left', titleSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'poster') {
      const rowW = lockupWidth(markH, look.tone);
      drawLockup((W - rowW) / 2, H * 0.11, markH, look.tone);
      drawCopy(title, subtitle, look, W * 0.1, H * 0.72, W * 0.8, 'left', titleSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'editorial') {
      const x = W * 0.1;
      let y = H * 0.14;
      drawLockup(x, y, markH, look.tone);
      y += markH + W * 0.05;
      ctx.globalAlpha = opacity * 0.35;
      ctx.fillStyle = look.ink;
      ctx.fillRect(x, y, W * 0.12, Math.max(1, W * 0.002));
      ctx.globalAlpha = opacity;
      drawCopy(title, subtitle, look, x, y + W * 0.04, W * 0.78, 'left', titleSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'band') {
      ctx.fillStyle = look.accent ?? '#111113';
      ctx.fillRect(0, 0, W, H * 0.22);
      const rowW = lockupWidth(markH, look.tone);
      drawLockup((W - rowW) / 2, H * 0.11 - markH / 2, markH, look.tone);
      drawCopy(title, subtitle, look, W / 2, H * 0.48, W * 0.78, 'center', titleSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'split') {
      ctx.fillStyle = look.accent ?? '#111113';
      ctx.fillRect(0, 0, W, H / 2);
      if (hasPhoto && photo) {
        drawPhoto(ctx, photo, 0, 0, W, H / 2, 0);
        const scrim = ctx.createLinearGradient(0, 0, 0, H / 2);
        scrim.addColorStop(0, 'rgba(0,0,0,0.1)');
        scrim.addColorStop(1, 'rgba(0,0,0,0.42)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, W, H / 2);
      }
      ctx.fillStyle = look.background;
      ctx.fillRect(0, H / 2, W, H / 2);
      const rowW = lockupWidth(markH, look.tone);
      drawLockup((W - rowW) / 2, H * 0.25 - markH / 2, markH, look.tone);
      drawCopy(title, subtitle, look, W / 2, H * 0.62, W * 0.74, 'center', titleSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'footer') {
      drawCopy(title, subtitle, look, W / 2, H * 0.28, W * 0.8, 'center', titleSize);
      const rowW = lockupWidth(markH, look.tone);
      drawLockup((W - rowW) / 2, H * 0.78, markH, look.tone);
      ctx.restore();
      return;
    }

    if (look.layout === 'bold') {
      drawCopy(title, subtitle, look, W / 2, H * 0.38, W * 0.84, 'center', titleSize);
      const rowW = lockupWidth(markH, look.tone);
      drawLockup((W - rowW) / 2, H * 0.62, markH, look.tone);
      ctx.restore();
      return;
    }

    if (look.layout === 'column') {
      ctx.fillStyle = look.accent ?? '#111113';
      ctx.fillRect(0, 0, W * 0.018, H);
      const x = W * 0.1;
      if (hasPhoto && photo) {
        const photoH = W * 0.56;
        const block = markH + W * 0.05 + photoH + W * 0.05;
        let y = (H - block) / 2;
        drawLockup(x, y, markH, look.tone);
        y += markH + W * 0.05;
        drawPhoto(ctx, photo, x, y, W * 0.78, photoH, W * 0.032);
        drawCopy(title, subtitle, look, x, y + photoH + W * 0.05, W * 0.76, 'left', titleSize);
      } else {
        drawLockup(x, H * 0.36, markH, look.tone);
        drawCopy(title, subtitle, look, x, H * 0.36 + markH + W * 0.06, W * 0.76, 'left', titleSize);
      }
      ctx.restore();
      return;
    }

    if (look.layout === 'plate') {
      const panelW = W * 0.84;
      const photoH = hasPhoto ? W * 0.62 : 0;
      const textSize = titleSize;
      ctx.font = `640 ${Math.round(textSize)}px "Plus Jakarta Sans", sans-serif`;
      const lines = wrapLines(ctx, title, panelW * 0.84);
      const textBlock = markH + W * 0.055 + lines.length * textSize * 1.15 + W * 0.031 + W * 0.03;
      const pad = hasPhoto ? W * 0.07 : W * 0.11;
      const panelH = photoH + pad + textBlock + (hasPhoto ? W * 0.065 : 0);
      const px = (W - panelW) / 2;
      const py = (H - panelH) / 2;
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = W * 0.04;
      ctx.shadowOffsetY = W * 0.015;
      roundedRect(ctx, px, py, panelW, panelH, W * 0.065);
      ctx.fillStyle = look.panel ?? '#ffffff';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      if (hasPhoto && photo) {
        ctx.save();
        roundedRect(ctx, px, py, panelW, panelH, W * 0.065);
        ctx.clip();
        drawPhoto(ctx, photo, px, py, panelW, photoH, 0);
        ctx.restore();
      }
      const rowW = drawLockup(-10000, -10000, markH, look.tone);
      const contentTop = py + photoH + (hasPhoto ? W * 0.055 : W * 0.055);
      drawLockup(px + (panelW - rowW) / 2, contentTop, markH, look.tone);
      drawCopy(title, subtitle, look, W / 2, contentTop + markH + W * 0.05, panelW * 0.84, 'center', textSize);
      ctx.restore();
      return;
    }

    if (look.layout === 'night' || look.layout === 'frame') {
      const inset = W * 0.075;
      ctx.strokeStyle = look.layout === 'night' ? 'rgba(255,255,255,0.16)' : '#111113';
      ctx.lineWidth = Math.max(1, W * 0.002);
      roundedRect(ctx, inset, inset, W - inset * 2, H - inset * 2, look.layout === 'night' ? W * 0.04 : W * 0.012);
      ctx.stroke();
      if (look.layout === 'frame') {
        const inner = inset + W * 0.016;
        ctx.strokeStyle = 'rgba(17,17,19,0.16)';
        roundedRect(ctx, inner, inner, W - inner * 2, H - inner * 2, W * 0.008);
        ctx.stroke();
        if (hasPhoto && photo) {
          const photoW = (W - inner * 2) * 0.86;
          const photoH = W * 0.52;
          const photoX = (W - photoW) / 2;
          const stack = photoH + W * 0.05 + markH + W * 0.056;
          ctx.font = `${look.weight ?? 640} ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
          const lines = wrapLines(ctx, title, W * 0.7);
          const block = stack + lines.length * titleSize * 1.15 + W * 0.05;
          let y = (H - block) / 2;
          drawPhoto(ctx, photo, photoX, y, photoW, photoH, W * 0.024);
          y += photoH + W * 0.05;
          const rowW = lockupWidth(markH, look.tone);
          drawLockup((W - rowW) / 2, y, markH, look.tone);
          drawCopy(title, subtitle, look, W / 2, y + markH + W * 0.056, W * 0.7, 'center', titleSize);
          ctx.restore();
          return;
        }
      }
    }

    if (look.layout === 'ticket') {
      const inset = W * 0.08;
      ctx.strokeStyle = 'rgba(28,26,23,0.28)';
      ctx.lineWidth = Math.max(1, W * 0.002);
      ctx.strokeRect(inset, inset, W - inset * 2, H - inset * 2);
      ctx.fillStyle = look.ink;
      const m = W * 0.032;
      const o = inset + m;
      ctx.fillRect(o, o, m, m);
      ctx.fillRect(W - o - m, o, m, m);
      ctx.fillRect(o, H - o - m, m, m);
      ctx.fillRect(W - o - m, H - o - m, m, m);
    }

    ctx.font = `${look.weight ?? 600} ${Math.round(titleSize)}px "Plus Jakarta Sans", sans-serif`;
    ctx.letterSpacing = `${titleSize * -0.035}px`;
    const copyW = W * 0.82;
    const lines = wrapLines(ctx, title, copyW);
    ctx.letterSpacing = '0px';
    const rule = look.layout === 'atelier' ? W * 0.046 + W * 0.012 : 0;
    const blockH = markH + (look.layout === 'atelier' ? W * 0.048 : W * 0.062) + rule + lines.length * titleSize * 1.18 + W * 0.034 + W * 0.032;
    let y = (H - blockH) / 2;
    const rowW = drawLockup(-10000, -10000, markH, look.tone);
    drawLockup((W - rowW) / 2, y, markH, look.tone);
    y += markH + (look.layout === 'atelier' ? W * 0.046 : W * 0.062);
    if (look.layout === 'atelier') {
      ctx.fillStyle = look.ink;
      ctx.globalAlpha = opacity * 0.4;
      ctx.fillRect((W - W * 0.1) / 2, y, W * 0.1, Math.max(1, W * 0.002));
      ctx.globalAlpha = opacity;
      y += W * 0.048;
    }
    drawCopy(title, subtitle, look, W / 2, y, copyW, 'center', titleSize);
    ctx.restore();
  }

  function draw() {
    const snap = getSnapshot();
    motionId = snap.motionId;
    motionLocal = snap.frame.phase === 'outro' ? snap.frame.local : 0;
    const stage = stageLook(snap.stageId);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (stage.sky) {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, stage.sky[0]);
      sky.addColorStop(0.46, stage.sky[1]);
      sky.addColorStop(0.68, stage.ground);
      sky.addColorStop(1, stage.ground);
      ctx.fillStyle = sky;
    } else {
      ctx.fillStyle = stage.stage;
    }
    ctx.fillRect(0, 0, W, H);
    if (snap.frame.phase !== 'outro') {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(threeCanvas, 0, 0, W, H);
    }
    if (snap.frame.phase === 'solo') {
      drawCard(snap.image, snap.cardLabel, snap.imageId, snap.frame.cardOpacity);
    }
    if (snap.frame.outroOpacity > 0) {
      drawOutro(snap.outroTitle, snap.outroSubtitle, snap.outroId, snap.frame.outroOpacity, snap.outroImage);
    }
  }

  /** Warm a few 4K frames at the opening pose before playback and encode start. */
  for (let i = 0; i < 4; i += 1) {
    draw();
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  }
  onBegin();
  recorder.start(100);
  const started = performance.now();
  let raf = 0;
  let lastTick = Math.ceil(duration);
  let frameIndex = 0;
  const totalFrames = Math.ceil(duration * FPS);
  const frameMs = 1000 / FPS;

  await new Promise<void>((resolve) => {
    const loop = (now: number) => {
      const target = started + frameIndex * frameMs;
      if (now + 0.5 >= target) {
        draw();
        frameIndex += 1;
        const elapsed = (now - started) / 1000;
        const remaining = Math.max(0, Math.ceil(duration - elapsed));
        if (remaining !== lastTick) {
          lastTick = remaining;
          onProgress?.(remaining);
        }
      }
      if (frameIndex < totalFrames) {
        raf = requestAnimationFrame(loop);
      } else {
        resolve();
      }
    };
    raf = requestAnimationFrame(loop);
  });

  cancelAnimationFrame(raf);
  draw();
  if (recorder.state === 'recording') recorder.stop();
  await stopped;
}
