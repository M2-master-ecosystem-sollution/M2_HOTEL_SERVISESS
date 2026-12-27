import React from 'react';
import { Globe, CheckCircle2 } from 'lucide-react';
import { useLanguage, AppLanguage } from '../../context/LanguageContext';

interface LanguagePreferenceCardProps {
  variant?: 'default' | 'compact';
  className?: string;
}

const LANGUAGE_OPTIONS: Array<{
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  description: string;
}> = [
  {
    code: 'en',
    label: 'English',
    nativeLabel: 'EN',
    description: 'Default English interface'
  },
  {
    code: 'ha',
    label: 'Hausa',
    nativeLabel: 'HA',
    description: 'Fassarar manhaja zuwa Hausa'
  }
];

/**
 * Shared profile language preference selector used inside every user's profile
 * (Super Admin, Manager, Reception/Staff, and Guest).
 */
export const LanguagePreferenceCard: React.FC<LanguagePreferenceCardProps> = ({
  variant = 'default',
  className = ''
}) => {
  const { language, setLanguage } = useLanguage();

  return (
    <div
      className={`rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-3 ${
        variant === 'compact' ? 'p-4' : 'p-5 sm:p-6'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/25 flex items-center justify-center flex-shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-extrabold text-sm text-[#2c332d] dark:text-[#f8f5f0] truncate">
              {language === 'ha' ? 'Harshe (Language)' : 'Language Preference'}
            </h3>
            <p className="text-[11px] text-[#8a8a8a] dark:text-[#a19b8f] truncate">
              {language === 'ha'
                ? 'Zaɓi harshen da kake son ganin manhaja'
                : 'Choose your preferred portal display language'}
            </p>
          </div>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-sky-500/12 border border-sky-500/30 text-[10px] font-extrabold uppercase text-sky-700 dark:text-sky-300 flex-shrink-0">
          {language.toUpperCase()}
        </span>
      </div>

      <div className={`grid gap-2.5 ${variant === 'compact' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {LANGUAGE_OPTIONS.map((opt) => {
          const isActive = language === opt.code;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLanguage(opt.code)}
              aria-pressed={isActive}
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border text-left transition cursor-pointer ${
                isActive
                  ? 'bg-sky-600 text-white border-sky-700 shadow-sm'
                  : 'bg-[#f8f5f0] dark:bg-[#181f19] text-[#2c332d] dark:text-[#ede8e0] border-[#e2ddd4] dark:border-[#354337] hover:border-sky-400'
              }`}
            >
              <div className="min-w-0">
                <p className="text-xs font-extrabold leading-tight flex items-center gap-1.5">
                  <span>{opt.label}</span>
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                      isActive ? 'bg-white/20 text-white' : 'bg-black/5 dark:bg-white/10 text-[#666] dark:text-[#aaa]'
                    }`}
                  >
                    {opt.nativeLabel}
                  </span>
                </p>
                <p
                  className={`text-[10px] mt-0.5 truncate ${
                    isActive ? 'text-sky-100' : 'text-[#8a8a8a] dark:text-[#a19b8f]'
                  }`}
                >
                  {opt.description}
                </p>
              </div>
              {isActive && <CheckCircle2 className="w-4 h-4 text-white flex-shrink-0" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
