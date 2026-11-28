'use client';

import { Download, Layers3, Maximize2, Pause, Play, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { StudioControls } from '@/studio/StudioFrame';
import { loadModelObjects } from '../models/assetLoader';
import { disposeModel } from '../models/assetResources';
import { exportVideo } from '../models/exportVideo';
import { PokemonStage } from './PokemonStage';
import { OPEN_TIME, REEL_DURATION, TURN_START } from './timeline';
import './pokemonStudio.css';

const beats = [
  { label: 'Poké Ball', time: 0 },
  { label: 'Opening', time: 1.82 },
  { label: 'Turntable', time: TURN_START + .2 },
];
const timestamp = (time: number) => `00:${time.toFixed(2).padStart(5, '0')}`;

export function PokemonReelStudio({ isCleanMode, onEnterCleanMode, onExitCleanMode }: StudioControls) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<PokemonStage | null>(null);
  const currentTime = useRef(0);
  const exportJob = useRef<AbortController | null>(null);
  const downloadUrl = useRef<string | null>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [modelFile, setModelFile] = useState('');
  const [name, setName] = useState('');
  const [facing, setFacing] = useState(0);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [download, setDownload] = useState<{ url: string; filename: string } | null>(null);

  useEffect(() => {
    if (!canvas.current) return;
    let renderer: PokemonStage;
    const controller = new AbortController();
    try {
      renderer = new PokemonStage(canvas.current);
      stage.current = renderer;
    } catch {
      setLoading(false);
      setError('The 3D preview needs WebGL 2. Check your browser’s graphics settings and reload.');
      return;
    }
    async function loadDemo() {
      try {
        const response = await fetch('/demo/sample-model.glb', { signal: controller.signal });
        if (!response.ok) throw new Error('Demo model unavailable.');
        const file = new File([await response.blob()], 'sample-model.glb');
        const [result] = await loadModelObjects([file], [file], renderer.assetRenderer);
        if ('error' in result) throw new Error(result.error);
        if (controller.signal.aborted) { disposeModel(result.object); return; }
        try { renderer.setModel(result.object); }
        catch (failure) { disposeModel(result.object); throw failure; }
        renderer.render(currentTime.current);
        setReady(true);
      } catch {
        if (!controller.signal.aborted) setError('The demo model could not load. Upload a GLB to preview the reveal.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadDemo();
    return () => {
      controller.abort();
      exportJob.current?.abort();
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      renderer.dispose();
      stage.current = null;
    };
  }, []);

  useEffect(() => {
    stage.current?.setLabels(modelFile ? name : 'Demo model', facing);
    stage.current?.render(currentTime.current);
  }, [name, facing, modelFile]);

  const showFrame = useCallback((seconds: number) => {
    currentTime.current = seconds;
    stage.current?.render(seconds);
    setTime(seconds);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const start = performance.now() - currentTime.current * 1000;
    let frame = 0;
    const step = (now: number) => {
      const seconds = Math.min(REEL_DURATION, (now - start) / 1000);
      showFrame(seconds);
      if (seconds < REEL_DURATION) frame = requestAnimationFrame(step);
      else setPlaying(false);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing, showFrame]);

  const seek = (seconds: number) => {
    setPlaying(false);
    showFrame(seconds);
  };

  const togglePlay = useCallback(() => {
    if (!ready || loading || exportJob.current) return;
    if (currentTime.current >= REEL_DURATION) showFrame(0);
    setPlaying((value) => !value);
  }, [loading, ready, showFrame]);

  useEffect(() => {
    const keyboardPlay = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.code !== 'Space') return;
      if (event.target instanceof HTMLElement && event.target.closest('button, a, input, select, textarea, [contenteditable]')) return;
      event.preventDefault();
      togglePlay();
    };
    window.addEventListener('keydown', keyboardPlay);
    return () => window.removeEventListener('keydown', keyboardPlay);
  }, [togglePlay]);

  const uploadModel = async (file: File) => {
    const renderer = stage.current;
    if (!renderer || loading || exportJob.current) return;
    if (!/\.glb$/i.test(file.name)) { setError('Choose a .glb file with its textures included.'); return; }
    setLoading(true);
    setError('');
    setPlaying(false);
    try {
      const [result] = await loadModelObjects([file], [file], renderer.assetRenderer);
      if ('error' in result) throw new Error(result.error);
      if (stage.current !== renderer) { disposeModel(result.object); return; }
      try { renderer.setModel(result.object); }
      catch (failure) { disposeModel(result.object); throw failure; }
      setModelFile(file.name);
      setName(file.name.replace(/\.glb$/i, '').replace(/[_-]+/g, ' ').slice(0, 56));
      setFacing(0);
      setDownload(null);
      setReady(true);
      showFrame(TURN_START);
    } catch (failure) {
      if (stage.current === renderer) setError(failure instanceof Error ? failure.message : 'The model could not load.');
    } finally {
      if (stage.current === renderer) setLoading(false);
    }
  };

  const renderReel = async () => {
    const renderer = stage.current;
    if (!renderer || !modelFile || !name.trim() || exportJob.current) return;
    const controller = new AbortController();
    exportJob.current = controller;
    setPlaying(false);
    setProgress(0);
    setError('');
    setDownload(null);
    try {
      await document.fonts.ready;
      renderer.setLabels(name, facing);
      const { blob, format } = await exportVideo(renderer, '9:16', REEL_DURATION,
        { resolution: '1080', fps: 30, format: 'mp4' }, setProgress, controller.signal);
      if (controller.signal.aborted) return;
      if (downloadUrl.current) URL.revokeObjectURL(downloadUrl.current);
      const url = URL.createObjectURL(blob);
      downloadUrl.current = url;
      const base = name.trim().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'pokemon';
      const filename = `${base}-reveal.${format}`;
      setDownload({ url, filename });
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'The reel could not export.');
    } finally {
      if (exportJob.current === controller) exportJob.current = null;
      if (stage.current === renderer) setProgress(null);
    }
  };

  const exporting = progress !== null;
  const activeBeat = time < OPEN_TIME ? 0 : time < TURN_START ? 1 : 2;

  return (
    <main className={`poke-studio${isCleanMode ? ' poke-clean' : ''}`}>
      <div className="poke-wrap">
        {!isCleanMode && <header className="poke-header">
          <h1>Pokémon Reveal</h1>
          <button className="poke-export" onClick={() => void renderReel()} disabled={!modelFile || !name.trim() || loading || exporting}>
            <Download size={17} aria-hidden="true" /> Export reel
          </button>
        </header>}

        <div className="poke-workspace">
          <section className="poke-preview" aria-label="Reel preview">
            <div className="poke-view">
              <canvas ref={canvas} role="img" aria-label="Vertical Poké Ball and 3D model preview" />
              <button className="poke-icon poke-expand" onClick={isCleanMode ? onExitCleanMode : onEnterCleanMode}
                aria-label={isCleanMode ? 'Exit expanded preview' : 'Expand preview'} title={isCleanMode ? 'Exit expanded preview' : 'Expand preview'}>
                {isCleanMode ? <X size={18} /> : <Maximize2 size={17} />}
              </button>
            </div>
            <div className="poke-transport">
              <button className="poke-icon" onClick={() => seek(0)} aria-label="Restart preview" disabled={!ready || loading || exporting}><RotateCcw size={17} /></button>
              <button className="poke-icon poke-play" onClick={togglePlay} aria-label={playing ? 'Pause preview' : 'Play preview'} disabled={!ready || loading || exporting}>
                {playing ? <Pause size={17} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
              </button>
              <span className="poke-time">{timestamp(time)} <small>/ 00:09.00</small></span>
              <input className="poke-scrub" type="range" aria-label="Reel position" min={0} max={REEL_DURATION} step={.01}
                value={time} disabled={!ready || loading || exporting} onChange={(event) => seek(Number(event.target.value))} />
            </div>
          </section>

          {!isCleanMode && <aside className="poke-inspector" aria-label="Reel settings">
            <h2>Model setup</h2>
            <label className="poke-upload">
              <Layers3 size={22} strokeWidth={1.5} aria-hidden="true" />
              <span><strong>{loading ? 'Loading model…' : modelFile ? 'Replace 3D model' : 'Upload 3D model'}</strong>
                <small>{modelFile || '.glb with textures included'}</small></span>
              <input type="file" accept=".glb" aria-label="Upload 3D model" disabled={loading || exporting}
                onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadModel(file); event.target.value = ''; }} />
            </label>
            {!modelFile && <p className="poke-note">Upload your Pokémon model to replace the demo and enable export.</p>}

            <label className="poke-field">Pokémon name
              <input type="text" placeholder="Enter a name" maxLength={56} value={name} disabled={exporting} onChange={(event) => setName(event.target.value)} />
            </label>
            <label className="poke-field"><span>Starting angle <output>{facing}°</output></span>
              <input type="range" min={-180} max={180} step={5} value={facing} disabled={!ready || loading || exporting}
                onChange={(event) => { setFacing(Number(event.target.value)); if (currentTime.current < TURN_START) seek(TURN_START); }} />
            </label>
            <div className="poke-beats" role="group" aria-label="Jump to a scene">
              {beats.map((beat, index) => <button key={beat.label} disabled={!ready || loading || exporting} onClick={() => seek(beat.time)}
                aria-pressed={activeBeat === index}>{beat.label}</button>)}
            </div>
            <p className="poke-format">9:16 · 1080 × 1920 · 30 fps</p>
            {error && <p className="poke-error" role="alert">{error}</p>}
            {download && <a className="poke-download" href={download.url} download={download.filename}><Download size={16} /> Download {download.filename.endsWith('.mp4') ? 'MP4' : 'WebM'}</a>}
            {progress !== null && <div className="poke-progress" role="status">
              <span>Exporting reel <output>{Math.round(progress)}%</output></span>
              <progress aria-label="Export progress" value={progress} max={100} />
              <button onClick={() => exportJob.current?.abort()}>Cancel export</button>
            </div>}
          </aside>}
        </div>
      </div>
    </main>
  );
}
