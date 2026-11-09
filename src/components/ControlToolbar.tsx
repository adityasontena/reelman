import React, { useRef, useState } from 'react';
import type { ReelSettings, BgTheme, AspectRatio } from '../types';

interface Props {
  settings:        ReelSettings;
  onUpdate:        (p: Partial<ReelSettings>) => void;
  onImageSelected: (f: File) => void;
  onModelSelected: (f: File) => void;
  onReset:         () => void;
  onToggleCleanMode: () => void;
  imageFileName:   string | null;
  modelFileName:   string | null;
  isDark:          boolean;
  onToggleTheme:   () => void;
  isRecording:     boolean;
  recSecs:         number | null;
  onRecord:        () => void;
}

function SliderRow({
  label, value, min, max, step, format, onChange,
}: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-medium text-neutral-500 dark:text-neutral-400">{label}</span>
        <span className="text-[10px] font-mono text-neutral-800 dark:text-neutral-200">{format(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(parseFloat(e.target.value))} />
    </div>
  );
}

export const ControlToolbar: React.FC<Props> = ({
  settings, onUpdate, onImageSelected, onModelSelected,
  onReset, onToggleCleanMode, imageFileName, modelFileName,
  isDark, onToggleTheme, isRecording, recSecs, onRecord,
}) => {
  const imgRef   = useRef<HTMLInputElement>(null);
  const mdlRef   = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<'upload' | 'scene' | 'model'>('upload');

  const tab_base: React.CSSProperties = {
    padding: '5px 12px',
    borderRadius: 8,
    fontSize: 11,
    fontWeight: 500,
    cursor: 'pointer',
    border: 'none',
    background: 'transparent',
    transition: 'all 0.15s ease',
  };

  return (
    <div
      className="w-full px-5 py-3 flex flex-col gap-3"
      style={{ maxHeight: 170 }}
    >
      <input ref={imgRef} type="file" className="hidden" accept="image/*"
        onChange={e => e.target.files?.[0] && onImageSelected(e.target.files[0])} />
      <input ref={mdlRef} type="file" className="hidden" accept=".glb,.gltf"
        onChange={e => e.target.files?.[0] && onModelSelected(e.target.files[0])} />

      {/* ── Row 1: Controls + Record ─────────────────── */}
      <div className="flex items-center justify-between gap-3">

        {/* Left: Aspect ratio + tab switcher */}
        <div className="flex items-center gap-2">
          {/* Aspect ratio pills */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/80"
          >
            {([['landscape','16:9'],['reel','9:16'],['square','1:1']] as const).map(([id, label]) => (
              <button key={id} onClick={() => onUpdate({ aspectRatio: id as AspectRatio })}
                style={{
                  ...tab_base,
                  padding: '4px 10px',
                  background: settings.aspectRatio === id ? (isDark ? '#27272a' : '#ffffff') : 'transparent',
                  color: settings.aspectRatio === id ? (isDark ? '#fafafa' : '#18181b') : (isDark ? '#a1a1aa' : '#71717a'),
                  boxShadow: settings.aspectRatio === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Tabs */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-100/80 dark:bg-neutral-900/80"
          >
            {([['upload','Upload'],['scene','Scene'],['model','3D Turntable']] as const).map(([id, label]) => (
              <button key={id} onClick={() => setTab(id as any)}
                style={{
                  ...tab_base,
                  padding: '4px 12px',
                  background: tab === id ? (isDark ? '#27272a' : '#ffffff') : 'transparent',
                  color: tab === id ? (isDark ? '#fafafa' : '#18181b') : (isDark ? '#a1a1aa' : '#71717a'),
                  boxShadow: tab === id ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Right: utility buttons + record */}
        <div className="flex items-center gap-2">
          {/* Reset */}
          <button onClick={onReset} title="Reset demo" className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.74"/>
            </svg>
          </button>

          {/* Theme */}
          <button onClick={onToggleTheme} title="Toggle theme" className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-600 dark:text-neutral-400 transition-colors">
            {isDark
              ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
              : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            }
          </button>

          {/* Clean mode button */}
          <button onClick={onToggleCleanMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 transition-colors"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
            </svg>
            Clean View
            <kbd className="px-1 py-px rounded text-[9px] font-mono bg-neutral-200 dark:bg-neutral-800 text-neutral-500">H</kbd>
          </button>

          {/* ── Record button: Professional High-Contrast ── */}
          <button onClick={onRecord} disabled={isRecording}
            className="flex items-center gap-2 px-4 py-1.5 rounded-lg text-[11px] font-semibold transition-all shadow-sm"
            style={{
              background: isRecording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
              color: isRecording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
              border: isRecording ? '1px solid #be123c' : '1px solid transparent',
            }}
          >
            {isRecording
              ? <>
                  <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                  <span>Recording {recSecs != null ? `${recSecs}s` : ''}</span>
                </>
              : <>
                  <span className="w-2 h-2 rounded-full bg-rose-500" />
                  <span>Record Video</span>
                </>
            }
          </button>
        </div>
      </div>

      {/* ── Row 2: Tab Content ───────────────────────── */}
      <div className="flex-1 overflow-hidden">

        {/* UPLOAD TAB */}
        {tab === 'upload' && (
          <div className="flex items-center gap-3">
            {/* Image upload card */}
            <div
              onClick={() => imgRef.current?.click()}
              className="flex-1 flex items-center gap-3 p-2.5 rounded-xl cursor-pointer border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 hover:bg-neutral-100/90 dark:hover:bg-neutral-800/80 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-neutral-200/60 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/>
                  <polyline points="21 15 16 10 5 21"/>
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                    1 · Input Image
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-px rounded bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">PNG · JPG</span>
                </div>
                <p className="text-[10px] truncate text-neutral-500 dark:text-neutral-400">
                  {imageFileName || 'Click to select reference image'}
                </p>
              </div>
            </div>

            {/* 3D upload card */}
            <div
              onClick={() => mdlRef.current?.click()}
              className="flex-1 flex items-center gap-3 p-2.5 rounded-xl cursor-pointer border border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-900/60 hover:bg-neutral-100/90 dark:hover:bg-neutral-800/80 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 bg-neutral-200/60 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-0.5">
                  <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                    2 · 3D Model
                  </span>
                  <span className="text-[9px] font-mono px-1.5 py-px rounded bg-neutral-200/80 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400">GLB</span>
                </div>
                <p className="text-[10px] truncate text-neutral-500 dark:text-neutral-400">
                  {modelFileName || 'Click to select .glb model'}
                </p>
              </div>
            </div>

            <div className="flex-shrink-0 text-[10px] leading-relaxed text-neutral-500" style={{ maxWidth: 170 }}>
              Records both <span className="font-semibold text-neutral-800 dark:text-neutral-200">Image & 3D</span> into one video
            </div>
          </div>
        )}

        {/* SCENE TAB */}
        {tab === 'scene' && (
          <div className="flex flex-wrap gap-2 items-center">
            {([
              ['auto',       'Auto'       ],
              ['teal-glow',  'Teal Glow'  ],
              ['warm-white', 'Warm White' ],
              ['cool-grey',  'Studio Grey'],
              ['void-black', 'OLED Black' ],
              ['cyber-grid', 'Slate Dark' ],
            ] as [BgTheme, string][]).map(([id, label]) => (
              <button key={id} onClick={() => onUpdate({ bgTheme: id })}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all ${
                  settings.bgTheme === id
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800'
                }`}
              >
                {label}
              </button>
            ))}

            <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 mx-2" />

            {/* Image fit toggle */}
            <div className="flex items-center gap-1 bg-neutral-100 dark:bg-neutral-900 p-0.5 rounded-lg border border-neutral-200 dark:border-neutral-800">
              {(['contain', 'cover'] as const).map(fit => (
                <button
                  key={fit}
                  onClick={() => onUpdate({ imageFit: fit })}
                  className={`px-2 py-1 rounded text-[10px] font-medium transition-colors ${
                    settings.imageFit === fit
                      ? 'bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white shadow-sm'
                      : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {fit === 'contain' ? 'Fit Image' : 'Fill Image'}
                </button>
              ))}
            </div>

            <div className="h-4 w-px bg-neutral-200 dark:bg-neutral-800 mx-2" />

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={!!settings.showLabels}
                  onChange={() => onUpdate({ showLabels: !settings.showLabels })}
                  className="w-3.5 h-3.5 accent-neutral-800 dark:accent-neutral-200 rounded cursor-pointer"
                />
                <span className="text-[11px] text-neutral-700 dark:text-neutral-300">Labels</span>
              </label>
            </div>
          </div>
        )}

        {/* 3D TURNTABLE TAB */}
        {tab === 'model' && (
          <div className="flex items-center gap-4 flex-wrap">
            {/* Spin controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => onUpdate({ autoRotate: !settings.autoRotate })}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-medium border transition-all ${
                  settings.autoRotate
                    ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                    : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {settings.autoRotate
                  ? <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
                  : <svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                }
                {settings.autoRotate ? 'Spinning' : 'Paused'}
              </button>

              <button
                onClick={() => onUpdate({ rotationDirection: settings.rotationDirection === 1 ? -1 : 1 })}
                title="Reverse spin direction"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="1 4 1 10 7 10"/>
                  <path d="M3.51 15a9 9 0 1 0 .49-3.74"/>
                </svg>
              </button>
            </div>

            {/* Speed slider */}
            <div className="flex-1 min-w-[110px]" style={{ maxWidth: 130 }}>
              <SliderRow
                label="Spin Speed"
                value={settings.rotationSpeed}
                min={0.2} max={3} step={0.1}
                format={v => `${v.toFixed(1)}×`}
                onChange={v => onUpdate({ rotationSpeed: v })}
              />
            </div>

            {/* Scale slider */}
            <div className="flex-1 min-w-[100px]" style={{ maxWidth: 120 }}>
              <SliderRow
                label="Model Size"
                value={settings.modelScale}
                min={0.4} max={2.2} step={0.1}
                format={v => `${v.toFixed(1)}×`}
                onChange={v => onUpdate({ modelScale: v })}
              />
            </div>

            {/* 3D Features: Grid, Wireframe, Shadow */}
            <div className="flex items-center gap-1.5">
              {[
                ['show3dGrid', '3D Grid'],
                ['wireframe',  'Wireframe'],
                ['showShadow', 'Shadow'],
              ].map(([key, label]) => (
                <button key={key}
                  onClick={() => onUpdate({ [key]: !settings[key as keyof ReelSettings] })}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-all ${
                    settings[key as keyof ReelSettings]
                      ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                      : 'border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Light intensity */}
            <div className="flex-1 min-w-[100px]" style={{ maxWidth: 120 }}>
              <SliderRow
                label="Lighting"
                value={settings.lightingIntensity}
                min={0.3} max={2.5} step={0.1}
                format={v => `${v.toFixed(1)}`}
                onChange={v => onUpdate({ lightingIntensity: v })}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
