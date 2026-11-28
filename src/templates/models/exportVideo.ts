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
  stage: Pick<ModelStage, 'beginExport'>, aspect: Aspect, duration: number, settings: ExportSettings,
  onProgress: (value: number) => void, signal: AbortSignal,
): Promise<ExportedVideo> {
  const { BufferTarget, CanvasSource, Mp4OutputFormat, Output, Quality, WebMOutputFormat, canEncodeVideo } = await import('mediabunny');
  const { width, height } = videoSize(aspect, settings.resolution);
  const { fps } = settings;
  const quality = new Quality({ bitrate: Math.round(width * height * fps * .22), bitrateMode: 'variable' });
  const options = { quality, latencyMode: 'quality' as const };
  const codecs = settings.format === 'mp4' ? ['avc', 'vp9', 'vp8'] as const : ['vp9', 'vp8'] as const;
  const supported: (typeof codecs)[number][] = [];
  for (const codec of codecs) {
    signal.throwIfAborted();
    if (await canEncodeVideo(codec, { ...options, width, height, frameRate: fps })) supported.push(codec);
  }
  signal.throwIfAborted();
  if (!supported.length) throw new Error('This browser cannot encode every frame at these settings. Try Full HD or 30 fps.');

  const capture = await stage.beginExport(width, height, signal);
  let lastError: unknown;
  try {
    for (const codec of supported) {
      signal.throwIfAborted();
      const format = codec === 'avc' ? 'mp4' : 'webm';
      const target = new BufferTarget();
      const output = new Output({ format: format === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
      try {
        const source = new CanvasSource(capture.canvas, { codec, ...options, keyFrameInterval: 2 });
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
        lastError = error;
        await output.cancel().catch(() => undefined);
        signal.throwIfAborted();
        onProgress(0);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('The browser could not encode this video.');
  } finally {
    capture.restore();
  }
}
