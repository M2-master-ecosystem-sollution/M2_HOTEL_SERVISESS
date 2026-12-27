import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, RotateCw, Play, Pause, ZoomIn, ZoomOut, 
  Sparkles, Compass, MapPin, Eye, CheckCircle2, BedDouble 
} from 'lucide-react';
import { Room } from '../../types';

interface Tour360ViewerModalProps {
  room: Room | null;
  onClose: () => void;
  onBookRoom?: (room: Room) => void;
}

export const Tour360ViewerModal: React.FC<Tour360ViewerModalProps> = ({ room, onClose, onBookRoom }) => {
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [rotationDegree, setRotationDegree] = useState<number>(0);
  const [pitchDegree, setPitchDegree] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStartX, setDragStartX] = useState<number>(0);
  const [dragStartY, setDragStartY] = useState<number>(0);
  const [zoomLevel, setZoomLevel] = useState<number>(1);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Auto-rotation animation loop
  React.useEffect(() => {
    let interval: any;
    if (isRotating && !isDragging) {
      interval = setInterval(() => {
        setRotationDegree((prev) => (prev + 0.4) % 360);
      }, 30);
    }
    return () => clearInterval(interval);
  }, [isRotating, isDragging]);

  if (!room) return null;

  const panoramaImage = room.tour360Url || room.coverImage || room.images[0] || 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1600&q=80';

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStartX(e.clientX);
    setDragStartY(e.clientY);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const deltaX = e.clientX - dragStartX;
    const deltaY = e.clientY - dragStartY;
    setRotationDegree((prev) => (prev - deltaX * 0.3 + 360) % 360);
    setPitchDegree((prev) => Math.max(-40, Math.min(40, prev - deltaY * 0.2)));
    setDragStartX(e.clientX);
    setDragStartY(e.clientY);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Preset Hotspots for Virtual Tour
  const hotspots = [
    {
      id: 'hs-1',
      title: 'Luxury King Bed',
      desc: 'Pillowtop mattress with 1000-thread Egyptian cotton linens.',
      x: 30,
      y: 45
    },
    {
      id: 'hs-2',
      title: 'Panoramic Ocean Balcony',
      desc: 'Private teak terrace with lounge chairs overlooking the bay.',
      x: 70,
      y: 35
    },
    {
      id: 'hs-3',
      title: 'Italian Marble Jacuzzi',
      desc: 'Therapeutic hydro-massage spa bath with ambient LED lighting.',
      x: 50,
      y: 65
    }
  ];

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-2xl overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div 
          initial={{ opacity: 0, scale: 0.92, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.92, y: 20 }}
          className="relative w-full max-w-6xl max-h-[90vh] h-[85vh] bg-[#0d0318] border border-purple-500/30 rounded-3xl overflow-hidden flex flex-col shadow-2xl text-white select-none my-auto"
        >
          {/* Header Bar */}
          <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-purple-500/20 bg-black/40 backdrop-blur-md z-20 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30 flex-shrink-0">
                <Compass className="w-5 h-5 text-white animate-spin" style={{ animationDuration: '12s' }} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-sm sm:text-base text-white truncate">{room.type}</h3>
                  <span className="text-[10px] uppercase tracking-widest px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-bold border border-purple-400/30 hidden xs:inline-block">
                    360° Tour
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-white/60 truncate">
                  Room {room.number} • ${room.pricePerNight}/night
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {onBookRoom && (
                <button
                  onClick={() => onBookRoom(room)}
                  className="px-3 sm:px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold shadow-lg shadow-purple-900/40 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <BedDouble className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Book (${room.pricePerNight})</span>
                  <span className="sm:hidden">${room.pricePerNight}</span>
                </button>
              )}
              <button 
                onClick={onClose}
                className="px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/30 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                title="Exit 360 Viewer"
                aria-label="Exit 360 Viewer"
              >
                <X className="w-4 h-4" />
                <span>Exit</span>
              </button>
            </div>
          </div>

          {/* Interactive 360 Stage */}
          <div 
            ref={containerRef}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            className="relative flex-1 w-full h-full overflow-hidden cursor-grab active:cursor-grabbing bg-black flex items-center justify-center"
          >
            {/* 360 Panorama Projection Frame */}
            <div 
              className="absolute inset-0 w-full h-full transition-transform duration-75 ease-out"
              style={{
                backgroundImage: `url(${panoramaImage})`,
                backgroundSize: `${220 * zoomLevel}% ${140 * zoomLevel}%`,
                backgroundPosition: `${(rotationDegree / 360) * 100}% ${50 + pitchDegree}%`,
                backgroundRepeat: 'repeat-x'
              }}
            />

            {/* Ambient Vignette & Grid */}
            <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6)_100%)]" />

            {/* Drag Direction Helper Overlay */}
            <div className="absolute top-6 left-6 z-10 pointer-events-none bg-black/50 backdrop-blur-md px-3.5 py-1.5 rounded-full border border-white/10 text-[11px] text-white/80 flex items-center gap-2">
              <Eye className="w-3.5 h-3.5 text-purple-400" />
              <span>Click & Drag to pan 360° • Yaw: {Math.round(rotationDegree)}°</span>
            </div>

            {/* Hotspot Interactive Markers */}
            {hotspots.map((hs) => {
              // Calculate screen position shift based on rotation
              const shiftedX = (hs.x + (rotationDegree / 360) * 100) % 100;
              return (
                <div
                  key={hs.id}
                  style={{ top: `${hs.y + pitchDegree * 0.2}%`, left: `${shiftedX}%` }}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
                >
                  <button
                    onClick={() => setActiveHotspot(activeHotspot === hs.id ? null : hs.id)}
                    className="relative group p-3 cursor-pointer"
                  >
                    <span className="absolute inset-0 rounded-full bg-purple-500/40 animate-ping" />
                    <div className="w-8 h-8 rounded-full bg-purple-600 border-2 border-white text-white flex items-center justify-center shadow-lg shadow-purple-600/50 hover:scale-125 transition">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </div>
                    {/* Hotspot Popover Tooltip */}
                    {activeHotspot === hs.id && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        className="absolute bottom-12 left-1/2 -translate-x-1/2 w-64 bg-black/90 backdrop-blur-xl border border-purple-500/40 p-3.5 rounded-2xl shadow-2xl text-left pointer-events-auto"
                      >
                        <div className="flex items-center gap-1.5 text-xs font-bold text-purple-300 mb-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {hs.title}
                        </div>
                        <p className="text-[11px] text-white/80 leading-snug">{hs.desc}</p>
                      </motion.div>
                    )}
                  </button>
                </div>
              );
            })}

            {/* Bottom 360 Controls Toolbar */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 bg-black/70 backdrop-blur-2xl border border-white/15 px-5 py-2.5 rounded-2xl shadow-2xl">
              <button
                onClick={() => setIsRotating(!isRotating)}
                className={`p-2.5 rounded-xl border transition flex items-center gap-2 text-xs font-semibold cursor-pointer ${
                  isRotating 
                    ? 'bg-purple-600 border-purple-400 text-white shadow-lg shadow-purple-600/40' 
                    : 'bg-white/10 border-white/10 text-white/80 hover:bg-white/20'
                }`}
                title={isRotating ? 'Pause Auto Rotation' : 'Start Auto Rotation'}
              >
                {isRotating ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span className="hidden sm:inline">{isRotating ? 'Auto Spin On' : 'Auto Spin Paused'}</span>
              </button>
              <div className="h-5 w-[1px] bg-white/20" />
              <button
                onClick={() => setZoomLevel((z) => Math.min(1.8, z + 0.2))}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition border border-white/10 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.2))}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition border border-white/10 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setRotationDegree(0);
                  setPitchDegree(0);
                  setZoomLevel(1);
                }}
                className="p-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition border border-white/10 cursor-pointer"
                title="Reset View Angle"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Footer Details */}
          <div className="px-6 py-3 border-t border-purple-500/20 bg-black/40 backdrop-blur-md flex flex-wrap items-center justify-between gap-4 text-xs text-white/70">
            <div className="flex items-center gap-4">
              <span>Amenities: <strong className="text-white">{room.amenities.slice(0, 3).join(', ')}...</strong></span>
              <span>Capacity: <strong className="text-white">{room.capacity} Guests</strong></span>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-purple-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Verified 360° Spatial Scan</span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
