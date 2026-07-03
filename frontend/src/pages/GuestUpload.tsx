import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  UploadCloud, User, MessageSquare, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, X
} from 'lucide-react';
import { api } from '../services/api';

// Queue item definition
interface QueueItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: 'pending' | 'uploading' | 'success' | 'failed';
  error?: string;
}

export default function GuestUpload() {
  const { id: eventId } = useParams<{ id: string }>();
  
  // Event details state
  const [event, setEvent] = useState<any>(null);
  const [loadingEvent, setLoadingEvent] = useState(true);
  const [eventError, setEventError] = useState('');

  // Guest details state
  const [guestName, setGuestName] = useState('');
  const [message, setMessage] = useState('');

  // Upload queue state
  const [uploadQueue, setUploadQueue] = useState<QueueItem[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Success flow control
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);

  // Fetch event details on load
  useEffect(() => {
    async function fetchEventDetails() {
      try {
        const res = await api.get(`/events/${eventId}`);
        setEvent(res.data.event);
      } catch (err: any) {
        console.error('Error fetching event details:', err);
        setEventError(err.response?.data?.error || 'Failed to fetch event details.');
      } finally {
        setLoadingEvent(false);
      }
    }
    if (eventId) fetchEventDetails();
  }, [eventId]);

  // Handler: Handle file selections (Drag & Drop or Button Click)
  const handleFilesAdded = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const newItems: QueueItem[] = [];
    const maxFiles = 100;
    const currentQueueCount = uploadQueue.length;

    // Check batch capacity limit
    if (currentQueueCount + files.length > maxFiles) {
      alert(`Limit exceeded. You can upload a maximum of ${maxFiles} photos per batch.`);
      return;
    }

    for (let i = 0; i < files.length; i++) {
      const file = files[i];

      // Validate size limit (50MB)
      if (file.size > 50 * 1024 * 1024) {
        alert(`File ${file.name} exceeds the 50MB size limit.`);
        continue;
      }

      // Validate basic format check (Image files)
      if (!file.type.startsWith('image/')) {
        alert(`File ${file.name} is not an image.`);
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      newItems.push({
        id: Math.random().toString(36).substring(7),
        file,
        previewUrl,
        progress: 0,
        status: 'pending'
      });
    }

    setUploadQueue(prev => [...prev, ...newItems]);
  };

  // Drag and drop event handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    handleFilesAdded(e.dataTransfer.files);
  };

  // Handler: Remove item from queue
  const removeQueueItem = (id: string) => {
    setUploadQueue(prev => {
      const item = prev.find(i => i.id === id);
      if (item) URL.revokeObjectURL(item.previewUrl); // Free up browser resource memory
      return prev.filter(i => i.id !== id);
    });
  };

  // Trigger file upload execution loop
  const triggerUploads = async () => {
    // Find all items that are pending or failed to retry
    const pendingItems = uploadQueue.filter(item => item.status === 'pending' || item.status === 'failed');
    if (pendingItems.length === 0) return;

    // Set guest details to local storage so they don't have to re-type on consecutive scans
    localStorage.setItem('lumora_guest_name', guestName);

    // Loop through each photo queue item and execute upload request
    for (const item of pendingItems) {
      await uploadQueueItem(item.id);
    }

    // Check if everything in the queue has finished successfully
    setUploadQueue(currentQueue => {
      const allSuccess = currentQueue.length > 0 && currentQueue.every(i => i.status === 'success');
      if (allSuccess) {
        // Redirect to thank you success screen
        setTimeout(() => setShowSuccessScreen(true), 600);
      }
      return currentQueue;
    });
  };

  // Upload request for single item
  const uploadQueueItem = async (itemId: string) => {
    // Mark item state as uploading in queue list
    setUploadQueue(prev => prev.map(i => i.id === itemId ? { ...i, status: 'uploading', progress: 5 } : i));

    const item = uploadQueue.find(i => i.id === itemId);
    if (!item) return;

    const formData = new FormData();
    formData.append('image', item.file);
    formData.append('guestName', guestName);
    formData.append('message', message);

    try {
      await api.post(`/events/${eventId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (progressEvent) => {
          const total = progressEvent.total || item.file.size;
          const percentage = Math.round((progressEvent.loaded * 100) / total);
          // Don't set full 100% until backend server completes optimization & save
          const cappedPercentage = percentage === 100 ? 95 : percentage;
          setUploadQueue(prev => prev.map(i => i.id === itemId ? { ...i, progress: cappedPercentage } : i));
        }
      });

      // Mark success
      setUploadQueue(prev => prev.map(i => i.id === itemId ? { ...i, status: 'success', progress: 100 } : i));
    } catch (err: any) {
      console.error('File upload error:', err);
      const errMsg = err.response?.data?.error || 'Upload failed.';
      setUploadQueue(prev => prev.map(i => i.id === itemId ? { ...i, status: 'failed', error: errMsg } : i));
    }
  };

  // Load guest name from localStorage on mount if present
  useEffect(() => {
    const savedName = localStorage.getItem('lumora_guest_name');
    if (savedName) setGuestName(savedName);
  }, []);

  // Compute status indicators
  const totalItems = uploadQueue.length;
  const successItems = uploadQueue.filter(i => i.status === 'success').length;
  const uploadingItems = uploadQueue.filter(i => i.status === 'uploading').length;
  const failedItems = uploadQueue.filter(i => i.status === 'failed').length;

  if (loadingEvent) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center">
        <RefreshCw className="w-8 h-8 text-brand-500 animate-spin mb-2" />
        <span className="text-sm text-gray-400">Loading event upload portal...</span>
      </div>
    );
  }

  if (eventError || !event) {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center px-6 text-center">
        <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Failed to Open Portal</h2>
        <p className="text-gray-400 text-sm max-w-sm mb-6">{eventError || 'Invalid or expired event code.'}</p>
        <Link to="/" className="px-5 py-2.5 bg-gray-800 rounded-xl text-sm font-medium border border-gray-700/50">
          Go Back Home
        </Link>
      </div>
    );
  }

  // If event is archived, expired, or closed, block guest uploads
  if (event.status !== 'active') {
    return (
      <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col justify-center items-center px-6 text-center">
        <AlertTriangle className="w-12 h-12 text-yellow-500 mb-4 animate-float" />
        <h2 className="text-2xl font-bold text-white mb-2">Uploads Closed</h2>
        <p className="text-gray-400 text-sm max-w-md mb-6">
          The host of <strong>{event.title}</strong> has closed uploads or archived this event. Guest memory sharing is no longer active.
        </p>
        <Link 
          to={`/gallery/${eventId}`}
          className="px-6 py-3 bg-brand-600 hover:bg-brand-700 rounded-xl text-sm font-semibold text-white shadow-lg transition-all"
        >
          View Existing Live Gallery
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col items-center py-8 px-4 font-sans select-none">
      <AnimatePresence mode="wait">
        {!showSuccessScreen ? (
          /* UPLOAD QUEUE WORKFLOW FORM */
          <motion.div
            key="upload-form"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="w-full max-w-xl flex flex-col"
          >
            {/* Event title headers */}
            <div className="text-center mb-8">
              <span className="text-[10px] font-bold text-brand-500 uppercase tracking-wider bg-brand-500/10 border border-brand-500/20 px-3 py-1 rounded-full">
                Scan Confirmed
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight mt-3">{event.title}</h1>
              <p className="text-gray-400 text-xs mt-1 max-w-sm mx-auto leading-relaxed">
                {event.description || 'Welcome! Select photos below to share them in the event live gallery.'}
              </p>
            </div>

            {/* Guest configuration card */}
            <div className="p-6 rounded-3xl glass-card mb-6 space-y-4">
              <div className="flex flex-col">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-brand-500" /> Your Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="E.g., David Smith"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                />
              </div>

              <div className="flex flex-col">
                <label className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-brand-500" /> Add a Message (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Send congratulations or notes..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full bg-dark-800 border border-gray-700/60 rounded-xl py-3 px-4 text-white placeholder-gray-500 focus:outline-none focus:border-brand-500 text-sm"
                />
              </div>
            </div>

            {/* Drag & Drop uploader area */}
            <div 
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="p-10 rounded-3xl border border-dashed border-gray-700/80 bg-gray-800/5 hover:bg-gray-800/10 hover:border-brand-500/60 transition-all text-center flex flex-col items-center justify-center cursor-pointer mb-6 group"
            >
              <input 
                type="file"
                multiple
                accept="image/*"
                ref={fileInputRef}
                onChange={(e) => handleFilesAdded(e.target.files)}
                className="hidden"
              />
              <div className="w-14 h-14 rounded-2xl bg-brand-500/10 text-brand-500 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <UploadCloud className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-white mb-1">Select or Drag Photos</h3>
              <p className="text-gray-400 text-xs max-w-xs">
                Supports multiple JPEG, PNG, WEBP, and HEIC files up to 50MB each.
              </p>
            </div>

            {/* UPLOADER QUEUE LIST */}
            {uploadQueue.length > 0 && (
              <div className="glass-card rounded-3xl p-6 mb-6">
                <div className="flex justify-between items-center mb-4 border-b border-gray-800 pb-3">
                  <h3 className="font-bold text-sm text-gray-200">Upload Queue ({totalItems})</h3>
                  <div className="flex gap-2 text-xs">
                    {uploadingItems > 0 && <span className="text-brand-400 animate-pulse">Uploading...</span>}
                    {failedItems > 0 && <span className="text-red-400">{failedItems} Failed</span>}
                    {successItems > 0 && <span className="text-green-400">{successItems} Success</span>}
                  </div>
                </div>

                <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
                  {uploadQueue.map((item) => (
                    <div 
                      key={item.id}
                      className="p-3 rounded-2xl bg-dark-800 border border-gray-700/40 flex items-center justify-between gap-4"
                    >
                      {/* Image Thumbnail */}
                      <div className="w-12 h-12 rounded-xl bg-gray-900 overflow-hidden shrink-0 border border-gray-700/30">
                        <img src={item.previewUrl} alt="Thumbnail preview" className="w-full h-full object-cover" />
                      </div>

                      {/* Info & Progress bar */}
                      <div className="flex-1 min-w-0">
                        <span className="text-xs font-semibold text-gray-300 block truncate mb-1">
                          {item.file.name}
                        </span>
                        
                        {/* Progress percentage track */}
                        <div className="w-full h-1.5 bg-gray-700 rounded-full overflow-hidden">
                          <div 
                            className={`h-full transition-all duration-300 ${
                              item.status === 'failed' ? 'bg-red-500' :
                              item.status === 'success' ? 'bg-green-500' : 'bg-brand-500'
                            }`}
                            style={{ width: `${item.progress}%` }}
                          />
                        </div>
                      </div>

                      {/* Status icon / controls */}
                      <div className="shrink-0 flex items-center gap-1">
                        {item.status === 'success' && (
                          <CheckCircle2 className="w-5 h-5 text-green-500" />
                        )}
                        {item.status === 'failed' && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-red-400 font-semibold" title={item.error}>Error</span>
                            <button 
                              onClick={() => uploadQueueItem(item.id)}
                              className="p-1 rounded bg-gray-700 hover:bg-gray-600 text-white"
                              title="Retry Upload"
                            >
                              <RefreshCw className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                        {item.status === 'uploading' && (
                          <RefreshCw className="w-4 h-4 text-brand-500 animate-spin" />
                        )}
                        {item.status === 'pending' && (
                          <button 
                            onClick={() => removeQueueItem(item.id)}
                            className="p-1 rounded-full text-gray-500 hover:text-white hover:bg-gray-700 transition-all"
                            title="Remove File"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Queue upload triggering buttons */}
                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => setUploadQueue([])}
                    disabled={uploadingItems > 0}
                    className="flex-1 py-3 border border-gray-700 hover:bg-gray-800 disabled:opacity-40 text-gray-300 rounded-xl font-semibold text-sm transition-all"
                  >
                    Clear Queue
                  </button>
                  <button
                    onClick={triggerUploads}
                    disabled={uploadingItems > 0 || totalItems === successItems}
                    className="flex-1 py-3 bg-brand-600 hover:bg-brand-700 disabled:bg-brand-600/40 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-brand-500/20 active:scale-[0.98]"
                  >
                    {uploadingItems > 0 ? 'Uploading...' : 'Upload Photos'}
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        ) : (
          /* THANK YOU SUCCESS SCREEN */
          <motion.div
            key="success-screen"
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="w-full max-w-md p-10 rounded-3xl glass-card text-center flex flex-col items-center justify-center shadow-2xl mt-12"
          >
            <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 text-green-500 flex items-center justify-center mb-6 animate-bounce">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <h2 className="text-3xl font-extrabold text-white mb-2">Upload Complete!</h2>
            <p className="text-gray-400 text-sm mb-8 leading-relaxed">
              Thank you! Your photos have been successfully optimized and streamed to the host's live gallery.
            </p>

            <Link 
              to={`/gallery/${eventId}`}
              className="w-full py-4 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl text-sm transition-all flex items-center justify-center gap-2 shadow-lg hover:scale-[1.01]"
            >
              View Live Gallery <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              onClick={() => {
                setUploadQueue([]);
                setShowSuccessScreen(false);
              }}
              className="mt-4 text-xs font-semibold text-brand-500 hover:underline"
            >
              Upload More Photos
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
