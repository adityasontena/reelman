import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { disposeModel, prepareExportTextures } from '../models/assetResources';
import { ease, reelFrame, RELEASE_TIME } from './timeline';

function makeBall() {
  const radius = .69;
  const ball = new THREE.Group();
  const hinge = new THREE.Group();
  const upper = new THREE.Group();
  const red = new THREE.MeshPhysicalMaterial({ color: '#bd1129', roughness: .31, clearcoat: .50, clearcoatRoughness: .29 });
  const white = new THREE.MeshPhysicalMaterial({ color: '#eeece5', roughness: .33, clearcoat: .40, clearcoatRoughness: .32 });
  const gasket = new THREE.MeshStandardMaterial({ color: '#12141a', roughness: .52, metalness: .26 });
  const metal = new THREE.MeshStandardMaterial({ color: '#949eac', roughness: .32, metalness: .83 });
  const core = new THREE.MeshStandardMaterial({ color: '#536b8c', emissive: '#a6cfff', emissiveIntensity: .12, roughness: .31 });
  const edge = Math.acos(.049 / radius);
  const redShell = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 40, 0, Math.PI * 2, 0, edge), red);
  const whiteShell = new THREE.Mesh(new THREE.SphereGeometry(radius, 96, 40, 0, Math.PI * 2, Math.PI - edge, edge), white);

  // The profiles form a continuous spherical exterior and a recessed interior around the emitter.
  const lathe = (profile: [number, number][], material: THREE.Material) => new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 96), material,
  );
  const lowerRim = lathe([[.685, -.050], [.690, -.042], [.690, -.010], [.683, -.004],
    [.601, -.004], [.57, -.016], [.51, -.083], [.45, -.102], [0, -.102]], gasket);
  const upperRim = lathe([[0, .126], [.37, .126], [.48, .10], [.57, .034],
    [.605, .007], [.683, .007], [.690, .014], [.690, .043], [.685, .050]], gasket);
  const emitter = lathe([[.38, -.102], [.39, -.081], [.378, -.069], [0, -.069]], core);
  const emitterTrim = lathe([[.425, -.101], [.427, -.086], [.418, -.073], [.39, -.073], [.382, -.087]], metal);
  upper.add(redShell, upperRim);
  hinge.position.z = -.637;
  upper.position.z = .637;
  hinge.add(upper);
  ball.add(whiteShell, lowerRim, emitter, emitterTrim, hinge);

  const mount = lathe([[.19, 0], [.19, .046], [.181, .064], [.163, .071], [.15, .071]], gasket);
  const trim = lathe([[.153, .059], [.153, .073], [.145, .083], [.122, .083]], metal);
  const button = lathe([[.122, .068], [.123, .082], [.113, .097], [.102, .100], [0, .100]], white);
  const buttonAssembly = new THREE.Group();
  buttonAssembly.rotation.x = Math.PI / 2;
  buttonAssembly.position.set(0, -.028, .638);
  buttonAssembly.add(mount, trim, button);
  ball.add(buttonAssembly);
  ball.traverse((node) => { if (node instanceof THREE.Mesh) node.castShadow = true; });
  return { ball, hinge, core, button };
}

export class PokemonStage {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 9 / 16, .05, 50);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly environment: THREE.WebGLRenderTarget;
  private readonly context: CanvasRenderingContext2D;
  private readonly observer: ResizeObserver;
  private readonly font: string;
  private readonly prop = makeBall();
  private readonly modelPivot = new THREE.Group();
  private readonly platform = new THREE.Group();
  private readonly projection = new THREE.Vector3();
  private readonly key = new THREE.DirectionalLight('#fff4e8', 2.3);
  private model: THREE.Object3D | null = null;
  private title = '';
  private time = 0;
  private facing = 0;
  private disposed = false;
  private exporting = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('The preview canvas is unavailable.');
    this.context = context;
    this.font = getComputedStyle(canvas).fontFamily;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0, 0);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    try { this.environment = pmrem.fromScene(room, .06); }
    finally { pmrem.dispose(); room.dispose(); }
    this.scene.environment = this.environment.texture;
    this.scene.environmentIntensity = .64;

    this.key.position.set(-3, 6, 5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.normalBias = .022;
    const rim = new THREE.DirectionalLight('#c9ddff', 2.5);
    rim.position.set(2, 3, -4);
    this.scene.add(this.key, rim, new THREE.HemisphereLight('#fff6ef', '#8a8390', .85));

    const base = new THREE.Mesh(new THREE.LatheGeometry([
      [0, -.16], [.92, -.16], [.974, -.15], [.986, -.13], [.986, -.039],
      [.974, -.011], [.944, 0], [0, 0],
    ].map(([r, y]) => new THREE.Vector2(r, y)), 96),
    new THREE.MeshStandardMaterial({ color: '#222b38', metalness: .31, roughness: .52 }));
    base.receiveShadow = true;
    this.platform.add(base);
    this.scene.add(this.prop.ball, this.modelPivot, this.platform);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.resize();
  }

  get assetRenderer() { return this.renderer; }

  setModel(model: THREE.Object3D) {
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model, true);
    const size = box.getSize(new THREE.Vector3());
    const span = Math.max(size.y / 2.22, Math.hypot(size.x, size.z) / 1.77);
    if (!Number.isFinite(span) || span <= 0) throw new Error('This model has no usable dimensions.');
    const center = box.getCenter(new THREE.Vector3());
    const normalized = new THREE.Group();
    normalized.add(model);
    model.position.sub(new THREE.Vector3(center.x, box.min.y, center.z));
    normalized.scale.setScalar(1 / span);
    model.traverse((node) => {
      if (node instanceof THREE.Mesh) { node.castShadow = true; node.receiveShadow = true; }
    });
    if (this.model) disposeModel(this.model);
    this.model = model;
    this.modelPivot.clear().add(normalized);
  }

  setLabels(title: string, facing: number) {
    this.title = title.trim();
    this.facing = THREE.MathUtils.degToRad(facing);
  }

  private resize = () => {
    if (this.disposed || this.exporting) return;
    const scale = Math.min(window.devicePixelRatio || 1, 1.6);
    const width = Math.max(1, Math.round(this.canvas.clientWidth * scale));
    const height = Math.round(width * 16 / 9);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    this.renderer.setSize(width, height, false);
    this.render(this.time);
  };

  render(time: number) {
    if (this.disposed || this.exporting || this.renderer.getContext().isContextLost()) return;
    this.time = time;
    this.draw(this.context, time);
  }

  private draw(ctx: CanvasRenderingContext2D, time: number) {
    if (this.renderer.getContext().isContextLost()) throw new Error('The 3D canvas is unavailable.');
    const { lift, open, charge, release, appear, angle, title } = reelFrame(time);
    const { ball, hinge, core, button } = this.prop;
    const revealed = time >= RELEASE_TIME && this.model !== null;
    ball.visible = !revealed;
    ball.position.set(-open * .045, .696 + lift * .48, 0);
    ball.rotation.set(.05 + lift * .14, -.34 + lift * .28 - open * .47, -.10 * (1 - lift));
    hinge.rotation.x = -open * 1.90;
    core.emissiveIntensity = .12 + charge * 2.1;
    button.position.y = -.014 * ease((time - 1.05) / .12) * (1 - open);

    this.modelPivot.visible = revealed;
    this.modelPivot.rotation.y = this.facing + angle;
    this.modelPivot.scale.setScalar(.93 + appear * .07);
    this.modelPivot.position.y = (1 - appear) * .13;

    this.camera.position.set(0, 1.68, 6.29 - lift * .13 + open * (1 - appear) * .26 - appear * .19);
    this.camera.lookAt(0, .85, 0);
    this.camera.updateMatrixWorld();
    this.renderer.render(this.scene, this.camera);

    ctx.save();
    ctx.setTransform(ctx.canvas.width / 540, 0, 0, ctx.canvas.height / 960, 0, 0);
    const background = ctx.createRadialGradient(252, 401, 12, 266, 477, 550);
    background.addColorStop(0, '#52637b');
    background.addColorStop(.46, '#2b374a');
    background.addColorStop(1, '#101721');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, 540, 960);

    // A soft floor reflection anchors the pedestal through the opening and the character shot.
    this.projection.set(0, -.16, .16).project(this.camera);
    ctx.save();
    ctx.translate(270, (1 - this.projection.y) * 480);
    ctx.scale(1, .24);
    const ground = ctx.createRadialGradient(0, 0, 55, 0, 0, 267);
    ground.addColorStop(0, '#080d16d9');
    ground.addColorStop(.64, '#080d1670');
    ground.addColorStop(1, '#080d1600');
    ctx.fillStyle = ground;
    ctx.fillRect(-267, -267, 534, 534);
    ctx.restore();

    ctx.drawImage(this.renderer.domElement, 0, 0, 540, 960);

    if (release > 0) {
      this.projection.set(ball.position.x, ball.position.y - .06, .12).project(this.camera);
      ctx.save();
      ctx.translate((this.projection.x + 1) * 270, (1 - this.projection.y) * 480);
      const spread = 32 + ease((time - 1.97) / .26) * 385;
      const light = ctx.createRadialGradient(0, 0, 0, 0, 0, spread);
      light.addColorStop(0, '#fff');
      light.addColorStop(.26, '#f4f8ff');
      light.addColorStop(.54, '#dceaffc7');
      light.addColorStop(.83, '#a9c7f14a');
      light.addColorStop(1, '#a9c7f100');
      ctx.globalAlpha = release;
      ctx.fillStyle = light;
      ctx.fillRect(-spread, -spread, spread * 2, spread * 2);
      ctx.restore();
    }
    if (this.title && title > 0) {
      ctx.globalAlpha = title;
      ctx.font = `800 43px ${this.font}`;
      const size = 43 * Math.min(1, 410 / ctx.measureText(this.title).width);
      ctx.font = `800 ${size}px ${this.font}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f7f5f0';
      ctx.fillText(this.title, 270, 873 + (1 - title) * 6, 410);
    }
    ctx.restore();
  }

  async beginExport(width: number, height: number, signal: AbortSignal) {
    if (!this.model || this.disposed || this.exporting) throw new Error('The reel is unavailable for export.');
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('The export canvas is unavailable.');
    this.exporting = true;
    let releaseTextures: ((restore: boolean) => void) | undefined;
    const restore = () => {
      releaseTextures?.(!this.disposed);
      this.exporting = false;
      canvas.width = canvas.height = 1;
      this.resize();
    };
    try {
      releaseTextures = await prepareExportTextures([this.model], Math.min(4096, this.renderer.capabilities.maxTextureSize), signal);
      signal.throwIfAborted();
      this.renderer.setSize(width, height, false);
    } catch (error) {
      restore();
      throw error;
    }
    return { canvas, render: (time: number) => { signal.throwIfAborted(); this.draw(context, time); }, restore };
  }

  dispose() {
    this.disposed = true;
    this.observer.disconnect();
    disposeModel(this.scene);
    this.environment.dispose();
    this.key.shadow.dispose();
    this.renderer.dispose();
  }
}
