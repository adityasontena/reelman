import { OMNITRIX_TIMING } from '../omnitrixTimeline';

const chapters = [
  { label: 'Activate', start: 0, end: 2.1, detail: 'Omnitrix → alien selection' },
  { label: 'Charge', start: 2.1, end: 6.6, detail: 'DNA lock + energy rise' },
  { label: 'Transform', start: 6.6, end: 7.01, detail: 'Emerald flash' },
  { label: 'Reveal', start: 7.01, end: 13.01, detail: '360° model showcase' },
];
export function SequenceTimeline({ time, disabled, seek }: {
  time: number; disabled: boolean; seek: (time: number) => void;
}) {
  const chapter = chapters.findIndex((item) => time >= item.start && time < item.end);
  return (
    <section className="omni-timeline" aria-label="Sequence timeline">
        <div className="omni-timeline-heading"><span>THE SEQUENCE <b>/ 13.01 SECONDS</b></span><span>SPACE <b>Play / pause</b></span></div>
        <div className="omni-chapters">{chapters.map((item, index) => <button key={item.label} disabled={disabled} style={{ flex: item.end - item.start < 1 ? 1.2 : item.end - item.start }} onClick={() => seek(item.start)} className={index === chapter || (index === 3 && time >= 13) ? 'active' : ''}><span>0{index + 1} <strong>{item.label}</strong></span><small>{item.detail}</small></button>)}</div>
        <label className="omni-scrub"><span className="sr-only">Seek through reel</span><input aria-label="Seek through reel" type="range" min="0" max={OMNITRIX_TIMING.duration} step="0.01" value={time} disabled={disabled} onChange={(event) => seek(Number(event.target.value))} /></label>
        <div className="omni-timeline-scale"><span>00:00</span><span>00:03</span><span>00:06</span><span>00:09</span><span>00:13</span></div>
      </section>
  );
}
