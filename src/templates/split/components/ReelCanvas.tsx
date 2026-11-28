import React, { forwardRef } from 'react';
import { ModelViewer3D } from './ModelViewer3D';
import { reelLook } from './reelLooks';
import type { ReelSettings } from '../settings';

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

    const look = reelLook(settings.bgTheme);
    const lightLogo = look.tone === 'light';

    /* ── Sizing: fills available space in main ──────── */
    const isVertical = settings.aspectRatio === 'reel';
    const isSquare   = settings.aspectRatio === 'square';

    const sizeStyle: React.CSSProperties = isVertical
      ? { width: 'min(100cqw, calc(100cqh * 9 / 16))', height: 'auto', aspectRatio: '9 / 16', maxHeight: '100%', maxWidth: '100%' }
      : isSquare
      ? { width: 'min(100cqw, 100cqh)', height: 'auto', aspectRatio: '1 / 1', maxHeight: '100%', maxWidth: '100%' }
      : { width: 'min(100cqw, calc(100cqh * 16 / 9))', height: 'auto', aspectRatio: '16 / 9', maxHeight: '100%', maxWidth: '100%' };

    return (
      <div
        ref={ref}
        id="reel-frame"
        data-reel="frame"
        className="relative flex flex-col overflow-hidden rounded-3xl"
        style={{
          ...sizeStyle,
          background: look.frame,
          boxShadow: isDark
            ? '0 0 0 1px rgba(255,255,255,0.08), 0 24px 64px rgba(0,0,0,0.85)'
            : '0 0 0 1px rgba(0,0,0,0.08), 0 20px 48px rgba(0,0,0,0.08)',
          padding: '12px 12px 8px 12px',
        }}
      >
        {/* ── HEADER (Pure & Plain: Only Logo + Subtitle) ── */}
        <div
          className={`relative z-10 flex flex-shrink-0 pb-3 ${look.logo === 'left' ? 'flex-row items-center justify-between gap-3' : 'flex-col items-center text-center'}`}
        >
          <div className="flex items-center gap-2" style={{ transform: `scale(${settings.logoScale})`, transformOrigin: look.logo === 'left' ? 'left center' : 'center' }}>
            <img
              src="/logo/hyd01-mark.png"
              alt=""
              data-reel="mark"
              className="h-7 w-7 object-contain flex-shrink-0"
              style={{ filter: lightLogo ? 'brightness(0) invert(1)' : 'none' }}
            />
            <img
              src={lightLogo ? '/logo/hydsvg.svg' : '/logo/hydsvgblack.svg'}
              alt="Hydrilla"
              data-reel="wordmark"
              className="h-5 w-auto object-contain"
              style={{ maxWidth: 110 }}
            />
          </div>
          <div
            data-reel="subtitle"
            className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-semibold tracking-wider uppercase select-none"
            style={{
              background: look.badgeBg,
              border: `1px solid ${look.border}`,
              color: look.muted,
            }}
          >
            {settings.headerSubtitle || 'Image-to-3D Generation'}
          </div>
        </div>

        {/* ── TWO COLUMNS ─────────────────────────────────── */}
        <div
          className="relative z-10 flex flex-1 min-h-0"
          style={{ gap: 8, flexDirection: isVertical ? 'column' : 'row' }}
        >
          {/* LEFT — Input Image */}
          <div
            data-reel="image-card"
            className="flex-1 relative overflow-hidden rounded-2xl min-h-0 min-w-0"
            style={{
              background: look.image,
              border: `1px solid ${look.border}`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}
          >
            {/* Input badge */}
            {settings.showLabels && (
              <div
                data-reel="image-label"
                className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-bold tracking-wider uppercase"
                style={{
                  background: look.badgeBg,
                  backdropFilter: 'blur(8px)',
                  border: `1px solid ${look.border}`,
                  color: look.badgeText,
                }}
              >
                {settings.leftLabel || 'Image'}
              </div>
            )}

            {/* Image display */}
            {imageUrl ? (
              <img
                src={imageUrl}
                alt="Input"
                data-reel="input"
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
            data-reel="model-card"
            className="flex-1 relative overflow-hidden rounded-2xl min-h-0 min-w-0"
            style={{
              background: look.stage,
              border: `1px solid ${look.border}`,
              boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}
          >
            {/* 3D badge */}
            {settings.showLabels && (
              <div
                data-reel="model-label"
                className="absolute top-3 right-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-bold tracking-wider uppercase"
                style={{
                  background: look.badgeBg,
                  backdropFilter: 'blur(8px)',
                  border: `1px solid ${look.border}`,
                  color: look.badgeText,
                }}
              >
                {settings.rightLabel || '3D'}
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
              show3dGrid={settings.show3dGrid && look.kind === 'studio'}
              modelScale={settings.modelScale}
              modelElevation={settings.modelElevation}
              keyColor={look.key}
              isDark={isDark}
              isRecording={isRecording}
              onCanvasReady={on3DCanvas}
            />
          </div>
        </div>

        {/* ── FOOTER ─────────────────────────────────────── */}
        <div className="relative z-10 flex-shrink-0 flex items-center pt-2.5">
          <span
            data-reel="footer"
            className="text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: look.muted }}
          >
            hydrilla.ai
          </span>
        </div>
      </div>
    );
  }
);

ReelCanvas.displayName = 'ReelCanvas';
