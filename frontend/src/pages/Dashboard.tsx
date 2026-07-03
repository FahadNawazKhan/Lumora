import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, Plus, Calendar, MapPin, Eye, Play, QrCode, 
  Trash2, LogOut, Loader2, X, Download, LayoutGrid
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';

// Frontend representation of an Event
interface EventData {
  id: string;
  title: string;
  description: string;
  date: string;
  location: string;
  coverImage: string;
  status: 'active' | 'archived' | 'expired' | 'closed';
  visibility: 'public' | 'private' | 'invite-only';
  createdAt: string;
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [events, setEvents] = useState<EventData[]>([]);
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [qrModalEvent, setQrModalEvent] = useState<EventData | null>(null);
  const [qrCodeDataUrl, setQrCodeDataUrl] = useState<string>('');

  // Form states for creating a new event
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private' | 'invite-only'>('public');
  const [formError, setFormError] = useState('');
  const [creating, setCreating] = useState(false);

  // Fetch host events on load
  const fetchEvents = async () => {
    try {
      const res = await api.get('/events');
      setEvents(res.data.events);
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }
    fetchEvents();
  }, [user]);

  // Handler: Create event
  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!title || !date) {
      setFormError('Title and Date are required.');
      return;
    }

    setCreating(true);
    try {
      await api.post('/events', {
        title,
        description,
        date,
        location,
        visibility
      });
      // Reset form
      setTitle('');
      setDescription('');
      setDate('');
      setLocation('');
      setVisibility('public');
      setCreateModalOpen(false);
      // Refresh list
      fetchEvents();
    } catch (err: any) {
      setFormError(err.response?.data?.error || 'Failed to create event.');
    } finally {
      setCreating(false);
    }
  };

  // Handler: Delete event
  const handleDeleteEvent = async (eventId: string) => {
    if (!window.confirm('Are you sure you want to delete this event and all uploaded photos? This action is irreversible.')) {
      return;
    }

    try {
      await api.delete(`/events/${eventId}`);
      setEvents(events.filter(e => e.id !== eventId));
    } catch (err) {
      console.error('Error deleting event:', err);
      alert('Failed to delete event.');
    }
  };

  // Handler: Change Event Status
  const handleStatusChange = async (eventId: string, newStatus: EventData['status']) => {
    try {
      const res = await api.patch(`/events/${eventId}`, { status: newStatus });
      setEvents(events.map(e => e.id === eventId ? { ...e, status: res.data.event.status } : e));
    } catch (err) {
      console.error('Error updating status:', err);
    }
  };

  // Handler: Open QR Modal and fetch data URL from backend
  const handleOpenQrModal = async (event: EventData) => {
    setQrModalEvent(event);
    setQrCodeDataUrl('');
    try {
      const res = await api.get(`/events/${event.id}/qr`);
      setQrCodeDataUrl(res.data.qrCodeDataUrl);
    } catch (err) {
      console.error('Error fetching QR data URL:', err);
    }
  };

  return (
    <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col font-sans">
      {/* Dashboard Top Navbar */}
      <nav className="w-full max-w-7xl mx-auto px-6 py-4 flex items-center justify-between border-b border-gray-800/40">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-600 to-purple-400 flex items-center justify-center">
            <Sparkles className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white font-display">Lumora</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex flex-col text-right">
            <span className="text-sm font-semibold text-white">{user?.name}</span>
            <span className="text-xs text-gray-400 capitalize">{user?.plan} plan</span>
          </div>
          <button 
            onClick={logout}
            className="p-2.5 rounded-xl bg-gray-800/60 hover:bg-red-500/10 hover:text-red-400 transition-all border border-gray-700/50 flex items-center gap-2 text-sm"
          >
            <LogOut className="w-4 h-4" /> <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </nav>

      {/* Main Container */}
      <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-12">
        {/* Header section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-2">
              <LayoutGrid className="w-7 h-7 text-brand-500" /> Host Dashboard
            </h1>
            <p className="text-gray-400 text-sm mt-1">Manage events, download galleries, and generate QR invitation posters.</p>
          </div>
          <button
            onClick={() => setCreateModalOpen(true)}
            className="px-5 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all shadow-lg shadow-brand-600/30 flex items-center justify-center gap-2 active:scale-[0.98]"
          >
            <Plus className="w-5 h-5" /> Create New Event
          </button>
        </div>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-80 rounded-3xl bg-gray-800/20 border border-gray-800/40 animate-pulse-slow" />
            ))}
          </div>
        ) : events.length === 0 ? (
          // Empty State
          <div className="p-16 rounded-3xl border border-dashed border-gray-800 text-center flex flex-col items-center max-w-2xl mx-auto mt-12 bg-gray-800/5">
            <div className="w-16 h-16 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mb-6">
              <Sparkles className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">No Events Found</h2>
            <p className="text-gray-400 text-sm max-w-md mb-8">
              Click the button below to create your first event, generate a QR sharing code, and start streaming guest photos instantly.
            </p>
            <button
              onClick={() => setCreateModalOpen(true)}
              className="px-6 py-3.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all shadow-lg"
            >
              Get Started
            </button>
          </div>
        ) : (
          // Grid List of Events
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {events.map((event) => (
              <motion.div
                key={event.id}
                layout
                className="rounded-3xl glass-card overflow-hidden shadow-xl flex flex-col justify-between group transition-all duration-300 hover:shadow-brand-500/5 hover:border-gray-700/60"
              >
                {/* Image header */}
                <div className="relative h-44 w-full overflow-hidden bg-gray-900">
                  <img 
                    src={event.coverImage} 
                    alt={event.title}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  {/* Status overlay badge */}
                  <span className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                    event.status === 'active' ? 'bg-green-500/25 border border-green-500/40 text-green-300' :
                    event.status === 'closed' ? 'bg-red-500/25 border border-red-500/40 text-red-300' :
                    'bg-gray-700/50 border border-gray-600/50 text-gray-300'
                  }`}>
                    {event.status}
                  </span>

                  {/* Visibility badge */}
                  <span className="absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-semibold capitalize bg-dark-900/80 text-gray-300 border border-white/5">
                    {event.visibility}
                  </span>
                </div>

                {/* Details body */}
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white mb-2 tracking-tight group-hover:text-brand-400 transition-colors">
                      {event.title}
                    </h3>
                    <p className="text-gray-400 text-xs line-clamp-2 mb-4 leading-relaxed">
                      {event.description || 'No description provided.'}
                    </p>

                    <div className="space-y-2 text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-gray-500" />
                        <span>{new Date(event.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-gray-500" />
                        <span className="truncate">{event.location || 'Virtual / Online'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Actions Section */}
                  <div className="mt-6 pt-6 border-t border-gray-800/60 grid grid-cols-3 gap-2">
                    <Link 
                      to={`/gallery/${event.id}`}
                      className="py-2.5 rounded-xl bg-gray-800/80 hover:bg-gray-700 font-medium text-xs text-center flex flex-col items-center justify-center gap-1 border border-gray-700/30 transition-all"
                    >
                      <Eye className="w-4 h-4 text-brand-400" />
                      <span>Live Gallery</span>
                    </Link>
                    <Link 
                      to={`/gallery/${event.id}/slideshow`}
                      className="py-2.5 rounded-xl bg-gray-800/80 hover:bg-gray-700 font-medium text-xs text-center flex flex-col items-center justify-center gap-1 border border-gray-700/30 transition-all"
                    >
                      <Play className="w-4 h-4 text-green-400 animate-pulse" />
                      <span>Slideshow</span>
                    </Link>
                    <button 
                      onClick={() => handleOpenQrModal(event)}
                      className="py-2.5 rounded-xl bg-gray-800/80 hover:bg-gray-700 font-medium text-xs text-center flex flex-col items-center justify-center gap-1 border border-gray-700/30 transition-all"
                    >
                      <QrCode className="w-4 h-4 text-purple-400" />
                      <span>QR Code</span>
                    </button>
                  </div>

                  {/* Bottom configuration controllers */}
                  <div className="mt-4 flex items-center justify-between gap-4 pt-3 text-xs">
                    <select
                      value={event.status}
                      onChange={(e) => handleStatusChange(event.id, e.target.value as EventData['status'])}
                      className="bg-dark-800 border border-gray-700 text-gray-300 py-1 px-2 rounded-lg focus:outline-none focus:border-brand-500"
                    >
                      <option value="active">Active</option>
                      <option value="closed">Closed</option>
                      <option value="archived">Archived</option>
                    </select>

                    <button
                      onClick={() => handleDeleteEvent(event.id)}
                      className="p-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all"
                      title="Delete Event"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* CREATE EVENT MODAL */}
      <AnimatePresence>
        {createModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg p-8 rounded-3xl glass-card relative shadow-2xl border border-gray-800"
            >
              <button 
                onClick={() => setCreateModalOpen(false)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-2xl font-bold text-white mb-2 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-brand-500" /> Create Event
              </h2>
              <p className="text-gray-400 text-xs mb-6">Setup event metrics and details for guest uploads.</p>

              {formError && (
                <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm flex items-center gap-2">
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleCreateEvent} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Event Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="E.g., John & Jane Wedding Celebration"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short message or description for guest uploads..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                      Date *
                    </label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                      Location
                    </label>
                    <input
                      type="text"
                      placeholder="E.g., Grand Ballroom, Palace Hotel"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 block">
                    Visibility Mode
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                      <input 
                        type="radio" 
                        name="visibility" 
                        value="public"
                        checked={visibility === 'public'}
                        onChange={() => setVisibility('public')}
                        className="text-brand-500 focus:ring-0" 
                      />
                      <span>Public</span>
                    </label>
                    <label className="flex items-center gap-2 text-sm text-gray-300 cursor-pointer">
                      <input 
                        type="radio" 
                        name="visibility" 
                        value="private"
                        checked={visibility === 'private'}
                        onChange={() => setVisibility('private')}
                        className="text-brand-500 focus:ring-0" 
                      />
                      <span>Private</span>
                    </label>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="w-full py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-brand-600/50 text-white font-semibold text-sm transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  {creating ? 'Creating...' : 'Create Event'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* QR CODE VIEWER / EXPORT MODAL */}
      <AnimatePresence>
        {qrModalEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-dark-900/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md p-8 rounded-3xl glass-card relative shadow-2xl border border-gray-800 text-center"
            >
              <button 
                onClick={() => setQrModalEvent(null)}
                className="absolute top-6 right-6 text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              <h2 className="text-xl font-bold text-white mb-2 truncate">
                QR Invitation: {qrModalEvent.title}
              </h2>
              <p className="text-gray-400 text-xs mb-6">Guests scan this code to upload photos instantly.</p>

              {/* QR Image holder */}
              <div className="w-64 h-64 mx-auto bg-gray-900 rounded-3xl border border-gray-800 p-4 flex items-center justify-center mb-6 shadow-inner relative">
                {qrCodeDataUrl ? (
                  <img 
                    src={qrCodeDataUrl} 
                    alt="Event QR code" 
                    className="w-full h-full rounded-2xl"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                    <span className="text-xs text-gray-500">Generating QR...</span>
                  </div>
                )}
              </div>

              {/* QR Code Downloads */}
              <div className="space-y-3">
                <a
                  href={`${api.defaults.baseURL}/events/${qrModalEvent.id}/qr?format=download`}
                  download
                  className="w-full py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 shadow-lg"
                >
                  <Download className="w-4 h-4" /> Download PNG
                </a>
                <a
                  href={`${api.defaults.baseURL}/events/${qrModalEvent.id}/qr?format=svg`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold text-sm transition-all border border-gray-700/40 flex items-center justify-center gap-2"
                >
                  <Eye className="w-4 h-4" /> Export Vector SVG
                </a>
              </div>

              {/* Upload web link copy */}
              <div className="mt-6 text-left">
                <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider block mb-1">
                  Upload Portal Link
                </span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={`${window.location.origin}/events/${qrModalEvent.id}/upload`}
                    className="w-full bg-dark-800 border border-gray-700/60 rounded-lg py-1.5 px-3 text-xs text-gray-400 select-all"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
