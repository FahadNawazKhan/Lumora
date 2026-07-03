import { Response } from 'express';
import { z } from 'zod';
import { db } from '../config/db';
import { AuthRequest } from '../middleware/auth';

// Zod schema for Event Creation & Modification
const CreateEventSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().default(''),
  date: z.string().min(1, 'Date is required'),
  location: z.string().default(''),
  coverImage: z.string().default(''),
  visibility: z.enum(['public', 'private', 'invite-only']).default('public'),
  status: z.enum(['active', 'archived', 'expired', 'closed']).default('active')
});

const UpdateEventSchema = CreateEventSchema.partial();

/**
 * Create a new event.
 */
export async function createEvent(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const validated = CreateEventSchema.parse(req.body);
    
    const event = await db.events.create({
      ownerId: req.user.id,
      title: validated.title,
      description: validated.description,
      date: validated.date,
      location: validated.location,
      coverImage: validated.coverImage || 'https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80', // Premium default event cover
      status: validated.status,
      visibility: validated.visibility
    });

    res.status(201).json({ message: 'Event created successfully.', event });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
    } else {
      console.error('Create event error:', error);
      res.status(500).json({ error: 'Internal server error during event creation.' });
    }
  }
}

/**
 * Get all events for the logged-in host.
 */
export async function getEvents(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const events = await db.events.find({ ownerId: req.user.id });
    res.json({ events });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ error: 'Internal server error fetching events.' });
  }
}

/**
 * Get event details. Accessible by guests if public or invite-only, and by owners.
 */
export async function getEventById(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const event = await db.events.findById(id);

    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    // If private, only the owner can view it
    if (event.visibility === 'private') {
      if (!req.user || req.user.id !== event.ownerId) {
        res.status(403).json({ error: 'Access denied to this private event.' });
        return;
      }
    }

    res.json({ event });
  } catch (error) {
    console.error('Get event by ID error:', error);
    res.status(500).json({ error: 'Internal server error fetching event details.' });
  }
}

/**
 * Update an existing event. Only the owner can do this.
 */
export async function updateEvent(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { id } = req.params;
    const event = await db.events.findById(id);

    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    if (event.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden. You do not own this event.' });
      return;
    }

    const validated = UpdateEventSchema.parse(req.body);
    const updatedEvent = await db.events.updateOne(id, validated);

    res.json({ message: 'Event updated successfully.', event: updatedEvent });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: error.errors[0].message });
    } else {
      console.error('Update event error:', error);
      res.status(500).json({ error: 'Internal server error updating event.' });
    }
  }
}

/**
 * Delete an event and all its associated photos. Only the owner can do this.
 */
export async function deleteEvent(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { id } = req.params;
    const event = await db.events.findById(id);

    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    if (event.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden. You do not own this event.' });
      return;
    }

    // Delete associated photos
    const photos = await db.photos.find({ eventId: id });
    for (const photo of photos) {
      await db.photos.deleteOne(photo.id);
      // Note: In production, we'd also delete the files from Cloudinary/disk.
      // We will implement local file cleanup in the photo controller as well.
    }

    await db.events.deleteOne(id);
    res.json({ message: 'Event and all associated photos deleted successfully.' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ error: 'Internal server error deleting event.' });
  }
}

/**
 * Fetch analytics dashboard data for a specific event. Only the owner can do this.
 */
export async function getEventAnalytics(req: AuthRequest, res: Response): Promise<void> {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    const { id } = req.params;
    const event = await db.events.findById(id);

    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }

    if (event.ownerId !== req.user.id) {
      res.status(403).json({ error: 'Forbidden. You do not own this event.' });
      return;
    }

    // Gather photo information
    const photos = await db.photos.find({ eventId: id });
    const totalPhotos = photos.length;
    const totalSize = photos.reduce((acc, p) => acc + p.size, 0);

    // Calculate unique contributors (guest names)
    const uniqueGuests = new Set(photos.map(p => p.guestName.trim().toLowerCase())).size;

    // Simulate timeline data (uploads over time)
    const timelineData = photos.map(p => ({
      time: p.uploadedAt,
      guest: p.guestName
    }));

    res.json({
      analytics: {
        totalPhotos,
        totalGuests: uniqueGuests || 0,
        storageUsedBytes: totalSize,
        storageUsedMb: parseFloat((totalSize / (1024 * 1024)).toFixed(2)),
        limitPhotos: 500, // Free plan limit
        timeline: timelineData
      }
    });
  } catch (error) {
    console.error('Get event analytics error:', error);
    res.status(500).json({ error: 'Internal server error compiling event analytics.' });
  }
}
