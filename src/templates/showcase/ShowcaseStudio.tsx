'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AssetDock, type ShowcaseSlot } from './components/AssetDock';
import { DEFAULT_IMAGE_ID, DEFAULT_OUTRO_ID, DEFAULT_STAGE_ID, imageLook, outroLook, stageLook, type ImageId, type OutroId, type StageId } from './looks';
import { DEMO_IMAGES, DEMO_MODEL, MAX_SLOT_COUNT, MIN_SLOT_COUNT, SHOWCASE_DEFAULTS, SLOT_COUNT } from './manifest';
import { DEFAULT_END_MOTION, lockupMotion, writePose, type EndMotionId } from './motion';
import { REEL_4K, recordShowcase } from './recordShowcase';
import { ShowcaseStage } from './components/ShowcaseStage';
import { formatClock, frameAt, totalDuration, type PhaseKind, type TimelineFrame } from './timeline';

interface Props {
  isDark: boolean;
  isCleanMode: boolean;
  onExitCleanMode: () => void;
  showToast: (msg: string) => void;
}

function makeSlot(index: number): ShowcaseSlot {
  return {
    imageUrl: DEMO_IMAGES[index % DEMO_IMAGES.length],
    imageName: `reference-${index + 1}.jpg`,
    modelUrl: DEMO_MODEL,
    modelName: 'sample-model.glb',
    stageId: DEFAULT_STAGE_ID,
    facingDeg: 0,
  };
}

function demoSlots(count = SLOT_COUNT): ShowcaseSlot[] {
  return Array.from({ length: count }, (_, i) => makeSlot(i));
}

function isAudio(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return file.type.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg', 'aac', 'flac'].includes(ext);
}

function isModel(file: File): boolean {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ext === 'glb' || ext === 'gltf';
}

const EMPTY_FRAME: TimelineFrame = frameAt(0, {
  soloDuration: SHOWCASE_DEFAULTS.soloDuration,
  groupDuration: SHOWCASE_DEFAULTS.groupDuration,
  outroDuration: SHOWCASE_DEFAULTS.outroDuration,
  slotCount: SLOT_COUNT,
  rotationSpeed: SHOWCASE_DEFAULTS.rotationSpeed,
});

export const ShowcaseStudio: React.FC<Props> = ({ isDark, isCleanMode, onExitCleanMode, showToast }) => {
  const [slots, setSlots] = useState<ShowcaseSlot[]>(() => demoSlots(SLOT_COUNT));
  const [slotCount, setSlotCount] = useState(SLOT_COUNT);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicName, setMusicName] = useState<string | null>(null);
  const [musicVolume, setMusicVolume] = useState(SHOWCASE_DEFAULTS.musicVolume);
  const [soloDuration, setSoloDuration] = useState(SHOWCASE_DEFAULTS.soloDuration);
  const [groupDuration, setGroupDuration] = useState(SHOWCASE_DEFAULTS.groupDuration);
  const [outroDuration, setOutroDuration] = useState(SHOWCASE_DEFAULTS.outroDuration);
  const [rotationSpeed, setRotationSpeed] = useState(SHOWCASE_DEFAULTS.rotationSpeed);
  const [cardLabel, setCardLabel] = useState(SHOWCASE_DEFAULTS.cardLabel);
  const [outroTitle, setOutroTitle] = useState(SHOWCASE_DEFAULTS.outroTitle);
  const [outroSubtitle, setOutroSubtitle] = useState(SHOWCASE_DEFAULTS.outroSubtitle);
  const [stageId, setStageId] = useState<StageId>(DEFAULT_STAGE_ID);
  const [outroId, setOutroId] = useState<OutroId>(DEFAULT_OUTRO_ID);
  const [motionId, setMotionId] = useState<EndMotionId>(DEFAULT_END_MOTION);
  const [imageId, setImageId] = useState<ImageId>(DEFAULT_IMAGE_ID);
  const [outroImageUrl, setOutroImageUrl] = useState<string | null>(null);
  const [outroImageName, setOutroImageName] = useState<string | null>(null);

  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [phase, setPhase] = useState<PhaseKind>('solo');
  const [soloIndex, setSoloIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recLeft, setRecLeft] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const cardWrapRef = useRef<HTMLDivElement>(null);
  const outroWrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const captureSizeRef = useRef<{ w: number; h: number } | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const mixRef = useRef<{ ctx: AudioContext; dest: MediaStreamAudioDestinationNode } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const pickRef = useRef<{ kind: 'image' | 'model' | 'music' | 'outro'; index: number } | null>(null);
  const imageEls = useRef<HTMLImageElement[]>([]);
  const outroImageEl = useRef<HTMLImageElement | null>(null);
  const blobs = useRef<string[]>([]);

  const phaseRef = useRef<PhaseKind>('solo');
  const indexRef = useRef(0);
  const spinRef = useRef(0);
  const modelOpacityRef = useRef(1);
  const urlsRef = useRef<(string | null)[]>(slots.map((s) => s.modelUrl));
  const facingRef = useRef<number[]>(slots.map((s) => s.facingDeg));
  const slotsRef = useRef(slots);
  slotsRef.current = slots;
  const frameRef = useRef<TimelineFrame>(EMPTY_FRAME);
  const shownStageId = phase === 'solo' ? (slots[soloIndex]?.stageId ?? stageId) : stageId;
  const activeStage = stageLook(shownStageId);
  const activeOutro = outroLook(outroId);
  const activeImage = imageLook(imageId);
  const lookRef = useRef(activeStage);
  lookRef.current = activeStage;
  const copyRef = useRef({ cardLabel, outroTitle, outroSubtitle, stageId, outroId, imageId, motionId });
  copyRef.current = { cardLabel, outroTitle, outroSubtitle, stageId, outroId, imageId, motionId };
  const playRef = useRef({
    playing: false,
    t: 0,
    origin: 0,
    anchor: 0,
    solo: soloDuration,
    group: groupDuration,
    outro: outroDuration,
    spin: rotationSpeed,
    slots: slotCount,
  });

  const duration = useMemo(
    () => totalDuration({ soloDuration, groupDuration, outroDuration, slotCount }),
    [soloDuration, groupDuration, outroDuration, slotCount],
  );

  useEffect(() => {
    playRef.current.solo = soloDuration;
    playRef.current.group = groupDuration;
    playRef.current.outro = outroDuration;
    playRef.current.spin = rotationSpeed;
    playRef.current.slots = slotCount;
    if (playRef.current.t > duration) playRef.current.t = duration;
  }, [soloDuration, groupDuration, outroDuration, rotationSpeed, slotCount, duration]);

  useEffect(() => {
    urlsRef.current = slots.map((s) => s.modelUrl);
    facingRef.current = slots.map((s) => s.facingDeg);
    imageEls.current = imageEls.current.slice(0, slots.length);
    slots.forEach((slot, i) => {
      const img = imageEls.current[i] ?? new Image();
      img.src = slot.imageUrl;
      imageEls.current[i] = img;
    });
  }, [slots]);

  useEffect(() => {
    if (!outroImageUrl) {
      outroImageEl.current = null;
      return;
    }
    const img = outroImageEl.current ?? new Image();
    img.src = outroImageUrl;
    outroImageEl.current = img;
  }, [outroImageUrl]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = musicVolume;
  }, [musicVolume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!musicUrl) {
      audio.pause();
      audio.removeAttribute('src');
      return;
    }
    audio.src = musicUrl;
    audio.loop = true;
    audio.load();
  }, [musicUrl]);

  useEffect(() => () => {
    blobs.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const config = useCallback(() => ({
    soloDuration: playRef.current.solo,
    groupDuration: playRef.current.group,
    outroDuration: playRef.current.outro,
    slotCount: playRef.current.slots,
    rotationSpeed: playRef.current.spin,
  }), []);

  useEffect(() => {
    let raf = 0;
    let lastUi = 0;
    let shownPhase: PhaseKind = 'solo';
    let shownIndex = 0;

    const loop = (now: number) => {
      const clock = playRef.current;
      if (clock.playing) {
        clock.t = clock.origin + (now - clock.anchor) / 1000;
        const total = totalDuration({
          soloDuration: clock.solo,
          groupDuration: clock.group,
          outroDuration: clock.outro,
          slotCount: clock.slots,
        });
        if (clock.t >= total) {
          clock.t = total;
          clock.playing = false;
          audioRef.current?.pause();
          setPlaying(false);
        }
      }

      const frame = frameAt(clock.t, {
        soloDuration: clock.solo,
        groupDuration: clock.group,
        outroDuration: clock.outro,
        slotCount: clock.slots,
        rotationSpeed: clock.spin,
      });
      frameRef.current = frame;
      phaseRef.current = frame.phase;
      indexRef.current = Math.max(0, frame.index);
      spinRef.current = frame.spin;
      const resting = !clock.playing && clock.t < 0.05;
      modelOpacityRef.current = frame.phase === 'outro'
        ? 0
        : (resting && frame.phase === 'solo' ? 1 : frame.modelOpacity);
      const stageNow = stageLook(
        frame.phase === 'solo'
          ? (slotsRef.current[indexRef.current]?.stageId ?? copyRef.current.stageId)
          : copyRef.current.stageId,
      );
      lookRef.current = stageNow;
      if (stageRef.current) {
        stageRef.current.style.background = stageNow.stage;
        const veil = stageRef.current.querySelector<HTMLElement>('[data-vignette]');
        if (veil) veil.style.background = stageNow.vignette;
      }

      if (cardWrapRef.current) {
        const opacity = frame.phase === 'solo' ? (resting ? 1 : frame.cardOpacity) : 0;
        cardWrapRef.current.style.opacity = String(opacity);
      }
      if (outroWrapRef.current) {
        outroWrapRef.current.style.opacity = String(frame.outroOpacity);
        const pose = lockupMotion(copyRef.current.motionId, frame.phase === 'outro' ? frame.local : 0);
        writePose(outroWrapRef.current, 'mark', pose.mark);
        writePose(outroWrapRef.current, 'word', pose.word);
      }

      const phaseChanged = frame.phase !== shownPhase || frame.index !== shownIndex;
      if (phaseChanged || now - lastUi > 100) {
        shownPhase = frame.phase;
        shownIndex = frame.index;
        lastUi = now;
        setPlayhead(frame.time);
        if (phaseChanged) {
          setPhase(frame.phase);
          setSoloIndex(Math.max(0, frame.index));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const ensureMix = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return null;
    if (!mixRef.current) {
      const ctx = new AudioContext();
      const source = ctx.createMediaElementSource(audio);
      const dest = ctx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(ctx.destination);
      mixRef.current = { ctx, dest };
    }
    if (mixRef.current.ctx.state === 'suspended') void mixRef.current.ctx.resume();
    return mixRef.current;
  }, []);

  const syncMusic = useCallback((time: number, shouldPlay: boolean) => {
    const audio = audioRef.current;
    if (!audio || !musicUrl) return;
    if (shouldPlay) ensureMix();
    if (Number.isFinite(audio.duration) && audio.duration > 0) {
      audio.currentTime = time % audio.duration;
    }
    if (shouldPlay) void audio.play().catch(() => undefined);
    else audio.pause();
  }, [musicUrl, ensureMix]);

  const togglePlay = useCallback(() => {
    if (recording) return;
    const clock = playRef.current;
    const total = totalDuration(config());
    if (!clock.playing && clock.t >= total - 0.05) {
      clock.t = 0;
      clock.origin = 0;
    }
    clock.playing = !clock.playing;
    clock.origin = clock.t;
    clock.anchor = performance.now();
    setPlaying(clock.playing);
    syncMusic(clock.t, clock.playing);
  }, [recording, config, syncMusic]);

  const seek = useCallback((time: number) => {
    const clock = playRef.current;
    clock.t = time;
    clock.origin = time;
    clock.anchor = performance.now();
    setPlayhead(time);
    if (clock.playing) syncMusic(time, true);
  }, [syncMusic]);

  const restart = useCallback(() => {
    playRef.current.t = 0;
    playRef.current.origin = 0;
    playRef.current.anchor = performance.now();
    playRef.current.playing = true;
    setPlaying(true);
    setPlayhead(0);
    syncMusic(0, true);
  }, [syncMusic]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Space') {
        e.preventDefault();
        e.stopPropagation();
        togglePlay();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePlay]);

  const takeBlob = (file: File) => {
    const url = URL.createObjectURL(file);
    blobs.current.push(url);
    return url;
  };

  const assignImage = (index: number, file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Use a PNG, JPG, or WEBP image');
      return;
    }
    const url = takeBlob(file);
    setSlots((prev) => prev.map((slot, i) => {
      if (i !== index) return slot;
      if (slot.imageUrl.startsWith('blob:')) URL.revokeObjectURL(slot.imageUrl);
      return { ...slot, imageUrl: url, imageName: file.name };
    }));
  };

  const assignModel = (index: number, file: File) => {
    if (!isModel(file)) {
      showToast('Use a .glb or .gltf model');
      return;
    }
    const url = takeBlob(file);
    setSlots((prev) => prev.map((slot, i) => {
      if (i !== index) return slot;
      if (slot.modelUrl.startsWith('blob:')) URL.revokeObjectURL(slot.modelUrl);
      return { ...slot, modelUrl: url, modelName: file.name };
    }));
    showToast(`Model ${index + 1} ready`);
  };

  const assignMusic = (file: File) => {
    if (!isAudio(file)) {
      showToast('Use an MP3, WAV, or M4A track');
      return;
    }
    const url = takeBlob(file);
    setMusicUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setMusicName(file.name);
    showToast(`Music added: ${file.name}`);
  };

  const assignOutroImage = (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Use a PNG, JPG, or WEBP image');
      return;
    }
    const url = takeBlob(file);
    setOutroImageUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return url;
    });
    setOutroImageName(file.name);
  };

  const clearOutroImage = () => {
    setOutroImageUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setOutroImageName(null);
  };

  const openPicker = (kind: 'image' | 'model' | 'music' | 'outro', index = 0) => {
    pickRef.current = { kind, index };
    const input = fileRef.current;
    if (!input) return;
    input.accept = kind === 'image' || kind === 'outro' ? 'image/*' : kind === 'model' ? '.glb,.gltf' : 'audio/*,.mp3,.wav,.m4a,.ogg,.aac';
    input.value = '';
    input.click();
  };

  const onFile = (file: File | undefined) => {
    const pick = pickRef.current;
    if (!file || !pick) return;
    if (pick.kind === 'image') assignImage(pick.index, file);
    else if (pick.kind === 'outro') assignOutroImage(file);
    else if (pick.kind === 'model') assignModel(pick.index, file);
    else assignMusic(file);
  };

  const ingest = (files: File[]) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    const models = files.filter(isModel);
    const track = files.find(isAudio);
    if (!images.length && !models.length && !track) {
      showToast('Drop images, GLB models, or a music file');
      return;
    }
    if (images.length || models.length) {
      setSlots((prev) => {
        const next = prev.map((slot) => ({ ...slot }));
        images.forEach((file, i) => {
          if (i >= next.length) return;
          if (next[i].imageUrl.startsWith('blob:')) URL.revokeObjectURL(next[i].imageUrl);
          next[i].imageUrl = takeBlob(file);
          next[i].imageName = file.name;
        });
        models.forEach((file, i) => {
          if (i >= next.length) return;
          if (next[i].modelUrl.startsWith('blob:')) URL.revokeObjectURL(next[i].modelUrl);
          next[i].modelUrl = takeBlob(file);
          next[i].modelName = file.name;
        });
        return next;
      });
    }
    if (track) assignMusic(track);
    const parts = [
      images.length ? `${images.length} image${images.length > 1 ? 's' : ''}` : '',
      models.length ? `${models.length} model${models.length > 1 ? 's' : ''}` : '',
      track ? 'music' : '',
    ].filter(Boolean);
    if (parts.length) showToast(`Added ${parts.join(', ')}`);
  };

  const changeSlotCount = (count: number) => {
    if (recording) return;
    const nextCount = Math.min(MAX_SLOT_COUNT, Math.max(MIN_SLOT_COUNT, Math.round(count)));
    if (nextCount === slotCount) return;
    setSlots((prev) => {
      if (nextCount < prev.length) {
        prev.slice(nextCount).forEach((slot) => {
          if (slot.imageUrl.startsWith('blob:')) URL.revokeObjectURL(slot.imageUrl);
          if (slot.modelUrl.startsWith('blob:')) URL.revokeObjectURL(slot.modelUrl);
        });
        return prev.slice(0, nextCount);
      }
      return [...prev, ...Array.from({ length: nextCount - prev.length }, (_, i) => makeSlot(prev.length + i))];
    });
    setSlotCount(nextCount);
    playRef.current.slots = nextCount;
    setSoloIndex((i) => Math.min(i, nextCount - 1));
    const nextDuration = totalDuration({
      soloDuration: playRef.current.solo,
      groupDuration: playRef.current.group,
      outroDuration: playRef.current.outro,
      slotCount: nextCount,
    });
    if (playRef.current.t > nextDuration) {
      playRef.current.t = nextDuration;
      playRef.current.origin = nextDuration;
      setPlayhead(nextDuration);
    }
    showToast(`${nextCount} model${nextCount > 1 ? 's' : ''} in reel`);
  };

  const reset = () => {
    setSlots((prev) => {
      prev.forEach((slot) => {
        if (slot.imageUrl.startsWith('blob:')) URL.revokeObjectURL(slot.imageUrl);
        if (slot.modelUrl.startsWith('blob:')) URL.revokeObjectURL(slot.modelUrl);
      });
      return demoSlots(SLOT_COUNT);
    });
    setSlotCount(SLOT_COUNT);
    playRef.current.slots = SLOT_COUNT;
    setMusicUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setMusicName(null);
    setMusicVolume(SHOWCASE_DEFAULTS.musicVolume);
    setSoloDuration(SHOWCASE_DEFAULTS.soloDuration);
    setGroupDuration(SHOWCASE_DEFAULTS.groupDuration);
    setOutroDuration(SHOWCASE_DEFAULTS.outroDuration);
    setRotationSpeed(SHOWCASE_DEFAULTS.rotationSpeed);
    playRef.current.spin = SHOWCASE_DEFAULTS.rotationSpeed;
    setCardLabel(SHOWCASE_DEFAULTS.cardLabel);
    setOutroTitle(SHOWCASE_DEFAULTS.outroTitle);
    setOutroSubtitle(SHOWCASE_DEFAULTS.outroSubtitle);
    setStageId(DEFAULT_STAGE_ID);
    setOutroId(DEFAULT_OUTRO_ID);
    setMotionId(DEFAULT_END_MOTION);
    setImageId(DEFAULT_IMAGE_ID);
    clearOutroImage();
    playRef.current.playing = false;
    playRef.current.t = 0;
    audioRef.current?.pause();
    setPlaying(false);
    setPlayhead(0);
    setSoloIndex(0);
    showToast('Showcase template restored');
  };

  const handleRecord = async () => {
    if (!canvasRef.current || recording) {
      showToast('The stage is still getting ready');
      return;
    }

    const audio = audioRef.current;
    // Pause live playback — export muxes music offline so seeking cannot break the song.
    audio?.pause();
    setRecording(true);
    setRecLeft(Math.ceil(duration));
    playRef.current.playing = false;
    setPlaying(false);

    // Start from the opening solo so the file is never blank / mid-scrub.
    const opening = frameAt(0, config());
    playRef.current.t = 0;
    playRef.current.origin = 0;
    playRef.current.anchor = performance.now();
    frameRef.current = opening;
    phaseRef.current = opening.phase;
    indexRef.current = Math.max(0, opening.index);
    spinRef.current = opening.spin;
    modelOpacityRef.current = 1;
    lookRef.current = stageLook(slotsRef.current[0]?.stageId ?? copyRef.current.stageId);
    setPlayhead(0);
    setPhase('solo');
    setSoloIndex(0);
    if (cardWrapRef.current) cardWrapRef.current.style.opacity = '1';
    if (outroWrapRef.current) outroWrapRef.current.style.opacity = '0';

    // Force the WebGL buffer to true 4K reel (9:16) for the encode.
    captureSizeRef.current = { w: REEL_4K.w, h: REEL_4K.h };
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    try {
      await recordShowcase({
        threeCanvas: canvasRef.current,
        duration,
        musicUrl,
        musicVolume,
        getSnapshot: () => ({
          frame: frameRef.current,
          image: imageEls.current[Math.max(0, frameRef.current.index)] ?? null,
          cardLabel: copyRef.current.cardLabel,
          outroTitle: copyRef.current.outroTitle,
          outroSubtitle: copyRef.current.outroSubtitle,
          stageId: frameRef.current.phase === 'solo'
            ? (slotsRef.current[Math.max(0, frameRef.current.index)]?.stageId ?? copyRef.current.stageId)
            : copyRef.current.stageId,
          outroId: copyRef.current.outroId,
          motionId: copyRef.current.motionId,
          imageId: copyRef.current.imageId,
          outroImage: outroImageEl.current,
        }),
        onBegin: () => {
          const start = frameAt(0, config());
          playRef.current.t = 0;
          playRef.current.origin = 0;
          playRef.current.anchor = performance.now();
          // Keep the clock parked; export advances time per encoded frame.
          playRef.current.playing = false;
          frameRef.current = start;
          phaseRef.current = start.phase;
          indexRef.current = Math.max(0, start.index);
          spinRef.current = start.spin;
          modelOpacityRef.current = 1;
          setPlaying(false);
          setPlayhead(0);
        },
        onFrameTime: (time) => {
          const frame = frameAt(time, config());
          playRef.current.t = time;
          playRef.current.origin = time;
          playRef.current.anchor = performance.now();
          playRef.current.playing = false;
          frameRef.current = frame;
          phaseRef.current = frame.phase;
          indexRef.current = Math.max(0, frame.index);
          spinRef.current = frame.spin;
          modelOpacityRef.current = frame.phase === 'outro' ? 0 : 1;
          if (cardWrapRef.current) {
            cardWrapRef.current.style.opacity = String(frame.phase === 'solo' ? frame.cardOpacity : 0);
          }
          if (outroWrapRef.current) {
            outroWrapRef.current.style.opacity = String(frame.outroOpacity);
            if (frame.phase === 'outro') {
              const pose = lockupMotion(copyRef.current.motionId, frame.local);
              writePose(outroWrapRef.current, 'mark', pose.mark);
              writePose(outroWrapRef.current, 'word', pose.word);
            }
          }
          const stageNow = stageLook(
            frame.phase === 'solo'
              ? (slotsRef.current[Math.max(0, frame.index)]?.stageId ?? copyRef.current.stageId)
              : copyRef.current.stageId,
          );
          lookRef.current = stageNow;
        },
        onProgress: setRecLeft,
      });
      showToast('Showcase downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Recording failed');
    } finally {
      captureSizeRef.current = null;
      playRef.current.playing = false;
      audioRef.current?.pause();
      setPlaying(false);
      setRecording(false);
      setRecLeft(null);
    }
  };

  const phaseLabel = phase === 'solo'
    ? `Model ${String(soloIndex + 1).padStart(2, '0')}`
    : phase === 'group'
      ? (slotCount === 1 ? 'Group' : `All ${slotCount}`)
      : 'Outro';

  const transport = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={togglePlay}
        disabled={recording}
        className="flex h-11 w-11 items-center justify-center rounded-full bg-neutral-900 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        title={playing ? 'Pause' : 'Play'}
      >
        {playing
          ? <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
          : <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20" /></svg>
        }
      </button>
      <button
        type="button"
        onClick={restart}
        disabled={recording}
        className="h-11 rounded-xl px-3 text-[14px] font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-40 dark:text-neutral-300 dark:hover:bg-neutral-900 dark:hover:text-neutral-100"
      >
        Restart
      </button>
      <input
        type="range"
        min={0}
        max={duration}
        step={0.01}
        value={Math.min(playhead, duration)}
        onChange={(e) => seek(parseFloat(e.target.value))}
        disabled={recording}
        className="studio-range w-[280px]"
        aria-label="Reel position"
      />
      <span className="shrink-0 whitespace-nowrap font-mono text-[13px] tabular-nums text-neutral-500">
        {formatClock(playhead)} / {formatClock(duration)}
      </span>
    </div>
  );

  const exportButton = (compact = false) => (
    <button
      type="button"
      onClick={handleRecord}
      disabled={recording || !ready}
      className={`flex h-11 shrink-0 items-center gap-2 rounded-xl font-semibold disabled:opacity-50 ${compact ? 'px-3 text-[13px]' : 'px-5 text-[14px]'}`}
      style={{
        background: recording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
        color: recording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
      }}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${recording ? 'animate-ping bg-white' : 'bg-rose-500'}`} />
      {recording ? `Exporting ${recLeft ?? ''}s` : 'Export'}
    </button>
  );

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden"
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        ingest(Array.from(e.dataTransfer.files));
      }}
    >
      <audio ref={audioRef} preload="auto" />
      <input
        ref={fileRef}
        type="file"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {dragOver && (
        <div className="pointer-events-none absolute inset-3 z-40 flex items-center justify-center rounded-3xl border-2 border-dashed border-neutral-400 bg-neutral-950/80 text-sm font-medium text-white">
          Drop files
        </div>
      )}

      <div className="flex min-h-0 flex-1">
      {!isCleanMode && (
        <AssetDock
          slots={slots}
          slotCount={slotCount}
          maxSlotCount={MAX_SLOT_COUNT}
          musicName={musicName}
          musicVolume={musicVolume}
          soloDuration={soloDuration}
          groupDuration={groupDuration}
          outroDuration={outroDuration}
          rotationSpeed={rotationSpeed}
          cardLabel={cardLabel}
          outroTitle={outroTitle}
          outroSubtitle={outroSubtitle}
          onSlotCount={changeSlotCount}
          onPickImage={(i) => openPicker('image', i)}
          onPickModel={(i) => openPicker('model', i)}
          onPickMusic={() => openPicker('music')}
          onClearMusic={() => {
            setMusicUrl((prev) => {
              if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
              return null;
            });
            setMusicName(null);
            audioRef.current?.pause();
          }}
          onVolume={setMusicVolume}
          onSolo={setSoloDuration}
          onGroup={setGroupDuration}
          onOutro={setOutroDuration}
          onRotationSpeed={setRotationSpeed}
          stageId={stageId}
          outroId={outroId}
          motionId={motionId}
          imageId={imageId}
          onCardLabel={setCardLabel}
          onOutroTitle={setOutroTitle}
          onOutroSubtitle={setOutroSubtitle}
          outroImageUrl={outroImageUrl}
          outroImageName={outroImageName}
          onPickOutroImage={() => openPicker('outro')}
          onClearOutroImage={clearOutroImage}
          onStage={setStageId}
          onSlotStage={(index, id) => {
            setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, stageId: id } : slot)));
            seek(index * soloDuration + 0.2);
          }}
          onSlotFacing={(index, deg) => {
            setSlots((prev) => prev.map((slot, i) => (i === index ? { ...slot, facingDeg: deg } : slot)));
            seek(index * soloDuration + 0.2);
          }}
          onFocusSlot={(index) => seek(index * soloDuration + 0.35)}
          activeIndex={phase === 'solo' ? soloIndex : -1}
          onOutroStyle={setOutroId}
          onMotion={setMotionId}
          onImageStyle={setImageId}
          onReset={reset}
        />
      )}

      <div className={`relative min-h-0 min-w-0 flex-1 ${isCleanMode ? 'pb-24' : ''}`}>
        <div className="absolute inset-0 flex items-center justify-center p-6" style={{ containerType: 'size' }}>
          <div style={{ width: 'min(100cqw, calc(100cqh * 9 / 16))', height: 'min(100cqh, calc(100cqw * 16 / 9))' }}>
          <ShowcaseStage
            stageRef={stageRef}
            cardWrapRef={cardWrapRef}
            outroWrapRef={outroWrapRef}
            phaseRef={phaseRef}
            indexRef={indexRef}
            spinRef={spinRef}
            modelOpacityRef={modelOpacityRef}
            urlsRef={urlsRef}
            facingRef={facingRef}
            lookRef={lookRef}
            captureSizeRef={captureSizeRef}
            stageLook={activeStage}
            outroLook={activeOutro}
            imageLook={activeImage}
            imageUrl={slots[soloIndex]?.imageUrl ?? null}
            cardLabel={cardLabel}
            outroTitle={outroTitle}
            outroSubtitle={outroSubtitle}
            outroImageUrl={outroImageUrl}
            onCanvasReady={(canvas) => { canvasRef.current = canvas; }}
            onReady={setReady}
          />
          </div>
        </div>
      </div>
      </div>

      {!isCleanMode && (
        <footer className="flex h-16 shrink-0 items-center justify-start gap-4 overflow-x-auto border-t border-neutral-200 bg-white px-4 dark:border-neutral-800 dark:bg-[#0c0d12]">
          <div className="w-28 shrink-0">
            <p className="text-[12px] font-medium text-neutral-400">Now</p>
            <p className="truncate text-[14px] font-medium text-neutral-800 dark:text-neutral-100">{ready ? phaseLabel : 'Loading'}</p>
          </div>
          {transport}
          {exportButton()}
        </footer>
      )}

      {isCleanMode && (
        <div className="fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-2xl border border-neutral-200 bg-white/95 p-1.5 shadow-2xl backdrop-blur-xl dark:border-neutral-800 dark:bg-[#12141a]/95">
          <button
            type="button"
            onClick={onExitCleanMode}
            className="h-11 rounded-xl border border-neutral-200 px-4 text-[14px] font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
          >
            Exit
          </button>
          {transport}
          {exportButton(true)}
        </div>
      )}
    </div>
  );
};
