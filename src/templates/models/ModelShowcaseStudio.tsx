'use client';

import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Download } from 'lucide-react';
import type { StudioControls } from '@/studio/StudioFrame';
import { loadBackgroundImage, loadModels } from './assetLoader';
import { disposeModel } from './assetResources';
import { ModelStage } from './ModelStage';
import { exportVideo, type ExportedVideo } from './exportVideo';
import { MODEL_LIMIT, getLayoutCamera, MODEL_TRANSFORM, type Aspect, type CameraPose, type ModelAsset, type SceneSettings } from './project';
import { AssetPanel } from './components/AssetPanel';
import { SceneControls } from './components/SceneControls';
import { Action } from './components/Fields';
import { Viewport } from './components/Viewport';
import { ExportDialog } from './components/ExportDialog';
import { useSavedProject } from './useSavedProject';
import type { ModelProject } from './projectStorage';
import './modelShowcase.css';

const visibleModels = (models: ModelAsset[]) => models.filter((model) => model.visible && (model.demo || model.object)).length;

export function ModelShowcaseStudio({ isCleanMode, onEnterCleanMode, onExitCleanMode, showToast }: StudioControls) {
  const stageRef = useRef<ModelStage | null>(null);
  const getRenderer = useCallback(() => stageRef.current?.assetRenderer, []);
  const { project, updateProject, assetObjects, saveStatus, retrySave } = useSavedProject(showToast, getRenderer);
  const { models, selectedId, settings, camera, aspect, duration, exportSettings } = project;
  const opening = saveStatus === 'opening';
  const [tab, setTab] = useState<'scene' | 'model' | 'camera'>('scene');
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [importing, setImporting] = useState(false);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [showExportDialog, setShowExportDialog] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState('');
  const [result, setResult] = useState<(Omit<ExportedVideo, 'blob'> & { url: string }) | null>(null);
  const [viewingExport, setViewingExport] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderedCamera = useRef<CameraPose | null>(null);
  const playhead = useRef(0);
  const fitRequest = useRef<'layout' | 'current' | null>(null);
  const importLock = useRef(false);
  const backgroundRequest = useRef(0);
  const exportRequest = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const selected = models.find((model) => model.id === selectedId);

  const selectModel = useCallback((id: string) => {
    updateProject((previous) => previous.selectedId === id ? previous : { ...previous, selectedId: id });
    setTab('model');
  }, [updateProject]);

  const initializeStage = useEffectEvent((stage: ModelStage) => {
    stage.setCamera(camera);
    stage.update(models, settings, aspect);
    stage.render(playhead.current);
    renderedCamera.current = camera;
  });

  useEffect(() => {
    mounted.current = true;
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      setStatus('ready');
      stageRef.current = new ModelStage(canvas, (pose) => {
        renderedCamera.current = pose;
        updateProject((previous) => ({ ...previous, camera: pose }));
      }, selectModel, () => {
        exportRequest.current?.abort();
        setPlaying(false);
        setStatus('unavailable');
      }, () => setStatus('ready'));
      initializeStage(stageRef.current);
    } catch {
      setStatus('unavailable');
    }
    return () => {
      mounted.current = false;
      stageRef.current?.dispose();
      stageRef.current = null;
      renderedCamera.current = null;
      exportRequest.current?.abort();
      assetObjects.current.forEach(disposeModel);
      assetObjects.current.clear();
    };
  }, [assetObjects, selectModel, updateProject]);

  useEffect(() => {
    const request = fitRequest.current;
    const stage = stageRef.current;
    fitRequest.current = null;
    try {
      stage?.update(models, settings, aspect);
      const count = visibleModels(models);
      if (request && stage && count) {
        const pose = request === 'layout' ? getLayoutCamera(settings.layout, count) : camera;
        const fitted = stage.fitCamera(pose);
        updateProject((previous) => ({ ...previous, camera: fitted }));
      }
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'The canvas could not show the scene.');
    }
    const active = new Set(models.map((model) => model.id));
    for (const [id, object] of assetObjects.current) {
      if (active.has(id)) continue;
      disposeModel(object);
      assetObjects.current.delete(id);
    }
  }, [assetObjects, models, settings, aspect, camera, showToast, updateProject]);

  useEffect(() => {
    if (renderedCamera.current === camera) return;
    renderedCamera.current = camera;
    stageRef.current?.setCamera(camera);
  }, [camera]);

  useEffect(() => {
    stageRef.current?.setPlaying(playing);
    if (!playing) return;
    const start = performance.now() - playhead.current * 1000;
    let previousUpdate = 0;
    let animation = 0;
    const tick = (now: number) => {
      if (exportRequest.current) return;
      const next = Math.min(duration, (now - start) / 1000);
      playhead.current = next;
      stageRef.current?.render(next);
      if (now - previousUpdate > 32 || next === duration) {
        previousUpdate = now;
        setTime(next);
      }
      if (next < duration) animation = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    animation = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animation);
  }, [playing, duration]);

  useEffect(() => {
    const url = result?.url;
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [result]);

  async function uploadModels(files: File[]) {
    if (importLock.current || exportRequest.current) return;
    importLock.current = true;
    setImporting(true);
    try {
      const { models: added, failed, skipped, found } = await loadModels(files, MODEL_LIMIT - models.length, getRenderer());
      if (!mounted.current) {
        added.forEach(({ object }) => { if (object) disposeModel(object); });
        return;
      }
      if (added.length) {
        added.forEach(({ id, object }) => { if (object) assetObjects.current.set(id, object); });
        updateModels((previous) => ({ ...previous, models: [...previous.models, ...added], selectedId: added[0].id }));
        setTab('model');
        setViewingExport(false);
      }
      const message = [
        found === 0 ? 'Choose a GLB, glTF, or 3DS file.' : '',
        ...failed.map(({ name, reason }) => `${name}: ${reason}`).slice(0, 2),
        skipped ? `${skipped} skipped. A scene holds up to nine models.` : '',
      ].filter(Boolean).join(' ');
      if (message) showToast(message);
    } catch {
      if (mounted.current) showToast('These files could not be imported.');
    } finally {
      importLock.current = false;
      if (mounted.current) setImporting(false);
    }
  }

  async function uploadBackground(file: File) {
    const request = ++backgroundRequest.current;
    try {
      const image = await loadBackgroundImage(file);
      if (mounted.current && backgroundRequest.current === request && !exportRequest.current) {
        updateProject((previous) => ({
          ...previous,
          background: { id: crypto.randomUUID(), file },
          settings: { ...previous.settings, backdrop: 'image', backgroundImage: image },
        }));
        setViewingExport(false);
      }
    } catch {
      if (mounted.current && backgroundRequest.current === request) showToast('This background image could not be opened.');
    }
  }

  function seek(next: number) {
    setPlaying(false);
    playhead.current = next;
    setTime(next);
    stageRef.current?.render(next);
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      setTime(playhead.current);
      return;
    }
    if (playhead.current >= duration) seek(0);
    setPlaying(true);
  }

  function updateScene(patch: Partial<SceneSettings>) {
    if (patch.layout) fitRequest.current = 'layout';
    updateProject((previous) => ({ ...previous, settings: { ...previous.settings, ...patch } }));
    setViewingExport(false);
  }

  function updateModels(update: (project: ModelProject) => ModelProject) {
    updateProject((previous) => {
      const next = update(previous);
      const count = visibleModels(next.models);
      const { layout } = next.settings;
      if ((layout === 'auto' || layout === 'grid-6' || layout === 'grid-9') && count !== visibleModels(previous.models)) {
        fitRequest.current = 'layout';
      }
      if (layout === 'grid-6' && count > 6) {
        return { ...next, settings: { ...next.settings, layout: 'grid-9' } };
      }
      return next;
    });
    setViewingExport(false);
  }

  function arrangeScene() {
    fitRequest.current = 'layout';
    updateModels((previous) => ({
      ...previous,
      models: previous.models.map((model) => ({ ...model, offset: MODEL_TRANSFORM.offset })),
    }));
  }

  function updateAspect(aspect: Aspect) {
    if (settings.layout === 'auto' || settings.layout === 'grid-6' || settings.layout === 'grid-9') fitRequest.current = 'current';
    updateProject((previous) => ({ ...previous, aspect }));
  }

  function updateCamera(pose: CameraPose) {
    updateProject((previous) => ({ ...previous, camera: pose }));
    setViewingExport(false);
  }

  async function renderVideo() {
    const stage = stageRef.current;
    if (!stage || exportRequest.current) return;
    const controller = new AbortController();
    exportRequest.current = controller;
    setPlaying(false);
    setExportError('');
    setProgress(0);
    try {
      const { blob, ...video } = await exportVideo(stage, aspect, duration, exportSettings, setProgress, controller.signal);
      if (!mounted.current) return;
      setResult({ ...video, url: URL.createObjectURL(blob) });
      setViewingExport(true);
      setShowExportDialog(false);
    } catch (error) {
      if (mounted.current && !controller.signal.aborted) {
        setExportError(error instanceof Error ? error.message : 'The video could not be rendered.');
      }
    } finally {
      exportRequest.current = null;
      if (mounted.current) setProgress(null);
    }
  }

  const visibleCount = models.filter((model) => model.visible && (model.demo || model.object)).length;
  const saveLabel = {
    opening: 'Opening project…',
    ready: 'Autosave on',
    saving: 'Saving…',
    saved: 'Saved on this device',
    error: 'Could not save locally',
    unavailable: 'Local storage unavailable',
  }[saveStatus];

  return (
    <main className="ms-studio" data-clean={isCleanMode} data-enter>
      {!isCleanMode && (
        <header className="ms-project-bar">
          <div className="ms-project-title">
            <h1>Model Showcase</h1>
            <div className="ms-project-status">
              <p role="status" data-error={saveStatus === 'error' || saveStatus === 'unavailable'}>{saveLabel}</p>
              {saveStatus === 'error' && <Action className="ms-text-button" onClick={retrySave}>Retry save</Action>}
            </div>
          </div>
          <Action className="ms-primary" disabled={opening || status !== 'ready' || importing || visibleCount === 0} onClick={() => {
            setPlaying(false);
            setExportError('');
            setShowExportDialog(true);
          }}><Download size={16} /> Export video</Action>
        </header>
      )}

      <div className="ms-editor" inert={opening} aria-busy={opening}>
        {!isCleanMode && (
          <aside className="ms-sidebar" aria-label="Scene editor">
            <div className="ms-assets">
              <AssetPanel models={models} selectedId={selectedId} importing={importing} onUpload={uploadModels} onSelect={selectModel}
                onToggle={(id) => {
                  updateModels((previous) => ({
                    ...previous,
                    models: previous.models.map((model) => model.id === id ? { ...model, visible: !model.visible } : model),
                  }));
                }}
                onRemove={(id) => {
                  updateModels((previous) => {
                    const remaining = previous.models.filter((model) => model.id !== id);
                    return { ...previous, models: remaining, selectedId: previous.selectedId === id ? remaining[0]?.id ?? null : previous.selectedId };
                  });
                }}
                onReject={() => showToast('Choose a GLB, glTF, or 3DS file and its referenced files.')} />
            </div>
            <SceneControls settings={settings} model={selected} modelCount={visibleCount} camera={camera} tab={tab} onTab={setTab} onScene={updateScene}
              onArrange={arrangeScene}
              onModel={(patch) => {
                updateProject((previous) => ({
                  ...previous,
                  models: previous.models.map((model) => model.id === previous.selectedId ? { ...model, ...patch } : model),
                }));
                setViewingExport(false);
              }}
              onCamera={updateCamera} onCameraPreset={(pose) => updateCamera(stageRef.current?.fitCamera(pose) ?? pose)}
              onFitCamera={() => updateCamera(stageRef.current?.fitCamera(camera) ?? camera)}
              onBackgroundUpload={uploadBackground} />
          </aside>
        )}

        <Viewport canvas={canvasRef} status={opening ? 'loading' : status} aspect={aspect} onAspect={updateAspect} time={time} duration={duration}
          onDuration={(next) => {
            updateProject((previous) => ({ ...previous, duration: next }));
            if (playhead.current > next) seek(next);
          }}
          playing={playing} onPlay={togglePlay} onSeek={seek} clean={isCleanMode} onExit={onExitCleanMode} onEnter={onEnterCleanMode}
          result={result} viewingExport={viewingExport} onViewExport={(show) => {
            if (show) setPlaying(false);
            setViewingExport(show);
          }} />
      </div>
      <ExportDialog open={showExportDialog} onOpen={setShowExportDialog} aspect={aspect} duration={duration} settings={exportSettings}
        onSettings={(patch) => updateProject((previous) => ({ ...previous, exportSettings: { ...previous.exportSettings, ...patch } }))} progress={progress} error={exportError}
        onExport={renderVideo} onCancel={() => exportRequest.current?.abort()} />
    </main>
  );
}
