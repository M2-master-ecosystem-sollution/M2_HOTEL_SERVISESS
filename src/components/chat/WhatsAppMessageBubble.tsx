import React, { useState, useRef } from 'react';
import { 
  Check, 
  CheckCheck, 
  Play, 
  Pause, 
  FileText, 
  Download, 
  Star, 
  Reply, 
  Smile, 
  MoreVertical, 
  Trash2, 
  Copy, 
  MapPin, 
  CreditCard, 
  User, 
  Phone, 
  Video, 
  ExternalLink,
  ShieldCheck,
  Volume2
} from 'lucide-react';
import { ChatMessage, UserRole } from '../../types';

interface WhatsAppMessageBubbleProps {
  message: ChatMessage;
  isMe: boolean;
  onReply: (message: ChatMessage) => void;
  onReact: (messageId: string, emoji: string) => void;
  onToggleStar: (messageId: string) => void;
  onDeleteForMe: (messageId: string) => void;
  onDeleteForEveryone: (messageId: string) => void;
  onOpenLightbox: (imageUrl: string) => void;
  onOpenReceiptModal?: (receiptData: any) => void;
  onStartCall?: (type: 'voice' | 'video', targetName: string) => void;
  onScrollToMessage?: (messageId: string) => void;
}

const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '👏'];

export const WhatsAppMessageBubble: React.FC<WhatsAppMessageBubbleProps> = ({
  message,
  isMe,
  onReply,
  onReact,
  onToggleStar,
  onDeleteForMe,
  onDeleteForEveryone,
  onOpenLightbox,
  onOpenReceiptModal,
  onStartCall,
  onScrollToMessage
}) => {
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  
  // Voice note playback state
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioPlaybackSpeed, setAudioPlaybackSpeed] = useState<number>(1);
  const [audioProgress, setAudioProgress] = useState(0);
  const progressTimerRef = useRef<any>(null);

  const toggleVoicePlay = () => {
    if (isPlayingAudio) {
      setIsPlayingAudio(false);
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    } else {
      setIsPlayingAudio(true);
      setAudioProgress(0);
      const totalDuration = (message.voiceNoteDuration || 8) * 1000;
      const intervalTime = 100 / audioPlaybackSpeed;
      const step = 100 / (totalDuration / intervalTime);

      progressTimerRef.current = setInterval(() => {
        setAudioProgress(prev => {
          if (prev >= 100) {
            clearInterval(progressTimerRef.current);
            setIsPlayingAudio(false);
            return 0;
          }
          return prev + step;
        });
      }, intervalTime);
    }
  };

  const cycleSpeed = (e: React.MouseEvent) => {
    e.stopPropagation();
    const speeds = [1, 1.5, 2];
    const nextIdx = (speeds.indexOf(audioPlaybackSpeed) + 1) % speeds.length;
    setAudioPlaybackSpeed(speeds[nextIdx]);
  };

  const copyText = () => {
    if (message.content) {
      navigator.clipboard.writeText(message.content);
      setShowActionsMenu(false);
    }
  };

  return (
    <div 
      id={`msg-bubble-${message.id}`}
      className={`group relative flex flex-col my-1.5 transition-all ${isMe ? 'items-end' : 'items-start'}`}
    >
      {/* Sender Header for Group / Broadcast Channels */}
      {!isMe && (
        <div className="flex items-center gap-1.5 mb-0.5 ml-2 text-[11px] font-semibold text-[#128C7E] dark:text-[#25D366]">
          <span>{message.senderName}</span>
          {message.branch && (
            <span className="text-[9px] font-normal px-1.5 py-0.2 bg-black/5 dark:bg-white/10 rounded-full text-zinc-500 dark:text-zinc-400">
              {message.branch}
            </span>
          )}
        </div>
      )}

      {/* Main WhatsApp Bubble Container */}
      <div className="relative max-w-[90%] sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-3xl">
        {/* Floating Quick Action Trigger on Hover */}
        <div className={`absolute top-1 z-20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 ${isMe ? '-left-16' : '-right-16'}`}>
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-1.5 rounded-full bg-white dark:bg-[#202c33] shadow-md border border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:text-amber-500 hover:scale-110 transition cursor-pointer"
            title="React"
          >
            <Smile className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onReply(message)}
            className="p-1.5 rounded-full bg-white dark:bg-[#202c33] shadow-md border border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:text-[#128C7E] hover:scale-110 transition cursor-pointer"
            title="Reply"
          >
            <Reply className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowActionsMenu(!showActionsMenu)}
            className="p-1.5 rounded-full bg-white dark:bg-[#202c33] shadow-md border border-black/10 dark:border-white/10 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition cursor-pointer"
            title="More Options"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Emoji Quick Picker Dropdown */}
        {showEmojiPicker && (
          <div className={`absolute -top-10 z-30 flex items-center gap-1.5 p-1.5 bg-white dark:bg-[#233138] rounded-full shadow-xl border border-black/10 dark:border-white/10 animate-in fade-in zoom-in-95 duration-150 ${isMe ? 'right-0' : 'left-0'}`}>
            {QUICK_EMOJIS.map(emoji => (
              <button
                key={emoji}
                onClick={() => {
                  onReact(message.id, emoji);
                  setShowEmojiPicker(false);
                }}
                className="w-7 h-7 flex items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-base transition hover:scale-125 cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {/* Message Options Dropdown Menu */}
        {showActionsMenu && (
          <div className={`absolute top-8 z-30 w-44 py-1.5 bg-white dark:bg-[#233138] rounded-2xl shadow-2xl border border-black/10 dark:border-white/10 text-xs text-zinc-700 dark:text-zinc-200 animate-in fade-in duration-150 ${isMe ? 'right-0' : 'left-0'}`}>
            <button
              onClick={() => {
                onReply(message);
                setShowActionsMenu(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <Reply className="w-3.5 h-3.5 text-[#128C7E]" />
              <span>Reply Quote</span>
            </button>
            <button
              onClick={() => {
                onToggleStar(message.id);
                setShowActionsMenu(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <Star className={`w-3.5 h-3.5 ${message.isStarred ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
              <span>{message.isStarred ? 'Unstar Message' : 'Star Message'}</span>
            </button>
            <button
              onClick={copyText}
              className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5 text-zinc-400" />
              <span>Copy Text</span>
            </button>
            <div className="my-1 border-t border-black/5 dark:border-white/5" />
            <button
              onClick={() => {
                onDeleteForMe(message.id);
                setShowActionsMenu(false);
              }}
              className="w-full px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5 flex items-center gap-2 text-zinc-600 dark:text-zinc-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete for Me</span>
            </button>
            {isMe && (
              <button
                onClick={() => {
                  onDeleteForEveryone(message.id);
                  setShowActionsMenu(false);
                }}
                className="w-full px-3 py-2 text-left hover:bg-red-500/10 text-red-600 dark:text-red-400 flex items-center gap-2 cursor-pointer font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete for Everyone</span>
              </button>
            )}
          </div>
        )}

        {/* WhatsApp Speech Bubble */}
        <div 
          className={`relative p-3 rounded-2xl shadow-sm border transition-all ${
            isMe 
              ? 'bg-[#d9fdd3] dark:bg-[#005c4b] text-zinc-800 dark:text-[#e9edef] border-[#c0eab9] dark:border-[#025142] rounded-tr-xs' 
              : 'bg-white dark:bg-[#202c33] text-zinc-800 dark:text-[#e9edef] border-zinc-200 dark:border-[#2f3b43] rounded-tl-xs'
          }`}
        >
          {/* Quoted Message Card (WhatsApp style reply banner) */}
          {message.replyTo && (
            <div 
              onClick={() => message.replyTo?.id && onScrollToMessage?.(message.replyTo.id)}
              className="mb-2 p-2 rounded-xl bg-black/5 dark:bg-black/20 border-l-4 border-[#128C7E] dark:border-[#25D366] text-xs cursor-pointer hover:opacity-90 transition"
            >
              <p className="font-bold text-[11px] text-[#128C7E] dark:text-[#25D366]">{message.replyTo.senderName}</p>
              <p className="text-zinc-600 dark:text-zinc-300 line-clamp-2 text-[11px] mt-0.5">{message.replyTo.content}</p>
            </div>
          )}

          {/* Photo / Image Attachment */}
          {message.type === 'image' && message.mediaUrl && (
            <div className="space-y-1.5 mb-1">
              <div 
                onClick={() => onOpenLightbox(message.mediaUrl!)}
                className="rounded-xl overflow-hidden cursor-pointer border border-black/10 hover:opacity-95 transition relative group/img bg-black/10"
              >
                <img 
                  src={message.mediaUrl} 
                  alt="WhatsApp Photo" 
                  className="w-full max-h-64 object-cover rounded-xl"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/img:opacity-100 transition flex items-center justify-center text-white font-medium text-xs gap-1.5">
                  <ExternalLink className="w-4 h-4" />
                  <span>View Full Photo</span>
                </div>
              </div>
            </div>
          )}

          {/* Video Attachment */}
          {message.type === 'video' && (
            <div className="space-y-1.5 mb-1">
              <div className="relative rounded-xl overflow-hidden bg-black/80 aspect-video flex items-center justify-center cursor-pointer group/vid">
                <img 
                  src={message.mediaUrl || "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80"} 
                  alt="Video thumbnail"
                  className="w-full h-full object-cover opacity-70"
                />
                <button className="absolute p-3 rounded-full bg-emerald-500 text-white shadow-xl group-hover/vid:scale-110 transition">
                  <Play className="w-6 h-6 fill-current ml-0.5" />
                </button>
                <span className="absolute bottom-2 left-2 text-[10px] px-2 py-0.5 rounded bg-black/70 text-white font-mono">
                  00:45 • HD
                </span>
              </div>
            </div>
          )}

          {/* WhatsApp Voice Note Player with Waveform & Speed Toggle */}
          {(message.type === 'voice' || message.type === 'voice_note') && (
            <div className="flex items-center gap-3 py-1 min-w-[240px] sm:min-w-[280px]">
              {/* Play/Pause Circle */}
              <button
                onClick={toggleVoicePlay}
                className={`p-3 rounded-full transition-all shadow-md flex-shrink-0 cursor-pointer ${
                  isMe 
                    ? 'bg-[#128C7E] text-white hover:bg-[#075E54]' 
                    : 'bg-[#25D366] text-white hover:bg-[#1ebd59]'
                }`}
                title={isPlayingAudio ? "Pause" : "Play Voice Note"}
              >
                {isPlayingAudio ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
              </button>

              {/* Waveform Visualizer & Progress Bar */}
              <div className="flex-1 space-y-1.5">
                <div className="flex items-center gap-0.5 h-6">
                  {[40, 65, 30, 85, 45, 95, 70, 35, 80, 50, 60, 90, 75, 40, 85, 55, 30, 70, 90, 45, 60, 80].map((h, i) => {
                    const barPos = (i / 22) * 100;
                    const isPlayed = audioProgress >= barPos;
                    return (
                      <span 
                        key={i} 
                        style={{ height: `${h}%` }}
                        className={`w-1 rounded-full transition-colors ${
                          isPlayed 
                            ? 'bg-[#128C7E] dark:bg-[#25D366]' 
                            : 'bg-zinc-300 dark:bg-zinc-600'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-[10px] text-zinc-500 dark:text-zinc-400 font-mono">
                  <span>{isPlayingAudio ? 'Playing...' : 'Voice Note'}</span>
                  <span>{message.voiceNoteDuration || 12}s</span>
                </div>
              </div>

              {/* WhatsApp Speed Toggle (1x, 1.5x, 2x) */}
              <button
                onClick={cycleSpeed}
                className="px-2 py-1 rounded-full bg-black/10 dark:bg-white/10 hover:bg-black/20 dark:hover:bg-white/20 text-[10px] font-bold text-zinc-700 dark:text-zinc-200 transition cursor-pointer"
                title="Change playback speed"
              >
                {audioPlaybackSpeed}x
              </button>
            </div>
          )}

          {/* Document / PDF Attachment */}
          {(message.type === 'file' || message.type === 'document' || message.type === 'pdf') && (
            <div className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-black/5 dark:bg-black/20 border border-black/10 dark:border-white/10 mb-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0 font-bold text-xs">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="truncate">
                  <p className="font-semibold text-xs truncate">{message.fileName || message.content}</p>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400">{message.fileSize || 'PDF Document'}</span>
                </div>
              </div>
              <a
                href={message.mediaUrl || '#'}
                download={message.fileName || 'document.pdf'}
                className="p-2 rounded-xl bg-[#128C7E]/15 hover:bg-[#128C7E]/30 text-[#128C7E] dark:text-[#25D366] transition flex-shrink-0"
                title="Download"
              >
                <Download className="w-4 h-4" />
              </a>
            </div>
          )}

          {/* Location Share Message */}
          {message.type === 'location' && (
            <div className="rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/20 mb-1">
              <div className="h-28 bg-emerald-950 relative flex items-center justify-center">
                <img 
                  src="https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?auto=format&fit=crop&w=600&q=80" 
                  alt="Location map"
                  className="w-full h-full object-cover opacity-60"
                />
                <div className="absolute p-2.5 rounded-full bg-red-600 text-white shadow-xl animate-bounce">
                  <MapPin className="w-5 h-5" />
                </div>
              </div>
              <div className="p-2.5">
                <p className="font-bold text-xs">{message.locationData?.title || 'Hotel Geo Pin'}</p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">{message.locationData?.address || message.content}</p>
              </div>
            </div>
          )}

          {/* Payment Receipt / Folio Attachment */}
          {message.receiptData && (
            <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-900/10 to-emerald-700/5 dark:from-emerald-950/40 dark:to-[#005c4b]/30 border border-emerald-500/30 mb-1 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 font-bold text-xs">
                  <CreditCard className="w-4 h-4" />
                  <span>Audited Hotel Receipt</span>
                </div>
                <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 font-bold">
                  {message.receiptData.status || 'PAID'}
                </span>
              </div>
              
              <div className="text-xs space-y-1">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                  <span>Folio Ref:</span>
                  <span className="font-mono font-bold">{message.receiptData.reference || 'REF-M2-2026'}</span>
                </div>
                <div className="flex justify-between text-zinc-600 dark:text-zinc-300">
                  <span>Total Settled:</span>
                  <span className="font-bold text-[#128C7E] dark:text-[#25D366]">
                    ₦{(message.receiptData.amount || 0).toLocaleString()}
                  </span>
                </div>
              </div>

              {onOpenReceiptModal && (
                <button
                  onClick={() => onOpenReceiptModal(message.receiptData)}
                  className="w-full py-1.5 rounded-lg bg-[#128C7E] hover:bg-[#075E54] text-white text-[11px] font-bold shadow transition cursor-pointer"
                >
                  View Official Receipt
                </button>
              )}
            </div>
          )}

          {/* Contact Card */}
          {message.type === 'contact' && message.contactData && (
            <div className="p-3 rounded-xl bg-black/5 dark:bg-black/20 border border-black/10 dark:border-white/10 mb-1 space-y-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-[#128C7E] text-white flex items-center justify-center font-bold">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h5 className="font-bold text-xs">{message.contactData.name}</h5>
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{message.contactData.role} • {message.contactData.branch}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1 border-t border-black/5 dark:border-white/5">
                <button
                  onClick={() => onStartCall?.('voice', message.contactData!.name)}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1 hover:bg-emerald-500/25 transition cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </button>
              </div>
            </div>
          )}

          {/* Call Log Record Badge */}
          {message.type === 'call' && (
            <div className="flex items-center gap-2 py-1 text-xs">
              <div className="p-2 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400">
                {message.callData?.type === 'video' ? <Video className="w-4 h-4" /> : <Phone className="w-4 h-4" />}
              </div>
              <div>
                <p className="font-semibold text-xs">
                  {message.callData?.type === 'video' ? 'WhatsApp Video Call' : 'WhatsApp Voice Call'}
                </p>
                <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
                  {message.callData?.duration ? `Duration: ${message.callData.duration}` : 'Call Ended'}
                </p>
              </div>
            </div>
          )}

          {/* Primary Text Content */}
          {message.content && message.type !== 'call' && (
            <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap select-text">
              {message.content}
            </p>
          )}

          {/* Bottom Timestamp, Star, & WhatsApp Delivery Ticks */}
          <div className="flex items-center justify-end gap-1.5 mt-1 text-[10px] text-zinc-500 dark:text-zinc-400 select-none">
            {message.isStarred && (
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
            )}
            <span>{message.timestamp}</span>
            {isMe && (
              <span 
                className="flex items-center" 
                title={message.read || message.status === 'read' ? "Read" : message.status === 'delivered' ? "Delivered" : "Sent"}
              >
                {message.read || message.status === 'read' ? (
                  <CheckCheck className="w-3.5 h-3.5 text-[#53bdeb]" />
                ) : message.status === 'delivered' ? (
                  <CheckCheck className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <Check className="w-3.5 h-3.5 text-zinc-400" />
                )}
              </span>
            )}
          </div>
        </div>

        {/* Emoji Reactions Pill below bubble */}
        {message.reactions && Object.keys(message.reactions).length > 0 && (
          <div className={`flex flex-wrap items-center gap-1 mt-1 ${isMe ? 'justify-end mr-1' : 'justify-start ml-1'}`}>
            {Object.entries(message.reactions).map(([emoji, count]) => (
              <button
                key={emoji}
                onClick={() => onReact(message.id, emoji)}
                className="px-2 py-0.5 rounded-full bg-white dark:bg-[#202c33] shadow border border-black/10 dark:border-white/10 text-xs flex items-center gap-1 hover:scale-105 transition cursor-pointer"
              >
                <span>{emoji}</span>
                {Number(count) > 1 && <span className="text-[10px] font-bold text-zinc-600 dark:text-zinc-300">{Number(count)}</span>}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
