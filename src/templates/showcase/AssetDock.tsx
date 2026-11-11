import React from 'react';
import { IMAGE_LOOKS, OUTRO_LOOKS, STAGE_LOOKS, outroLook, stageLook, type ImageId, type OutroId, type StageId } from './looks';
import { END_MOTIONS, type EndMotionId } from './motion';

export interface ShowcaseSlot {
  imageUrl: string;
  imageName: string;
  modelUrl: string;
  modelName: string;
  stageId: StageId;
}

interface Props {
  slots: ShowcaseSlot[];
  musicName: string | null;
  musicVolume: number;
  soloDuration: number;
  groupDuration: number;
  outroDuration: number;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
  outroImageUrl: string | null;
  outroImageName: string | null;
  stageId: StageId;
  outroId: OutroId;
  motionId: EndMotionId;
  imageId: ImageId;
  onPickImage: (index: number) => void;
  onPickModel: (index: number) => void;
  onPickMusic: () => void;
  onClearMusic: () => void;
  onVolume: (v: number) => void;
  onSolo: (v: number) => void;
  onGroup: (v: number) => void;
  onOutro: (v: number) => void;
  onCardLabel: (v: string) => void;
  onOutroTitle: (v: string) => void;
  onOutroSubtitle: (v: string) => void;
  onPickOutroImage: () => void;
  onClearOutroImage: () => void;
  onStage: (id: StageId) => void;
  onSlotStage: (index: number, id: StageId) => void;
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
      <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">{label}</span>
      <div className="grid grid-cols-5 gap-1.5">
        {options.map((option) => {
          const selected = option.id === value;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.id)}
              className={`flex flex-col items-center gap-1 rounded-xl p-1 ${selected ? 'bg-neutral-100 dark:bg-neutral-800' : 'hover:bg-neutral-50 dark:hover:bg-neutral-900'}`}
            >
              <span
                className="block h-6 w-full rounded-md border"
                style={{
                  background: option.swatch,
                  borderColor: selected ? '#18181b' : 'rgba(0,0,0,0.08)',
                }}
              />
              <span className="text-[9px] font-medium leading-none text-neutral-500">{option.name}</span>
            </button>
          );
        })}
      </div>
    </section>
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
  const className = 'w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 text-[13px] leading-snug text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-400 dark:focus:border-neutral-600';
  const style = { padding: '8px 11px' };
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">{label}</span>
      {textarea ? (
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={className} style={style} />
      )}
    </label>
  );
}

export const AssetDock: React.FC<Props> = ({
  slots, musicName, musicVolume,
  soloDuration, groupDuration, outroDuration,
  cardLabel, outroTitle, outroSubtitle, outroImageUrl, outroImageName, stageId, outroId, motionId, imageId,
  onPickImage, onPickModel, onPickMusic, onClearMusic, onVolume,
  onSolo, onGroup, onOutro, onCardLabel, onOutroTitle, onOutroSubtitle,
  onPickOutroImage, onClearOutroImage,
  onStage, onSlotStage, activeIndex, onOutroStyle, onMotion, onImageStyle, onReset,
}) => {
  return (
    <aside className="flex max-h-[42vh] w-full shrink-0 flex-col overflow-hidden border-b border-neutral-200 bg-white/80 dark:border-neutral-800 dark:bg-[#0c0d12]/80 md:h-full md:max-h-none md:w-[392px] md:border-b-0 md:border-r">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 pb-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">Collectible Showcase</h2>
        <button
          type="button"
          onClick={onReset}
          className="shrink-0 rounded-lg border border-neutral-200 dark:border-neutral-800 px-2 py-1 text-[10px] font-medium text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
        >
          Reset
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-2">
          {slots.map((slot, i) => (
            <div
              key={i}
              className={`rounded-2xl border bg-neutral-50 p-2 dark:bg-neutral-900/50 ${i === activeIndex ? 'border-neutral-900 dark:border-neutral-100' : 'border-neutral-200 dark:border-neutral-800'}`}
            >
              <div className="mb-1.5">
                <span className="text-[10px] font-semibold tabular-nums text-neutral-400">{String(i + 1).padStart(2, '0')}</span>
              </div>
              <button
                type="button"
                onClick={() => onPickImage(i)}
                className="relative block aspect-[4/3] w-full overflow-hidden rounded-xl bg-white dark:bg-neutral-950"
                title="Replace reference image"
              >
                <img src={slot.imageUrl} alt="" className="h-full w-full object-contain" />
              </button>
              <button
                type="button"
                onClick={() => onPickModel(i)}
                className="mt-1.5 flex w-full items-center rounded-lg px-1 py-1 text-left hover:bg-neutral-200/70 dark:hover:bg-neutral-800"
                title="Replace GLB model"
              >
                <span className="truncate text-[10px] text-neutral-600 dark:text-neutral-300">{slot.modelName}</span>
              </button>
              <p className="truncate px-1 text-[10px] text-neutral-400">{slot.imageName}</p>
              <label className="mt-1.5 flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-md border border-black/10"
                  style={{ background: stageLook(slot.stageId).swatch }}
                />
                <select
                  aria-label={`Background for picture ${i + 1}`}
                  value={slot.stageId}
                  onChange={(e) => onSlotStage(i, e.target.value as StageId)}
                  className="min-w-0 flex-1 rounded-lg border border-neutral-200 bg-white text-[10px] text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100"
                  style={{ padding: '5px 6px' }}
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
            </div>
          ))}
        </div>

        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3">
          <div className="mb-2">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Music</span>
          </div>
          <button
            type="button"
            onClick={onPickMusic}
            className="flex w-full items-center gap-3 rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 px-3 py-2.5 text-left hover:border-neutral-400 dark:hover:border-neutral-500"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[12px] font-medium text-neutral-800 dark:text-neutral-100">
                {musicName || 'Add music'}
              </span>
            </span>
          </button>
          {musicName && (
            <div className="mt-2.5 flex items-center gap-3">
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={musicVolume}
                onChange={(e) => onVolume(parseFloat(e.target.value))}
                className="flex-1"
                aria-label="Music volume"
              />
              <button type="button" onClick={onClearMusic} className="text-[10px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                Remove
              </button>
            </div>
          )}
        </section>

        <section className="grid grid-cols-3 gap-2">
          {([
            ['Solo', soloDuration, 1.2, 6, onSolo],
            ['Group', groupDuration, 3, 12, onGroup],
            ['Outro', outroDuration, 1.2, 6, onOutro],
          ] as const).map(([label, value, min, max, set]) => (
            <label key={label} className="flex flex-col gap-1">
              <span className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                {label}
                <span className="font-mono normal-case tracking-normal text-neutral-500">{value.toFixed(1)}s</span>
              </span>
              <input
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
        </section>

        <StylePick label="Image" value={imageId} options={IMAGE_LOOKS} onChange={onImageStyle} />
        <section className="flex flex-col gap-4">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Group background</span>
          <StylePick label="Studio" value={stageId} options={STAGE_LOOKS.filter((look) => look.kind === 'studio')} onChange={onStage} />
          <StylePick label="Outside" value={stageId} options={STAGE_LOOKS.filter((look) => look.kind === 'outdoor')} onChange={onStage} />
        </section>
        <StylePick label="End card" value={outroId} options={OUTRO_LOOKS} onChange={onOutroStyle} />
        <section>
          <span className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Animation</span>
          <div className="grid grid-cols-5 gap-1.5">
            {END_MOTIONS.map((item) => {
              const selected = item.id === motionId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onMotion(item.id)}
                  className={`rounded-xl text-[11px] font-medium ${selected ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900' : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300'}`}
                  style={{ padding: '7px 2px' }}
                >
                  {item.name}
                </button>
              );
            })}
          </div>
        </section>
        {outroLook(outroId).photo && (
          <section className="flex flex-col gap-1.5">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">End image</span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onPickOutroImage}
                className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-50 text-[10px] font-medium text-neutral-500 dark:border-neutral-700 dark:bg-neutral-950"
              >
                {outroImageUrl ? (
                  <img src={outroImageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  'Add'
                )}
              </button>
              <div className="min-w-0">
                <p className="truncate text-[12px] font-medium text-neutral-800 dark:text-neutral-100">
                  {outroImageName || 'Add an image'}
                </p>
                <p className="text-[10px] text-neutral-400">Used on this end card</p>
                {outroImageUrl && (
                  <button type="button" onClick={onClearOutroImage} className="mt-0.5 text-[10px] font-medium text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200">
                    Remove
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        <section className="flex flex-col gap-2.5">
          <Field label="Card caption" value={cardLabel} onChange={onCardLabel} />
          <Field label="Outro title" value={outroTitle} onChange={onOutroTitle} textarea />
          <Field label="Outro line" value={outroSubtitle} onChange={onOutroSubtitle} />
        </section>
      </div>
    </aside>
  );
};
