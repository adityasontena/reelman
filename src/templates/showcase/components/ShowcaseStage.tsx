import React from 'react';
import type { ImageLook, OutroLook, StageLook } from '../looks';
import { STAGE } from '../manifest';
import { OutroPlate } from './OutroPlate';
import { ReferenceCard } from './ReferenceCard';
import { ShowcaseScene, type CaptureSize } from './ShowcaseScene';
import type { PhaseKind } from '../timeline';

interface Props {
  stageRef: React.RefObject<HTMLDivElement | null>;
  cardWrapRef: React.RefObject<HTMLDivElement | null>;
  outroWrapRef: React.RefObject<HTMLDivElement | null>;
  phaseRef: React.MutableRefObject<PhaseKind>;
  indexRef: React.MutableRefObject<number>;
  spinRef: React.MutableRefObject<number>;
  modelOpacityRef: React.MutableRefObject<number>;
  urlsRef: React.MutableRefObject<(string | null)[]>;
  facingRef: React.MutableRefObject<number[]>;
  lookRef: React.MutableRefObject<StageLook>;
  captureSizeRef: React.MutableRefObject<CaptureSize | null>;
  stageLook: StageLook;
  outroLook: OutroLook;
  imageLook: ImageLook;
  imageUrl: string | null;
  cardLabel: string;
  outroTitle: string;
  outroSubtitle: string;
  outroImageUrl: string | null;
  onCanvasReady: (canvas: HTMLCanvasElement | null) => void;
  onReady: (ready: boolean) => void;
}

export const ShowcaseStage: React.FC<Props> = ({
  stageRef, cardWrapRef, outroWrapRef,
  phaseRef, indexRef, spinRef, modelOpacityRef, urlsRef, facingRef, lookRef, captureSizeRef,
  stageLook, outroLook, imageLook,
  imageUrl, cardLabel, outroTitle, outroSubtitle, outroImageUrl,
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
          background: stageLook.stage,
        boxShadow: '0 0 0 1px rgba(255,255,255,0.06), 0 30px 80px rgba(0,0,0,0.45)',
        containerType: 'inline-size',
      }}
    >
      <ShowcaseScene
        phaseRef={phaseRef}
        indexRef={indexRef}
        spinRef={spinRef}
        modelOpacityRef={modelOpacityRef}
        urlsRef={urlsRef}
        facingRef={facingRef}
        lookRef={lookRef}
        captureSizeRef={captureSizeRef}
        onCanvasReady={onCanvasReady}
        onReady={onReady}
      />

      <div
        data-vignette=""
        className="pointer-events-none absolute inset-0"
        style={{ background: stageLook.vignette }}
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
        <ReferenceCard imageUrl={imageUrl} label={cardLabel} imageLook={imageLook} />
      </div>

      <div
        ref={outroWrapRef}
        className="absolute inset-0"
        style={{ opacity: 0 }}
      >
        <OutroPlate look={outroLook} title={outroTitle} subtitle={outroSubtitle} imageUrl={outroImageUrl} />
      </div>
    </div>
  );
};
