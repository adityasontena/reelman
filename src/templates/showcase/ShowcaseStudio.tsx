import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AssetDock, type ShowcaseSlot } from './AssetDock';
import { DEFAULT_IMAGE_ID, DEFAULT_OUTRO_ID, DEFAULT_STAGE_ID, imageLook, outroLook, stageLook, type ImageId, type OutroId, type StageId } from './looks';
import { DEMO_IMAGES, DEMO_MODEL, SHOWCASE_DEFAULTS, SLOT_COUNT } from './manifest';
import { DEFAULT_END_MOTION, lockupMotion, writePose, type EndMotionId } from './motion';
import { recordShowcase } from './recordShowcase';
import { ShowcaseStage } from './ShowcaseStage';
import { formatClock, frameAt, totalDuration, type PhaseKind, type TimelineFrame } from './timeline';

interface Props {
  isDark: boolean;
  isCleanMode: boolean;
  onExitCleanMode: () => void;
  showToast: (msg: string) => void;
}

function demoSlots(): ShowcaseSlot[] {
  return DEMO_IMAGES.map((imageUrl, i) => ({
    imageUrl,
    imageName: `reference-${i + 1}.jpg`,
    modelUrl: DEMO_MODEL,
    modelName: 'sample-model.glb',
    stageId: DEFAULT_STAGE_ID,
  }));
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
});

export const ShowcaseStudio: React.FC<Props> = ({ isDark, isCleanMode, onExitCleanMode, showToast }) => {
  const [slots, setSlots] = useState<ShowcaseSlot[]>(demoSlots);
  const [musicUrl, setMusicUrl] = useState<string | null>(null);
  const [musicName, setMusicName] = useState<string | null>(null);
  const [musicVolume, setMusicVolume] = useState(SHOWCASE_DEFAULTS.musicVolume);
  const [soloDuration, setSoloDuration] = useState(SHOWCASE_DEFAULTS.soloDuration);
  const [groupDuration, setGroupDuration] = useState(SHOWCASE_DEFAULTS.groupDuration);
  const [outroDuration, setOutroDuration] = useState(SHOWCASE_DEFAULTS.outroDuration);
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
  const urlsRef = useRef<(string | null)[]>(slots.map((s) => s.modelUrl));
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
  });

  const duration = useMemo(
    () => totalDuration({ soloDuration, groupDuration, outroDuration, slotCount: SLOT_COUNT }),
    [soloDuration, groupDuration, outroDuration],
  );

  useEffect(() => {
    playRef.current.solo = soloDuration;
    playRef.current.group = groupDuration;
    playRef.current.outro = outroDuration;
    if (playRef.current.t > duration) playRef.current.t = duration;
  }, [soloDuration, groupDuration, outroDuration, duration]);

  useEffect(() => {
    urlsRef.current = slots.map((s) => s.modelUrl);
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
    slotCount: SLOT_COUNT,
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
          slotCount: SLOT_COUNT,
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
        slotCount: SLOT_COUNT,
      });
      frameRef.current = frame;
      phaseRef.current = frame.phase;
      indexRef.current = Math.max(0, frame.index);
      spinRef.current = frame.spin;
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

      const resting = !clock.playing && clock.t < 0.05;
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
          if (i >= SLOT_COUNT) return;
          if (next[i].imageUrl.startsWith('blob:')) URL.revokeObjectURL(next[i].imageUrl);
          next[i].imageUrl = takeBlob(file);
          next[i].imageName = file.name;
        });
        models.forEach((file, i) => {
          if (i >= SLOT_COUNT) return;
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

  const reset = () => {
    setSlots((prev) => {
      prev.forEach((slot) => {
        if (slot.imageUrl.startsWith('blob:')) URL.revokeObjectURL(slot.imageUrl);
        if (slot.modelUrl.startsWith('blob:')) URL.revokeObjectURL(slot.modelUrl);
      });
      return demoSlots();
    });
    setMusicUrl((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
    setMusicName(null);
    setMusicVolume(SHOWCASE_DEFAULTS.musicVolume);
    setSoloDuration(SHOWCASE_DEFAULTS.soloDuration);
    setGroupDuration(SHOWCASE_DEFAULTS.groupDuration);
    setOutroDuration(SHOWCASE_DEFAULTS.outroDuration);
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
    showToast('Showcase template restored');
  };

  const handleRecord = async () => {
    if (!canvasRef.current || recording) {
      showToast('The stage is still getting ready');
      return;
    }
    const audio = audioRef.current;
    const mix = musicUrl ? ensureMix() : null;
    if (audio && musicUrl) {
      audio.currentTime = 0;
      void audio.play().catch(() => undefined);
    }
    setRecording(true);
    setRecLeft(Math.ceil(duration));
    playRef.current.playing = false;
    setPlaying(false);
    try {
      await recordShowcase({
        threeCanvas: canvasRef.current,
        duration,
        audioStream: mix?.dest.stream ?? null,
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
          if (audio && musicUrl) audio.currentTime = 0;
          playRef.current.t = 0;
          playRef.current.origin = 0;
          playRef.current.anchor = performance.now();
          playRef.current.playing = true;
          setPlaying(true);
          setPlayhead(0);
        },
        onProgress: setRecLeft,
      });
      showToast('Showcase downloaded');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Recording failed');
    } finally {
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
      ? 'All four'
      : 'Outro';

  const transport = (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={togglePlay}
        disabled={recording}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-neutral-900 text-white disabled:opacity-50 dark:bg-white dark:text-neutral-900"
        title={playing ? 'Pause' : 'Play'}
      >
        {playing
          ? <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" /><rect x="14" y="4" width="4" height="16" /></svg>
          : <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20" /></svg>
        }
      </button>
      <button
        type="button"
        onClick={restart}
        disabled={recording}
        className="text-[11px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 disabled:opacity-40"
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
        className="flex-1"
        aria-label="Reel position"
      />
      <span className="w-16 text-right font-mono text-[10px] text-neutral-500 tabular-nums">
        {formatClock(playhead)} / {formatClock(duration)}
      </span>
    </div>
  );

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col md:flex-row"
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

      {!isCleanMode && (
        <AssetDock
          slots={slots}
          musicName={musicName}
          musicVolume={musicVolume}
          soloDuration={soloDuration}
          groupDuration={groupDuration}
          outroDuration={outroDuration}
          cardLabel={cardLabel}
          outroTitle={outroTitle}
          outroSubtitle={outroSubtitle}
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
          activeIndex={phase === 'solo' ? soloIndex : -1}
          onOutroStyle={setOutroId}
          onMotion={setMotionId}
          onImageStyle={setImageId}
          onReset={reset}
        />
      )}

      <div className={`flex min-h-0 min-w-0 flex-1 flex-col ${isCleanMode ? 'p-3 pb-20' : ''}`}>
        <div className="relative min-h-0 flex-1">
          <div className="absolute inset-0 flex items-center justify-center px-4 py-3">
            <ShowcaseStage
            stageRef={stageRef}
            cardWrapRef={cardWrapRef}
            outroWrapRef={outroWrapRef}
            phaseRef={phaseRef}
            indexRef={indexRef}
            spinRef={spinRef}
            urlsRef={urlsRef}
            lookRef={lookRef}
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

        {!isCleanMode && (
          <div className="flex items-center gap-4 border-t border-neutral-200 px-4 py-3 dark:border-neutral-800">
            <div className="w-[88px] shrink-0">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Now</p>
              <p className="text-[12px] font-medium text-neutral-800 dark:text-neutral-100">{ready ? phaseLabel : 'Loading'}</p>
            </div>
            <div className="min-w-0 flex-1">{transport}</div>
            <button
              type="button"
              onClick={handleRecord}
              disabled={recording || !ready}
              className="flex items-center gap-2 rounded-xl px-4 py-2 text-[12px] font-semibold disabled:opacity-50"
              style={{
                background: recording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
                color: recording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
              }}
            >
              <span className={`h-2 w-2 rounded-full ${recording ? 'animate-ping bg-white' : 'bg-rose-500'}`} />
              {recording ? `Recording ${recLeft ?? ''}s` : 'Record reel'}
            </button>
          </div>
        )}
      </div>

      {isCleanMode && (
        <div className="fixed bottom-5 right-6 z-50 flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white/90 p-1.5 shadow-2xl backdrop-blur-xl dark:border-neutral-800 dark:bg-[#12141a]/90">
          <button
            type="button"
            onClick={onExitCleanMode}
            className="rounded-xl border border-neutral-200 px-3 py-2 text-xs font-medium text-neutral-700 dark:border-neutral-700 dark:text-neutral-200"
          >
            Exit
          </button>
          <div className="w-[280px]">{transport}</div>
          <button
            type="button"
            onClick={handleRecord}
            disabled={recording || !ready}
            className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-50"
            style={{
              background: recording ? '#e11d48' : (isDark ? '#fafafa' : '#18181b'),
              color: recording ? '#ffffff' : (isDark ? '#18181b' : '#ffffff'),
            }}
          >
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            {recording ? `${recLeft ?? ''}s` : 'Record'}
          </button>
        </div>
      )}
    </div>
  );
};
