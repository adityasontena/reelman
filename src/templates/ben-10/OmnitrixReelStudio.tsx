'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpRight, Check, ChevronRight, Expand, ImagePlus, Layers3, Loader2, Pause, Play, RotateCcw, RotateCw, Volume2, VolumeX, X } from 'lucide-react';
import { DEFAULT_OMNITRIX_CONFIG, OMNITRIX_ALIEN_PRESETS, type OmnitrixStudioConfig } from './types';
import { OmnitrixThreeStage } from './omnitrixThreeScene';
import { omnitrixAudio } from './omnitrixAudio';
import { OMNITRIX_TIMING, omnitrixFrame } from './omnitrixTimeline';
import { exportOmnitrix } from './exportOmnitrix';
import { SequenceTimeline } from './components/SequenceTimeline';
import './omnitrixStudio.css';

const timecode = (n: number) => `00:${Math.floor(n).toString().padStart(2, '0')}.${Math.floor((n % 1) * 100).toString().padStart(2, '0')}`;

export const OmnitrixReelStudio: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<OmnitrixThreeStage | null>(null);
  const configRef = useRef(DEFAULT_OMNITRIX_CONFIG);
  const urls = useRef<string[]>([]);
  const exportAbort = useRef<AbortController | null>(null);
  const busy = useRef(false);
  const alive = useRef(true);
  const [config, setConfig] = useState<OmnitrixStudioConfig>(DEFAULT_OMNITRIX_CONFIG);
  const [tab, setTab] = useState<'assets' | 'style' | 'motion'>('assets');
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [clean, setClean] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modelReady, setModelReady] = useState(false);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [download, setDownload] = useState<{ url: string; filename: string; size: string } | null>(null);
  const [imageName, setImageName] = useState('Built-in alien silhouette');
  const [silhouette, setSilhouette] = useState(true);
  const patch = (values: Partial<OmnitrixStudioConfig>) => setConfig((prev) => ({ ...prev, ...values }));
  configRef.current = config;
  const phase = omnitrixFrame(time).phase;

  useEffect(() => {
    alive.current = true;
    if (!canvasRef.current || !containerRef.current) return;
    const stage = new OmnitrixThreeStage({ canvas: canvasRef.current, container: containerRef.current });
    stageRef.current = stage;
    const currentAlien = OMNITRIX_ALIEN_PRESETS.find((alien) => alien.id === configRef.current.activeAlienId);
    if (currentAlien) stage.setDialAlien(currentAlien);
    const startTime = Number(new URLSearchParams(window.location.search).get('t'));
    if (Number.isFinite(startTime) && startTime > 0) stage.seek(Math.min(startTime, OMNITRIX_TIMING.duration));
    stage.loadAlienModel('/demo/sample-model.glb').then(() => {
      if (alive.current) { setLoading(false); setModelReady(true); }
    }).catch(() => { if (alive.current) { setLoading(false); setError('The demo model could not load. Upload a GLB to continue.'); } });
    const tick = window.setInterval(() => {
      if (!busy.current) { setTime(stage.getTime()); setPlaying(stage.isPlaying()); }
    }, 80);
    return () => {
      alive.current = false; clearInterval(tick); exportAbort.current?.abort();
      omnitrixAudio.stopCustomAudio(); omnitrixAudio.stopAmbientHum();
      stage.destroy(); stageRef.current = null;
      urls.current.forEach((url) => URL.revokeObjectURL(url)); urls.current = [];
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    stage?.setTitles(config.alienName, `${config.alienSpecies} / ${config.alienHomeworld}`);
    stage?.setWatchDisplayMode(config.watchDisplayMode);
    stage?.setTurntableSpeed(config.turntableSpeed);
    stage?.setTurntableDirection(config.turntableDirection);
    stage?.setWireframe(config.wireframe);
    omnitrixAudio.setMuted(!config.soundEnabled); omnitrixAudio.setVolume(config.masterVolume);
  }, [config]);

  const seek = useCallback((value: number) => {
    if (busy.current) return;
    stageRef.current?.pause(); omnitrixAudio.stopCustomAudio();
    stageRef.current?.seek(value); setTime(value); setPlaying(false);
  }, []);

  const previewDial = () => {
    seek(OMNITRIX_TIMING.lock);
    if (window.matchMedia('(max-width: 740px)').matches) {
      containerRef.current?.scrollIntoView({ block: 'center' });
    }
  };

  const togglePlay = useCallback(async () => {
    const stage = stageRef.current;
    if (!stage || busy.current) return;
    if (stage.isPlaying()) { stage.pause(); omnitrixAudio.stopCustomAudio(); setPlaying(false); return; }
    await omnitrixAudio.ready;
    if (!alive.current || busy.current) return;
    if (stage.getTime() >= OMNITRIX_TIMING.duration - 0.05) stage.seek(0);
    stage.play(); setPlaying(true);
    if (configRef.current.soundEnabled && stage.getTime() < OMNITRIX_TIMING.reveal) omnitrixAudio.playCustomAudio(stage.getTime());
  }, []);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setClean(false); return; }
      if ((event.target as HTMLElement).matches('input, textarea, select, button')) return;
      if (event.code === 'Space') { event.preventDefault(); void togglePlay(); }
      if (event.key.toLowerCase() === 'h') setClean((value) => !value);
    };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [togglePlay]);

  const modelUpload = async (file?: File) => {
    if (!file || busy.current) return;
    if (!/\.glb$/i.test(file.name)) { setError('Choose a self-contained .glb model. Convert multi-file GLTF assets to GLB first.'); return; }
    const url = URL.createObjectURL(file); urls.current.push(url);
    const hadModel = modelReady;
    seek(0); setLoading(true); setModelReady(false); setError('');
    try {
      await stageRef.current?.loadAlienModel(url);
      if (!alive.current) return;
      patch({ customModelUrl: url, customModelName: file.name }); setModelReady(true);
    } catch { if (alive.current) { setModelReady(hadModel); setError(hadModel ? 'That model could not load. The previous model has been kept. Try another GLB.' : 'That model could not load. Try another GLB.'); } }
    finally { if (alive.current) setLoading(false); }
  };

  const imageUpload = (file?: File) => {
    if (!file || busy.current) return;
    if (!/^image\/(png|jpeg|webp)$/.test(file.type)) { setError('Choose a PNG, JPG or WebP image.'); return; }
    const url = URL.createObjectURL(file); urls.current.push(url);
    patch({ customImageUrl: url }); setImageName(file.name); setError('');
    stageRef.current?.setDialImage(url);
  };

  const selectDialAlien = (id: string) => {
    const alien = OMNITRIX_ALIEN_PRESETS.find((item) => item.id === id);
    if (!alien) return;
    patch({ activeAlienId: alien.id, alienName: alien.name, alienSpecies: alien.species, alienHomeworld: alien.homeworld, customImageUrl: null });
    stageRef.current?.setDialAlien(alien);
    setImageName('Built-in alien silhouette');
  };

  const handleExport = async () => {
    const stage = stageRef.current;
    if (!stage || busy.current || !modelReady) return;
    busy.current = true; stage.pause(); omnitrixAudio.stopCustomAudio(); setPlaying(false); setError(''); setProgress(0);
    const abort = new AbortController(); exportAbort.current = abort;
    try {
      await document.fonts.ready;
      const blob = await exportOmnitrix(stage, config.soundEnabled, config.masterVolume, abort.signal,
        (value) => { if (alive.current) setProgress(value); });
      if (!alive.current || abort.signal.aborted) return;
      const url = URL.createObjectURL(blob); urls.current.push(url);
      const filename = `ben10-${config.alienName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'alien'}-reel.${blob.type.includes('mp4') ? 'mp4' : 'webm'}`;
      setDownload({ url, filename, size: `${(blob.size / 1024 / 1024).toFixed(1)} MB` });
      const link = document.createElement('a'); link.href = url; link.download = filename; link.click();
    } catch (failure) {
      if (alive.current && !abort.signal.aborted) setError(failure instanceof Error ? failure.message : 'Export failed. Please try again.');
    } finally {
      busy.current = false; exportAbort.current = null;
      if (alive.current) { setProgress(null); setTime(stage.getTime()); }
    }
  };

  return (
    <div className={`omni-studio ${clean ? 'omni-clean' : ''}`}>
      {!clean && <header className="omni-heading">
        <div><div className="omni-eyebrow"><span /> CHARACTER SERIES / 01</div><h1>Ben 10 <span>Transformation</span></h1><p>From the dial to a full 360° reveal.</p></div>
        <div className="omni-heading-actions"><span className="omni-spec">9:16 <i /> 720p <i /> 60 fps</span><button className="omni-btn omni-primary" onClick={handleExport} disabled={progress !== null || loading || !modelReady}>{progress !== null ? <Loader2 size={16} className="omni-spin" /> : <ArrowDownToLine size={16} />}{progress !== null ? `Rendering ${Math.round(progress * 100)}%` : 'Export reel'}</button></div>
      </header>}

      <div className="omni-workspace">
        <section className="omni-preview" aria-label="Reel preview">
          {!clean && <div className="omni-preview-bar"><span><span className="omni-status-dot" /> {playing ? 'PLAYING' : 'PREVIEW'} <b>/ {phase === 'transformed' ? 'ALIEN FORM' : 'OMNITRIX'}</b></span><button className="omni-icon" onClick={() => setClean(true)} aria-label="Expand preview" title="Expand preview (H)"><Expand size={16} /></button></div>}
          <div className="omni-stage-wrap">
            <div className="omni-reel" ref={containerRef}><canvas ref={canvasRef} aria-label="Ben 10 transformation video preview" />
              {loading && <div className="omni-loading"><Loader2 className="omni-spin" size={22} /><span>Preparing your model</span></div>}
            </div>
            {clean && <button className="omni-close omni-icon" onClick={() => setClean(false)} aria-label="Exit expanded preview"><X size={19} /></button>}
          </div>
          {!clean && <div className="omni-transport">
            <button className="omni-icon" onClick={() => seek(0)} disabled={progress !== null} aria-label="Restart sequence"><RotateCcw size={16} /></button>
            <button className="omni-play" onClick={togglePlay} disabled={loading || progress !== null} aria-label={playing ? 'Pause sequence' : 'Play sequence'}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button>
            <span className="omni-time">{timecode(time)} <b>/ 00:13.01</b></span>
            <button className="omni-icon omni-audio" onClick={() => { patch({ soundEnabled: !config.soundEnabled }); }} disabled={progress !== null} aria-label={config.soundEnabled ? 'Mute audio' : 'Enable audio'}>{config.soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}</button>
          </div>}
        </section>

        {!clean && <aside className="omni-inspector" aria-label="Template settings">
          <div className="omni-inspector-heading"><span>MAKE IT YOURS</span><span>01—03</span></div>
          <div className="omni-tabs" role="tablist" aria-label="Template settings">{(['assets', 'style', 'motion'] as const).map((name, index) => <button id={`omni-tab-${name}`} key={name} role="tab" aria-selected={tab === name} aria-controls="omni-settings" onClick={() => setTab(name)}>{`0${index + 1}`} <span>{name}</span></button>)}</div>
          <fieldset className="omni-settings" id="omni-settings" role="tabpanel" aria-labelledby={`omni-tab-${tab}`} disabled={progress !== null}>
            {tab === 'assets' && <>
              <div className="omni-section-head"><h2>Your alien, in the spotlight.</h2><p>Add a model and a dial image to build your transformation.</p></div>
              <label className="omni-upload"><span className="omni-upload-icon"><Layers3 size={23} strokeWidth={1.4} /></span><strong>{loading ? 'Loading model…' : 'Upload 3D model'}</strong><span>{config.customModelName || 'GLB · textures included'}</span><ArrowUpRight size={16} className="omni-upload-arrow" /><input type="file" accept=".glb" disabled={loading} aria-label="Upload 3D model" onChange={(event) => { void modelUpload(event.target.files?.[0]); event.target.value = ''; }} /></label>
              {!config.customModelName && <p className="omni-hint">The preview uses a demo character. Upload your alien model for the final reel.</p>}
              <label className="omni-upload omni-upload-compact"><ImagePlus size={22} strokeWidth={1.4} /><span><strong>Dial image</strong><small>{imageName}</small></span><ChevronRight size={16} /><input type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload dial image" onChange={(event) => { imageUpload(event.target.files?.[0]); event.target.value = ''; }} /></label>
              <label className="omni-field">
                Alien profile
                <select value={config.activeAlienId} onChange={(event) => selectDialAlien(event.target.value)}>
                  {OMNITRIX_ALIEN_PRESETS.map((alien) => <option value={alien.id} key={alien.id}>{alien.name}</option>)}
                </select>
              </label>
              {config.watchDisplayMode === 'classic' && <button type="button" className="omni-btn omni-wide" onClick={previewDial}>Preview dial</button>}
              <label className="omni-field">Reel title<input value={config.alienName} maxLength={38} onChange={(event) => patch({ alienName: event.target.value })} /></label>
              <div className="omni-two-fields"><label className="omni-field">Species<input value={config.alienSpecies} maxLength={35} onChange={(event) => patch({ alienSpecies: event.target.value })} /></label><label className="omni-field">Homeworld<input value={config.alienHomeworld} maxLength={35} onChange={(event) => patch({ alienHomeworld: event.target.value })} /></label></div>
            </>}
            {tab === 'style' && <>
              <div className="omni-section-head"><h2>An unmistakable identity.</h2><p>Electric lime, deep graphite and a clean cinematic title treatment.</p></div>
              <span className="omni-label">Watch presentation</span><div className="omni-style-options">{([{ id: 'classic', label: 'Classic dial', image: '/assets/omnitrix_watch_clean_base.png', note: 'Original series' }, { id: 'hologram', label: 'Hologram', image: '/assets/omnitrix_wrist_clean.png', note: 'Alien Force' }] as const).map((item) => <button key={item.id} className={config.watchDisplayMode === item.id ? 'selected' : ''} aria-pressed={config.watchDisplayMode === item.id} onClick={() => patch({ watchDisplayMode: item.id })}><img src={item.image} alt="" /><span>{item.label}{config.watchDisplayMode === item.id && <Check size={13} />}</span><small>{item.note}</small></button>)}</div>
              <label className="omni-toggle"><span>Silhouette on dial<small>Use a transparent image for a solid silhouette.</small></span><input type="checkbox" checked={silhouette} onChange={(event) => { setSilhouette(event.target.checked); stageRef.current?.hud.setDialImageSilhouette(event.target.checked); }} /></label>
              <div className="omni-note"><span className="omni-note-swatch" /><div><strong>Omnitrix signature</strong><p>The title and green flash are included in your exported reel.</p></div></div>
            </>}
            {tab === 'motion' && <>
              <div className="omni-section-head"><h2>A reveal with intention.</h2><p>A front-facing hold, a smooth orbit, then a composed finish.</p></div>
              <div className="omni-field"><label htmlFor="omni-speed">Rotation <span>{config.turntableSpeed.toFixed(2)}×</span></label><input id="omni-speed" type="range" min="0.5" max="1.5" step="0.25" value={config.turntableSpeed} onChange={(event) => patch({ turntableSpeed: Number(event.target.value) })} /><small>1× completes one full turn in the reveal.</small></div>
              <span className="omni-label">Rotation direction</span><div className="omni-segment">{([1, -1] as const).map((direction) => <button key={direction} aria-pressed={config.turntableDirection === direction} className={config.turntableDirection === direction ? 'selected' : ''} onClick={() => patch({ turntableDirection: direction })}><RotateCw size={15} style={{ transform: direction === -1 ? 'scaleX(-1)' : undefined }} />{direction === 1 ? 'Clockwise' : 'Counterclockwise'}</button>)}</div>
              <label className="omni-toggle"><span>Wireframe<small>Show the model’s geometry.</small></span><input type="checkbox" checked={config.wireframe} onChange={(event) => patch({ wireframe: event.target.checked })} /></label>
              <div className="omni-field"><label htmlFor="omni-volume">Sound level <span>{Math.round(config.masterVolume * 100)}%</span></label><input id="omni-volume" type="range" min="0" max="1" step="0.05" value={config.masterVolume} onChange={(event) => patch({ masterVolume: Number(event.target.value) })} /></div>
              <button className="omni-btn omni-wide" onClick={() => seek(7.55)}><Play size={14} /> Inspect the 3D reveal <ChevronRight size={14} /></button>
            </>}
          </fieldset>
          <div className="omni-inspector-footer"><span className="omni-status-dot" /><span>Made for Reels, Shorts & Stories</span></div>
        </aside>}
      </div>

      {!clean && <SequenceTimeline time={time} disabled={progress !== null} seek={seek} />}
      {error && <div role="alert" className="omni-toast omni-error"><span>{error}</span><button className="omni-icon" onClick={() => setError('')} aria-label="Dismiss error"><X size={15} /></button></div>}
      {download && progress === null && !clean && <div className="omni-toast" role="status"><Check size={17} /><span>Reel ready <small>{download.size}</small></span><a href={download.url} download={download.filename}>Download again <ArrowDownToLine size={14} /></a><button className="omni-icon" onClick={() => setDownload(null)} aria-label="Dismiss download"><X size={15} /></button></div>}
      {progress !== null && <div className="omni-export-overlay"><div role="status"><Loader2 className="omni-spin" size={25} /><h2>Rendering your reel</h2><p>Finishing every frame, including the titles and sound.</p><progress max="1" value={progress} /><span>{Math.round(progress * 100)}%</span><button className="omni-btn" onClick={() => exportAbort.current?.abort()}>Cancel export</button></div></div>}
    </div>
  );
};
