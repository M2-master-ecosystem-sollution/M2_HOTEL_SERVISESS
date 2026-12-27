import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, BookOpen, Building2, GraduationCap, Wallet } from 'lucide-react';
import { M2AppSplashConfig } from '../../config/m2AppsSplashConfig';

interface UniversalSplashScreenProps {
  config: M2AppSplashConfig;
  onEnterPortal: () => void;
}

const CornerBadgeIcon: React.FC<{ iconName: M2AppSplashConfig['iconName']; className?: string }> = ({
  iconName,
  className = 'w-5 h-5'
}) => {
  switch (iconName) {
    case 'wallet':
      return <Wallet className={className} strokeWidth={2.2} />;
    case 'school':
      return <GraduationCap className={className} strokeWidth={2.2} />;
    case 'ledger':
      return <BookOpen className={className} strokeWidth={2.2} />;
    case 'hotel':
    default:
      return <Building2 className={className} strokeWidth={2.2} />;
  }
};

/**
 * Universal Splash Screen Engine
 * Renders the luxury emerald-and-gold photographic splash layout when config.heroImage
 * is provided (e.g. M2 Hotels), otherwise renders the clean wave + M2 monogram layout.
 *
 * Strictly persistent: contains NO auto-dismiss timer. The splash screen stays visible
 * until the user explicitly presses the "Enter Portal" button.
 */
export const UniversalSplashScreen: React.FC<UniversalSplashScreenProps> = ({
  config,
  onEnterPortal
}) => {
  const { theme } = config;

  // Luxury Photographic Hospitality Splash (matches the attached M2 Hotels style)
  if (config.heroImage) {
    return (
      <div
        data-m2-splash={config.id}
        className="relative min-h-[100dvh] w-full overflow-hidden text-white flex flex-col items-center justify-center select-none"
        style={{
          background: `radial-gradient(circle at 50% 30%, ${theme.glowRgba} 0%, transparent 55%), radial-gradient(circle at 50% 10%, ${theme.secondaryGlowRgba} 0%, transparent 45%), linear-gradient(180deg, ${theme.bgFrom} 0%, ${theme.bgVia} 58%, ${theme.bgTo} 100%)`
        }}
      >
        {/* Ambient blurred luxury backdrop on wide desktop screens */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <img
            src={config.heroImage}
            alt=""
            className="w-full h-full object-cover object-center opacity-20 blur-3xl scale-110"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${theme.bgFrom}e6 0%, ${theme.bgFrom}b3 35%, ${theme.bgVia}e8 68%, ${theme.bgTo}fa 100%)`
            }}
          />
        </div>

        {/* Top Brand Header (crisp live HTML — green M2 badge + M2 Hotels + gold divider subtitle) */}
        <motion.header
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="relative z-20 w-full max-w-lg px-5 pt-5 sm:pt-7 pb-3 flex flex-col items-center text-center"
        >
          <div className="flex items-center justify-center gap-3.5 sm:gap-4">
            <div
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex flex-col items-center justify-center border border-[#34f5a8]/70 flex-shrink-0"
              style={{
                background: 'linear-gradient(180deg, #00b857 0%, #007d3d 100%)',
                boxShadow: '0 0 24px rgba(52, 245, 168, 0.35), inset 0 1px 0 rgba(255,255,255,0.4)'
              }}
            >
              <CornerBadgeIcon
                iconName={config.iconName}
                className="w-3.5 h-3.5 text-white/95 -mb-0.5"
              />
              <span className="text-[19px] sm:text-[21px] font-black tracking-tight text-white leading-none">
                M2
              </span>
            </div>
            <span className="text-[28px] sm:text-[34px] font-extrabold tracking-tight text-white leading-none drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
              {config.appName}
            </span>
          </div>

          {config.subtitleBadge && (
            <div className="mt-3 w-full max-w-[360px] flex items-center justify-center gap-3">
              <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#e5bc5f]/90 to-[#e5bc5f]" />
              <span className="text-[10px] sm:text-[11px] font-bold tracking-[0.22em] uppercase text-white/95 whitespace-nowrap drop-shadow-xs">
                {config.subtitleBadge}
              </span>
              <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#e5bc5f]/90 to-[#e5bc5f]" />
            </div>
          )}
        </motion.header>

        {/* Center Hero Photograph Stage — cleanly cropped to show ONLY the pure photo band (12.7%–55.7%) with zero baked-in text */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[540px] sm:max-w-[640px] mx-auto flex-shrink-0 -mt-1"
        >
          <div
            className="relative w-full overflow-hidden"
            style={{ aspectRatio: '1052 / 642' }}
          >
            <img
              src={config.heroImage}
              alt={`${config.appName} luxury hospitality receptionist`}
              className="absolute left-0 w-full h-auto max-w-none pointer-events-none select-none"
              style={{ top: '-29.6%' }}
            />

            {/* Soft top fade into obsidian-emerald header */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[14%]"
              style={{
                background: `linear-gradient(180deg, ${theme.bgFrom} 0%, ${theme.bgFrom}99 45%, transparent 100%)`
              }}
            />

            {/* Soft bottom fade into deep emerald text/CTA stage */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[26%]"
              style={{
                background: `linear-gradient(0deg, ${theme.bgTo} 0%, ${theme.bgVia}d9 42%, transparent 100%)`
              }}
            />

            {/* Soft side vignettes for seamless widescreen blending */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-16"
              style={{
                background: `linear-gradient(90deg, ${theme.bgFrom}e6 0%, transparent 100%)`
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-16"
              style={{
                background: `linear-gradient(270deg, ${theme.bgFrom}e6 0%, transparent 100%)`
              }}
            />
          </div>
        </motion.div>

        {/* Bottom Welcome Title, Tagline, Progress Bar & Persistent Glowing Enter Portal Button */}
        <main className="relative z-20 w-full max-w-lg px-6 -mt-6 sm:-mt-10 pb-9 sm:pb-12 flex flex-col items-center text-center">
          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.12, ease: 'easeOut' }}
            className="flex flex-col items-center"
          >
            <span className="text-[36px] sm:text-[46px] font-extrabold tracking-tight leading-[1.06] text-white drop-shadow-[0_3px_14px_rgba(0,0,0,0.55)]">
              Welcome to
            </span>
            <span
              className={`mt-0.5 text-[42px] sm:text-[54px] font-black tracking-tight leading-[1.04] drop-shadow-[0_4px_18px_rgba(52,245,168,0.28)] ${theme.accentTextClass}`}
            >
              {config.appName}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22, ease: 'easeOut' }}
            className="mt-3.5 sm:mt-4 max-w-[340px] sm:max-w-[440px] text-[14px] sm:text-[16px] leading-[1.55] text-white/90 font-medium drop-shadow-[0_1px_6px_rgba(0,0,0,0.5)]"
          >
            {config.tagline}
          </motion.p>

          {/* Animated horizontal progress bar (visual indicator only — NEVER auto-dismisses) */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: 'easeOut' }}
            className="mt-6 sm:mt-7 w-[240px] sm:w-[300px] h-[5px] sm:h-[6px] rounded-full bg-white/45 overflow-hidden relative shadow-inner"
            role="progressbar"
            aria-label={`${config.appName} ready`}
          >
            <motion.div
              initial={{ width: '12%' }}
              animate={{ width: '100%' }}
              transition={{ duration: 1.9, ease: [0.22, 1, 0.36, 1] }}
              className="relative h-full rounded-full overflow-hidden"
              style={{
                background: 'linear-gradient(90deg, #10d684 0%, #34f5a8 100%)',
                boxShadow: '0 0 14px rgba(52, 245, 168, 0.7)'
              }}
            >
              <motion.span
                aria-hidden="true"
                animate={{ x: ['-100%', '200%'] }}
                transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.6 }}
                className="block w-1/2 h-full bg-gradient-to-r from-transparent via-white/55 to-transparent"
              />
            </motion.div>
          </motion.div>

          {/* Persistent Glowing Pill Enter Portal Button */}
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38, ease: 'easeOut' }}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={onEnterPortal}
            className="group mt-6 sm:mt-7 min-w-[238px] sm:min-w-[268px] px-10 sm:px-12 py-3.5 sm:py-4 rounded-full text-[17px] sm:text-[18px] font-bold tracking-wide text-white inline-flex items-center justify-center gap-3 cursor-pointer transition-all hover:brightness-115"
            style={{
              background: 'linear-gradient(180deg, rgba(4, 38, 25, 0.92) 0%, rgba(2, 24, 15, 0.96) 100%)',
              border: '2px solid #34f5a8',
              boxShadow:
                '0 0 26px rgba(52, 245, 168, 0.5), 0 10px 28px rgba(0, 0, 0, 0.45), inset 0 0 14px rgba(52, 245, 168, 0.2)'
            }}
          >
            <span>{config.ctaLabel}</span>
            <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
          </motion.button>
        </main>
      </div>
    );
  }

  // Fallback Wave + M2 Monogram Layout for other M2 Ecosystem apps without custom hero photography
  const waveId = `m2-wave-${config.id}`;

  return (
    <div
      data-m2-splash={config.id}
      className="relative min-h-[100dvh] w-full overflow-hidden text-white flex flex-col items-center justify-between px-6 py-10 sm:py-12 select-none"
      style={{
        background: `radial-gradient(circle at 50% 34%, ${theme.glowRgba} 0%, transparent 52%), linear-gradient(180deg, ${theme.bgFrom} 0%, ${theme.bgVia} 54%, ${theme.bgTo} 100%)`
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 right-0 top-[26%] sm:top-[24%] w-full h-[38vh] sm:h-[42vh] opacity-90"
      >
        <defs>
          <linearGradient id={`${waveId}-mid-line`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.accentHex} stopOpacity="0.06" />
            <stop offset="28%" stopColor={theme.accentHex} stopOpacity="0.32" />
            <stop offset="68%" stopColor={theme.primaryHex} stopOpacity="0.52" />
            <stop offset="100%" stopColor={theme.accentHex} stopOpacity="0.14" />
          </linearGradient>
          <linearGradient id={`${waveId}-mid-fill`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={theme.primaryHex} stopOpacity="0.18" />
            <stop offset="100%" stopColor={theme.bgVia} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          d="M-80,145 C180,265 440,320 710,210 C980,100 1200,75 1520,175 L1520,420 L-80,420 Z"
          fill={`url(#${waveId}-mid-fill)`}
        />
        <path
          d="M-80,145 C180,265 440,320 710,210 C980,100 1200,75 1520,175"
          fill="none"
          stroke={`url(#${waveId}-mid-line)`}
          strokeWidth="2.5"
        />
      </svg>

      <div className="h-6 sm:h-10 flex-shrink-0" aria-hidden="true" />

      <main className="relative z-10 w-full max-w-lg flex flex-col items-center text-center my-auto">
        <div
          className="relative mb-9 sm:mb-10 w-[108px] h-[108px] sm:w-[120px] sm:h-[120px] rounded-[28px] sm:rounded-[32px] border border-white/25 flex items-center justify-center overflow-hidden"
          style={{
            background: `linear-gradient(180deg, ${theme.accentHex} 0%, ${theme.primaryHex} 52%, ${theme.secondaryHex} 100%)`,
            boxShadow: '0 20px 48px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.48)'
          }}
        >
          <div className="absolute top-3.5 right-3.5 text-white/95">
            <CornerBadgeIcon iconName={config.iconName} className="w-5 h-5 sm:w-[22px] sm:h-[22px]" />
          </div>
          <span className="relative text-[40px] sm:text-[44px] font-black tracking-tight text-white leading-none pt-1 pr-1.5">
            M2
          </span>
        </div>

        <h1 className="text-[34px] sm:text-[44px] font-extrabold tracking-tight leading-[1.15] text-white">
          <span>Welcome to </span>
          <span className={`whitespace-nowrap ${theme.accentTextClass}`}>{config.appName}</span>
        </h1>

        <p className="mt-4 sm:mt-5 max-w-[330px] sm:max-w-[400px] text-[15px] sm:text-[16px] leading-[1.6] text-white/75 font-normal">
          {config.tagline}
        </p>
      </main>

      <div className="relative z-10 w-full flex flex-col items-center gap-5 sm:gap-6 pt-10 pb-2 sm:pb-4">
        <div
          className="w-56 sm:w-64 h-[4px] rounded-full bg-white/15 overflow-hidden"
          role="progressbar"
          aria-label={`Loading ${config.appName}`}
        >
          <motion.div
            initial={{ width: '10%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{
              background: `linear-gradient(90deg, ${theme.primaryHex}, ${theme.accentHex})`,
              boxShadow: `0 0 12px ${theme.accentHex}`
            }}
          />
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onEnterPortal}
          className="min-w-[196px] sm:min-w-[216px] px-10 py-3.5 sm:py-4 rounded-full text-[15px] sm:text-[16px] font-semibold tracking-wide text-white border border-white/25 cursor-pointer inline-flex items-center justify-center gap-2.5"
          style={{
            backgroundColor: theme.bgFrom
          }}
        >
          <span>{config.ctaLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </motion.button>
      </div>
    </div>
  );
};
