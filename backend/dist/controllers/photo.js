"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadMiddleware = void 0;
exports.uploadPhoto = uploadPhoto;
exports.getPhotosByEvent = getPhotosByEvent;
exports.toggleFavoritePhoto = toggleFavoritePhoto;
exports.deletePhoto = deletePhoto;
const multer_1 = __importDefault(require("multer"));
const db_1 = require("../config/db");
const storage_1 = require("../utils/storage");
// Configure Multer in-memory storage. 
// Files are held in buffer during validation before processing by sharp.
const storage = multer_1.default.memoryStorage();
exports.uploadMiddleware = (0, multer_1.default)({
    storage: storage,
    limits: {
        fileSize: 50 * 1024 * 1024, // Strict 50MB file size limit
        files: 1 // Single file per sub-request (frontend handles batch loops)
    }
});
// Simple regex helper to sanitize inputs and prevent XSS injections
function sanitizeInput(str, maxLength) {
    if (!str)
        return '';
    return str
        .replace(/<[^>]*>/g, '') // Strip HTML tags
        .trim()
        .slice(0, maxLength);
}
/**
 * Handle photo uploads from guests.
 * Public endpoint (no auth token required, but validates event code).
 */
async function uploadPhoto(req, res) {
    try {
        const { eventId } = req.params;
        // 1. Verify that the event exists
        const event = await db_1.db.events.findById(eventId);
        if (!event) {
            res.status(404).json({ error: 'Event not found.' });
            return;
        }
        // 2. Verify that the event is active and accepting uploads
        if (event.status !== 'active') {
            res.status(400).json({ error: 'This event is currently closed, expired, or archived.' });
            return;
        }
        // 3. Verify file was actually uploaded
        if (!req.file) {
            res.status(400).json({ error: 'No image file was provided.' });
            return;
        }
        // 4. Process image through Sharp (WebP conversion, sizing down, compressing)
        console.log(`Processing image upload for event: ${event.title}`);
        const media = await (0, storage_1.processAndStoreImage)(req.file.buffer, req.file.originalname);
        // 5. Sanitize optional metadata (guest name and message)
        const guestName = sanitizeInput(req.body.guestName, 50) || 'Anonymous';
        const message = sanitizeInput(req.body.message, 250);
        // 6. Save photo to database
        const photo = await db_1.db.photos.create({
            eventId: event.id,
            guestName,
            message,
            url: media.url,
            thumbnail: media.thumbnail,
            size: media.size,
            likes: 0,
            favorites: false
        });
        // 7. Broadcast the upload event in real time via Socket.IO
        const io = req.app.get('io');
        if (io) {
            console.log(`Broadcasting new photo to event room: ${eventId}`);
            io.to(eventId).emit('photo:created', photo);
        }
        res.status(201).json({ message: 'Photo uploaded successfully.', photo });
    }
    catch (error) {
        console.error('Photo upload controller error:', error);
        res.status(500).json({ error: 'Internal server error processing upload.' });
    }
}
/**
 * Fetch all photos belonging to a specific event.
 */
async function getPhotosByEvent(req, res) {
    try {
        const { eventId } = req.params;
        // Check if event exists
        const event = await db_1.db.events.findById(eventId);
        if (!event) {
            res.status(404).json({ error: 'Event not found.' });
            return;
        }
        const photos = await db_1.db.photos.find({ eventId });
        res.json({ photos });
    }
    catch (error) {
        console.error('Get event photos error:', error);
        res.status(500).json({ error: 'Internal server error retrieving photos.' });
    }
}
/**
 * Toggle photo favorite status. Host authenticated only.
 */
async function toggleFavoritePhoto(req, res) {
    try {
        if (!req.user) {
            res.status(401).json({ error: 'Unauthorized.' });
            return;
        }
        const { id } = req.params;
        const photo = await db_1.db.photos.findById(id);
        if (!photo) {
            res.status(404).json({ error: 'Photo not found.' });
            return;
        }
        // Verify ownership of the event
        const event = await db_1.db.events.findById(photo.eventId);
        if (!event || event.ownerId !== req.user.id) {
            res.status(403).json({ error: 'Forbidden. You do not own this event.' });
            return;
        }
        // Toggle favorite state
        const updated = await db_1.db.photos.updateOne(id, { favorites: !photo.favorites });
        // Broadcast update via WebSockets
        const io = req.app.get('io');
        if (io) {
            io.to(photo.eventId).emit('photo:updated', updated);
        }
        res.json({ message: 'Photo updated.', photo: updated });
    }
    catch (error) {
        console.error('Toggle favorite error:', error);
        res.status(500).json({ error: 'Internal server error updating photo.' });
    }
}
/**
 * Delete a photo. Host authenticated only.
 */
async function deletePhoto(req, res) {
    try {
        if (!req.user) {
            res.status(401).json({ error: 'Unauthorized.' });
            return;
        }
        const { id } = req.params;
        const photo = await db_1.db.photos.findById(id);
        if (!photo) {
            res.status(404).json({ error: 'Photo not found.' });
            return;
        }
        // Verify ownership of the event
        const event = await db_1.db.events.findById(photo.eventId);
        if (!event || event.ownerId !== req.user.id) {
            res.status(403).json({ error: 'Forbidden. You do not own this event.' });
            return;
        }
        // Delete files from storage (disk or Cloudinary)
        await (0, storage_1.deleteStoredImage)(photo.url, photo.thumbnail);
        // Delete photo record from DB
        await db_1.db.photos.deleteOne(id);
        // Broadcast deletion via WebSockets
        const io = req.app.get('io');
        if (io) {
            io.to(photo.eventId).emit('photo:deleted', { id });
        }
        res.json({ message: 'Photo deleted successfully.' });
    }
    catch (error) {
        console.error('Delete photo error:', error);
        res.status(500).json({ error: 'Internal server error deleting photo.' });
    }
}
