import React, { useState } from 'react';
import { 
  X, 
  Phone, 
  Video, 
  Star, 
  Image as ImageIcon, 
  FileText, 
  ShieldCheck, 
  MapPin, 
  CreditCard, 
  Download, 
  Bell, 
  Volume2, 
  ExternalLink,
  ChevronRight,
  UserCheck
} from 'lucide-react';
import { ChatMessage, Payment } from '../../types';

interface WhatsAppContactDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  contactRole: string;
  contactAvatar?: string;
  branchOrRoom?: string;
  isOnline?: boolean;
  messages: ChatMessage[];
  onStartCall: (type: 'voice' | 'video') => void;
  onOpenLightbox: (url: string) => void;
  onScrollToMessage: (messageId: string) => void;
}

export const WhatsAppContactDrawer: React.FC<WhatsAppContactDrawerProps> = ({
  isOpen,
  onClose,
  contactName,
  contactRole,
  contactAvatar,
  branchOrRoom,
  isOnline = true,
  messages,
  onStartCall,
  onOpenLightbox,
  onScrollToMessage
}) => {
  const [activeTab, setActiveTab] = useState<'info' | 'media' | 'docs' | 'starred'>('info');

  if (!isOpen) return null;

  // Filter media from conversation
  const mediaMessages = messages.filter(m => m.type === 'image' && m.mediaUrl);
  const docMessages = messages.filter(m => (m.type === 'file' || m.type === 'document' || m.type === 'pdf') && m.fileName);
  const starredMessages = messages.filter(m => m.isStarred);

  return (
    <div 
      id="whatsapp-contact-drawer-overlay"
      className="fixed inset-y-0 right-0 z-40 w-full sm:w-80 md:w-96 bg-white dark:bg-[#111b21] border-l border-zinc-200 dark:border-[#2a3942] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200"
    >
      {/* Header */}
      <div className="p-4 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-zinc-200 dark:border-[#2a3942] flex items-center justify-between">
        <h4 className="font-bold text-sm text-zinc-800 dark:text-zinc-100 flex items-center gap-2">
          <span>Contact & Profile Info</span>
        </h4>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-zinc-500 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Profile Overview */}
      <div className="p-6 flex flex-col items-center text-center border-b border-zinc-200 dark:border-[#2a3942] bg-zinc-50/50 dark:bg-[#162127]">
        <div className="relative mb-3">
          <div className="w-24 h-24 rounded-full overflow-hidden border-4 border-[#128C7E]/40 shadow-xl p-0.5 bg-white dark:bg-zinc-800">
            <img 
              src={contactAvatar || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80"} 
              alt={contactName}
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          {isOnline && (
            <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 ring-4 ring-white dark:ring-[#111b21]" />
          )}
        </div>

        <h3 className="text-lg font-bold text-zinc-900 dark:text-white">{contactName}</h3>
        <p className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold mt-0.5">{contactRole}</p>
        {branchOrRoom && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1">{branchOrRoom}</p>
        )}

        {/* Action Call Buttons */}
        <div className="flex items-center justify-center gap-4 mt-5 w-full">
          <button
            onClick={() => onStartCall('voice')}
            className="flex-1 py-2 px-3 rounded-xl bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#128C7E] dark:text-[#25D366] font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            <span>Voice Call</span>
          </button>
          <button
            onClick={() => onStartCall('video')}
            className="flex-1 py-2 px-3 rounded-xl bg-[#128C7E]/10 hover:bg-[#128C7E]/20 text-[#128C7E] dark:text-[#25D366] font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Video className="w-4 h-4" />
            <span>Video Call</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center border-b border-zinc-200 dark:border-[#2a3942] text-xs font-semibold">
        <button
          onClick={() => setActiveTab('info')}
          className={`flex-1 py-2.5 text-center transition cursor-pointer ${activeTab === 'info' ? 'border-b-2 border-[#128C7E] text-[#128C7E] dark:text-[#25D366]' : 'text-zinc-500'}`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('media')}
          className={`flex-1 py-2.5 text-center transition cursor-pointer ${activeTab === 'media' ? 'border-b-2 border-[#128C7E] text-[#128C7E] dark:text-[#25D366]' : 'text-zinc-500'}`}
        >
          Photos ({mediaMessages.length})
        </button>
        <button
          onClick={() => setActiveTab('docs')}
          className={`flex-1 py-2.5 text-center transition cursor-pointer ${activeTab === 'docs' ? 'border-b-2 border-[#128C7E] text-[#128C7E] dark:text-[#25D366]' : 'text-zinc-500'}`}
        >
          Docs ({docMessages.length})
        </button>
        <button
          onClick={() => setActiveTab('starred')}
          className={`flex-1 py-2.5 text-center transition cursor-pointer ${activeTab === 'starred' ? 'border-b-2 border-[#128C7E] text-[#128C7E] dark:text-[#25D366]' : 'text-zinc-500'}`}
        >
          Starred ({starredMessages.length})
        </button>
      </div>

      {/* Tab Content Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar space-y-4">
        {/* Info Tab */}
        {activeTab === 'info' && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 space-y-2">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold">
                <ShieldCheck className="w-4 h-4" />
                <span>Encrypted Concierge Channel</span>
              </div>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Messages, voice clips, and document attachments are securely routed through M2 Hotel Cloud Infrastructure.
              </p>
            </div>

            <div className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 space-y-2">
              <span className="text-[10px] uppercase font-bold text-zinc-400">Hotel Location</span>
              <p className="font-semibold text-zinc-800 dark:text-zinc-200">
                Plot 18, Victoria Island Waterfront Manor, Lagos
              </p>
              <p className="text-[11px] text-zinc-500">Concierge Desk Open 24/7</p>
            </div>
          </div>
        )}

        {/* Media Tab */}
        {activeTab === 'media' && (
          <div>
            {mediaMessages.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 text-xs">
                <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <span>No photos shared yet</span>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2">
                {mediaMessages.map(msg => (
                  <div 
                    key={msg.id}
                    onClick={() => onOpenLightbox(msg.mediaUrl!)}
                    className="aspect-square rounded-xl overflow-hidden cursor-pointer hover:opacity-80 transition bg-black/10 border border-black/5"
                  >
                    <img 
                      src={msg.mediaUrl} 
                      alt="Thumbnail" 
                      className="w-full h-full object-cover" 
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Docs Tab */}
        {activeTab === 'docs' && (
          <div className="space-y-2">
            {docMessages.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 text-xs">
                <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <span>No documents attached yet</span>
              </div>
            ) : (
              docMessages.map(msg => (
                <div 
                  key={msg.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-black/5 dark:bg-white/5 border border-black/5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-5 h-5 text-red-500 flex-shrink-0" />
                    <div className="truncate">
                      <p className="font-semibold text-xs truncate">{msg.fileName || msg.content}</p>
                      <span className="text-[10px] text-zinc-500">{msg.fileSize || 'PDF'}</span>
                    </div>
                  </div>
                  <a
                    href={msg.mediaUrl || '#'}
                    download={msg.fileName || 'file.pdf'}
                    className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                </div>
              ))
            )}
          </div>
        )}

        {/* Starred Messages Tab */}
        {activeTab === 'starred' && (
          <div className="space-y-2">
            {starredMessages.length === 0 ? (
              <div className="py-12 text-center text-zinc-400 text-xs">
                <Star className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <span>No starred messages yet</span>
              </div>
            ) : (
              starredMessages.map(msg => (
                <div
                  key={msg.id}
                  onClick={() => onScrollToMessage(msg.id)}
                  className="p-3 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-amber-500/10 border border-black/5 hover:border-amber-500/30 cursor-pointer transition space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
                    <span className="font-bold text-[#128C7E]">{msg.senderName}</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <p className="text-zinc-800 dark:text-zinc-200 line-clamp-2">{msg.content}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
