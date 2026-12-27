import React, { useState, useRef, useEffect } from 'react';
import { 
  Radio, 
  Users, 
  Shield, 
  Sparkles, 
  Search, 
  Phone, 
  Video, 
  Info, 
  CreditCard, 
  X, 
  Star, 
  Clock, 
  CheckCircle2,
  Lock,
  Send,
  MessageSquare
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ChatMessage, Payment } from '../../types';
import { WhatsAppMessageBubble } from '../chat/WhatsAppMessageBubble';
import { WhatsAppComposer } from '../chat/WhatsAppComposer';
import { WhatsAppCallModal } from '../chat/WhatsAppCallModal';
import { WhatsAppContactDrawer } from '../chat/WhatsAppContactDrawer';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';
import { TypingIndicator } from '../chat/TypingIndicator';

export const ReceptionCommunicationSection: React.FC = () => {
  const { 
    chatMessages, 
    sendRichChatMessage, 
    toggleReaction,
    toggleStarMessage,
    clearChatMessages,
    deleteChatMessage, 
    currentUser, 
    payments,
    bookings, 
    selectedBranch, 
    branches,
    typingStatus 
  } = useApp();

  const [channelMode, setChannelMode] = useState<'guest_direct' | 'admin_direct' | 'global_broadcast'>('guest_direct');
  const [selectedGuestConversationId, setSelectedGuestConversationId] = useState<string>('guest-1');
  const [guestSearchTerm, setGuestSearchTerm] = useState('');
  const [isStarredFilter, setIsStarredFilter] = useState(false);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);

  // Modals & Drawers
  const [selectedImageLightbox, setSelectedImageLightbox] = useState<string | null>(null);
  const [viewingReceiptModal, setViewingReceiptModal] = useState<Payment | null>(null);
  const [isContactDrawerOpen, setIsContactDrawerOpen] = useState(false);
  const [callModalState, setCallModalState] = useState<{
    isOpen: boolean;
    type: 'voice' | 'video';
    targetName: string;
  }>({
    isOpen: false,
    type: 'voice',
    targetName: 'Alexander Hayes (Suite 101)'
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentTypingInfo = channelMode === 'admin_direct'
    ? (typingStatus?.['admin_direct'] || typingStatus?.['admin'])
    : channelMode === 'guest_direct'
      ? (typingStatus?.['guest_direct'] || typingStatus?.['guest'])
      : (typingStatus?.['broadcast'] || typingStatus?.['admin']);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, channelMode, selectedGuestConversationId, currentTypingInfo?.isTyping]);

  // Reception Quick Response Presets for Guests
  const guestReplyTemplates = [
    { label: 'Towels Dispatched', text: 'Housekeeping has been dispatched with fresh Egyptian cotton bath towels and extra pillows for your suite.' },
    { label: 'Dining Order Confirmed', text: 'Your room dining order has been received by Executive Chef Marcus and is currently being prepared.' },
    { label: 'Late Checkout Approved', text: 'We are pleased to confirm complimentary late checkout for your suite until 2:00 PM.' },
    { label: 'Luggage Porter Dispatched', text: 'Our concierge luggage porter is on the way to assist you with your luggage.' },
    { label: 'Keycard Re-encoded', text: 'A freshly encoded master RFID smart pass is ready for collection at the Front Desk.' }
  ];

  // Admin Escalation Templates
  const adminEscalationTemplates = [
    { label: 'Shift Handover Report', text: 'FRONT DESK SHIFT LOG: Morning shift handoff completed. 24 rooms occupied, all cash float verified, zero pending disputes.' },
    { label: 'VIP Dignitary Arrival', text: 'VIP NOTIFICATION: Platinum VIP reservation arrived at Lagos Grand Victoria. Security detail escort completed.' },
    { label: 'Cash Float Request', text: 'FINANCE ESCALATION: Requesting authorization for NGN 500,000 cash drawer replenishment for evening settlements.' },
    { label: 'Maintenance Sweep', text: 'FACILITY UPDATE: Generator routine servicing and water purification filters tested and 100% operational.' }
  ];

  // Broadcast preset bulletins
  const broadcastBulletins = [
    { label: 'Housekeeping Cleared', text: 'NOTICE: Housekeeping deep sanitization completed across all Deluxe & Executive suites.' },
    { label: 'Buffet Breakfast Open', text: 'ANNOUNCEMENT: Victoria Royal Restaurant Breakfast Buffet is now active on Ground Floor until 11:00 AM.' },
    { label: 'Pool & Spa Operational', text: 'FACILITIES: Heated rooftop infinity pool and luxury wellness spa are fully open for guest access.' }
  ];

  // Active in-house & booking-request guests for thread selection (includes real submitted bookings)
  const demoGuests = [
    {
      id: 'guest-1',
      name: 'Alexander Hayes',
      room: '101',
      type: 'Executive Royal Suite',
      branch: 'M2 Grand Victoria (Lagos Island)',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
      status: 'In-House (VIP Diamond)',
      lastActivity: 'Online'
    },
    {
      id: 'guest-2',
      name: 'Fatima Bello',
      room: '204',
      type: 'Deluxe Ocean View',
      branch: 'M2 Grand Victoria (Lagos Island)',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80',
      status: 'In-House',
      lastActivity: '15 mins ago'
    },
    {
      id: 'guest-3',
      name: 'David Adeleke',
      room: '301',
      type: 'Presidential Penthouse',
      branch: 'M2 Eko Suites (Victoria Island)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      status: 'In-House (VIP Platinum)',
      lastActivity: '1 hour ago'
    },
    {
      id: 'guest-4',
      name: 'Chinedu Eze',
      room: '402',
      type: 'Standard King Room',
      branch: 'M2 Abuja Transcorp Regency',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      status: 'Reserved (Checked In)',
      lastActivity: '3 hours ago'
    }
  ];

  const bookingGuests = (bookings || [])
    .filter(b => b.guestId && !demoGuests.some(d => d.id === b.guestId && d.name === b.guestName))
    .reduce<typeof demoGuests>((acc, b) => {
      if (acc.some(item => item.id === b.guestId)) return acc;
      acc.push({
        id: b.guestId,
        name: b.guestName,
        room: b.roomNumber,
        type: b.roomType,
        branch: b.branch,
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
        status:
          b.status === 'pending_acceptance'
            ? 'Pending Review'
            : b.status === 'accepted_awaiting_payment'
            ? 'Awaiting Payment Receipt'
            : b.status === 'confirmed'
            ? 'Reserved (Paid)'
            : b.status === 'checked_in'
            ? 'In-House'
            : b.status,
        lastActivity: b.paymentEvidence ? 'Receipt Sent' : 'Active'
      });
      return acc;
    }, []);

  const guestConversationsList = [...bookingGuests, ...demoGuests];

  const activeGuest = guestConversationsList.find(g => g.id === selectedGuestConversationId) || guestConversationsList[0];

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
    let targetRole: 'guest' | 'admin' | 'reception' = 'guest';
    let targetName = activeGuest.name;
    let targetId = activeGuest.id;
    let channel = 'reception';

    if (channelMode === 'admin_direct') {
      targetRole = 'admin';
      targetName = 'Super Admin HQ Master';
      targetId = 'admin-1';
      channel = 'admin';
    } else if (channelMode === 'global_broadcast') {
      targetRole = 'reception';
      targetName = 'All Front Desk & Branch Terminals';
      targetId = 'reception-all';
      channel = 'broadcast';
    }

    sendRichChatMessage({
      content: params.content,
      recipientRole: targetRole,
      recipientId: targetId,
      recipientName: targetName,
      branch: currentUser.branch || selectedBranch,
      channel,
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

  const safeMessages = chatMessages || [];

  // Filter messages according to channel mode and guest thread
  const filteredMessages = safeMessages.filter(msg => {
    if (msg.deletedForUsers && msg.deletedForUsers.includes(currentUser.id)) {
      return false;
    }

    if (isStarredFilter && !msg.isStarred) {
      return false;
    }

    if (channelMode === 'guest_direct') {
      return (msg.senderRole === 'guest' && msg.recipientRole === 'reception') ||
             (msg.senderRole === 'reception' && msg.recipientRole === 'guest');
    } else if (channelMode === 'admin_direct') {
      return (msg.senderRole === 'reception' && msg.recipientRole === 'admin') ||
             (msg.senderRole === 'admin' && msg.recipientRole === 'reception');
    } else {
      return msg.channel === 'broadcast' || msg.broadcastTarget === 'all';
    }
  });

  const activeContactTitle = channelMode === 'guest_direct' 
    ? `${activeGuest.name} (Suite ${activeGuest.room})` 
    : channelMode === 'admin_direct' 
      ? 'Super Admin HQ Operations Link' 
      : 'Global Multi-Branch Broadcast Stream';

  const activeContactSubtitle = channelMode === 'guest_direct'
    ? `${activeGuest.type} • ${activeGuest.status}`
    : channelMode === 'admin_direct'
      ? 'Direct Managing Director Secure Uplink'
      : 'All Branch Front Desks Synchronized';

  const activeContactAvatar = channelMode === 'guest_direct'
    ? activeGuest.avatar
    : channelMode === 'admin_direct'
      ? 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80'
      : 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=200&q=80';

  return (
    <div id="reception-communication-section" className="space-y-6">
      {/* Top Reception Header Card */}
      <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[#128C7E] text-white">
              <Radio className="w-4 h-4 animate-pulse" />
            </span>
            <h2 className="text-xl font-bold text-[#2c332d] dark:text-[#f8f5f0]">
              Reception Support & WhatsApp Message Center
            </h2>
          </div>
          <p className="text-xs text-[#8a8a8a]">
            Active guest messaging with omni-media support (photos, voice notes, PDFs, location & receipts), direct Super Admin HQ channel, and multi-branch broadcasting.
          </p>
        </div>

        {/* Primary Channel Selector Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33]">
          <button
            onClick={() => setChannelMode('guest_direct')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              channelMode === 'guest_direct'
                ? 'bg-[#128C7E] text-white shadow-md'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Guest Inquiries</span>
          </button>

          <button
            onClick={() => setChannelMode('admin_direct')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              channelMode === 'admin_direct'
                ? 'bg-[#128C7E] text-white shadow-md'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin HQ Link</span>
          </button>

          <button
            onClick={() => setChannelMode('global_broadcast')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              channelMode === 'global_broadcast'
                ? 'bg-[#128C7E] text-white shadow-md'
                : 'text-[#8a8a8a] hover:text-[#2c332d] dark:hover:text-white'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Branch Broadcasts</span>
          </button>
        </div>
      </div>

      {/* Main Split Communication Workspace (WhatsApp Web Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100dvh-210px)] min-h-[460px] max-h-[720px]">
        
        {/* Left Column: Sidebar / Thread List / Presets (3 cols) */}
        <div className="lg:col-span-4 p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#313d33] shadow-md flex flex-col justify-between overflow-hidden">
          
          {channelMode === 'guest_direct' && (
            <div className="space-y-3 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-2 border-b border-[#ede8e0] dark:border-[#2b362d]">
                <h3 className="font-bold text-xs uppercase tracking-wider text-[#8a8a8a] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#128C7E]" /> In-House Guests
                </h3>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#128C7E]/15 text-[#128C7E] dark:text-[#25D366] font-bold">
                  {guestConversationsList.length} Active Rooms
                </span>
              </div>

              {/* Guest Search */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#8a8a8a]" />
                <input
                  type="text"
                  placeholder="Search guest or room..."
                  value={guestSearchTerm}
                  onChange={e => setGuestSearchTerm(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] border border-[#e2ddd4] dark:border-[#313d33] text-xs text-[#2c332d] dark:text-[#ede8e0] focus:outline-none"
                />
              </div>

              {/* Guest Threads List */}
              <div className="space-y-1.5 overflow-y-auto flex-1 custom-scrollbar pr-1">
                {guestConversationsList
                  .filter(g => 
                    g.name.toLowerCase().includes(guestSearchTerm.toLowerCase()) || 
                    g.room.includes(guestSearchTerm) ||
                    g.type.toLowerCase().includes(guestSearchTerm.toLowerCase())
                  )
                  .map(guest => {
                    const isSelected = selectedGuestConversationId === guest.id;
                    return (
                      <button
                        key={guest.id}
                        onClick={() => setSelectedGuestConversationId(guest.id)}
                        className={`w-full p-2.5 rounded-2xl text-left transition cursor-pointer flex items-center gap-2.5 ${
                          isSelected
                            ? 'bg-[#128C7E] text-white shadow-md'
                            : 'bg-[#f8f5f0] dark:bg-[#181f19] hover:bg-[#ede8e0] dark:hover:bg-[#283229] text-[#2c332d] dark:text-[#ede8e0] border border-[#e2ddd4] dark:border-[#313d33]'
                        }`}
                      >
                        <div className="relative">
                          <img 
                            src={guest.avatar} 
                            alt={guest.name} 
                            className="w-10 h-10 rounded-full object-cover border border-white/30 flex-shrink-0" 
                          />
                          <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25D366] ring-2 ring-white" />
                        </div>
                        <div className="truncate flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-xs truncate">{guest.name}</span>
                            <span className={`text-[9px] font-mono font-bold ${isSelected ? 'text-white/90' : 'text-[#128C7E]'}`}>
                              Suite {guest.room}
                            </span>
                          </div>
                          <p className={`text-[10px] truncate ${isSelected ? 'text-white/80' : 'text-[#8a8a8a]'}`}>
                            {guest.type}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>

              {/* Guest Quick Reply Chips */}
              <div className="pt-2 border-t border-[#ede8e0] dark:border-[#2b362d] space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a] block">
                  ⚡ Front Desk Quick Presets:
                </span>
                <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
                  {guestReplyTemplates.map((t, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage({ content: t.text })}
                      className="w-full text-left p-1.5 rounded-lg bg-[#f8f5f0] dark:bg-[#181f19] hover:bg-[#ede8e0] text-[10px] font-medium text-[#2c332d] dark:text-[#ede8e0] truncate transition cursor-pointer border border-[#e2ddd4] dark:border-[#313d33]"
                      title={t.text}
                    >
                      ⚡ {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {channelMode === 'admin_direct' && (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#ede8e0] dark:border-[#2b362d]">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#8a8a8a] flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#128C7E]" /> HQ Super Admin Link
                  </h3>
                  <p className="text-[11px] text-[#8a8a8a] mt-1">
                    Direct private channel to Super Admin & Managing Director for operational escalations and approvals.
                  </p>
                </div>

                <div className="p-3 rounded-2xl bg-[#128C7E]/10 border border-[#128C7E]/20 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="font-bold text-xs text-[#2c332d] dark:text-[#ede8e0]">Super Admin HQ Master</span>
                  </div>
                  <p className="text-[10px] text-[#8a8a8a]">Managing Director • HQ Central Command</p>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a] block">
                    Escalation Templates:
                  </span>
                  <div className="space-y-1.5">
                    {adminEscalationTemplates.map((t, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage({ content: t.text })}
                        className="w-full text-left p-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] hover:bg-[#ede8e0] text-xs font-semibold text-[#2c332d] dark:text-[#ede8e0] truncate transition cursor-pointer border border-[#e2ddd4] dark:border-[#313d33]"
                      >
                        ⚡ {t.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {channelMode === 'global_broadcast' && (
            <div className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#ede8e0] dark:border-[#2b362d]">
                  <h3 className="font-bold text-xs uppercase tracking-wider text-[#8a8a8a] flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 text-[#128C7E]" /> Multi-Branch Broadcasts
                  </h3>
                  <p className="text-[11px] text-[#8a8a8a] mt-1">
                    System-wide operational dispatches synchronized across all branch reception desks.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a] block">
                    Broadcast Bulletins:
                  </span>
                  <div className="space-y-1.5">
                    {broadcastBulletins.map((b, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage({ content: b.text })}
                        className="w-full text-left p-2 rounded-xl bg-[#f8f5f0] dark:bg-[#181f19] hover:bg-[#ede8e0] text-xs font-semibold text-[#2c332d] dark:text-[#ede8e0] truncate transition cursor-pointer border border-[#e2ddd4] dark:border-[#313d33]"
                      >
                        📢 {b.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Right Column: Active WhatsApp Chat Pane (8 cols) */}
        <div className="lg:col-span-8 flex flex-col rounded-3xl bg-[#efeae2] dark:bg-[#0c1317] border border-zinc-300 dark:border-[#222d34] shadow-md overflow-hidden relative">
          
          {/* Top WhatsApp Conversation Header */}
          <div className="px-4 py-3 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-zinc-200 dark:border-[#2a3942] flex items-center justify-between gap-3 z-10">
            <div 
              onClick={() => setIsContactDrawerOpen(true)}
              className="flex items-center gap-3 cursor-pointer hover:opacity-85 transition"
            >
              <div className="relative">
                <img 
                  src={activeContactAvatar} 
                  alt="Contact" 
                  className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500/60 shadow-sm" 
                />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25D366] ring-2 ring-white" />
              </div>
              <div>
                <h3 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-[#e9edef] flex items-center gap-1.5">
                  <span>{activeContactTitle}</span>
                </h3>
                <p className="text-[11px] text-[#128C7E] dark:text-[#25D366] font-medium truncate max-w-xs">
                  {currentTypingInfo?.isTyping ? (
                    <span className="font-bold animate-pulse text-[#128C7E] dark:text-[#25D366]">typing...</span>
                  ) : (
                    activeContactSubtitle
                  )}
                </p>
              </div>
            </div>

            {/* Right Action Icons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsStarredFilter(!isStarredFilter)}
                className={`p-2 rounded-full transition cursor-pointer ${isStarredFilter ? 'bg-amber-500/20 text-amber-500' : 'hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300'}`}
                title={isStarredFilter ? "Show All Messages" : "Show Starred Only"}
              >
                <Star className={`w-4 h-4 ${isStarredFilter ? 'fill-amber-400 text-amber-400' : ''}`} />
              </button>

              <button
                onClick={() => setCallModalState({ isOpen: true, type: 'video', targetName: activeContactTitle })}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                title="WhatsApp Video Call"
              >
                <Video className="w-4 h-4" />
              </button>

              <button
                onClick={() => setCallModalState({ isOpen: true, type: 'voice', targetName: activeContactTitle })}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                title="WhatsApp Voice Call"
              >
                <Phone className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsContactDrawerOpen(true)}
                className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                title="View Guest Stay Profile"
              >
                <Info className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Viewport */}
          <div 
            id="reception-chat-viewport"
            className="flex-1 overflow-y-auto p-4 space-y-2 custom-scrollbar relative"
            style={{
              backgroundImage: `radial-gradient(circle at 50% 50%, rgba(18, 140, 126, 0.03) 0%, transparent 60%)`
            }}
          >
            {/* End-to-End Encryption Notice */}
            <div className="max-w-xs mx-auto my-2 p-2 rounded-xl bg-amber-50 dark:bg-[#182229] border border-amber-200/60 dark:border-amber-500/20 text-[10px] text-zinc-600 dark:text-zinc-300 text-center shadow-xs flex items-center justify-center gap-1.5">
              <Lock className="w-3 h-3 text-amber-600 flex-shrink-0" />
              <span>Front Desk Omni-Channel Protected by M2 Protocol.</span>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="h-4/5 flex flex-col items-center justify-center text-zinc-400 space-y-3 p-8 text-center">
                <div className="w-14 h-14 rounded-full bg-[#128C7E]/10 flex items-center justify-center text-[#128C7E]">
                  <MessageSquare className="w-7 h-7" />
                </div>
                <div className="space-y-1 max-w-sm">
                  <h4 className="font-bold text-xs text-zinc-800 dark:text-zinc-100">
                    No conversation history
                  </h4>
                  <p className="text-[11px] text-zinc-500">
                    Send a message, voice note, photo, or attach an audited payment receipt below.
                  </p>
                </div>
              </div>
            ) : (
              filteredMessages.map(msg => {
                const isMe = msg.senderRole === 'reception' || msg.senderId === currentUser.id;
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
                    onOpenReceiptModal={(data) => setViewingReceiptModal(data)}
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

          {/* Bottom WhatsApp Composer */}
          <WhatsAppComposer
            onSendMessage={handleSendMessage}
            replyingToMessage={replyingToMessage}
            onCancelReply={() => setReplyingToMessage(null)}
            availableReceipts={payments || []}
            placeholder={
              channelMode === 'guest_direct'
                ? `Reply to ${activeGuest.name} in Suite ${activeGuest.room}...`
                : channelMode === 'admin_direct'
                  ? 'Message Super Admin HQ Managing Director...'
                  : 'Broadcast message to all branch front desks...'
            }
          />

        </div>

      </div>

      {/* Lightbox Enlarged Image Modal */}
      {selectedImageLightbox && (
        <div 
          onClick={() => setSelectedImageLightbox(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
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
      {viewingReceiptModal && (
        <TransactionReceiptModal
          isOpen={true}
          onClose={() => setViewingReceiptModal(null)}
          payment={viewingReceiptModal}
        />
      )}

      {/* WhatsApp Call Modal */}
      <WhatsAppCallModal
        isOpen={callModalState.isOpen}
        onClose={() => setCallModalState(prev => ({ ...prev, isOpen: false }))}
        contactName={callModalState.targetName}
        contactRole={activeContactSubtitle}
        contactAvatar={activeContactAvatar}
        callType={callModalState.type}
        roomOrBranch={currentUser.branch || selectedBranch}
        onCallEnded={handleCallEnded}
      />

      {/* WhatsApp Contact Drawer */}
      <WhatsAppContactDrawer
        isOpen={isContactDrawerOpen}
        onClose={() => setIsContactDrawerOpen(false)}
        contactName={activeContactTitle}
        contactRole={activeContactSubtitle}
        contactAvatar={activeContactAvatar}
        branchOrRoom={currentUser.branch || selectedBranch}
        messages={safeMessages}
        onStartCall={(type) => {
          setIsContactDrawerOpen(false);
          setCallModalState({ isOpen: true, type, targetName: activeContactTitle });
        }}
        onOpenLightbox={(url) => setSelectedImageLightbox(url)}
        onScrollToMessage={scrollToMessage}
      />

    </div>
  );
};
