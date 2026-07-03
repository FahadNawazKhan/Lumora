"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const event_1 = require("../controllers/event");
const qr_1 = require("../controllers/qr");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// CRUD for Events (Hosts require authentication to modify)
// All endpoints run authenticate middleware first to check user session
router.use(auth_1.authenticate);
router.post('/', auth_1.requireAuth, event_1.createEvent);
router.get('/', auth_1.requireAuth, event_1.getEvents);
router.get('/:id', event_1.getEventById); // Public/Guest endpoint to view basic info, restricted internally if private
router.get('/:id/qr', qr_1.getEventQrCode); // Public/Guest endpoint to fetch QR base64/SVG
router.patch('/:id', auth_1.requireAuth, event_1.updateEvent);
router.delete('/:id', auth_1.requireAuth, event_1.deleteEvent);
router.get('/:id/analytics', auth_1.requireAuth, event_1.getEventAnalytics);
exports.default = router;
