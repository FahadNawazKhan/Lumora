import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QrCode, UploadCloud, Camera, Zap, ShieldCheck, Sparkles, ArrowRight, Play, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Home() {
  const { user } = useAuth();
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const DEMO_EVENT_ID = '000000000000000000000000';

  return (
    <div className="min-h-screen bg-dark-900 text-gray-100 flex flex-col">
      {/* Header Navigation */}
      <nav className="w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between border-b border-gray-800/40">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-brand-600 to-purple-400 flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-white font-display">Lumora</span>
        </Link>
        
        <div className="flex items-center gap-4">
          {user ? (
            <Link 
              to="/dashboard" 
              className="px-5 py-2.5 rounded-xl bg-gray-800 hover:bg-gray-700 font-medium text-sm transition-all border border-gray-700/50"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium hover:text-brand-500 transition-colors">
                Host Login
              </Link>
              <Link 
                to="/register" 
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-medium text-sm transition-all shadow-lg shadow-brand-600/30 flex items-center gap-1.5"
              >
                Get Started <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-6 py-20 flex flex-col items-center justify-center text-center">
        {/* Animated Headline badge */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="px-4 py-1.5 rounded-full glass-card border border-brand-500/30 text-xs font-semibold tracking-wider uppercase text-brand-500 flex items-center gap-2 mb-8 shadow-inner"
        >
          <Zap className="w-3.5 h-3.5 fill-brand-500" /> Phase 1 Live
        </motion.div>

        {/* Hero Title */}
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.1 }}
          className="text-5xl md:text-7xl font-extrabold tracking-tight text-white font-display leading-[1.1] max-w-4xl"
        >
          One QR Code.<br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-500 via-purple-400 to-indigo-500">
            Everyone Contributions.
          </span><br />
          Every Memory Together.
        </motion.h1>

        {/* Hero Subtitle */}
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.0, delay: 0.3 }}
          className="mt-8 text-lg md:text-xl text-gray-400 max-w-2xl leading-relaxed font-sans"
        >
          Guests scan the QR, upload photos instantly, and stream their perspectives into a live, shared gallery. No apps to download, no account required.
        </motion.p>

        {/* Hero Action Buttons */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="mt-10 flex flex-col sm:flex-row gap-4 items-center justify-center"
        >
          <Link 
            to="/register" 
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-base transition-all shadow-xl shadow-brand-600/40 flex items-center justify-center gap-2 hover:scale-[1.02]"
          >
            Create Your Event Free <ArrowRight className="w-5 h-5" />
          </Link>
          <a 
            href="#pricing" 
            className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-dark-800 hover:bg-dark-700 text-gray-200 font-semibold text-base transition-all border border-gray-800 hover:border-gray-700 flex items-center justify-center"
          >
            View Pricing
          </a>
        </motion.div>

        {/* Feature Icons Section */}
        <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-8 mt-32 max-w-5xl">
          <motion.div 
            whileHover={{ y: -8 }}
            className="p-8 rounded-3xl glass-card flex flex-col items-center text-center shadow-2xl relative overflow-hidden group"
          >
            <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 mb-6 group-hover:scale-110 transition-transform">
              <QrCode className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">1. Scan QR Code</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Place the generated QR code around your event. Guests simply point their phone camera to open the uploader.
            </p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -8 }}
            className="p-8 rounded-3xl glass-card flex flex-col items-center text-center shadow-2xl relative overflow-hidden group"
          >
            <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 mb-6 group-hover:scale-110 transition-transform">
              <UploadCloud className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">2. Instant Upload</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Guests select up to 100 images. Optional name and text message. Upload finishes in under 5 seconds.
            </p>
          </motion.div>

          <motion.div 
            whileHover={{ y: -8 }}
            className="p-8 rounded-3xl glass-card flex flex-col items-center text-center shadow-2xl relative overflow-hidden group"
          >
            <div className="w-14 h-14 rounded-2xl bg-brand-500/10 flex items-center justify-center text-brand-500 mb-6 group-hover:scale-110 transition-transform">
              <Camera className="w-7 h-7" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">3. Stream Live</h3>
            <p className="text-gray-400 text-sm leading-relaxed">
              Photos update instantly in the host's gallery. Project onto screens in full-screen slideshow mode.
            </p>
          </motion.div>
        </div>

        {/* Live Interactive Demo Section */}
        <section id="demo" className="w-full mt-36 pt-20 border-t border-gray-800/40 max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <span className="px-3 py-1 rounded-full bg-brand-500/10 border border-brand-500/20 text-xs font-semibold text-brand-500 uppercase tracking-widest">
              No Signup Required
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white mt-4 mb-3 font-display">Experience Lumora Live</h2>
            <p className="text-gray-400 text-sm max-w-xl mx-auto">
              Test the real-time photo streaming setup right now. Scan the QR code with your phone to upload, and watch the photo appear in the demo streams.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left">
            {/* Left Box: QR Code Display */}
            <div className="p-8 rounded-3xl glass-card flex flex-col sm:flex-row items-center gap-6 border border-gray-800/60 shadow-2xl">
              <div className="w-48 h-48 rounded-2xl bg-gray-900 border border-gray-800 p-2 flex items-center justify-center shrink-0 shadow-inner relative">
                <img
                  src={`${apiBase}/events/${DEMO_EVENT_ID}/qr?format=download`}
                  alt="Demo QR Code"
                  className="w-full h-full rounded-xl"
                  onError={(e) => {
                    // Fallback to external API QR renderer if backend is local/offline
                    (e.target as HTMLImageElement).src = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(`${window.location.origin}/events/${DEMO_EVENT_ID}/upload`);
                  }}
                />
              </div>
              <div className="text-center sm:text-left space-y-3">
                <h4 className="text-lg font-bold text-white flex items-center justify-center sm:justify-start gap-2">
                  <QrCode className="w-5 h-5 text-brand-500" /> Scan with Phone
                </h4>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Point your phone's camera at this QR code. It will open the guest uploader instantly. No signups, no downloads.
                </p>
                <div className="text-[10px] text-gray-500 select-all bg-dark-900/50 p-2 rounded-lg border border-gray-800/40 truncate max-w-[240px]">
                  {`${window.location.origin}/events/${DEMO_EVENT_ID}/upload`}
                </div>
              </div>
            </div>

            {/* Right Box: Demo Actions */}
            <div className="space-y-4">
              <h3 className="text-xl font-bold text-white mb-2 font-display">Demo Control Center</h3>
              
              {/* Option 1: Guest Upload Portal */}
              <a
                href={`/events/${DEMO_EVENT_ID}/upload`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between p-5 rounded-2xl bg-gray-800/20 hover:bg-gray-800/40 border border-gray-800/50 hover:border-brand-500/30 transition-all shadow-md animate-pulse-slow"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-brand-500/10 text-brand-500 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">1. Open Guest Uploader</span>
                    <span className="text-xs text-gray-400 block mt-0.5">Upload a photo from your laptop gallery.</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
              </a>

              {/* Option 2: Live Gallery */}
              <a
                href={`/gallery/${DEMO_EVENT_ID}`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between p-5 rounded-2xl bg-gray-800/20 hover:bg-gray-800/40 border border-gray-800/50 hover:border-brand-500/30 transition-all shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Eye className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">2. View Live Gallery</span>
                    <span className="text-xs text-gray-400 block mt-0.5">See uploaded photos appear in real time.</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
              </a>

              {/* Option 3: Slideshow Mode */}
              <a
                href={`/gallery/${DEMO_EVENT_ID}/slideshow`}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between p-5 rounded-2xl bg-gray-800/20 hover:bg-gray-800/40 border border-gray-800/50 hover:border-brand-500/30 transition-all shadow-md"
              >
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-xl bg-green-500/10 text-green-400 flex items-center justify-center group-hover:scale-105 transition-transform">
                    <Play className="w-5 h-5 fill-green-400/20" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-white block">3. Open Projector Slideshow</span>
                    <span className="text-xs text-gray-400 block mt-0.5">Fullscreen slide display for big screens.</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
              </a>
            </div>
          </div>
        </section>

        {/* Pricing Table Section */}
        <section id="pricing" className="w-full mt-40 pt-20 border-t border-gray-800/40">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-extrabold text-white mb-4">Sized for Every Event</h2>
            <p className="text-gray-400 max-w-xl mx-auto">
              Start free, upgrade for large parties, unlimited storage, or professional white-label dashboards.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto text-left">
            {/* Free Plan */}
            <div className="p-8 rounded-3xl glass-card border border-gray-800 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-300">Free Starter</h3>
                <div className="mt-4 flex items-baseline text-white">
                  <span className="text-4xl font-extrabold tracking-tight">₹0</span>
                  <span className="ml-1 text-sm font-semibold text-gray-400">/event</span>
                </div>
                <ul className="mt-6 space-y-4 text-sm text-gray-400">
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> 1 Event setup</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Max 500 photos limit</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> 30-day storage retention</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> PNG/SVG QR Export</li>
                </ul>
              </div>
              <Link 
                to="/register" 
                className="mt-8 block w-full text-center px-4 py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-semibold text-sm transition-all"
              >
                Sign Up Free
              </Link>
            </div>

            {/* Basic Plan */}
            <div className="p-8 rounded-3xl glass-card border-2 border-brand-500 relative flex flex-col justify-between shadow-brand-500/10 shadow-2xl">
              <span className="absolute top-0 right-6 transform -translate-y-1/2 px-3 py-1 bg-brand-500 text-white font-bold rounded-full text-xs uppercase tracking-wide">
                Popular
              </span>
              <div>
                <h3 className="text-lg font-bold text-white">Basic Celebration</h3>
                <div className="mt-4 flex items-baseline text-white">
                  <span className="text-4xl font-extrabold tracking-tight">₹499</span>
                  <span className="ml-1 text-sm font-semibold text-gray-400">/event</span>
                </div>
                <ul className="mt-6 space-y-4 text-sm text-gray-300">
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Single Event Setup</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Unlimited uploads</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> 90-day storage retention</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Bulk zip download access</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Projector Slideshow mode</li>
                </ul>
              </div>
              <Link 
                to="/register" 
                className="mt-8 block w-full text-center px-4 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-all shadow-lg shadow-brand-500/25"
              >
                Buy Basic Plan
              </Link>
            </div>

            {/* Premium Plan */}
            <div className="p-8 rounded-3xl glass-card border border-gray-800 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-300">Premium Suite</h3>
                <div className="mt-4 flex items-baseline text-white">
                  <span className="text-4xl font-extrabold tracking-tight">₹1499</span>
                  <span className="ml-1 text-sm font-semibold text-gray-400">/event</span>
                </div>
                <ul className="mt-6 space-y-4 text-sm text-gray-400">
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Single Event Setup</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Unlimited uploads</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> 1-year storage retention</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Advanced analytics dashboard</li>
                  <li className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-brand-500" /> Brand-free guest interface</li>
                </ul>
              </div>
              <Link 
                to="/register" 
                className="mt-8 block w-full text-center px-4 py-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-white font-semibold text-sm transition-all"
              >
                Buy Premium Plan
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-gray-800/40 text-center text-gray-500 text-sm mt-40">
        &copy; {new Date().getFullYear()} Lumora Inc. All rights reserved. Created with absolute visual excellence.
      </footer>
    </div>
  );
}
