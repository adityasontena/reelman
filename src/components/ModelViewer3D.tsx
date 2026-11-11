import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

function disposeHierarchy(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        for (const key of Object.keys(m)) {
          const val = (m as any)[key];
          if (val && typeof val.dispose === 'function') {
            val.dispose();
          }
        }
        m.dispose();
      });
    }
  });
}

interface Props {
  modelUrl: string | null;
  autoRotate: boolean;
  rotationSpeed: number;
  rotationDirection: 1 | -1;
  wireframe: boolean;
  lightingIntensity: number;
  showShadow: boolean;
  show3dGrid?: boolean;
  modelScale: number;
  modelElevation: number;
  keyColor?: string;
  isDark: boolean;
  isRecording?: boolean;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  className?: string;
}

export const ModelViewer3D: React.FC<Props> = ({
  modelUrl, autoRotate, rotationSpeed, rotationDirection,
  wireframe, lightingIntensity, showShadow, show3dGrid = true, modelScale,
  modelElevation, keyColor = '#fff7ee', isDark, isRecording = false, onCanvasReady, className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef    = useRef<HTMLCanvasElement>(null);
  const sceneRef     = useRef<THREE.Scene | null>(null);
  const cameraRef    = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef  = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef  = useRef<OrbitControls | null>(null);
  const pivotRef     = useRef<THREE.Group | null>(null);
  const modelRef     = useRef<THREE.Object3D | null>(null);
  const rafRef       = useRef<number | null>(null);
  const baseDimRef   = useRef<number>(1.0);

  const autoRotateRef       = useRef(autoRotate);
  const rotSpeedRef         = useRef(rotationSpeed);
  const rotDirRef           = useRef(rotationDirection);

  const [loading, setLoading]   = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError]       = useState<string | null>(null);

  // Sync refs so animation loop always reads latest values
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);
  useEffect(() => { rotSpeedRef.current   = rotationSpeed; }, [rotationSpeed]);
  useEffect(() => { rotDirRef.current     = rotationDirection; }, [rotationDirection]);

  // ── Boost resolution when recording for razor-sharp 4K ───
  useEffect(() => {
    const renderer  = rendererRef.current;
    const container = containerRef.current;
    if (!renderer || !container) return;
    const dpr = isRecording
      ? Math.max(window.devicePixelRatio * 2, 3)
      : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
  }, [isRecording]);

  // ── Init Three.js scene ──────────────────────────────────
  useEffect(() => {
    const container = containerRef.current;
    const canvas    = canvasRef.current;
    if (!container || !canvas) return;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(36, container.clientWidth / container.clientHeight, 0.05, 500);
    camera.position.set(0, 0.38, 2.55);
    cameraRef.current = camera;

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
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type    = THREE.PCFShadowMap;
    rendererRef.current = renderer;

    onCanvasReady?.(canvas);

    // Pivot for rotation
    const pivot = new THREE.Group();
    scene.add(pivot);
    pivotRef.current = pivot;

    // ── Lighting ───────────────────────────────────────
    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    ambient.name = 'ambient';
    scene.add(ambient);

    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(3, 4, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.near = 0.1;
    key.shadow.camera.far  = 20;
    key.shadow.bias = -0.0001;
    key.name = 'key';
    scene.add(key);

    const fill = new THREE.DirectionalLight(0x94a3b8, 1.0);
    fill.position.set(-3, 2, 1.5);
    fill.name = 'fill';
    scene.add(fill);

    const rim = new THREE.DirectionalLight(0x0ea5e9, 1.4);
    rim.position.set(0.5, 3.5, -4);
    rim.name = 'rim';
    scene.add(rim);

    // Ground shadow plane
    const shadowGeo = new THREE.PlaneGeometry(8, 8);
    const shadowMat = new THREE.ShadowMaterial({ opacity: 0.25, transparent: true });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.89;
    shadowPlane.receiveShadow = true;
    shadowPlane.name = 'shadowPlane';
    scene.add(shadowPlane);

    // ── 3D Grid Floor Helper ──────────────────────────
    const gridHelper = new THREE.GridHelper(
      4.8,
      16,
      isDark ? 0x64748b : 0x94a3b8,
      isDark ? 0x1e293b : 0xe2e8f0
    );
    gridHelper.position.y = -0.885;
    gridHelper.name = 'gridHelper';
    gridHelper.visible = show3dGrid;
    if (gridHelper.material instanceof THREE.Material) {
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = isDark ? 0.35 : 0.45;
    }
    scene.add(gridHelper);

    // ── Orbit Controls ───────────────────────────────
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.12, 0);
    camera.lookAt(controls.target);
    controls.enableDamping  = true;
    controls.dampingFactor  = 0.06;
    controls.enablePan      = false;
    controls.minDistance    = 1.0;
    controls.maxDistance    = 7.0;
    controls.maxPolarAngle  = Math.PI / 2 + 0.12;
    controlsRef.current = controls;

    // ── Resize Observer ──────────────────────────────
    const ro = new ResizeObserver(() => {
      if (!container || !renderer || !camera) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    // ── Animation Loop ────────────────────────────────
    let last = performance.now();
    const animate = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      controls.update();
      if (pivotRef.current && autoRotateRef.current) {
        const rps = (2 * Math.PI) / (10 / Math.max(rotSpeedRef.current, 0.1));
        pivotRef.current.rotation.y += rps * dt * rotDirRef.current;
      }
      renderer.render(scene, camera);
      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    return () => {
      ro.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      controls.dispose();
      if (modelRef.current) disposeHierarchy(modelRef.current);
      const sp = scene.getObjectByName('shadowPlane') as THREE.Mesh | undefined;
      if (sp) { sp.geometry.dispose(); (sp.material as THREE.Material).dispose(); }
      const gh = scene.getObjectByName('gridHelper') as THREE.GridHelper | undefined;
      if (gh) { gh.geometry.dispose(); (gh.material as THREE.Material).dispose(); }
      renderer.dispose();
      scene.clear();
    };
  }, []);

  // ── Background & Grid color driven by isDark & show3dGrid ───
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const oldGrid = scene.getObjectByName('gridHelper') as THREE.GridHelper | undefined;
    if (oldGrid) {
      scene.remove(oldGrid);
      oldGrid.geometry.dispose();
      if (oldGrid.material instanceof THREE.Material) oldGrid.material.dispose();
    }

    const gridHelper = new THREE.GridHelper(
      4.8,
      16,
      isDark ? 0x64748b : 0x94a3b8,
      isDark ? 0x1e293b : 0xe2e8f0
    );
    gridHelper.position.y = -0.885;
    gridHelper.name = 'gridHelper';
    gridHelper.visible = show3dGrid;
    if (gridHelper.material instanceof THREE.Material) {
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = isDark ? 0.35 : 0.45;
    }
    scene.add(gridHelper);
  }, [isDark, show3dGrid]);

  // ── Light intensities ────────────────────────────────────
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    const amb  = scene.getObjectByName('ambient') as THREE.AmbientLight | undefined;
    const key  = scene.getObjectByName('key')     as THREE.DirectionalLight | undefined;
    const fill = scene.getObjectByName('fill')    as THREE.DirectionalLight | undefined;
    const rim  = scene.getObjectByName('rim')     as THREE.DirectionalLight | undefined;
    const sp   = scene.getObjectByName('shadowPlane') as THREE.Mesh | undefined;

    if (amb)  amb.intensity  = 0.9  * lightingIntensity;
    if (key) {
      key.intensity = 2.0 * lightingIntensity;
      key.color.set(keyColor);
    }
    if (fill) fill.intensity = 1.0  * lightingIntensity;
    if (rim)  rim.intensity  = 1.4  * lightingIntensity;
    if (sp)   sp.visible     = showShadow;
  }, [lightingIntensity, showShadow, keyColor]);

  // ── Load model ───────────────────────────────────────────
  useEffect(() => {
    if (!modelUrl) return;
    const pivot = pivotRef.current;
    if (!pivot) return;

    setLoading(true); setError(null); setProgress(0);

    // Remove previous model and dispose resources
    if (modelRef.current) {
      pivot.remove(modelRef.current);
      disposeHierarchy(modelRef.current);
      modelRef.current = null;
    }

    new GLTFLoader().load(
      modelUrl,
      (gltf) => {
        const model = gltf.scene;
        modelRef.current = model;

        const box    = new THREE.Box3().setFromObject(model);
        const size   = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        model.position.sub(center);
        model.position.y += size.y * 0.5;

        const maxDim = Math.max(size.x, size.y, size.z);
        baseDimRef.current = Math.max(maxDim, 0.001);
        const ns = (1.7 / baseDimRef.current) * modelScale;
        pivot.scale.setScalar(ns);
        pivot.position.y = -0.75 + modelElevation;

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow    = true;
            mesh.receiveShadow = true;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              if ('wireframe' in m) (m as any).wireframe = wireframe;
              m.needsUpdate = true;
            });
          }
        });

        pivot.add(model);
        setLoading(false);
      },
      (xhr) => {
        if (xhr.total > 0) setProgress(Math.round((xhr.loaded / xhr.total) * 100));
      },
      (err) => {
        console.error(err);
        setError('Failed to load model. Please check the GLB file.');
        setLoading(false);
      }
    );
  }, [modelUrl]);

  // ── Wireframe toggle ─────────────────────────────────────
  useEffect(() => {
    if (!modelRef.current) return;
    modelRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if ('wireframe' in m) { (m as any).wireframe = wireframe; m.needsUpdate = true; }
        });
      }
    });
  }, [wireframe]);

  // ── Scale / elevation ────────────────────────────────────
  useEffect(() => {
    const pivot = pivotRef.current;
    if (!pivot || !modelRef.current) return;
    const ns = (1.7 / baseDimRef.current) * modelScale;
    pivot.scale.setScalar(ns);
    pivot.position.y = -0.75 + modelElevation;
  }, [modelScale, modelElevation]);

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-grab active:cursor-grabbing"
      />

      {/* Loading overlay */}
      {loading && (
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
          style={{ background: isDark ? 'rgba(16,17,21,0.7)' : 'rgba(248,250,252,0.7)', backdropFilter: 'blur(8px)' }}>
          <div className="w-8 h-8 rounded-full border-2 border-neutral-500/30 border-t-neutral-800 dark:border-t-white anim-spin mb-3" />
          <span className="text-xs font-semibold tracking-wider uppercase text-neutral-700 dark:text-neutral-300">
            Loading 3D{progress > 0 ? ` · ${progress}%` : '...'}
          </span>
        </div>
      )}

      {/* Error overlay */}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
          <span className="text-sm font-semibold text-rose-500 mb-1">{error}</span>
          <span className="text-xs text-neutral-500">Upload a valid .glb / .gltf file</span>
        </div>
      )}
    </div>
  );
};
