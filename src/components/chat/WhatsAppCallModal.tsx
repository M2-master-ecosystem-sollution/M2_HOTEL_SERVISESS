import React, { useState, useEffect } from 'react';
import { 
  PhoneOff, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff, 
  Volume2, 
  VolumeX, 
  RefreshCw, 
  ShieldCheck, 
  Maximize2,
  Minimize2
} from 'lucide-react';
import { soundFX } from '../../utils/soundEffects';

interface WhatsAppCallModalProps {
  isOpen: boolean;
  onClose: () => void;
  contactName: string;
  contactRole: string;
  contactAvatar?: string;
  callType: 'voice' | 'video';
  roomOrBranch?: string;
  onCallEnded?: (duration: string) => void;
}

export const WhatsAppCallModal: React.FC<WhatsAppCallModalProps> = ({
  isOpen,
  onClose,
  contactName,
  contactRole,
  contactAvatar,
  callType: initialCallType,
  roomOrBranch,
  onCallEnded
}) => {
  const [callType, setCallType] = useState<'voice' | 'video'>(initialCallType);
  const [callStatus, setCallStatus] = useState<'calling' | 'ringing' | 'connected'>('calling');
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(initialCallType === 'video');
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isFullScreen, setIsFullScreen] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setCallStatus('calling');
      setSecondsElapsed(0);
      return;
    }

    setCallType(initialCallType);
    setIsVideoEnabled(initialCallType === 'video');
    setCallStatus('calling');
    setSecondsElapsed(0);

    // Tone feedback
    soundFX.playRingingTone();

    const ringTimer = setTimeout(() => {
      setCallStatus('ringing');
      soundFX.playRingingTone();
    }, 1500);

    const connectTimer = setTimeout(() => {
      setCallStatus('connected');
    }, 3200);

    return () => {
      clearTimeout(ringTimer);
      clearTimeout(connectTimer);
    };
  }, [isOpen, initialCallType]);

  // Duration timer
  useEffect(() => {
    let interval: any;
    if (isOpen && callStatus === 'connected') {
      interval = setInterval(() => {
        setSecondsElapsed(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isOpen, callStatus]);

  if (!isOpen) return null;

  const formatDuration = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    const formatted = formatDuration(secondsElapsed);
    if (onCallEnded) {
      onCallEnded(formatted);
    }
    onClose();
  };

  return (
    <div 
      id="whatsapp-call-modal-overlay" 
      className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
    >
      <div 
        id="whatsapp-call-container"
        className={`relative w-full ${isFullScreen ? 'max-w-5xl h-[90vh]' : 'max-w-md h-[580px]'} bg-gradient-to-b from-[#111b21] via-[#0b141a] to-[#070b0e] text-white rounded-3xl overflow-hidden shadow-2xl border border-white/10 flex flex-col justify-between transition-all duration-300`}
      >
        {/* Top Header Bar */}
        <div className="pt-6 px-6 pb-2 flex items-center justify-between z-20">
          <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium bg-emerald-950/60 px-3 py-1 rounded-full border border-emerald-500/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>End-to-End Encrypted</span>
          </div>

          <button 
            onClick={() => setIsFullScreen(!isFullScreen)}
            className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
            title="Toggle Size"
          >
            {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Video Mode Simulated Feeds or Voice Avatar Center */}
        {callType === 'video' && isVideoEnabled ? (
          <div className="absolute inset-0 z-0">
            {/* Simulated Remote Video Stream */}
            <img 
              src={contactAvatar || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&q=80"}
              alt="Remote Video"
              className="w-full h-full object-cover brightness-90 filter"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40" />

            {/* Picture in Picture Self Video */}
            <div className="absolute top-16 right-4 w-28 h-40 bg-zinc-900 rounded-2xl overflow-hidden border-2 border-emerald-500/70 shadow-xl z-20">
              <img 
                src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80" 
                alt="Self Preview"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-1 left-2 text-[10px] bg-black/60 px-1.5 py-0.5 rounded text-zinc-200">
                You
              </div>
            </div>
          </div>
        ) : null}

        {/* Center Content */}
        <div className="relative z-10 flex flex-col items-center justify-center my-auto text-center px-6">
          {/* Avatar (visible in voice mode or when video off) */}
          {(!isVideoEnabled || callType === 'voice') && (
            <div className="relative mb-6">
              <div className={`w-28 h-28 rounded-full overflow-hidden border-4 border-emerald-500/60 shadow-2xl p-1 bg-zinc-800 ${callStatus !== 'connected' ? 'animate-pulse' : ''}`}>
                <img 
                  src={contactAvatar || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80"} 
                  alt={contactName}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="absolute -bottom-1 -right-1 bg-emerald-500 text-white p-1.5 rounded-full ring-4 ring-[#111b21]">
                {callType === 'video' ? <Video className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </div>
            </div>
          )}

          <h3 className="text-2xl font-bold text-white tracking-wide">{contactName}</h3>
          
          <p className="text-sm text-emerald-400/90 font-medium mt-1">
            {roomOrBranch || contactRole}
          </p>

          {/* Call Status Badge */}
          <div className="mt-3 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-sm font-medium text-zinc-200 inline-flex items-center gap-2">
            {callStatus === 'calling' && (
              <>
                <span className="w-2 h-2 rounded-full bg-yellow-400 animate-ping" />
                <span>Calling WhatsApp...</span>
              </>
            )}
            {callStatus === 'ringing' && (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span>Ringing...</span>
              </>
            )}
            {callStatus === 'connected' && (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-mono text-emerald-300 font-semibold">{formatDuration(secondsElapsed)}</span>
              </>
            )}
          </div>
        </div>

        {/* Bottom Call Controls */}
        <div className="relative z-10 p-6 pb-8 bg-gradient-to-t from-black/90 to-transparent">
          <div className="flex items-center justify-center gap-4 max-w-sm mx-auto">
            {/* Mute Mic */}
            <button 
              id="whatsapp-call-mute-btn"
              onClick={() => setIsMuted(!isMuted)}
              className={`p-3.5 rounded-full transition-all ${isMuted ? 'bg-red-500/80 text-white' : 'bg-white/15 hover:bg-white/25 text-white'}`}
              title={isMuted ? "Unmute Mic" : "Mute Mic"}
            >
              {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            {/* Video Toggle */}
            <button 
              id="whatsapp-call-video-toggle-btn"
              onClick={() => {
                const next = !isVideoEnabled;
                setIsVideoEnabled(next);
                setCallType(next ? 'video' : 'voice');
              }}
              className={`p-3.5 rounded-full transition-all ${!isVideoEnabled ? 'bg-zinc-700 text-zinc-300' : 'bg-emerald-600 text-white'}`}
              title={isVideoEnabled ? "Turn off video" : "Turn on video"}
            >
              {isVideoEnabled ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
            </button>

            {/* Speaker Toggle */}
            <button 
              id="whatsapp-call-speaker-btn"
              onClick={() => setIsSpeakerOn(!isSpeakerOn)}
              className={`p-3.5 rounded-full transition-all ${!isSpeakerOn ? 'bg-zinc-700 text-zinc-300' : 'bg-white/15 hover:bg-white/25 text-white'}`}
              title={isSpeakerOn ? "Speaker Off" : "Speaker On"}
            >
              {isSpeakerOn ? <Volume2 className="w-6 h-6" /> : <VolumeX className="w-6 h-6" />}
            </button>

            {/* Flip Camera */}
            {callType === 'video' && isVideoEnabled && (
              <button 
                id="whatsapp-call-flip-cam-btn"
                onClick={() => {}}
                className="p-3.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-all"
                title="Switch Camera"
              >
                <RefreshCw className="w-6 h-6" />
              </button>
            )}

            {/* End Call Button */}
            <button 
              id="whatsapp-call-end-btn"
              onClick={handleEndCall}
              className="p-4 rounded-full bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-600/40 hover:scale-105 transition-all"
              title="End Call"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
