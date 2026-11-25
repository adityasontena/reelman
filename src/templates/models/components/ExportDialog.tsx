import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@ui-sdk/react/dialog';
import { Progress, ProgressIndicator, ProgressTrack } from '@ui-sdk/react/progress';
import { Download, X } from 'lucide-react';
import { videoSize, type ExportSettings } from '../exportVideo';
import type { Aspect } from '../project';
import { Action, Choice } from './Fields';

export function ExportDialog({ open, onOpen, aspect, duration, settings, onSettings, progress, error, onExport, onCancel }: {
  open: boolean; onOpen: (open: boolean) => void; aspect: Aspect; duration: number; settings: ExportSettings;
  onSettings: (patch: Partial<ExportSettings>) => void; progress: number | null; error: string;
  onExport: () => void; onCancel: () => void;
}) {
  const { width, height } = videoSize(aspect, settings.resolution);
  const exporting = progress !== null;

  return (
    <Dialog open={open} onOpenChange={(next, details) => {
      if (!next && exporting) details.cancel();
      else onOpen(next);
    }}>
      <DialogBackdrop className="ms-dialog-backdrop" />
      <DialogContent className="ms-dialog">
        <div className="ms-dialog-heading">
          <DialogTitle>{exporting ? 'Rendering video' : 'Export video'}</DialogTitle>
          <DialogClose className="ms-button ms-icon-button" aria-label="Close export settings" disabled={exporting}><X size={16} /></DialogClose>
        </div>
        <DialogDescription className="ms-dialog-description">{width} × {height} px · {settings.fps} fps · {duration}s</DialogDescription>
        {exporting ? (
          <div className="ms-export-progress">
            <Progress value={progress} aria-label="Rendering progress">
              <div className="ms-progress-label">{Math.round(progress)}%</div>
              <ProgressTrack className="ms-progress-track"><ProgressIndicator className="ms-progress-indicator" /></ProgressTrack>
            </Progress>
            <Action onClick={onCancel}>Cancel render</Action>
          </div>
        ) : (
          <>
            <div className="ms-dialog-fields">
              <Choice label="Resolution" value={settings.resolution} options={[{ value: '1080', label: 'Full HD' }, { value: '2160', label: '4K' }]}
                onChange={(resolution) => onSettings({ resolution })} />
              <Choice label="Frame rate" value={String(settings.fps)} options={[{ value: '30', label: '30 fps' }, { value: '60', label: '60 fps' }]}
                onChange={(fps) => onSettings({ fps: fps === '60' ? 60 : 30 })} />
              <Choice label="Format" value={settings.format} options={[{ value: 'mp4', label: 'MP4 preferred' }, { value: 'webm', label: 'WebM' }]}
                onChange={(format) => onSettings({ format })} />
            </div>
            {error && <p role="alert" className="ms-error">{error}</p>}
            <div className="ms-dialog-footer">
              <DialogClose className="ms-button">Cancel</DialogClose>
              <Action className="ms-primary" onClick={onExport}><Download size={16} /> Render video</Action>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
