import { Download, Eye, Film, Maximize2, Minimize2, MousePointer2, Pause, Play, SkipBack, Video } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import type { ExportedVideo } from '../exportVideo';
import { ASPECTS, frameTime, type Aspect } from '../project';
import { Action, Choice, IconAction, RangeField } from './Fields';

type Result = Omit<ExportedVideo, 'blob'> & { url: string };

const aspectOptions = Object.keys(ASPECTS).map((aspect) => ({ value: aspect as Aspect, label: aspect }));
const durations = [3, 6, 10, 15, 20].map((value) => ({ value: String(value), label: `${value}s` }));

export function Viewport({
  canvas, aspect, onAspect, time, duration, onDuration, onSeek, playing, onPlay, clean, onExit, onEnter,
  status, result, viewingExport, onViewExport,
}: {
  canvas: RefObject<HTMLCanvasElement | null>; aspect: Aspect; onAspect: (aspect: Aspect) => void;
  time: number; duration: number; onDuration: (duration: number) => void; onSeek: (time: number) => void; playing: boolean;
  onPlay: () => void; clean: boolean; onExit: () => void; onEnter: () => void;
  status: 'loading' | 'ready' | 'unavailable'; result: Result | null; viewingExport: boolean; onViewExport: (show: boolean) => void;
}) {
  const preview = viewingExport && result;
  const video = useRef<HTMLVideoElement>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);

  function toggleVideo() {
    const player = video.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => setVideoPlaying(false));
    else player.pause();
  }

  return (
    <section className="ms-viewport" aria-label="Viewport">
      {!clean && (
        <div className="ms-viewport-bar">
          <div className="ms-view-tabs">
            <Action aria-pressed={!preview} onClick={() => onViewExport(false)}><Video size={15} /> Live canvas</Action>
            {result && <Action aria-pressed={!!preview} onClick={() => onViewExport(true)}><Film size={15} /> Exported video</Action>}
          </div>
          <div className="ms-viewport-actions">
            {preview ? (
              <a className="ms-button ms-primary ms-download" href={preview.url} download={`hydrilla-model-showcase.${preview.format}`}>
                <Download size={15} /> Download <span>{preview.format.toUpperCase()}</span>
              </a>
            ) : <Choice label="Aspect ratio" value={aspect} options={aspectOptions} compact onChange={onAspect} />}
            <IconAction icon={Maximize2} label="Focus viewport" onClick={onEnter} />
          </div>
        </div>
      )}

      <div className="ms-viewport-workspace">
        <div className="ms-viewport-fit">
          <div className="ms-frame" data-aspect={aspect} data-status={status}>
            {status !== 'ready' && <img className="ms-scene-still" src="/demo/model-showcase-preview.jpg" alt="Three demo models on individual plinths" />}
            <canvas className="ms-canvas" ref={canvas} aria-label="Interactive 3D scene" aria-hidden={status !== 'ready'} />
          </div>
          {!preview && status !== 'ready' && (
            <div className="ms-canvas-message" role="status">{status === 'loading' ? 'Loading 3D canvas…' : 'The 3D canvas needs WebGL 2. Reload with hardware acceleration enabled.'}</div>
          )}
          {preview && <video className="ms-export-preview" ref={video} key={preview.url} src={preview.url} playsInline preload="metadata"
            aria-label="Exported video preview" onLoadedMetadata={(event) => {
              const player = event.currentTarget;
              setVideoDuration(Number.isFinite(player.duration) ? player.duration : duration);
              setVideoTime(0);
              setVideoPlaying(false);
            }}
            onTimeUpdate={(event) => setVideoTime(event.currentTarget.currentTime)} onPlay={() => setVideoPlaying(true)} onPause={() => setVideoPlaying(false)} />}

        </div>
        {!clean && !preview && status === 'ready' && (
          <div className="ms-orbit-hint"><MousePointer2 size={13} /> <span>Drag to orbit</span><i /><span>Scroll to zoom</span><i /><span>Right-drag to pan</span></div>
        )}
      </div>

      {clean && <IconAction icon={Minimize2} label="Exit preview" className="ms-preview-exit" onClick={onExit} />}
      {preview ? (
        <div className="ms-transport ms-export-transport">
          <IconAction icon={videoPlaying ? Pause : Play} className="ms-play"
            label={videoPlaying ? 'Pause exported video' : 'Play exported video'} onClick={toggleVideo} />
          <span className="ms-timecode">{frameTime(videoTime)} <span>/ {frameTime(videoDuration)}</span></span>
          <RangeField label="Exported video position" value={Math.min(videoTime, videoDuration)} min={0} max={videoDuration || 1} step={.01}
            onChange={(next) => { if (video.current) video.current.currentTime = next; }} timeline />
          {!clean && <span className="ms-video-details">{preview.width} × {preview.height} · {preview.fps} fps</span>}
        </div>
      ) : !clean && (
        <div className="ms-transport">
          <IconAction icon={SkipBack} label="Go to start" onClick={() => onSeek(0)} disabled={status !== 'ready'} />
          <IconAction icon={playing ? Pause : Play} className="ms-play" label={playing ? 'Pause animation' : 'Play animation'} onClick={onPlay} disabled={status !== 'ready'} />
          <span className="ms-timecode">{frameTime(time)} <span>/ {frameTime(duration)}</span></span>
          <RangeField label="Timeline position" value={time} min={0} max={duration} step={.01} onChange={onSeek} timeline />
          <Choice label="Video duration" value={String(duration)} options={durations} compact onChange={(value) => onDuration(Number(value))} />
          <IconAction icon={Eye} label="Preview only" className="ms-transport-preview" onClick={onEnter} />
        </div>
      )}
    </section>
  );
}
