import mongoose, { Schema } from 'mongoose';
import { User, Event, Photo } from './types';

// User schema definition
const UserSchema = new Schema<User>({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, index: true },
  password: { type: String, required: true },
  plan: { type: String, enum: ['free', 'basic', 'premium', 'photographer'], default: 'free' },
  createdAt: { type: Date, default: Date.now }
});

// Event schema definition
const EventSchema = new Schema<Event>({
  ownerId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String, default: '' },
  date: { type: String, required: true },
  location: { type: String, default: '' },
  coverImage: { type: String, default: '' },
  status: { type: String, enum: ['active', 'archived', 'expired', 'closed'], default: 'active' },
  visibility: { type: String, enum: ['public', 'private', 'invite-only'], default: 'public' },
  createdAt: { type: Date, default: Date.now }
});

// Photo schema definition
const PhotoSchema = new Schema<Photo>({
  eventId: { type: String, required: true, index: true },
  guestName: { type: String, default: 'Anonymous' },
  message: { type: String, default: '' },
  url: { type: String, required: true },
  thumbnail: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedAt: { type: Date, default: Date.now },
  likes: { type: Number, default: 0 },
  favorites: { type: Boolean, default: false },
  metadata: { type: Map, of: Schema.Types.Mixed, default: {} }
});

export const MongooseUser = mongoose.model<User>('User', UserSchema);
export const MongooseEvent = mongoose.model<Event>('Event', EventSchema);
export const MongoosePhoto = mongoose.model<Photo>('Photo', PhotoSchema);
