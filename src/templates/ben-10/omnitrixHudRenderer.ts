/**
 * Omnitrix Watch HUD & Sliding Diamond Dial Renderer
 * ───────────────────────────────────────────────────
 * Generates the authentic, canonical Ben 10 Omnitrix HUD interface
 * matching the user's reference image (576 x 1024, 9:16 vertical):
 * - Rock-solid, non-rotating front-facing Omnitrix watch face
 * - Center glowing lime-green diamond (polygon: top 332, right 410, bottom 682, left 165)
 * - Omnitrix insignia slides out; the selected alien slides in
 * - Crisp vector/PNG silhouettes with digital phosphor scanlines
 * - Target DNA lock pulse & green transformation flash
 */

import { type AlienSilhouetteData } from './alienSilhouettes';
import { type OmnitrixWatchStyle } from './types';

export interface OmnitrixHudOptions {
  onSlideComplete?: () => void;
}

export class OmnitrixWatchHud {
  public canvas: HTMLCanvasElement;
  public ctx: CanvasRenderingContext2D;

  public readonly width = 576;
  public readonly height = 1024;

  public watchStyle: OmnitrixWatchStyle = 'classic';

  // Diamond geometry in 576x1024
  public readonly cx = 287.5;
  public readonly cy = 507;
  public readonly rx = 122; // half-width
  public readonly ry = 175; // half-height

  // Images
  private baseWatchImg: HTMLImageElement | null = null;
  private alien1CustomImg: HTMLImageElement | null = null;
  private alien2CustomImg: HTMLImageElement | null = null;

  // Active Aliens
  private alien1Data: AlienSilhouetteData | null = null;
  private alien2Data: AlienSilhouetteData | null = null;

  // Animation state
  public slideProgress: number = 0; // 0.0 = Omnitrix insignia, 1.0 = selected alien
  public targetSlide: number = 0;
  public slideSpeed: number = 2.4; // ease speed
  public isSliding: boolean = false;

  public pulseIntensity: number = 0; // 0.0 to 1.0
  public flashIntensity: number = 0; // 0.0 to 1.0
  public audioBlinkIntensity: number = 0; // 0.0 to 1.0 (synchronized to sound)
  public idleTimer: number = 0;

  // Silhouette filter mode
  public alien2AsSilhouette: boolean = true;

  private onSlideComplete?: () => void;

  constructor(opts?: OmnitrixHudOptions) {
    this.onSlideComplete = opts?.onSlideComplete;
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    const context = this.canvas.getContext('2d');
    if (!context) throw new Error('Could not create 2D context for Omnitrix HUD');
    this.ctx = context;

    this.loadBaseWatchImage('/assets/omnitrix_watch_clean_base.png');
  }

  public loadBaseWatchImage(url: string) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.baseWatchImg = img;
      this.render();
    };
    img.onerror = () => {
      // Fallback to reference image
      const fallback = new Image();
      fallback.crossOrigin = 'anonymous';
      fallback.onload = () => {
        this.baseWatchImg = fallback;
        this.render();
      };
      fallback.src = '/assets/omnitrix_hud_ref.jpg';
    };
    img.src = url;
  }

  public setWatchStyle(style: OmnitrixWatchStyle) {
    this.watchStyle = style;
    if (style === 'hologram') {
      this.loadBaseWatchImage('/assets/omnitrix_wrist_clean.png');
    } else {
      this.loadBaseWatchImage('/assets/omnitrix_watch_clean_base.png');
    }
  }

  public setAliens(alien1: AlienSilhouetteData, alien2: AlienSilhouetteData) {
    this.alien1Data = alien1;
    this.alien2Data = alien2;

    // Load alien 1 image if available
    if (alien1.imageUrl) {
      const img1 = new Image();
      img1.crossOrigin = 'anonymous';
      img1.onload = () => {
        this.alien1CustomImg = img1;
        this.render();
      };
      img1.src = alien1.imageUrl;
    } else {
      this.alien1CustomImg = null;
    }

    // Load alien 2 image if available
    if (alien2.imageUrl) {
      const img2 = new Image();
      img2.crossOrigin = 'anonymous';
      img2.onload = () => {
        this.alien2CustomImg = img2;
        this.render();
      };
      img2.src = alien2.imageUrl;
    } else {
      this.alien2CustomImg = null;
    }

    this.render();
  }

  public setAlien2CustomImage(url: string | null) {
    if (!url) {
      this.alien2CustomImg = null;
      this.render();
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      this.alien2CustomImg = img;
      this.render();
    };
    img.src = url;
  }

  public triggerSlide(target: 0 | 1) {
    this.targetSlide = target;
    this.isSliding = true;
  }

  public resetSlide(position: 0 | 1 = 0) {
    this.slideProgress = position;
    this.targetSlide = position;
    this.isSliding = false;
    this.pulseIntensity = 0;
    this.render();
  }

  public triggerLockPulse() {
    this.pulseIntensity = 1.0;
  }

  public setFlashIntensity(val: number) {
    this.flashIntensity = Math.max(0, Math.min(1, val));
    this.render();
  }

  public update(dt: number, audioEnergy = 0) {
    let needsRender = false;
    this.idleTimer += dt;

    // Track audio energy for blinking lights
    if (Math.abs(this.audioBlinkIntensity - audioEnergy) > 0.01 || audioEnergy > 0) {
      this.audioBlinkIntensity = audioEnergy;
      needsRender = true;
    }

    // Animate slide
    if (this.isSliding) {
      const diff = this.targetSlide - this.slideProgress;
      if (Math.abs(diff) < 0.005) {
        this.slideProgress = this.targetSlide;
        this.isSliding = false;
        needsRender = true;
        this.triggerLockPulse();
        if (this.onSlideComplete) this.onSlideComplete();
      } else {
        this.slideProgress += diff * Math.min(1, dt * 8.5);
        needsRender = true;
      }
    }

    // Animate pulse decay
    if (this.pulseIntensity > 0) {
      this.pulseIntensity = Math.max(0, this.pulseIntensity - dt * 2.5);
      needsRender = true;
    }

    if (needsRender) {
      this.render();
    }
  }

  private drawDialSelection() {
    const ctx = this.ctx;
    const progress = Math.max(0, Math.min(1, this.slideProgress));
    ctx.save();
    ctx.beginPath(); ctx.arc(this.cx, this.cy, 178, 0, Math.PI * 2); ctx.clip();
    const face = ctx.createRadialGradient(this.cx, this.cy, 15, this.cx, this.cy, 180);
    face.addColorStop(0, '#172c19'); face.addColorStop(1, '#08100b');
    ctx.fillStyle = face; ctx.fillRect(this.cx - 180, this.cy - 180, 360, 360);

    // The insignia holds still first, then slides away as the alien selection arrives.
    if (progress < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - progress;
      ctx.translate(this.cx - progress * 320, this.cy);
      // Circular caps follow the dial; mirrored sides give the insignia an exact waist.
      const radius = 150;
      const capY = 108;
      const capX = Math.sqrt(radius * radius - capY * capY);
      const waist = 34;
      const green = ctx.createLinearGradient(0, -radius, 0, radius);
      green.addColorStop(0, '#b4ff31'); green.addColorStop(0.5, '#96ee17'); green.addColorStop(1, '#86db16');
      ctx.fillStyle = green; ctx.shadowColor = '#92ff32'; ctx.shadowBlur = 4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, Math.atan2(-capY, -capX), Math.atan2(-capY, capX));
      ctx.lineTo(waist, 0); ctx.lineTo(capX, capY);
      ctx.arc(0, 0, radius, Math.atan2(capY, capX), Math.atan2(capY, -capX));
      ctx.lineTo(-waist, 0);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    if (progress > 0) {
      ctx.save(); ctx.globalAlpha = progress;
      ctx.beginPath();
      ctx.moveTo(this.cx, this.cy - this.ry); ctx.lineTo(this.cx + this.rx, this.cy);
      ctx.lineTo(this.cx, this.cy + this.ry); ctx.lineTo(this.cx - this.rx, this.cy);
      ctx.closePath();
      const green = ctx.createRadialGradient(this.cx, this.cy, 15, this.cx, this.cy, this.ry);
      green.addColorStop(0, '#d6ff33'); green.addColorStop(0.55, '#99ef19'); green.addColorStop(1, '#4da915');
      ctx.fillStyle = green; ctx.fill();
      ctx.strokeStyle = '#b5f268'; ctx.lineWidth = 2; ctx.stroke();
      ctx.clip();
      const offset = (1 - progress) * 320;
      if (this.alien2Data && offset < 280) {
        this.drawAlienFigure(this.alien2Data, this.alien2CustomImg, this.cx + offset, this.cy, this.alien2AsSilhouette);
      }
      ctx.fillStyle = 'rgba(0,20,5,0.05)';
      for (let y = this.cy - this.ry; y < this.cy + this.ry; y += 4) ctx.fillRect(this.cx - this.rx, y, this.rx * 2, 1);
      ctx.restore();
    }
    ctx.restore();
  }

  public render() {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;

    ctx.clearRect(0, 0, w, h);

    // 1. Draw base Omnitrix watch face
    if (this.baseWatchImg) {
      ctx.drawImage(this.baseWatchImg, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#0a0d10';
      ctx.fillRect(0, 0, w, h);
    }

    // Mask the stray bright source-image edge above the classic watch bezel.
    if (this.watchStyle === 'classic') {
      ctx.fillStyle = '#080e13';
      ctx.fillRect(w - 10, 110, 10, 220);
    }

    // Start with the Omnitrix insignia; only the selected alien slides onto the dial.
    if (this.watchStyle === 'classic') this.drawDialSelection();

    // 3B. Audio-Reactive Blinking Lights of the Omnitrix (Synchronized to Sound!)
    const blink = this.audioBlinkIntensity;
    if (blink > 0.05 && this.watchStyle === 'classic') {
      ctx.save();
      // Glowing outer ring flare
      ctx.beginPath();
      ctx.arc(this.cx, this.cy, 194, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(180, 255, 60, ${blink * 0.85})`;
      ctx.lineWidth = 3.5 + blink * 4.0;
      ctx.shadowColor = '#00ff44';
      ctx.shadowBlur = 20 + blink * 45;
      ctx.stroke();

      // 4 Bezel Indicator Lights blinking intensely to sound
      const bezelLights = [
        { x: 287.5, y: 272, r: 16 }, // Top 12 o'clock
        { x: 287.5, y: 742, r: 15 }, // Bottom 6 o'clock lower
        { x: 287.5, y: 706, r: 13 }, // Bottom 6 o'clock upper
        { x: 92,    y: 507, r: 16 }, // Left 9 o'clock
        { x: 483,   y: 507, r: 16 }, // Right 3 o'clock
      ];

      bezelLights.forEach(pt => {
        // Outer halo
        const halo = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, pt.r * 2.8);
        halo.addColorStop(0, `rgba(255, 255, 255, ${blink * 0.95})`);
        halo.addColorStop(0.35, `rgba(100, 255, 50, ${blink * 0.85})`);
        halo.addColorStop(0.8, `rgba(30, 220, 10, ${blink * 0.4})`);
        halo.addColorStop(1, 'rgba(0, 255, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * 2.8, 0, Math.PI * 2);
        ctx.fill();

        // Hot center bulb
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r * 0.85, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(220, 255, 120, ${blink})`;
        ctx.shadowColor = '#39ff14';
        ctx.shadowBlur = 15 * blink;
        ctx.fill();
      });

      // 4 Corner Glowing Energy Conduit Tubes
      const tubePaths = [
        { x1: 142, y1: 312, cx: 160, cy: 350, x2: 175, y2: 385 }, // Top-Left
        { x1: 433, y1: 312, cx: 415, cy: 350, x2: 400, y2: 385 }, // Top-Right
        { x1: 142, y1: 702, cx: 160, cy: 665, x2: 175, y2: 629 }, // Bottom-Left
        { x1: 433, y1: 702, cx: 415, cy: 665, x2: 400, y2: 629 }, // Bottom-Right
      ];

      tubePaths.forEach(tube => {
        ctx.beginPath();
        ctx.moveTo(tube.x1, tube.y1);
        ctx.quadraticCurveTo(tube.cx, tube.cy, tube.x2, tube.y2);
        ctx.strokeStyle = `rgba(160, 255, 80, ${blink * 0.75})`;
        ctx.lineWidth = 4.0 + blink * 3.0;
        ctx.shadowColor = '#00ff55';
        ctx.shadowBlur = 18 * blink;
        ctx.stroke();
      });

      ctx.restore();
    }

    // 4. Full-screen Emerald Flash (Nuclear Transformation Burst)
    if (this.flashIntensity > 0) {
      ctx.save();
      // Brilliant emerald flash overlay with hot white core
      ctx.fillStyle = `rgba(0, 255, 85, ${this.flashIntensity * 0.95})`;
      ctx.fillRect(0, 0, w, h);

      // Core blinding bloom around the center
      const bloom = ctx.createRadialGradient(this.cx, this.cy, 20, this.cx, this.cy, 450);
      bloom.addColorStop(0, `rgba(255, 255, 255, ${this.flashIntensity * 0.95})`);
      bloom.addColorStop(0.3, `rgba(150, 255, 180, ${this.flashIntensity * 0.8})`);
      bloom.addColorStop(0.7, `rgba(0, 255, 85, ${this.flashIntensity * 0.5})`);
      bloom.addColorStop(1, 'rgba(0, 255, 85, 0)');
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      ctx.restore();
    }
  }

  private drawAlienFigure(
    alien: AlienSilhouetteData,
    customImg: HTMLImageElement | null,
    centerX: number,
    centerY: number,
    forceSilhouette: boolean
  ) {
    const ctx = this.ctx;

    // Case 1: Custom image provided (PNG / JPG)
    if (customImg && customImg.complete && customImg.naturalWidth > 0) {
      const maxDim = 260;
      const aspect = customImg.naturalWidth / customImg.naturalHeight;
      let drawW = maxDim * aspect;
      let drawH = maxDim;
      if (aspect > 1) {
        drawW = maxDim;
        drawH = maxDim / aspect;
      }

      ctx.save();
      if (forceSilhouette) {
        // Render as dark omnitrix silhouette
        ctx.drawImage(customImg, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = '#08120c';
        ctx.fillRect(centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
      } else {
        // Full color preview
        ctx.drawImage(customImg, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
      }
      ctx.restore();
      return;
    }

    // Case 2: Vector SVG Silhouette
    if (alien.svgPath) {
      try {
        const path = new Path2D(alien.svgPath);
        ctx.save();
        // The SVG paths are defined in a 100x130 box.
        // We scale ~2.1x to fit comfortably inside the diamond (width ~210, height ~273).
        const scale = 2.05;
        ctx.translate(centerX - 50 * scale, centerY - 65 * scale);
        ctx.scale(scale, scale);
        ctx.fillStyle = '#08120c'; // Solid deep charcoal black
        ctx.fill(path);
        ctx.restore();
      } catch (err) {
        // Fallback simple silhouette if Path2D encounters any issue
        ctx.save();
        ctx.fillStyle = '#08120c';
        ctx.beginPath();
        ctx.arc(centerX, centerY - 50, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(centerX - 28, centerY - 25, 56, 95);
        ctx.restore();
      }
    }
  }

  public destroy() {
    this.canvas.width = 1;
    this.canvas.height = 1;
  }
}
