import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createDemoModel, normalizeModel } from './demoModels';
import { disposeModel, prepareExportTextures } from './assetResources';
import { ASPECTS, BACKDROPS, DEFAULT_CAMERA, getPlacements, type Aspect, type CameraPose, type ModelAsset, type SceneSettings } from './project';
import { STUDIO_LIGHTS } from './studioLights';

type RenderAsset = {
  pivot: THREE.Group;
  model: THREE.Group;
  height: number;
  triangles: number;
  bounds: THREE.Box3;
  source: ModelAsset['object'];
};

export class ModelStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 16 / 9, .04, 150);
  private readonly controls: OrbitControls;
  private environment: THREE.WebGLRenderTarget;
  private readonly assets = new Map<string, RenderAsset>();
  private readonly ground = new THREE.Group();
  private readonly floor = new THREE.Mesh(new THREE.PlaneGeometry(92, 92), new THREE.ShadowMaterial({ color: '#405474', opacity: .2, depthWrite: false }));
  private readonly plinthGeometry = new RoundedBoxGeometry(2.16, .30, 2.16, 3, .045);
  private readonly slabGeometry = new RoundedBoxGeometry(11.5, .30, 8.4, 3, .045);
  private readonly stageMaterial = new THREE.MeshStandardMaterial({ roughness: .7, metalness: .14 });
  private readonly grid = new THREE.GridHelper(40, 40);
  private readonly key = new THREE.DirectionalLight('#fff1dd', 3);
  private readonly fill = new THREE.DirectionalLight('#b9d9ff', 1.5);
  private readonly rim = new THREE.DirectionalLight('#edf4ff', 2.3);
  private readonly ambient = new THREE.HemisphereLight('#f4f7fc', '#979db0', 1.1);
  private readonly background = document.createElement('canvas');
  private readonly backgroundTexture = new THREE.CanvasTexture(this.background);
  private readonly raycaster = new THREE.Raycaster();
  private readonly observer: ResizeObserver;
  private models: ModelAsset[] = [];
  private lastSettings: SceneSettings | null = null;
  private lastAspect: Aspect | null = null;
  private seconds = 0;
  private previewFrame = 0;
  private previewTriangleCount = 0;
  private playing = false;
  private shadowDirty = true;
  private lastShadowFrame = -Infinity;
  private exporting = false;
  private disposed = false;
  private contextLost = false;
  private syncingCamera = false;
  private pointerStart: { x: number; y: number; button: number } | null = null;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly onCamera: (pose: CameraPose) => void,
    private readonly onSelect: (id: string) => void,
    private readonly onContextLost: () => void,
    private readonly onContextRestored: () => void,
  ) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.debug.onShaderError = () => this.onContextLost();

    this.environment = this.createEnvironment();
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = .62;

    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = -.30;
    this.floor.receiveShadow = true;
    this.grid.position.y = -.296;
    this.grid.renderOrder = 1;
    this.grid.material.transparent = true;
    this.grid.material.opacity = .24;
    this.grid.material.depthWrite = false;

    this.key.position.set(-5, 9, 5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.camera.left = -12;
    this.key.shadow.camera.right = 12;
    this.key.shadow.camera.top = 12;
    this.key.shadow.camera.bottom = -12;
    this.key.shadow.camera.far = 30;
    this.key.shadow.normalBias = .035;
    this.key.shadow.bias = -.00015;
    this.fill.position.set(5, 3, 4);
    this.rim.position.set(1, 5, -6);
    this.scene.add(this.key, this.key.target, this.fill, this.rim, this.ambient, this.floor, this.grid, this.ground);
    this.backgroundTexture.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = new THREE.Color('#ffffff');

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = false;
    this.controls.minDistance = 3;
    this.controls.maxDistance = 48;
    this.controls.minPolarAngle = THREE.MathUtils.degToRad(8);
    this.controls.maxPolarAngle = THREE.MathUtils.degToRad(100);
    this.controls.addEventListener('change', this.requestPreviewFrame);
    this.controls.addEventListener('end', this.commitCamera);
    this.setCamera(DEFAULT_CAMERA);
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('pointerup', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas.parentElement ?? canvas);
    this.resize();
  }

  get assetRenderer() {
    return this.renderer;
  }

  private resize = () => {
    if (this.exporting || this.disposed) return;
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (!width || !height) return;
    const pixelBudget = this.previewTriangleCount >= 1_500_000 ? 700_000
      : this.previewTriangleCount >= 450_000 ? 1_150_000 : Infinity;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, width < 650 ? 1.4 : 1.85, Math.sqrt(pixelBudget / (width * height)));
    if (this.renderer.getPixelRatio() !== pixelRatio) this.renderer.setPixelRatio(pixelRatio);
    if (this.canvas.width !== Math.floor(width * pixelRatio) || this.canvas.height !== Math.floor(height * pixelRatio)) {
      this.renderer.setSize(width, height, false);
    }
    this.camera.aspect = this.lastAspect ? ASPECTS[this.lastAspect][0] / ASPECTS[this.lastAspect][1] : width / height;
    this.camera.updateProjectionMatrix();
    this.requestPreviewFrame();
  };

  private createEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    try {
      return pmrem.fromScene(room, .06);
    } finally {
      room.dispose();
      pmrem.dispose();
    }
  }

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
    this.onContextLost();
  };

  private handleContextRestored = () => {
    try {
      const environment = this.createEnvironment();
      this.environment.dispose();
      this.environment = environment;
      this.scene.environment = environment.texture;
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.shadowDirty = true;
      this.contextLost = false;
      this.onContextRestored();
      this.resize();
    } catch {
      this.onContextLost();
    }
  };

  private handlePointerDown = (event: PointerEvent) => {
    this.pointerStart = { x: event.clientX, y: event.clientY, button: event.button };
  };

  private handlePointerUp = (event: PointerEvent) => {
    const start = this.pointerStart;
    this.pointerStart = null;
    if (!start || start.button !== 0 || this.exporting || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) return;

    const rect = this.canvas.getBoundingClientRect();
    const point = new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    this.raycaster.setFromCamera(point, this.camera);
    const roots = Array.from(this.assets.values(), ({ pivot }) => pivot).filter((pivot) => pivot.visible);
    const hit = this.raycaster.intersectObjects(roots, true)[0];
    for (let node: THREE.Object3D | undefined = hit?.object; node; node = node.parent ?? undefined) {
      if (node.userData.modelId) {
        this.onSelect(node.userData.modelId);
        return;
      }
    }
  };

  private requestPreviewFrame = () => {
    if (this.previewFrame || this.disposed || this.exporting || this.syncingCamera) return;
    this.previewFrame = requestAnimationFrame(() => {
      this.previewFrame = 0;
      this.render(this.seconds);
    });
  };

  private commitCamera = () => {
    if (this.syncingCamera || this.exporting) return;
    this.onCamera({
      yaw: THREE.MathUtils.radToDeg(this.controls.getAzimuthalAngle()),
      pitch: 90 - THREE.MathUtils.radToDeg(this.controls.getPolarAngle()),
      distance: this.controls.getDistance(),
      fov: this.camera.fov,
      target: this.controls.target.toArray(),
    });
  };

  setCamera(pose: CameraPose) {
    if (this.disposed || this.exporting) return;
    this.syncingCamera = true;
    this.controls.target.fromArray(pose.target);
    const spherical = new THREE.Spherical(pose.distance, THREE.MathUtils.degToRad(90 - pose.pitch), THREE.MathUtils.degToRad(pose.yaw));
    this.camera.position.setFromSpherical(spherical).add(this.controls.target);
    this.camera.fov = pose.fov;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.syncingCamera = false;
    this.requestPreviewFrame();
  }

  fitCamera(pose: CameraPose): CameraPose {
    const bounds = new THREE.Box3();
    const worldBounds = new THREE.Box3();
    for (const asset of this.assets.values()) {
      if (!asset.pivot.visible) continue;
      asset.pivot.updateWorldMatrix(true, false);
      bounds.union(worldBounds.copy(asset.bounds).applyMatrix4(asset.pivot.matrixWorld));
    }
    if (bounds.isEmpty()) return pose;
    if (this.lastSettings?.stage === 'plinths') bounds.union(worldBounds.setFromObject(this.ground));

    const center = bounds.getCenter(new THREE.Vector3());
    const viewOffset = new THREE.Vector3().setFromSphericalCoords(
      1, THREE.MathUtils.degToRad(90 - pose.pitch), THREE.MathUtils.degToRad(pose.yaw),
    );
    const view = new THREE.Matrix4().lookAt(viewOffset, new THREE.Vector3(), this.camera.up);
    const inverseRotation = new THREE.Quaternion().setFromRotationMatrix(view).invert();
    const vertical = Math.tan(THREE.MathUtils.degToRad(pose.fov / 2));
    const horizontal = vertical * this.camera.aspect;
    let distance = 3;
    for (const x of [bounds.min.x, bounds.max.x]) {
      for (const y of [bounds.min.y, bounds.max.y]) {
        for (const z of [bounds.min.z, bounds.max.z]) {
          const point = new THREE.Vector3(x, y, z).sub(center).applyQuaternion(inverseRotation);
          distance = Math.max(distance, Math.max(Math.abs(point.x) / horizontal, Math.abs(point.y) / vertical) * 1.16 + point.z);
        }
      }
    }
    return { ...pose, distance: Math.min(48, distance), target: center.toArray() };
  }

  update(models: ModelAsset[], settings: SceneSettings, aspect: Aspect) {
    if (this.disposed || this.exporting) return;
    if (this.models === models && this.lastSettings === settings && this.lastAspect === aspect) return;
    this.models = models;
    for (const [id, asset] of this.assets) {
      if (models.some((model) => model.id === id && model.object === asset.source)) continue;
      this.removeAsset(asset);
      this.assets.delete(id);
    }

    for (const model of models) {
      if (this.assets.has(model.id) || (!model.object && !model.demo)) continue;
      const { object, height, bounds, triangles } = normalizeModel(model.object ?? createDemoModel(model.demo!));
      const pivot = new THREE.Group();
      pivot.userData.modelId = model.id;
      pivot.add(object);
      this.assets.set(model.id, { pivot, model: object, height, bounds, triangles, source: model.object });
      this.scene.add(pivot);
    }

    const visible = models.filter((model) => model.visible && this.assets.has(model.id));
    const placements = getPlacements(settings.layout, visible.length, settings.spacing);
    let placementIndex = 0;
    for (const model of models) {
      const asset = this.assets.get(model.id);
      if (!asset) continue;
      asset.pivot.visible = model.visible;
      if (!model.visible) continue;
      const point = placements[placementIndex];
      if (!point) continue;
      const floatHeight = settings.floating ? .58 + (placementIndex % 3) * .30 : 0;
      placementIndex++;
      const [x, y, z] = point;
      const [offsetX, offsetY, offsetZ] = model.offset;
      const baseY = y + offsetY + floatHeight + (settings.stage === 'floor' ? -.30 : 0);
      asset.pivot.position.set(x + offsetX, baseY + asset.height * model.scale / 2, z + offsetZ);
      asset.pivot.scale.setScalar(model.scale);
      asset.model.position.y = -asset.height / 2;
    }

    this.updateGround(settings, placements);
    if (
      !this.lastSettings || this.lastAspect !== aspect || this.lastSettings.backdrop !== settings.backdrop
      || this.lastSettings.backgroundImage !== settings.backgroundImage || this.lastSettings.backgroundColor !== settings.backgroundColor
    ) {
      this.paintBackground(settings, aspect);
    }
    const rig = STUDIO_LIGHTS[settings.lightingPreset];
    for (const [light, setup] of [[this.key, rig.key], [this.fill, rig.fill], [this.rim, rig.rim]] as const) {
      light.color.set(setup.color);
      light.position.fromArray(setup.position);
      light.intensity = setup.strength * settings.lighting;
    }
    this.ambient.intensity = rig.ambient * settings.lighting;
    this.scene.environmentIntensity = rig.environment * settings.lighting;
    this.key.shadow.intensity = rig.shadow;
    this.key.shadow.radius = rig.softness;
    this.lastSettings = settings;
    this.lastAspect = aspect;
    this.previewTriangleCount = visible.reduce((sum, model) => sum + (this.assets.get(model.id)?.triangles ?? 0), 0);
    this.shadowDirty = true;
    this.resize();
  }

  private updateGround(settings: SceneSettings, placements: ReturnType<typeof getPlacements>) {
    const look = BACKDROPS[settings.backdrop];
    this.floor.visible = settings.stage !== 'none';
    this.grid.material.color.set('#8b98ae');
    this.grid.visible = this.floor.visible && settings.grid;
    this.stageMaterial.color.set(look.stage);
    this.ground.clear();
    const addPlatform = (x: number, z: number, geometry: THREE.BufferGeometry, scale = 1) => {
      const mesh = new THREE.Mesh(geometry, this.stageMaterial);
      mesh.position.set(x, -.15, z);
      mesh.scale.set(scale, 1, scale);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.ground.add(mesh);
    };
    if (settings.stage === 'slab') addPlatform(0, 0, this.slabGeometry);
    if (settings.stage === 'plinths') {
      const scale = settings.layout === 'line' && placements.length > 6 ? .72 : .93;
      for (const [x, y, z] of placements) {
        if (y === 0) addPlatform(x, z, this.plinthGeometry, scale);
      }
    }
  }

  private paintBackground(settings: SceneSettings, aspect: Aspect, resolution?: { width: number; height: number }) {
    const image = settings.backdrop === 'image' ? settings.backgroundImage : null;
    const color = settings.backdrop === 'solid' ? settings.backgroundColor : BACKDROPS[settings.backdrop].color;
    if (!image) {
      this.scene.background = new THREE.Color(color);
      return;
    }

    const [w, h] = ASPECTS[aspect];
    const width = resolution?.width ?? Math.round(2048 * w / Math.max(w, h));
    const height = resolution?.height ?? Math.round(2048 * h / Math.max(w, h));
    if (this.background.width !== width || this.background.height !== height) {
      this.backgroundTexture.dispose();
      this.background.width = width;
      this.background.height = height;
      this.backgroundTexture.source = new THREE.Source(this.background);
    }
    const ctx = this.background.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, width, height);
    const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
    const sw = image.naturalWidth * scale;
    const sh = image.naturalHeight * scale;
    ctx.drawImage(image, (width - sw) / 2, (height - sh) / 2, sw, sh);
    this.backgroundTexture.needsUpdate = true;
    this.scene.background = this.backgroundTexture;
  }

  setPlaying(playing: boolean) {
    if (this.playing === playing) return;
    this.playing = playing;
    if (!playing) {
      this.shadowDirty = true;
      this.requestPreviewFrame();
    }
  }

  render(seconds: number) {
    if (this.disposed || this.contextLost || !this.lastSettings) return;
    cancelAnimationFrame(this.previewFrame);
    this.previewFrame = 0;
    const advancing = this.seconds !== seconds && this.models.some((model) => model.visible && model.spin !== 0);
    const now = performance.now();
    // Orbiting a fixed scene uses the cached shadow map. During heavy playback, refresh it at most 12 times per second.
    if (advancing && (this.exporting || !this.playing || this.previewTriangleCount < 450_000 || now - this.lastShadowFrame >= 1000 / 12)) {
      this.shadowDirty = true;
    }
    if (this.shadowDirty) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowDirty = false;
      this.lastShadowFrame = now;
    }
    this.seconds = seconds;
    for (const model of this.models) {
      const asset = this.assets.get(model.id);
      if (!asset?.pivot.visible) continue;
      const [x, y, z] = model.rotation;
      asset.pivot.rotation.set(THREE.MathUtils.degToRad(x), THREE.MathUtils.degToRad(y + seconds * model.spin), THREE.MathUtils.degToRad(z), 'YXZ');
    }
    this.renderer.render(this.scene, this.camera);
  }

  async beginExport(width: number, height: number, signal: AbortSignal) {
    if (this.disposed || this.contextLost) throw new Error('The 3D canvas is unavailable.');
    if (this.exporting) throw new Error('A video export is already running.');
    const visibleSources = Array.from(this.assets.values()).flatMap((asset) => asset.pivot.visible && asset.source ? [asset.source] : []);
    if (!Array.from(this.assets.values()).some((asset) => asset.pivot.visible)) {
      throw new Error('Add a visible model before rendering a video.');
    }
    const gl = this.renderer.getContext();
    const [maxWidth, maxHeight] = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
    if (width > maxWidth || height > maxHeight) throw new Error('This device cannot render at the selected resolution.');
    const capture = document.createElement('canvas');
    capture.width = width;
    capture.height = height;
    const ctx = capture.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('The browser could not create a video canvas.');

    const still = this.seconds;
    const shadowSize = this.key.shadow.mapSize.x;
    const softness = this.key.shadow.radius;
    let releaseTextures: ((restore: boolean) => void) | undefined;
    let restored = false;
    const restore = () => {
      if (restored) return;
      restored = true;
      releaseTextures?.(!this.disposed);
      capture.width = capture.height = 1;
      if (this.disposed) return;
      this.exporting = false;
      this.controls.enabled = true;
      this.seconds = still;
      this.key.shadow.mapSize.setScalar(shadowSize);
      this.key.shadow.radius = softness;
      this.shadowDirty = true;
      if (this.lastSettings && this.lastAspect) this.paintBackground(this.lastSettings, this.lastAspect);
      this.resize();
    };

    this.exporting = true;
    this.shadowDirty = true;
    cancelAnimationFrame(this.previewFrame);
    this.previewFrame = 0;
    this.controls.enabled = false;

    try {
      const largeOutput = Math.max(width, height) > 2048;
      const maxTexture = this.renderer.capabilities.maxTextureSize;
      releaseTextures = await prepareExportTextures(visibleSources, Math.min(maxTexture, largeOutput ? 8192 : 4096), signal);
      signal.throwIfAborted();
      if (this.disposed || this.contextLost) throw new Error('The 3D canvas is unavailable.');
      if (this.lastSettings && this.lastAspect) {
        const scale = Math.min(1, maxTexture / Math.max(width, height));
        this.paintBackground(this.lastSettings, this.lastAspect, { width: Math.round(width * scale), height: Math.round(height * scale) });
      }
      if (largeOutput) {
        const exportShadowSize = Math.min(4096, maxTexture);
        this.key.shadow.mapSize.setScalar(exportShadowSize);
        this.key.shadow.radius *= exportShadowSize / shadowSize;
      }
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(width, height, false);
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
    } catch (error) {
      restore();
      throw error;
    }

    return {
      canvas: capture,
      render: (seconds: number) => {
        if (this.disposed || this.contextLost) throw new Error('The 3D canvas is unavailable.');
        this.render(seconds);
        ctx.drawImage(this.canvas, 0, 0);
      },
      restore,
    };
  }

  private removeAsset(asset: RenderAsset) {
    asset.pivot.removeFromParent();
    if (asset.source) asset.source.removeFromParent();
    else disposeModel(asset.model);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.previewFrame);
    this.observer.disconnect();
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);
    this.controls.dispose();
    this.assets.forEach((asset) => this.removeAsset(asset));
    this.environment.dispose();
    this.backgroundTexture.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.plinthGeometry.dispose();
    this.slabGeometry.dispose();
    this.stageMaterial.dispose();
    this.grid.dispose();
    this.key.shadow.dispose();
    this.renderer.dispose();
  }
}
