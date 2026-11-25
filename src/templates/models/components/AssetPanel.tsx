import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/react/file-input';
import { Box, Eye, EyeOff, Orbit, Trash2, Upload, Waves, Workflow } from 'lucide-react';
import { MODEL_LIMIT, type ModelAsset } from '../project';
import { Action, IconAction } from './Fields';

const icons = { orbit: Orbit, helix: Workflow, fold: Waves };

export function AssetPanel({ models, selectedId, importing, onUpload, onSelect, onToggle, onRemove, onReject }: {
  models: ModelAsset[]; selectedId: string | null; importing: boolean; onUpload: (files: File[]) => void;
  onSelect: (id: string) => void; onToggle: (id: string) => void; onRemove: (id: string) => void; onReject: () => void;
}) {
  return (
    <>
      <div className="ms-panel-title"><h2>Assets</h2><span>{models.length} / {MODEL_LIMIT}</span></div>
      <FileInput
        multiple
        accept=".glb,.gltf,.3ds,.bin,.png,.jpg,.jpeg,.webp,.ktx2,.basis,.bmp,.tga,.dds"
        disabled={importing || models.length === MODEL_LIMIT}
        value={[]}
        onValueChange={(files) => { if (files.length) onUpload(files); }}
        onReject={onReject}
      >
        <FileInputDropzone className="ms-dropzone">
          <FileInputTrigger className="ms-upload" aria-label="Add models">
            <span className="ms-upload-icon"><Upload size={17} aria-hidden="true" /></span>
            <span><strong>{importing ? 'Importing models…' : 'Add models'}</strong><small>Drop files or browse</small></span>
          </FileInputTrigger>
        </FileInputDropzone>
      </FileInput>
      <div className="ms-upload-note">GLB, glTF, 3DS <span>Up to 9 models</span></div>

      {models.length > 0 ? (
        <ul className="ms-asset-list" aria-label="Models">
          {models.map((model) => {
            const Icon = model.demo ? icons[model.demo] : Box;
            return (
              <li key={model.id} className="ms-asset" data-selected={model.id === selectedId}>
                <Action aria-pressed={model.id === selectedId} className="ms-asset-select" onClick={() => onSelect(model.id)}>
                  <span className="ms-asset-thumb" data-shape={model.demo}><Icon size={17} aria-hidden="true" /></span>
                  <span className="ms-asset-text"><strong title={model.name}>{model.name}</strong><small>{model.format}</small></span>
                </Action>
                <IconAction icon={model.visible ? Eye : EyeOff} label={`${model.visible ? 'Hide' : 'Show'} ${model.name}`} onClick={() => onToggle(model.id)} />
                <IconAction icon={Trash2} label={`Remove ${model.name}`} onClick={() => onRemove(model.id)} />
              </li>
            );
          })}
        </ul>
      ) : <p className="ms-empty">Add a model to start your scene.</p>}
    </>
  );
}
