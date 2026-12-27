import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { useLanguage } from '../../context/LanguageContext';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-xl bg-[#c97c5d] px-3.5 py-2 text-xs font-bold text-white shadow-xl border border-white/20"
    >
      <WifiOff className="w-3.5 h-3.5 animate-pulse" />
      <span>{t('offline_banner')}</span>
    </div>
  );
};
