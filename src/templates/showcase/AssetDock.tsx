import React from 'react';

export interface ShowcaseSlot {
  imageUrl: string;
  imageName: string;
  modelUrl: string;
  modelName: string;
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
  onReset: () => void;
}

function Field({
  label, value, onChange, textarea,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  textarea?: boolean;
}) {
  const className = 'w-full rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 px-2.5 py-1.5 text-[12px] text-neutral-900 dark:text-neutral-100 outline-none focus:border-neutral-400 dark:focus:border-neutral-600';
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">{label}</span>
      {textarea ? (
        <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={className} />
      ) : (
        <input value={value} onChange={(e) => onChange(e.target.value)} className={className} />
      )}
    </label>
  );
}

export const AssetDock: React.FC<Props> = ({
  slots, musicName, musicVolume,
  soloDuration, groupDuration, outroDuration,
  cardLabel, outroTitle, outroSubtitle,
  onPickImage, onPickModel, onPickMusic, onClearMusic, onVolume,
  onSolo, onGroup, onOutro, onCardLabel, onOutroTitle, onOutroSubtitle, onReset,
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
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50 p-2"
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

        <section className="flex flex-col gap-2.5">
          <Field label="Card caption" value={cardLabel} onChange={onCardLabel} />
          <Field label="Outro title" value={outroTitle} onChange={onOutroTitle} textarea />
          <Field label="Outro line" value={outroSubtitle} onChange={onOutroSubtitle} />
        </section>
      </div>
    </aside>
  );
};
