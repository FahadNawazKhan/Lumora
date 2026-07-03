import { Router } from 'express';
import { uploadPhoto, getPhotosByEvent, toggleFavoritePhoto, deletePhoto, uploadMiddleware } from '../controllers/photo';
import { authenticate, requireAuth } from '../middleware/auth';

const router = Router();

// Guest Public endpoints
router.post('/events/:eventId/upload', uploadMiddleware.single('image'), uploadPhoto);
router.get('/events/:eventId/photos', getPhotosByEvent);

// Host Private endpoints (Requires Authentication)
router.patch('/photos/:id/favorite', authenticate, requireAuth, toggleFavoritePhoto);
router.delete('/photos/:id', authenticate, requireAuth, deletePhoto);

export default router;
