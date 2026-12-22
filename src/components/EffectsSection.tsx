import React from 'react';
import { InstallerEffectConfig, ProgressBarStyle } from '../effectsConfig';
import { LuxuryProgressBar } from './LuxuryProgressBar';
import {
  Waves,
  Sparkles,
  ArrowDownToDot,
  Activity,
  Volume2,
  PartyPopper,
  ZoomIn,
  Vibrate,
  Layers,
  Palette,
  CheckCircle2,
  AppWindow,
} from 'lucide-react';

interface EffectsSectionProps {
  effects: InstallerEffectConfig;
  onChange: (newEffects: InstallerEffectConfig) => void;
  t: any;
  accentColor?: string;
  surfaceColor?: string;
}

type BooleanEffectKey = Exclude<keyof InstallerEffectConfig, 'progressBarStyle'>;

export const EffectsSection: React.FC<EffectsSectionProps> = ({
  effects,
  onChange,
  t,
  accentColor = '#3E4B37',
  surfaceColor = '#182115',
}) => {
  const toggleEffect = (key: BooleanEffectKey) => {
    onChange({
      ...effects,
      [key]: !effects[key],
    });
  };

  const setProgressStyle = (style: ProgressBarStyle) => {
    onChange({
      ...effects,
      progressBarStyle: style,
    });
  };

  const enableAll = () => {
    onChange({
      ...effects,
      windowTransitions: true,
      rippleEffect: true,
      hoverGlowShimmer: true,
      pressedDepthOffset: true,
      neonPulseBorder: true,
      soundClickFeedback: true,
      successParticleBurst: true,
      scaleBounceOnHover: true,
      shakeErrorAnimation: true,
      glassmorphismBlur: true,
      smoothColorFade: true,
    });
  };

  const disableAll = () => {
    onChange({
      ...effects,
      windowTransitions: false,
      rippleEffect: false,
      hoverGlowShimmer: false,
      pressedDepthOffset: false,
      neonPulseBorder: false,
      soundClickFeedback: false,
      successParticleBurst: false,
      scaleBounceOnHover: false,
      shakeErrorAnimation: false,
      glassmorphismBlur: false,
      smoothColorFade: false,
    });
  };

  const progressStyleCards: {
    id: ProgressBarStyle;
    title: string;
    desc: string;
    sampleValue: number;
  }[] = [
    {
      id: 'luxury-sheen',
      title: t.progressStyleLuxurySheenTitle || 'Luxusný svetelný lesk',
      desc: t.progressStyleLuxurySheenDesc || 'Kovový prechod s prechádzajúcim odleskom.',
      sampleValue: 74,
    },
    {
      id: 'liquid-energy',
      title: t.progressStyleLiquidEnergyTitle || 'Tekutá energia',
      desc: t.progressStyleLiquidEnergyDesc || 'Plynúce svetelné vlny a pulzujúca špička.',
      sampleValue: 68,
    },
    {
      id: 'kinetic-stripes',
      title: t.progressStyleKineticStripesTitle || 'Kinetické pruhy',
      desc: t.progressStyleKineticStripesDesc || 'Moderné šikmé svetelné pruhy v pohybe.',
      sampleValue: 82,
    },
    {
      id: 'classic-clean',
      title: t.progressStyleClassicCleanTitle || 'Klasický čistý',
      desc: t.progressStyleClassicCleanDesc || 'Minimalistická zaoblená lišta bez pohybu.',
      sampleValue: 62,
    },
  ];

  const items: {
    key: BooleanEffectKey;
    title: string;
    desc: string;
    icon: React.ComponentType<{ size?: number; className?: string }>;
  }[] = [
    {
      key: 'windowTransitions',
      title: t.effectWindowTransitionsTitle || 'Plynulé otvorenie a prechody',
      desc: t.effectWindowTransitionsDesc || 'Jemný príchod okna a animované prechody dialógov.',
      icon: AppWindow,
    },
    {
      key: 'hoverGlowShimmer',
      title: t.effectHoverGlowTitle,
      desc: t.effectHoverGlowDesc,
      icon: Sparkles,
    },
    {
      key: 'scaleBounceOnHover',
      title: t.effectScaleBounceTitle,
      desc: t.effectScaleBounceDesc,
      icon: ZoomIn,
    },
    {
      key: 'neonPulseBorder',
      title: t.effectNeonPulseTitle,
      desc: t.effectNeonPulseDesc,
      icon: Activity,
    },
    {
      key: 'rippleEffect',
      title: t.effectRippleTitle,
      desc: t.effectRippleDesc,
      icon: Waves,
    },
    {
      key: 'pressedDepthOffset',
      title: t.effectDepthOffsetTitle,
      desc: t.effectDepthOffsetDesc,
      icon: ArrowDownToDot,
    },
    {
      key: 'successParticleBurst',
      title: t.effectParticleBurstTitle,
      desc: t.effectParticleBurstDesc,
      icon: PartyPopper,
    },
    {
      key: 'shakeErrorAnimation',
      title: t.effectShakeErrorTitle,
      desc: t.effectShakeErrorDesc,
      icon: Vibrate,
    },
    {
      key: 'glassmorphismBlur',
      title: t.effectGlassmorphismTitle,
      desc: t.effectGlassmorphismDesc,
      icon: Layers,
    },
    {
      key: 'smoothColorFade',
      title: t.effectColorFadeTitle,
      desc: t.effectColorFadeDesc,
      icon: Palette,
    },
    {
      key: 'soundClickFeedback',
      title: t.effectSoundFeedbackTitle,
      desc: t.effectSoundFeedbackDesc,
      icon: Volume2,
    },
  ];

  const activeCount = items.filter((item) => Boolean(effects[item.key])).length;

  return (
    <div className="space-y-4">
      {/* Progress Bar Style Picker (2x2 Grid with live animated previews) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[#F5F7F2]">
            {t.progressStyleTitle || 'Štýl priebehu inštalácie (Progress Bar)'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {progressStyleCards.map((card) => {
            const isSelected = effects.progressBarStyle === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setProgressStyle(card.id)}
                className={`text-left p-2.5 rounded-md border transition-colors cursor-pointer flex flex-col gap-2 ${
                  isSelected
                    ? 'bg-[#182315] border-[#919B82] text-[#F5F7F2]'
                    : 'bg-[#111710]/60 border-[#263121]/80 text-[#919B82] hover:border-[#3E4B37]'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5 w-full">
                  <span className="text-[10.5px] font-bold truncate">{card.title}</span>
                  {isSelected && <CheckCircle2 size={12} className="text-[#919B82] shrink-0" />}
                </div>
                <LuxuryProgressBar
                  value={card.sampleValue}
                  styleVariant={card.id}
                  accentColor={accentColor}
                  surfaceColor={surfaceColor}
                  compact
                  isActive
                />
                <p className="text-[9px] leading-snug text-[#919B82]/85 line-clamp-2">
                  {card.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Motion & Control Toggles */}
      <div className="pt-2 border-t border-[#263121]/70 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-[#919B82] tabular-nums">
            Aktívnych efektov: <strong className="text-[#F5F7F2]">{activeCount} / {items.length}</strong>
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={enableAll}
              className="text-[10px] text-[#919B82] hover:text-[#F5F7F2] underline cursor-pointer transition-colors whitespace-nowrap"
            >
              {t.effectsEnableAll}
            </button>
            <span className="text-[10px] text-[#3E4B37]">·</span>
            <button
              type="button"
              onClick={disableAll}
              className="text-[10px] text-[#919B82] hover:text-[#F5F7F2] underline cursor-pointer transition-colors whitespace-nowrap"
            >
              {t.effectsDisableAll}
            </button>
          </div>
        </div>

        <p className="text-[10px] leading-relaxed text-[#919B82]/80">
          {t.effectsSectionDesc}
        </p>

        <div className="space-y-1.5 max-h-[340px] overflow-y-auto custom-scrollbar pr-1">
          {items.map((item) => {
            const Icon = item.icon;
            const isEnabled = Boolean(effects[item.key]);

            return (
              <div
                key={item.key}
                onClick={() => toggleEffect(item.key)}
                className={`p-2.5 rounded border transition-colors cursor-pointer flex items-start gap-2.5 ${
                  isEnabled
                    ? 'bg-[#182315] border-[#3E4B37] text-[#F5F7F2]'
                    : 'bg-[#111710]/50 border-[#263121]/60 text-[#919B82]/70 hover:border-[#3E4B37]/60'
                }`}
              >
                <div className="mt-0.5 shrink-0">
                  <div
                    className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors ${
                      isEnabled
                        ? 'bg-[#3E4B37] border-[#919B82] text-white'
                        : 'border-[#3E4B37]/60 bg-transparent'
                    }`}
                  >
                    {isEnabled && <CheckCircle2 size={12} strokeWidth={3} />}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <Icon size={13} className={isEnabled ? 'text-[#919B82]' : 'text-[#55604C]'} />
                    <span className="text-[11px] font-bold tracking-wide truncate">
                      {item.title}
                    </span>
                  </div>
                  <p className="text-[9.5px] leading-tight text-[#919B82]/90">
                    {item.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
