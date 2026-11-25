import { Camera, Grid2X2, ImagePlus, Layers3, Pipette, MoveHorizontal, RotateCcw, Rows3, SlidersHorizontal, Waves } from 'lucide-react';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@ui-sdk/react/tabs';
import { FileInput, FileInputTrigger } from '@ui-sdk/react/file-input';
import { BACKDROPS, CAMERA_VIEWS, DEFAULT_CAMERA, MODEL_TRANSFORM, type Backdrop, type CameraPose, type Layout, type ModelAsset, type SceneSettings, type Stage, type Vec3 } from '../project';
import { Action, Choice, IconAction, NumericField, RangeField, ToggleField } from './Fields';

const layouts = [
  { id: 'line', label: 'Line', icon: MoveHorizontal },
  { id: 'arc', label: 'Arc', icon: Waves },
  { id: 'grid', label: 'Grid', icon: Grid2X2 },
  { id: 'stack', label: 'Stack', icon: Rows3 },
] satisfies { id: Layout; label: string; icon: typeof MoveHorizontal }[];

const stages: { value: Stage; label: string }[] = [
  { value: 'plinths', label: 'Individual plinths' }, { value: 'slab', label: 'Shared platform' },
  { value: 'floor', label: 'Studio floor' }, { value: 'none', label: 'No stage' },
];

const axes = ['X', 'Y', 'Z'] as const;

function VectorFields({ label, value, onChange, rotation = false }: { label: string; value: Vec3; onChange: (value: Vec3) => void; rotation?: boolean }) {
  const bounds = rotation ? 360 : 12;
  return (
    <div>
      <p className="ms-field-label">{label}</p>
      <div className="ms-vector">
        {axes.map((axis, index) => (
          <NumericField key={axis} label={axis} accessibleLabel={`${label} ${axis}`} compact min={-bounds} max={bounds} step={rotation ? 1 : .05}
            value={value[index]} onChange={(next) => {
              const vector: Vec3 = [...value];
              vector[index] = next;
              onChange(vector);
            }} />
        ))}
      </div>
    </div>
  );
}

type InspectorTab = 'scene' | 'model' | 'camera';

export function SceneControls({ settings, model, camera, tab, onTab, onScene, onModel, onCamera, onFitCamera, onBackgroundUpload }: {
  settings: SceneSettings; model: ModelAsset | undefined; camera: CameraPose; tab: InspectorTab;
  onTab: (value: InspectorTab) => void; onScene: (patch: Partial<SceneSettings>) => void;
  onModel: (patch: Partial<ModelAsset>) => void; onCamera: (camera: CameraPose) => void;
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
        <div>
          <p className="ms-field-label">Layout</p>
          <div className="ms-layouts">
            {layouts.map(({ id, label, icon: Icon }) => (
              <Action key={id} aria-pressed={settings.layout === id} onClick={() => onScene({ layout: id })}>
                <Icon size={16} aria-hidden="true" />{label}
              </Action>
            ))}
          </div>
        </div>
        <Choice label="Stage" value={settings.stage} options={stages} onChange={(stage) => onScene({ stage })} />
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
        <RangeField label="Layout spacing" value={settings.spacing} min={.5} max={1.8} step={.05} onChange={(spacing) => onScene({ spacing })} />
        <RangeField label="Lighting" value={settings.lighting} min={.1} max={2} step={.05} onChange={(lighting) => onScene({ lighting })} />
      </TabsPanel>

      <TabsPanel value="model" className="ms-inspector-panel">
        {model ? (
          <>
            <div className="ms-inspector-heading"><h2 title={model.name}>{model.name}</h2>
              <IconAction icon={RotateCcw} label="Reset model transform" onClick={() => onModel(MODEL_TRANSFORM)} />
            </div>
            <VectorFields label="Position" value={model.offset} onChange={(offset) => onModel({ offset })} />
            <VectorFields label="Rotation (degrees)" value={model.rotation} rotation onChange={(rotation) => onModel({ rotation })} />
            <NumericField label="Scale" value={model.scale} min={.1} max={4} step={.05} unit="×" onChange={(scale) => onModel({ scale })} />
            <NumericField label="Spin" value={model.spin} min={-360} max={360} unit="°/s" onChange={(spin) => onModel({ spin })} />
          </>
        ) : <p className="ms-empty">Select a model to adjust its position, angle, and spin.</p>}
      </TabsPanel>

      <TabsPanel value="camera" className="ms-inspector-panel">
        <div className="ms-inspector-heading"><h2>Camera angle</h2>
          <IconAction icon={RotateCcw} label="Reset camera" onClick={() => onCamera(DEFAULT_CAMERA)} />
        </div>
        <div className="ms-camera-presets" aria-label="Camera presets">
          {Object.entries(CAMERA_VIEWS).map(([label, pose]) => (
            <Action key={label} onClick={() => onCamera(pose)}>{label}</Action>
          ))}
        </div>
        <Action onClick={onFitCamera}>Fit models in frame</Action>
        <NumericField label="Azimuth" value={camera.yaw} min={-180} max={180} unit="°" onChange={(yaw) => onCamera({ ...camera, yaw })} />
        <NumericField label="Elevation" value={camera.pitch} min={-10} max={82} unit="°" onChange={(pitch) => onCamera({ ...camera, pitch })} />
        <NumericField label="Distance" value={camera.distance} min={3} max={48} step={.1} onChange={(distance) => onCamera({ ...camera, distance })} />
        <NumericField label="Field of view" value={camera.fov} min={18} max={85} unit="°" onChange={(fov) => onCamera({ ...camera, fov })} />
        <VectorFields label="Camera target" value={camera.target} onChange={(target) => onCamera({ ...camera, target })} />
      </TabsPanel>
    </Tabs>
  );
}
