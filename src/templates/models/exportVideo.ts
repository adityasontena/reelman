import type { ModelStage } from './ModelStage';
import type { Aspect } from './project';

export type ExportSettings = { resolution: '1080' | '2160'; fps: 30 | 60; format: 'mp4' | 'webm' };
export type ExportedVideo = { blob: Blob; format: 'mp4' | 'webm'; width: number; height: number; fps: number };

export function videoSize(aspect: Aspect, resolution: ExportSettings['resolution']) {
  const short = Number(resolution);
  const long = short * 16 / 9;
  return {
    width: aspect === '16:9' ? long : short,
    height: aspect === '9:16' ? long : short,
  };
}

export async function exportVideo(
  stage: ModelStage, aspect: Aspect, duration: number, settings: ExportSettings,
  onProgress: (value: number) => void, signal: AbortSignal,
): Promise<ExportedVideo> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, WebMOutputFormat, canEncodeVideo } = await import('mediabunny');
  const { width, height } = videoSize(aspect, settings.resolution);
  const { fps } = settings;
  const bitrate = Math.round(width * height * fps * .17);
  const config = { width, height, bitrate };
  const formats = settings.format === 'mp4' ? ['mp4', 'webm'] as const : ['webm'] as const;
  for (const format of formats) {
    signal.throwIfAborted();
    const codec = format === 'mp4' ? 'avc' : 'vp9';
    if (!await canEncodeVideo(codec, config)) continue;
    signal.throwIfAborted();

    const target = new BufferTarget();
    const output = new Output({ format: format === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
    const capture = stage.beginExport(width, height);
    try {
      const source = new CanvasSource(capture.canvas, { codec, bitrate, latencyMode: 'quality' });
      output.addVideoTrack(source, { frameRate: fps });
      await output.start();
      const frames = Math.round(duration * fps);
      for (let frame = 0; frame < frames; frame++) {
        signal.throwIfAborted();
        const time = frame / fps;
        capture.render(time);
        await source.add(time, 1 / fps);
        if (frame % 4 === 0) {
          onProgress(frame / frames * 98);
          await new Promise<void>((resolve) => setTimeout(resolve, 0));
        }
      }
      source.close();
      await output.finalize();
      signal.throwIfAborted();
      if (!target.buffer) throw new Error('The video encoder produced no file.');
      const blob = new Blob([target.buffer], { type: format === 'mp4' ? 'video/mp4' : 'video/webm' });
      onProgress(100);
      return { blob, format, width, height, fps };
    } catch (error) {
      await output.cancel();
      if (signal.aborted || format === 'webm') throw error;
      onProgress(0);
    } finally {
      capture.restore();
    }
  }

  signal.throwIfAborted();
  return recordRealtime(stage, duration, settings, width, height, onProgress, signal);
}

function recordRealtime(
  stage: ModelStage, duration: number, settings: ExportSettings, width: number, height: number,
  onProgress: (value: number) => void, signal: AbortSignal,
): Promise<ExportedVideo> {
  const options = settings.format === 'mp4'
    ? ['video/mp4;codecs=avc1', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8']
    : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8'];
  const mimeType = typeof MediaRecorder === 'undefined' ? undefined : options.find((option) => MediaRecorder.isTypeSupported(option));
  if (!mimeType) throw new Error('Video encoding is unavailable for this format in this browser.');
  const frameRate = settings.fps;
  const format = mimeType.startsWith('video/mp4') ? 'mp4' : 'webm';
  const capture = stage.beginExport(width, height);
  let stream: MediaStream | undefined;

  return new Promise<ExportedVideo>((resolve, reject) => {
    signal.throwIfAborted();
    capture.render(0);
    stream = capture.canvas.captureStream(frameRate);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: Math.round(width * height * frameRate * .17) });
    const chunks: Blob[] = [];
    let animation = 0;
    const abort = () => {
      if (recorder.state !== 'inactive') recorder.stop();
      reject(signal.reason);
    };
    const cleanup = () => {
      cancelAnimationFrame(animation);
      signal.removeEventListener('abort', abort);
    };
    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.onerror = () => {
      cleanup();
      reject(new Error('The browser stopped recording the canvas.'));
    };
    recorder.onstop = () => {
      cleanup();
      if (signal.aborted) return;
      const blob = new Blob(chunks, { type: recorder.mimeType });
      if (!blob.size) {
        reject(new Error('The recording produced no video.'));
        return;
      }
      onProgress(100);
      resolve({ blob, format, width, height, fps: frameRate });
    };

    recorder.start();
    signal.addEventListener('abort', abort, { once: true });
    let previousFrame = -1;
    const start = performance.now();
    const tick = (now: number) => {
      const seconds = (now - start) / 1000;
      if (seconds >= duration) {
        recorder.stop();
        return;
      }
      const frame = Math.floor(seconds * frameRate);
      if (frame !== previousFrame) {
        previousFrame = frame;
        try {
          capture.render(frame / frameRate);
        } catch (error) {
          cleanup();
          recorder.stop();
          reject(error);
          return;
        }
        onProgress(seconds / duration * 99);
      }
      animation = requestAnimationFrame(tick);
    };
    animation = requestAnimationFrame(tick);
  }).finally(() => {
    stream?.getTracks().forEach((track) => track.stop());
    capture.restore();
  });
}
