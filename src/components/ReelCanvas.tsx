import React, { forwardRef } from 'react';
import { ModelViewer3D } from './ModelViewer3D';
import type { ReelSettings } from '../types';

interface ReelCanvasProps {
  imageUrl:  string | null;
  imageEl:   HTMLImageElement | null;
  modelUrl:  string | null;
  settings:  ReelSettings;
  isDark:    boolean;
  isRecording?: boolean;
  on3DCanvas?: (canvas: HTMLCanvasElement) => void;
}

export const ReelCanvas = forwardRef<HTMLDivElement, ReelCanvasProps>(
  ({ imageUrl, modelUrl, settings, isDark, isRecording = false, on3DCanvas }, ref) => {

    /* ── Plain Solid Background ──────────────────────── */
    const bg = (() => {
      switch (settings.bgTheme) {
        case 'void-black':  return '#000000';
        case 'warm-white':  return isDark ? '#141414' : '#fafafa';
        case 'cool-grey':   return isDark ? '#111215' : '#f4f5f7';
        case 'teal-glow':   return isDark ? '#052326' : '#ecfdf5';
        case 'cyber-grid':  return isDark ? '#090a0f' : '#f0f2f6';
        default: /* auto / plain */
          return isDark ? '#0f1013' : '#f5f6f9';
      }
    })();

    /* ── Sizing: fills available space in main ──────── */
    const isVertical = settings.aspectRatio === 'reel';
    const isSquare   = settings.aspectRatio === 'square';

    const sizeStyle: React.CSSProperties = isVertical
      ? { width: 'auto', height: '100%', aspectRatio: '9/16', maxHeight: '92vh', maxWidth: '52vh' }
      : isSquare
      ? { width: 'auto', height: '100%', aspectRatio: '1/1', maxHeight: '88vh', maxWidth: '88vh' }
      : { width: '100%', maxWidth: 1120, height: 'auto', aspectRatio: '16/9', maxHeight: '88vh' };

    return (
      <div
        ref={ref}
        id="reel-frame"
        className="relative flex flex-col overflow-hidden rounded-3xl"
        style={{
          ...sizeStyle,
          background: bg,
          boxShadow: isDark
            ? '0 0 0 1px rgba(255,255,255,0.08), 0 24px 64px rgba(0,0,0,0.85)'
            : '0 0 0 1px rgba(0,0,0,0.08), 0 20px 48px rgba(0,0,0,0.08)',
          padding: '20px 20px 14px 20px',
        }}
      >
        {/* ── HEADER (Pure & Plain: Only Logo + Subtitle) ── */}
        <div className="relative z-10 flex flex-col items-center text-center flex-shrink-0 pb-3">
          {/* Icon mark + wordmark */}
          <div className="flex items-center gap-2.5 mb-2">
            <img
              src="/logo/hyd01-mark.png"
              alt="Hydrilla icon"
              className="h-8 w-8 object-contain flex-shrink-0"
              style={{ filter: isDark ? 'invert(1)' : 'none' }}
            />
            <img
              src={isDark ? '/logo/hydsvg.svg' : '/logo/hydsvgblack.svg'}
              alt="Hydrilla"
              className="h-6 w-auto object-contain"
              style={{ maxWidth: 110 }}
            />
          </div>

          {/* Subtitle badge */}
          <div
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase select-none"
            style={{
              background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
              border: isDark ? '1px solid rgba(255,255,255,0.09)' : '1px solid rgba(0,0,0,0.08)',
              color: isDark ? '#94a3b8' : '#475569',
            }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: isDark ? '#38bdf8' : '#0284c7' }}
            />
            {settings.headerSubtitle || 'Image-to-3D Generation'}
          </div>
        </div>

        {/* ── TWO COLUMNS ─────────────────────────────────── */}
        <div
          className="relative z-10 flex flex-1 min-h-0"
          style={{ gap: 12, flexDirection: isVertical ? 'column' : 'row' }}
        >
          {/* LEFT — Input Image */}
          <div
            className="flex-1 relative overflow-hidden rounded-2xl min-h-0 min-w-0"
            style={{
              background: isDark ? '#14161b' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
              boxShadow: isDark
                ? '0 2px 8px rgba(0,0,0,0.4)'
                : '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            {/* Input badge */}
            {settings.showLabels && (
              <div
                className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-bold tracking-wider uppercase"
                style={{
                  background: isDark ? 'rgba(20,22,27,0.85)' : 'rgba(255,255,255,0.92)',
                  backdropFilter: 'blur(8px)',
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.08)',
                  color: isDark ? '#cbd5e1' : '#334155',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: isDark ? '#94a3b8' : '#64748b' }}
                />
                {settings.leftLabel || 'Input Image'}
              </div>
            )}

            {/* Image display */}
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Input"
                className="w-full h-full"
                style={{
                  objectFit: settings.imageFit,
                  display: 'block',
                }}
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center gap-2"
                style={{ opacity: 0.3 }}
              >
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" />
                  <polyline points="21 15 16 10 5 21" />
                </svg>
                <span className="text-xs font-medium">Upload an image</span>
              </div>
            )}
          </div>

          {/* RIGHT — 3D Model */}
          <div
            className="flex-1 relative overflow-hidden rounded-2xl min-h-0 min-w-0"
            style={{
              background: isDark ? '#14161b' : '#ffffff',
              border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.08)',
              boxShadow: isDark
                ? '0 2px 8px rgba(0,0,0,0.4)'
                : '0 2px 8px rgba(0,0,0,0.04)',
            }}
          >
            {/* 3D badge */}
            {settings.showLabels && (
              <div
                className="absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-bold tracking-wider uppercase"
                style={{
                  background: isDark ? 'rgba(20,22,27,0.85)' : 'rgba(255,255,255,0.92)',
                  backdropFilter: 'blur(8px)',
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.08)',
                  color: isDark ? '#cbd5e1' : '#334155',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: '#10b981' }}
                />
                {settings.rightLabel || 'Generated 3D Model'}
              </div>
            )}

            {/* Three.js canvas */}
            <ModelViewer3D
              modelUrl={modelUrl}
              autoRotate={settings.autoRotate}
              rotationSpeed={settings.rotationSpeed}
              rotationDirection={settings.rotationDirection}
              wireframe={settings.wireframe}
              lightingIntensity={settings.lightingIntensity}
              showShadow={settings.showShadow}
              show3dGrid={settings.show3dGrid}
              modelScale={settings.modelScale}
              modelElevation={settings.modelElevation}
              isDark={isDark}
              isRecording={isRecording}
              onCanvasReady={on3DCanvas}
            />
          </div>
        </div>

        {/* ── FOOTER ─────────────────────────────────────── */}
        <div className="relative z-10 flex-shrink-0 flex items-center justify-between pt-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
              style={{ background: isDark ? '#94a3b8' : '#64748b' }}
            />
            <span
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: isDark ? '#71717a' : '#71717a' }}
            >
              hydrilla.ai
            </span>
          </div>
          <div
            className="text-[9px] font-mono font-medium px-2 py-0.5 rounded"
            style={{
              background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
              border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(0,0,0,0.06)',
              color: isDark ? '#a1a1aa' : '#52525b',
            }}
          >
            360° SPIN
          </div>
        </div>
      </div>
    );
  }
);

ReelCanvas.displayName = 'ReelCanvas';
