import { createMp4ExportSession, isWebCodecsMp4Supported } from './mp4Export';
import { omnitrixAudio, renderOmnitrixExportAudio } from './omnitrixAudio';
import { OMNITRIX_TIMING } from './omnitrixTimeline';
import type { OmnitrixThreeStage } from './omnitrixThreeScene';

export async function exportOmnitrix(stage: OmnitrixThreeStage, sound: boolean, volume: number,
  signal: AbortSignal, onProgress: (progress: number) => void): Promise<Blob> {
  const duration = OMNITRIX_TIMING.duration;
  const fps = 60;
  await omnitrixAudio.ready;
  const audio = await renderOmnitrixExportAudio(duration);
  for (let channel = 0; channel < audio.numberOfChannels; channel++) {
    const samples = audio.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] *= sound ? volume : 0;
  }
  stage.pause();
  stage.setExportMode(true);
  try {
    if (isWebCodecsMp4Supported()) {
      const session = await createMp4ExportSession({ sourceCanvas: stage.getCanvas(), audioBuffer: audio,
        totalDuration: duration, fps, width: 720, height: 1280, videoBitrate: 6_000_000 });
      try {
        const frames = Math.round(duration * fps);
        for (let index = 0; index < frames; index++) {
          if (signal.aborted) throw new Error('Export cancelled.');
          await session.waitForCapacity();
          stage.renderAt(index / fps);
          session.captureFrame(index);
          if (index % 6 === 0) {
            onProgress(index / frames);
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        }
        const blob = await session.finalize();
        onProgress(1);
        return blob;
      } catch (error) { session.cancel(); throw error; }
    }
    // Browsers without WebCodecs retain a real-time recording path.
    if (typeof MediaRecorder === 'undefined') throw new Error('Video export is unavailable in this browser. Try Chrome or Edge.');
    const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((type) => MediaRecorder.isTypeSupported(type));
    if (!mime) throw new Error('This browser has no supported video encoder.');
    const context = new AudioContext();
    await context.resume();
    const destination = context.createMediaStreamDestination();
    const source = context.createBufferSource(); source.buffer = audio; source.connect(destination);
    const stream = stage.getCanvas().captureStream(fps);
    destination.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
    const recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
    const chunks: Blob[] = [];
    let raf = 0;
    try {
      return await new Promise<Blob>((resolve, reject) => {
        const abort = () => { if (recorder.state !== 'inactive') recorder.stop(); reject(new Error('Export cancelled.')); };
        signal.addEventListener('abort', abort, { once: true });
        recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
        recorder.onerror = () => { signal.removeEventListener('abort', abort); reject(new Error('Video recording failed.')); };
        recorder.onstop = () => { signal.removeEventListener('abort', abort); resolve(new Blob(chunks, { type: mime })); };
        stage.renderAt(0); recorder.start(); source.start();
        const start = performance.now();
        const frame = () => {
          const time = Math.min(duration, (performance.now() - start) / 1000);
          stage.renderAt(time); onProgress(time / duration);
          if (time >= duration) recorder.stop(); else raf = requestAnimationFrame(frame);
        };
        if (signal.aborted) abort(); else raf = requestAnimationFrame(frame);
      });
    } finally {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((track) => track.stop());
      source.stop(); await context.close();
    }
  } finally {
    stage.setExportMode(false);
    stage.seek(OMNITRIX_TIMING.duration);
  }
}
