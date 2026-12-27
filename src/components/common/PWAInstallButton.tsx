import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useLanguage } from '../../context/LanguageContext';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#2c5530] hover:bg-[#234326] text-white text-xs font-bold border-2 border-black shadow-[0_3px_0_0_#000000,0_5px_12px_rgba(0,0,0,0.45)] active:translate-y-[1px] active:shadow-[0_1px_0_0_#000000] transition cursor-pointer"
        title={t('install_app')}
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden md:inline">{t('install_app')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#2c5530]/10 hover:bg-[#2c5530]/20 border-2 border-black shadow-[0_3px_0_0_#000000,0_5px_12px_rgba(0,0,0,0.45)] active:translate-y-[1px] active:shadow-[0_1px_0_0_#000000] text-[#2c5530] dark:text-[#b7e3bd] text-xs font-bold transition cursor-pointer"
          title={t('install_ios')}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{t('install_ios')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3 mb-3">
                <h3 className="text-base font-extrabold text-[#2c332d] dark:text-[#f8f5f0]">
                  {t('ios_install_title')}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  className="p-1 rounded-lg hover:bg-[#ede8e0] dark:hover:bg-[#2b362d] text-[#5a6a5d] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#3d3d3d] dark:text-[#c4bfb6] list-decimal list-inside">
                <li>{t('ios_install_step1')}</li>
                <li>{t('ios_install_step2')}</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#2c5530] hover:bg-[#234326] py-2.5 text-xs font-bold text-white transition cursor-pointer"
              >
                {t('close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
