import { Request, Response } from 'express';
import multer from 'multer';
import { db } from '../config/db';
import { processAndStoreImage, deleteStoredImage } from '../utils/storage';
import { AuthRequest } from '../middleware/auth';

// Configure Multer in-memory storage. 
// Files are held in buffer during validation before processing by sharp.
const storage = multer.memoryStorage();
export const uploadMiddleware = multer({
  storage: storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // Strict 50MB file size limit
    files: 1 // Single file per sub-request (frontend handles batch loops)
  }
});

// Simple regex helper to sanitize inputs and prevent XSS injections
function sanitizeInput(str: string, maxLength: number): string {
  if (!str) return '';
  return str
    .replace(/<[^>]*>/g, '') // Strip HTML tags
    .trim()
    .slice(0, maxLength);
}

/**
 * Handle photo uploads from guests.
 * Public endpoint (no auth token required, but validates event code).
 */
export async function uploadPhoto(req: Request, res: Response): Promise<void> {
  try {
    const { eventId } = req.params;
    
    // 1. Verify that the event exists
    const event = await db.events.findById(eventId);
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
    const media = await processAndStoreImage(req.file.buffer, req.file.originalname);

    // 5. Sanitize optional metadata (guest name and message)
    const guestName = sanitizeInput(req.body.guestName, 50) || 'Anonymous';
    const message = sanitizeInput(req.body.message, 250);

    // 6. Save photo to database
    const photo = await db.photos.create({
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
  } catch (error) {
    console.error('Photo upload controller error:', error);
    res.status(500).json({ error: 'Internal server error processing upload.' });
  }
}

/**
 * Fetch all photos belonging to a specific event.
 */
export async function getPhotosByEvent(req: Request, res: Response): Promise<void> {
  try {
    const { eventId } = req.params;
    
    // Check if event exists
    const event = await db.events.findById(eventId);
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    const photos = await db.photos.find({ eventId });
    res.json({ photos });
  } catch (error) {
    console.error('Get event photos error:', error);
    res.status(500).json({ error: 'Internal server error retrieving photos.' });
  }
}

/**
 * Toggle photo favorite status. Host authenticated only.
 */
export async function toggleFavoritePhoto(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { id } = req.params;
    const photo = await db.photos.findById(id);

    if (!photo) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }

    // Verify ownership of the event
    const event = await db.events.findById(photo.eventId);
    if (!event || event.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden. You do not own this event.' });
      return;
    }

    // Toggle favorite state
    const updated = await db.photos.updateOne(id, { favorites: !photo.favorites });
    
    // Broadcast update via WebSockets
    const io = req.app.get('io');
    if (io) {
      io.to(photo.eventId).emit('photo:updated', updated);
    }

    res.json({ message: 'Photo updated.', photo: updated });
  } catch (error) {
    console.error('Toggle favorite error:', error);
    res.status(500).json({ error: 'Internal server error updating photo.' });
  }
}

/**
 * Delete a photo. Host authenticated only.
 */
export async function deletePhoto(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { id } = req.params;
    const photo = await db.photos.findById(id);

    if (!photo) {
      res.status(404).json({ error: 'Photo not found.' });
      return;
    }

    // Verify ownership of the event
    const event = await db.events.findById(photo.eventId);
    if (!event || event.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden. You do not own this event.' });
      return;
    }

    // Delete files from storage (disk or Cloudinary)
    await deleteStoredImage(photo.url, photo.thumbnail);

    // Delete photo record from DB
    await db.photos.deleteOne(id);

    // Broadcast deletion via WebSockets
    const io = req.app.get('io');
    if (io) {
      io.to(photo.eventId).emit('photo:deleted', { id });
    }

    res.json({ message: 'Photo deleted successfully.' });
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ error: 'Internal server error deleting photo.' });
  }
}
