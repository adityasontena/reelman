import React from 'react';
import { IMAGE_LOOKS, OUTRO_LOOKS, STAGE_LOOKS, outroLook, stageLook, type ImageId, type OutroId, type StageId } from '../looks';
import { END_MOTIONS, type EndMotionId } from '../motion';

export interface ShowcaseSlot {
  imageUrl: string;
  imageName: string;
  modelUrl: string;
  modelName: string;
  stageId: StageId;
  /** Yaw in degrees — how the model faces the camera at spin 0. */
  facingDeg: number;
}

interface Props {
  slots: ShowcaseSlot[];
  slotCount: number;
  maxSlotCount: number;
  musicName: string | null;
  musicVolume: number;
  soloDuration: number;
  groupDuration: number;
  outroDuration: number;
  rotationSpeed: number;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
  outroImageUrl: string | null;
  outroImageName: string | null;
  stageId: StageId;
  outroId: OutroId;
  motionId: EndMotionId;
  imageId: ImageId;
  onSlotCount: (count: number) => void;
  onPickImage: (index: number) => void;
  onPickModel: (index: number) => void;
  onPickMusic: () => void;
  onClearMusic: () => void;
  onVolume: (v: number) => void;
  onSolo: (v: number) => void;
  onGroup: (v: number) => void;
  onOutro: (v: number) => void;
  onRotationSpeed: (v: number) => void;
  onCardLabel: (v: string) => void;
  onOutroTitle: (v: string) => void;
  onOutroSubtitle: (v: string) => void;
  onPickOutroImage: () => void;
  onClearOutroImage: () => void;
  onStage: (id: StageId) => void;
  onSlotStage: (index: number, id: StageId) => void;
  onSlotFacing: (index: number, deg: number) => void;
  onFocusSlot: (index: number) => void;
  activeIndex: number;
  onOutroStyle: (id: OutroId) => void;
  onMotion: (id: EndMotionId) => void;
  onImageStyle: (id: ImageId) => void;
  onReset: () => void;
}

function StylePick<T extends string>({
  label, value, options, onChange,
}: {
  label: string;
  value: T;
  options: { id: T; name: string; swatch: string }[];
  onChange: (id: T) => void;
}) {
  return (
    <section>
      <span className="mb-3 block text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">{label}</span>
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`flex min-h-12 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left ${
                selected
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                  : 'bg-neutral-50 text-neutral-800 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <span
                className="block h-8 w-8 shrink-0 rounded-lg border border-black/10"
                style={{ background: option.swatch }}
              />
              <span className="text-[14px] font-medium leading-tight">{option.name}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function ImportIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <path d="M12 3v12" />
      <path d="M8 11l4 4 4-4" />
      <path d="M5 21h14" />
    </svg>
  );
}

function Field({
  label, value, onChange, textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  const className = 'w-full rounded-xl border border-neutral-200 bg-white text-[14px] leading-snug text-neutral-900 outline-none focus:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-600';
  const style = { padding: '11px 12px' };
  return (
    <label className="flex flex-col gap-2">
      <span className="text-[14px] font-medium text-neutral-700 dark:text-neutral-200">{label}</span>
      {textarea ? (
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      )}
    </label>
  );
}

export const AssetDock: React.FC<Props> = ({
  slots, slotCount, maxSlotCount, musicName, musicVolume,
  soloDuration, groupDuration, outroDuration, rotationSpeed,
  cardLabel, outroTitle, outroSubtitle, outroImageUrl, outroImageName, stageId, outroId, motionId, imageId,
  onSlotCount, onPickImage, onPickModel, onPickMusic, onClearMusic, onVolume,
  onSolo, onGroup, onOutro, onRotationSpeed, onCardLabel, onOutroTitle, onOutroSubtitle,
  onPickOutroImage, onClearOutroImage,
  onStage, onSlotStage, onSlotFacing, onFocusSlot, activeIndex, onOutroStyle, onMotion, onImageStyle, onReset,
}) => {
  return (
    <aside className="flex h-full min-h-0 w-[420px] min-w-[340px] shrink-0 flex-col overflow-y-auto border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#0c0d12]">
      <div className="flex flex-col gap-6 px-5 py-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Input</h2>
            <p className="mt-1 text-[13px] text-neutral-500">Pictures and models for the reel</p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="h-10 shrink-0 rounded-xl border border-neutral-200 px-3 text-[14px] font-medium text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900"
          >
            Reset
          </button>
        </div>

        <section className="flex flex-col gap-2">
          <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Models in reel</span>
          <p className="text-[13px] text-neutral-500">How many image + GLB pairs to use</p>
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: maxSlotCount }, (_, i) => {
              const count = i + 1;
              const selected = count === slotCount;
              return (
                <button
                  key={count}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSlotCount(count)}
                  className={`h-11 rounded-xl text-[14px] font-semibold tabular-nums ${
                    selected
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </section>

        <div className="flex flex-col gap-3">
          {slots.map((slot, i) => (
            <div
              key={i}
              role="button"
              tabIndex={0}
              onClick={() => onFocusSlot(i)}
              onKeyDown={(e) => { if (e.key === 'Enter') onFocusSlot(i); }}
              className={`flex gap-3 rounded-2xl border p-3 ${
                i === activeIndex
                  ? 'border-neutral-900 dark:border-neutral-100'
                  : 'border-neutral-200 dark:border-neutral-800'
              }`}
            >
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onPickImage(i); }}
                className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-950"
                title="Replace reference image"
              >
                <img src={slot.imageUrl} alt="" className="h-full w-full object-contain" />
              </button>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span className="text-[13px] font-semibold tabular-nums text-neutral-400">{String(i + 1).padStart(2, '0')}</span>
                <p className="truncate text-[14px] font-medium text-neutral-800 dark:text-neutral-100">{slot.imageName}</p>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); onPickModel(i); }}
                  className="truncate text-left text-[13px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
                  title="Replace GLB model"
                >
                  {slot.modelName}
                </button>
                <div className="mt-1 flex gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => onPickImage(i)}
                    title="Import image"
                    aria-label={`Import image for slot ${i + 1}`}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  >
                    <ImportIcon />
                    Image
                  </button>
                  <button
                    type="button"
                    onClick={() => onPickModel(i)}
                    title="Import GLB"
                    aria-label={`Import GLB for slot ${i + 1}`}
                    className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 px-2 text-[12px] font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900"
                  >
                    <ImportIcon />
                    GLB
                  </button>
                </div>
                <label className="mt-1 flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <span
                    className="h-5 w-5 shrink-0 rounded-md border border-black/10"
                    style={{ background: stageLook(slot.stageId).swatch }}
                  />
                  <select
                    aria-label={`Background for picture ${i + 1}`}
                    value={slot.stageId}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onSlotStage(i, e.target.value as StageId)}
                    className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white text-[13px] text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                    style={{ padding: '6px 8px' }}
                  >
                    <optgroup label="Studio">
                      {STAGE_LOOKS.filter((look) => look.kind === 'studio').map((look) => (
                        <option key={look.id} value={look.id}>{look.name}</option>
                      ))}
                    </optgroup>
                    <optgroup label="Outside">
                      {STAGE_LOOKS.filter((look) => look.kind === 'outdoor').map((look) => (
                        <option key={look.id} value={look.id}>{look.name}</option>
                      ))}
                    </optgroup>
                  </select>
                </label>
                <div className="mt-1 flex flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <span className="flex items-center justify-between text-[12px] font-medium text-neutral-600 dark:text-neutral-300">
                    Facing
                    <span className="font-mono text-[12px] font-normal text-neutral-500">{Math.round(slot.facingDeg)}°</span>
                  </span>
                  <div className="flex gap-1">
                    {([
                      ['Front', 0],
                      ['Left', 90],
                      ['Back', 180],
                      ['Right', 270],
                    ] as const).map(([label, deg]) => (
                      <button
                        key={label}
                        type="button"
                        onClick={() => onSlotFacing(i, deg)}
                        aria-pressed={Math.round(slot.facingDeg) === deg}
                        className={`h-7 flex-1 rounded-md border text-[11px] font-medium ${
                          Math.round(slot.facingDeg) === deg
                            ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                            : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <input
                    className="studio-range"
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={((slot.facingDeg % 360) + 360) % 360}
                    onChange={(e) => onSlotFacing(i, parseFloat(e.target.value))}
                    aria-label={`Facing direction for model ${i + 1}`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div>
          <h2 className="text-[16px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Options</h2>
          <p className="mt-1 text-[13px] text-neutral-500">Changes update the preview</p>
        </div>

        <section className="flex flex-col gap-3">
          <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Music</span>
          <button
            type="button"
            onClick={onPickMusic}
            className="flex h-14 w-full items-center gap-3 rounded-xl border border-dashed border-neutral-300 px-3 text-left hover:border-neutral-400 dark:border-neutral-700 dark:hover:border-neutral-500"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M9 18V5l12-2v13" />
                <circle cx="6" cy="18" r="3" />
                <circle cx="18" cy="16" r="3" />
              </svg>
            </span>
            <span className="truncate text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
              {musicName || 'Add music'}
            </span>
          </button>
          {musicName && (
            <div className="flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={musicVolume}
                onChange={(e) => onVolume(parseFloat(e.target.value))}
                className="studio-range flex-1"
                aria-label="Music volume"
              />
              <button type="button" onClick={onClearMusic} className="text-[13px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                Remove
              </button>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-4">
          {([
            ['Solo', soloDuration, 2, 30, onSolo],
            ['Group', groupDuration, 4, 16, onGroup],
            ['Outro', outroDuration, 2, 8, onOutro],
          ] as const).map(([label, value, min, max, set]) => (
            <label key={label} className="flex flex-col gap-2">
              <span className="flex items-center justify-between text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
                {label}
                <span className="font-mono text-[13px] font-normal text-neutral-500">{value.toFixed(1)}s</span>
              </span>
              <input
                className="studio-range"
                type="range"
                min={min}
                max={max}
                step={0.1}
                value={value}
                onChange={(e) => set(parseFloat(e.target.value))}
                aria-label={`${label} duration`}
              />
            </label>
          ))}
          <label className="flex flex-col gap-2">
            <span className="flex items-center justify-between text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
              Spin speed
              <span className="font-mono text-[13px] font-normal text-neutral-500">{rotationSpeed.toFixed(1)}×</span>
            </span>
            <input
              className="studio-range"
              type="range"
              min={0.2}
              max={3}
              step={0.1}
              value={rotationSpeed}
              onChange={(e) => onRotationSpeed(parseFloat(e.target.value))}
              aria-label="Model rotation speed"
            />
          </label>
        </section>

        <StylePick label="Image" value={imageId} options={IMAGE_LOOKS} onChange={onImageStyle} />
        <section className="flex flex-col gap-4">
          <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Group background</span>
          <StylePick label="Studio" value={stageId} options={STAGE_LOOKS.filter((look) => look.kind === 'studio')} onChange={onStage} />
          <StylePick label="Outside" value={stageId} options={STAGE_LOOKS.filter((look) => look.kind === 'outdoor')} onChange={onStage} />
        </section>
        <StylePick label="End card" value={outroId} options={OUTRO_LOOKS} onChange={onOutroStyle} />

        <section>
          <span className="mb-3 block text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">Animation</span>
          <div className="flex flex-col gap-2">
            {END_MOTIONS.map((item) => {
              const selected = item.id === motionId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onMotion(item.id)}
                  className={`h-11 rounded-xl px-4 text-left text-[14px] font-medium ${
                    selected
                      ? 'bg-neutral-900 text-white dark:bg-white dark:text-neutral-900'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </section>

        {outroLook(outroId).photo && (
          <section className="flex flex-col gap-2">
            <span className="text-[14px] font-semibold text-neutral-800 dark:text-neutral-100">End image</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPickOutroImage}
                className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-50 text-[13px] font-medium text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
              >
                {outroImageUrl ? (
                  <img src={outroImageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  'Add'
                )}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium text-neutral-800 dark:text-neutral-100">
                  {outroImageName || 'Add an image'}
                </p>
                <p className="text-[13px] text-neutral-500">Used on this end card</p>
                {outroImageUrl && (
                  <button type="button" onClick={onClearOutroImage} className="mt-1 text-[13px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                    Remove
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="flex flex-col gap-4">
          <Field label="Card caption" value={cardLabel} onChange={onCardLabel} />
          <Field label="Outro title" value={outroTitle} onChange={onOutroTitle} textarea />
          <Field label="Outro line" value={outroSubtitle} onChange={onOutroSubtitle} />
        </section>
      </div>
    </aside>
  );
};
