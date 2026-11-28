import React, { useRef, useState } from 'react';
import { REEL_LOOKS } from './reelLooks';
import type { ReelSettings, AspectRatio } from '../settings';

interface Props {
  settings: ReelSettings;
  onUpdate: (p: Partial<ReelSettings>) => void;
  onImageSelected: (f: File) => void;
  onModelSelected: (f: File) => void;
  onReset: () => void;
  imageFileName: string | null;
  imageUrl: string | null;
  modelFileName: string | null;
  isDark: boolean;
  isRecording: boolean;
  recSecs: number | null;
  onRecord: () => void;
  children: React.ReactNode;
}

type PanelTab = 'upload' | 'scene' | 'model';

function SliderRow({
  label, value, min, max, step, format, onChange,
}: {
  label: string; value: number; min: number; max: number; step: number;
  format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-center justify-between text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
        {label}
        <span className="font-mono text-[13px] font-normal text-neutral-500">{format(value)}</span>
      </span>
      <input
        className="studio-range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </label>
  );
}

function LookRow({
  name, swatch, selected, onClick,
}: {
  name: string;
  swatch: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex h-12 items-center gap-3 rounded-xl px-3 text-left ${
        selected
          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
          : 'bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
      }`}
    >
      <span
        className="h-7 w-7 shrink-0 rounded-lg border border-black/10"
        style={{ background: swatch }}
      />
      <span className="text-[14px] font-medium">{name}</span>
    </button>
  );
}

function ToggleRow({
  label, on, onClick,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="flex h-12 items-center justify-between rounded-xl border border-neutral-200 px-4 text-[14px] font-medium text-neutral-800 dark:border-neutral-800 dark:text-neutral-100"
    >
      <span>{label}</span>
      <span className={`flex h-6 w-11 items-center rounded-full p-0.5 ${on ? 'bg-neutral-900 dark:bg-white' : 'bg-neutral-200 dark:bg-neutral-700'}`}>
        <span className={`block h-5 w-5 rounded-full bg-white shadow-sm transition-transform dark:bg-neutral-900 ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}

const MODES: { id: PanelTab; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'scene', label: 'Scene' },
  { id: 'model', label: '3D turntable' },
];

function UploadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="17 8 12 3 7 8" />
      <line x1="12" y1="3" x2="12" y2="15" />
    </svg>
  );
}

function SceneIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function TurntableIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}

const MODE_ICONS: Record<PanelTab, React.ReactNode> = {
  upload: <UploadIcon />,
  scene: <SceneIcon />,
  model: <TurntableIcon />,
};

export const SplitChrome: React.FC<Props> = ({
  settings, onUpdate, onImageSelected, onModelSelected, onReset,
  imageFileName, imageUrl, modelFileName, isDark, isRecording, recSecs, onRecord, children,
}) => {
  const imgRef = useRef<HTMLInputElement>(null);
  const mdlRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<PanelTab>('upload');
  const activeMode = MODES.find((mode) => mode.id === tab) ?? MODES[0];

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <input
        ref={imgRef}
        type="file"
        className="hidden"
        accept="image/*"
        onChange={(e) => e.target.files?.[0] && onImageSelected(e.target.files[0])}
      />
      <input
        ref={mdlRef}
        type="file"
        className="hidden"
        accept=".glb,.gltf"
        onChange={(e) => e.target.files?.[0] && onModelSelected(e.target.files[0])}
      />

      <div className="flex min-h-0 flex-1">
        <aside className="flex h-full min-h-0 w-[400px] min-w-[320px] shrink-0 flex-col overflow-y-auto border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0c0d12]">
          <div className="flex flex-col gap-5 px-5 py-5">
            <div>
              <h2 className="text-[16px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Input</h2>
              <p className="mt-1 text-[13px] leading-snug text-neutral-500">
                Image and model. Export saves the preview on the right.
              </p>
            </div>

            <button
              type="button"
              onClick={() => { setTab('upload'); imgRef.current?.click(); }}
              className={`flex items-center gap-4 rounded-2xl border p-3 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900 ${
                tab === 'upload'
                  ? 'border-neutral-900 dark:border-neutral-100'
                  : 'border-neutral-200 dark:border-neutral-800'
              }`}
            >
              <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-900">
                {imageUrl ? (
                  <img src={imageUrl} alt="" className="h-full w-full object-contain" />
                ) : (
                  <SceneIcon />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-neutral-900 dark:text-neutral-100">Image</span>
                <span className="mt-1 block truncate text-[13px] text-neutral-500">
                  {imageFileName || 'Choose a PNG, JPG, or WEBP'}
                </span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => { setTab('upload'); mdlRef.current?.click(); }}
              className={`flex items-center gap-4 rounded-2xl border p-3 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900 ${
                tab === 'upload'
                  ? 'border-neutral-900 dark:border-neutral-100'
                  : 'border-neutral-200 dark:border-neutral-800'
              }`}
            >
              <span className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200">
                <TurntableIcon />
              </span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold text-neutral-900 dark:text-neutral-100">3D model</span>
                <span className="mt-1 block truncate text-[13px] text-neutral-500">
                  {modelFileName || 'Choose a .glb or .gltf'}
                </span>
              </span>
            </button>

            {tab === 'scene' && (
              <section className="flex flex-col gap-3">
                <h3 className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Scene</h3>
                <p className="text-[13px] font-medium text-neutral-500">Studio</p>
                {REEL_LOOKS.filter((look) => look.kind === 'studio').map((look) => (
                  <LookRow
                    key={look.id}
                    name={look.name}
                    swatch={look.swatch}
                    selected={settings.bgTheme === look.id}
                    onClick={() => onUpdate({ bgTheme: look.id })}
                  />
                ))}
                <p className="pt-2 text-[13px] font-medium text-neutral-500">Places</p>
                {REEL_LOOKS.filter((look) => look.kind === 'place').map((look) => (
                  <LookRow
                    key={look.id}
                    name={look.name}
                    swatch={look.swatch}
                    selected={settings.bgTheme === look.id}
                    onClick={() => onUpdate({ bgTheme: look.id })}
                  />
                ))}
                <div className="grid grid-cols-2 gap-2 pt-2">
                  {(['contain', 'cover'] as const).map((fit) => (
                    <button
                      key={fit}
                      type="button"
                      onClick={() => onUpdate({ imageFit: fit })}
                      className={`h-12 rounded-xl text-[14px] font-medium ${
                        settings.imageFit === fit
                          ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                          : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300'
                      }`}
                    >
                      {fit === 'contain' ? 'Fit image' : 'Fill image'}
                    </button>
                  ))}
                </div>
                <ToggleRow
                  label="Labels"
                  on={!!settings.showLabels}
                  onClick={() => onUpdate({ showLabels: !settings.showLabels })}
                />
              </section>
            )}

            {tab === 'model' && (
              <section className="flex flex-col gap-3">
                <h3 className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">3D turntable</h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdate({ autoRotate: !settings.autoRotate })}
                    className={`flex h-12 items-center justify-center gap-2 rounded-xl text-[14px] font-medium ${
                      settings.autoRotate
                        ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                        : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-900 dark:text-neutral-300'
                    }`}
                  >
                    {settings.autoRotate
                      ? <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
                      : <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                    }
                    {settings.autoRotate ? 'Spinning' : 'Paused'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdate({ rotationDirection: settings.rotationDirection === 1 ? -1 : 1 })}
                    className="h-12 rounded-xl bg-neutral-100 text-[14px] font-medium text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                  >
                    Reverse
                  </button>
                </div>
                <SliderRow
                  label="Spin speed"
                  value={settings.rotationSpeed}
                  min={0.2}
                  max={3}
                  step={0.1}
                  format={(v) => `${v.toFixed(1)}×`}
                  onChange={(v) => onUpdate({ rotationSpeed: v })}
                />
                <SliderRow
                  label="Model size"
                  value={settings.modelScale}
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  format={(v) => `${v.toFixed(1)}×`}
                  onChange={(v) => onUpdate({ modelScale: v })}
                />
                <SliderRow
                  label="Lighting"
                  value={settings.lightingIntensity}
                  min={0.3}
                  max={2.5}
                  step={0.1}
                  format={(v) => v.toFixed(1)}
                  onChange={(v) => onUpdate({ lightingIntensity: v })}
                />
                <ToggleRow label="3D grid" on={!!settings.show3dGrid} onClick={() => onUpdate({ show3dGrid: !settings.show3dGrid })} />
                <ToggleRow label="Wireframe" on={!!settings.wireframe} onClick={() => onUpdate({ wireframe: !settings.wireframe })} />
                <ToggleRow label="Shadow" on={!!settings.showShadow} onClick={() => onUpdate({ showShadow: !settings.showShadow })} />
              </section>
            )}
          </div>
        </aside>

        <main
          className="flex min-h-0 min-w-0 flex-1 items-center justify-center overflow-hidden p-6"
          style={{ containerType: 'size' }}
        >
          {children}
        </main>
      </div>

      <footer className="flex h-16 shrink-0 items-center justify-start gap-3 overflow-x-auto border-t border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-[#0c0d12]">
        <div className="flex h-11 shrink-0 items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
          {([['landscape', '16:9'], ['reel', '9:16'], ['square', '1:1']] as const).map(([id, label]) => {
            const selected = settings.aspectRatio === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onUpdate({ aspectRatio: id as AspectRatio })}
                className={`h-9 rounded-lg px-3 text-[14px] font-medium ${
                  selected
                    ? 'bg-white text-neutral-900 shadow-sm dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex h-11 shrink-0 items-center gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-900">
          {MODES.map((mode) => {
            const selected = tab === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-label={mode.label}
                aria-pressed={selected}
                title={mode.label}
                onClick={() => setTab(mode.id)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                  selected
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                    : 'text-neutral-500 hover:bg-white hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100'
                }`}
              >
                {MODE_ICONS[mode.id]}
              </button>
            );
          })}
        </div>
        <span className="shrink-0 text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
          {activeMode.label}
        </span>

        <button
          type="button"
          onClick={onReset}
          title="Reset demo"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 .49-3.74" />
          </svg>
        </button>

        <button
          type="button"
          onClick={onRecord}
          disabled={isRecording}
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl px-5 text-[14px] font-semibold disabled:opacity-70"
          style={{
            background: isRecording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
            color: isRecording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
          }}
        >
          {isRecording ? (
            <>
              <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white" />
              <span>Exporting {recSecs != null ? `${recSecs}s` : ''}</span>
            </>
          ) : (
            <>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Export</span>
            </>
          )}
        </button>
      </footer>
    </div>
  );
};
