"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.connectDatabase = connectDatabase;
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const mongoose_1 = __importDefault(require("mongoose"));
const uuid_1 = require("uuid");
const mongooseModels_1 = require("../models/mongooseModels");
// Directory for local file storage fallback
const DATA_DIR = path_1.default.join(__dirname, '../../data');
const USERS_FILE = path_1.default.join(DATA_DIR, 'users.json');
const EVENTS_FILE = path_1.default.join(DATA_DIR, 'events.json');
const PHOTOS_FILE = path_1.default.join(DATA_DIR, 'photos.json');
// Initialize local JSON storage files if they don't exist
function initLocalDb() {
    if (!fs_1.default.existsSync(DATA_DIR)) {
        fs_1.default.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs_1.default.existsSync(USERS_FILE))
        fs_1.default.writeFileSync(USERS_FILE, JSON.stringify([]));
    if (!fs_1.default.existsSync(EVENTS_FILE))
        fs_1.default.writeFileSync(EVENTS_FILE, JSON.stringify([]));
    if (!fs_1.default.existsSync(PHOTOS_FILE))
        fs_1.default.writeFileSync(PHOTOS_FILE, JSON.stringify([]));
}
// Helper to read JSON file
function readJsonFile(filePath) {
    try {
        initLocalDb();
        const data = fs_1.default.readFileSync(filePath, 'utf-8');
        return JSON.parse(data);
    }
    catch (error) {
        console.error(`Error reading database file ${filePath}:`, error);
        return [];
    }
}
// Helper to write JSON file
function writeJsonFile(filePath, data) {
    try {
        initLocalDb();
        fs_1.default.writeFileSync(filePath, JSON.stringify(data, null, 2));
    }
    catch (error) {
        console.error(`Error writing database file ${filePath}:`, error);
    }
}
// Boolean flag to track if we are using MongoDB
let isMongoConnected = false;
// Initialize Database connection
async function connectDatabase() {
    const mongoUri = process.env.MONGODB_URI;
    if (mongoUri) {
        try {
            console.log('Connecting to MongoDB at:', mongoUri.split('@').pop() || mongoUri); // Avoid logging user info
            await mongoose_1.default.connect(mongoUri);
            isMongoConnected = true;
            console.log('Successfully connected to MongoDB.');
        }
        catch (error) {
            console.error('MongoDB connection failed. Falling back to local JSON files.', error);
            isMongoConnected = false;
            initLocalDb();
        }
    }
    else {
        console.warn('No MONGODB_URI found in environmental variables. Running in local JSON database mode.');
        isMongoConnected = false;
        initLocalDb();
    }
    // Pre-seed Demo Event to allow instant demo functionality without registration
    try {
        const demoEventId = '000000000000000000000000';
        if (isMongoConnected) {
            const exists = await mongooseModels_1.MongooseEvent.findById(demoEventId);
            if (!exists) {
                await mongooseModels_1.MongooseEvent.create({
                    _id: new mongoose_1.default.Types.ObjectId(demoEventId),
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
        }
        else {
            const events = readJsonFile(EVENTS_FILE);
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
    }
    catch (err) {
        console.error('Error pre-seeding demo event:', err);
    }
}
// Unified Database CRUD Repository
exports.db = {
    users: {
        async findOne(query) {
            if (isMongoConnected) {
                const user = await mongooseModels_1.MongooseUser.findOne({ email: query.email }).lean();
                if (!user)
                    return null;
                return {
                    id: user._id.toString(),
                    name: user.name,
                    email: user.email,
                    password: user.password,
                    plan: user.plan,
                    createdAt: user.createdAt
                };
            }
            else {
                const users = readJsonFile(USERS_FILE);
                return users.find(u => u.email.toLowerCase() === query.email.toLowerCase()) || null;
            }
        },
        async findById(id) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return null;
                const user = await mongooseModels_1.MongooseUser.findById(id).lean();
                if (!user)
                    return null;
                return {
                    id: user._id.toString(),
                    name: user.name,
                    email: user.email,
                    password: user.password,
                    plan: user.plan,
                    createdAt: user.createdAt
                };
            }
            else {
                const users = readJsonFile(USERS_FILE);
                return users.find(u => u.id === id) || null;
            }
        },
        async create(userData) {
            if (isMongoConnected) {
                const newUser = await mongooseModels_1.MongooseUser.create(userData);
                return {
                    id: newUser._id.toString(),
                    name: newUser.name,
                    email: newUser.email,
                    password: newUser.password,
                    plan: newUser.plan,
                    createdAt: newUser.createdAt
                };
            }
            else {
                const users = readJsonFile(USERS_FILE);
                const newUser = {
                    id: (0, uuid_1.v4)(),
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
        async find(query) {
            if (isMongoConnected) {
                const filter = query.ownerId ? { ownerId: query.ownerId } : {};
                const events = await mongooseModels_1.MongooseEvent.find(filter).sort({ createdAt: -1 }).lean();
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
            }
            else {
                const events = readJsonFile(EVENTS_FILE);
                const filtered = query.ownerId ? events.filter(e => e.ownerId === query.ownerId) : events;
                return filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            }
        },
        async findById(id) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return null;
                const e = await mongooseModels_1.MongooseEvent.findById(id).lean();
                if (!e)
                    return null;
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
            }
            else {
                const events = readJsonFile(EVENTS_FILE);
                return events.find(e => e.id === id) || null;
            }
        },
        async create(eventData) {
            if (isMongoConnected) {
                const e = await mongooseModels_1.MongooseEvent.create(eventData);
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
            }
            else {
                const events = readJsonFile(EVENTS_FILE);
                const newEvent = {
                    id: (0, uuid_1.v4)(),
                    ...eventData,
                    createdAt: new Date()
                };
                events.push(newEvent);
                writeJsonFile(EVENTS_FILE, events);
                return newEvent;
            }
        },
        async updateOne(id, updateData) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return null;
                const e = await mongooseModels_1.MongooseEvent.findByIdAndUpdate(id, { $set: updateData }, { new: true }).lean();
                if (!e)
                    return null;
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
            }
            else {
                const events = readJsonFile(EVENTS_FILE);
                const index = events.findIndex(e => e.id === id);
                if (index === -1)
                    return null;
                events[index] = { ...events[index], ...updateData };
                writeJsonFile(EVENTS_FILE, events);
                return events[index];
            }
        },
        async deleteOne(id) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return false;
                const res = await mongooseModels_1.MongooseEvent.deleteOne({ _id: id });
                return res.deletedCount > 0;
            }
            else {
                const events = readJsonFile(EVENTS_FILE);
                const filtered = events.filter(e => e.id !== id);
                if (filtered.length === events.length)
                    return false;
                writeJsonFile(EVENTS_FILE, filtered);
                return true;
            }
        }
    },
    photos: {
        async find(query) {
            if (isMongoConnected) {
                const filter = query.eventId ? { eventId: query.eventId } : {};
                const photos = await mongooseModels_1.MongoosePhoto.find(filter).sort({ uploadedAt: -1 }).lean();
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
            }
            else {
                const photos = readJsonFile(PHOTOS_FILE);
                const filtered = query.eventId ? photos.filter(p => p.eventId === query.eventId) : photos;
                return filtered.sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());
            }
        },
        async findById(id) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return null;
                const p = await mongooseModels_1.MongoosePhoto.findById(id).lean();
                if (!p)
                    return null;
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
            }
            else {
                const photos = readJsonFile(PHOTOS_FILE);
                return photos.find(p => p.id === id) || null;
            }
        },
        async create(photoData) {
            if (isMongoConnected) {
                const p = await mongooseModels_1.MongoosePhoto.create(photoData);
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
            }
            else {
                const photos = readJsonFile(PHOTOS_FILE);
                const newPhoto = {
                    id: (0, uuid_1.v4)(),
                    ...photoData,
                    uploadedAt: new Date()
                };
                photos.push(newPhoto);
                writeJsonFile(PHOTOS_FILE, photos);
                return newPhoto;
            }
        },
        async updateOne(id, updateData) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return null;
                const p = await mongooseModels_1.MongoosePhoto.findByIdAndUpdate(id, { $set: updateData }, { new: true }).lean();
                if (!p)
                    return null;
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
            }
            else {
                const photos = readJsonFile(PHOTOS_FILE);
                const index = photos.findIndex(p => p.id === id);
                if (index === -1)
                    return null;
                photos[index] = { ...photos[index], ...updateData };
                writeJsonFile(PHOTOS_FILE, photos);
                return photos[index];
            }
        },
        async deleteOne(id) {
            if (isMongoConnected) {
                if (!mongoose_1.default.Types.ObjectId.isValid(id))
                    return false;
                const res = await mongooseModels_1.MongoosePhoto.deleteOne({ _id: id });
                return res.deletedCount > 0;
            }
            else {
                const photos = readJsonFile(PHOTOS_FILE);
                const filtered = photos.filter(p => p.id !== id);
                if (filtered.length === photos.length)
                    return false;
                writeJsonFile(PHOTOS_FILE, filtered);
                return true;
            }
        }
    }
};
