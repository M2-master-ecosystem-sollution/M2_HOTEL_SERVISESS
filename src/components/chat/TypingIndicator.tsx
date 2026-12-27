import React from 'react';

interface TypingIndicatorProps {
  name?: string;
  role?: string;
  avatar?: string;
  channel?: string;
}

export const TypingIndicator: React.FC<TypingIndicatorProps> = ({
  name = 'Staff Member',
  role,
  avatar
}) => {
  return (
    <div className="flex items-end gap-2 my-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
      {avatar && (
        <img 
          src={avatar} 
          alt={name} 
          className="w-7 h-7 rounded-full object-cover border border-black/10 dark:border-white/10 shadow-sm"
        />
      )}
      <div className="flex flex-col items-start">
        <span className="text-[10px] font-semibold text-[#128C7E] dark:text-[#25D366] ml-2 mb-0.5">
          {name} {role ? `(${role})` : ''} is typing...
        </span>
        <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-white dark:bg-[#202c33] border border-black/5 dark:border-white/10 shadow-md flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-[#128C7E] dark:bg-[#25D366] animate-bounce [animation-delay:-0.3s]" />
          <div className="w-2 h-2 rounded-full bg-[#128C7E] dark:bg-[#25D366] animate-bounce [animation-delay:-0.15s]" />
          <div className="w-2 h-2 rounded-full bg-[#128C7E] dark:bg-[#25D366] animate-bounce" />
        </div>
      </div>
    </div>
  );
};
