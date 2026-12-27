import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  SwatchBook,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  Zap,
  Download,
  RefreshCw,
  Check,
  Lock,
  Sparkles,
  UserCheck,
  Users,
  TrendingUp,
  Sun,
  Moon
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  THEME_PROFILES,
  MOTION_PROFILES,
  getThemeProfile,
  getMotionProfile
} from '../../data/themeMotionProfiles';
import { ThemeEngineConfig } from '../../types';

export const AdminThemesModule: React.FC = () => {
  const {
    themeEngineConfig,
    applyThemeEngineConfig,
    rollbackThemeEngineConfig,
    resetThemeEngineDefaults,
    themeHistory,
    isDarkMode,
    setIsDarkMode
  } = useApp();

  const [stagedSkinId, setStagedSkinId] = useState<string>(themeEngineConfig.appThemeId);
  const [stagedMotionId, setStagedMotionId] = useState<string>(themeEngineConfig.appMotionId);
  const [enableGpu, setEnableGpu] = useState<boolean>(themeEngineConfig.enableGpuAcceleration);
  const [reducedMotion, setReducedMotion] = useState<boolean>(themeEngineConfig.reducedMotion);
  const [feedbackMsg, setFeedbackMsg] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  useEffect(() => {
    setStagedSkinId(themeEngineConfig.appThemeId);
    setStagedMotionId(themeEngineConfig.appMotionId);
    setEnableGpu(themeEngineConfig.enableGpuAcceleration);
    setReducedMotion(themeEngineConfig.reducedMotion);
  }, [themeEngineConfig]);

  const activeSkin = getThemeProfile(themeEngineConfig.appThemeId);
  const selectedSkin = getThemeProfile(stagedSkinId);
  const selectedMotion = getMotionProfile(stagedMotionId);

  const showFeedback = (text: string, type: 'success' | 'info' = 'success') => {
    setFeedbackMsg({ text, type });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Apply chosen skin globally to the ENTIRE app across ALL roles
  const handleApplySkin = (skinId?: string) => {
    const targetSkinId = skinId || stagedSkinId;
    const targetSkin = getThemeProfile(targetSkinId);

    const nextConfig: ThemeEngineConfig = {
      authThemeId: targetSkin.id,
      appThemeId: targetSkin.id,
      authMotionId: stagedMotionId,
      appMotionId: stagedMotionId,
      enableGpuAcceleration: enableGpu,
      reducedMotion,
      activeTarget: 'app',
      lastModified: new Date().toISOString()
    };

    applyThemeEngineConfig(nextConfig, `Applied ${targetSkin.name} across all roles`);
    setStagedSkinId(targetSkin.id);
    showFeedback(`"${targetSkin.name}" applied across the entire app for every role.`);
  };

  const handleRollback = () => {
    const ok = rollbackThemeEngineConfig();
    showFeedback(
      ok ? 'Previous skin snapshot restored.' : 'No earlier snapshot available yet.',
      ok ? 'info' : 'info'
    );
  };

  const handleExportPreset = () => {
    const payload = {
      ...themeEngineConfig,
      authThemeId: stagedSkinId,
      appThemeId: stagedSkinId,
      appMotionId: stagedMotionId,
      authMotionId: stagedMotionId
    };
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(payload, null, 2));
    const a = document.createElement('a');
    a.setAttribute('href', dataStr);
    a.setAttribute('download', `m2_skin_${stagedSkinId}.json`);
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl border border-[#2d3a30] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold uppercase tracking-wider">
            <SwatchBook className="w-3.5 h-3.5" />
            <span>Global 3-Skin Theme Studio</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            App Style Skins (Only 3 Official Skins)
          </h1>
          <p className="text-xs sm:text-sm opacity-80 leading-relaxed">
            Choose one of the 3 official M2 skins below. Applying a skin updates the entire application across every portal—User, Reception, Manager, and Super Admin—with matched icons and text contrast.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setIsDarkMode((prev: boolean) => !prev)}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Toggle Light / Dark mode for Ivory & Slate skins"
          >
            {isDarkMode ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4" />}
            <span>{isDarkMode ? 'Light' : 'Dark'}</span>
          </button>

          <button
            onClick={handleRollback}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Rollback</span>
          </button>

          <button
            onClick={handleExportPreset}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>

          <button
            onClick={() => {
              resetThemeEngineDefaults();
              showFeedback('Restored default Midnight Navy & Cyan skin.', 'info');
            }}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMsg && (
        <div
          role="status"
          className={`p-4 rounded-2xl text-white text-xs font-bold flex items-center gap-2 shadow-lg ${
            feedbackMsg.type === 'success' ? 'bg-emerald-700' : 'bg-sky-700'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* STRICTLY 3 STYLE SKINS GRID */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-base font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">
              Choose Official Style Skin (3 Total)
            </h2>
            <p className="text-xs text-[#8a8a8a]">
              Currently active everywhere: <strong>{activeSkin.name}</strong>
            </p>
          </div>
          <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-black/5 dark:bg-white/10 text-[#5a6a5d] dark:text-[#b7e3bd]">
            Applies to All Roles
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {THEME_PROFILES.map((skin) => {
            const isSelected = stagedSkinId === skin.id;
            const isActive = activeSkin.id === skin.id;
            const isDarkCard = skin.id === 'skin_obsidian_navy';

            return (
              <motion.div
                key={skin.id}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                onClick={() => setStagedSkinId(skin.id)}
                className={`rounded-3xl border-2 p-5 transition-all cursor-pointer flex flex-col justify-between shadow-md ${
                  isSelected
                    ? 'border-[#38bdf8] ring-2 ring-[#38bdf8]/40 shadow-xl'
                    : 'border-[#e2ddd4] dark:border-[#354337] hover:border-[#38bdf8]/60'
                } bg-white dark:bg-[#212922]`}
              >
                {/* Live Skin Mini Preview */}
                <div className="space-y-4">
                  <div
                    className="rounded-2xl p-4 border space-y-3 relative overflow-hidden"
                    style={{
                      backgroundColor: skin.tokens.bgDark,
                      borderColor: skin.tokens.borderDark,
                      color: skin.tokens.textDark
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: skin.tokens.primary, color: '#ffffff' }}
                        >
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-extrabold tracking-wide">M2 Preview</span>
                      </div>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: skin.tokens.accent,
                          color: skin.tokens.accentText
                        }}
                      >
                        {isActive ? 'ACTIVE' : 'SKIN'}
                      </span>
                    </div>

                    <div
                      className="rounded-xl p-3 border flex items-center justify-between"
                      style={{
                        backgroundColor: skin.tokens.cardDark,
                        borderColor: skin.tokens.borderDark
                      }}
                    >
                      <div>
                        <div className="text-xs font-bold">Executive Suite</div>
                        <div className="text-[10px] opacity-75">High-contrast icons & text</div>
                      </div>
                      <div
                        className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white"
                        style={{ backgroundColor: skin.tokens.primary }}
                      >
                        Book
                      </div>
                    </div>

                    {/* Swatches */}
                    <div className="flex items-center gap-1.5 pt-1">
                      {skin.previewColors.map((hex, i) => (
                        <span
                          key={i}
                          className="w-5 h-5 rounded-full border border-white/25 shadow-xs"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                      {(skin.id === 'skin_obsidian_navy' || skin.id === 'skin_electric_purple') && (
                        <span className="ml-auto text-[10px] font-semibold opacity-80">
                          {skin.id === 'skin_electric_purple' ? 'Violet Mode' : 'Navy Mode'}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Skin Details */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0]">
                        {skin.name}
                      </h3>
                      {isSelected && (
                        <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center flex-shrink-0">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#8a8a8a] leading-relaxed">{skin.description}</p>
                  </div>
                </div>

                {/* Per-card Instant Apply Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleApplySkin(skin.id);
                  }}
                  className="mt-4 w-full py-2.5 px-4 rounded-xl text-xs font-extrabold text-white transition cursor-pointer flex items-center justify-center gap-1.5 shadow-sm"
                  style={{
                    backgroundColor: skin.tokens.primary
                  }}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isActive ? 'Active on Entire App' : 'Apply to Entire App'}</span>
                </button>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Permanent Hardcoded Role Headers Guarantee Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="space-y-1">
            <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-500" />
              <span>Permanent Locked Role Header Colors</span>
            </h3>
            <p className="text-xs text-[#8a8a8a]">
              Header colors are permanently hardcoded per role and never change regardless of which skin is active.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
            Immutable
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Super Admin: Yellow */}
          <div
            data-keep-light="true"
            className="rounded-2xl p-3.5 border border-[#ca8a04] bg-[#facc15] text-[#1a1400] flex items-center justify-between shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#1a1400] text-[#facc15]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black">Super Admin</div>
                <div className="text-[10px] font-semibold opacity-80">Permanent Yellow</div>
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 opacity-75" />
          </div>

          {/* Reception: Blue */}
          <div
            data-keep-light="true"
            className="rounded-2xl p-3.5 border border-[#1e3a8a] bg-[#1d4ed8] text-white flex items-center justify-between shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white text-[#1d4ed8]">
                <UserCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black">Reception</div>
                <div className="text-[10px] font-semibold opacity-90">Permanent Blue</div>
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 opacity-80" />
          </div>

          {/* User / Guest: Green */}
          <div
            data-keep-light="true"
            className="rounded-2xl p-3.5 border border-[#166534] bg-[#15803d] text-white flex items-center justify-between shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white text-[#15803d]">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black">User / Guest</div>
                <div className="text-[10px] font-semibold opacity-90">Permanent Green</div>
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 opacity-80" />
          </div>

          {/* Manager: Teal */}
          <div
            data-keep-light="true"
            className="rounded-2xl p-3.5 border border-[#115e59] bg-[#0f766e] text-white flex items-center justify-between shadow-xs"
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-white text-[#0f766e]">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-black">Manager</div>
                <div className="text-[10px] font-semibold opacity-90">Permanent Teal</div>
              </div>
            </div>
            <Lock className="w-3.5 h-3.5 opacity-80" />
          </div>
        </div>
      </div>

      {/* Motion Feel & Primary Commit Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-8 p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] flex items-center gap-2">
              <Zap className="w-4 h-4 text-amber-500" />
              <span>Interaction Speed & Accessibility</span>
            </h3>
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableGpu}
                  onChange={(e) => setEnableGpu(e.target.checked)}
                  className="rounded cursor-pointer"
                />
                <span>GPU Smooth</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reducedMotion}
                  onChange={(e) => setReducedMotion(e.target.checked)}
                  className="rounded cursor-pointer"
                />
                <span>Reduced Motion</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {MOTION_PROFILES.map((motionProfile) => {
              const selected = stagedMotionId === motionProfile.id;
              return (
                <button
                  key={motionProfile.id}
                  type="button"
                  onClick={() => setStagedMotionId(motionProfile.id)}
                  className={`p-3 rounded-2xl border-2 text-left transition cursor-pointer ${
                    selected
                      ? 'border-sky-500 bg-sky-500/10'
                      : 'border-[#e2ddd4] dark:border-[#354337] hover:border-sky-500/40'
                  }`}
                >
                  <div className="text-xs font-extrabold">{motionProfile.name}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{motionProfile.entranceDuration}ms response</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-4 p-5 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-3">
          <div className="text-xs space-y-1">
            <div className="opacity-75">Selected Skin</div>
            <div className="font-extrabold text-sm">{selectedSkin.name}</div>
            <div className="opacity-75">Motion: {selectedMotion.name}</div>
          </div>

          <button
            type="button"
            onClick={() => handleApplySkin(stagedSkinId)}
            className="w-full py-3.5 px-5 rounded-2xl bg-[#2c5530] hover:bg-[#234326] text-white font-extrabold text-xs shadow-lg flex items-center justify-center gap-2 cursor-pointer transition"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Apply Skin to Entire App</span>
          </button>

          {themeHistory.length > 0 && (
            <p className="text-[10px] text-center opacity-70">
              {themeHistory.length} rollback snapshot{themeHistory.length === 1 ? '' : 's'} saved
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
