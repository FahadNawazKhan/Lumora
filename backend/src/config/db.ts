import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { v4 as uuidv4 } from 'uuid';
import { User, Event, Photo } from '../models/types';
import { MongooseUser, MongooseEvent, MongoosePhoto } from '../models/mongooseModels';

// Directory for local file storage fallback
const DATA_DIR = path.join(__dirname, '../../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const EVENTS_FILE = path.join(DATA_DIR, 'events.json');
const PHOTOS_FILE = path.join(DATA_DIR, 'photos.json');

// Initialize local JSON storage files if they don't exist
function initLocalDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, JSON.stringify([]));
  if (!fs.existsSync(EVENTS_FILE)) fs.writeFileSync(EVENTS_FILE, JSON.stringify([]));
  if (!fs.existsSync(PHOTOS_FILE)) fs.writeFileSync(PHOTOS_FILE, JSON.stringify([]));
}

// Helper to read JSON file
function readJsonFile<T>(filePath: string): T[] {
  try {
    initLocalDb();
    const data = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(data) as T[];
  } catch (error) {
    console.error(`Error reading database file ${filePath}:`, error);
    return [];
  }
}

// Helper to write JSON file
function writeJsonFile<T>(filePath: string, data: T[]): void {
  try {
    initLocalDb();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error(`Error writing database file ${filePath}:`, error);
  }
}

// Boolean flag to track if we are using MongoDB
let isMongoConnected = false;

// Initialize Database connection
export async function connectDatabase(): Promise<void> {
  const mongoUri = process.env.MONGODB_URI;
  if (mongoUri) {
    try {
      console.log('Connecting to MongoDB at:', mongoUri.split('@').pop() || mongoUri); // Avoid logging user info
      await mongoose.connect(mongoUri);
      isMongoConnected = true;
      console.log('Successfully connected to MongoDB.');
    } catch (error) {
      console.error('MongoDB connection failed. Falling back to local JSON files.', error);
      isMongoConnected = false;
      initLocalDb();
    }
  } else {
    console.warn('No MONGODB_URI found in environmental variables. Running in local JSON database mode.');
    isMongoConnected = false;
    initLocalDb();
  }

  // Pre-seed Demo Event to allow instant demo functionality without registration
  try {
    const demoEventId = '000000000000000000000000';
    if (isMongoConnected) {
      const exists = await MongooseEvent.findById(demoEventId);
      if (!exists) {
        await MongooseEvent.create({
          _id: new mongoose.Types.ObjectId(demoEventId) as any,
          ownerId: 'demo-host',
          title: 'Lumora Live Demo Event',
          description: 'This is a free live demo event. Try scanning the QR code, uploading photos from your phone, and streaming them here in real-time!',
          date: '2026-07-01',
          location: 'Virtual Showroom',
          status: 'active',
          visibility: 'public'
        });
        console.log('Demo event pre-seeded in MongoDB.');
      }
    } else {
      const events = readJsonFile<Event>(EVENTS_FILE);
      if (!events.some(e => e.id === demoEventId)) {
        events.push({
          id: demoEventId,
          ownerId: 'demo-host',
          title: 'Lumora Live Demo Event',
          description: 'This is a free live demo event. Try scanning the QR code, uploading photos from your phone, and streaming them here in real-time!',
          date: '2026-07-01',
          location: 'Virtual Showroom',
          coverImage: 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80',
          status: 'active',
          visibility: 'public',
          createdAt: new Date()
        });
        writeJsonFile(EVENTS_FILE, events);
        console.log('Demo event pre-seeded in local JSON database.');
      }
    }
  } catch (err) {
    console.error('Error pre-seeding demo event:', err);
  }
}

// Unified Database CRUD Repository
export const db = {
  users: {
    async findOne(query: { email: string }): Promise<User | null> {
      if (isMongoConnected) {
        const user = await MongooseUser.findOne({ email: query.email }).lean();
        if (!user) return null;
        return {
          id: (user._id as any).toString(),
          name: user.name,
          email: user.email,
          password: user.password,
          plan: user.plan,
          createdAt: user.createdAt
        };
      } else {
        const users = readJsonFile<User>(USERS_FILE);
        return users.find(u => u.email.toLowerCase() === query.email.toLowerCase()) || null;
      }
    },

    async findById(id: string): Promise<User | null> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const user = await MongooseUser.findById(id).lean();
        if (!user) return null;
        return {
          id: (user._id as any).toString(),
          name: user.name,
          email: user.email,
          password: user.password,
          plan: user.plan,
          createdAt: user.createdAt
        };
      } else {
        const users = readJsonFile<User>(USERS_FILE);
        return users.find(u => u.id === id) || null;
      }
    },

    async create(userData: Omit<User, 'id' | 'createdAt'>): Promise<User> {
      if (isMongoConnected) {
        const newUser = await MongooseUser.create(userData);
        return {
          id: newUser._id.toString(),
          name: newUser.name,
          email: newUser.email,
          password: newUser.password,
          plan: newUser.plan,
          createdAt: newUser.createdAt
        };
      } else {
        const users = readJsonFile<User>(USERS_FILE);
        const newUser: User = {
          id: uuidv4(),
          ...userData,
          createdAt: new Date()
        };
        users.push(newUser);
        writeJsonFile(USERS_FILE, users);
        return newUser;
      }
    }
  },

  events: {
    async find(query: { ownerId?: string }): Promise<Event[]> {
      if (isMongoConnected) {
        const filter = query.ownerId ? { ownerId: query.ownerId } : {};
        const events = await MongooseEvent.find(filter).sort({ createdAt: -1 }).lean();
        return events.map(e => ({
          id: e._id.toString(),
          ownerId: e.ownerId,
          title: e.title,
          description: e.description,
          date: e.date,
          location: e.location,
          coverImage: e.coverImage,
          status: e.status,
          visibility: e.visibility,
          createdAt: e.createdAt
        }));
      } else {
        const events = readJsonFile<Event>(EVENTS_FILE);
        const filtered = query.ownerId ? events.filter(e => e.ownerId === query.ownerId) : events;
        return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      }
    },

    async findById(id: string): Promise<Event | null> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const e = await MongooseEvent.findById(id).lean();
        if (!e) return null;
        return {
          id: e._id.toString(),
          ownerId: e.ownerId,
          title: e.title,
          description: e.description,
          date: e.date,
          location: e.location,
          coverImage: e.coverImage,
          status: e.status,
          visibility: e.visibility,
          createdAt: e.createdAt
        };
      } else {
        const events = readJsonFile<Event>(EVENTS_FILE);
        return events.find(e => e.id === id) || null;
      }
    },

    async create(eventData: Omit<Event, 'id' | 'createdAt'>): Promise<Event> {
      if (isMongoConnected) {
        const e = await MongooseEvent.create(eventData);
        return {
          id: e._id.toString(),
          ownerId: e.ownerId,
          title: e.title,
          description: e.description,
          date: e.date,
          location: e.location,
          coverImage: e.coverImage,
          status: e.status,
          visibility: e.visibility,
          createdAt: e.createdAt
        };
      } else {
        const events = readJsonFile<Event>(EVENTS_FILE);
        const newEvent: Event = {
          id: uuidv4(),
          ...eventData,
          createdAt: new Date()
        };
        events.push(newEvent);
        writeJsonFile(EVENTS_FILE, events);
        return newEvent;
      }
    },

    async updateOne(id: string, updateData: Partial<Omit<Event, 'id' | 'createdAt'>>): Promise<Event | null> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const e = await MongooseEvent.findByIdAndUpdate(id, { $set: updateData }, { new: true }).lean();
        if (!e) return null;
        return {
          id: e._id.toString(),
          ownerId: e.ownerId,
          title: e.title,
          description: e.description,
          date: e.date,
          location: e.location,
          coverImage: e.coverImage,
          status: e.status,
          visibility: e.visibility,
          createdAt: e.createdAt
        };
      } else {
        const events = readJsonFile<Event>(EVENTS_FILE);
        const index = events.findIndex(e => e.id === id);
        if (index === -1) return null;
        events[index] = { ...events[index], ...updateData };
        writeJsonFile(EVENTS_FILE, events);
        return events[index];
      }
    },

    async deleteOne(id: string): Promise<boolean> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return false;
        const res = await MongooseEvent.deleteOne({ _id: id });
        return res.deletedCount > 0;
      } else {
        const events = readJsonFile<Event>(EVENTS_FILE);
        const filtered = events.filter(e => e.id !== id);
        if (filtered.length === events.length) return false;
        writeJsonFile(EVENTS_FILE, filtered);
        return true;
      }
    }
  },

  photos: {
    async find(query: { eventId?: string }): Promise<Photo[]> {
      if (isMongoConnected) {
        const filter = query.eventId ? { eventId: query.eventId } : {};
        const photos = await MongoosePhoto.find(filter).sort({ uploadedAt: -1 }).lean();
        return photos.map(p => ({
          id: p._id.toString(),
          eventId: p.eventId,
          guestName: p.guestName,
          message: p.message,
          url: p.url,
          thumbnail: p.thumbnail,
          size: p.size,
          uploadedAt: p.uploadedAt,
          likes: p.likes,
          favorites: p.favorites,
          metadata: p.metadata
        }));
      } else {
        const photos = readJsonFile<Photo>(PHOTOS_FILE);
        const filtered = query.eventId ? photos.filter(p => p.eventId === query.eventId) : photos;
        return filtered.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
      }
    },

    async findById(id: string): Promise<Photo | null> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const p = await MongoosePhoto.findById(id).lean();
        if (!p) return null;
        return {
          id: p._id.toString(),
          eventId: p.eventId,
          guestName: p.guestName,
          message: p.message,
          url: p.url,
          thumbnail: p.thumbnail,
          size: p.size,
          uploadedAt: p.uploadedAt,
          likes: p.likes,
          favorites: p.favorites,
          metadata: p.metadata
        };
      } else {
        const photos = readJsonFile<Photo>(PHOTOS_FILE);
        return photos.find(p => p.id === id) || null;
      }
    },

    async create(photoData: Omit<Photo, 'id' | 'uploadedAt'>): Promise<Photo> {
      if (isMongoConnected) {
        const p = await MongoosePhoto.create(photoData);
        return {
          id: p._id.toString(),
          eventId: p.eventId,
          guestName: p.guestName,
          message: p.message,
          url: p.url,
          thumbnail: p.thumbnail,
          size: p.size,
          uploadedAt: p.uploadedAt,
          likes: p.likes,
          favorites: p.favorites,
          metadata: p.metadata
        };
      } else {
        const photos = readJsonFile<Photo>(PHOTOS_FILE);
        const newPhoto: Photo = {
          id: uuidv4(),
          ...photoData,
          uploadedAt: new Date()
        };
        photos.push(newPhoto);
        writeJsonFile(PHOTOS_FILE, photos);
        return newPhoto;
      }
    },

    async updateOne(id: string, updateData: Partial<Omit<Photo, 'id' | 'uploadedAt'>>): Promise<Photo | null> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const p = await MongoosePhoto.findByIdAndUpdate(id, { $set: updateData }, { new: true }).lean();
        if (!p) return null;
        return {
          id: p._id.toString(),
          eventId: p.eventId,
          guestName: p.guestName,
          message: p.message,
          url: p.url,
          thumbnail: p.thumbnail,
          size: p.size,
          uploadedAt: p.uploadedAt,
          likes: p.likes,
          favorites: p.favorites,
          metadata: p.metadata
        };
      } else {
        const photos = readJsonFile<Photo>(PHOTOS_FILE);
        const index = photos.findIndex(p => p.id === id);
        if (index === -1) return null;
        photos[index] = { ...photos[index], ...updateData };
        writeJsonFile(PHOTOS_FILE, photos);
        return photos[index];
      }
    },

    async deleteOne(id: string): Promise<boolean> {
      if (isMongoConnected) {
        if (!mongoose.Types.ObjectId.isValid(id)) return false;
        const res = await MongoosePhoto.deleteOne({ _id: id });
        return res.deletedCount > 0;
      } else {
        const photos = readJsonFile<Photo>(PHOTOS_FILE);
        const filtered = photos.filter(p => p.id !== id);
        if (filtered.length === photos.length) return false;
        writeJsonFile(PHOTOS_FILE, filtered);
        return true;
      }
    }
  }
};
