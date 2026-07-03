/**
 * Core type definitions for Lumora data structures.
 * This guarantees strict TypeScript typing across the controllers and database.
 */

export interface User {
  id: string;
  name: string;
  email: string;
  password?: string; // Hashed password
  plan: 'free' | 'basic' | 'premium' | 'photographer';
  createdAt: Date;
}

export interface Event {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  date: string;
  location: string;
  coverImage: string;
  status: 'active' | 'archived' | 'expired' | 'closed';
  visibility: 'public' | 'private' | 'invite-only';
  createdAt: Date;
}

export interface Photo {
  id: string;
  eventId: string;
  guestName: string; // Defaults to 'Anonymous' if empty
  message?: string; // Optional guest text message
  url: string; // URL pointing to image file (local path or Cloudinary URL)
  thumbnail: string; // Smaller preview image url
  size: number; // File size in bytes
  uploadedAt: Date;
  likes: number;
  favorites: boolean;
  metadata?: Record<string, any>;
}
