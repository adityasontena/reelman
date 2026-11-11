import React from 'react';
import { STAGE } from './manifest';
import { OutroPlate } from './OutroPlate';
import { ReferenceCard } from './ReferenceCard';
import { ShowcaseScene } from './ShowcaseScene';
import type { PhaseKind } from './timeline';

interface Props {
  stageRef: React.RefObject<HTMLDivElement | null>;
  cardWrapRef: React.RefObject<HTMLDivElement | null>;
  outroWrapRef: React.RefObject<HTMLDivElement | null>;
  phaseRef: React.MutableRefObject<PhaseKind>;
  indexRef: React.MutableRefObject<number>;
  spinRef: React.MutableRefObject<number>;
  urlsRef: React.MutableRefObject<(string | null)[]>;
  imageUrl: string | null;
  cardIndex: number;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onReady: (ready: boolean) => void;
}

export const ShowcaseStage: React.FC<Props> = ({
  stageRef, cardWrapRef, outroWrapRef,
  phaseRef, indexRef, spinRef, urlsRef,
  imageUrl, cardIndex, cardLabel, outroTitle, outroSubtitle,
  onCanvasReady, onReady,
}) => {
  return (
    <div
      ref={stageRef}
      id="showcase-frame"
      className="relative overflow-hidden"
        style={{
          height: '100%',
          width: 'auto',
          maxHeight: '100%',
          maxWidth: '100%',
          aspectRatio: '9 / 16',
          background: STAGE.stage,
        boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 30px 80px rgba(0,0,0,0.45)',
        containerType: 'inline-size',
      }}
    >
      <ShowcaseScene
        phaseRef={phaseRef}
        indexRef={indexRef}
        spinRef={spinRef}
        urlsRef={urlsRef}
        onCanvasReady={onCanvasReady}
        onReady={onReady}
      />

      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at 50% 42%, transparent 36%, rgba(0,0,0,0.45) 100%)',
        }}
      />

      <div
        ref={cardWrapRef}
        className="absolute"
        style={{
          left: `${STAGE.cardLeft * 100}%`,
          top: `${STAGE.cardTop * 100}%`,
          width: `${STAGE.cardWidth * 100}%`,
          aspectRatio: `1 / ${STAGE.cardAspect}`,
          opacity: 1,
        }}
      >
        <ReferenceCard imageUrl={imageUrl} index={cardIndex} label={cardLabel} />
      </div>

      <div
        ref={outroWrapRef}
        className="absolute inset-0"
        style={{ opacity: 0 }}
      >
        <OutroPlate title={outroTitle} subtitle={outroSubtitle} />
      </div>
    </div>
  );
};
