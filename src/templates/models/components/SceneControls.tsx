import { Camera, ChevronDown, ImagePlus, Layers3, Pipette, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { FileInput, FileInputTrigger } from '@ui-sdk/react/file-input';
import { BACKDROPS, CAMERA_VIEWS, DEFAULT_CAMERA, MODEL_TRANSFORM, resolveLayout, type Backdrop, type CameraPose, type Layout, type LightingPreset, type ModelAsset, type SceneSettings, type Stage, type Vec3 } from '../project';
import { STUDIO_LIGHTS } from '../studioLights';
import { Action, Choice, IconAction, RangeField, ToggleField } from './Fields';

const layouts: { value: Layout; label: string }[] = [
  { value: 'auto', label: 'Automatic' },
  { value: 'grid-9', label: '3 × 3 · Nine models' },
  { value: 'grid-6', label: '3 × 2 · Six models' },
  { value: 'line', label: 'Line' },
  { value: 'arc', label: 'Arc' },
  { value: 'stack', label: 'Stack' },
];

const lightingOptions = Object.entries(STUDIO_LIGHTS).map(([value, preset]) => ({
  value: value as LightingPreset,
  label: preset.label,
}));

const stages: { value: Stage; label: string }[] = [
  { value: 'plinths', label: 'Individual plinths' }, { value: 'slab', label: 'Shared platform' },
  { value: 'floor', label: 'Studio floor' }, { value: 'none', label: 'No stage' },
];

const positionControls = [
  { label: 'Side to side', ends: ['Left', 'Right'] },
  { label: 'Height', ends: ['Lower', 'Higher'] },
  { label: 'Depth', ends: ['Away', 'Toward you'] },
] as const;

const rotationControls = [
  { label: 'Tilt', ends: ['Back', 'Forward'] },
  { label: 'Turn', ends: ['Left', 'Right'] },
  { label: 'Lean', ends: ['Right', 'Left'] },
] as const;

function PositionSliders({ controls, value, min, max, step, onChange }: {
  controls: readonly { label: string; ends: readonly [string, string] }[];
  value: Vec3; min: number; max: number; step: number; onChange: (value: Vec3) => void;
}) {
  return controls.map(({ label, ends }, index) => (
    <RangeField key={label} label={label} ends={ends} min={min} max={max} step={step} value={value[index]} onChange={(next) => {
      const vector: Vec3 = [...value];
      vector[index] = next;
      onChange(vector);
    }} />
  ));
}

type InspectorTab = 'scene' | 'model' | 'camera';

export function SceneControls({ settings, model, modelCount, camera, tab, onTab, onScene, onArrange, onModel, onCamera, onCameraPreset, onFitCamera, onBackgroundUpload }: {
  settings: SceneSettings; model: ModelAsset | undefined; modelCount: number; camera: CameraPose; tab: InspectorTab;
  onTab: (value: InspectorTab) => void; onScene: (patch: Partial<SceneSettings>) => void;
  onArrange: () => void; onModel: (patch: Partial<ModelAsset>) => void; onCamera: (camera: CameraPose) => void; onCameraPreset: (camera: CameraPose) => void;
  onFitCamera: () => void; onBackgroundUpload: (file: File) => void;
}) {
  const backdrop = Object.entries(BACKDROPS).filter(([key]) => key !== 'image') as
    [Backdrop, (typeof BACKDROPS)[Backdrop]][];

  return (
    <Tabs<InspectorTab> className="ms-inspector" value={tab} onValueChange={(value) => { if (value) onTab(value); }}>
      <TabsList className="ms-inspector-tabs" aria-label="Inspector">
        <TabsTab value="scene"><Layers3 size={14} /> Scene</TabsTab>
        <TabsTab value="model"><SlidersHorizontal size={14} /> Model</TabsTab>
        <TabsTab value="camera"><Camera size={14} /> Camera</TabsTab>
      </TabsList>

      <TabsPanel value="scene" className="ms-inspector-panel">
        <Choice label="Layout" value={settings.layout === 'grid-6' ? resolveLayout(settings.layout, modelCount) : settings.layout}
          options={layouts.filter(({ value }) => value !== 'grid-6' || modelCount <= 6)}
          onChange={(layout) => onScene({ layout })} />
        <Action onClick={onArrange} disabled={modelCount === 0}>Arrange and fit</Action>
        <Choice label="Stage" value={settings.stage} options={stages} onChange={(stage) => onScene({ stage })} />
        <Choice label="Studio lighting" value={settings.lightingPreset} options={lightingOptions}
          onChange={(lightingPreset) => onScene({ lightingPreset })} />
        <RangeField label="Brightness" ends={['Dimmer', 'Brighter']} value={settings.lighting} min={.1} max={2} step={.05}
          onChange={(lighting) => onScene({ lighting })} />
        <div>
          <p className="ms-field-label">Background</p>
          <div className="ms-swatches" aria-label="Background styles">
            {backdrop.map(([id, look]) => (
              <Action key={id} className="ms-swatch" aria-label={look.name} title={look.name} aria-pressed={settings.backdrop === id}
                style={{ backgroundColor: id === 'solid' ? settings.backgroundColor : look.color }}
                onClick={() => onScene({ backdrop: id })}>
                {id === 'solid' && <Pipette size={14} aria-hidden="true" />}
              </Action>
            ))}
            <FileInput accept="image/png,image/jpeg,image/webp,image/avif" value={[]}
              onValueChange={(files) => { if (files[0]) onBackgroundUpload(files[0]); }}>
              <FileInputTrigger aria-label="Upload background image" title="Upload background image" className="ms-swatch ms-image-swatch"
                data-active={settings.backdrop === 'image'}>
                <ImagePlus size={15} aria-hidden="true" />
              </FileInputTrigger>
            </FileInput>
          </div>
          {settings.backdrop === 'solid' && (
            <label className="ms-color-row">Background color
              <input type="color" value={settings.backgroundColor} onChange={(event) => onScene({ backgroundColor: event.target.value })} />
            </label>
          )}
          {settings.backgroundImage && settings.backdrop !== 'image' && (
            <Action className="ms-text-button" onClick={() => onScene({ backdrop: 'image' })}>Use uploaded background</Action>
          )}
        </div>
        <div className="ms-divider" />
        <ToggleField label="Float models" checked={settings.floating} onChange={(floating) => onScene({ floating })} />
        {settings.stage !== 'none' && <ToggleField label="Floor grid" checked={settings.grid} onChange={(grid) => onScene({ grid })} />}
        <RangeField label="Spacing" ends={['Closer', 'Wider']} value={settings.spacing} min={.5} max={1.8} step={.05}
          onChange={(spacing) => onScene({ spacing })} />
      </TabsPanel>

      <TabsPanel value="model" className="ms-inspector-panel">
        {model ? (
          <>
            <div className="ms-inspector-heading"><h2 title={model.name}>{model.name}</h2>
              <IconAction icon={RotateCcw} label="Reset model transform" onClick={() => onModel(MODEL_TRANSFORM)} />
            </div>
            <fieldset className="ms-slider-stack">
              <legend>Position</legend>
              <PositionSliders controls={positionControls} value={model.offset} min={-12} max={12} step={.05}
                onChange={(offset) => onModel({ offset })} />
            </fieldset>
            <div className="ms-divider" />
            <RangeField label="Size" ends={['Smaller', 'Larger']} value={model.scale} min={.1} max={4} step={.05}
              onChange={(scale) => onModel({ scale })} />
            <RangeField label="Spin" ends={['Reverse', 'Forward']} value={model.spin} min={-360} max={360}
              onChange={(spin) => onModel({ spin })} />
            <Action className="ms-text-button" onClick={() => onModel({ spin: 0 })}>Stop spin</Action>
            <details className="ms-control-details">
              <summary>Tilt and turn <ChevronDown size={14} aria-hidden="true" /></summary>
              <div className="ms-slider-stack">
                <PositionSliders controls={rotationControls} value={model.rotation} min={-360} max={360} step={1}
                  onChange={(rotation) => onModel({ rotation })} />
              </div>
            </details>
          </>
        ) : <p className="ms-empty">Select a model to adjust its position, angle, and spin.</p>}
      </TabsPanel>

      <TabsPanel value="camera" className="ms-inspector-panel">
        <div className="ms-inspector-heading"><h2>Camera angle</h2>
          <IconAction icon={RotateCcw} label="Reset camera" onClick={() => onCameraPreset(DEFAULT_CAMERA)} />
        </div>
        <div className="ms-camera-presets" aria-label="Camera presets">
          {Object.entries(CAMERA_VIEWS).map(([label, pose]) => (
            <Action key={label} onClick={() => onCameraPreset(pose)}>{label}</Action>
          ))}
        </div>
        <Action onClick={onFitCamera}>Fit models in frame</Action>
        <RangeField label="Orbit" ends={['Left', 'Right']} value={camera.yaw} min={-180} max={180}
          onChange={(yaw) => onCamera({ ...camera, yaw })} />
        <RangeField label="Viewing height" ends={['Lower', 'Higher']} value={camera.pitch} min={-10} max={82}
          onChange={(pitch) => onCamera({ ...camera, pitch })} />
        <RangeField label="Zoom" ends={['Farther', 'Closer']} value={51 - camera.distance} min={3} max={48} step={.1}
          onChange={(zoom) => onCamera({ ...camera, distance: 51 - zoom })} />
        <details className="ms-control-details">
          <summary>Adjust framing <ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="ms-slider-stack">
            <RangeField label="Lens" ends={['Tight', 'Wide']} value={camera.fov} min={18} max={85}
              onChange={(fov) => onCamera({ ...camera, fov })} />
            <PositionSliders controls={positionControls} value={camera.target} min={-12} max={12} step={.05}
              onChange={(target) => onCamera({ ...camera, target })} />
          </div>
        </details>
      </TabsPanel>
    </Tabs>
  );
}
