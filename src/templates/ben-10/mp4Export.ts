/** H.264/AAC MP4 encoding with FastStart metadata and bounded video queueing. */

import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

export interface Mp4RecorderSession {
  captureFrame: (frameIndex: number) => void;
  finalize: () => Promise<Blob>;
  cancel: () => void;
  waitForCapacity: () => Promise<void>;
}

export interface StartMp4ExportOptions {
  sourceCanvas: HTMLCanvasElement;
  audioBuffer: AudioBuffer;
  totalDuration: number;
  fps?: number;
  width?: number;
  height?: number;
  videoBitrate?: number;
}

export function isWebCodecsMp4Supported(): boolean {
  return typeof VideoEncoder !== 'undefined' && typeof AudioEncoder !== 'undefined';
}

export async function createMp4ExportSession(opts: StartMp4ExportOptions): Promise<Mp4RecorderSession> {
  const {
    sourceCanvas,
    audioBuffer,
    totalDuration,
    fps = 60,
    width = 720,
    height = 1280,
    videoBitrate = 3_500_000,
  } = opts;

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: 'avc',
      width,
      height,
      frameRate: fps,
    },
    audio: {
      codec: 'aac',
      numberOfChannels: 2,
      sampleRate: 48000,
    },
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let encodingError: Error | null = null;
  const videoEncoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (e) => { encodingError = e; },
  });

  videoEncoder.configure({
    codec: 'avc1.420020', // Level 3.2 supports 720x1280 at 60 fps.
    width,
    height,
    bitrate: videoBitrate,
    framerate: fps,
    latencyMode: 'quality',
  });

  const audioEncoder = new AudioEncoder({
    output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
    error: (e) => { encodingError = e; },
  });

  audioEncoder.configure({
    codec: 'mp4a.40.2', // AAC-LC
    numberOfChannels: 2,
    sampleRate: 48000,
    bitrate: 128_000,
  });

  // 1. Encode Audio Track from AudioBuffer
  const sampleRate = audioBuffer.sampleRate;
  const totalSamples = Math.min(audioBuffer.length, Math.floor(totalDuration * sampleRate));
  const chunkSize = 1024;
  const ch0 = audioBuffer.getChannelData(0);
  const ch1 = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : ch0;

  for (let offset = 0; offset < totalSamples; offset += chunkSize) {
    const currentChunk = Math.min(chunkSize, totalSamples - offset);
    // AAC strictly requires exactly 1024 samples per channel (2048 float32s planar)
    const planarData = new Float32Array(chunkSize * 2);
    // Copy available samples; remainder is 0 (silence padding)
    planarData.set(ch0.subarray(offset, offset + currentChunk), 0);
    planarData.set(ch1.subarray(offset, offset + currentChunk), chunkSize);

    const audioData = new AudioData({
      format: 'f32-planar',
      sampleRate,
      numberOfChannels: 2,
      numberOfFrames: chunkSize, // Always 1024 for AAC!
      timestamp: Math.round((offset / sampleRate) * 1_000_000),
      data: planarData,
    });

    audioEncoder.encode(audioData);
    audioData.close();
  }

  // 2. Offscreen intermediate canvas (720x1280)
  const encodeCanvas = document.createElement('canvas');
  encodeCanvas.width = width;
  encodeCanvas.height = height;
  const encodeCtx = encodeCanvas.getContext('2d', { alpha: false });
  if (!encodeCtx) throw new Error('Could not create intermediate encoding context');

  let isCanceled = false;

  return {
    waitForCapacity: async () => {
      while (videoEncoder.encodeQueueSize > 6) {
        if (encodingError) throw encodingError;
        await new Promise((resolve) => setTimeout(resolve, 4));
      }
      if (encodingError) throw encodingError;
    },
    captureFrame: (frameIndex: number) => {
      if (isCanceled) return;
      if (encodingError) throw encodingError;
      encodeCtx.drawImage(sourceCanvas, 0, 0, width, height);
      const frame = new VideoFrame(encodeCanvas, {
        timestamp: Math.round(frameIndex * 1_000_000 / fps),
        duration: Math.round((frameIndex + 1) * 1_000_000 / fps) - Math.round(frameIndex * 1_000_000 / fps),
      });
      videoEncoder.encode(frame, { keyFrame: frameIndex % fps === 0 });
      frame.close();
    },

    finalize: async (): Promise<Blob> => {
      if (isCanceled) throw new Error('Recording was canceled');
      await videoEncoder.flush();
      await audioEncoder.flush();
      if (encodingError) throw encodingError;
      videoEncoder.close();
      audioEncoder.close();
      muxer.finalize();
      return new Blob([target.buffer], { type: 'video/mp4' });
    },

    cancel: () => {
      isCanceled = true;
      try {
        videoEncoder.close();
        audioEncoder.close();
      } catch {}
    },
  };
}
