import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { STAGE_LOOKS, type StageLook } from './looks';
import type { PhaseKind } from './timeline';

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

function placeModel(source: THREE.Object3D, height: number, x: number, z: number): THREE.Group {
  const clone = source.clone(true);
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
  holder.rotation.y = Math.atan2(x, z) * 0.15;
  return holder;
}

function disposePlaced(group: THREE.Object3D) {
  group.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
  });
}

export const ShowcaseScene: React.FC<Props> = ({
  phaseRef, indexRef, spinRef, modelOpacityRef, urlsRef, lookRef, captureSizeRef, onCanvasReady, onReady,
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
    const key = new THREE.DirectionalLight(0xfff7ee, 2.35);
    key.position.set(2.6, 5.2, 3.4);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.2;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0004;
    scene.add(key);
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
    const goalPos = new THREE.Vector3();
    const goalLook = new THREE.Vector3();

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
      const key = `${phase}:${index}:${urls.join('|')}`;
      if (key === appliedKey) return;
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
        const radius = 0.78;
        urls.forEach((url, i) => {
          if (!url) return;
          const source = cache.get(url);
          if (!source) return;
          const angle = (i / Math.max(urls.length, 1)) * Math.PI * 2 - Math.PI / 2;
          next.add(placeModel(source, 0.92, Math.cos(angle) * radius, Math.sin(angle) * radius));
        });
        deck.scale.setScalar(outdoor ? 2.05 : 1.7);
      } else {
        const url = urls[index] ?? null;
        const source = url ? cache.get(url) : undefined;
        if (source) next.add(placeModel(source, 1.22, 0, 0));
        deck.scale.setScalar(outdoor ? 1.35 : 1);
      }

      while (pivot.children.length) {
        const child = pivot.children[0];
        pivot.remove(child);
        disposePlaced(child);
      }
      while (next.children.length) pivot.add(next.children[0]);
      pivot.visible = true;
      pivot.scale.setScalar(1);
      pivot.rotation.y = spinRef.current;
      appliedKey = key;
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
      key.intensity = look.key;
      key.color.set(look.keyColor);
      rim.color.set(look.rim);
    };
    applyLook();

    let raf = 0;
    const animate = () => {
      fitRenderer();
      applyLook();
      const phase = phaseRef.current;
      const grouped = phase === 'group';
      // Centered portrait framing. The figure is fully on screen, under the
      // reference card, with even space at the sides for a phone.
      goalPos.set(0, grouped ? 1.55 : 0.72, grouped ? 6.1 : 5.4);
      goalLook.set(0, grouped ? 0.4 : 0.66, 0);
      goalPos.z -= (spinRef.current / (Math.PI * 2)) * (grouped ? 0.22 : 0.18);

      const capturing = Boolean(captureSizeRef?.current);
      const ease = capturing ? 0.12 : 0.06;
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
        const layoutKey = `${phase}:${indexRef.current}:${urlsRef.current.join('|')}`;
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
  }, [phaseRef, indexRef, spinRef, modelOpacityRef, urlsRef, lookRef, captureSizeRef]);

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
