import React from 'react';
import { ProgressBarStyle } from '../effectsConfig';

interface LuxuryProgressBarProps {
  value: number; // 0 to 100
  styleVariant: ProgressBarStyle;
  accentColor: string;
  surfaceColor: string;
  compact?: boolean;
  isActive?: boolean;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || '#3E4B37').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 62;
  const g = parseInt(full.slice(2, 4), 16) || 75;
  const b = parseInt(full.slice(4, 6), 16) || 55;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function lightenHex(hex: string, factor: number): string {
  const clean = (hex || '#3E4B37').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const r = Math.min(255, Math.round((parseInt(full.slice(0, 2), 16) || 62) + (255 - (parseInt(full.slice(0, 2), 16) || 62)) * factor));
  const g = Math.min(255, Math.round((parseInt(full.slice(2, 4), 16) || 75) + (255 - (parseInt(full.slice(2, 4), 16) || 75)) * factor));
  const b = Math.min(255, Math.round((parseInt(full.slice(4, 6), 16) || 55) + (255 - (parseInt(full.slice(4, 6), 16) || 55)) * factor));
  return `rgb(${r}, ${g}, ${b})`;
}

export const LuxuryProgressBar: React.FC<LuxuryProgressBarProps> = ({
  value,
  styleVariant,
  accentColor,
  surfaceColor,
  compact = false,
  isActive = true,
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const highlightAccent = lightenHex(accentColor, 0.42);
  const brightCore = lightenHex(accentColor, 0.72);
  const glowSoft = hexToRgba(accentColor, 0.55);
  const glowTrackBorder = hexToRgba(accentColor, 0.32);

  const trackHeight = compact ? 'h-[7px]' : 'h-[10px]';
  const showMotion = isActive && clamped > 0;

  return (
    <div
      className={`relative w-full ${trackHeight} rounded-full overflow-hidden`}
      style={{
        backgroundColor: surfaceColor,
        border: `1px solid ${glowTrackBorder}`,
        boxShadow: 'inset 0 1px 2px rgba(0, 0, 0, 0.45)',
      }}
    >
      {/* Subtle track top specular rim */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[1px]"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)' }}
      />

      {/* Active Fill Indicator */}
      <div
        className="relative h-full rounded-full overflow-hidden transition-[width] duration-150 ease-out"
        style={{
          width: `${clamped}%`,
          background:
            styleVariant === 'luxury-sheen'
              ? `linear-gradient(90deg, ${accentColor} 0%, ${highlightAccent} 65%, ${brightCore} 100%)`
              : styleVariant === 'liquid-energy'
                ? `linear-gradient(90deg, ${hexToRgba(accentColor, 0.85)} 0%, ${accentColor} 45%, ${highlightAccent} 85%, ${brightCore} 100%)`
                : styleVariant === 'kinetic-stripes'
                  ? `linear-gradient(90deg, ${accentColor} 0%, ${highlightAccent} 100%)`
                  : `linear-gradient(180deg, ${highlightAccent} 0%, ${accentColor} 100%)`,
          boxShadow:
            clamped > 2 && styleVariant !== 'classic-clean'
              ? `0 0 ${compact ? '8px' : '12px'} ${glowSoft}`
              : 'none',
        }}
      >
        {/* Top glass specular highlight along the filled bar */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[42%] rounded-full"
          style={{
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.04) 100%)',
          }}
        />

        {/* Style 1: Luxury Sheen — sweeping luminous diagonal glass beam */}
        {styleVariant === 'luxury-sheen' && showMotion && (
          <div
            className="pointer-events-none absolute inset-y-0 w-[44%] animate-progress-sheen"
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.58) 50%, rgba(255,255,255,0) 100%)',
            }}
          />
        )}

        {/* Style 2: Liquid Energy — flowing inner luminous pulse wave */}
        {styleVariant === 'liquid-energy' && showMotion && (
          <div
            className="pointer-events-none absolute inset-y-0 w-[55%] animate-progress-liquid"
            style={{
              background: `radial-gradient(ellipse at center, rgba(255,255,255,0.68) 0%, ${hexToRgba(
                accentColor,
                0.22
              )} 55%, transparent 100%)`,
            }}
          />
        )}

        {/* Style 3: Kinetic Stripes — smoothly gliding diagonal light bands */}
        {styleVariant === 'kinetic-stripes' && showMotion && (
          <div
            className="pointer-events-none absolute inset-0 animate-progress-stripes"
            style={{
              backgroundImage:
                'repeating-linear-gradient(-45deg, rgba(255,255,255,0.28) 0px, rgba(255,255,255,0.28) 6px, transparent 6px, transparent 14px)',
              backgroundSize: '28px 28px',
            }}
          />
        )}

        {/* Glowing leading edge tip for animated styles */}
        {clamped > 3 && styleVariant !== 'classic-clean' && (
          <div
            className={`pointer-events-none absolute right-0 top-0 bottom-0 ${
              compact ? 'w-[6px]' : 'w-[10px]'
            } rounded-full ${showMotion ? 'animate-progress-tip' : ''}`}
            style={{
              background:
                'linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.92) 100%)',
              boxShadow: `0 0 8px rgba(255,255,255,0.85)`,
            }}
          />
        )}
      </div>
    </div>
  );
};
