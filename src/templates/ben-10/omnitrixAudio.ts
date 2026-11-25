/**
 * Hydrilla AI — Ben 10 Omnitrix Audio Engine & Procedural SFX Synthesizer
 * ───────────────────────────────────────────────────────────────────────
 * Synthesizes authentic, high-impact Omnitrix sound effects using Web Audio API:
 * - Mechanical Dial Spin ticks (inertial ratchet clicks)
 * - Target DNA Lock chime (resonant dual-tone confirmation)
 * - Omnitrix Core Pop-up & Slamdown impact
 * - Iconic Emerald Transformation Flash (sub-bass boom + plasma lightning discharge)
 * - Ambient alien energy turntable hum
 *
 * Supports both real-time interactive playback and sample-accurate OfflineAudioContext
 * rendering for 60FPS video reel exports.
 */

class OmnitrixAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private isMuted: boolean = false;
  private volume: number = 0.85;

  public customAudioBuffer: AudioBuffer | null = null;
  public audioEnvelope: Float32Array | null = null;
  public customAudioStartTime: number = 0;
  private customSource: AudioBufferSourceNode | null = null;
  public ready: Promise<AudioBuffer | null>;

  constructor() {
    // Preload custom uploaded sound
    this.ready = typeof window === 'undefined'
      ? Promise.resolve(null)
      : this.preloadCustomSound('/assets/omnitrix_transform_sound.mp3');
  }

  public async preloadCustomSound(url: string): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url);
      const arrayBuf = await res.arrayBuffer();
      const ctx = this.initContext();
      const audioBuf = await ctx.decodeAudioData(arrayBuf);
      this.customAudioBuffer = audioBuf;

      // Analyze energy profile of the uploaded audio
      const channelData = audioBuf.getChannelData(0);
      const sampleRate = audioBuf.sampleRate;
      const step = Math.floor(sampleRate * 0.1); // 100ms chunks
      const energyProfile: { time: string; rms: number; peak: number }[] = [];

      for (let i = 0; i < channelData.length; i += step) {
        let sum = 0;
        let peak = 0;
        const end = Math.min(i + step, channelData.length);
        for (let j = i; j < end; j++) {
          const val = Math.abs(channelData[j]);
          sum += val * val;
          if (val > peak) peak = val;
        }
        const rms = Math.sqrt(sum / (end - i));
        const timeSec = (i / sampleRate).toFixed(2);
        energyProfile.push({ time: `${timeSec}s`, rms: Number(rms.toFixed(3)), peak: Number(peak.toFixed(3)) });
      }

      // Pre-compute 10ms envelope for audio-reactive blinking lights
      const envChunk = Math.floor(sampleRate * 0.01); // 10ms
      const numPoints = Math.ceil(channelData.length / envChunk);
      this.audioEnvelope = new Float32Array(numPoints);
      for (let i = 0; i < numPoints; i++) {
        const start = i * envChunk;
        const end = Math.min(start + envChunk, channelData.length);
        let maxVal = 0;
        for (let j = start; j < end; j++) {
          const v = Math.abs(channelData[j]);
          if (v > maxVal) maxVal = v;
        }
        // Normalize: peak of the audio is ~0.24, scale to 0..1 range with punchy response
        this.audioEnvelope[i] = Math.min(1.0, Math.pow(maxVal / 0.22, 1.15));
      }

      console.log('=== UPLOADED OMNITRIX AUDIO PROFILE ===');
      console.log('Duration:', audioBuf.duration.toFixed(3), 's, SampleRate:', sampleRate);
      (window as any).__omnitrixAudioProfile = {
        duration: audioBuf.duration,
        sampleRate,
        profile: energyProfile,
      };

      return audioBuf;
    } catch (e) {
      console.warn('Could not preload custom audio:', e);
      return null;
    }
  }

  public getAudioEnergyAtTime(timeSec: number): number {
    if (!this.audioEnvelope || timeSec < 0) return 0;
    const index = Math.floor(timeSec * 100);
    if (index >= this.audioEnvelope.length) return 0;
    return this.audioEnvelope[index];
  }

  public getCurrentAudioEnergy(): number {
    if (this.customSource && this.ctx) {
      const elapsed = this.ctx.currentTime - this.customAudioStartTime;
      return this.getAudioEnergyAtTime(elapsed);
    }
    return 0;
  }

  public playCustomAudio(startTime = 0): AudioBufferSourceNode | null {
    if (this.isMuted || !this.customAudioBuffer) return null;
    try {
      this.stopCustomAudio();
      const ctx = this.initContext();
      const source = ctx.createBufferSource();
      source.buffer = this.customAudioBuffer;
      source.connect(this.masterGain!);
      source.start(0, startTime);
      this.customAudioStartTime = ctx.currentTime - startTime;
      this.customSource = source;
      return source;
    } catch {
      return null;
    }
  }

  public stopCustomAudio() {
    if (this.customSource) {
      try {
        this.customSource.stop();
        this.customSource.disconnect();
      } catch {}
      this.customSource = null;
    }
  }

  private initContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  /**
   * Dial ratchet tick - plays as the Omnitrix dial spins
   */
  public playDialTick(pitchFactor = 1.0) {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // High-pitched mechanical snap
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1200 * pitchFactor, now);
      osc.frequency.exponentialRampToValueAtTime(320 * pitchFactor, now + 0.035);

      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1400 * pitchFactor, now);
      filter.Q.setValueAtTime(4.0, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.35, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now);
      osc.stop(now + 0.045);
    } catch {}
  }

  /**
   * Target Lock-in Chime - DNA Sequence Verified
   */
  public playDialLock() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // Dual-tone high-tech ping
      [1450, 2180].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + idx * 0.08 + 0.18);

        gain.gain.setValueAtTime(0.001, now + idx * 0.08);
        gain.gain.linearRampToValueAtTime(0.4, now + idx * 0.08 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);

        osc.connect(gain);
        gain.connect(this.masterGain!);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.38);
      });
    } catch {}
  }

  /**
   * Omnitrix Core Pop-up sound
   */
  public playCorePopUp() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.22);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      filter.frequency.linearRampToValueAtTime(1800, now + 0.22);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.3, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {}
  }

  /**
   * Core Slamdown mechanical punch
   */
  public playCoreSlam() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // Heavy punch transient
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.12);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.85, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc.connect(gain);
      gain.connect(this.masterGain!);

      osc.start(now);
      osc.stop(now + 0.28);
    } catch {}
  }

  /**
   * THE ICONIC EMERALD TRANSFORMATION FLASH SFX!
   * Combines sub-bass boom + electrical lightning zap + rising energy roar
   */
  public playTransformationFlash() {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // 1. Massive Sub-Bass Impact Boom (42Hz)
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(130, now);
      subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
      subOsc.frequency.linearRampToValueAtTime(32, now + 0.9);

      subGain.gain.setValueAtTime(0.001, now);
      subGain.gain.linearRampToValueAtTime(0.9, now + 0.015);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

      subOsc.connect(subGain);
      subGain.connect(this.masterGain!);
      subOsc.start(now);
      subOsc.stop(now + 1.25);

      // 2. High-Tech Energy Riser & Whoosh
      const riseOsc = ctx.createOscillator();
      const riseGain = ctx.createGain();
      const riseFilter = ctx.createBiquadFilter();

      riseOsc.type = 'sawtooth';
      riseOsc.frequency.setValueAtTime(95, now);
      riseOsc.frequency.exponentialRampToValueAtTime(980, now + 0.45);
      riseOsc.frequency.exponentialRampToValueAtTime(180, now + 1.1);

      riseFilter.type = 'lowpass';
      riseFilter.frequency.setValueAtTime(300, now);
      riseFilter.frequency.exponentialRampToValueAtTime(4500, now + 0.35);
      riseFilter.frequency.exponentialRampToValueAtTime(800, now + 1.0);
      riseFilter.Q.setValueAtTime(5.5, now);

      riseGain.gain.setValueAtTime(0.001, now);
      riseGain.gain.linearRampToValueAtTime(0.65, now + 0.08);
      riseGain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

      riseOsc.connect(riseFilter);
      riseFilter.connect(riseGain);
      riseGain.connect(this.masterGain!);
      riseOsc.start(now);
      riseOsc.stop(now + 1.2);

      // 3. Lightning Plasma Sizzle Burst (Noise buffer)
      const noiseLen = Math.floor(ctx.sampleRate * 0.7);
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.25));
      }
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuf;

      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(2200, now);
      noiseFilter.frequency.exponentialRampToValueAtTime(850, now + 0.55);
      noiseFilter.Q.setValueAtTime(3.0, now);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.001, now);
      noiseGain.gain.linearRampToValueAtTime(0.45, now + 0.02);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

      noiseSource.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain!);
      noiseSource.start(now);
      noiseSource.stop(now + 0.7);

    } catch {}
  }

  /**
   * Ambient sci-fi energy turntable drone
   */
  public startAmbientHum() {
    if (this.isMuted) return;
    this.stopAmbientHum();
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      this.ambientGain = ctx.createGain();
      this.ambientGain.gain.setValueAtTime(0.001, now);
      this.ambientGain.gain.linearRampToValueAtTime(0.2, now + 0.6);
      this.ambientGain.connect(this.masterGain!);

      // Sub drone
      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(55, now); // A1 note
      osc1.connect(this.ambientGain);
      osc1.start(now);
      this.ambientOscs.push(osc1);

      // Harmonic flutter
      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(110, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(320, now);
      osc2.connect(filter);
      filter.connect(this.ambientGain);
      osc2.start(now);
      this.ambientOscs.push(osc2);
    } catch {}
  }

  public stopAmbientHum() {
    if (this.ambientGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.ambientGain.gain.setTargetAtTime(0.001, now, 0.2);
        setTimeout(() => {
          this.ambientOscs.forEach(o => {
            try { o.stop(); o.disconnect(); } catch {}
          });
          this.ambientOscs = [];
          this.ambientGain?.disconnect();
          this.ambientGain = null;
        }, 300);
      } catch {}
    }
  }
}

export const omnitrixAudio = new OmnitrixAudioEngine();

/**
 * Procedural Offline Audio Renderer for Video Reel Exports
 * Generates an AudioBuffer matching the exact sequence timing:
 * - 0.0s - 1.8s: Dial spin ratchet ticks
 * - 1.8s: Target locked chime
 * - 2.2s: Core slam
 * - 2.3s: Massive emerald explosion & sub-bass flash
 * - 3.2s -> end: Ambient sci-fi energy drone & rhythmic pulse
 */
export async function renderOmnitrixExportAudio(totalDuration = 7.008): Promise<AudioBuffer> {
  const sampleRate = 48000;

  // If authentic uploaded sound exists, render it with sample accuracy
  if (omnitrixAudio.customAudioBuffer) {
    const customBuf = omnitrixAudio.customAudioBuffer;
    const dur = Math.max(totalDuration, customBuf.duration);
    const ctx = new OfflineAudioContext(2, Math.floor(sampleRate * dur), sampleRate);
    const src = ctx.createBufferSource();
    src.buffer = customBuf;
    src.connect(ctx.destination);
    src.start(0);

    // If export extends beyond 7s (for the rotating 3D model reveal), add subtle turntable hero drone
    if (dur > customBuf.duration + 0.1) {
      const droneStart = customBuf.duration - 0.25;
      const droneGain = ctx.createGain();
      droneGain.gain.setValueAtTime(0.001, droneStart);
      droneGain.gain.linearRampToValueAtTime(0.24, droneStart + 0.6);
      droneGain.gain.setValueAtTime(0.24, dur - 0.5);
      droneGain.gain.linearRampToValueAtTime(0.001, dur);

      const droneOsc = ctx.createOscillator();
      droneOsc.type = 'sine';
      droneOsc.frequency.setValueAtTime(55, droneStart);
      droneOsc.connect(droneGain);
      droneGain.connect(ctx.destination);
      droneOsc.start(droneStart);
      droneOsc.stop(dur);
    }

    return await ctx.startRendering();
  }

  const ctx = new OfflineAudioContext(2, Math.floor(sampleRate * totalDuration), sampleRate);

  // 1. Dial ratchet ticks from 0.2s to 1.7s
  const tickTimes = [0.2, 0.45, 0.68, 0.88, 1.06, 1.22, 1.36, 1.48, 1.58, 1.66, 1.73];
  tickTimes.forEach(t => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1300, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.03);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1500, t);
    filter.Q.setValueAtTime(4.0, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.3, t + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.038);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  });

  // 2. Lock Chime at 1.85s
  [1500, 2250].forEach((freq, idx) => {
    const t = 1.85 + idx * 0.09;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.38, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.35);
  });

  // 3. Core Slam impact at 2.2s
  {
    const t = 2.2;
    const slamOsc = ctx.createOscillator();
    const slamGain = ctx.createGain();
    slamOsc.type = 'sine';
    slamOsc.frequency.setValueAtTime(180, t);
    slamOsc.frequency.exponentialRampToValueAtTime(40, t + 0.12);

    slamGain.gain.setValueAtTime(0.001, t);
    slamGain.gain.linearRampToValueAtTime(0.85, t + 0.006);
    slamGain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    slamOsc.connect(slamGain);
    slamGain.connect(ctx.destination);
    slamOsc.start(t);
    slamOsc.stop(t + 0.28);
  }

  // 4. Massive Emerald Flash at 2.3s
  {
    const t = 2.3;
    // Sub Boom
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(140, t);
    subOsc.frequency.exponentialRampToValueAtTime(42, t + 0.16);
    subOsc.frequency.linearRampToValueAtTime(32, t + 1.2);

    subGain.gain.setValueAtTime(0.001, t);
    subGain.gain.linearRampToValueAtTime(0.9, t + 0.015);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);

    subOsc.connect(subGain);
    subGain.connect(ctx.destination);
    subOsc.start(t);
    subOsc.stop(t + 1.45);

    // Energy Riser
    const riseOsc = ctx.createOscillator();
    const riseGain = ctx.createGain();
    const riseFilter = ctx.createBiquadFilter();

    riseOsc.type = 'sawtooth';
    riseOsc.frequency.setValueAtTime(100, t);
    riseOsc.frequency.exponentialRampToValueAtTime(1100, t + 0.4);
    riseOsc.frequency.exponentialRampToValueAtTime(200, t + 1.2);

    riseFilter.type = 'lowpass';
    riseFilter.frequency.setValueAtTime(350, t);
    riseFilter.frequency.exponentialRampToValueAtTime(5000, t + 0.35);
    riseFilter.frequency.exponentialRampToValueAtTime(800, t + 1.1);

    riseGain.gain.setValueAtTime(0.001, t);
    riseGain.gain.linearRampToValueAtTime(0.65, t + 0.08);
    riseGain.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    riseOsc.connect(riseFilter);
    riseFilter.connect(riseGain);
    riseGain.connect(ctx.destination);
    riseOsc.start(t);
    riseOsc.stop(t + 1.25);
  }

  // 5. Turntable Drone & Subtle Pulse (from 3.2s to end)
  {
    const droneStart = 3.2;
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.001, droneStart);
    droneGain.gain.linearRampToValueAtTime(0.24, droneStart + 0.5);
    droneGain.gain.setValueAtTime(0.24, totalDuration - 0.5);
    droneGain.gain.linearRampToValueAtTime(0.001, totalDuration);

    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(55, droneStart);
    droneOsc.connect(droneGain);
    droneGain.connect(ctx.destination);
    droneOsc.start(droneStart);
    droneOsc.stop(totalDuration);

    // Subtle rhythmic pulse every 0.6 seconds (100 BPM)
    for (let time = droneStart + 0.4; time < totalDuration - 0.2; time += 0.6) {
      const pulseOsc = ctx.createOscillator();
      const pulseGain = ctx.createGain();
      pulseOsc.type = 'sine';
      pulseOsc.frequency.setValueAtTime(88, time);
      pulseOsc.frequency.exponentialRampToValueAtTime(36, time + 0.14);

      pulseGain.gain.setValueAtTime(0.001, time);
      pulseGain.gain.linearRampToValueAtTime(0.25, time + 0.01);
      pulseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

      pulseOsc.connect(pulseGain);
      pulseGain.connect(ctx.destination);
      pulseOsc.start(time);
      pulseOsc.stop(time + 0.22);
    }
  }

  return await ctx.startRendering();
}
