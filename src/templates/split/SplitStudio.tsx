'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { useStudioTheme } from '@/studio/StudioTheme';
import type { StudioControls } from '@/studio/StudioFrame';
import { ReelCanvas } from './components/ReelCanvas';
import { SplitChrome } from './components/ControlToolbar';
import { DEFAULT_SETTINGS, type ReelSettings } from './settings';
import { startCompositeRecording } from './videoRecorder';

export function SplitStudio({ isDark, isCleanMode, onExitCleanMode, showToast }: StudioControls) {
  const { split, toggleTheme } = useStudioTheme();
  const {
    imageUrl, setImageUrl, imageFileName, setImageFileName,
    modelUrl, setModelUrl, modelFileName, setModelFileName,
    settings, setSettings, prevUrlsRef,
  } = split;
  const [isDragging,  setIsDragging]  = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recSecs,     setRecSecs]     = useState<number | null>(null);

  /* ── Refs ───────────────────────────────────────────── */
  const reelRef        = useRef<HTMLDivElement>(null);
  const threeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageElRef     = useRef<HTMLImageElement | null>(null);

  /* ── Pre-load demo image for compositor ─────────────── */
  useEffect(() => {
    const img = new Image();
    img.onload = () => { imageElRef.current = img; };
    img.src = imageUrl ?? '/demo/sample-image.jpg';
    return () => { img.onload = null; };
  }, [imageUrl]);

  /* ── File handlers ───────────────────────────────────── */
  const handleImageSelected = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) { showToast('Select a PNG / JPG / WEBP image'); return; }
    const url = URL.createObjectURL(file);
    prevUrlsRef.current.push(url);
    setImageUrl(url);
    setImageFileName(file.name);
    showToast(`Image loaded: ${file.name}`);
  }, [prevUrlsRef, setImageFileName, setImageUrl, showToast]);

  const handleModelSelected = useCallback((file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext !== 'glb' && ext !== 'gltf') { showToast('Select a .glb or .gltf model'); return; }
    const url = URL.createObjectURL(file);
    prevUrlsRef.current.push(url);
    setModelUrl(url);
    setModelFileName(file.name);
    showToast(`3D model loaded: ${file.name}`);
  }, [prevUrlsRef, setModelFileName, setModelUrl, showToast]);

  /* ── Reset ───────────────────────────────────────────── */
  const handleReset = useCallback(() => {
    prevUrlsRef.current.forEach(u => URL.revokeObjectURL(u));
    prevUrlsRef.current = [];
    setImageUrl('/demo/sample-image.jpg');
    setImageFileName('sample-image.jpg');
    setModelUrl('/demo/sample-model.glb');
    setModelFileName('sample-model.glb');
    setSettings(DEFAULT_SETTINGS);
    showToast('Reset to demo assets');
  }, [prevUrlsRef, setImageFileName, setImageUrl, setModelFileName, setModelUrl, setSettings, showToast]);

  /* ── Settings updater ────────────────────────────────── */
  const handleUpdate = useCallback((p: Partial<ReelSettings>) => {
    setSettings(prev => ({ ...prev, ...p }));
  }, [setSettings]);

  /* ── Keyboard shortcuts ──────────────────────────────── */
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setSettings(p => ({ ...p, autoRotate: !p.autoRotate }));
      }
    };
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [setSettings]);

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
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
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

      {!isCleanMode && (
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
      {isCleanMode && (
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
              onClick={() => onExitCleanMode()}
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
              onClick={toggleTheme}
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
}
