import React from 'react';
import { Loader2 } from 'lucide-react';

interface LoadingFallbackProps {
  label?: string;
}

export const LoadingFallback: React.FC<LoadingFallbackProps> = ({
  label = 'Loading module...',
}) => (
  <div className="w-full min-h-[200px] flex items-center justify-center p-8">
    <div className="flex items-center gap-3 px-5 py-3 rounded-2xl bg-white/80 dark:bg-[#212922] border border-[#e5e0d5] dark:border-[#323d33] shadow-sm text-sm font-semibold text-[#2c5530] dark:text-[#b7e3bd]">
      <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />
      <span>{label}</span>
    </div>
  </div>
);
