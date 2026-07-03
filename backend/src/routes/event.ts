import { Router } from 'express';
import { createEvent, getEvents, getEventById, updateEvent, deleteEvent, getEventAnalytics } from '../controllers/event';
import { getEventQrCode } from '../controllers/qr';
import { authenticate, requireAuth } from '../middleware/auth';

const router = Router();

// CRUD for Events (Hosts require authentication to modify)
// All endpoints run authenticate middleware first to check user session
router.use(authenticate);

router.post('/', requireAuth, createEvent);
router.get('/', requireAuth, getEvents);
router.get('/:id', getEventById); // Public/Guest endpoint to view basic info, restricted internally if private
router.get('/:id/qr', getEventQrCode); // Public/Guest endpoint to fetch QR base64/SVG
router.patch('/:id', requireAuth, updateEvent);
router.delete('/:id', requireAuth, deleteEvent);
router.get('/:id/analytics', requireAuth, getEventAnalytics);

export default router;
