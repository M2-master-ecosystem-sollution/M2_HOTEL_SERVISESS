import React, { useState, useRef, useEffect } from 'react';
import { 
  Smile, 
  Paperclip, 
  Mic, 
  Send, 
  Image as ImageIcon, 
  FileText, 
  MapPin, 
  CreditCard, 
  User, 
  Trash2, 
  X, 
  Camera, 
  Check
} from 'lucide-react';
import { ChatMessage, Payment, UserRole } from '../../types';
import { soundFX } from '../../utils/soundEffects';
import { useApp } from '../../context/AppContext';
import { realTimeSync } from '../../services/realTimeSyncService';

interface WhatsAppComposerProps {
  onSendMessage: (params: {
    content: string;
    type?: 'text' | 'image' | 'voice' | 'file' | 'audio' | 'video' | 'document' | 'pdf' | 'location' | 'voice_note' | 'contact';
    mediaUrl?: string;
    fileName?: string;
    fileSize?: string;
    voiceNoteDuration?: number;
    receiptData?: any;
    replyTo?: { id: string; senderName: string; content: string; type?: string };
    locationData?: { title: string; address: string; mapUrl?: string; lat?: number; lng?: number };
    contactData?: { name: string; role: string; phone: string; branch: string };
  }) => void;
  replyingToMessage: ChatMessage | null;
  onCancelReply: () => void;
  availableReceipts?: Payment[];
  placeholder?: string;
  disabled?: boolean;
}

const EMOJI_CATEGORIES = {
  smileys: ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋', '😎', '🤩', '🥳', '😏', '😌', '😴', '😷', '🤒', '🤕', '🤗', '🤔', '🤫', '🤭', '🫡', '🤐', '🤨', '😐', '😑', '😶', '😏', '😒', '🙄', '😬', '😮‍💨', '🤥', '😌', '😔', '😪', '🤤', '😴', '😷', '🤒', '🤕', '🤢', '🤮', '🤧', '🥵', '🥶', '🥴', '😵', '😵‍💫', '🤯', '🤠', '🥳', '🥸', '😎', '🤓', '🧐'],
  gestures: ['👍', '👎', '👌', '✌️', '🤞', '🫰', '🤟', '🤘', '🤙', '👈', '👉', '👆', '🖕', '👇', '☝️', '✋', '🤚', '🖐️', '🖖', '👋', '🤝', '👏', '🙌', '👐', '🤲', '🙏', '✍️', '💅', '🤳', '💪', '🦾', '🦿', '🦵', '🦶', '👂', '🦻', '👃', '🫀', '🫁', '🧠', '🫀', '👀', '👁️', '👅', '👄'],
  hotel: ['🏨', '🛎️', '🛏️', '🔑', '🚪', '🍸', '🍷', '🥂', '🍾', '☕', '🍵', '🍽️', '🍴', '🥄', '🥩', '🥗', '🍲', '🍜', '🍱', '🥘', '🍳', '🧇', '🥞', '🥐', '🥖', '🥨', '🥯', '🧀', '🍔', '🍟', '🍕', '🌭', '🥪', '🌮', '🌯', '🫔', '🥙', '🧆', '🚗', '🚕', '✈️', '🛫', '🛬', '🧳', '🏊‍♂️', '💆‍♀️', '🧖‍♂️', '✨', '⭐', '🌟', '💎', '👑', '🛡️', '💳', '💵', '📱', '💻'],
  symbols: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🤎', '🖤', '🤍', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '☮️', '✝️', '☪️', '🕉️', '☸️', '✡️', '🔯', '🕎', '☯️', '☦️', '🛐', '⛎', '♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓', '🆔', '⚛️', '🉑', '☢️', '☣️', '📴', '📳', '🈶', '🈚', '🈸', '🈺', '🈯', '🏨', '🔴', '🟢', '🔵', '🟡', '🟣', '🟠', '⚫', '⚪']
};

export const WhatsAppComposer: React.FC<WhatsAppComposerProps> = ({
  onSendMessage,
  replyingToMessage,
  onCancelReply,
  availableReceipts = [],
  placeholder = 'Type a message...',
  disabled = false
}) => {
  const [text, setText] = useState('');
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [showEmojiDrawer, setShowEmojiDrawer] = useState(false);
  const [activeEmojiTab, setActiveEmojiTab] = useState<'smileys' | 'gestures' | 'hotel' | 'symbols'>('smileys');

  // Pending attachment before sending
  const [pendingImage, setPendingImage] = useState<{ url: string; file: File } | null>(null);
  const [pendingDoc, setPendingDoc] = useState<{ name: string; size: string; url: string } | null>(null);
  const [showReceiptPicker, setShowReceiptPicker] = useState(false);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const voiceTimerRef = useRef<any>(null);
  const typingTimerRef = useRef<any>(null);

  const { currentUser, currentRole, selectedBranch } = useApp();

  const filePhotoRef = useRef<HTMLInputElement>(null);
  const fileDocRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const getChannelKey = () => {
    if (currentRole === 'guest') return 'guest_direct';
    if (currentRole === 'reception') return 'admin_direct';
    return 'broadcast';
  };

  const handleTextChange = (newVal: string) => {
    setText(newVal);
    const key = getChannelKey();
    if (newVal.trim().length > 0) {
      realTimeSync.broadcastTypingStart({
        channelKey: key,
        senderName: currentUser?.name || 'User',
        senderRole: currentRole,
        avatar: currentUser?.avatar,
        channel: currentRole === 'admin' ? 'broadcast' : currentRole === 'guest' ? 'guest' : 'reception',
        branch: selectedBranch
      });

      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        realTimeSync.broadcastTypingStop(key);
      }, 1500);
    } else {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      realTimeSync.broadcastTypingStop(key);
    }
  };

  // Voice recording timer
  useEffect(() => {
    if (isRecording) {
      setRecordingSeconds(0);
      voiceTimerRef.current = setInterval(() => {
        setRecordingSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
    }
    return () => {
      if (voiceTimerRef.current) clearInterval(voiceTimerRef.current);
    };
  }, [isRecording]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPendingImage({
        url: ev.target?.result as string,
        file
      });
    };
    reader.readAsDataURL(file);
    setShowAttachMenu(false);
  };

  const handleDocSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setPendingDoc({
        name: file.name,
        size: `${(file.size / 1024).toFixed(1)} KB`,
        url: ev.target?.result as string
      });
    };
    reader.readAsDataURL(file);
    setShowAttachMenu(false);
  };

  const handleShareLocation = () => {
    onSendMessage({
      content: '📍 Shared Location: M2 Grand Victoria Luxury Suite & Executive Lounge, Lagos',
      type: 'location',
      locationData: {
        title: 'M2 Grand Victoria Luxury Suites',
        address: 'Plot 18, Victoria Island Waterfront, Lagos, Nigeria',
        lat: 6.4281,
        lng: 3.4219
      }
    });
    soundFX.playSent();
    setShowAttachMenu(false);
  };

  const handleShareContact = () => {
    onSendMessage({
      content: '👤 Contact: Chioma Adebayo (Senior Concierge Lead)',
      type: 'contact',
      contactData: {
        name: 'Chioma Adebayo',
        role: 'Senior Front Desk & VIP Butler',
        phone: '+234 802 999 1100',
        branch: 'M2 Grand Victoria (Lagos Island)'
      }
    });
    soundFX.playSent();
    setShowAttachMenu(false);
  };

  const handleShareReceipt = (receipt: Payment) => {
    onSendMessage({
      content: `💳 Official Payment Receipt for ₦${receipt.amount.toLocaleString()}`,
      receiptData: receipt,
      type: 'file',
      fileName: `Receipt-${receipt.reference}.pdf`,
      fileSize: '184 KB'
    });
    soundFX.playSent();
    setShowReceiptPicker(false);
    setShowAttachMenu(false);
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (disabled) return;

    if (!text.trim() && !pendingImage && !pendingDoc) return;

    let msgType: any = 'text';
    let mediaUrl: string | undefined = undefined;
    let fileName: string | undefined = undefined;
    let fileSize: string | undefined = undefined;

    if (pendingImage) {
      msgType = 'image';
      mediaUrl = pendingImage.url;
    } else if (pendingDoc) {
      msgType = 'file';
      mediaUrl = pendingDoc.url;
      fileName = pendingDoc.name;
      fileSize = pendingDoc.size;
    }

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    realTimeSync.broadcastTypingStop(getChannelKey());

    onSendMessage({
      content: text.trim() || (pendingDoc ? pendingDoc.name : 'Photo attachment'),
      type: msgType,
      mediaUrl,
      fileName,
      fileSize,
      replyTo: replyingToMessage ? {
        id: replyingToMessage.id,
        senderName: replyingToMessage.senderName,
        content: replyingToMessage.content || 'Media attachment',
        type: replyingToMessage.type
      } : undefined
    });

    soundFX.playSent();
    setText('');
    setPendingImage(null);
    setPendingDoc(null);
    onCancelReply();
    setShowEmojiDrawer(false);
  };

  const handleFinishVoiceRecording = () => {
    setIsRecording(false);
    const duration = recordingSeconds || 6;
    onSendMessage({
      content: `🎙️ Voice Note (${duration}s)`,
      type: 'voice',
      voiceNoteDuration: duration,
      mediaUrl: 'https://actions.google.com/sounds/v1/ambiences/office_room.ogg',
      replyTo: replyingToMessage ? {
        id: replyingToMessage.id,
        senderName: replyingToMessage.senderName,
        content: replyingToMessage.content || 'Media attachment'
      } : undefined
    });
    soundFX.playSent();
    onCancelReply();
  };

  const handleCancelVoiceRecording = () => {
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const addEmoji = (emoji: string) => {
    setText(prev => prev + emoji);
  };

  return (
    <div id="whatsapp-composer-container" className="relative bg-[#f0f2f5] dark:bg-[#202c33] border-t border-zinc-200 dark:border-[#2a3942] p-2.5 transition-all">
      {/* Hidden File Inputs */}
      <input 
        type="file" 
        ref={filePhotoRef} 
        onChange={handlePhotoSelect} 
        accept="image/*,video/*" 
        className="hidden" 
      />
      <input 
        type="file" 
        ref={fileDocRef} 
        onChange={handleDocSelect} 
        accept=".pdf,.doc,.docx,.xlsx,.txt,.csv" 
        className="hidden" 
      />

      {/* Quoted Message Preview Header */}
      {replyingToMessage && (
        <div className="mb-2 p-2.5 rounded-xl bg-white dark:bg-[#111b21] border-l-4 border-[#128C7E] flex items-center justify-between shadow-sm animate-in slide-in-from-bottom-2 duration-150">
          <div className="min-w-0 pr-3">
            <p className="text-xs font-bold text-[#128C7E] dark:text-[#25D366]">
              Replying to {replyingToMessage.senderName}
            </p>
            <p className="text-xs text-zinc-600 dark:text-zinc-300 truncate">
              {replyingToMessage.content || 'Media attachment'}
            </p>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-zinc-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Attachment Preview (Image or Document) */}
      {(pendingImage || pendingDoc) && (
        <div className="mb-2 p-3 rounded-2xl bg-white dark:bg-[#111b21] border border-zinc-200 dark:border-[#2a3942] flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            {pendingImage && (
              <div className="flex items-center gap-3">
                <img 
                  src={pendingImage.url} 
                  alt="Preview" 
                  className="w-14 h-14 rounded-xl object-cover border border-[#128C7E]" 
                />
                <div>
                  <span className="font-bold text-xs block text-zinc-800 dark:text-zinc-100">Photo Attached</span>
                  <span className="text-[10px] text-zinc-500">Add a caption below or send directly</span>
                </div>
              </div>
            )}
            {pendingDoc && (
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center font-bold">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <span className="font-bold text-xs block text-zinc-800 dark:text-zinc-100 truncate max-w-[200px]">{pendingDoc.name}</span>
                  <span className="text-[10px] text-zinc-500">{pendingDoc.size}</span>
                </div>
              </div>
            )}
          </div>
          <button
            onClick={() => {
              setPendingImage(null);
              setPendingDoc(null);
            }}
            className="p-1.5 rounded-full hover:bg-red-500/10 text-red-500 cursor-pointer transition"
            title="Remove attachment"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* WhatsApp Attachment Menu Popup */}
      {showAttachMenu && (
        <div className="absolute bottom-16 left-12 z-40 p-2 bg-white dark:bg-[#233138] rounded-2xl shadow-2xl border border-black/10 dark:border-white/10 flex flex-col gap-1 w-52 animate-in fade-in slide-in-from-bottom-2 duration-150">
          {/* Photo & Video */}
          <button
            onClick={() => filePhotoRef.current?.click()}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer transition"
          >
            <div className="p-2 rounded-full bg-purple-500/15 text-purple-600">
              <ImageIcon className="w-4 h-4" />
            </div>
            <span className="font-medium">Photos & Videos</span>
          </button>

          {/* Document / PDF */}
          <button
            onClick={() => fileDocRef.current?.click()}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer transition"
          >
            <div className="p-2 rounded-full bg-blue-500/15 text-blue-600">
              <FileText className="w-4 h-4" />
            </div>
            <span className="font-medium">Document / PDF</span>
          </button>

          {/* Location */}
          <button
            onClick={handleShareLocation}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer transition"
          >
            <div className="p-2 rounded-full bg-emerald-500/15 text-emerald-600">
              <MapPin className="w-4 h-4" />
            </div>
            <span className="font-medium">Hotel Location Pin</span>
          </button>

          {/* Payment Receipt */}
          {availableReceipts.length > 0 && (
            <button
              onClick={() => setShowReceiptPicker(true)}
              className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer transition"
            >
              <div className="p-2 rounded-full bg-amber-500/15 text-amber-600">
                <CreditCard className="w-4 h-4" />
              </div>
              <span className="font-medium">Payment Receipt</span>
            </button>
          )}

          {/* Contact Card */}
          <button
            onClick={handleShareContact}
            className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer transition"
          >
            <div className="p-2 rounded-full bg-teal-500/15 text-teal-600">
              <User className="w-4 h-4" />
            </div>
            <span className="font-medium">Concierge Contact</span>
          </button>
        </div>
      )}

      {/* Payment Receipt Selector Popup */}
      {showReceiptPicker && (
        <div className="absolute bottom-16 left-12 z-50 p-4 bg-white dark:bg-[#233138] rounded-2xl shadow-2xl border border-black/10 dark:border-white/10 w-72 max-h-80 overflow-y-auto space-y-2">
          <div className="flex items-center justify-between pb-2 border-b border-black/10 dark:border-white/10">
            <h5 className="font-bold text-xs text-zinc-800 dark:text-white flex items-center gap-1.5">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              <span>Select Audited Receipt</span>
            </h5>
            <button onClick={() => setShowReceiptPicker(false)} className="text-zinc-400 hover:text-zinc-600">
              <X className="w-4 h-4" />
            </button>
          </div>
          {availableReceipts.map(rec => (
            <div
              key={rec.id}
              onClick={() => handleShareReceipt(rec)}
              className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5 hover:bg-emerald-500/10 border border-black/5 hover:border-emerald-500 cursor-pointer transition"
            >
              <div className="flex justify-between text-xs font-bold">
                <span>{rec.guestName}</span>
                <span className="text-emerald-600">₦{rec.amount.toLocaleString()}</span>
              </div>
              <p className="text-[10px] text-zinc-500 mt-0.5">{rec.reference} • {rec.paymentMethod}</p>
            </div>
          ))}
        </div>
      )}

      {/* WhatsApp Emoji Keyboard Drawer */}
      {showEmojiDrawer && (
        <div className="mb-2 p-3 bg-white dark:bg-[#233138] rounded-2xl shadow-xl border border-black/10 dark:border-white/10 animate-in fade-in slide-in-from-bottom-2 duration-150">
          {/* Category Tabs */}
          <div className="flex items-center justify-between pb-2 mb-2 border-b border-black/10 dark:border-white/10 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveEmojiTab('smileys')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeEmojiTab === 'smileys' ? 'bg-[#128C7E] text-white' : 'text-zinc-500 hover:bg-black/5'}`}
              >
                Smileys
              </button>
              <button
                onClick={() => setActiveEmojiTab('gestures')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeEmojiTab === 'gestures' ? 'bg-[#128C7E] text-white' : 'text-zinc-500 hover:bg-black/5'}`}
              >
                Hands
              </button>
              <button
                onClick={() => setActiveEmojiTab('hotel')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeEmojiTab === 'hotel' ? 'bg-[#128C7E] text-white' : 'text-zinc-500 hover:bg-black/5'}`}
              >
                Hotel & Dining
              </button>
              <button
                onClick={() => setActiveEmojiTab('symbols')}
                className={`px-2.5 py-1 rounded-lg font-semibold transition ${activeEmojiTab === 'symbols' ? 'bg-[#128C7E] text-white' : 'text-zinc-500 hover:bg-black/5'}`}
              >
                Symbols
              </button>
            </div>
            <button
              onClick={() => setShowEmojiDrawer(false)}
              className="p-1 rounded-full text-zinc-400 hover:text-zinc-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Emoji Grid */}
          <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5 max-h-48 overflow-y-auto custom-scrollbar p-1">
            {EMOJI_CATEGORIES[activeEmojiTab].map((emoji, idx) => (
              <button
                key={idx}
                onClick={() => addEmoji(emoji)}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-lg hover:scale-125 transition cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Composer Bar */}
      <div className="flex items-center gap-2">
        {/* If Recording Voice Note */}
        {isRecording ? (
          <div className="flex-1 flex items-center justify-between bg-white dark:bg-[#111b21] px-4 py-2.5 rounded-2xl shadow-inner border border-red-500/30 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-red-600 animate-ping" />
              <span className="font-mono font-bold text-xs text-red-600 dark:text-red-400">
                {Math.floor(recordingSeconds / 60).toString().padStart(2, '0')}:{(recordingSeconds % 60).toString().padStart(2, '0')}
              </span>
              <div className="flex items-center gap-0.5 h-4">
                {[60, 100, 40, 80, 50, 90, 70, 30, 85, 95].map((h, i) => (
                  <span key={i} style={{ height: `${h}%` }} className="w-1 bg-red-500 rounded-full animate-pulse" />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelVoiceRecording}
                className="p-2 rounded-full hover:bg-red-500/10 text-red-600 transition cursor-pointer"
                title="Discard"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleFinishVoiceRecording}
                className="px-3.5 py-1.5 rounded-xl bg-[#25D366] hover:bg-[#1ebd59] text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer transition"
              >
                <Check className="w-4 h-4" />
                <span>Send Voice</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Emoji Button */}
            <button
              type="button"
              onClick={() => {
                setShowEmojiDrawer(!showEmojiDrawer);
                setShowAttachMenu(false);
              }}
              className={`p-2.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition cursor-pointer ${showEmojiDrawer ? 'text-[#128C7E]' : 'text-zinc-500 dark:text-zinc-400'}`}
              title="Emoji Picker"
            >
              <Smile className="w-5 h-5" />
            </button>

            {/* Attachment Button */}
            <button
              type="button"
              onClick={() => {
                setShowAttachMenu(!showAttachMenu);
                setShowEmojiDrawer(false);
              }}
              className={`p-2.5 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition cursor-pointer ${showAttachMenu ? 'text-[#128C7E]' : 'text-zinc-500 dark:text-zinc-400'}`}
              title="Attach Media / Document"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            {/* Text Input Box */}
            <form onSubmit={handleSend} className="flex-1 flex items-center">
              <input
                type="text"
                value={text}
                onChange={(e) => handleTextChange(e.target.value)}
                placeholder={placeholder}
                disabled={disabled}
                className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#2a3942] border border-transparent focus:border-[#128C7E] text-xs sm:text-[13px] text-zinc-800 dark:text-zinc-100 placeholder-zinc-400 focus:outline-none transition shadow-sm"
              />
            </form>

            {/* Send or Mic Button */}
            {text.trim() || pendingImage || pendingDoc ? (
              <button
                type="button"
                onClick={() => handleSend()}
                className="p-3 rounded-full bg-[#128C7E] hover:bg-[#075E54] text-white transition shadow-md shadow-[#128C7E]/30 cursor-pointer hover:scale-105 active:scale-95"
                title="Send Message"
              >
                <Send className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsRecording(true)}
                className="p-3 rounded-full bg-[#128C7E] hover:bg-[#075E54] text-white transition shadow-md shadow-[#128C7E]/30 cursor-pointer hover:scale-105 active:scale-95"
                title="Record Voice Note"
              >
                <Mic className="w-4 h-4" />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
};
