import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { STAGE_LOOKS, type StageLook } from '../looks';
import type { PhaseKind } from '../timeline';

export interface CaptureSize {
  w: number;
  h: number;
}

interface Props {
  phaseRef: React.MutableRefObject<PhaseKind>;
  indexRef: React.MutableRefObject<number>;
  spinRef: React.MutableRefObject<number>;
  modelOpacityRef: React.MutableRefObject<number>;
  urlsRef: React.MutableRefObject<(string | null)[]>;
  /** Per-slot yaw in degrees — how the model faces the camera at spin 0. */
  facingRef: React.MutableRefObject<number[]>;
  lookRef: React.MutableRefObject<StageLook>;
  /** When set, the WebGL buffer matches this size for a sharp 4K capture. */
  captureSizeRef?: React.MutableRefObject<CaptureSize | null>;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onReady?: (ready: boolean) => void;
}

function loadGltf(url: string): Promise<THREE.Group> {
  return new Promise((resolve, reject) => {
    new GLTFLoader().load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      (err) => reject(err),
    );
  });
}

function makeFloorTexture(stops: StageLook['floor']): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  stops.forEach((stop, i) => glow.addColorStop([0, 0.42, 0.72, 1][i], stop));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface ModelSize {
  height: number;
  /** Half the larger ground-plane axis — used for collision spacing. */
  footprint: number;
}

function measureModel(source: THREE.Object3D): ModelSize {
  const box = new THREE.Box3().setFromObject(source);
  const size = new THREE.Vector3();
  box.getSize(size);
  const height = Math.max(size.y, 0.001);
  const footprint = Math.max(size.x, size.z, 0.001) * 0.5;
  return { height, footprint };
}

/**
 * Per-count lineup: figure height, gap between footprints, and the max
 * ground half-span that still fits a 9:16 crop at the matching camera.
 */
function groupRecipe(n: number) {
  if (n <= 1) return { height: 1.18, gap: 0, halfWidth: 0.85, camY: 0.72, camZ: 5.4, lookY: 0.66 };
  if (n === 2) return { height: 1.02, gap: 0.32, halfWidth: 1.45, camY: 1.08, camZ: 6.45, lookY: 0.34 };
  if (n === 3) return { height: 0.92, gap: 0.28, halfWidth: 1.55, camY: 1.2, camZ: 6.85, lookY: 0.32 };
  if (n === 4) return { height: 0.86, gap: 0.24, halfWidth: 1.65, camY: 1.34, camZ: 7.15, lookY: 0.3 };
  return { height: 0.78, gap: 0.22, halfWidth: 1.75, camY: 1.48, camZ: 7.45, lookY: 0.28 };
}

/** Angles on XZ. Two models sit left/right; 3+ fan with one nearest the camera. */
function groupAngles(n: number): number[] {
  if (n <= 1) return [0];
  if (n === 2) return [Math.PI, 0];
  // +π/2 is +Z (toward the camera). Even spacing around the ring from there.
  return Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + Math.PI / 2);
}

/** Smallest ring radius so scaled footprints do not collide. */
function ringRadius(footprints: number[], gap: number): number {
  const n = footprints.length;
  if (n <= 1) return 0;
  if (n === 2) {
    const needed = (footprints[0] + footprints[1] + gap) * 0.5;
    return Math.max(needed, 0.58);
  }
  const chord = 2 * Math.sin(Math.PI / n);
  let radius = 0;
  for (let i = 0; i < n; i++) {
    const need = (footprints[i] + footprints[(i + 1) % n] + gap) / chord;
    if (need > radius) radius = need;
  }
  // Keep a readable ring even when footprints are small, so spin does not stack figures.
  const floor = n === 3 ? 0.88 : n === 4 ? 0.98 : 1.08;
  return Math.max(radius, floor);
}

function placeModel(source: THREE.Object3D, height: number, x: number, z: number, facingDeg = 0): THREE.Group {
  // SkeletonUtils keeps SkinnedMesh binds intact — Object3D.clone explodes hands/limbs.
  const clone = cloneSkinned(source);
  clone.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });

  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  clone.position.x -= center.x;
  clone.position.z -= center.z;
  clone.position.y -= box.min.y;

  const holder = new THREE.Group();
  const scale = height / Math.max(size.y, 0.001);
  holder.scale.setScalar(scale);
  holder.add(clone);
  holder.position.set(x, 0, z);
  // User facing + slight outward yaw so ring faces still read toward the camera.
  const outward = (x !== 0 || z !== 0) ? Math.atan2(x, z) * 0.18 : 0;
  holder.rotation.y = THREE.MathUtils.degToRad(facingDeg) + outward;
  return holder;
}

/**
 * Placed holders are Object3D.clone()s of cached GLTFs, so they share
 * geometry + materials with the cache. Never dispose those here — only
 * detach. Cache teardown on unmount owns real GPU cleanup.
 */
function clearGroup(group: THREE.Object3D) {
  while (group.children.length) group.remove(group.children[0]);
}

export const ShowcaseScene: React.FC<Props> = ({
  phaseRef, indexRef, spinRef, modelOpacityRef, urlsRef, facingRef, lookRef, captureSizeRef, onCanvasReady, onReady,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  const onCanvasReadyRef = useRef(onCanvasReady);
  const onReadyRef = useRef(onReady);
  useEffect(() => { onCanvasReadyRef.current = onCanvasReady; }, [onCanvasReady]);
  useEffect(() => { onReadyRef.current = onReady; }, [onReady]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 9 / 16, 0.05, 80);
    camera.position.set(0, 0.72, 5.4);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    onCanvasReadyRef.current?.(canvas);
    let captureKey = '';

    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xfff7ee, 2.35);
    keyLight.position.set(2.6, 5.2, 3.4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 0.2;
    keyLight.shadow.camera.far = 18;
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);
    const fill = new THREE.DirectionalLight(0xd5dbe8, 0.85);
    fill.position.set(-3.2, 2.2, 2.4);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 1.15);
    rim.position.set(-1.2, 3.4, -4.2);
    scene.add(rim);

    let floorTex = makeFloorTexture((lookRef.current ?? STAGE_LOOKS[0]).floor);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, depthWrite: false });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 80), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    scene.add(floor);

    const deckMat = new THREE.MeshStandardMaterial({ color: 0x2c2c31, roughness: 1, metalness: 0 });
    const deck = new THREE.Mesh(new THREE.CircleGeometry(1.25, 72), deckMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = 0;
    deck.receiveShadow = true;
    scene.add(deck);

    const pivot = new THREE.Group();
    scene.add(pivot);

    const cache = new Map<string, THREE.Group>();
    const inflight = new Map<string, Promise<THREE.Group>>();
    let layoutGen = 0;
    let appliedKey = '';
    let dead = false;

    const camPos = new THREE.Vector3(0, 0.72, 5.4);
    const camLook = new THREE.Vector3(0, 0.66, 0);
    const lookTarget = new THREE.Vector3();
    const goalPos = new THREE.Vector3(0, 0.72, 5.4);
    const goalLook = new THREE.Vector3(0, 0.66, 0);
    let frameCamY = 0.72;
    let frameCamZ = 5.4;
    let frameLookY = 0.66;
    let framePull = 0.18;

    async function getModel(url: string): Promise<THREE.Group> {
      const cached = cache.get(url);
      if (cached) return cached;
      let pending = inflight.get(url);
      if (!pending) {
        pending = loadGltf(url).then((group) => {
          cache.set(url, group);
          inflight.delete(url);
          return group;
        });
        inflight.set(url, pending);
      }
      return pending;
    }

    async function preloadAll() {
      const urls = urlsRef.current.filter((u): u is string => !!u);
      await Promise.all(urls.map((url) => getModel(url).catch(() => undefined)));
    }
    void preloadAll();

    async function layout() {
      const phase = phaseRef.current;
      const index = indexRef.current;
      const urls = urlsRef.current;
      const facing = facingRef.current;
      const lookKind = lookRef.current?.kind ?? 'studio';
      const layoutKey = `${phase}:${index}:${lookKind}:${urls.join('|')}:${facing.join(',')}`;
      if (layoutKey === appliedKey) return;
      const gen = ++layoutGen;

      const wanted = (phase === 'group' ? urls : [urls[index] ?? null]).filter((u): u is string => !!u);
      const missing = wanted.filter((url) => !cache.has(url));
      if (missing.length) onReadyRef.current?.(false);
      try {
        await Promise.all(wanted.map((url) => getModel(url)));
      } catch (err) {
        console.error(err);
        if (!dead) setFailed(true);
        onReadyRef.current?.(true);
        return;
      }
      if (dead || gen !== layoutGen) return;

      /** Build the next stage off-screen, then swap in one frame so the old model stays until ready. */
      const next = new THREE.Group();
      const outdoor = lookRef.current?.kind === 'outdoor';
      if (phase === 'group') {
        const placed = urls
          .map((url, i) => ({ source: url ? cache.get(url) : undefined, facing: facing[i] ?? 0, i }))
          .filter((row): row is { source: THREE.Group; facing: number; i: number } => !!row.source);
        const sources = placed.map((row) => row.source);
        const n = Math.max(sources.length, 1);
        const recipe = groupRecipe(n);
        const sizes = sources.map((source) => measureModel(source));
        const angles = groupAngles(n);

        // Fit the ring into the portrait half-width so figures stay inside 9:16.
        let height = recipe.height;
        let footprints = sizes.map((size) => size.footprint * (height / size.height));
        let radius = ringRadius(footprints, recipe.gap);
        let extent = Math.max(0.55, ...footprints.map((foot) => radius + foot));
        const fit = Math.min(1, recipe.halfWidth / Math.max(extent, 0.001));
        if (fit < 0.999) {
          height *= fit;
          footprints = sizes.map((size) => size.footprint * (height / size.height));
          radius = ringRadius(footprints, recipe.gap * fit);
          extent = Math.max(0.55, ...footprints.map((foot) => radius + foot));
        }

        // Flatten Z so spin never swings a figure into the lens on a 9:16 crop.
        const radiusX = radius;
        const radiusZ = n <= 2 ? 0 : radius * (n === 3 ? 0.42 : n === 4 ? 0.48 : 0.52);
        placed.forEach((row, i) => {
          next.add(placeModel(
            row.source,
            height,
            Math.cos(angles[i]) * radiusX,
            Math.sin(angles[i]) * radiusZ,
            row.facing,
          ));
        });

        const deckPad = outdoor ? 0.42 : 0.32;
        const spanX = Math.max(0.55, ...footprints.map((foot, i) => Math.abs(Math.cos(angles[i]) * radiusX) + foot));
        const spanZ = Math.max(0.4, ...footprints.map((foot, i) => Math.abs(Math.sin(angles[i]) * radiusZ) + foot));
        extent = Math.max(spanX, spanZ);
        deck.scale.setScalar((extent + deckPad) / 1.25);

        // Keep full figures on screen: room under the feet, space under the card.
        const grow = Math.max(0, spanX - 0.95);
        frameCamY = recipe.camY + grow * 0.18;
        frameCamZ = recipe.camZ + grow * 0.55 + spanZ * 0.35;
        frameLookY = Math.min(recipe.lookY, height * 0.42);
        framePull = n <= 1 ? 0.18 : 0.2;
        keyLight.shadow.camera.left = -(extent + 1.2);
        keyLight.shadow.camera.right = extent + 1.2;
        keyLight.shadow.camera.top = extent + 1.2;
        keyLight.shadow.camera.bottom = -(extent + 1.2);
        keyLight.shadow.camera.updateProjectionMatrix();
      } else {
        const url = urls[index] ?? null;
        const source = url ? cache.get(url) : undefined;
        if (source) {
          const size = measureModel(source);
          // Keep tall/wide solos framed: slightly shorter if the figure is very wide.
          const wide = size.footprint / size.height;
          const soloHeight = wide > 0.55 ? 1.12 : 1.22;
          next.add(placeModel(source, soloHeight, 0, 0, facing[index] ?? 0));
          const ground = size.footprint * (soloHeight / size.height);
          deck.scale.setScalar(outdoor ? Math.max(1.35, (ground + 0.55) / 1.25) : Math.max(1, (ground + 0.45) / 1.25));
        } else {
          deck.scale.setScalar(outdoor ? 1.35 : 1);
        }
        frameCamY = 0.72;
        frameCamZ = 5.4;
        frameLookY = 0.66;
        framePull = 0.18;
        keyLight.shadow.camera.left = -4;
        keyLight.shadow.camera.right = 4;
        keyLight.shadow.camera.top = 4;
        keyLight.shadow.camera.bottom = -4;
        keyLight.shadow.camera.updateProjectionMatrix();
      }

      clearGroup(pivot);
      while (next.children.length) pivot.add(next.children[0]);
      pivot.visible = true;
      pivot.scale.setScalar(1);
      pivot.rotation.y = spinRef.current;
      // Snap framing on layout so scrubbing to group/solo does not lag into a clipped crop.
      if (!captureSizeRef?.current) {
        camPos.set(0, frameCamY, frameCamZ);
        camLook.set(0, frameLookY, 0);
      }
      appliedKey = layoutKey;
      setFailed(false);
      onReadyRef.current?.(true);
    }

    const fitRenderer = () => {
      const capture = captureSizeRef?.current ?? null;
      if (capture && capture.w > 1 && capture.h > 1) {
        const key = `${capture.w}x${capture.h}`;
        if (key !== captureKey) {
          captureKey = key;
          renderer.setPixelRatio(1);
          renderer.setSize(capture.w, capture.h, false);
          camera.aspect = capture.w / capture.h;
          camera.updateProjectionMatrix();
        }
        return;
      }
      if (captureKey) {
        captureKey = '';
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      }
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w < 2 || h < 2) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = new ResizeObserver(() => {
      if (captureSizeRef?.current) return;
      fitRenderer();
    });
    ro.observe(container);

    let painted = '';
    const applyLook = () => {
      const look = lookRef.current ?? STAGE_LOOKS[0];
      if (look.id === painted) return;
      painted = look.id;
      const next = makeFloorTexture(look.floor);
      floorMat.map = next;
      floorMat.needsUpdate = true;
      floorTex.dispose();
      floorTex = next;
      deckMat.color.set(look.deck);
      floor.scale.setScalar(look.kind === 'outdoor' ? 2.8 : 1);
      ambient.intensity = look.ambient;
      keyLight.intensity = look.key;
      keyLight.color.set(look.keyColor);
      rim.color.set(look.rim);
    };
    applyLook();

    let raf = 0;
    const animate = () => {
      fitRenderer();
      applyLook();
      const phase = phaseRef.current;
      // Framing comes from the last layout: count + model footprints.
      goalPos.set(0, frameCamY, frameCamZ);
      goalLook.set(0, frameLookY, 0);
      goalPos.z -= (spinRef.current / (Math.PI * 2)) * framePull;

      const capturing = Boolean(captureSizeRef?.current);
      // Snap framing while exporting so the 4K reel matches the composed shot.
      const ease = capturing ? 1 : 0.06;
      camPos.lerp(goalPos, ease);
      camLook.lerp(goalLook, ease);
      camera.position.copy(camPos);
      lookTarget.copy(camLook);
      camera.lookAt(lookTarget);

      pivot.rotation.y = spinRef.current;
      pivot.visible = phase !== 'outro';
      deck.visible = phase !== 'outro';
      floor.visible = phase !== 'outro';

      if (phase !== 'outro') {
        const layoutKey = `${phase}:${indexRef.current}:${lookRef.current?.kind ?? 'studio'}:${urlsRef.current.join('|')}:${facingRef.current.join(',')}`;
        if (layoutKey !== appliedKey) void layout();
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      onCanvasReadyRef.current?.(null);
      floor.geometry.dispose();
      floorMat.dispose();
      floorTex.dispose();
      deck.geometry.dispose();
      deckMat.dispose();
      cache.forEach((group) => {
        group.traverse((child) => {
          const mesh = child as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m?.dispose());
        });
      });
      renderer.dispose();
    };
  }, [phaseRef, indexRef, spinRef, modelOpacityRef, urlsRef, facingRef, lookRef, captureSizeRef]);

  return (
    <div ref={containerRef} className="absolute inset-0">
      <canvas ref={canvasRef} className="block w-full h-full" />
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center px-8 text-center">
          <p className="text-xs font-medium text-white/70">One of the models could not be loaded. Replace that GLB and play again.</p>
        </div>
      )}
    </div>
  );
};
