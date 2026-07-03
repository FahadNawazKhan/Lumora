import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Calendar, Heart, Trash2, ArrowLeft, Loader2,
  ChevronLeft, ChevronRight, X, User, MessageCircle, AlertCircle, Play
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { api } from '../services/api';

// Frontend representation of Photo
interface PhotoData {
  id: string;
  eventId: string;
  guestName: string;
  message?: string;
  url: string;
  thumbnail: string;
  size: number;
  uploadedAt: string;
  likes: number;
  favorites: boolean;
}

export default function LiveGallery() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const { socket, joinRoom } = useSocket();

  const [event, setEvent] = useState<any>(null);
  const [photos, setPhotos] = useState<PhotoData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Sort states: 'newest' | 'oldest' | 'favorites'
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'favorites'>('newest');

  // Lightbox modal index states
  const [activePhotoIndex, setActivePhotoIndex] = useState<number | null>(null);

  // Fetch event details and existing photos
  useEffect(() => {
    async function loadGalleryData() {
      try {
        const [eventRes, photosRes] = await Promise.all([
          api.get(`/events/${eventId}`),
          api.get(`/events/${eventId}/photos`)
        ]);
        setEvent(eventRes.data.event);
        setPhotos(photosRes.data.photos);
      } catch (err: any) {
        console.error('Error loading gallery details:', err);
        setError(err.response?.data?.error || 'Failed to load gallery.');
      } finally {
        setLoading(false);
      }
    }

    if (eventId) {
      loadGalleryData();
      joinRoom(eventId); // Join the socket room for real-time streaming
    }
  }, [eventId, socket]);

  // Handle real-time WebSockets synchronization
  useEffect(() => {
    if (!socket) return;

    // Listen: Photo created
    socket.on('photo:created', (newPhoto: PhotoData) => {
      console.log('Received WebSocket photo:created:', newPhoto.id);
      setPhotos(prev => {
        // Prevent duplicate insertion
        if (prev.some(p => p.id === newPhoto.id)) return prev;
        return [newPhoto, ...prev];
      });
    });

    // Listen: Photo updated (e.g., liked / favorited)
    socket.on('photo:updated', (updatedPhoto: PhotoData) => {
      console.log('Received WebSocket photo:updated:', updatedPhoto.id);
      setPhotos(prev => prev.map(p => p.id === updatedPhoto.id ? updatedPhoto : p));
    });

    // Listen: Photo deleted
    socket.on('photo:deleted', (data: { id: string }) => {
      console.log('Received WebSocket photo:deleted:', data.id);
      setPhotos(prev => prev.filter(p => p.id !== data.id));
      setActivePhotoIndex(currIndex => {
        if (currIndex === null) return null;
        return null; // Close lightbox if currently open to prevent render crashes
      });
    });

    return () => {
      socket.off('photo:created');
      socket.off('photo:updated');
      socket.off('photo:deleted');
    };
  }, [socket]);

  // Handler: Delete photo (Host only)
  const handleDeletePhoto = async (e: React.MouseEvent, photoId: string) => {
    e.stopPropagation(); // Avoid triggering lightbox click
    if (!window.confirm('Delete this photo permanently?')) return;

    try {
      await api.delete(`/photos/${photoId}`);
      // State is updated automatically when WebSocket receives deletion broadcast
    } catch (err) {
      console.error('Error deleting photo:', err);
      alert('Failed to delete photo.');
    }
  };

  // Handler: Toggle favorite state (Host only)
  const handleToggleFavorite = async (e: React.MouseEvent, photoId: string) => {
    e.stopPropagation();
    try {
      await api.patch(`/photos/${photoId}/favorite`);
      // State is updated automatically when WebSocket receives update broadcast
    } catch (err) {
      console.error('Error toggling favorite:', err);
    }
  };

  // Action: Move lightbox index forward / backward
  const handlePrevPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activePhotoIndex === null) return;
    setActivePhotoIndex(prev => (prev === null ? null : (prev === 0 ? sortedPhotos.length - 1 : prev - 1)));
  };

  const handleNextPhoto = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activePhotoIndex === null) return;
    setActivePhotoIndex(prev => (prev === null ? null : (prev === sortedPhotos.length - 1 ? 0 : prev + 1)));
  };

  // Sort photos according to selected state
  const sortedPhotos = [...photos].sort((a, b) => {
    if (sortBy === 'favorites') {
      if (a.favorites && !b.favorites) return -1;
      if (!a.favorites && b.favorites) return 1;
      return new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime();
    }
    const timeA = new Date(a.uploadedAt).getTime();
    const timeB = new Date(b.uploadedAt).getTime();
    return sortBy === 'newest' ? timeB - timeA : timeA - timeB;
  });

  const isHost = user && event && user.id === event.ownerId;

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin mb-2" />
        <span className="text-sm text-gray-400">Loading gallery stream...</span>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center px-6 text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Gallery Unavailable</h2>
        <p className="text-gray-400 text-sm max-w-sm mb-6">{error || 'Event could not be found.'}</p>
        <Link to="/" className="px-5 py-2.5 bg-gray-800 rounded-xl text-sm font-medium border border-gray-700/50">
          Go Back Home
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col font-sans">
      {/* Top sticky navbar */}
      <nav className="sticky top-0 z-30 w-full glass-card border-b border-gray-800/60 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            to={isHost ? '/dashboard' : '/'} 
            className="p-2 rounded-xl bg-gray-800/40 hover:bg-gray-800 border border-gray-700/40 text-gray-300 transition-all"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-white truncate max-w-[200px] sm:max-w-xs">{event.title}</h1>
            <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-0.5">
              <Calendar className="w-3 h-3" />
              <span>{new Date(event.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
            </div>
          </div>
        </div>

        {/* Header navigation links */}
        <div className="flex items-center gap-3">
          <Link
            to={`/gallery/${eventId}/slideshow`}
            className="px-4 py-2 rounded-xl bg-gray-800/80 hover:bg-gray-700 border border-gray-700/40 text-gray-300 font-semibold text-xs flex items-center gap-1.5 transition-all"
          >
            <Play className="w-3.5 h-3.5 text-green-400 animate-pulse" /> <span className="hidden sm:inline">Slideshow Mode</span>
          </Link>
          <Link 
            to={`/events/${eventId}/upload`}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs transition-all shadow-lg shadow-brand-500/20"
          >
            Upload Photos
          </Link>
        </div>
      </nav>

      {/* Main body */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-8">
        {/* Controls and sort row */}
        <div className="flex items-center justify-between mb-8 pb-4 border-b border-gray-800/35">
          <span className="text-sm font-semibold text-gray-400">
            {photos.length} {photos.length === 1 ? 'Memory' : 'Memories'} Shared
          </span>

          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-dark-800 border border-gray-700 text-gray-300 text-xs py-2 px-3 rounded-xl focus:outline-none focus:border-brand-500 cursor-pointer"
            >
              <option value="newest">Newest Uploads</option>
              <option value="oldest">Oldest Uploads</option>
              <option value="favorites">Pinned/Favorites</option>
            </select>
          </div>
        </div>

        {/* MASONRY PHOTO GRID */}
        {sortedPhotos.length === 0 ? (
          <div className="py-24 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-brand-500/5 text-brand-500 flex items-center justify-center mb-6 mx-auto border border-brand-500/10">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">No Memories Shared Yet</h2>
            <p className="text-gray-400 text-sm mb-6">
              Be the first to share a memory! Scan the QR code, select your photos, and stream them live.
            </p>
            <Link 
              to={`/events/${eventId}/upload`}
              className="px-5 py-2.5 bg-brand-600 hover:bg-brand-700 rounded-xl text-xs font-semibold text-white shadow-lg shadow-brand-500/20"
            >
              Upload Initial Photo
            </Link>
          </div>
        ) : (
          /* Performant CSS columns layout mimicking masonry */
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
            {sortedPhotos.map((photo, index) => (
              <motion.div
                key={photo.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                onClick={() => setActivePhotoIndex(index)}
                className="break-inside-avoid relative rounded-3xl overflow-hidden glass-card cursor-pointer group shadow-lg border border-gray-800/40 hover:border-brand-500/20 transition-all duration-300 hover:scale-[1.01]"
              >
                {/* Image thumb */}
                <img 
                  src={photo.thumbnail} 
                  alt={`Shared by ${photo.guestName}`}
                  className="w-full h-auto object-cover max-h-[500px]"
                />

                {/* Favorite badge indicator */}
                {photo.favorites && (
                  <span className="absolute top-4 right-4 p-1.5 rounded-full bg-brand-500/80 backdrop-blur-sm text-white">
                    <Heart className="w-3.5 h-3.5 fill-white" />
                  </span>
                )}

                {/* Metadata overlay on hover */}
                <div className="absolute inset-0 bg-gradient-to-t from-dark-900 via-dark-900/40 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-between p-4">
                  {/* Top: Admin deletion/favoriting */}
                  <div className="flex justify-end gap-2">
                    {isHost && (
                      <>
                        <button
                          onClick={(e) => handleToggleFavorite(e, photo.id)}
                          className={`p-2 rounded-lg backdrop-blur-md transition-all border ${
                            photo.favorites 
                              ? 'bg-brand-500 border-brand-500 text-white' 
                              : 'bg-dark-900/60 border-white/10 text-gray-300 hover:text-white hover:bg-brand-500'
                          }`}
                          title="Pin/Favorite Photo"
                        >
                          <Heart className={`w-3.5 h-3.5 ${photo.favorites ? 'fill-white' : ''}`} />
                        </button>
                        <button
                          onClick={(e) => handleDeletePhoto(e, photo.id)}
                          className="p-2 rounded-lg bg-dark-900/60 border border-white/10 text-gray-300 hover:text-red-400 hover:bg-red-500/10 transition-all"
                          title="Delete Photo"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>

                  {/* Bottom: Guest details */}
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-white block truncate">
                      {photo.guestName}
                    </span>
                    {photo.message && (
                      <p className="text-[10px] text-gray-300 line-clamp-1 leading-normal italic">
                        "{photo.message}"
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* FULLSCREEN LIGHTBOX ZOOM MODAL */}
      <AnimatePresence>
        {activePhotoIndex !== null && (
          <div 
            className="fixed inset-0 z-50 bg-dark-900/95 backdrop-blur-md flex items-center justify-center"
            onClick={() => setActivePhotoIndex(null)}
          >
            {/* Close Button */}
            <button 
              onClick={() => setActivePhotoIndex(null)}
              className="absolute top-6 right-6 p-2 rounded-full bg-gray-800 text-gray-300 hover:text-white z-50 border border-gray-700/40"
            >
              <X className="w-6 h-6" />
            </button>

            {/* Left controller */}
            <button
              onClick={handlePrevPhoto}
              className="absolute left-4 sm:left-8 p-3 rounded-full bg-gray-800/60 hover:bg-gray-800 text-white z-50 border border-gray-700/40"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            {/* Main display container */}
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()} // Don't close when clicking inside card
              className="w-full max-w-4xl max-h-[85vh] flex flex-col md:flex-row px-4 md:px-8 gap-6 z-40 items-center justify-center"
            >
              {/* Photo Image wrapper */}
              <div className="flex-1 flex justify-center items-center max-h-[60vh] md:max-h-[80vh] overflow-hidden bg-black/35 rounded-3xl border border-gray-800/40">
                <img 
                  src={sortedPhotos[activePhotoIndex].url} 
                  alt="Gallery zoom" 
                  className="max-w-full max-h-full object-contain rounded-2xl"
                />
              </div>

              {/* Information Sidebar Card */}
              <div className="w-full md:w-80 p-6 rounded-3xl glass-card flex flex-col gap-4 border border-gray-800/40">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-brand-500/10 text-brand-500 flex items-center justify-center shrink-0">
                    <User className="w-4.5 h-4.5" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-bold text-white block truncate">
                      {sortedPhotos[activePhotoIndex].guestName}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {new Date(sortedPhotos[activePhotoIndex].uploadedAt).toLocaleTimeString(undefined, { timeStyle: 'short' })}
                    </span>
                  </div>
                </div>

                {sortedPhotos[activePhotoIndex].message && (
                  <div className="p-4 rounded-2xl bg-dark-900/50 border border-gray-800/40 flex gap-2.5">
                    <MessageCircle className="w-4 h-4 text-brand-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-300 italic leading-relaxed">
                      "{sortedPhotos[activePhotoIndex].message}"
                    </p>
                  </div>
                )}

                {/* Host controls inside lightbox */}
                {isHost && (
                  <div className="flex gap-2 pt-2 border-t border-gray-800/45">
                    <button
                      onClick={(e) => handleToggleFavorite(e, sortedPhotos[activePhotoIndex].id)}
                      className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                        sortedPhotos[activePhotoIndex].favorites 
                          ? 'bg-brand-500 border-brand-500 text-white' 
                          : 'bg-gray-800/60 border-gray-700/40 text-gray-300 hover:text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${sortedPhotos[activePhotoIndex].favorites ? 'fill-white' : ''}`} />
                      <span>{sortedPhotos[activePhotoIndex].favorites ? 'Pinned' : 'Pin/Fav'}</span>
                    </button>
                    <button
                      onClick={(e) => {
                        handleDeletePhoto(e, sortedPhotos[activePhotoIndex].id);
                      }}
                      className="py-2 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right controller */}
            <button
              onClick={handleNextPhoto}
              className="absolute right-4 sm:right-8 p-3 rounded-full bg-gray-800/60 hover:bg-gray-800 text-white z-50 border border-gray-700/40"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
