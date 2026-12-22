import React, { useState, useRef } from 'react';
import { InstallerEffectConfig, playPreviewClickSound } from '../effectsConfig';

interface EffectButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  effects: InstallerEffectConfig;
  isPrimary?: boolean;
  accentColor?: string;
  surfaceColor?: string;
  textColor?: string;
  children: React.ReactNode;
  shakeTrigger?: boolean;
}

export const EffectButton: React.FC<EffectButtonProps> = ({
  effects,
  isPrimary = false,
  accentColor = '#3E4B37',
  surfaceColor = '#1A2218',
  textColor = '#F5F7F2',
  children,
  className = '',
  onClick,
  shakeTrigger = false,
  disabled,
  style,
  ...props
}) => {
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;

    // 5. Sound Click Feedback
    if (effects.soundClickFeedback) {
      playPreviewClickSound();
    }

    // 1. Ripple Effect
    if (effects.rippleEffect && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const newRipple = { id: Date.now() + Math.random(), x, y };
      setRipples((prev) => [...prev, newRipple]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== newRipple.id));
      }, 500);
    }

    onClick?.(e);
  };

  const hexToGlow = (hex: string, alpha: number) => {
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
  };

  // Base and dynamic styles depending on active effects
  const baseBg = isPrimary ? accentColor : `${accentColor}33`;
  const baseBorder = isPrimary ? accentColor : `${accentColor}80`;

  const classes = [
    'group relative overflow-hidden font-semibold transition-[transform,box-shadow,background-color,border-color,opacity] select-none cursor-pointer',
    // 3. Pressed Depth Offset
    effects.pressedDepthOffset ? 'active:translate-y-[1.5px] active:scale-[0.985]' : '',
    // 7. Scale Bounce & Subtle Lift on Hover
    effects.scaleBounceOnHover ? 'hover:-translate-y-[1.5px] hover:scale-[1.025] active:scale-[0.985]' : '',
    // 4. Breathing Luminous Halo on Primary Install Button (no opacity fade!)
    effects.neonPulseBorder && isPrimary && !disabled ? 'animate-install-glow' : '',
    // 8. Shake Error Animation
    shakeTrigger && effects.shakeErrorAnimation ? 'animate-shake' : '',
    // 10. Smooth Color Fade
    effects.smoothColorFade ? 'duration-200 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]' : 'duration-75',
    // 9. Glassmorphism Blur Highlight
    effects.glassmorphismBlur ? 'backdrop-blur-sm' : '',
    className,
  ].filter(Boolean).join(' ');

  const dynamicStyle: React.CSSProperties = {
    backgroundColor: baseBg,
    borderColor: baseBorder,
    color: textColor,
    ...(effects.neonPulseBorder && isPrimary
      ? ({
          '--aegis-glow-soft': hexToGlow(accentColor, 0.4),
          '--aegis-glow-strong': hexToGlow(accentColor, 0.85),
        } as React.CSSProperties)
      : {}),
    ...style,
  };

  return (
    <button
      ref={buttonRef}
      className={classes}
      onClick={handleClick}
      disabled={disabled}
      style={dynamicStyle}
      {...props}
    >
      {/* Subtle top glass specular bevel */}
      {effects.glassmorphismBlur && !disabled && (
        <span
          className="pointer-events-none absolute inset-x-0 top-0 h-[45%]"
          style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0) 100%)',
          }}
        />
      )}

      {/* 2. Hover Glow / Shimmer Light Beam */}
      {effects.hoverGlowShimmer && !disabled && (
        <span className="pointer-events-none absolute inset-0 -translate-x-[130%] group-hover:animate-shimmer bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-[-22deg]" />
      )}

      {/* 1. Ripple Wave Circles */}
      {effects.rippleEffect &&
        ripples.map((r) => (
          <span
            key={r.id}
            className="pointer-events-none absolute rounded-full bg-white/35 animate-ripple"
            style={{
              left: r.x,
              top: r.y,
              transform: 'translate(-50%, -50%)',
              width: 10,
              height: 10,
            }}
          />
        ))}

      <span className="relative z-10 flex items-center justify-center gap-1.5 w-full h-full">
        {children}
      </span>
    </button>
  );
};
