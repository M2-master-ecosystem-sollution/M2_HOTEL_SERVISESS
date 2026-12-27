import React, { useState, useRef, useEffect } from 'react';
import { 
  Phone, 
  Video, 
  Search, 
  MoreVertical, 
  Info, 
  ShieldCheck, 
  ShieldAlert, 
  Sparkles, 
  Utensils, 
  BedDouble, 
  Car, 
  HelpCircle, 
  X, 
  Trash2, 
  Star, 
  Download,
  Filter,
  CheckCircle2,
  Lock
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ChatMessage, UserRole, Payment } from '../../types';
import { WhatsAppMessageBubble } from './WhatsAppMessageBubble';
import { WhatsAppComposer } from './WhatsAppComposer';
import { WhatsAppCallModal } from './WhatsAppCallModal';
import { WhatsAppContactDrawer } from './WhatsAppContactDrawer';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';
import { TypingIndicator } from './TypingIndicator';

export const ChatSystem: React.FC = () => {
  const { 
    currentRole, 
    chatMessages, 
    sendRichChatMessage, 
    toggleReaction,
    toggleStarMessage,
    clearChatMessages,
    deleteChatMessage, 
    currentUser, 
    selectedBranch,
    payments,
    typingStatus 
  } = useApp();

  const [activeChatTab, setActiveChatTab] = useState<'reception' | 'admin' | 'guest'>(
    currentRole === 'guest' ? 'reception' : currentRole === 'reception' ? 'guest' : 'reception'
  );
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isStarredFilter, setIsStarredFilter] = useState(false);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);

  // Modals & Drawers
  const [selectedImageLightbox, setSelectedImageLightbox] = useState<string | null>(null);
  const [viewingReceipt, setViewingReceipt] = useState<Payment | null>(null);
  const [isContactDrawerOpen, setIsContactDrawerOpen] = useState(false);
  const [callModalState, setCallModalState] = useState<{
    isOpen: boolean;
    type: 'voice' | 'video';
    targetName: string;
  }>({
    isOpen: false,
    type: 'voice',
    targetName: 'Front Desk Reception'
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentTypingInfo = currentRole === 'guest'
    ? (typingStatus?.['guest_direct'] || typingStatus?.['guest'])
    : currentRole === 'reception'
      ? (activeChatTab === 'admin' ? (typingStatus?.['admin_direct'] || typingStatus?.['admin']) : (typingStatus?.['guest_direct'] || typingStatus?.['guest']))
      : (typingStatus?.['broadcast'] || typingStatus?.['admin'] || (selectedBranch !== 'All Branches' ? typingStatus?.[selectedBranch] : undefined));

  // Auto-scroll on new messages or typing state changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, activeChatTab, currentTypingInfo?.isTyping]);

  // Enforce communication rules:
  // 1. Guest -> Reception ONLY
  // 2. Reception -> Guest OR Admin
  // 3. Super Admin -> Reception ONLY (Admin CANNOT message guest terminals directly)
  const safeMessages = chatMessages || [];
  
  const filteredMessages = safeMessages.filter(msg => {
    // Hide messages deleted for current user
    if (msg.deletedForUsers && msg.deletedForUsers.includes(currentUser.id)) {
      return false;
    }

    // Starred filter
    if (isStarredFilter && !msg.isStarred) {
      return false;
    }

    // Role-specific channel routing
    if (currentRole === 'guest') {
      return (msg.senderRole === 'guest' && msg.recipientRole === 'reception') ||
             (msg.senderRole === 'reception' && msg.recipientRole === 'guest');
    } else if (currentRole === 'reception') {
      if (activeChatTab === 'admin') {
        return (msg.senderRole === 'reception' && msg.recipientRole === 'admin') ||
               (msg.senderRole === 'admin' && msg.recipientRole === 'reception');
      } else {
        return (msg.senderRole === 'guest' && msg.recipientRole === 'reception') ||
               (msg.senderRole === 'reception' && msg.recipientRole === 'guest');
      }
    } else {
      // Super Admin: Communicates strictly with Reception
      return (msg.senderRole === 'reception' && msg.recipientRole === 'admin') ||
             (msg.senderRole === 'admin' && msg.recipientRole === 'reception');
    }
  }).filter(msg => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      (msg.content && msg.content.toLowerCase().includes(query)) ||
      (msg.senderName && msg.senderName.toLowerCase().includes(query)) ||
      (msg.fileName && msg.fileName.toLowerCase().includes(query))
    );
  });

  const handleSendMessage = (params: {
    content: string;
    type?: any;
    mediaUrl?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
    replyTo?: { id: string; senderName: string; content: string; type?: string };
    locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
    contactData?: { name: string; role: string; phone: string; branch: string };
  }) => {
    let targetRole: UserRole = 'reception';
    let targetName = 'Front Desk Reception';
    let targetId = 'reception-1';
    
    if (currentRole === 'guest') {
      targetRole = 'reception';
      targetName = `Front Desk (${currentUser.branch || selectedBranch})`;
      targetId = 'reception-1';
    } else if (currentRole === 'reception') {
      if (activeChatTab === 'admin') {
        targetRole = 'admin';
        targetName = 'Super Admin HQ Master';
        targetId = 'admin-1';
      } else {
        targetRole = 'guest';
        targetName = 'Alexander Hayes (Suite 101)';
        targetId = 'guest-1';
      }
    } else {
      // Super Admin communicating to Reception
      targetRole = 'reception';
      targetName = 'All Branch Reception Desks';
      targetId = 'reception-all';
    }

    sendRichChatMessage({
      content: params.content,
      recipientRole: targetRole,
      recipientId: targetId,
      recipientName: targetName,
      branch: currentUser.branch || selectedBranch,
      channel: currentRole === 'guest' ? 'guest' : activeChatTab === 'admin' ? 'admin' : 'reception',
      type: params.type || 'text',
      mediaUrl: params.mediaUrl,
      fileName: params.fileName,
      fileSize: params.fileSize,
      voiceNoteDuration: params.voiceNoteDuration,
      receiptData: params.receiptData,
      replyTo: params.replyTo,
      locationData: params.locationData,
      contactData: params.contactData
    });
  };

  const handleCallEnded = (duration: string) => {
    handleSendMessage({
      content: `WhatsApp ${callModalState.type === 'video' ? 'Video' : 'Voice'} Call (${duration})`,
      type: 'call' as any
    });
  };

  const scrollToMessage = (messageId: string) => {
    const el = document.getElementById(`msg-bubble-${messageId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-4', 'ring-emerald-400', 'rounded-2xl');
      setTimeout(() => {
        el.classList.remove('ring-4', 'ring-emerald-400', 'rounded-2xl');
      }, 1800);
    }
  };

  // Quick Concierge action prompts for guests
  const quickGuestPrompts = [
    { label: 'Extra Towels & Pillows', icon: BedDouble, text: 'Hello Front Desk, could we please request extra fresh bath towels and feather pillows sent to Room 101?' },
    { label: 'Room Dining Menu', icon: Utensils, text: 'Hi! Could you please share the chef special room dining recommendations for this evening?' },
    { label: 'Airport Shuttle Request', icon: Car, text: 'Hello, I would like to schedule an airport limousine transfer for tomorrow morning at 8:30 AM.' },
    { label: 'Late Checkout Inquiry', icon: HelpCircle, text: 'Good day, as a Diamond Club member, is it possible to confirm late checkout for 3:00 PM?' }
  ];

  const activeContactName = currentRole === 'guest' 
    ? `Chioma Adebayo (Reception Lead)` 
    : activeChatTab === 'admin' 
      ? 'Super Admin HQ Master' 
      : 'Alexander Hayes (Suite 101)';

  const activeContactRole = currentRole === 'guest' 
    ? `Front Desk Concierge • ${currentUser.branch || selectedBranch}` 
    : activeChatTab === 'admin' 
      ? 'Executive HQ Operations' 
      : 'In-House Guest • VIP Diamond';

  const activeContactAvatar = currentRole === 'guest' 
    ? 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80' 
    : activeChatTab === 'admin' 
      ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80' 
      : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

  return (
    <div id="whatsapp-chat-main-card" className="h-[calc(100vh-8.5rem)] flex flex-col rounded-3xl bg-[#efeae2] dark:bg-[#0c1317] border border-zinc-300 dark:border-[#222d34] shadow-2xl overflow-hidden relative">
      
      {/* Top WhatsApp Header */}
      <div className="px-4 py-3 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-zinc-200 dark:border-[#2a3942] flex items-center justify-between gap-3 z-10 shadow-xs">
        {/* Left Contact Info (Click opens WhatsApp Contact Drawer) */}
        <div 
          onClick={() => setIsContactDrawerOpen(true)}
          className="flex items-center gap-3 cursor-pointer hover:opacity-85 transition group"
        >
          <div className="relative">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-emerald-500/60 shadow-sm bg-zinc-200 dark:bg-zinc-700">
              <img 
                src={activeContactAvatar} 
                alt={activeContactName}
                className="w-full h-full object-cover" 
              />
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#25D366] ring-2 ring-white dark:ring-[#202c33] animate-pulse" />
          </div>

          <div>
            <h3 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-[#e9edef] flex items-center gap-1.5 group-hover:text-[#128C7E] transition">
              <span>{activeContactName}</span>
            </h3>
            <p className="text-[11px] text-[#128C7E] dark:text-[#25D366] font-medium flex items-center gap-1">
              {currentTypingInfo?.isTyping ? (
                <span className="font-bold text-[#128C7E] dark:text-[#25D366] animate-pulse">typing...</span>
              ) : (
                <span>online</span>
              )}
              <span className="text-zinc-400">•</span>
              <span className="text-zinc-500 dark:text-zinc-400 truncate max-w-[150px] sm:max-w-none">{activeContactRole}</span>
            </p>
          </div>
        </div>

        {/* Right WhatsApp Header Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Search Toggle */}
          {isSearchOpen ? (
            <div className="flex items-center bg-white dark:bg-[#111b21] rounded-full px-3 py-1 border border-zinc-300 dark:border-zinc-700 shadow-inner">
              <Search className="w-3.5 h-3.5 text-zinc-400 mr-2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search..."
                autoFocus
                className="text-xs bg-transparent text-zinc-800 dark:text-zinc-100 focus:outline-none w-24 sm:w-36"
              />
              <button onClick={() => { setIsSearchOpen(false); setSearchQuery(''); }} className="text-zinc-400 hover:text-zinc-600">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsSearchOpen(true)}
              className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
              title="Search in Chat"
            >
              <Search className="w-4 h-4" />
            </button>
          )}

          {/* Starred Messages Filter Toggle */}
          <button
            onClick={() => setIsStarredFilter(!isStarredFilter)}
            className={`p-2 rounded-full transition cursor-pointer ${isStarredFilter ? 'bg-amber-500/20 text-amber-500' : 'hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300'}`}
            title={isStarredFilter ? "Show All Messages" : "Show Starred Only"}
          >
            <Star className={`w-4 h-4 ${isStarredFilter ? 'fill-amber-400 text-amber-400' : ''}`} />
          </button>

          {/* WhatsApp Video Call Button */}
          <button
            onClick={() => setCallModalState({ isOpen: true, type: 'video', targetName: activeContactName })}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
            title="WhatsApp Video Call"
          >
            <Video className="w-4 h-4" />
          </button>

          {/* WhatsApp Voice Call Button */}
          <button
            onClick={() => setCallModalState({ isOpen: true, type: 'voice', targetName: activeContactName })}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
            title="WhatsApp Voice Call"
          >
            <Phone className="w-4 h-4" />
          </button>

          {/* Info Drawer Toggle */}
          <button
            onClick={() => setIsContactDrawerOpen(true)}
            className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
            title="Contact Info & Media"
          >
            <Info className="w-4 h-4" />
          </button>

          {/* Role Switching Tabs for Reception */}
          {currentRole === 'reception' && (
            <div className="hidden sm:flex items-center gap-1 ml-2 p-1 rounded-xl bg-zinc-200 dark:bg-[#111b21] text-xs font-semibold">
              <button
                onClick={() => setActiveChatTab('guest')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${activeChatTab === 'guest' ? 'bg-[#128C7E] text-white shadow-sm' : 'text-zinc-600 dark:text-zinc-300'}`}
              >
                Guest Terminal
              </button>
              <button
                onClick={() => setActiveChatTab('admin')}
                className={`px-3 py-1 rounded-lg transition cursor-pointer ${activeChatTab === 'admin' ? 'bg-[#128C7E] text-white shadow-sm' : 'text-zinc-600 dark:text-zinc-300'}`}
              >
                Super Admin HQ
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Super Admin Notice: Admin cannot message guest terminals directly */}
      {currentRole === 'admin' && (
        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 text-amber-600" />
          <span>
            <strong>Terminal Guard Policy:</strong> Super Admin is strictly prohibited from dispatching messages to Guest terminals. Executive communications route exclusively to Front Desk Reception.
          </span>
        </div>
      )}

      {/* Quick Concierge Suggestions for Guest */}
      {currentRole === 'guest' && (
        <div className="px-4 py-2 bg-white/70 dark:bg-[#111b21]/70 backdrop-blur-xs border-b border-zinc-200 dark:border-[#2a3942] overflow-x-auto flex items-center gap-2 custom-scrollbar z-10">
          <span className="text-[10px] uppercase font-bold text-zinc-400 whitespace-nowrap">
            Concierge Fast-Track:
          </span>
          {quickGuestPrompts.map((item, idx) => {
            const Icon = item.icon;
            return (
              <button
                key={idx}
                onClick={() => handleSendMessage({ content: item.text })}
                className="px-3 py-1.5 rounded-full bg-white dark:bg-[#202c33] hover:bg-[#d9fdd3] dark:hover:bg-[#005c4b]/40 border border-zinc-200 dark:border-[#2a3942] text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1.5 whitespace-nowrap transition cursor-pointer shadow-xs"
              >
                <Icon className="w-3 h-3 text-[#128C7E] dark:text-[#25D366]" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Chat Messages Body with WhatsApp Doodle Background Pattern */}
      <div 
        id="whatsapp-chat-messages-viewport"
        className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-2 custom-scrollbar relative"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 50%, rgba(18, 140, 126, 0.03) 0%, transparent 60%)`
        }}
      >
        {/* End-to-End Encryption Security Banner */}
        <div className="max-w-xs mx-auto my-2 p-2.5 rounded-xl bg-amber-50 dark:bg-[#182229] border border-amber-200/60 dark:border-amber-500/20 text-[11px] text-zinc-600 dark:text-zinc-300 text-center shadow-xs flex items-center justify-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 flex-shrink-0" />
          <span>Messages & media are end-to-end secured by M2 Cloud Protocol.</span>
        </div>

        {filteredMessages.length === 0 ? (
          <div className="h-4/5 flex flex-col items-center justify-center text-zinc-400 space-y-3 p-8 text-center">
            <div className="w-16 h-16 rounded-full bg-[#128C7E]/10 flex items-center justify-center text-[#128C7E] dark:text-[#25D366]">
              <Sparkles className="w-8 h-8 animate-pulse" />
            </div>
            <div className="space-y-1 max-w-sm">
              <h4 className="font-bold text-sm text-zinc-800 dark:text-zinc-100">
                {isStarredFilter ? 'No starred messages found' : 'Welcome to WhatsApp Concierge'}
              </h4>
              <p className="text-xs text-zinc-500">
                {isStarredFilter 
                  ? 'Star important messages to view them quickly anytime.'
                  : 'Start chatting with Front Desk staff. Support for photos, voice notes, PDFs, hotel receipts, and location sharing.'}
              </p>
            </div>
          </div>
        ) : (
          filteredMessages.map(msg => {
            const isMe = msg.senderRole === currentRole || msg.senderId === currentUser.id;
            return (
              <WhatsAppMessageBubble
                key={msg.id}
                message={msg}
                isMe={isMe}
                onReply={(m) => setReplyingToMessage(m)}
                onReact={(id, emoji) => toggleReaction(id, emoji)}
                onToggleStar={(id) => toggleStarMessage(id)}
                onDeleteForMe={(id) => deleteChatMessage(id, false)}
                onDeleteForEveryone={(id) => deleteChatMessage(id, true)}
                onOpenLightbox={(url) => setSelectedImageLightbox(url)}
                onOpenReceiptModal={(data) => setViewingReceipt(data)}
                onStartCall={(type, name) => setCallModalState({ isOpen: true, type, targetName: name })}
                onScrollToMessage={scrollToMessage}
              />
            );
          })
        )}
        
        {/* Real-time Typing Indicator */}
        {currentTypingInfo?.isTyping && (
          <TypingIndicator
            name={currentTypingInfo.senderName}
            role={currentTypingInfo.senderRole as string}
            avatar={currentTypingInfo.avatar}
          />
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* WhatsApp Bottom Composer Bar */}
      <WhatsAppComposer
        onSendMessage={handleSendMessage}
        replyingToMessage={replyingToMessage}
        onCancelReply={() => setReplyingToMessage(null)}
        availableReceipts={payments || []}
        placeholder={
          currentRole === 'guest' 
            ? 'Message Front Desk (attach photos, voice, docs)...' 
            : 'Type a message...'
        }
      />

      {/* Lightbox Enlarged Image Modal */}
      {selectedImageLightbox && (
        <div 
          onClick={() => setSelectedImageLightbox(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div className="relative max-w-4xl max-h-[88vh] bg-[#111b21] rounded-3xl overflow-hidden p-2 border border-white/20">
            <button 
              onClick={() => setSelectedImageLightbox(null)}
              className="absolute top-4 right-4 p-2.5 rounded-full bg-black/70 text-white hover:bg-black transition cursor-pointer z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img 
              src={selectedImageLightbox} 
              alt="Enlarged" 
              className="max-h-[82vh] w-auto rounded-2xl object-contain mx-auto shadow-2xl" 
            />
          </div>
        </div>
      )}

      {/* Transaction Receipt Modal */}
      {viewingReceipt && (
        <TransactionReceiptModal
          isOpen={true}
          onClose={() => setViewingReceipt(null)}
          payment={viewingReceipt}
        />
      )}

      {/* WhatsApp Call Simulator Modal */}
      <WhatsAppCallModal
        isOpen={callModalState.isOpen}
        onClose={() => setCallModalState(prev => ({ ...prev, isOpen: false }))}
        contactName={callModalState.targetName}
        contactRole={activeContactRole}
        contactAvatar={activeContactAvatar}
        callType={callModalState.type}
        roomOrBranch={currentUser.branch || selectedBranch}
        onCallEnded={handleCallEnded}
      />

      {/* WhatsApp Contact Drawer */}
      <WhatsAppContactDrawer
        isOpen={isContactDrawerOpen}
        onClose={() => setIsContactDrawerOpen(false)}
        contactName={activeContactName}
        contactRole={activeContactRole}
        contactAvatar={activeContactAvatar}
        branchOrRoom={currentUser.branch || selectedBranch}
        messages={safeMessages}
        onStartCall={(type) => {
          setIsContactDrawerOpen(false);
          setCallModalState({ isOpen: true, type, targetName: activeContactName });
        }}
        onOpenLightbox={(url) => setSelectedImageLightbox(url)}
        onScrollToMessage={scrollToMessage}
      />
    </div>
  );
};
