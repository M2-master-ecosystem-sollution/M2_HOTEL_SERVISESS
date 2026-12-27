import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Bell, 
  Send, 
  Mic, 
  Video, 
  Phone,
  Image as ImageIcon, 
  FileText, 
  Trash2, 
  CheckCircle2, 
  Shield, 
  Users, 
  Radio, 
  Paperclip, 
  CheckCheck, 
  Clock, 
  Download, 
  Play, 
  Pause,
  Square, 
  ShieldAlert, 
  Sparkles, 
  Building2, 
  X, 
  Eye, 
  Filter,
  Info,
  Lock,
  Star,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  Expand,
  Shrink,
  Zap,
  ChevronDown
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ChatMessage, Payment } from '../../types';
import { WhatsAppMessageBubble } from '../chat/WhatsAppMessageBubble';
import { WhatsAppComposer } from '../chat/WhatsAppComposer';
import { WhatsAppCallModal } from '../chat/WhatsAppCallModal';
import { WhatsAppContactDrawer } from '../chat/WhatsAppContactDrawer';
import { TransactionReceiptModal } from '../common/TransactionReceiptModal';
import { TypingIndicator } from '../chat/TypingIndicator';

export const AdminSupportCenter: React.FC = () => {
  const { 
    chatMessages, 
    sendRichChatMessage, 
    toggleReaction,
    toggleStarMessage,
    clearChatMessages,
    deleteChatMessage, 
    notifications, 
    markNotificationRead, 
    branches, 
    selectedBranch,
    currentUser, 
    payments,
    typingStatus 
  } = useApp();

  const [activeSupportTab, setActiveSupportTab] = useState<'chat' | 'notifications'>('chat');
  const [targetRecipientType, setTargetRecipientType] = useState<string>('all_reception');
  const [selectedBranchTarget, setSelectedBranchTarget] = useState<string>('All Branches');
  
  const [isStarredFilter, setIsStarredFilter] = useState(false);
  const [replyingToMessage, setReplyingToMessage] = useState<ChatMessage | null>(null);

  // Wide View & Layout Optimization States
  const [isWideView, setIsWideView] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('m2_admin_support_wide_view');
      return saved === null ? true : saved === 'true'; // Default to true for spacious wide messaging
    } catch {
      return true;
    }
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('m2_admin_support_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const [isFullscreenTheater, setIsFullscreenTheater] = useState(false);
  const [showDirectivesDropdown, setShowDirectivesDropdown] = useState(false);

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
    targetName: 'Front Desk Operations'
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const currentTypingInfo = targetRecipientType === 'all_reception'
    ? (typingStatus?.['broadcast'] || typingStatus?.['admin'])
    : (typingStatus?.[selectedBranchTarget] || typingStatus?.['admin']);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, targetRecipientType, selectedBranchTarget, isWideView, isSidebarCollapsed, currentTypingInfo?.isTyping]);

  // Handle ESC key to exit fullscreen theater mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreenTheater) {
        setIsFullscreenTheater(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreenTheater]);

  const toggleWideView = () => {
    setIsWideView(prev => {
      const next = !prev;
      try {
        localStorage.setItem('m2_admin_support_wide_view', String(next));
      } catch (err) {
        console.warn('Storage sync failed', err);
      }
      return next;
    });
  };

  const toggleSidebarCollapsed = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('m2_admin_support_sidebar_collapsed', String(next));
      } catch (err) {
        console.warn('Storage sync failed', err);
      }
      return next;
    });
  };

  // Executive Broadcast Directives
  const executiveDirectives = [
    {
      title: 'Night Audit Reconciliation',
      text: 'EXECUTIVE DIRECTIVE: All front desk terminals must complete daily credit card folio and cash drawer balancing by 02:00 AM sharp.'
    },
    {
      title: 'VIP Presidential Arrival Protocol',
      text: 'SECURITY & PROTOCOL: Head of State diplomatic delegation arriving at Victoria Island. Secure penthouse elevator priority.'
    },
    {
      title: 'Dynamic Rate Strategy Approved',
      text: 'REVENUE BULLETIN: Weekend occupancy exceeding 88%. Front desk authorized to apply +15% yield rate on walk-in suites.'
    },
    {
      title: 'Housekeeping Deep Sanitation',
      text: 'MAINTENANCE DIRECTIVE: All floors undergoing HVAC allergen filter upgrade today between 12:00 PM and 04:00 PM.'
    }
  ];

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
    const targetRole: 'reception' = 'reception';
    const targetName = targetRecipientType === 'all_reception' 
      ? 'All Reception Staff (Global Network)'
      : `Front Desk - ${selectedBranchTarget}`;
    
    const broadcastTarget: 'all' | 'branch' | 'reception' = targetRecipientType === 'all_reception' ? 'all' : 'branch';

    sendRichChatMessage({
      content: params.content,
      recipientRole: targetRole,
      recipientName: targetName,
      branch: selectedBranchTarget === 'All Branches' ? undefined : selectedBranchTarget,
      channel: targetRecipientType === 'all_reception' ? 'broadcast' : 'admin',
      type: params.type || 'text',
      mediaUrl: params.mediaUrl,
      fileName: params.fileName,
      fileSize: params.fileSize,
      voiceNoteDuration: params.voiceNoteDuration,
      receiptData: params.receiptData,
      replyTo: params.replyTo,
      locationData: params.locationData,
      contactData: params.contactData,
      broadcastTarget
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

  // Super Admin view: Displays messages between Admin and Reception / Broadcasts
  const filteredMessages = safeMessages.filter(msg => {
    if (msg.deletedForUsers && msg.deletedForUsers.includes(currentUser.id)) {
      return false;
    }

    if (isStarredFilter && !msg.isStarred) {
      return false;
    }

    if (targetRecipientType === 'all_reception') {
      return msg.channel === 'broadcast' || msg.broadcastTarget === 'all' || msg.recipientRole === 'reception' || msg.senderRole === 'admin';
    } else {
      // Individual branch reception
      return (msg.branch === selectedBranchTarget || !msg.branch) && (msg.recipientRole === 'reception' || msg.senderRole === 'admin' || msg.senderRole === 'reception');
    }
  });

  const activeContactTitle = targetRecipientType === 'all_reception'
    ? 'All Branch Front Desks (Global Network)'
    : `Front Desk Reception - ${selectedBranchTarget}`;

  const activeContactSubtitle = targetRecipientType === 'all_reception'
    ? 'Global Reception Broadcasting Hub'
    : `Direct Branch Link • ${selectedBranchTarget}`;

  return (
    <div id="admin-support-center-card" className="space-y-6">
      {/* Top Banner Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#1b231d] text-white shadow-xl relative overflow-hidden flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 border border-[#2d3a30]">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#128C7E]/80 border border-emerald-500/30 text-white text-xs font-bold uppercase tracking-wider">
            <Radio className="w-3.5 h-3.5 text-emerald-300 animate-pulse" />
            <span>Super Admin Multi-Branch Dispatch Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#f8f5f0]">
            Executive Staff Broadcasting & Support Center
          </h1>
          <p className="text-xs sm:text-sm text-[#a19b8f] leading-relaxed">
            Broadcast directives to all branch reception desks or specific front-offices with full media uploading, voice notes, and expansive wide-screen message management.
          </p>
        </div>

        {/* Action Controls & Tab Toggle */}
        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          {/* Wide View Mode Toggle */}
          <button
            onClick={toggleWideView}
            className={`px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
              isWideView 
                ? 'bg-[#128C7E] text-white border-emerald-400/40 shadow-md' 
                : 'bg-white/10 hover:bg-white/20 border-white/20 text-[#ede8e0]'
            }`}
            title={isWideView ? "Switch to Standard View" : "Enable Wide View Mode for Messaging"}
          >
            {isWideView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4 text-emerald-400" />}
            <span>{isWideView ? 'Wide View Active' : 'Wide View Mode'}</span>
          </button>

          {/* Fullscreen Theater Mode */}
          <button
            onClick={() => setIsFullscreenTheater(true)}
            className="px-3.5 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-[#ede8e0] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
            title="Open Fullscreen Immersive Theater Chat"
          >
            <Expand className="w-4 h-4 text-emerald-300" />
            <span>Theater Mode</span>
          </button>

          {/* Tab Selector */}
          <div className="flex items-center gap-1 bg-black/40 p-1 rounded-2xl border border-white/10">
            <button
              onClick={() => setActiveSupportTab('chat')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeSupportTab === 'chat' ? 'bg-[#128C7E] text-white shadow-md' : 'text-[#a19b8f] hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4" /> Live Dispatch
            </button>
            <button
              onClick={() => setActiveSupportTab('notifications')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                activeSupportTab === 'notifications' ? 'bg-[#128C7E] text-white shadow-md' : 'text-[#a19b8f] hover:text-white'
              }`}
            >
              <Bell className="w-4 h-4" /> Alerts ({notifications.filter(n => !n.read).length})
            </button>
          </div>
        </div>
      </div>

      {/* Strict Role Policy Notification */}
      <div className="p-3.5 rounded-2xl bg-[#128C7E]/10 border border-[#128C7E]/25 text-[#2c332d] dark:text-[#ede8e0] text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#128C7E] text-white flex-shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <span className="font-bold block text-xs">Strict Operational Access Protocol:</span>
            <span className="text-[11px] text-zinc-600 dark:text-[#a19b8f]">
              Super Admin transmits strictly to <strong>Branch Reception Staff & Front Desks</strong>. Direct guest communications are handled by On-Site Reception terminals.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={toggleSidebarCollapsed}
            className="px-2.5 py-1 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 text-[11px] font-bold text-[#128C7E] dark:text-[#25D366] flex items-center gap-1 cursor-pointer transition"
          >
            {isSidebarCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-3.5 h-3.5" />}
            <span>{isSidebarCollapsed ? 'Show Destination Bar' : 'Maximize Message Width'}</span>
          </button>
          <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-black/10 dark:bg-white/10 font-bold">
            Policy Active
          </span>
        </div>
      </div>

      {/* CHAT TAB */}
      {activeSupportTab === 'chat' && (
        <div className={`grid gap-5 transition-all duration-300 ${
          isSidebarCollapsed 
            ? 'grid-cols-1 h-[calc(100dvh-210px)] min-h-[460px] max-h-[780px]' 
            : isWideView
              ? 'grid-cols-1 lg:grid-cols-12 h-[calc(100dvh-210px)] min-h-[460px] max-h-[780px]'
              : 'grid-cols-1 lg:grid-cols-12 h-[calc(100dvh-210px)] min-h-[460px] max-h-[720px]'
        }`}>
          
          {/* Left Target Selector Panel (Visible when not collapsed) */}
          {!isSidebarCollapsed && (
            <div className={`${isWideView ? 'lg:col-span-3' : 'lg:col-span-4'} p-4 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm flex flex-col justify-between space-y-4`}>
              <div className="space-y-3">
                <div className="pb-2 border-b border-[#ede8e0] dark:border-[#2b362d] flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-xs uppercase tracking-wider text-[#8a8a8a]">
                      Dispatch Destination
                    </h3>
                    <p className="text-[10px] text-[#8a8a8a]">Choose reception audience</p>
                  </div>
                  <button
                    onClick={toggleSidebarCollapsed}
                    className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-zinc-500 cursor-pointer"
                    title="Collapse sidebar for wide message view"
                  >
                    <PanelLeftClose className="w-4 h-4" />
                  </button>
                </div>
                
                <div className="space-y-1.5">
                  {/* Global Broadcast to All Receptionists */}
                  <button
                    onClick={() => {
                      setTargetRecipientType('all_reception');
                      setSelectedBranchTarget('All Branches');
                    }}
                    className={`w-full text-left p-3 rounded-2xl text-xs font-bold transition cursor-pointer flex items-center justify-between ${
                      targetRecipientType === 'all_reception'
                        ? 'bg-[#128C7E] text-white shadow-md'
                        : 'bg-[#f9f7f4] dark:bg-[#273229] text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#ede8e0]'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Radio className="w-4 h-4 flex-shrink-0" />
                      <span className="truncate">All Branches (Global Staff)</span>
                    </div>
                    {targetRecipientType === 'all_reception' && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />}
                  </button>

                  {/* Individual Branch Front Desks */}
                  <div className="pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a] block mb-1">
                      Individual Branch Reception:
                    </span>
                    <div className="space-y-1 max-h-48 overflow-y-auto custom-scrollbar">
                      {branches.map(b => {
                        const isSelected = targetRecipientType === 'single_branch' && selectedBranchTarget === b.name;
                        return (
                          <button
                            key={b.id}
                            onClick={() => {
                              setTargetRecipientType('single_branch');
                              setSelectedBranchTarget(b.name);
                            }}
                            className={`w-full text-left p-2.5 rounded-xl text-xs font-medium transition cursor-pointer flex items-center justify-between ${
                              isSelected
                                ? 'bg-[#128C7E] text-white shadow-sm'
                                : 'bg-[#f9f7f4] dark:bg-[#273229] text-[#2c332d] dark:text-[#ede8e0] hover:bg-[#ede8e0]'
                            }`}
                          >
                            <div className="truncate">
                              <span className="font-bold text-xs block truncate">Front Desk - {b.name}</span>
                              <span className="text-[10px] opacity-75">{b.city}</span>
                            </div>
                            {isSelected && <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Executive Directives Presets */}
                <div className="pt-2 border-t border-[#ede8e0] dark:border-[#2b362d] space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#8a8a8a] block">
                    ⚡ Executive Directives Presets:
                  </span>
                  <div className="space-y-1 max-h-40 overflow-y-auto custom-scrollbar">
                    {executiveDirectives.map((d, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSendMessage({ content: d.text })}
                        className="w-full text-left p-2 rounded-xl bg-[#f9f7f4] dark:bg-[#273229] hover:bg-[#ede8e0] text-xs font-medium text-[#2c332d] dark:text-[#ede8e0] truncate transition cursor-pointer border border-[#e2ddd4] dark:border-[#354337]"
                      >
                        <span className="font-bold block text-[11px] truncate">📢 {d.title}</span>
                        <span className="text-[10px] text-zinc-500 truncate block">{d.text}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Right Column: WhatsApp Live Message Feed & Composer */}
          <div className={`${
            isSidebarCollapsed 
              ? 'col-span-1' 
              : isWideView 
                ? 'lg:col-span-9' 
                : 'lg:col-span-8'
          } flex flex-col rounded-3xl bg-[#efeae2] dark:bg-[#0c1317] border border-zinc-300 dark:border-[#222d34] shadow-md overflow-hidden relative`}>
            
            {/* Top WhatsApp Conversation Header with Wide View controls */}
            <div className="px-4 py-3 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-zinc-200 dark:border-[#2a3942] flex flex-wrap items-center justify-between gap-3 z-10">
              <div className="flex items-center gap-3">
                {isSidebarCollapsed && (
                  <button
                    onClick={toggleSidebarCollapsed}
                    className="p-2 rounded-xl bg-black/5 dark:bg-white/10 hover:bg-black/10 text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
                    title="Open Dispatch Destinations List"
                  >
                    <PanelLeftOpen className="w-4 h-4 text-[#128C7E]" />
                  </button>
                )}

                <div 
                  onClick={() => setIsContactDrawerOpen(true)}
                  className="flex items-center gap-3 cursor-pointer hover:opacity-85 transition"
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-[#128C7E] text-white flex items-center justify-center font-bold shadow-sm">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#25D366] ring-2 ring-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-[#e9edef] flex items-center gap-1.5">
                      <span>{activeContactTitle}</span>
                    </h3>
                    <p className="text-[11px] text-[#128C7E] dark:text-[#25D366] font-medium truncate max-w-xs sm:max-w-md">
                      {activeContactSubtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Center/Right Action Icons & Quick Switchers */}
              <div className="flex items-center gap-2 ml-auto">
                {/* Quick Directives Ribbon Dropdown */}
                <div className="relative">
                  <button
                    onClick={() => setShowDirectivesDropdown(!showDirectivesDropdown)}
                    className="px-2.5 py-1.5 rounded-full bg-white dark:bg-[#233138] border border-black/10 dark:border-white/10 text-xs font-bold text-[#128C7E] dark:text-[#25D366] hover:bg-black/5 flex items-center gap-1 transition cursor-pointer"
                    title="Quick Executive Directives"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Directives</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {showDirectivesDropdown && (
                    <div className="absolute right-0 top-10 w-72 p-2 bg-white dark:bg-[#233138] rounded-2xl shadow-2xl border border-black/10 dark:border-white/10 z-40 space-y-1 animate-in fade-in zoom-in-95">
                      <div className="px-2 py-1 border-b border-black/5 dark:border-white/5 text-[10px] font-bold uppercase text-zinc-500">
                        ⚡ Quick Executive Directives
                      </div>
                      {executiveDirectives.map((d, idx) => (
                        <button
                          key={idx}
                          onClick={() => {
                            handleSendMessage({ content: d.text });
                            setShowDirectivesDropdown(false);
                          }}
                          className="w-full text-left p-2 rounded-xl hover:bg-[#128C7E]/10 text-xs font-medium text-zinc-800 dark:text-zinc-200 transition cursor-pointer"
                        >
                          <span className="font-bold block text-[11px] text-[#128C7E] dark:text-[#25D366] truncate">{d.title}</span>
                          <span className="text-[10px] text-zinc-500 line-clamp-1">{d.text}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Starred Filter */}
                <button
                  onClick={() => setIsStarredFilter(!isStarredFilter)}
                  className={`p-2 rounded-full transition cursor-pointer ${isStarredFilter ? 'bg-amber-500/20 text-amber-500' : 'hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300'}`}
                  title={isStarredFilter ? "Show All Messages" : "Show Starred Only"}
                >
                  <Star className={`w-4 h-4 ${isStarredFilter ? 'fill-amber-400 text-amber-400' : ''}`} />
                </button>

                {/* Video Call */}
                <button
                  onClick={() => setCallModalState({ isOpen: true, type: 'video', targetName: activeContactTitle })}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                  title="WhatsApp Video Call"
                >
                  <Video className="w-4 h-4" />
                </button>

                {/* Voice Call */}
                <button
                  onClick={() => setCallModalState({ isOpen: true, type: 'voice', targetName: activeContactTitle })}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                  title="WhatsApp Voice Call"
                >
                  <Phone className="w-4 h-4" />
                </button>

                {/* Wide View Quick Toggle */}
                <button
                  onClick={toggleWideView}
                  className={`p-2 rounded-full transition cursor-pointer ${isWideView ? 'bg-[#128C7E]/20 text-[#128C7E] dark:text-[#25D366]' : 'hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300'}`}
                  title={isWideView ? "Standard View" : "Wide View Mode"}
                >
                  {isWideView ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>

                {/* Theater Fullscreen Toggle */}
                <button
                  onClick={() => setIsFullscreenTheater(true)}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                  title="Enter Fullscreen Theater View"
                >
                  <Expand className="w-4 h-4" />
                </button>

                {/* Info Drawer */}
                <button
                  onClick={() => setIsContactDrawerOpen(true)}
                  className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-zinc-600 dark:text-zinc-300 transition cursor-pointer"
                  title="View Branch Info"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Quick Dispatch Destination Ribbon (Displayed when sidebar is collapsed) */}
            {isSidebarCollapsed && (
              <div className="px-4 py-2 bg-[#e9edef] dark:bg-[#182229] border-b border-zinc-200 dark:border-[#222d34] flex items-center gap-1.5 overflow-x-auto custom-scrollbar text-xs">
                <span className="text-[10px] font-bold uppercase text-zinc-500 flex-shrink-0 mr-1">
                  Dispatch To:
                </span>
                <button
                  onClick={() => {
                    setTargetRecipientType('all_reception');
                    setSelectedBranchTarget('All Branches');
                  }}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition flex-shrink-0 cursor-pointer flex items-center gap-1 ${
                    targetRecipientType === 'all_reception'
                      ? 'bg-[#128C7E] text-white shadow-xs'
                      : 'bg-white dark:bg-[#202c33] text-zinc-700 dark:text-zinc-300 hover:bg-black/5'
                  }`}
                >
                  <Radio className="w-3 h-3" />
                  <span>All Branches (Global)</span>
                </button>

                {branches.map(b => {
                  const isSelected = targetRecipientType === 'single_branch' && selectedBranchTarget === b.name;
                  return (
                    <button
                      key={b.id}
                      onClick={() => {
                        setTargetRecipientType('single_branch');
                        setSelectedBranchTarget(b.name);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-medium transition flex-shrink-0 cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? 'bg-[#128C7E] text-white shadow-xs font-bold'
                          : 'bg-white dark:bg-[#202c33] text-zinc-700 dark:text-zinc-300 hover:bg-black/5'
                      }`}
                    >
                      <Building2 className="w-3 h-3" />
                      <span>{b.name}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Messages Viewport with expansive wide-screen layout */}
            <div 
              id="admin-chat-viewport"
              className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 custom-scrollbar relative"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 50%, rgba(18, 140, 126, 0.03) 0%, transparent 60%)`
              }}
            >
              {/* Security notice */}
              <div className="max-w-md mx-auto my-2 p-2 rounded-xl bg-amber-50 dark:bg-[#182229] border border-amber-200/60 dark:border-amber-500/20 text-[10px] text-zinc-600 dark:text-zinc-300 text-center shadow-xs flex items-center justify-center gap-1.5">
                <Lock className="w-3 h-3 text-amber-600 flex-shrink-0" />
                <span>Super Admin Executive Channel Encrypted • High-Priority Direct Link</span>
              </div>

              {filteredMessages.length === 0 ? (
                <div className="h-4/5 flex flex-col items-center justify-center text-zinc-400 space-y-3 p-8 text-center">
                  <div className="w-16 h-16 rounded-full bg-[#128C7E]/10 flex items-center justify-center text-[#128C7E]">
                    <MessageSquare className="w-8 h-8" />
                  </div>
                  <div className="space-y-1 max-w-sm">
                    <h4 className="font-bold text-sm text-zinc-800 dark:text-zinc-100">
                      No transmission history
                    </h4>
                    <p className="text-xs text-zinc-500">
                      Transmit a broadcast message, voice note, photo, or directive document below.
                    </p>
                  </div>
                </div>
              ) : (
                filteredMessages.map(msg => {
                  const isMe = msg.senderRole === 'admin' || msg.senderId === currentUser.id;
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
              placeholder={`Transmit directive to ${activeContactTitle}...`}
            />

          </div>

        </div>
      )}

      {/* FULLSCREEN THEATER CHAT MODAL OVERLAY */}
      {isFullscreenTheater && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xl flex flex-col p-2 sm:p-6 animate-in fade-in duration-200">
          <div className="w-full h-full flex flex-col rounded-3xl bg-[#efeae2] dark:bg-[#0c1317] border border-white/20 shadow-2xl overflow-hidden relative max-w-7xl mx-auto">
            {/* Theater Top Header */}
            <div className="px-5 py-3.5 bg-[#f0f2f5] dark:bg-[#202c33] border-b border-zinc-200 dark:border-[#2a3942] flex items-center justify-between gap-3 z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#128C7E] text-white flex items-center justify-center font-bold shadow-sm">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-zinc-900 dark:text-[#e9edef] flex items-center gap-2">
                    <span>{activeContactTitle}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#128C7E]/20 text-[#128C7E] dark:text-[#25D366] text-[10px] font-mono">
                      Theater Mode
                    </span>
                  </h3>
                  <p className="text-xs text-[#128C7E] dark:text-[#25D366] font-medium">
                    {activeContactSubtitle}
                  </p>
                </div>
              </div>

              {/* Theater Controls */}
              <div className="flex items-center gap-2">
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
                  onClick={() => setIsFullscreenTheater(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-black/10 dark:bg-white/10 hover:bg-red-500 hover:text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer text-zinc-700 dark:text-zinc-200"
                  title="Exit Theater Mode (Esc)"
                >
                  <Shrink className="w-4 h-4" />
                  <span>Exit Theater</span>
                </button>
              </div>
            </div>

            {/* Quick Dispatch Destination Ribbon in Theater Mode */}
            <div className="px-5 py-2.5 bg-[#e9edef] dark:bg-[#182229] border-b border-zinc-200 dark:border-[#222d34] flex items-center gap-2 overflow-x-auto custom-scrollbar text-xs">
              <span className="text-[11px] font-bold uppercase text-zinc-500 flex-shrink-0 mr-1">
                Audience:
              </span>
              <button
                onClick={() => {
                  setTargetRecipientType('all_reception');
                  setSelectedBranchTarget('All Branches');
                }}
                className={`px-3 py-1 rounded-full text-xs font-bold transition flex-shrink-0 cursor-pointer flex items-center gap-1 ${
                  targetRecipientType === 'all_reception'
                    ? 'bg-[#128C7E] text-white shadow-xs'
                    : 'bg-white dark:bg-[#202c33] text-zinc-700 dark:text-zinc-300 hover:bg-black/5'
                }`}
              >
                <Radio className="w-3 h-3" />
                <span>All Branches (Global Dispatch)</span>
              </button>

              {branches.map(b => {
                const isSelected = targetRecipientType === 'single_branch' && selectedBranchTarget === b.name;
                return (
                  <button
                    key={b.id}
                    onClick={() => {
                      setTargetRecipientType('single_branch');
                      setSelectedBranchTarget(b.name);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition flex-shrink-0 cursor-pointer flex items-center gap-1 ${
                      isSelected
                        ? 'bg-[#128C7E] text-white shadow-xs font-bold'
                        : 'bg-white dark:bg-[#202c33] text-zinc-700 dark:text-zinc-300 hover:bg-black/5'
                    }`}
                  >
                    <Building2 className="w-3 h-3" />
                    <span>{b.name}</span>
                  </button>
                );
              })}
            </div>

            {/* Theater Messages Viewport */}
            <div 
              className="flex-1 overflow-y-auto p-6 space-y-3 custom-scrollbar relative"
              style={{
                backgroundImage: `radial-gradient(circle at 50% 50%, rgba(18, 140, 126, 0.04) 0%, transparent 60%)`
              }}
            >
              {filteredMessages.map(msg => {
                const isMe = msg.senderRole === 'admin' || msg.senderId === currentUser.id;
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
              })}
              {/* Real-time Typing Indicator in Theater Mode */}
              {currentTypingInfo?.isTyping && (
                <TypingIndicator
                  name={currentTypingInfo.senderName}
                  role={currentTypingInfo.senderRole as string}
                  avatar={currentTypingInfo.avatar}
                />
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Theater Composer */}
            <WhatsAppComposer
              onSendMessage={handleSendMessage}
              replyingToMessage={replyingToMessage}
              onCancelReply={() => setReplyingToMessage(null)}
              availableReceipts={payments || []}
              placeholder={`Transmit directive to ${activeContactTitle}...`}
            />
          </div>
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {activeSupportTab === 'notifications' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-[#212922] border border-[#e2ddd4] dark:border-[#354337] shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#ede8e0] dark:border-[#2b362d]">
            <div>
              <h3 className="font-bold text-sm text-[#2c332d] dark:text-[#ede8e0]">
                System Audit Alerts & Operational Notifications
              </h3>
              <p className="text-xs text-[#8a8a8a]">
                Live stream of guest check-ins, payments, stock alerts, and security audits across all branches.
              </p>
            </div>
            <span className="text-xs px-3 py-1 rounded-full bg-[#128C7E]/15 text-[#128C7E] dark:text-[#25D366] font-bold">
              {notifications.length} Total Alerts
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto custom-scrollbar">
            {notifications.map(notif => (
              <div
                key={notif.id}
                onClick={() => markNotificationRead(notif.id)}
                className={`p-3.5 rounded-2xl border transition cursor-pointer flex items-center justify-between gap-4 ${
                  notif.read
                    ? 'bg-[#f9f7f4] dark:bg-[#273229] border-[#e2ddd4] dark:border-[#354337] opacity-80'
                    : 'bg-[#128C7E]/5 border-[#128C7E]/30 shadow-xs'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-xl text-white ${
                    notif.type === 'error' ? 'bg-red-500' :
                    notif.type === 'warning' ? 'bg-amber-500' :
                    notif.type === 'success' ? 'bg-emerald-500' : 'bg-[#128C7E]'
                  }`}>
                    <Bell className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-[#2c332d] dark:text-[#ede8e0]">{notif.title}</h4>
                    <p className="text-[11px] text-[#8a8a8a]">{notif.message}</p>
                    <span className="text-[9px] text-[#a19b8f] font-mono">{notif.timestamp} • {notif.branch}</span>
                  </div>
                </div>
                {!notif.read && (
                  <span className="w-2.5 h-2.5 rounded-full bg-[#128C7E] flex-shrink-0" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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
        contactAvatar="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80"
        callType={callModalState.type}
        roomOrBranch={selectedBranchTarget}
        onCallEnded={handleCallEnded}
      />

      {/* WhatsApp Contact Drawer */}
      <WhatsAppContactDrawer
        isOpen={isContactDrawerOpen}
        onClose={() => setIsContactDrawerOpen(false)}
        contactName={activeContactTitle}
        contactRole={activeContactSubtitle}
        contactAvatar="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=200&q=80"
        branchOrRoom={selectedBranchTarget}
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
