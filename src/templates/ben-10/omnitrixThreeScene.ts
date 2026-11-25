/**
 * Hydrilla AI — 3D Ben 10 Omnitrix Hologram & Transformation Engine
 * ─────────────────────────────────────────────────────────────────
 * Implements the exact canonical Ben 10 hologram presentation from the reference:
 * 1. WATCH STAGE:
 *    - Real Ben 10 wrist & Omnitrix gauntlet
 *    - Volumetric emerald-green light cone shooting upward from the dial rim
 *    - Vertical radiating god rays & light streaks fanning outward from the dial
 *    - The user's actual 3D .GLB model stands directly on the glowing green hourglass dial face,
 *      rendered in the exact luminous neon lime-green holographic shader (#39FF14 / #00FF44)
 *    - Turning the dial plays mechanical ratchet clicks and smoothly rotates the 3D hologram
 * 2. SLAM & FLASH:
 *    - Dial depresses into the gauntlet (SLAM-CLACK punch sound)
 *    - Blinding emerald nuclear flash VFX (42Hz sub-bass roar, shockwave, light beams)
 * 3. REVEAL STAGE:
 *    - Full-scale, fully textured 3D Alien figurine rotating on the showcase turntable pedestal
 *    - Studio key lighting + neon emerald rim lighting (#00FF66)
 *    - Zero AI-slop overlays: pure, clean broadcast composition
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { OmnitrixPhase, OmnitrixWatchStyle } from './types';
import { OmnitrixWatchHud } from './omnitrixHudRenderer';
import type { AlienSilhouetteData } from './alienSilhouettes';
import { omnitrixAudio } from './omnitrixAudio';
import { omnitrixFrame, OMNITRIX_TIMING, smoothstep } from './omnitrixTimeline';

export interface OmnitrixThreeOptions {
  canvas: HTMLCanvasElement;
  container: HTMLElement;
  onDialTick?: () => void;
  onDialLock?: () => void;
  onTransformationComplete?: () => void;
}

export class OmnitrixThreeStage {
  private canvas: HTMLCanvasElement;
  private container: HTMLElement;
  private output: CanvasRenderingContext2D;
  private sequenceTime = 0;
  private playing = false;
  private exportMode = false;
  private title = 'SWAMPFIRE';
  private sansFont = '';
  private monoFont = '';
  private subtitle = 'METHANOSIAN / METHANOS';
  private modelHeight = 2.3;
  private modelRadius = 1.15;
  private modelLoadId = 0;
  private destroyed = false;
  private resizeObserver: ResizeObserver;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;

  // ── Omnitrix HUD System (Rock-solid Watch + Diamond Slider) ──
  public hud: OmnitrixWatchHud;
  private hudTexture: THREE.CanvasTexture;
  private watchPlaneMesh: THREE.Mesh | null = null;

  // Scene Groups
  private watchGroup: THREE.Group;
  public watchDisplayMode: OmnitrixWatchStyle = 'classic';
  private holoGroup: THREE.Group;
  private holoModelPivot: THREE.Group;
  private holoModel: THREE.Object3D | null = null;
  private holoConeMesh: THREE.Mesh | null = null;
  private holoLightRays: THREE.Group | null = null;
  private flashGroup: THREE.Group;
  private shockwaveMesh: THREE.Mesh | null = null;
  private flashSparks: THREE.Points | null = null;

  private turntableGroup: THREE.Group;
  private pedestalGroup: THREE.Group;
  private fullModelPivot: THREE.Group;
  private fullModel: THREE.Object3D | null = null;
  private particlesGroup: THREE.Points | null = null;

  // Lights
  private keyLight: THREE.DirectionalLight;
  private rimLightEmerald: THREE.DirectionalLight;
  private fillLight: THREE.HemisphereLight;

  // State & Animation
  private phase: OmnitrixPhase = 'dialing';
  private slamProgress: number = 0;
  private flashProgress: number = 0;
  private turntableSpeed: number = 1;
  private turntableDir: 1 | -1 = 1;
  private isAutoRotating: boolean = true;
  private rafId: number | null = null;
  private lastTime: number = performance.now();
  private modelWireframe: boolean = false;
  private lastLoadedGltf: any = null;
  private currentScaleFactor: number = 1.0;
  private currentElevation: number = 0;

  // Callbacks
  private onDialTick?: () => void;
  private onDialLock?: () => void;
  private onTransformationComplete?: () => void;

  constructor(opts: OmnitrixThreeOptions) {
    this.canvas = opts.canvas;
    this.container = opts.container;
    const styles = getComputedStyle(this.container);
    this.sansFont = styles.getPropertyValue('--font-sans').trim() || 'Arial, sans-serif';
    this.monoFont = styles.getPropertyValue('--font-mono').trim() || 'monospace';
    this.output = this.canvas.getContext('2d', { alpha: false })!;
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.onDialTick = opts.onDialTick;
    this.onDialLock = opts.onDialLock;
    this.onTransformationComplete = opts.onTransformationComplete;

    // 1. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: document.createElement('canvas'),
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    // 2. Scene & Camera Setup
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      40,
      this.container.clientWidth / this.container.clientHeight,
      0.05,
      100
    );
    this.camera.position.set(0, 0, 4.1);

    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 + 0.15;
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 8.0;
    this.controls.enabled = false;

    // 3. Initialize Hierarchy
    this.watchGroup = new THREE.Group();
    this.flashGroup = new THREE.Group();
    this.turntableGroup = new THREE.Group();
    this.pedestalGroup = new THREE.Group();
    this.fullModelPivot = new THREE.Group();

    this.scene.add(this.watchGroup);
    this.scene.add(this.flashGroup);
    this.scene.add(this.turntableGroup);
    this.turntableGroup.add(this.pedestalGroup);
    this.turntableGroup.add(this.fullModelPivot);

    // 4. Studio Three-Point Lighting Setup
    this.fillLight = new THREE.HemisphereLight(0xc9e1dc, 0x222822, 1.35);
    this.scene.add(this.fillLight);

    // Warm-Neutral Studio Key Light (soft directional shadows)
    this.keyLight = new THREE.DirectionalLight(0xfffcf5, 2.2);
    this.keyLight.position.set(3.2, 4.5, 3.8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 2048;
    this.keyLight.shadow.mapSize.height = 2048;
    this.keyLight.shadow.bias = -0.0003;
    this.keyLight.shadow.radius = 2.5;
    this.scene.add(this.keyLight);

    // High-end Cinematic Emerald Edge Rim Light (back-left silhouette separation)
    this.rimLightEmerald = new THREE.DirectionalLight(0x9fff59, 2.3);
    this.rimLightEmerald.position.set(-3.5, 3.2, -3.0);
    this.scene.add(this.rimLightEmerald);

    // Soft Overhead Studio Downlight
    const overheadLight = new THREE.DirectionalLight(0xffffff, 0.7);
    overheadLight.position.set(0, 5.0, 1.2);
    this.scene.add(overheadLight);

    // 5. Build Sub-systems
    this.hud = new OmnitrixWatchHud({
      onSlideComplete: () => {
        this.onDialLock?.();
      },
    });
    this.hudTexture = new THREE.CanvasTexture(this.hud.canvas);
    this.hudTexture.colorSpace = THREE.SRGBColorSpace;
    this.hudTexture.minFilter = THREE.LinearFilter;
    this.hudTexture.magFilter = THREE.LinearFilter;

    const hudMat = new THREE.MeshBasicMaterial({
      map: this.hudTexture,
      depthWrite: false,
    });
    this.watchPlaneMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), hudMat);
    this.watchPlaneMesh.position.set(0, 0, 0);
    this.watchGroup.add(this.watchPlaneMesh);
    this.updateWatchPlaneFrustum();

    // Initialize 3D Hologram projection
    this.holoGroup = new THREE.Group();
    this.holoModelPivot = new THREE.Group();
    this.holoGroup.add(this.holoModelPivot);
    this.watchGroup.add(this.holoGroup);
    this.holoGroup.visible = false;

    this.buildHoloVFX();
    this.buildFlashVFX();
    this.buildPedestal();

    // 6. Start Loop
    this.resize();
    this.resizeObserver.observe(this.container);
    this.startLoop();
  }

  /* ─────────────────────────────────────────────────────────
     1. Watch Frustum Plane Alignment
  ───────────────────────────────────────────────────────── */
  private updateWatchPlaneFrustum() {
    if (!this.watchPlaneMesh || !this.camera || !this.container) return;
    const vFov = (this.camera.fov * Math.PI) / 180;
    const height = 2 * Math.tan(vFov / 2) * this.camera.position.z;
    const aspect = this.container.clientWidth / this.container.clientHeight;
    const width = height * aspect;
    this.watchPlaneMesh.scale.set(width, height, 1);
  }

  public setAliens(alien1: AlienSilhouetteData, alien2: AlienSilhouetteData) {
    this.hud.setAliens(alien1, alien2);
    this.hudTexture.needsUpdate = true;
  }

  public setAlien2CustomImage(url: string | null) {
    this.hud.setAlien2CustomImage(url);
    this.hudTexture.needsUpdate = true;
  }

  public triggerSlide(target: 0 | 1) {
    this.hud.triggerSlide(target);
  }

  public resetSlide(position: 0 | 1 = 0) {
    this.hud.resetSlide(position);
    this.hudTexture.needsUpdate = true;
  }

  public setWatchDisplayMode(mode: OmnitrixWatchStyle) {
    this.watchDisplayMode = mode;
    this.hud.setWatchStyle(mode);
    const isWatchActive = this.phase === 'dialing' || this.phase === 'locked' || this.phase === 'slam';
    this.holoGroup.visible = mode === 'hologram' && isWatchActive;
    this.hudTexture.needsUpdate = true;
  }

  /* ─────────────────────────────────────────────────────────
     2. Build 3D Hologram Volumetric VFX (Alien Force Style)
  ───────────────────────────────────────────────────────── */
  private buildHoloVFX() {
    // Volumetric Emerald Light Cone shooting upward from the dial rim
    const coneGeo = new THREE.ConeGeometry(0.72, 1.6, 32, 1, true);
    coneGeo.rotateZ(Math.PI);
    coneGeo.translate(0, 0.8, 0);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x00ff66,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.holoConeMesh = new THREE.Mesh(coneGeo, coneMat);
    this.holoConeMesh.position.set(0.02, -0.25, 0.25);
    this.holoGroup.add(this.holoConeMesh);

    // Radiating vertical holographic god rays
    this.holoLightRays = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const rayGeo = new THREE.CylinderGeometry(0.008, 0.02, 1.45, 8);
      rayGeo.translate(0, 0.725, 0);
      const rayMat = new THREE.MeshBasicMaterial({
        color: 0x55ff77,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ray = new THREE.Mesh(rayGeo, rayMat);
      ray.position.set(Math.cos(angle) * 0.42, -0.25, Math.sin(angle) * 0.42 + 0.25);
      ray.rotation.z = (Math.random() - 0.5) * 0.12;
      this.holoLightRays.add(ray);
    }
    this.holoGroup.add(this.holoLightRays);

    // Position holo model pivot directly above watch dial
    this.holoModelPivot.position.set(0.02, -0.25, 0.35);
  }

  /* ─────────────────────────────────────────────────────────
     3. Build Emerald Transformation Flash & Shockwave VFX
  ───────────────────────────────────────────────────────── */
  private buildFlashVFX() {
    // Shockwave Ring
    const shockGeo = new THREE.TorusGeometry(1.2, 0.12, 16, 64);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0x00ff55,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    this.shockwaveMesh = new THREE.Mesh(shockGeo, shockMat);
    this.shockwaveMesh.rotation.x = Math.PI / 2;
    this.flashGroup.add(this.shockwaveMesh);

    // Exploding Sparks
    const count = 160;
    const pos = new Float32Array(count * 3);
    const vels = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(Math.random() * 2 - 1);
      const speed = 2.5 + Math.random() * 6.5;

      vels[i * 3]     = Math.sin(phi) * Math.cos(theta) * speed;
      vels[i * 3 + 1] = Math.cos(phi) * speed + 1.5;
      vels[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      pos[i * 3] = 0;
      pos[i * 3 + 1] = 0.4;
      pos[i * 3 + 2] = 0;
    }

    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sparkGeo.setAttribute('velocity', new THREE.BufferAttribute(vels, 3));

    const sparkMat = new THREE.PointsMaterial({
      color: 0x00ff55,
      size: 0.12,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
    });
    this.flashSparks = new THREE.Points(sparkGeo, sparkMat);
    this.flashGroup.add(this.flashSparks);
  }

  /* ─────────────────────────────────────────────────────────
     4. Build Museum-Grade Studio Showcase Plinth & Shadow Stage
  ───────────────────────────────────────────────────────── */
  private buildPedestal() {
    // 1. Sleek low-profile collector plinth
    const stageGeo = new THREE.CylinderGeometry(1.24, 1.3, 0.10, 96);
    const stageMat = new THREE.MeshStandardMaterial({
      color: 0x111317,
      metalness: 0.65,
      roughness: 0.42,
    });
    const stage = new THREE.Mesh(stageGeo, stageMat);
    stage.position.y = -0.06;
    stage.receiveShadow = true;
    this.pedestalGroup.add(stage);

    // 2. Beveled brushed titanium accent chamfer
    const trimGeo = new THREE.RingGeometry(1.22, 1.24, 96);
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xa5ed56,
      emissive: 0x75c52b,
      emissiveIntensity: 0.6,
      metalness: 0.88,
      roughness: 0.22,
      side: THREE.DoubleSide,
    });
    const trimRing = new THREE.Mesh(trimGeo, trimMat);
    trimRing.rotation.x = -Math.PI / 2;
    trimRing.position.y = 0.002;
    this.pedestalGroup.add(trimRing);

    // 3. Realistic soft ground contact shadow disk directly under character's feet
    const shadowGeo = new THREE.CircleGeometry(1.35, 48);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x07080b,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.001;
    this.pedestalGroup.add(shadowMesh);

    this.turntableGroup.visible = false;
  }

  /* ─────────────────────────────────────────────────────────
     5. Load 3D Alien Model (.glb / .gltf)
     Renders the full-size PBR hero figurine on the turntable pedestal!
  ───────────────────────────────────────────────────────── */
  public async loadAlienModel(url: string, scaleFactor = 1.0, elevation = 0): Promise<void> {
    const loadId = ++this.modelLoadId;
    this.currentScaleFactor = scaleFactor;
    this.currentElevation = elevation;

    return new Promise((resolve, reject) => {
      const loader = new GLTFLoader();
      loader.load(
        url,
        (gltf) => {
          if (loadId !== this.modelLoadId || this.destroyed) {
            this.disposeObject(gltf.scene); resolve(); return;
          }
          this.lastLoadedGltf = gltf;

          // 1. Dispose old full model
          if (this.fullModel) {
            this.fullModelPivot.remove(this.fullModel);
            this.disposeObject(this.fullModel);
            this.fullModel = null;
          }

          // 2. Setup Full Hero Model for Turntable
          const heroModel = gltf.scene;
          this.fullModel = heroModel;

          const box = new THREE.Box3().setFromObject(heroModel);
          const size = new THREE.Vector3();
          box.getSize(size);
          const center = new THREE.Vector3();
          box.getCenter(center);

          const maxDim = Math.max(size.x, size.y, size.z) || 1.0;
          const heroScale = (2.3 / maxDim) * scaleFactor;
          heroModel.scale.setScalar(heroScale);

          heroModel.position.x = -center.x * heroScale;
          heroModel.position.z = -center.z * heroScale;
          heroModel.position.y = -box.min.y * heroScale + elevation;

          heroModel.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.castShadow = true;
              mesh.receiveShadow = true;
            }
          });
          this.fullModelPivot.add(heroModel);
          this.modelHeight = size.y * heroScale;
          this.modelRadius = Math.hypot(size.x, size.z) * heroScale / 2;
          this.setWireframe(this.modelWireframe);

          // 3. Setup 3D Hologram Clone for Watch Stage
          if (this.holoModel) {
            this.holoModelPivot.remove(this.holoModel);
            this.holoModel.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                const materials = Array.isArray(child.material) ? child.material : [child.material];
                materials.forEach((material) => material.dispose());
              }
            });
            this.holoModel = null;
          }

          const holoClone = cloneSkeleton(heroModel);
          holoClone.traverse((child) => {
            if ((child as THREE.Mesh).isMesh) {
              const mesh = child as THREE.Mesh;
              mesh.material = new THREE.MeshStandardMaterial({
                color: 0x39ff14,
                emissive: 0x22ee11,
                emissiveIntensity: 1.8,
                transparent: true,
                opacity: 0.88,
                roughness: 0.25,
                metalness: 0.1,
              });
              mesh.castShadow = false;
              mesh.receiveShadow = false;
            }
          });
          holoClone.scale.multiplyScalar(0.56);
          this.holoModel = holoClone;
          this.holoModelPivot.add(holoClone);

          resolve();
        },
        undefined,
        (err) => reject(err)
      );
    });
  }

  public setWireframe(wire: boolean) {
    this.modelWireframe = wire;
    if (this.fullModel) {
      this.fullModel.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => {
                if (m && 'wireframe' in m) (m as THREE.MeshStandardMaterial).wireframe = wire;
              });
            } else if ('wireframe' in mesh.material) {
              (mesh.material as THREE.MeshStandardMaterial).wireframe = wire;
            }
          }
        }
      });
    }
  }

  public setTurntableSpeed(spd: number) {
    this.turntableSpeed = spd;
  }

  public setTurntableDirection(dir: 1 | -1) {
    this.turntableDir = dir;
  }

  public setLightingIntensity(intensity: number) {
    this.keyLight.intensity = 1.8 * intensity;
    this.rimLightEmerald.intensity = 3.8 * intensity;
  }

  /* ─────────────────────────────────────────────────────────
     6. Transformation Sequencer (Slam -> Flash -> 3D Reveal)
  ───────────────────────────────────────────────────────── */
  public triggerTransformation() { this.seek(OMNITRIX_TIMING.slam); this.playing = true; }
  public resetToDialing() { this.playing = false; this.seek(0); }
  public setTitles(name: string, subtitle: string) { this.title = name; this.subtitle = subtitle; }
  public getTime() { return this.sequenceTime; }
  public isPlaying() { return this.playing; }
  public play() { this.playing = true; this.lastTime = performance.now(); }
  public pause() { this.playing = false; }
  public seek(time: number) {
    this.sequenceTime = THREE.MathUtils.clamp(time, 0, OMNITRIX_TIMING.duration);
    this.renderAt(this.sequenceTime);
  }
  public setExportMode(enabled: boolean) { if (this.destroyed) return; this.exportMode = enabled; this.resize(); }

  /* ─────────────────────────────────────────────────────────
     7. Main Animation Loop
  ───────────────────────────────────────────────────────── */
  private startLoop() {
    const animate = (now: number) => {
      this.rafId = requestAnimationFrame(animate);
      const delta = Math.max(0, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (!this.exportMode) {
        if (this.playing) {
          this.sequenceTime = Math.min(OMNITRIX_TIMING.duration, this.sequenceTime + delta);
          if (this.sequenceTime >= OMNITRIX_TIMING.duration) this.playing = false;
        }
        this.renderAt(this.sequenceTime);
      }
    };
    this.rafId = requestAnimationFrame(animate);
  }

  /** Frame-based rendering keeps preview and export on exactly the same timeline. */
  public renderAt(time: number) {
    if (this.destroyed) return;
    this.sequenceTime = time;
    const frame = omnitrixFrame(time);
    const previous = this.phase;
    this.phase = frame.phase;
    this.watchGroup.visible = !frame.hero;
    this.turntableGroup.visible = frame.hero;
    this.controls.enabled = false;
    this.hud.idleTimer = time;
    this.hud.audioBlinkIntensity = omnitrixAudio.getAudioEnergyAtTime(time);
    this.hud.resetSlide(frame.slide as 0 | 1);
    this.hud.setFlashIntensity(0);
    this.hudTexture.needsUpdate = true;
    this.holoGroup.visible = !frame.hero && frame.slide > 0 && this.watchDisplayMode === 'hologram';
    this.holoGroup.scale.setScalar(frame.slide * (1 - smoothstep((time - OMNITRIX_TIMING.slam) / 0.3)));
    this.holoModelPivot.rotation.y = time * 0.65;
    if (this.holoLightRays) this.holoLightRays.rotation.y = -time * 0.35;
    if (frame.hero) {
      const vFov = THREE.MathUtils.degToRad(this.camera.fov);
      const horizontalFov = 2 * Math.atan(Math.tan(vFov / 2) * this.camera.aspect);
      const distance = Math.max(this.modelRadius / Math.tan(horizontalFov / 2) / 0.8,
        (this.modelHeight / 2) / Math.tan(vFov / 2) / 0.55, 4.3);
      const target = this.modelHeight * 0.43;
      this.camera.position.set(0, target + 0.65, distance + (1 - frame.reveal) * 0.45);
      this.camera.lookAt(0, target, 0);
      this.fullModelPivot.rotation.y = frame.rotation * this.turntableDir * this.turntableSpeed;
    } else {
      this.camera.position.set(0, 0, 4.1 - 0.12 * smoothstep((time - 6.35) / 0.25));
      this.camera.lookAt(0, 0, 0);
      this.updateWatchPlaneFrustum();
    }
    this.renderer.render(this.scene, this.camera);
    this.compose(frame, time);
    if (previous !== 'transformed' && frame.hero) this.onTransformationComplete?.();
  }

  private compose(frame: ReturnType<typeof omnitrixFrame>, time: number) {
    const ctx = this.output;
    ctx.save();
    ctx.scale(this.canvas.width / 720, this.canvas.height / 1280);
    ctx.fillStyle = '#080d0c'; ctx.fillRect(0, 0, 720, 1280);
    const glow = ctx.createRadialGradient(360, 590, 15, 360, 590, 560);
    glow.addColorStop(0, '#24382b'); glow.addColorStop(0.55, '#101e18'); glow.addColorStop(1, '#080d0c');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 720, 1280);
    if (frame.hero) {
      ctx.strokeStyle = '#a9ef6510'; ctx.lineWidth = 1;
      for (let x = 72; x < 720; x += 72) { ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x, 1080); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(360, 620, 265, 350, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.drawImage(this.renderer.domElement, 0, 0, 720, 1280);
    const shade = ctx.createLinearGradient(0, 0, 0, 1280);
    shade.addColorStop(0, '#060b09f5'); shade.addColorStop(0.23, '#060b0900');
    shade.addColorStop(0.72, '#060b0900'); shade.addColorStop(1, '#060b09fa');
    ctx.fillStyle = shade; ctx.fillRect(0, 0, 720, 1280);
    ctx.font = `800 76px ${this.sansFont}`;
    const benWidth = ctx.measureText('BEN').width;
    const brandGap = 16;
    const brandLeft = (720 - benWidth - brandGap - ctx.measureText('10').width) / 2;
    ctx.fillStyle = '#f3f6ee'; ctx.fillText('BEN', brandLeft, 165);
    ctx.fillStyle = '#b5f268'; ctx.fillText('10', brandLeft + benWidth + brandGap, 165);
    const title = frame.hero ? this.title.toUpperCase() : 'IT’S HERO TIME.';
    ctx.font = `800 54px ${this.sansFont}`;
    const titleSize = 54 * Math.min(1, 576 / Math.max(1, ctx.measureText(title).width));
    ctx.font = `800 ${titleSize}px ${this.sansFont}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3f6ee';
    ctx.fillText(title, 360, 1140);
    if (frame.flash > 0) {
      ctx.fillStyle = `rgba(195,255,124,${frame.flash})`; ctx.fillRect(0, 0, 720, 1280);
      ctx.fillStyle = `rgba(255,255,245,${frame.flash ** 2})`; ctx.fillRect(0, 0, 720, 1280);
    }
    ctx.restore();
  }

  public resize() {
    if (!this.renderer || !this.camera) return;
    const w = this.exportMode ? 720 : Math.max(1, this.container.clientWidth);
    const h = this.exportMode ? 1280 : Math.max(1, this.container.clientHeight);
    const ratio = this.exportMode ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.canvas.width = Math.round(w * ratio);
    this.canvas.height = Math.round(h * ratio);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.updateWatchPlaneFrustum();
  }

  private disposeObject(object: THREE.Object3D) {
    const textures = new Set<THREE.Texture>();
    object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          for (const value of Object.values(material)) if (value instanceof THREE.Texture) textures.add(value);
          material.dispose();
        });
      }
    });
    textures.forEach((texture) => texture.dispose());
  }

  public getCanvas(): HTMLCanvasElement {
    return this.canvas;
  }

  public getPhase(): OmnitrixPhase {
    return this.phase;
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.destroyed = true;
    this.modelLoadId++;
    this.resizeObserver.disconnect();
    this.disposeObject(this.scene);
    this.hud.destroy();
    this.hudTexture.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
