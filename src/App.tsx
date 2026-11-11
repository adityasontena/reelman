import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ReelCanvas }     from './components/ReelCanvas';
import { SplitChrome } from './components/ControlToolbar';
import { DEFAULT_SETTINGS, type ReelSettings } from './types';
import { startCompositeRecording }  from './lib/videoRecorder';
import { ShowcaseStudio } from './templates/showcase';
import { PosterStudio } from './templates/poster/PosterStudio';

/* ══════════════════════════════════════════════════════════
   App — Hydrilla AI 3D Reel Studio
══════════════════════════════════════════════════════════ */
export const App: React.FC = () => {
  /* ── Assets ─────────────────────────────────────────── */
  const [imageUrl,      setImageUrl]      = useState<string | null>('/demo/sample-image.jpg');
  const [imageFileName, setImageFileName] = useState<string | null>('sample-image.jpg');
  const [modelUrl,      setModelUrl]      = useState<string | null>('/demo/sample-model.glb');
  const [modelFileName, setModelFileName] = useState<string | null>('sample-model.glb');

  /* ── Settings ───────────────────────────────────────── */
  const [settings,  setSettings]  = useState<ReelSettings>(DEFAULT_SETTINGS);
  const isDark = settings.appTheme === 'dark';

  /* ── UI states ──────────────────────────────────────── */
  const [studio, setStudio] = useState<'split' | 'showcase' | 'poster'>('showcase');
  const [isCleanMode, setIsCleanMode] = useState(false);
  const [isDragging,  setIsDragging]  = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recSecs,     setRecSecs]     = useState<number | null>(null);
  const [toast,       setToast]       = useState<string | null>(null);

  /* ── Refs ───────────────────────────────────────────── */
  const reelRef        = useRef<HTMLDivElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageElRef     = useRef<HTMLImageElement | null>(null);
  const prevUrlsRef    = useRef<string[]>([]);

  /* ── Apply dark class to <html> ──────────────────────── */
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  /* ── Pre-load demo image for compositor ─────────────── */
  useEffect(() => {
    const img = new Image();
    img.onload = () => { imageElRef.current = img; };
    img.src = '/demo/sample-image.jpg';
    return () => {
      // Revoke any created object URLs on unmount
      prevUrlsRef.current.forEach(u => URL.revokeObjectURL(u));
    };
  }, []);

  /* ── Toast ───────────────────────────────────────────── */
  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  }, []);

  /* ── File handlers ───────────────────────────────────── */
  const handleImageSelected = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { showToast('Select a PNG / JPG / WEBP image'); return; }
    const url = URL.createObjectURL(file);
    prevUrlsRef.current.push(url);
    setImageUrl(url);
    setImageFileName(file.name);
    const img = new Image();
    img.onload = () => { imageElRef.current = img; };
    img.src = url;
    showToast(`Image loaded: ${file.name}`);
  }, [showToast]);

  const handleModelSelected = useCallback((file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'glb' && ext !== 'gltf') { showToast('Select a .glb or .gltf model'); return; }
    const url = URL.createObjectURL(file);
    prevUrlsRef.current.push(url);
    setModelUrl(url);
    setModelFileName(file.name);
    showToast(`3D model loaded: ${file.name}`);
  }, [showToast]);

  /* ── Reset ───────────────────────────────────────────── */
  const handleReset = useCallback(() => {
    prevUrlsRef.current.forEach(u => URL.revokeObjectURL(u));
    prevUrlsRef.current = [];
    setImageUrl('/demo/sample-image.jpg');
    setImageFileName('sample-image.jpg');
    setModelUrl('/demo/sample-model.glb');
    setModelFileName('sample-model.glb');
    setSettings(DEFAULT_SETTINGS);
    const img = new Image();
    img.onload = () => { imageElRef.current = img; };
    img.src = '/demo/sample-image.jpg';
    showToast('Reset to demo assets');
  }, [showToast]);

  /* ── Settings updater ────────────────────────────────── */
  const handleUpdate = useCallback((p: Partial<ReelSettings>) => {
    setSettings(prev => ({ ...prev, ...p }));
  }, []);

  const handleToggleTheme = useCallback(() => {
    setSettings(prev => ({ ...prev, appTheme: prev.appTheme === 'dark' ? 'light' : 'dark' }));
  }, []);

  /* ── Keyboard shortcuts ──────────────────────────────── */
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H')  setIsCleanMode(p => !p);
      if (e.key === 'Escape')               setIsCleanMode(false);
      if (e.code === 'Space' && studio === 'split') {
        e.preventDefault();
        setSettings(p => ({ ...p, autoRotate: !p.autoRotate }));
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [studio]);

  /* ── Drag & drop ─────────────────────────────────────── */
  const onDragOver  = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true);  };
  const onDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
  const onDrop      = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    for (const f of Array.from(e.dataTransfer.files)) {
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (ext === 'glb' || ext === 'gltf')  handleModelSelected(f);
      else if (f.type.startsWith('image/')) handleImageSelected(f);
    }
  };

  /* ── Recording (captures BOTH columns as one video) ─── */
  const handleRecord = useCallback(async () => {
    if (!reelRef.current || !threeCanvasRef.current) {
      showToast('Not ready — please wait a moment'); return;
    }
    setIsRecording(true);
    // Wait for the recording render pass to apply the high-resolution
    // Three.js pixel ratio before the compositor captures its first frame.
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    const dur = Math.round(10 / Math.max(settings.rotationSpeed, 0.5));
    await startCompositeRecording({
      reelEl:         reelRef.current,
      threeCanvas:    threeCanvasRef.current,
      imageEl:        imageElRef.current,
      isDark,
      bgTheme:        settings.bgTheme,
      durationSeconds: dur,
      leftLabel:      settings.leftLabel,
      rightLabel:     settings.rightLabel,
      showLabels:     settings.showLabels,
      imageFit:       settings.imageFit,
      subtitle:       settings.headerSubtitle,
      aspectRatio:    settings.aspectRatio,
      showGrid:       settings.showGrid,
      fps: 60,
      onProgress: (r) => setRecSecs(r),
      onComplete: () => { setIsRecording(false); setRecSecs(null); showToast('Video recorded and downloaded!'); },
      onError:    (err) => { setIsRecording(false); setRecSecs(null); showToast(`Error: ${err.message}`); },
    });
  }, [settings, isDark, showToast]);

  /* ═══════════════════════════════════════════════════════
     RENDER
  ═══════════════════════════════════════════════════════ */
  return (
    <div
      className="relative w-screen h-screen overflow-hidden flex flex-col bg-neutral-100 dark:bg-[#090a0d] text-neutral-900 dark:text-neutral-100 font-sans"
      onDragOver={studio === 'split' ? onDragOver : undefined}
      onDragLeave={studio === 'split' ? onDragLeave : undefined}
      onDrop={studio === 'split' ? onDrop : undefined}
    >
      {/* ── Drag overlay ──────────────────────────────── */}
      {isDragging && (
        <div
          className="fixed inset-4 z-50 rounded-3xl flex flex-col items-center justify-center gap-3 bg-neutral-900/80 dark:bg-black/80 backdrop-blur-md border-2 border-dashed border-neutral-400"
        >
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="1.5" className="text-white">
            <polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" />
            <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
          </svg>
          <p className="font-semibold text-sm text-white">Drop image or .glb here</p>
        </div>
      )}

      {/* ── Toast ─────────────────────────────────────── */}
      {toast && (
        <div
          className="fixed top-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold shadow-xl border border-neutral-800 bg-neutral-900 text-white"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-400">
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{toast}</span>
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          NORMAL MODE
      ══════════════════════════════════════════════════ */}
      {!isCleanMode && (
          <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-neutral-200 bg-white px-5 dark:border-neutral-800 dark:bg-[#0c0d12]">
            <div className="flex min-w-0 items-center gap-2.5">
              <img
                src="/logo/hyd01-mark.png"
                alt=""
                className="h-7 w-7 shrink-0 object-contain"
                style={{ filter: isDark ? 'invert(1)' : 'none' }}
              />
              <img
                src={isDark ? '/logo/hydsvg.svg' : '/logo/hydsvgblack.svg'}
                alt="Hydrilla"
                className="hidden h-5 w-auto shrink-0 object-contain sm:block"
                style={{ maxWidth: 96 }}
              />
            </div>

            <nav aria-label="Studio" className="flex items-center gap-1">
              {([['showcase', 'Showcase'], ['split', 'Split'], ['poster', 'Poster']] as const).map(([id, label]) => {
                const selected = studio === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setStudio(id)}
                    className={`h-9 rounded-lg px-3.5 text-[14px] font-medium ${
                      selected
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                        : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setIsCleanMode(true)}
                title="Preview only"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
              <button
                type="button"
                onClick={handleToggleTheme}
                title={isDark ? 'Light theme' : 'Dark theme'}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
              >
                {isDark
                  ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="5" /><line x1="12" y1="1" x2="12" y2="3" /><line x1="12" y1="21" x2="12" y2="23" /><line x1="4.22" y1="4.22" x2="5.64" y2="5.64" /><line x1="18.36" y1="18.36" x2="19.78" y2="19.78" /><line x1="1" y1="12" x2="3" y2="12" /><line x1="21" y1="12" x2="23" y2="12" /><line x1="4.22" y1="19.78" x2="5.64" y2="18.36" /><line x1="18.36" y1="5.64" x2="19.78" y2="4.22" /></svg>
                  : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
                }
              </button>
            </div>
          </header>
      )}

      {studio === 'showcase' && (
        <ShowcaseStudio
          isDark={isDark}
          isCleanMode={isCleanMode}
          onExitCleanMode={() => setIsCleanMode(false)}
          showToast={showToast}
        />
      )}

      {studio === 'poster' && (
        <PosterStudio
          isDark={isDark}
          isCleanMode={isCleanMode}
          onExitCleanMode={() => setIsCleanMode(false)}
          showToast={showToast}
        />
      )}

      {!isCleanMode && studio === 'split' && (
        <SplitChrome
          settings={settings}
          onUpdate={handleUpdate}
          onImageSelected={handleImageSelected}
          onModelSelected={handleModelSelected}
          onReset={handleReset}
          imageFileName={imageFileName}
          imageUrl={imageUrl}
          modelFileName={modelFileName}
          isDark={isDark}
          isRecording={isRecording}
          recSecs={recSecs}
          onRecord={handleRecord}
        >
          <ReelCanvas
            ref={reelRef}
            imageUrl={imageUrl}
            imageEl={imageElRef.current}
            modelUrl={modelUrl}
            settings={settings}
            isDark={isDark}
            isRecording={isRecording}
            on3DCanvas={(c) => { threeCanvasRef.current = c; }}
          />
        </SplitChrome>
      )}

      {/* ══════════════════════════════════════════════════
          CLEAN MODE — No Top Collisions! All controls
          cleanly positioned at the bottom-right dock!
      ══════════════════════════════════════════════════ */}
      {isCleanMode && studio === 'split' && (
        <>
          {/* Full-screen reel */}
          <main className="flex h-full w-full items-center justify-center p-6" style={{ containerType: 'size' }}>
            <ReelCanvas
              ref={reelRef}
              imageUrl={imageUrl}
              imageEl={imageElRef.current}
              modelUrl={modelUrl}
              settings={settings}
              isDark={isDark}
              isRecording={isRecording}
              on3DCanvas={(c) => { threeCanvasRef.current = c; }}
            />
          </main>

          {/* ── Unified Floating Dock (Bottom Right) ──────── */}
          {/* Exit button is right next to the record button! Logo at top is completely clear! */}
          <div className="fixed bottom-5 left-5 z-50 flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-neutral-800 dark:bg-[#12141a]/95">
            
            {/* 1. Exit Clean View Button */}
            <button
              onClick={() => setIsCleanMode(false)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 transition-colors"
              title="Exit Clean Mode (ESC or H)"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="6" x2="6" y2="18"/>
                <line x1="6" y1="6" x2="18" y2="18"/>
              </svg>
              <span>Exit Clean View</span>
              <kbd className="px-1 py-px rounded text-[9px] font-mono bg-neutral-200 dark:bg-neutral-800 text-neutral-500">ESC</kbd>
            </button>

            {/* 2. 3D Grid Toggle */}
            <button
              onClick={() => setSettings(p => ({ ...p, show3dGrid: !p.show3dGrid }))}
              className={`flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                settings.show3dGrid
                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              title="Toggle 3D Floor Grid"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="3" y1="15" x2="21" y2="15"/>
                <line x1="9" y1="3" x2="9" y2="21"/>
                <line x1="15" y1="3" x2="15" y2="21"/>
              </svg>
              <span>Grid</span>
            </button>

            {/* 3. Turntable Spin Pause/Play */}
            <button
              onClick={() => setSettings(p => ({ ...p, autoRotate: !p.autoRotate }))}
              className={`p-2 rounded-xl border transition-colors ${
                settings.autoRotate
                  ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
              title={settings.autoRotate ? 'Pause 3D rotation (Space)' : 'Resume 3D rotation (Space)'}
            >
              {settings.autoRotate
                ? <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                : <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              }
            </button>

            {/* 4. Theme Toggle */}
            <button
              onClick={handleToggleTheme}
              className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors"
              title="Toggle Light / Dark"
            >
              {isDark
                ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
              }
            </button>

            {/* 5. Professional Record Video Button */}
            <button
              onClick={handleRecord}
              disabled={isRecording}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all shadow-md"
              style={{
                background: isRecording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
                color: isRecording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
                border: isRecording ? '1px solid #be123c' : '1px solid transparent',
              }}
            >
              {isRecording ? (
                <>
                  <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
                  <span>Exporting {recSecs != null ? `${recSecs}s` : ''}</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>Export</span>
                </>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
};
