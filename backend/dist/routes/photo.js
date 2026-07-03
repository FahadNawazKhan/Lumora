"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const photo_1 = require("../controllers/photo");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Guest Public endpoints
router.post('/events/:eventId/upload', photo_1.uploadMiddleware.single('image'), photo_1.uploadPhoto);
router.get('/events/:eventId/photos', photo_1.getPhotosByEvent);
// Host Private endpoints (Requires Authentication)
router.patch('/photos/:id/favorite', auth_1.authenticate, auth_1.requireAuth, photo_1.toggleFavoritePhoto);
router.delete('/photos/:id', auth_1.authenticate, auth_1.requireAuth, photo_1.deletePhoto);
exports.default = router;
