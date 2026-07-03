import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, Pause, Maximize, Minimize, ArrowLeft, Loader2, 
  AlertCircle, Sparkles, User
} from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { api } from '../services/api';

interface PhotoData {
  id: string;
  url: string;
  guestName: string;
  message?: string;
  uploadedAt: string;
}

export default function SlideshowMode() {
  const { eventId } = useParams<{ eventId: string }>();
  const { socket, joinRoom } = useSocket();

  const [event, setEvent] = useState<any>(null);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Slideshow play rotation states
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  
  // Custom interrupt states (displays newly uploaded photo for 8s immediately)
  const [newPhotoAlert, setNewPhotoAlert] = useState<PhotoData | null>(null);

  // Full screen configuration states
  const [isFullscreen, setIsFullscreen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fetch initial event detail and photos
  useEffect(() => {
    async function loadData() {
      try {
        const [eventRes, photosRes] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/events/${eventId}/photos`)
        ]);
        setEvent(eventRes.data.event);
        setPhotos(photosRes.data.photos);
      } catch (err: any) {
        console.error('Error fetching slideshow data:', err);
        setError(err.response?.data?.error || 'Failed to initialize slideshow.');
      } finally {
        setLoading(false);
      }
    }
    if (eventId) {
      loadData();
      joinRoom(eventId);
    }
  }, [eventId, socket]);

  // Handle WebSocket updates
  useEffect(() => {
    if (!socket) return;

    // Listen for new photo uploads
    socket.on('photo:created', (newPhoto: PhotoData) => {
      console.log('Slideshow received new photo:', newPhoto.id);
      
      // Add photo to our active array
      setPhotos(prev => {
        if (prev.some(p => p.id === newPhoto.id)) return prev;
        return [newPhoto, ...prev]; // Prepend so it stands in front
      });

      // Pause regular timer rotation and show this photo immediately on the screen
      setNewPhotoAlert(newPhoto);
    });

    // Handle deletions
    socket.on('photo:deleted', (data: { id: string }) => {
      setPhotos(prev => prev.filter(p => p.id !== data.id));
      setCurrentIndex(0);
    });

    return () => {
      socket.off('photo:created');
      socket.off('photo:deleted');
    };
  }, [socket]);

  // Timer loop for auto rotating slides
  useEffect(() => {
    if (!isPlaying || photos.length <= 1 || newPhotoAlert !== null) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex === photos.length - 1 ? 0 : prevIndex + 1));
    }, 5000); // Rotates every 5 seconds

    return () => clearInterval(interval);
  }, [isPlaying, photos.length, newPhotoAlert]);

  // Alert interruption duration timer
  useEffect(() => {
    if (newPhotoAlert === null) return;

    // Display the new upload on screen for 8 seconds, then hide and return to normal loop
    const timer = setTimeout(() => {
      setNewPhotoAlert(null);
      setCurrentIndex(0); // Reset index to show the newly added photo in standard rotation
    }, 8000);

    return () => clearTimeout(timer);
  }, [newPhotoAlert]);

  // Action: Toggle full screen
  const toggleFullscreen = () => {
    if (!containerRef.current) return;

    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(err => console.error('Fullscreen request rejected:', err));
    } else {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false));
    }
  };

  // Fullscreen escape key change listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin mb-2" />
        <span className="text-sm text-gray-400">Loading projector stream...</span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Slideshow Unavailable</h2>
        <p className="text-gray-400 text-sm max-w-sm mb-6">{error || 'Event could not be found.'}</p>
        <Link to="/" className="px-5 py-2.5 bg-gray-800 rounded-xl text-sm font-medium border border-gray-700/50">
          Go Back Home
        </Link>
      </div>
    );
  }

  // Determine active slide data
  const hasPhotos = photos.length > 0;
  const currentPhoto = newPhotoAlert || (hasPhotos ? photos[currentIndex] : null);

  return (
    <div 
      ref={containerRef}
      className="w-full h-screen bg-black text-gray-100 flex flex-col justify-between overflow-hidden relative select-none"
    >
      {/* Control Overlay Bar (Hides in fullscreen or fades out, visible here) */}
      <div className="absolute top-0 inset-x-0 p-6 bg-gradient-to-b from-black/80 to-transparent flex items-center justify-between z-20 transition-opacity duration-300 hover:opacity-100 opacity-60">
        <div className="flex items-center gap-4">
          <Link 
            to={`/gallery/${eventId}`}
            className="p-2.5 rounded-xl bg-gray-900/80 border border-gray-800 text-gray-300 hover:text-white transition-all"
            title="Exit Slideshow"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-sm font-bold text-white uppercase tracking-wider">{event.title}</h1>
            <span className="text-[10px] text-gray-400 font-semibold tracking-wider">Projector Slideshow Mode</span>
          </div>
        </div>

        {/* Action button toggles */}
        <div className="flex items-center gap-2">
          {hasPhotos && (
            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-2.5 rounded-xl bg-gray-900/80 border border-gray-800 text-gray-300 hover:text-white transition-all"
              title={isPlaying ? 'Pause auto rotation' : 'Play auto rotation'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
          )}
          <button
            onClick={toggleFullscreen}
            className="p-2.5 rounded-xl bg-gray-900/80 border border-gray-800 text-gray-300 hover:text-white transition-all"
            title={isFullscreen ? 'Exit Full Screen' : 'Enter Full Screen'}
          >
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Main Slide Viewer */}
      <div className="flex-1 w-full h-full flex items-center justify-center relative bg-black">
        <AnimatePresence mode="wait">
          {!hasPhotos ? (
            /* Empty State */
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center p-8 z-10"
            >
              <div className="w-20 h-20 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center mb-6 mx-auto border border-brand-500/20 animate-pulse">
                <Sparkles className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-extrabold text-white mb-2">Awaiting Guest Uploads</h2>
              <p className="text-gray-400 text-sm max-w-sm mx-auto leading-relaxed">
                Connect your device, scan the event QR code, and send photos. Uploads will appear here in real time instantly!
              </p>
            </motion.div>
          ) : (
            /* Image Slide display */
            currentPhoto && (
              <motion.div
                key={currentPhoto.id}
                initial={{ x: 400, opacity: 0 }} // Slide from the right side as requested by the user
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -400, opacity: 0 }}
                transition={{ type: 'spring', damping: 26, stiffness: 170 }}
                className="absolute inset-0 flex items-center justify-center p-4 md:p-8"
              >
                {/* Dark glow backing */}
                <div 
                  className="absolute inset-0 bg-cover bg-center blur-[80px] opacity-25 scale-105 pointer-events-none"
                  style={{ backgroundImage: `url(${currentPhoto.url})` }}
                />

                {/* Displaying Image */}
                <img 
                  src={currentPhoto.url} 
                  alt={`Shared by ${currentPhoto.guestName}`}
                  className="max-w-full max-h-[85vh] object-contain rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] border border-gray-800/40 relative z-10"
                />

                {/* Newly uploaded alert badge overlay */}
                {newPhotoAlert && (
                  <motion.div 
                    initial={{ scale: 0.8, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="absolute top-24 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-brand-500 text-white font-bold text-xs uppercase tracking-widest shadow-2xl flex items-center gap-2 z-20 border border-brand-400"
                  >
                    <Sparkles className="w-4.5 h-4.5 text-white animate-spin" /> New Upload!
                  </motion.div>
                )}

                {/* Metadata overlay text box */}
                <div className="absolute bottom-10 inset-x-6 max-w-xl mx-auto p-5 rounded-2xl glass-card border border-white/5 shadow-2xl flex items-center gap-4 z-20">
                  <div className="w-10 h-10 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-sm font-bold text-white block">
                      {currentPhoto.guestName}
                    </span>
                    {currentPhoto.message && (
                      <p className="text-xs text-gray-300 italic leading-relaxed truncate mt-0.5">
                        "{currentPhoto.message}"
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            )
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
